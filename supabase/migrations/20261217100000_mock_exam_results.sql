-- Results of mock tests made of components (docs/delivery/2026-12-16-mock-test-components,
-- slice 3): publishing, a taker's result, the leaderboard, a parent's view of a child, and the
-- admin results table.
--
-- Nothing is stored but published_at. Scores, rank and percentile are worked out on every read from
-- the attempts, whose content can't change once the exam is released. Until published, no function
-- gives a taker or parent any score, key, rank or percentile.
--
-- Additive. The only replaced objects are ones 20261216100000 made.

-- ---------------------------------------------------------------------------
-- Publishing
-- ---------------------------------------------------------------------------

-- THE marking gate: the one place that says whether every answer has a mark. There are no written
-- questions yet, so there is nothing to wait for. Slice 2 puts its check here.
create function private.mock_marking_complete(target uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select true
$$;

-- Whether results are, or on the next read will be, published.
create function private.mock_results_ready(target uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.mock_exams e
    where e.id = target and e.status = 'released'
      and (e.published_at is not null
           or (e.results_at <= clock_timestamp() and private.mock_marking_complete(e.id))))
$$;

-- Publishes on the first read that is allowed to: finishes timed-out attempts, then fixes
-- published_at. An exam nobody took stays unpublished, so its closing date can still be moved.
create function private.mock_publish_if_due(target uuid)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
begin
  if not private.mock_results_ready(target) then
    return false;
  end if;
  if exists (select 1 from public.mock_exams e where e.id = target and e.published_at is not null) then
    return true;
  end if;
  perform 1 from public.mock_exams e where e.id = target for update;
  -- The dates may have moved while this waited for the row.
  if not private.mock_results_ready(target) then
    return false;
  end if;
  perform private.mock_finalise_expired(target, null);
  update public.mock_exams e
  set published_at = now()
  where e.id = target and e.published_at is null
    and exists (select 1 from public.mock_test_attempts a
                join public.mock_tests t on t.id = a.test_id
                where t.exam_id = e.id);
  return true;
end;
$$;

-- Once published, the closing date is fixed too: moving it would let people sit a test whose
-- answers are out. (The results date is already refused by private.check_mock_exam.)
create function private.check_mock_exam_published()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.published_at is not null and new.closes_at is distinct from old.closes_at then
    raise exception 'mock_results_published';
  end if;
  return new;
end;
$$;

create trigger mock_exams_check_published
  before update on public.mock_exams
  for each row execute function private.check_mock_exam_published();

-- ---------------------------------------------------------------------------
-- Scoring
-- ---------------------------------------------------------------------------

-- Every taker's standing. A component not attempted adds nothing. final_score has two decimals:
-- rank (1, 2, 2, 4) and percentile (share of the other takers who scored lower, from 10 takers)
-- are worked out on it. Position orders tied takers.
create function private.mock_exam_standings(target uuid)
returns table (
  profile_id  uuid,
  final_score numeric,
  rank        int,
  percentile  int,
  "position"  int,
  takers      int
)
language sql
stable
set search_path = ''
as $$
  with finals as (
    select a.profile_id,
           round(coalesce(sum(a.score::numeric * t.weight / nullif(a.total, 0)), 0), 2) as final_score
    from public.mock_test_attempts a
    join public.mock_tests t on t.id = a.test_id
    where t.exam_id = target
    group by a.profile_id
  )
  select f.profile_id, f.final_score,
         (rank() over (order by f.final_score desc))::int,
         case when count(*) over () >= 10
              then ((rank() over (order by f.final_score) - 1) * 100 / (count(*) over () - 1))::int
         end,
         (row_number() over (order by f.final_score desc, f.profile_id))::int,
         (count(*) over ())::int
  from finals f
$$;

-- One taker's published result without any question: what a parent sees. Component scores only
-- while the admin's switch is on. Null when this person took no component.
create function private.mock_exam_summary(target uuid, taker uuid)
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
    'final_score', round(s.final_score, 1),
    'rank', s.rank,
    'takers', s.takers,
    'percentile', s.percentile,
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

-- What is said before publishing: the title and when to come back.
create function private.mock_exam_pending(target uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('exam_id', e.id, 'title', e.title, 'results_at', e.results_at,
                            'published', false)
  from public.mock_exams e where e.id = target
$$;

create function private.mock_took_exam(target uuid, taker uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.mock_test_attempts a
    join public.mock_tests t on t.id = a.test_id
    join public.mock_exams e on e.id = t.exam_id and e.status = 'released'
    where e.id = target and a.profile_id = taker)
$$;

revoke execute on function private.mock_marking_complete(uuid) from public, anon, authenticated;
revoke execute on function private.mock_results_ready(uuid) from public, anon, authenticated;
revoke execute on function private.mock_publish_if_due(uuid) from public, anon, authenticated;
revoke execute on function private.check_mock_exam_published() from public, anon, authenticated;
revoke execute on function private.mock_exam_standings(uuid) from public, anon, authenticated;
revoke execute on function private.mock_exam_summary(uuid, uuid) from public, anon, authenticated;
revoke execute on function private.mock_exam_pending(uuid) from public, anon, authenticated;
revoke execute on function private.mock_took_exam(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Taker: own result
-- ---------------------------------------------------------------------------

-- The summary plus, for each component the caller attempted, its questions with their answer, the
-- correct one, the explanation and the reading texts.
create function public.mock_exam_result(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me     uuid := private.require_mock_taker();
  result jsonb;
begin
  if not private.mock_took_exam(target, me) then
    perform private.raise_mock_not_found();
  end if;
  if not private.mock_publish_if_due(target) then
    return private.mock_exam_pending(target);
  end if;
  result := private.mock_exam_summary(target, me);

  return jsonb_set(result, '{components}', (
    select jsonb_agg(
      c.component || jsonb_build_object(
        'questions', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', q.id,
              'position', q.position,
              'prompt', q.prompt,
              'figure_path', q.figure_path,
              'options', to_jsonb(q.options),
              'marks', q.marks,
              'selected_option', ans.selected_option,
              'correct_option', q.correct_option,
              'explanation', q.explanation)
            || case when (result->>'show_component_scores')::boolean
                 then jsonb_build_object('marks_earned',
                        case when ans.selected_option = q.correct_option then q.marks else 0 end)
                 else '{}'::jsonb end
            order by q.position)
          from public.mock_test_attempts a
          join public.mock_test_questions q on q.test_id = a.test_id
          left join public.mock_test_answers ans on ans.question_id = q.id and ans.attempt_id = a.id
          where a.test_id = (c.component->>'id')::uuid and a.profile_id = me), '[]'::jsonb),
        'passages', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', p.id,
            'kind', p.kind,
            'title', p.title,
            'byline', p.byline,
            'body', p.body,
            'source', p.source,
            'question_ids', (select jsonb_agg(q.id order by q.position)
                             from public.mock_test_questions q where q.passage_id = p.id)))
          from public.mock_test_passages p
          join public.mock_test_attempts a on a.test_id = p.test_id and a.profile_id = me
          where p.test_id = (c.component->>'id')::uuid), '[]'::jsonb))
      order by c.n)
    from jsonb_array_elements(result->'components') with ordinality c(component, n)
  ));
end;
$$;

-- ---------------------------------------------------------------------------
-- Leaderboard: no names and no ids
-- ---------------------------------------------------------------------------

-- The top 10 and the two places either side of one row: the caller's, or a linked child's when
-- target_student is given. Only for people who took the exam and their linked parents.
create function public.mock_exam_leaderboard(target uuid, target_student uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  whose uuid;
  own     int;
begin
  if target_student is null then
    whose := private.require_mock_taker();
  elsif private.is_my_child(target_student) then
    select s.profile_id into whose from public.students s where s.id = target_student;
  end if;
  if whose is null or not private.mock_took_exam(target, whose)
     or not private.mock_publish_if_due(target) then
    perform private.raise_mock_not_found();
  end if;

  select s."position" into own from private.mock_exam_standings(target) s where s.profile_id = whose;

  return (
    select jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'takers', (select count(*) from private.mock_exam_standings(target)),
      'rows', (
        select jsonb_agg(jsonb_build_object(
          'position', s."position",
          'rank', s.rank,
          'score', round(s.final_score, 1),
          'percentile', s.percentile,
          'highlighted', s.profile_id = whose
        ) order by s."position")
        from private.mock_exam_standings(target) s
        where s."position" <= 10 or abs(s."position" - own) <= 2
      )
    )
    from public.mock_exams e where e.id = target
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Parent: a linked child's results (story P1)
-- ---------------------------------------------------------------------------

-- The released mock tests with components the child has taken. No score.
create function public.parent_mock_results(target_student uuid)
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
    select e.id, e.title, e.results_at, private.mock_results_ready(e.id)
    from public.mock_exams e
    join public.students s on s.id = target_student
    where private.mock_took_exam(e.id, s.profile_id)
    order by e.closes_at desc, e.id;
end;
$$;

create function public.parent_mock_result(target_student uuid, target_exam uuid)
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
  if not private.mock_publish_if_due(target_exam) then
    return private.mock_exam_pending(target_exam);
  end if;
  return private.mock_exam_summary(target_exam, child);
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin: the results table (A7), before publishing too
-- ---------------------------------------------------------------------------

-- One JSON value, so no row limit cuts it. A component not attempted or still running counts as
-- zero in the final score and in the middle score of its column.
create function public.mock_exam_admin_results(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_mock_admin();
  perform 1 from public.mock_exams e where e.id = target;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  perform private.mock_finalise_expired(target, null);
  perform private.mock_publish_if_due(target);

  return (
    with standings as (
      select * from private.mock_exam_standings(target)
    ), cells as (
      select s.profile_id, t.id as component_id, t.position,
             case when a.id is null then 'not_started'
                  when a.submitted_at is null then 'in_progress'
                  else 'submitted' end as status,
             a.score::numeric * 100 / nullif(a.total, 0) as score
      from standings s
      join public.mock_tests t on t.exam_id = target
      left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = s.profile_id
    )
    select jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'results_at', e.results_at,
      'published', e.published_at is not null,
      'show_component_scores', e.show_component_scores,
      'highest', (select round(max(s.final_score), 1) from standings s),
      'median', (select round(percentile_cont(0.5) within group (order by s.final_score)::numeric, 1)
                 from standings s),
      'lowest', (select round(min(s.final_score), 1) from standings s),
      'components', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', t.id,
          'title', t.title,
          'median', (select round(percentile_cont(0.5) within group (order by coalesce(c.score, 0))::numeric, 1)
                     from cells c where c.component_id = t.id)
        ) order by t.position), '[]'::jsonb)
        from public.mock_tests t where t.exam_id = target
      ),
      'rows', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'taker_id', s.profile_id,
          'name', coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(st.full_name), '')),
          'rank', s.rank,
          'score', round(s.final_score, 1),
          'percentile', s.percentile,
          'components', (select jsonb_agg(jsonb_build_object(
                                  'id', c.component_id, 'status', c.status, 'score', round(c.score, 1))
                                order by c.position)
                         from cells c where c.profile_id = s.profile_id)
        ) order by s."position"), '[]'::jsonb)
        from standings s
        join public.profiles p on p.id = s.profile_id
        left join public.students st on st.profile_id = p.id
      )
    )
    from public.mock_exams e where e.id = target
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Slice 1's taker functions now say when results are due and whether they are out
-- ---------------------------------------------------------------------------

-- 20261216100000's, plus results_at and results_ready. The return type changes, so drop first.
drop function public.mock_exams_for_me();

create function public.mock_exams_for_me()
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
           e.results_at, private.mock_results_ready(e.id)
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

-- 20261216100000's, plus results_at and results_ready.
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
    'results_ready', private.mock_results_ready(target),
    'phase', case when clock_timestamp() < exam.opens_at then 'upcoming'
                  when clock_timestamp() < exam.closes_at then 'open'
                  else 'closed' end,
    'seconds_to_close', greatest(0, floor(extract(epoch from exam.closes_at - clock_timestamp())))::int,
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
-- Figures: also seen on a published result, by someone who attempted that component
-- ---------------------------------------------------------------------------

create or replace function private.can_see_mock_figure(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_take_mock_tests() and (
    exists (
      select 1
      from public.mock_test_questions q
      join public.mock_tests t on t.id = q.test_id and t.status = 'released'
      join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = (select auth.uid())
      where q.figure_path = object_name
        and (a.submitted_at is not null or t.closes_at is null or t.closes_at > clock_timestamp())
    )
    or exists (
      select 1
      from public.mock_test_questions q
      join public.mock_tests t on t.id = q.test_id
      join public.mock_exams e on e.id = t.exam_id and e.status = 'released'
      join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = (select auth.uid())
      where q.figure_path = object_name
        and (e.published_at is not null
             or (a.submitted_at is null
                 and private.mock_component_cutoff(a.started_at, t.time_limit_minutes, e.closes_at)
                     > clock_timestamp()))
    )
  )
$$;

-- ---------------------------------------------------------------------------
-- Privileges: nobody, then authenticated (each function checks its own caller).
-- ---------------------------------------------------------------------------

do $$
declare
  f text;
begin
  foreach f in array array[
    'mock_exam_result(uuid)', 'mock_exam_leaderboard(uuid, uuid)', 'parent_mock_results(uuid)',
    'parent_mock_result(uuid, uuid)', 'mock_exam_admin_results(uuid)', 'mock_exams_for_me()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
