-- A submitted taker gets only the marks, never the questions or answers (migration
-- 20261222100000; before it the answers were held only until the test closed).

begin;
select no_plan();
select tests.remove_all_accounts();
delete from public.mock_tests;

select tests.create_sign_up('00000000-0000-0000-0000-0000000000f1', 'user@test.local');

-- T1: no closing date; T2: closes later; T3: closed.
insert into public.mock_tests (id, title, subject, stream, any_year, needs_code) values
  ('00000000-0000-0000-0000-00000000f001', 'No date', 'maths', 'naplan', true, false),
  ('00000000-0000-0000-0000-00000000f002', 'Closes later', 'maths', 'naplan', true, false),
  ('00000000-0000-0000-0000-00000000f003', 'Closed', 'maths', 'naplan', true, false);
insert into public.mock_test_questions (test_id, prompt, options, correct_option, explanation)
select id, 'One?', array['a','b'], 1, 'Because.' from public.mock_tests;
update public.mock_tests set status = 'released', released_at = now();
update public.mock_tests set closes_at = now() + interval '1 day' where id = '00000000-0000-0000-0000-00000000f002';
update public.mock_tests set closes_at = now() - interval '1 hour' where id = '00000000-0000-0000-0000-00000000f003';

insert into public.mock_test_attempts (test_id, profile_id, submitted_at, score, total)
select id, '00000000-0000-0000-0000-0000000000f1', now() - interval '2 hours', 1, 1 from public.mock_tests;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');

create temp table seen as
select n, public.mock_test_open(('00000000-0000-0000-0000-00000000f00' || n)::uuid) as j
from generate_series(1, 3) n;

-- Marks only (migration 20261222100000): once submitted, no question, choice, key or explanation
-- is returned, whether or not there is a closing date or it has passed.
select ok(j->'questions' = '[]'::jsonb, format('T%s: no questions come back after submitting', n)) from seen order by n;
select ok(j::text !~ 'correct_option|explanation|marks_earned|selected_option|prompt',
  format('T%s: no key, explanation, choice or prompt anywhere', n)) from seen order by n;
select is(j->>'score', '1', format('T%s: the score shows at once', n)) from seen order by n;
select is(j->>'percentage', '100', format('T%s: and the percentage', n)) from seen order by n;
select ok((j->>'closes_at')::timestamptz > now(), 'The closing date is still there for a test that has one') from seen where n = 2;

select throws_ok(format('select public.mock_test_passages(%L)', '00000000-0000-0000-0000-00000000f001'),
  'PGRST', null, 'Reading texts are not sent once the test is submitted');

select * from finish();
rollback;
