-- Percentile (docs/delivery/2026-12-11-mock-test-percentile): mock_test_open gives a submitted
-- taker the share of the other submitted attempts that scored lower, from 10 attempts up. It
-- returns that one number and nothing about anyone else.

begin;
select no_plan();
select tests.remove_all_accounts();
delete from public.mock_tests;

select tests.create_sign_up(('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid,
                            format('taker%s@test.local', n))
from generate_series(1, 12) n;

-- T1: 9 submitted (below the minimum). T2: 10 submitted plus one still in progress.
insert into public.mock_tests (id, title, subject, stream, any_year, needs_code) values
  ('00000000-0000-0000-0000-00000000f001', 'Nine', 'maths', 'naplan', true, false),
  ('00000000-0000-0000-0000-00000000f002', 'Ten', 'maths', 'naplan', true, false);
insert into public.mock_test_questions (test_id, prompt, options, correct_option, marks)
select id, 'One?', array['a','b'], 1, 10 from public.mock_tests;
update public.mock_tests set status = 'released', released_at = now();

insert into public.mock_test_attempts (test_id, profile_id, submitted_at, score, total)
select '00000000-0000-0000-0000-00000000f001',
       ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, now(), n, 10
from generate_series(1, 9) n;

-- Takers 1..10 score 2, 3, 3, 3, 5, 6, 7, 8, 10, 10. Taker 11 only started.
insert into public.mock_test_attempts (test_id, profile_id, submitted_at, score, total)
select '00000000-0000-0000-0000-00000000f002',
       ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, now(),
       (array[2,3,3,3,5,6,7,8,10,10])[n], 10
from generate_series(1, 10) n;
insert into public.mock_test_attempts (test_id, profile_id)
values ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-000000000011');

create function pg_temp.open_as(taker int, test int) returns jsonb language plpgsql as $$
begin
  perform tests.authenticate_as(('00000000-0000-0000-0000-0000000000' || lpad(taker::text, 2, '0'))::uuid);
  return public.mock_test_open(('00000000-0000-0000-0000-00000000f00' || test)::uuid);
end;
$$;

select is(pg_temp.open_as(9, 1)->>'percentile', null, 'Nine submitted: no percentile');
select is(pg_temp.open_as(9, 2)->>'percentile', '88', 'Top scorer: 8 of the 9 others are lower, rounded down');
select is(pg_temp.open_as(10, 2)->>'percentile', '88', 'A tie is not higher, so both tied get the same');
select is(pg_temp.open_as(5, 2)->>'percentile', '44', 'Middle: 4 of 9 lower');
select is(pg_temp.open_as(2, 2)->>'percentile', '11', 'Three tied: only the 1 lower attempt counts');
select is(pg_temp.open_as(1, 2)->>'percentile', '0', 'Lowest: 0');
select is(pg_temp.open_as(11, 2)->>'percentile', null, 'Not submitted yet: null');
select is(pg_temp.open_as(12, 2)->>'percentile', null, 'Never started: null');

select is(
  (select array_agg(k order by k) from jsonb_object_keys(pg_temp.open_as(5, 2)) k
   where k ~ 'percentile|count|taker|rank|attempt'),
  array['percentile', 'question_count'],
  'The reply gives no taker count, rank or list of attempts');

select throws_ok(
  $$ select private.mock_percentile('00000000-0000-0000-0000-00000000f002', 5) $$,
  '42501', null, 'A signed-in user cannot call the helper');
select throws_ok(
  $$ select * from public.mock_test_attempts $$,
  '42501', null, 'Attempts still cannot be read directly');

select * from finish();
rollback;
