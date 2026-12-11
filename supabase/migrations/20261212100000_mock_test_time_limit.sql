-- Mock test time limit. Additive: one optional column, one read function and two triggers; no
-- existing function, table or policy is changed. A test without a limit behaves as before.

alter table public.mock_tests
  add column time_limit_minutes smallint check (time_limit_minutes between 1 and 240);

grant insert (time_limit_minutes), update (time_limit_minutes) on public.mock_tests to authenticated;

-- Frozen once released, like the title and the pass mark.
create function private.check_mock_time_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'released' and new.status = 'released'
     and new.time_limit_minutes is distinct from old.time_limit_minutes then
    raise exception 'mock_released';
  end if;
  return new;
end;
$$;

create trigger mock_tests_check_time_limit
  before update on public.mock_tests
  for each row execute function private.check_mock_time_limit();

-- The server keeps the time: no answer is saved once the limit has passed. The minute of grace
-- covers a save already on its way. Submitting stays possible and scores what was saved.
create function private.check_mock_answer_time()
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
    where a.id = new.attempt_id
      and t.time_limit_minutes is not null
      and clock_timestamp() > a.started_at + make_interval(mins => t.time_limit_minutes, secs => 60)
  ) then
    raise exception 'mock_time_up';
  end if;
  return new;
end;
$$;

create trigger mock_test_answers_check_time
  before insert or update on public.mock_test_answers
  for each row execute function private.check_mock_answer_time();

revoke execute on function private.check_mock_time_limit() from public, anon, authenticated;
revoke execute on function private.check_mock_answer_time() from public, anon, authenticated;

-- What the cover page and the countdown need. Seen by the same people as mock_test_open: a released
-- test, and once closed only by someone who submitted it. Gives counts and time, never questions.
create function public.mock_test_cover(target uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me      uuid := private.require_mock_taker();
  test    record;
  attempt record;
begin
  select t.time_limit_minutes::int as minutes,
         (t.closes_at is not null and t.closes_at <= clock_timestamp()) as closed
  into test
  from public.mock_tests t
  where t.id = target and t.status = 'released';
  if not found then
    perform private.raise_mock_not_found();
  end if;

  select a.id, a.started_at, a.submitted_at into attempt
  from public.mock_test_attempts a
  where a.test_id = target and a.profile_id = me;

  if test.closed and attempt.submitted_at is null then
    perform private.raise_mock_not_found();
  end if;

  return jsonb_build_object(
    'time_limit_minutes', test.minutes,
    'seconds_left', case
      when attempt.id is null or attempt.submitted_at is not null or test.minutes is null then null
      else greatest(0, floor(extract(epoch from
             attempt.started_at + make_interval(mins => test.minutes) - clock_timestamp())))::int
      end,
    'figure_questions', (select count(*) from public.mock_test_questions q
                         where q.test_id = target and q.figure_path is not null),
    'option_count', (select max(cardinality(q.options)) from public.mock_test_questions q
                     where q.test_id = target)
  );
end;
$$;

revoke execute on function public.mock_test_cover(uuid) from public, anon;
grant execute on function public.mock_test_cover(uuid) to authenticated;
