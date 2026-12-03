-- Answers are held until the test closes (docs/delivery/2026-12-03-mock-test-codes/00-decisions.md,
-- migration 20261205100000): a submitted taker always gets the score; correct options, explanations
-- and per-question marks come only when the test has no closing date or the date has passed.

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

select is(j->>'answers_held', 'false', format('T%s: answers are not held', n)) from seen where n in (1, 3) order by n;
select is(j->'questions'->0->>'correct_option', '1', format('T%s: the correct answer shows', n))
from seen where n in (1, 3) order by n;
select is(j->'questions'->0->>'explanation', 'Because.', format('T%s: the explanation shows', n))
from seen where n in (1, 3) order by n;

select is(j->>'answers_held', 'true', 'Before the closing date the answers are held') from seen where n = 2;
select ok(j::text !~ 'correct_option|explanation|marks_earned',
  'Before the closing date there is no correct option, explanation or per-question mark') from seen where n = 2;
select is(j->>'score', '1', 'The score still shows at once') from seen where n = 2;
select is(j->>'percentage', '100', 'So does the percentage') from seen where n = 2;
select ok((j->>'closes_at')::timestamptz > now(), 'And the date the answers will show') from seen where n = 2;

select * from finish();
rollback;
