-- Results of mock tests with components (migration 20261217100000_mock_exam_results.sql): nothing
-- leaves before publishing, ranking with ties, the percentile, who sees the leaderboard and what is
-- on it, a parent's view of a linked child only, and the admin table.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');

create function pg_temp.taker(n int) returns uuid language sql immutable
as $$ select ('00000000-0000-0000-0000-0000000001' || lpad(n::text, 2, '0'))::uuid $$;
select tests.create_sign_up(pg_temp.taker(n), format('taker%s@test.local', n)) from generate_series(1, 15) n;

-- A student with a login who takes it, their parent, and another family.
select tests.create_family_account('00000000-0000-0000-0000-0000000000c1', 'child@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000000d1', 'mum@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000000d2', 'other@test.local', 'parent');
insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-00000000f001', 'The Child', 6, '00000000-0000-0000-0000-0000000000c1', now(), 'admin');
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000d1');

-- E1: two components weighted 60 and 40, four questions each, closed, results not yet due.
insert into public.mock_exams (id, title, opens_at, closes_at, results_at, needs_code, any_year) values
  ('00000000-0000-0000-0000-00000000e001', 'Results exam', now() - interval '3 days',
   now() - interval '1 day', now() + interval '1 day', false, true);
insert into public.mock_tests (id, title, exam_id, position, weight, time_limit_minutes) values
  ('00000000-0000-0000-0000-00000000c001', 'Maths', '00000000-0000-0000-0000-00000000e001', 1, 60, 30),
  ('00000000-0000-0000-0000-00000000c002', 'Reading', '00000000-0000-0000-0000-00000000e001', 2, 40, 30);
insert into public.mock_test_questions (test_id, position, prompt, options, correct_option, explanation)
select t.id, n, t.title || ' ' || n, array['a', 'b'], 1, 'Because'
from public.mock_tests t, generate_series(1, 4) n
where t.exam_id = '00000000-0000-0000-0000-00000000e001';
update public.mock_exams set status = 'released', released_at = now() - interval '4 days'
where id = '00000000-0000-0000-0000-00000000e001';

-- Right answers out of 4 in (Maths, Reading); null = not attempted.
create temp table marks (who uuid, maths int, reading int);
insert into marks
select pg_temp.taker(n), v.m, v.r from (values
  (1, 4, 4), (2, 4, 3), (3, 3, 4), (4, 3, 3), (5, 3, 3), (6, 2, 2), (7, 2, 2), (8, 2, 2),
  (9, 1, 1), (10, 0, 0), (11, 4, null), (12, null, 4), (13, 1, 0), (14, 0, 1), (15, 1, null)
) v(n, m, r);
insert into marks values ('00000000-0000-0000-0000-0000000000c1', 3, 3);

insert into public.mock_test_attempts (test_id, profile_id, started_at, submitted_at, score, total)
select x.component, m.who, now() - interval '2 days', now() - interval '2 days', x.right_answers, 4
from marks m
cross join lateral (values ('00000000-0000-0000-0000-00000000c001'::uuid, m.maths),
                           ('00000000-0000-0000-0000-00000000c002'::uuid, m.reading)) x(component, right_answers)
where x.right_answers is not null;
-- The child's paper: the first three of each right.
set local session_replication_role = replica; -- answers of attempts long over
insert into public.mock_test_answers (attempt_id, question_id, selected_option)
select a.id, q.id, case when q.position <= 3 then 1 else 0 end
from public.mock_test_attempts a join public.mock_test_questions q on q.test_id = a.test_id
where a.profile_id = '00000000-0000-0000-0000-0000000000c1';
set local session_replication_role = origin;

create function pg_temp.e1() returns uuid language sql immutable
as $$ select '00000000-0000-0000-0000-00000000e001'::uuid $$;
create function pg_temp.kid() returns uuid language sql immutable
as $$ select '00000000-0000-0000-0000-00000000f001'::uuid $$;
grant select on marks to authenticated;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', f, 'execute'), format('anon can''t execute %s', f))
from unnest(array['public.mock_exam_result(uuid)', 'public.mock_exam_leaderboard(uuid, uuid)',
                  'public.parent_mock_results(uuid)', 'public.parent_mock_result(uuid, uuid)',
                  'public.mock_exam_admin_results(uuid)', 'public.mock_exams_for_me()']) f;
select ok(not has_function_privilege('authenticated', f, 'execute'), format('authenticated can''t execute %s', f))
from unnest(array['private.mock_exam_standings(uuid)', 'private.mock_exam_summary(uuid, uuid)',
                  'private.mock_publish_if_due(uuid)']) f;

-- ---------------------------------------------------------------------------
-- Before the results date: no score, key or rank for anyone but an admin
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select is((select array_agg(k order by k) from jsonb_object_keys(public.mock_exam_result(pg_temp.e1())) k),
  array['exam_id', 'published', 'results_at', 'title'], 'A taker gets only when results are due');
select is(public.mock_exam_result(pg_temp.e1())->>'published', 'false', 'and that they are not out');
select throws_ok(format('select public.mock_exam_leaderboard(%L)', pg_temp.e1()), 'PGRST', null,
  'No leaderboard yet');
select ok(not (public.mock_exam_open(pg_temp.e1())::text ~ 'score|percentile|rank|correct|explanation'),
  'The exam page carries no score');
select is((select results_ready from public.mock_exams_for_me() where id = pg_temp.e1()), false,
  'The list says results are not ready');
select ok(not (public.mock_component_open('00000000-0000-0000-0000-00000000c001')::text ~ 'correct_option|explanation|marks_earned'),
  'The component page carries no key');
select throws_ok('select score from public.mock_test_attempts', '42501', null, 'Attempts can''t be read');
select throws_ok(format('select public.mock_exam_admin_results(%L)', pg_temp.e1()), '42501', 'not_admin',
  'A taker can''t read the admin table');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
select is((select ready from public.parent_mock_results(pg_temp.kid()) where id = pg_temp.e1()), false,
  'A parent sees that results are due');
select ok(not (public.parent_mock_result(pg_temp.kid(), pg_temp.e1()) ?| array['final_score', 'rank', 'percentile', 'components']),
  'and no score');
select throws_ok(format('select public.mock_exam_leaderboard(%L, %L)', pg_temp.e1(), pg_temp.kid()),
  'PGRST', null, 'nor the leaderboard');
reset role;
select is((select published_at from public.mock_exams where id = pg_temp.e1()), null, 'Still unpublished');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select throws_ok(format('select public.mock_exam_admin_results(%L)', pg_temp.e1()), '42501', 'not_admin',
  'A tutor can''t read the admin table');
select throws_ok(format('select public.mock_exam_result(%L)', pg_temp.e1()), '42501', 'not_taker',
  'or a result');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok(format('select public.mock_exam_admin_results(%L)', pg_temp.e1()), '42501', 'not_admin',
  'An admin needs two-step');

-- The admin table is there before publishing, and reading it doesn't publish early.
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is(jsonb_array_length(public.mock_exam_admin_results(pg_temp.e1())->'rows'), 16, 'Every taker');
select is(public.mock_exam_admin_results(pg_temp.e1())->>'published', 'false', 'Not published by looking');
select is(public.mock_exam_admin_results(pg_temp.e1())->>'highest', '100.0', 'Highest');
select is(public.mock_exam_admin_results(pg_temp.e1())->>'lowest', '0.0', 'Lowest');
-- Finals: 100 90 85 75 75 75 60 50 50 50 40 25 15 15 10 0, the middle two are 50 and 50.
select is(public.mock_exam_admin_results(pg_temp.e1())->>'median', '50.0', 'Median');
-- Maths percentages with "not attempted" as 0: 0 0 0 25 25 25 50 50 50 75 75 75 75 100 100 100.
select is(public.mock_exam_admin_results(pg_temp.e1())->'components'->0->>'median', '50.0', 'Median per column');
select is((select r->'components'->1->>'status' from jsonb_array_elements(public.mock_exam_admin_results(pg_temp.e1())->'rows') r
           where r->>'taker_id' = pg_temp.taker(11)::text), 'not_started', 'A missed component says so');

-- ---------------------------------------------------------------------------
-- Publishing, on the first read once the date has passed
-- ---------------------------------------------------------------------------

update public.mock_exams set results_at = now() - interval '1 minute' where id = pg_temp.e1();
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select is((select results_ready from public.mock_exams_for_me() where id = pg_temp.e1()), true,
  'The list says results are ready');
select is(public.mock_exam_result(pg_temp.e1())->>'published', 'true', 'The first read publishes');
reset role;
select ok((select published_at is not null from public.mock_exams where id = pg_temp.e1()), 'and fixes published_at');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select throws_ok(format('update public.mock_exams set results_at = now() + interval ''1 day'' where id = %L', pg_temp.e1()),
  'P0001', 'mock_results_published', 'The results date is then fixed');
select throws_ok(format('update public.mock_exams set closes_at = closes_at + interval ''1 hour'' where id = %L', pg_temp.e1()),
  'P0001', 'mock_results_published', 'and so is closing');

-- ---------------------------------------------------------------------------
-- Ranking, percentile and component scores
-- ---------------------------------------------------------------------------

create temp table ranked as
select (r->>'taker_id')::uuid as who, (r->>'score')::numeric as score, (r->>'rank')::int as rank,
       (r->>'percentile')::int as percentile
from jsonb_array_elements(public.mock_exam_admin_results(pg_temp.e1())->'rows') r;
select results_eq(
  'select score::text, rank from ranked order by rank, score',
  $$ values ('100.0', 1), ('90.0', 2), ('85.0', 3), ('75.0', 4), ('75.0', 4), ('75.0', 4), ('60.0', 7),
            ('50.0', 8), ('50.0', 8), ('50.0', 8), ('40.0', 11), ('25.0', 12), ('15.0', 13), ('15.0', 13),
            ('10.0', 15), ('0.0', 16) $$,
  'Weighted scores; ties share a rank and the next ranks are skipped');
select results_eq(
  'select distinct score::text, percentile from ranked where score in (100, 75, 50, 15, 0) order by 2 desc',
  $$ values ('100.0', 100), ('75.0', 66), ('50.0', 40), ('15.0', 13), ('0.0', 0) $$,
  'Percentile is the share of the other takers who scored lower, rounded down');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
create temp table mine as select public.mock_exam_result(pg_temp.e1()) as r;
select is((select row(r->>'final_score', r->>'rank', r->>'percentile')::text from mine),
  '(75.0,4,66)', 'The taker''s own final score, rank and percentile');
select ok(not (select r ? 'takers' from mine), 'A result does not say how many people took the test');
select ok(not ((select r->'components'->0 from mine) ?| array['score', 'weight']),
  'Component scores are off by default');
select ok(not (select r::text ~ 'questions|passages|correct_option|explanation|selected_option|marks_earned' from mine),
  'The result carries scores only: no paper, answers or explanations');

select tests.authenticate_as('00000000-0000-0000-0000-000000000111');
select is((select r->'components'->1->>'attempted' from (select public.mock_exam_result(pg_temp.e1()) as r) x),
  'false', 'A component not attempted says so');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok(format('update public.mock_exams set show_component_scores = true where id = %L', pg_temp.e1()),
  'The switch can be turned on after publishing');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select is((select row(r->'components'->0->>'score', r->'components'->0->>'weight')::text
           from (select public.mock_exam_result(pg_temp.e1()) as r) x), '(75.0,60)',
  'Then component scores are shown');

-- ---------------------------------------------------------------------------
-- Leaderboard
-- ---------------------------------------------------------------------------

create temp table board as select public.mock_exam_leaderboard(pg_temp.e1()) as b;
select is((select array_agg(distinct k order by k) from board, jsonb_array_elements(b->'rows') r, jsonb_object_keys(r) k),
  array['highlighted', 'percentile', 'position', 'rank', 'score'], 'Rows carry no name and no id');
select ok((select not (b::text ~* 'child|test\.local|signed up|0000000000c1|0000000001') from
           (select b - 'exam_id' as b from board) x), 'and nothing that names anyone');
select is((select count(*)::int from board, jsonb_array_elements(b->'rows') r where (r->>'highlighted')::boolean), 1,
  'Only the caller''s row is marked');
select tests.authenticate_as('00000000-0000-0000-0000-000000000110');
select is((select array_agg((r->>'position')::int order by (r->>'position')::int)
           from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1())->'rows') r),
  array[1,2,3,4,5,6,7,8,9,10,14,15,16], 'Top 10 and two either side of the caller');

-- The board ends at the caller: nothing below them, and no count of takers
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1'); -- fourth place
select is((select array_agg((r->>'position')::int order by (r->>'position')::int)
           from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1())->'rows') r),
  array[1,2,3,4], 'Fourth place sees places 1 to 4 and nothing below');
select ok(not (public.mock_exam_leaderboard(pg_temp.e1()) ? 'takers'), 'The board does not say how many people sat the test');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-000000000105'); -- near the middle
select is((select (r->>'position')::int from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1())->'rows') r
           where (r->>'highlighted')::boolean),
          (select max((r->>'position')::int) from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1())->'rows') r),
  'Whoever is viewing is the last row shown');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1'); -- a parent, for their child
select is((select max((r->>'position')::int) from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1(), pg_temp.kid())->'rows') r),
          (select (r->>'position')::int from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1(), pg_temp.kid())->'rows') r
           where (r->>'highlighted')::boolean),
  'A parent''s view of their child ends at the child too');
reset role;
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f9', 'late@test.local');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f9');
select throws_ok(format('select public.mock_exam_leaderboard(%L)', pg_temp.e1()), 'PGRST', null,
  'Someone who didn''t take it sees no leaderboard');
select throws_ok(format('select public.mock_exam_result(%L)', pg_temp.e1()), 'PGRST', null, 'and no result');

-- ---------------------------------------------------------------------------
-- Parents
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
create temp table theirs as select public.parent_mock_result(pg_temp.kid(), pg_temp.e1()) as r;
select is((select row(r->>'final_score', r->>'rank', r->>'percentile', r->'components'->0->>'score')::text from theirs),
  '(75.0,4,66,75.0)', 'A parent sees their child''s result');
select ok((select not (r::text ~ 'questions|correct_option|explanation') from theirs), 'without the paper');
select is((select count(*)::int from jsonb_array_elements(public.mock_exam_leaderboard(pg_temp.e1(), pg_temp.kid())->'rows') r
           where (r->>'highlighted')::boolean), 1, 'and the leaderboard with the child marked');
select throws_ok(format('select public.mock_exam_leaderboard(%L)', pg_temp.e1()), 'PGRST', null,
  'but not as though the parent had taken it');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000d2');
select throws_ok(format('select public.parent_mock_result(%L, %L)', pg_temp.kid(), pg_temp.e1()), 'PGRST', null,
  'Another family is refused the result');
select throws_ok(format('select * from public.parent_mock_results(%L)', pg_temp.kid()), 'PGRST', null, 'the list');
select throws_ok(format('select public.mock_exam_leaderboard(%L, %L)', pg_temp.e1(), pg_temp.kid()), 'PGRST', null,
  'and the leaderboard');
select tests.authenticate_as(pg_temp.taker(1));
select throws_ok(format('select public.parent_mock_result(%L, %L)', pg_temp.kid(), pg_temp.e1()), 'PGRST', null,
  'So is another taker');

-- ---------------------------------------------------------------------------
-- Under ten takers, and timed-out attempts
-- ---------------------------------------------------------------------------

reset role;
insert into public.mock_exams (id, title, opens_at, closes_at, results_at, needs_code, any_year) values
  ('00000000-0000-0000-0000-00000000e002', 'Small exam', now() - interval '3 days',
   now() - interval '1 day', now() - interval '1 hour', false, true);
insert into public.mock_tests (id, title, exam_id, position, weight, time_limit_minutes) values
  ('00000000-0000-0000-0000-00000000c003', 'Only', '00000000-0000-0000-0000-00000000e002', 1, 100, 30);
insert into public.mock_test_questions (id, test_id, prompt, options, correct_option)
values ('00000000-0000-0000-0000-00000000d003', '00000000-0000-0000-0000-00000000c003', 'One?', array['a','b'], 1);
update public.mock_exams set status = 'released', released_at = now() - interval '4 days'
where id = '00000000-0000-0000-0000-00000000e002';
-- Never submitted, one right answer saved: publishing must finish and score it.
insert into public.mock_test_attempts (id, test_id, profile_id, started_at)
values ('00000000-0000-0000-0000-00000000a003', '00000000-0000-0000-0000-00000000c003', pg_temp.taker(1),
        now() - interval '2 days');
set local session_replication_role = replica; -- answers of attempts long over
insert into public.mock_test_answers (attempt_id, question_id, selected_option)
values ('00000000-0000-0000-0000-00000000a003', '00000000-0000-0000-0000-00000000d003', 1);
set local session_replication_role = origin;

select tests.authenticate_as(pg_temp.taker(1));
select is((select row(r->>'final_score', r->>'rank', r->>'percentile')::text
           from (select public.mock_exam_result('00000000-0000-0000-0000-00000000e002') as r) x),
  '(100.0,1,)', 'A timed-out attempt counts, and under ten takers there is no percentile');

select * from finish();
rollback;
