-- Mock tests made of components (docs/delivery/2026-12-16-mock-test-components, slice 1).
--
-- A mock_exams row is "one mock test" to a person: one window, one code, several timed components.
-- A component is a mock_tests row with exam_id set, so questions, reading texts, attempts and
-- answers are reused. A mock_tests row without exam_id is a single test and behaves as before.
--
-- Components stay status 'draft' for good (mock_tests_component_stays_draft). Every existing taker
-- function asks for status 'released', so none of them can list, open, start, answer or score a
-- component. Whether a component is live is the exam's status.
--
-- Additive: safe to apply before the website that uses it is deployed.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.mock_exams (
  id                    uuid primary key default gen_random_uuid(),
  title                 text not null
    check (char_length(btrim(title)) >= 2 and char_length(title) <= 150),
  instructions          text not null default '' check (char_length(instructions) <= 4000),
  status                text not null default 'draft' check (status in ('draft', 'released')),
  opens_at              timestamptz,
  closes_at             timestamptz,
  results_at            timestamptz,
  needs_code            boolean not null default true,
  show_component_scores boolean not null default false,
  published_at          timestamptz,
  subject               text,
  stream                text,
  year_levels           smallint[] not null default '{}',
  any_year              boolean not null default false,
  created_by            uuid default auth.uid() references public.profiles (id) on delete set null,
  released_by           uuid references public.profiles (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  released_at           timestamptz,
  check ((status = 'released') = (released_at is not null)),
  constraint mock_exams_released_has_dates check (
    status = 'draft'
    or (opens_at is not null and closes_at is not null and results_at is not null
        and opens_at < closes_at and closes_at <= results_at)),
  constraint mock_exams_year_levels_valid check (
    year_levels <@ '{2,3,4,5,6,7,8,9,10,11,12}'::smallint[]
    and array_ndims(year_levels) = 1 and array_lower(year_levels, 1) = 1),
  constraint mock_exams_any_year_alone check (not (any_year and cardinality(year_levels) > 0))
);

comment on table public.mock_exams is
  'Mock tests made of components. Admin-only through RLS; takers use the mock_exam_* and mock_component_* functions.';

alter table public.mock_tests
  add column exam_id  uuid references public.mock_exams (id) on delete cascade,
  add column position int check (position >= 1),
  add column weight   smallint check (weight between 0 and 100),
  add constraint mock_tests_component_fields check (
    (exam_id is null and position is null and weight is null)
    or (exam_id is not null and position is not null and weight is not null)),
  add constraint mock_tests_component_stays_draft check (exam_id is null or status = 'draft'),
  add constraint mock_tests_exam_position_key unique (exam_id, position) deferrable initially immediate;

comment on column public.mock_tests.exam_id is
  'Set: this row is a component of a mock exam and title is its name. Null: a single test.';
comment on column public.mock_tests.weight is
  'Whole percentage of the exam''s final score. The components of a released exam total 100.';

alter table private.mock_test_codes
  alter column test_id drop not null,
  add column exam_id uuid references public.mock_exams (id) on delete cascade,
  add constraint mock_test_codes_one_target check (num_nonnulls(test_id, exam_id) = 1);

create index mock_test_codes_exam_idx on private.mock_test_codes (exam_id, created_at);
create unique index mock_test_codes_one_per_exam_taker on private.mock_test_codes (exam_id, used_by)
  where used_by is not null;

revoke all on public.mock_exams from anon, authenticated;
grant select, delete on public.mock_exams to authenticated;
grant insert (title, instructions, opens_at, closes_at, results_at, needs_code, show_component_scores,
              subject, stream, year_levels, any_year),
      update (title, instructions, opens_at, closes_at, results_at, needs_code, show_component_scores,
              subject, stream, year_levels, any_year)
  on public.mock_exams to authenticated;

-- Components are made only by mock_exam_add_component, so exam_id and position get no grant.
grant update (weight) on public.mock_tests to authenticated;

alter table public.mock_exams enable row level security;

create policy mock_exams_admin_select on public.mock_exams
  for select to authenticated using ((select private.is_admin()));
create policy mock_exams_admin_insert on public.mock_exams
  for insert to authenticated with check ((select private.is_admin()));
create policy mock_exams_admin_update on public.mock_exams
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy mock_exams_admin_delete on public.mock_exams
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Time and scoring helpers
-- ---------------------------------------------------------------------------

-- 11:59 pm Melbourne on the first Monday-to-Friday after the closing day. Public holidays are not
-- skipped: the admin moves the date.
create function private.mock_default_results_at(closes timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select ((d + case extract(isodow from d) when 5 then 3 when 6 then 2 else 1 end) + time '23:59')
           at time zone 'Australia/Melbourne'
  from (select (closes at time zone 'Australia/Melbourne')::date as d) day
$$;

-- When a component ends for the clock on screen, and the last moment an answer is taken: a minute
-- of grace after the time limit, none after closing.
create function private.mock_component_deadline(started timestamptz, minutes int, closes timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select least(started + make_interval(mins => minutes), closes)
$$;

create function private.mock_component_cutoff(started timestamptz, minutes int, closes timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select least(started + make_interval(mins => minutes, secs => 60), closes)
$$;

-- Scores a component attempt from its saved answers. Nothing returns the numbers to a taker.
create function private.mock_finalise_attempt(target_attempt uuid)
returns void
language sql
volatile
set search_path = ''
as $$
  update public.mock_test_attempts a
  set submitted_at = least(clock_timestamp(),
                           private.mock_component_deadline(a.started_at, t.time_limit_minutes, e.closes_at)),
      total = (select coalesce(sum(q.marks), 0) from public.mock_test_questions q where q.test_id = a.test_id),
      score = (select coalesce(sum(q.marks), 0)
               from public.mock_test_answers ans
               join public.mock_test_questions q on q.id = ans.question_id
               where ans.attempt_id = a.id and ans.selected_option = q.correct_option)
  from public.mock_tests t
  join public.mock_exams e on e.id = t.exam_id
  where a.id = target_attempt and t.id = a.test_id and a.submitted_at is null
$$;

-- Attempts past their last moment count as finished. taker null: everyone's.
create function private.mock_finalise_expired(target_exam uuid, taker uuid)
returns void
language plpgsql
volatile
set search_path = ''
as $$
declare
  expired uuid;
begin
  for expired in
    select a.id
    from public.mock_test_attempts a
    join public.mock_tests t on t.id = a.test_id
    join public.mock_exams e on e.id = t.exam_id
    where e.id = target_exam and a.submitted_at is null
      and (taker is null or a.profile_id = taker)
      and private.mock_component_cutoff(a.started_at, t.time_limit_minutes, e.closes_at) <= clock_timestamp()
    for update of a
  loop
    perform private.mock_finalise_attempt(expired);
  end loop;
end;
$$;

create function private.mock_exam_unlocked(target uuid, taker uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.mock_exams e where e.id = target and not e.needs_code)
      or exists (select 1 from private.mock_test_codes c where c.exam_id = target and c.used_by = taker)
$$;

-- Volatile so that a trigger which waited behind a release reads the released row.
create function private.mock_exam_released(target uuid)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  select exists (select 1 from public.mock_exams e where e.id = target and e.status = 'released')
$$;

-- ---------------------------------------------------------------------------
-- Triggers: dates, tags and what is frozen
-- ---------------------------------------------------------------------------

create function private.check_mock_exam()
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

  if new.results_at is null and new.closes_at is not null then
    new.results_at := private.mock_default_results_at(new.closes_at);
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
      if new.closes_at is null or new.closes_at < old.closes_at then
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

create trigger mock_exams_check
  before insert or update or delete on public.mock_exams
  for each row execute function private.check_mock_exam();

create trigger mock_exams_set_updated_at
  before update on public.mock_exams
  for each row execute function private.set_updated_at();

-- A component of a released exam can't change or go. A single test never becomes a component.
create function private.check_mock_component()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.exam_id is distinct from old.exam_id then
    raise exception 'mock_released';
  end if;
  -- A release in progress holds the exam row: wait for it, then read what it committed.
  perform 1 from public.mock_exams e where e.id = old.exam_id for share;
  if old.exam_id is null or not private.mock_exam_released(old.exam_id) then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'DELETE'
     or (new.title, new.instructions, new.pass_mark, new.time_limit_minutes, new.weight, new.position)
        is distinct from
        (old.title, old.instructions, old.pass_mark, old.time_limit_minutes, old.weight, old.position) then
    raise exception 'mock_released';
  end if;
  return new;
end;
$$;

create trigger mock_tests_check_component
  before update or delete on public.mock_tests
  for each row execute function private.check_mock_component();

-- Questions and reading texts of a released exam's components are frozen. Named to run after the
-- existing *_check triggers.
create function private.check_mock_component_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owning_test uuid := case when tg_op = 'DELETE' then old.test_id else new.test_id end;
begin
  -- Updates and deletes don't lock the component row, so lock the exam: a release holds it, and
  -- this write then reads what the release committed.
  perform 1 from public.mock_exams e
  join public.mock_tests t on t.exam_id = e.id
  where t.id = owning_test
  for share of e;
  if exists (select 1 from public.mock_tests t
             where t.id = owning_test and private.mock_exam_released(t.exam_id)) then
    raise exception 'mock_released';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger mock_test_questions_check_exam
  before insert or update or delete on public.mock_test_questions
  for each row execute function private.check_mock_component_content();

create trigger mock_test_passages_check_exam
  before insert or update or delete on public.mock_test_passages
  for each row execute function private.check_mock_component_content();

-- The closing time is a hard cut: no component answer is saved from it on.
create function private.check_mock_answer_window()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.mock_test_attempts a
    join public.mock_tests t on t.id = a.test_id
    join public.mock_exams e on e.id = t.exam_id
    where a.id = new.attempt_id and e.closes_at <= clock_timestamp()
  ) then
    raise exception 'mock_closed';
  end if;
  return new;
end;
$$;

create trigger mock_test_answers_check_window
  before insert or update on public.mock_test_answers
  for each row execute function private.check_mock_answer_window();

revoke execute on function private.mock_default_results_at(timestamptz) from public, anon, authenticated;
revoke execute on function private.mock_component_deadline(timestamptz, int, timestamptz) from public, anon, authenticated;
revoke execute on function private.mock_component_cutoff(timestamptz, int, timestamptz) from public, anon, authenticated;
revoke execute on function private.mock_finalise_attempt(uuid) from public, anon, authenticated;
revoke execute on function private.mock_finalise_expired(uuid, uuid) from public, anon, authenticated;
revoke execute on function private.mock_exam_unlocked(uuid, uuid) from public, anon, authenticated;
revoke execute on function private.mock_exam_released(uuid) from public, anon, authenticated;
revoke execute on function private.check_mock_exam() from public, anon, authenticated;
revoke execute on function private.check_mock_component() from public, anon, authenticated;
revoke execute on function private.check_mock_component_content() from public, anon, authenticated;
revoke execute on function private.check_mock_answer_window() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Figures: a component's picture is seen only while the caller's attempt runs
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
      where q.figure_path = object_name and a.submitted_at is null
        and private.mock_component_cutoff(a.started_at, t.time_limit_minutes, e.closes_at) > clock_timestamp()
    )
  )
$$;

create or replace function private.is_released_mock_figure(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.mock_test_questions q
    join public.mock_tests t on t.id = q.test_id
    left join public.mock_exams e on e.id = t.exam_id
    where q.figure_path = object_name and (t.status = 'released' or e.status = 'released')
  )
$$;

-- ---------------------------------------------------------------------------
-- Existing functions: ignore or refuse components
-- ---------------------------------------------------------------------------

-- 20261120100000's, plus "exam_id is null".
create or replace function public.mock_tests_admin_list()
returns table (
  id              uuid,
  title           text,
  status          text,
  question_count  int,
  submitted_count int,
  created_by_name text,
  created_at      timestamptz,
  updated_at      timestamptz,
  released_at     timestamptz,
  closes_at       timestamptz,
  subject         text,
  stream          text,
  year_levels     smallint[],
  any_year        boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  return query
    select t.id, t.title, t.status,
           (select count(*) from public.mock_test_questions q where q.test_id = t.id)::int,
           (select count(*) from public.mock_test_attempts a
            where a.test_id = t.id and a.submitted_at is not null)::int,
           p.full_name,
           t.created_at, t.updated_at, t.released_at, t.closes_at,
           t.subject, t.stream, t.year_levels, t.any_year
    from public.mock_tests t
    left join public.profiles p on p.id = t.created_by
    where t.exam_id is null
    order by t.updated_at desc, t.id;
end;
$$;

-- 20261120100000's, refusing a component.
create or replace function public.mock_release(target uuid, closes timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  test record;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  select t.status, t.subject, t.stream, t.year_levels, t.any_year into test
  from public.mock_tests t
  where t.id = target and t.exam_id is null
  for update;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if test.status <> 'draft' then
    raise exception 'invalid_status';
  end if;
  if not exists (select 1 from public.mock_test_questions q where q.test_id = target) then
    raise exception 'mock_no_questions';
  end if;
  if closes <= now() then
    raise exception 'mock_closes_in_past';
  end if;
  if not (test.subject is not null and test.stream is not null
          and (test.any_year or cardinality(test.year_levels) > 0)) then
    raise exception 'mock_tags_missing';
  end if;

  update public.mock_tests
  set status = 'released', released_at = now(), released_by = auth.uid(), closes_at = closes
  where id = target;
end;
$$;

-- 20261204100000's, refusing a component.
create or replace function public.mock_make_codes(target uuid, how_many int)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  test record;
  made int := 0;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if how_many is null or how_many < 1 or how_many > 200 then
    raise exception 'invalid_input';
  end if;

  select t.id, t.title, t.needs_code, (t.closes_at is not null and t.closes_at <= clock_timestamp()) as closed
  into test
  from public.mock_tests t
  where t.id = target and t.exam_id is null
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if not test.needs_code then
    raise exception 'mock_no_code_needed';
  end if;
  if test.closed then
    raise exception 'mock_closed';
  end if;

  while made < how_many loop
    insert into private.mock_test_codes (test_id, code, created_by)
    values (target, private.mock_new_code(), auth.uid())
    on conflict (code) do nothing;
    if found then
      made := made + 1;
    end if;
  end loop;

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'mock_codes_made',
          jsonb_build_object('test_id', target, 'test_title', test.title, 'count', made));
  return made;
end;
$$;

-- 20261204100000's, finding a code of a test or of an exam.
create or replace function public.mock_cancel_code(target uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  found_code record;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  select c.id, c.code, c.test_id, c.exam_id, c.used_at, c.cancelled_at,
         coalesce((select t.title from public.mock_tests t where t.id = c.test_id),
                  (select e.title from public.mock_exams e where e.id = c.exam_id)) as title
  into found_code
  from private.mock_test_codes c
  where c.id = target
  for update;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if found_code.used_at is not null then
    raise exception 'mock_code_used';
  end if;
  if found_code.cancelled_at is not null then
    return;
  end if;

  update private.mock_test_codes c
  set cancelled_at = now(), cancelled_by = auth.uid()
  where c.id = found_code.id;

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'mock_code_cancelled',
          jsonb_strip_nulls(jsonb_build_object(
            'test_id', found_code.test_id, 'exam_id', found_code.exam_id,
            'test_title', found_code.title, 'code', found_code.code)));
end;
$$;

-- 20261204100000's. "is distinct from": an exam's code has no test_id, and without it a single
-- test would accept and use up that code.
create or replace function public.mock_redeem_code(target uuid, code text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  test record;
  recent_tries int;
  normalised text;
  found_code private.mock_test_codes%rowtype;
  reason text;
begin
  select t.id, t.title, t.needs_code, (t.closes_at is not null and t.closes_at <= clock_timestamp()) as closed
  into test
  from public.mock_tests t
  where t.id = target and t.status = 'released'
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  if private.mock_unlocked(target, me) then
    return jsonb_build_object('outcome', 'unlocked');
  end if;
  if test.closed then
    return jsonb_build_object('outcome', 'refused', 'reason', 'closed');
  end if;

  delete from private.mock_test_code_tries t
  where t.profile_id = me and t.tried_at < clock_timestamp() - interval '15 minutes';
  select count(*)::int into recent_tries from private.mock_test_code_tries t where t.profile_id = me;
  if recent_tries >= 10 then
    return jsonb_build_object('outcome', 'refused', 'reason', 'too_many_tries');
  end if;

  normalised := upper(regexp_replace(coalesce(mock_redeem_code.code, ''), '[[:space:]-]', '', 'g'));
  select c.* into found_code from private.mock_test_codes c where c.code = normalised for update;
  reason := case
    when not found then 'unknown'
    when found_code.test_id is distinct from target then 'other_test'
    when found_code.cancelled_at is not null then 'cancelled'
    when found_code.used_at is not null then 'used'
  end;
  if reason is not null then
    insert into private.mock_test_code_tries (profile_id) values (me);
    return jsonb_build_object('outcome', 'refused', 'reason', reason);
  end if;

  begin
    update private.mock_test_codes c
    set used_by = me, used_at = now()
    where c.id = found_code.id;
  exception when unique_violation then
    return jsonb_build_object('outcome', 'unlocked');
  end;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'mock_code_used', me,
          jsonb_build_object('test_id', target, 'test_title', test.title, 'code', found_code.code));
  return jsonb_build_object('outcome', 'unlocked');
end;
$$;

-- 20261204100000's, refusing a component.
create or replace function public.mock_test_results(target uuid)
returns table (
  attempt_id   uuid,
  taker_name   text,
  submitted_at timestamptz,
  score        int,
  total        int,
  percentage   int,
  passed       boolean,
  total_rows   bigint,
  code         text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  test_pass int;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  select t.pass_mark::int into test_pass
  from public.mock_tests t where t.id = target and t.exam_id is null;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  return query
    select a.id,
           coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(s.full_name), '')),
           a.submitted_at, a.score::int, a.total::int,
           private.mock_percentage(a.score::int, a.total::int),
           private.mock_passed(a.score::int, a.total::int, test_pass),
           count(*) over (),
           c.code
    from public.mock_test_attempts a
    join public.profiles p on p.id = a.profile_id
    left join public.students s on s.profile_id = p.id
    left join private.mock_test_codes c on c.test_id = a.test_id and c.used_by = a.profile_id
    where a.test_id = target and a.submitted_at is not null
    order by a.submitted_at desc, a.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin functions for exams
-- ---------------------------------------------------------------------------

create function private.require_mock_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
end;
$$;

-- Locks a draft exam, so components can't be added or moved while it is being released.
create function private.lock_draft_mock_exam(target uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  exam_status text;
begin
  select e.status into exam_status from public.mock_exams e where e.id = target for update;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if exam_status <> 'draft' then
    raise exception 'mock_released';
  end if;
end;
$$;

revoke execute on function private.require_mock_admin() from public, anon, authenticated;
revoke execute on function private.lock_draft_mock_exam(uuid) from public, anon, authenticated;

create function public.mock_exams_admin_list()
returns table (
  id              uuid,
  title           text,
  status          text,
  opens_at        timestamptz,
  closes_at       timestamptz,
  results_at      timestamptz,
  component_count int,
  question_count  int,
  taker_count     int,
  updated_at      timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_mock_admin();
  return query
    select e.id, e.title, e.status, e.opens_at, e.closes_at, e.results_at,
           (select count(*) from public.mock_tests t where t.exam_id = e.id)::int,
           (select count(*) from public.mock_test_questions q
            join public.mock_tests t on t.id = q.test_id where t.exam_id = e.id)::int,
           (select count(distinct a.profile_id) from public.mock_test_attempts a
            join public.mock_tests t on t.id = a.test_id where t.exam_id = e.id)::int,
           greatest(e.updated_at,
                    coalesce((select max(t.updated_at) from public.mock_tests t where t.exam_id = e.id),
                             e.updated_at))
    from public.mock_exams e
    order by 10 desc, e.id;
end;
$$;

create function public.mock_exam_add_component(
  target uuid,
  name text,
  instructions text,
  minutes int,
  weighting int,
  pass int default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  added uuid;
begin
  perform private.require_mock_admin();
  perform private.lock_draft_mock_exam(target);

  insert into public.mock_tests
    (title, instructions, time_limit_minutes, weight, pass_mark, exam_id, position, created_by)
  values (
    btrim(name), coalesce(mock_exam_add_component.instructions, ''), minutes, coalesce(weighting, 0),
    pass, target,
    coalesce((select max(t.position) from public.mock_tests t where t.exam_id = target), 0) + 1,
    auth.uid()
  )
  returning id into added;
  return added;
end;
$$;

-- Move a component up (-1) or down (+1), by swapping with the nearest neighbour.
create function public.mock_exam_move_component(target uuid, step int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owning_exam uuid;
  moving_position int;
  neighbour record;
begin
  perform private.require_mock_admin();
  if step is null or step not in (-1, 1) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select t.exam_id into owning_exam from public.mock_tests t where t.id = target;
  if owning_exam is null then
    perform private.raise_mock_not_found();
  end if;
  perform private.lock_draft_mock_exam(owning_exam);

  select t.position into moving_position from public.mock_tests t where t.id = target;
  select t.id, t.position into neighbour
  from public.mock_tests t
  where t.exam_id = owning_exam
    and (case when step < 0 then t.position < moving_position else t.position > moving_position end)
  order by case when step < 0 then -t.position else t.position end
  limit 1;
  if not found then
    return;
  end if;

  update public.mock_tests t
  set position = case when t.id = target then neighbour.position else moving_position end
  where t.id in (target, neighbour.id);
end;
$$;

-- Whole percentages that total 100: the first components take the remainder.
create function public.mock_exam_split_weights(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_mock_admin();
  perform private.lock_draft_mock_exam(target);

  update public.mock_tests t
  set weight = 100 / ranked.parts + case when ranked.n <= 100 % ranked.parts then 1 else 0 end
  from (select c.id, row_number() over (order by c.position) as n, count(*) over () as parts
        from public.mock_tests c where c.exam_id = target) ranked
  where t.id = ranked.id;
end;
$$;

create function public.mock_exam_release(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  exam record;
begin
  perform private.require_mock_admin();
  select e.status, e.opens_at, e.closes_at, e.results_at into exam
  from public.mock_exams e where e.id = target for update;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if exam.status <> 'draft' then
    raise exception 'invalid_status';
  end if;
  -- With the exam lock above, question writes finish before the checks below or wait.
  perform 1 from public.mock_tests t where t.exam_id = target order by t.id for update;

  if exam.opens_at is null or exam.closes_at is null or exam.results_at is null then
    raise exception 'mock_dates_missing';
  end if;
  if exam.opens_at >= exam.closes_at or exam.results_at < exam.closes_at then
    raise exception 'mock_dates_order';
  end if;
  if exam.closes_at <= now() then
    raise exception 'mock_closes_in_past';
  end if;
  if not exists (select 1 from public.mock_tests t where t.exam_id = target) then
    raise exception 'mock_no_components';
  end if;
  if exists (select 1 from public.mock_tests t where t.exam_id = target
             and not exists (select 1 from public.mock_test_questions q where q.test_id = t.id)) then
    raise exception 'mock_component_no_questions';
  end if;
  if exists (select 1 from public.mock_tests t
             where t.exam_id = target and t.time_limit_minutes is null) then
    raise exception 'mock_component_no_time_limit';
  end if;
  if (select sum(t.weight) from public.mock_tests t where t.exam_id = target) <> 100 then
    raise exception 'mock_weights_total';
  end if;

  update public.mock_exams
  set status = 'released', released_at = now(), released_by = auth.uid()
  where id = target;
end;
$$;

-- Back to draft, only while nobody has finished a component.
create function public.mock_exam_withdraw(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  exam_status text;
begin
  perform private.require_mock_admin();
  select e.status into exam_status from public.mock_exams e where e.id = target for update;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if exam_status <> 'released' then
    raise exception 'invalid_status';
  end if;
  -- First: an attempt whose time ran out counts as finished and must not be deleted.
  perform private.mock_finalise_expired(target, null);
  if exists (select 1 from public.mock_test_attempts a
             join public.mock_tests t on t.id = a.test_id
             where t.exam_id = target and a.submitted_at is not null) then
    raise exception 'mock_has_attempts';
  end if;

  delete from public.mock_test_attempts a
  using public.mock_tests t
  where t.id = a.test_id and t.exam_id = target and a.submitted_at is null;

  update public.mock_exams
  set status = 'draft', released_at = null, released_by = null
  where id = target;
end;
$$;

create function public.mock_exam_make_codes(target uuid, how_many int)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  exam record;
  made int := 0;
begin
  perform private.require_mock_admin();
  if how_many is null or how_many < 1 or how_many > 200 then
    raise exception 'invalid_input';
  end if;

  select e.title, e.needs_code, coalesce(e.closes_at <= clock_timestamp(), false) as closed
  into exam
  from public.mock_exams e where e.id = target for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if not exam.needs_code then
    raise exception 'mock_no_code_needed';
  end if;
  if exam.closed then
    raise exception 'mock_closed';
  end if;

  while made < how_many loop
    insert into private.mock_test_codes (exam_id, code, created_by)
    values (target, private.mock_new_code(), auth.uid())
    on conflict (code) do nothing;
    if found then
      made := made + 1;
    end if;
  end loop;

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'mock_codes_made',
          jsonb_build_object('exam_id', target, 'test_title', exam.title, 'count', made));
  return made;
end;
$$;

create function public.mock_exam_codes(target uuid)
returns table (
  id           uuid,
  code         text,
  created_at   timestamptz,
  used_at      timestamptz,
  used_by_name text,
  cancelled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_mock_admin();
  perform 1 from public.mock_exams e where e.id = target;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  return query
    select c.id, c.code, c.created_at, c.used_at,
           coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(s.full_name), '')),
           c.cancelled_at
    from private.mock_test_codes c
    left join public.profiles p on p.id = c.used_by
    left join public.students s on s.profile_id = p.id
    where c.exam_id = target
    order by c.created_at, c.code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Taker functions for exams. None returns a score, a correct answer or an explanation.
-- ---------------------------------------------------------------------------

-- Released exams that haven't closed, and closed ones the caller took part in.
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
  any_year        boolean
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
           e.subject, e.stream, e.year_levels, e.any_year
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

-- One exam with its components and how far the caller has got.
create function public.mock_exam_open(target uuid)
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

-- Uses an exam's code. Same reasons and try limit as mock_redeem_code. A code can be used before
-- the exam opens.
create function public.mock_redeem_exam_code(target uuid, code text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam record;
  recent_tries int;
  normalised text;
  found_code private.mock_test_codes%rowtype;
  reason text;
begin
  select e.title, coalesce(e.closes_at <= clock_timestamp(), false) as closed into exam
  from public.mock_exams e where e.id = target and e.status = 'released' for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  if private.mock_exam_unlocked(target, me) then
    return jsonb_build_object('outcome', 'unlocked');
  end if;
  if exam.closed then
    return jsonb_build_object('outcome', 'refused', 'reason', 'closed');
  end if;

  delete from private.mock_test_code_tries t
  where t.profile_id = me and t.tried_at < clock_timestamp() - interval '15 minutes';
  select count(*)::int into recent_tries from private.mock_test_code_tries t where t.profile_id = me;
  if recent_tries >= 10 then
    return jsonb_build_object('outcome', 'refused', 'reason', 'too_many_tries');
  end if;

  normalised := upper(regexp_replace(coalesce(mock_redeem_exam_code.code, ''), '[[:space:]-]', '', 'g'));
  select c.* into found_code from private.mock_test_codes c where c.code = normalised for update;
  reason := case
    when not found then 'unknown'
    when found_code.exam_id is distinct from target then 'other_test'
    when found_code.cancelled_at is not null then 'cancelled'
    when found_code.used_at is not null then 'used'
  end;
  if reason is not null then
    insert into private.mock_test_code_tries (profile_id) values (me);
    return jsonb_build_object('outcome', 'refused', 'reason', reason);
  end if;

  begin
    update private.mock_test_codes c set used_by = me, used_at = now() where c.id = found_code.id;
  exception when unique_violation then
    return jsonb_build_object('outcome', 'unlocked');
  end;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'mock_code_used', me,
          jsonb_build_object('exam_id', target, 'test_title', exam.title, 'code', found_code.code));
  return jsonb_build_object('outcome', 'unlocked');
end;
$$;

-- The released exam a component belongs to, held for share so a withdraw or a date change waits.
create function private.lock_released_mock_component(target uuid)
returns public.mock_exams
language plpgsql
set search_path = ''
as $$
declare
  exam public.mock_exams%rowtype;
begin
  select e.* into exam
  from public.mock_exams e
  join public.mock_tests t on t.exam_id = e.id
  where t.id = target and e.status = 'released'
  for share of e;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  return exam;
end;
$$;

revoke execute on function private.lock_released_mock_component(uuid) from public, anon, authenticated;

-- Start, or nothing at all when this component is already started or finished.
create function public.mock_component_start(target uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target);
begin
  if not private.mock_exam_unlocked(exam.id, me) then
    raise exception 'mock_locked';
  end if;
  if clock_timestamp() < exam.opens_at then
    raise exception 'mock_not_open';
  end if;
  if clock_timestamp() >= exam.closes_at then
    raise exception 'mock_closed';
  end if;

  -- One person's starts in one exam go one at a time, so two tabs can't start two components.
  perform pg_advisory_xact_lock(hashtextextended(exam.id::text || me::text, 0));
  perform private.mock_finalise_expired(exam.id, me);
  if exists (select 1 from public.mock_test_attempts a
             join public.mock_tests t on t.id = a.test_id
             where t.exam_id = exam.id and t.id <> target and a.profile_id = me and a.submitted_at is null) then
    raise exception 'mock_component_running';
  end if;

  insert into public.mock_test_attempts (test_id, profile_id)
  values (target, me)
  on conflict (test_id, profile_id) do nothing;
end;
$$;

-- The paper of a component, in mock_test_open's shape. Questions come back only while the caller's
-- attempt is running.
create function public.mock_component_open(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target);
  component public.mock_tests%rowtype;
  attempt public.mock_test_attempts%rowtype;
  state text;
  questions jsonb := '[]'::jsonb;
begin
  if not private.mock_exam_unlocked(exam.id, me) then
    raise exception 'mock_locked';
  end if;
  perform private.mock_finalise_expired(exam.id, me);
  select t.* into component from public.mock_tests t where t.id = target;
  select a.* into attempt from public.mock_test_attempts a where a.test_id = target and a.profile_id = me;
  -- Outside the window there is nothing to show someone who never started it.
  if attempt.id is null
     and (clock_timestamp() < exam.opens_at or clock_timestamp() >= exam.closes_at) then
    perform private.raise_mock_not_found();
  end if;

  state := case when attempt.id is null then 'not_started'
                when attempt.submitted_at is null then 'in_progress'
                else 'submitted' end;

  if state = 'in_progress' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id,
      'position', q.position,
      'prompt', q.prompt,
      'figure_path', q.figure_path,
      'options', to_jsonb(q.options),
      'marks', q.marks,
      'selected_option', ans.selected_option
    ) order by q.position), '[]'::jsonb)
    into questions
    from public.mock_test_questions q
    left join public.mock_test_answers ans on ans.question_id = q.id and ans.attempt_id = attempt.id
    where q.test_id = target;
  end if;

  return jsonb_build_object(
    'id', component.id,
    'exam_id', exam.id,
    'title', component.title,
    'instructions', component.instructions,
    'status', state,
    'question_count', (select count(*) from public.mock_test_questions q where q.test_id = target),
    'total_marks', (select coalesce(sum(q.marks), 0)::int
                    from public.mock_test_questions q where q.test_id = target),
    'closes_at', exam.closes_at,
    'seconds_left', case when state = 'in_progress' then greatest(0, floor(extract(epoch from
        private.mock_component_deadline(attempt.started_at, component.time_limit_minutes, exam.closes_at)
        - clock_timestamp())))::int end,
    'questions', questions
  );
end;
$$;

-- The reading texts of a component while the caller's attempt is running.
create function public.mock_component_passages(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target);
begin
  perform private.mock_finalise_expired(exam.id, me);
  if not exists (select 1 from public.mock_test_attempts a
                 where a.test_id = target and a.profile_id = me and a.submitted_at is null) then
    perform private.raise_mock_not_found();
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id,
      'kind', p.kind,
      'title', p.title,
      'byline', p.byline,
      'body', p.body,
      'source', p.source,
      'question_ids', (select jsonb_agg(q.id order by q.position)
                       from public.mock_test_questions q where q.passage_id = p.id)
    ))
    from public.mock_test_passages p
    where p.test_id = target
  ), '[]'::jsonb);
end;
$$;

create function public.mock_component_save_answer(
  target_test uuid,
  target_question uuid,
  chosen_option int
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target_test);
  attempt record;
  option_count int;
begin
  select a.id, a.submitted_at, a.started_at into attempt
  from public.mock_test_attempts a
  where a.test_id = target_test and a.profile_id = me
  for update;
  if not found then
    raise exception 'mock_not_started';
  end if;
  if clock_timestamp() >= exam.closes_at then
    raise exception 'mock_closed';
  end if;
  if clock_timestamp() >= (select private.mock_component_cutoff(attempt.started_at, t.time_limit_minutes, exam.closes_at)
                           from public.mock_tests t where t.id = target_test) then
    raise exception 'mock_time_up';
  end if;
  if attempt.submitted_at is not null then
    raise exception 'already_submitted';
  end if;

  select cardinality(q.options) into option_count
  from public.mock_test_questions q
  where q.id = target_question and q.test_id = target_test;
  if not found then
    raise exception 'invalid_question';
  end if;
  if chosen_option is null or chosen_option < 0 or chosen_option >= option_count then
    raise exception 'invalid_option';
  end if;

  insert into public.mock_test_answers (attempt_id, question_id, selected_option)
  values (attempt.id, target_question, chosen_option)
  on conflict (attempt_id, question_id) do update set selected_option = excluded.selected_option;
end;
$$;

-- Hands a component in. A blank one is allowed: no answer key is shown, and it scores 0.
create function public.mock_component_submit(target uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target);
  attempt_id uuid;
begin
  select a.id into attempt_id from public.mock_test_attempts a
  where a.test_id = target and a.profile_id = me
  for update;
  if not found then
    raise exception 'mock_not_started';
  end if;
  perform private.mock_finalise_attempt(attempt_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges: nobody, then authenticated (each function checks its own caller).
-- ---------------------------------------------------------------------------

do $$
declare
  f text;
begin
  foreach f in array array[
    'mock_exams_admin_list()', 'mock_exam_add_component(uuid, text, text, int, int, int)',
    'mock_exam_move_component(uuid, int)', 'mock_exam_split_weights(uuid)', 'mock_exam_release(uuid)',
    'mock_exam_withdraw(uuid)', 'mock_exam_make_codes(uuid, int)', 'mock_exam_codes(uuid)',
    'mock_exams_for_me()', 'mock_exam_open(uuid)', 'mock_redeem_exam_code(uuid, text)',
    'mock_component_start(uuid)', 'mock_component_open(uuid)', 'mock_component_passages(uuid)',
    'mock_component_save_answer(uuid, uuid, int)', 'mock_component_submit(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
