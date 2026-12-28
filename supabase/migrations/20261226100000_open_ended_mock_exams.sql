-- Open-ended mock tests with components, by type of test
-- (docs/delivery/2026-12-28-open-ended-mock-tests). NAPLAN tests need no closing date, show each
-- taker their own score once they have finished, and have no leaderboard, rank or percentile.
--
-- "Never" is stored as 'infinity' in closes_at and results_at, so every rule that compares times
-- (cut-off, answer window, expiry sweep) works unchanged, and published_at is never set.

alter table private.mock_test_options add column open_ended boolean not null default false;
comment on column private.mock_test_options.open_ended is
  'Mock tests with components of this stream need no closing date and have no leaderboard. Kept equal to MOCK_TEST_TYPE_RULES by mock-test-options.parity.test.ts.';

-- mock-test-open-ended:begin
update private.mock_test_options set open_ended = true where kind = 'stream' and key in ('naplan');
-- mock-test-open-ended:end

alter table public.mock_exams add column open_ended boolean not null default false;
comment on column public.mock_exams.open_ended is
  'Set from the stream while a draft, by private.check_mock_exam. Never written by a client.';

-- 20261216100000's, plus open-ended exams.
create or replace function private.check_mock_exam()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tags_changed boolean;
begin
  if tg_op = 'DELETE' then
    if old.status = 'released' then
      raise exception 'mock_released';
    end if;
    return old;
  end if;

  -- The type decides until the release; a live test keeps what it was released with.
  if tg_op = 'INSERT' or old.status = 'draft' or new.status = 'draft' then
    new.open_ended := coalesce((select o.open_ended from private.mock_test_options o
                                where o.kind = 'stream' and o.key = new.stream), false);
  end if;
  if new.open_ended then
    new.closes_at := coalesce(new.closes_at, 'infinity');
    new.results_at := 'infinity';
  else
    new.closes_at := case when isfinite(new.closes_at) then new.closes_at end;
    new.results_at := case when isfinite(new.results_at) then new.results_at end;
    if new.results_at is null and new.closes_at is not null then
      new.results_at := private.mock_default_results_at(new.closes_at);
    end if;
  end if;

  tags_changed := tg_op = 'INSERT'
    or (new.subject, new.stream, new.year_levels, new.any_year)
       is distinct from (old.subject, old.stream, old.year_levels, old.any_year);
  if tags_changed then
    if new.subject is not null and not exists (
         select 1 from private.mock_test_options o
         where o.kind = 'subject' and o.key = new.subject and o.active) then
      raise exception using errcode = 'check_violation', message = 'invalid_mock_tag', hint = 'subject';
    end if;
    if new.stream is not null and not exists (
         select 1 from private.mock_test_options o
         where o.kind = 'stream' and o.key = new.stream and o.active) then
      raise exception using errcode = 'check_violation', message = 'invalid_mock_tag', hint = 'stream';
    end if;
  end if;

  if tg_op = 'UPDATE' and old.status = 'released' and new.status = 'released' then
    if tags_changed
       or new.title is distinct from old.title
       or new.instructions is distinct from old.instructions
       or new.needs_code is distinct from old.needs_code then
      raise exception 'mock_released';
    end if;
    if new.opens_at is distinct from old.opens_at and old.opens_at <= clock_timestamp() then
      raise exception 'mock_opening_fixed';
    end if;
    if new.closes_at is distinct from old.closes_at then
      if new.open_ended then
        if new.closes_at <= clock_timestamp() then
          raise exception 'mock_closes_in_past';
        end if;
      elsif new.closes_at is null or new.closes_at < old.closes_at then
        raise exception 'mock_closing_earlier';
      end if;
      -- Attempts cut by the old closing time must not come back to life under the new one. The
      -- row still holds the old time here.
      perform private.mock_finalise_expired(old.id, null);
    end if;
    if new.results_at is distinct from old.results_at and old.published_at is not null then
      raise exception 'mock_results_published';
    end if;
    if new.opens_at is null or new.closes_at is null or new.results_at is null
       or new.opens_at >= new.closes_at or new.results_at < new.closes_at then
      raise exception 'mock_dates_order';
    end if;
  end if;

  return new;
end;
$$;

-- Drafts already made take their type's setting now. Released exams keep their dates.
update public.mock_exams e set open_ended = true
from private.mock_test_options o
where e.status = 'draft' and o.kind = 'stream' and o.key = e.stream and o.open_ended;

-- ---------------------------------------------------------------------------
-- Results: per taker when the exam is open-ended
-- ---------------------------------------------------------------------------

-- Whether this person's result can be shown. Open-ended: they took part, nothing of theirs is
-- running or unmarked, and either every component is done or the exam has closed.
create function private.mock_results_ready_for(target uuid, taker uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case when not e.open_ended then private.mock_results_ready(e.id)
    else e.status = 'released'
      and exists (select 1 from public.mock_test_attempts a
                  join public.mock_tests t on t.id = a.test_id
                  where t.exam_id = e.id and a.profile_id = taker)
      and not exists (
        select 1 from public.mock_tests t
        left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = taker
        where t.exam_id = e.id
          and case when a.id is null then e.closes_at > clock_timestamp()
                   else a.submitted_at is null
                        and private.mock_component_cutoff(a.started_at, t.time_limit_minutes, e.closes_at)
                            > clock_timestamp() end)
      and not exists (
        select 1 from public.mock_test_answers ans
        join public.mock_test_attempts a on a.id = ans.attempt_id and a.profile_id = taker
        join public.mock_tests t on t.id = a.test_id
        where t.exam_id = e.id and ans.answer_text is not null and ans.awarded_marks is null)
    end
  from public.mock_exams e where e.id = target
$$;

-- The same question when about to show it: first finishes what has run out, or publishes.
create function private.mock_show_results_to(target uuid, taker uuid)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
begin
  if exists (select 1 from public.mock_exams e where e.id = target and e.open_ended) then
    perform private.mock_finalise_expired(target, taker);
    return private.mock_results_ready_for(target, taker);
  end if;
  return private.mock_publish_if_due(target);
end;
$$;

revoke execute on function private.mock_results_ready_for(uuid, uuid) from public, anon, authenticated;
revoke execute on function private.mock_show_results_to(uuid, uuid) from public, anon, authenticated;

-- 20261224100000's, plus "ranked": an open-ended exam gives no rank or percentile.
create or replace function private.mock_exam_summary(target uuid, taker uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'exam_id', e.id,
    'title', e.title,
    'results_at', e.results_at,
    'published', true,
    'ranked', not e.open_ended,
    'final_score', round(s.final_score, 1),
    'rank', case when not e.open_ended then s.rank end,
    'percentile', case when not e.open_ended then s.percentile end,
    'show_component_scores', e.show_component_scores,
    'components', (
      select jsonb_agg(
        jsonb_build_object('id', t.id, 'title', t.title, 'attempted', a.id is not null)
        || case when e.show_component_scores
             then jsonb_build_object(
               'weight', t.weight,
               'score', round(a.score::numeric * 100 / nullif(a.total, 0), 1))
             else '{}'::jsonb end
        order by t.position)
      from public.mock_tests t
      left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = taker
      where t.exam_id = e.id
    )
  )
  from public.mock_exams e
  join private.mock_exam_standings(target) s on s.profile_id = taker
  where e.id = target
$$;

create or replace function public.mock_exam_result(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
begin
  if not private.mock_took_exam(target, me) then
    perform private.raise_mock_not_found();
  end if;
  if not private.mock_show_results_to(target, me) then
    return private.mock_exam_pending(target);
  end if;
  -- Scores only: no questions, answers, comments or reading texts once a component is submitted.
  return private.mock_exam_summary(target, me);
end;
$$;

create or replace function public.parent_mock_results(target_student uuid)
returns table (
  id         uuid,
  title      text,
  results_at timestamptz,
  ready      boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_my_child(target_student) then
    perform private.raise_mock_not_found();
  end if;
  return query
    select e.id, e.title, e.results_at, private.mock_results_ready_for(e.id, s.profile_id)
    from public.mock_exams e
    join public.students s on s.id = target_student
    where private.mock_took_exam(e.id, s.profile_id)
    order by e.closes_at desc, e.id;
end;
$$;

create or replace function public.parent_mock_result(target_student uuid, target_exam uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  child uuid;
begin
  if private.is_my_child(target_student) then
    select s.profile_id into child from public.students s where s.id = target_student;
  end if;
  if child is null or not private.mock_took_exam(target_exam, child) then
    perform private.raise_mock_not_found();
  end if;
  if not private.mock_show_results_to(target_exam, child) then
    return private.mock_exam_pending(target_exam);
  end if;
  return private.mock_exam_summary(target_exam, child);
end;
$$;

-- 20261224100000's. An open-ended exam has none: same reply as an unknown id.
create or replace function public.mock_exam_leaderboard(target uuid, target_student uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  whose uuid;
  own   int;
begin
  if target_student is null then
    whose := private.require_mock_taker();
  elsif private.is_my_child(target_student) then
    select s.profile_id into whose from public.students s where s.id = target_student;
  end if;
  if whose is null or not private.mock_took_exam(target, whose)
     or exists (select 1 from public.mock_exams e where e.id = target and e.open_ended)
     or not private.mock_publish_if_due(target) then
    perform private.raise_mock_not_found();
  end if;

  select s."position" into own from private.mock_exam_standings(target) s where s.profile_id = whose;

  return (
    select jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'rows', (
        select jsonb_agg(jsonb_build_object(
          'position', s."position",
          'rank', s.rank,
          'score', round(s.final_score, 1),
          'percentile', s.percentile,
          'highlighted', s.profile_id = whose
        ) order by s."position")
        from private.mock_exam_standings(target) s
        where s."position" <= own and (s."position" <= 10 or s."position" >= own - 2)
      )
    )
    from public.mock_exams e where e.id = target
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Takers' list and page: results ready per taker, no countdown without a closing time
-- ---------------------------------------------------------------------------

create or replace function public.mock_exams_for_me()
returns table (
  id              uuid,
  title           text,
  opens_at        timestamptz,
  closes_at       timestamptz,
  needs_code      boolean,
  unlocked        boolean,
  component_count int,
  done_count      int,
  running         boolean,
  subject         text,
  stream          text,
  year_levels     smallint[],
  any_year        boolean,
  results_at      timestamptz,
  results_ready   boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := private.require_mock_taker();
begin
  return query
    select e.id, e.title, e.opens_at, e.closes_at, e.needs_code,
           private.mock_exam_unlocked(e.id, me),
           (select count(*) from public.mock_tests t where t.exam_id = e.id)::int,
           mine.done, mine.running > 0,
           e.subject, e.stream, e.year_levels, e.any_year,
           e.results_at, private.mock_results_ready_for(e.id, me)
    from public.mock_exams e
    cross join lateral (
      select count(*) filter (where a.submitted_at is not null or c.over)::int as done,
             count(*) filter (where a.submitted_at is null and not c.over)::int as running,
             count(*) as started
      from public.mock_test_attempts a
      join public.mock_tests t on t.id = a.test_id and t.exam_id = e.id
      cross join lateral (
        select private.mock_component_cutoff(a.started_at, t.time_limit_minutes, e.closes_at)
               <= clock_timestamp() as over
      ) c
      where a.profile_id = me
    ) mine
    where e.status = 'released' and (e.closes_at > clock_timestamp() or mine.started > 0)
    order by e.opens_at desc, e.id;
end;
$$;

create or replace function public.mock_exam_open(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams%rowtype;
begin
  select e.* into exam from public.mock_exams e where e.id = target and e.status = 'released' for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if exam.closes_at <= clock_timestamp() and not exists (
       select 1 from public.mock_test_attempts a
       join public.mock_tests t on t.id = a.test_id
       where t.exam_id = target and a.profile_id = me) then
    perform private.raise_mock_not_found();
  end if;
  perform private.mock_finalise_expired(target, me);

  return jsonb_build_object(
    'id', exam.id,
    'title', exam.title,
    'instructions', exam.instructions,
    'opens_at', exam.opens_at,
    'closes_at', exam.closes_at,
    'results_at', exam.results_at,
    'results_ready', private.mock_results_ready_for(target, me),
    'phase', case when clock_timestamp() < exam.opens_at then 'upcoming'
                  when clock_timestamp() < exam.closes_at then 'open'
                  else 'closed' end,
    'seconds_to_close', case when isfinite(exam.closes_at) then
        greatest(0, floor(extract(epoch from exam.closes_at - clock_timestamp())))::int end,
    'needs_code', exam.needs_code,
    'locked', not private.mock_exam_unlocked(target, me),
    'tags', jsonb_build_object('subject', exam.subject, 'stream', exam.stream,
                               'year_levels', to_jsonb(exam.year_levels), 'any_year', exam.any_year),
    'components', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id,
        'title', t.title,
        'time_limit_minutes', t.time_limit_minutes,
        'question_count', (select count(*) from public.mock_test_questions q where q.test_id = t.id),
        'status', case when a.id is null then 'not_started'
                       when a.submitted_at is null then 'in_progress'
                       else 'submitted' end
      ) order by t.position), '[]'::jsonb)
      from public.mock_tests t
      left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = me
      where t.exam_id = target
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- The public bar: several tests of one type can be open at once, each type has its fee
-- ---------------------------------------------------------------------------

-- The return type changes, so drop first. closes_at is null when there is no closing date.
drop function public.mock_exam_public_notice();

create function public.mock_exam_public_notice()
returns table (title text, opens_at timestamptz, closes_at timestamptz, stream text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.title, e.opens_at, case when isfinite(e.closes_at) then e.closes_at end, e.stream
  from public.mock_exams e
  where e.status = 'released'
    and e.closes_at > now()
    and e.opens_at <= now() + interval '7 days'
  -- An always-open test must not hide one with a closing date.
  order by isfinite(e.closes_at) desc, e.opens_at, e.closes_at, e.title
  limit 10
$$;

comment on function public.mock_exam_public_notice() is
  'Public: title, window and type of the released mock tests open now or opening within 7 days, ones with a closing date first. Nothing else.';

revoke all on function public.mock_exam_public_notice() from public;
grant execute on function public.mock_exam_public_notice() to anon, authenticated;
