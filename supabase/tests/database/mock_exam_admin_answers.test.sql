-- An admin reading one taker's answers (migration 20270101100000_mock_exam_admin_answers.sql): who
-- is refused, what each question carries, and that nobody else gains anything.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-000000000101', 'taker1@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-000000000102', 'taker2@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000000c1', 'child@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000000d1', 'mum@test.local', 'parent');
insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-00000000f001', 'The Child', 6, '00000000-0000-0000-0000-0000000000c1', now(), 'admin');
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000d1');
update public.profiles set full_name = ' ' where id = '00000000-0000-0000-0000-0000000000c1';

-- Four components: done, still running, run out of time, not started.
insert into public.mock_exams (id, title, opens_at, closes_at, results_at, needs_code, any_year) values
  ('00000000-0000-0000-0000-00000000e001', 'Answers exam', now() - interval '3 days',
   now() + interval '1 day', now() + interval '2 days', false, true),
  ('00000000-0000-0000-0000-00000000e002', 'Other exam', now() - interval '3 days',
   now() + interval '1 day', now() + interval '2 days', false, true);
insert into public.mock_tests (id, title, exam_id, position, weight, time_limit_minutes) values
  ('00000000-0000-0000-0000-00000000c001', 'Reading', '00000000-0000-0000-0000-00000000e001', 1, 25, 30),
  ('00000000-0000-0000-0000-00000000c002', 'Running', '00000000-0000-0000-0000-00000000e001', 2, 25, 30),
  ('00000000-0000-0000-0000-00000000c003', 'Timed out', '00000000-0000-0000-0000-00000000e001', 3, 25, 30),
  ('00000000-0000-0000-0000-00000000c004', 'Not started', '00000000-0000-0000-0000-00000000e001', 4, 25, 30),
  ('00000000-0000-0000-0000-00000000c005', 'Other', '00000000-0000-0000-0000-00000000e002', 1, 100, 30);
insert into public.mock_test_passages (id, test_id, kind, title, body) values
  ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-00000000c001', 'prose', 'The Text', 'Words to read');
-- Positions 2, 4, 6, 8: the numbers shown are 1 to 4.
insert into public.mock_test_questions (id, test_id, position, kind, prompt, options, correct_option, marks, explanation, passage_id) values
  ('00000000-0000-0000-0000-000000009001', '00000000-0000-0000-0000-00000000c001', 2, 'choice', 'Right one', array['a','b'], 1, 2, 'Because b', '00000000-0000-0000-0000-00000000aa01'),
  ('00000000-0000-0000-0000-000000009002', '00000000-0000-0000-0000-00000000c001', 4, 'choice', 'Wrong one', array['a','b'], 1, 1, '', null),
  ('00000000-0000-0000-0000-000000009003', '00000000-0000-0000-0000-00000000c001', 6, 'choice', 'Blank one', array['a','b'], 1, 1, '', null),
  ('00000000-0000-0000-0000-000000009004', '00000000-0000-0000-0000-00000000c001', 8, 'written', 'Write it', null, null, 5, '', null);
insert into public.mock_test_questions (test_id, position, prompt, options, correct_option)
select t.id, 1, 'Secret ' || t.title, array['a','b'], 1 from public.mock_tests t where t.title <> 'Reading' and t.exam_id is not null;
update public.mock_exams set status = 'released', released_at = now() - interval '4 days';

insert into public.mock_test_attempts (id, test_id, profile_id, started_at, submitted_at, score, total) values
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-000000000101', now() - interval '2 hours', now() - interval '1 hour', 2, 9),
  ('00000000-0000-0000-0000-00000000b002', '00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-000000000101', now() - interval '5 minutes', null, null, null),
  ('00000000-0000-0000-0000-00000000b003', '00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-000000000101', now() - interval '3 hours', null, null, null),
  ('00000000-0000-0000-0000-00000000b004', '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-0000000000c1', now() - interval '2 hours', now() - interval '1 hour', 1, 9);
set local session_replication_role = replica; -- answers of attempts already over
insert into public.mock_test_answers (attempt_id, question_id, selected_option, answer_text) values
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-000000009001', 1, null),
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-000000009002', 0, null),
  ('00000000-0000-0000-0000-00000000b001', '00000000-0000-0000-0000-000000009004', null, 'My story'),
  ('00000000-0000-0000-0000-00000000b004', '00000000-0000-0000-0000-000000009002', 1, null);
insert into public.mock_test_answers (attempt_id, question_id, selected_option)
select '00000000-0000-0000-0000-00000000b003', q.id, 1 from public.mock_test_questions q
where q.test_id = '00000000-0000-0000-0000-00000000c003';
set local session_replication_role = origin;

create function pg_temp.answers(taker text default '00000000-0000-0000-0000-000000000101') returns text
language sql immutable as $$
  select format('select public.mock_exam_admin_answers(%L, %L)', '00000000-0000-0000-0000-00000000e001', taker) $$;

-- ---------------------------------------------------------------------------
-- Refused: everyone but an admin with two-step sign-in
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', 'public.mock_exam_admin_answers(uuid, uuid)', 'execute'), 'Not for visitors');

select tests.authenticate_as('00000000-0000-0000-0000-000000000101');
select throws_ok(pg_temp.answers(), '42501', 'not_admin', 'A taker can''t read their own answers');
select throws_ok('select * from public.mock_test_answers', '42501', null, 'nor the answers table');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select throws_ok(pg_temp.answers('00000000-0000-0000-0000-0000000000c1'), '42501', 'not_admin', 'A student can''t');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
select throws_ok(pg_temp.answers('00000000-0000-0000-0000-0000000000c1'), '42501', 'not_admin', 'Their parent can''t');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select throws_ok(pg_temp.answers(), '42501', 'not_admin', 'A tutor can''t');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok(pg_temp.answers(), '42501', 'not_admin', 'An admin needs two-step sign-in');

-- ---------------------------------------------------------------------------
-- What the admin reads
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
create temp table seen as
select public.mock_exam_admin_answers('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-000000000101') as j;

select is((select j->>'title' from seen), 'Answers exam', 'The exam');
select is((select jsonb_agg(c->>'status') from seen, jsonb_array_elements(j->'components') c),
  '["submitted", "in_progress", "submitted", "not_started"]', 'Each component in order, the timed-out one finished');
select is((select (j->'components'->0->>'score') || ' of ' || (j->'components'->0->>'total') from seen), '2 of 9', 'Marks');
select is((select j->'components'->2->>'score' from seen), '1', 'A timed-out component is marked');
select is((select jsonb_agg(q->'number') from seen, jsonb_array_elements(j->'components'->0->'questions') q),
  '[1, 2, 3, 4]', 'Questions are numbered as the taker saw them');
select is((select jsonb_agg(q->'selected_option') from seen, jsonb_array_elements(j->'components'->0->'questions') q),
  '[1, 0, null, null]', 'The chosen options, null where blank');
select is((select jsonb_agg(q->'correct_option') from seen, jsonb_array_elements(j->'components'->0->'questions') q),
  '[1, 1, 1, null]', 'The right ones');
select is((select jsonb_agg(q->'marks_earned') from seen, jsonb_array_elements(j->'components'->0->'questions') q),
  '[2, 0, 0, null]', 'Marks per question, null for a written answer not marked yet');
select is((select j->'components'->0->'questions'->3->>'answer_text' from seen), 'My story', 'A written answer');
select is((select j->'components'->0->'questions'->0->>'explanation' from seen), 'Because b', 'The explanation');
select is((select j->'components'->0->'passages'->0->>'title' from seen), 'The Text', 'The reading text');
select is((select j->'components'->0->'questions'->0->>'passage_id' from seen),
  '00000000-0000-0000-0000-00000000aa01', 'and which question it belongs to');
select ok((select not (j::text ~ 'Secret Running|Secret Not started|Secret Other') from seen),
  'No questions of a component that isn''t finished, or of another test');
select ok((select not (j::text ~ '@test.local') from seen), 'No e-mail address');
select is(public.mock_exam_admin_answers('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-0000000000c1')->>'name',
  'The Child', 'A student without a profile name shows the name on their record');
select is(public.mock_exam_admin_answers('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-0000000000c1')
  ->'components'->0->'questions'->1->>'selected_option', '1', 'Each person''s own answers');

select throws_ok(pg_temp.answers('00000000-0000-0000-0000-000000000102'), 'PGRST', null, 'Someone who never started: not found');
select throws_ok($$ select public.mock_exam_admin_answers('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-000000000101') $$,
  'PGRST', null, 'A test this person didn''t take: not found');

reset role;
select is((select published_at from public.mock_exams where id = '00000000-0000-0000-0000-00000000e001'), null,
  'Looking doesn''t publish the results');

select * from finish();
rollback;
