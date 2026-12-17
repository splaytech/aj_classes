-- Mock test components: close expired attempts from the database clock (docs/delivery/
-- 2026-12-16-mock-test-components). Until now an attempt past its time was closed the next time
-- anyone looked at the exam, so its status could read "in progress" long after the time was up.
-- This closes them once a minute, whether or not anyone looks. The rule itself is unchanged:
-- the last moment is the time limit plus a minute of grace, never after closing.

create function private.mock_finalise_all_expired()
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
    where a.submitted_at is null
      and private.mock_component_cutoff(a.started_at, t.time_limit_minutes, e.closes_at) <= clock_timestamp()
    for update of a skip locked
  loop
    perform private.mock_finalise_attempt(expired);
  end loop;
end;
$$;

revoke execute on function private.mock_finalise_all_expired() from public, anon, authenticated;

-- cron.schedule replaces a job of the same name, so re-running this is safe. Kill switch:
-- select cron.unschedule('mock-close-expired');
select cron.schedule('mock-close-expired', '* * * * *', $$select private.mock_finalise_all_expired()$$);
