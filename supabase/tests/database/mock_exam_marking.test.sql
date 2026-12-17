-- Written questions and teacher marking (migration 20261218100000_mock_exam_marking.sql): where a
-- written question may be, saving a typed answer, who can read it, who can mark, the score, and
-- that nothing publishes or ranks while an answer is unmarked.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-000000000101', 'one@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-000000000102', 'two@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000000c1', 'child@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000000d1', 'mum@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000000d2', 'other@test.local', 'parent');
insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-00000000f001', 'The Child', 6, '00000000-0000-0000-0000-0000000000c1', now(), 'admin');
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000d1');

-- One open exam, one component: a choice question (2 marks) and two written ones (10 and 5).
insert into public.mock_exams (id, title, opens_at, closes_at, results_at, needs_code, any_year) values
  ('00000000-0000-0000-0000-00000000e001', 'Writing exam', now() - interval '1 day',
   now() + interval '1 day', now() + interval '2 days', false, true);
insert into public.mock_tests (id, title, exam_id, position, weight, time_limit_minutes) values
  ('00000000-0000-0000-0000-00000000c001', 'Writing', '00000000-0000-0000-0000-00000000e001', 1, 100, 30);
insert into public.mock_tests (id, title) values ('00000000-0000-0000-0000-00000000aaaa', 'Single test');
insert into public.mock_test_questions (id, test_id, prompt, options, correct_option, marks) values
  ('00000000-0000-0000-0000-000000009001', '00000000-0000-0000-0000-00000000c001', 'Pick', array['a', 'b'], 1, 2);
insert into public.mock_test_questions (id, test_id, kind, prompt, marks, word_limit, marking_notes) values
  ('00000000-0000-0000-0000-000000009002', '00000000-0000-0000-0000-00000000c001', 'written', 'Write a story', 10, 5, 'SECRET NOTES'),
  ('00000000-0000-0000-0000-000000009003', '00000000-0000-0000-0000-00000000c001', 'written', 'Write more', 5, null, '');

-- A picture on a written question.
update public.mock_test_questions
set figure_path = '00000000-0000-0000-0000-00000000c001/00000000-0000-0000-0000-0000000000f9.png'
where id = '00000000-0000-0000-0000-000000009002';
insert into storage.objects (bucket_id, name)
values ('mock-figures', '00000000-0000-0000-0000-00000000c001/00000000-0000-0000-0000-0000000000f9.png');

create function pg_temp.e1() returns uuid language sql immutable as $$ select '00000000-0000-0000-0000-00000000e001'::uuid $$;
create function pg_temp.c1() returns uuid language sql immutable as $$ select '00000000-0000-0000-0000-00000000c001'::uuid $$;
create function pg_temp.q(n int) returns uuid language sql immutable
as $$ select ('00000000-0000-0000-0000-00000000900' || n)::uuid $$;

select throws_ok($$ insert into public.mock_test_questions (test_id, kind, prompt, marks)
  values ('00000000-0000-0000-0000-00000000aaaa', 'written', 'No', 1) $$,
  'P0001', 'mock_written_exam_only', 'A single test takes no written question');
select throws_ok($$ insert into public.mock_test_questions (test_id, kind, prompt, options, correct_option)
  values ('00000000-0000-0000-0000-00000000c001', 'written', 'No', array['a','b'], 0) $$,
  '23514', null, 'A written question has no options');
select throws_ok($$ insert into public.mock_test_questions (test_id, prompt)
  values ('00000000-0000-0000-0000-00000000c001', 'No') $$,
  '23514', null, 'A choice question needs them');

update public.mock_exams set status = 'released', released_at = now() where id = pg_temp.e1();

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', f, 'execute'), format('anon can''t execute %s', f))
from unnest(array['public.mock_component_save_text(uuid, uuid, text)', 'public.mock_marking_queue()',
                  'public.mock_marking_answers(uuid)', 'public.mock_save_mark(uuid, uuid, integer, text, timestamptz)']) f;
select ok(not has_function_privilege('authenticated', f, 'execute'), format('authenticated can''t execute %s', f))
from unnest(array['private.require_running_mock_attempt(uuid, uuid, timestamptz)', 'private.require_mock_marker()']) f;

-- ---------------------------------------------------------------------------
-- Taking: typing, blank text, the word limit and what the paper carries
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-000000000101');
select public.mock_component_start(pg_temp.c1());
select throws_ok(format('select public.mock_component_save_answer(%L, %L, 0)', pg_temp.c1(), pg_temp.q(2)),
  'P0001', 'invalid_question', 'A written question takes no option');
select throws_ok(format('select public.mock_component_save_text(%L, %L, ''x'')', pg_temp.c1(), pg_temp.q(1)),
  'P0001', 'invalid_question', 'A choice question takes no text');
select throws_ok(format('select public.mock_component_save_text(%L, %L, repeat(''a'', 20001))', pg_temp.c1(), pg_temp.q(2)),
  'P0001', 'answer_too_long', 'Very long text is refused');
select lives_ok(format('select public.mock_component_save_text(%L, %L, ''Once upon a time there was far more than five words'')',
  pg_temp.c1(), pg_temp.q(2)), 'Over the word limit is still saved');
select lives_ok(format('select public.mock_component_save_text(%L, %L, ''draft'')', pg_temp.c1(), pg_temp.q(3)), 'Another');
select lives_ok(format('select public.mock_component_save_text(%L, %L, E''  \n '')', pg_temp.c1(), pg_temp.q(3)), 'Cleared');
select lives_ok(format('select public.mock_component_save_answer(%L, %L, 1)', pg_temp.c1(), pg_temp.q(1)), 'The choice');
select is((select row(o->'questions'->1->>'answer_text', o->'questions'->1->>'word_limit',
                      o->'questions'->2->>'answer_text')::text
           from (select public.mock_component_open(pg_temp.c1()) as o) x),
  '("Once upon a time there was far more than five words",5,)', 'The writer gets their text back; a cleared one is gone');
select ok(not (public.mock_component_open(pg_temp.c1())::text ~ 'SECRET|marking_notes|correct_option'),
  'No notes or key on the paper');
select throws_ok('select answer_text from public.mock_test_answers', '42501', null, 'Answers can''t be read');
select is((select count(*) from public.mock_test_questions), 0::bigint, 'Nor questions with their notes');
select throws_ok('select public.mock_marking_queue()', '42501', 'not_allowed', 'A taker is no marker');
select throws_ok(format('select public.mock_marking_answers(%L)', pg_temp.c1()), '42501', 'not_allowed', 'nor reads answers');
select public.mock_component_submit(pg_temp.c1());
select throws_ok(format('select public.mock_component_save_text(%L, %L, ''late'')', pg_temp.c1(), pg_temp.q(2)),
  'P0001', 'already_submitted', 'No change after submitting');

-- The second taker answers one written question and runs out of time without submitting.
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select public.mock_component_start(pg_temp.c1());
select public.mock_component_save_text(pg_temp.c1(), pg_temp.q(2), 'Child story');
reset role;
update public.mock_test_attempts set started_at = now() - interval '2 hours'
where profile_id = '00000000-0000-0000-0000-0000000000c1';

create temp table who as
select (select id from public.mock_test_attempts where profile_id = '00000000-0000-0000-0000-000000000101') as one,
       (select id from public.mock_test_attempts where profile_id = '00000000-0000-0000-0000-0000000000c1') as child;
grant select on who to authenticated;

-- ---------------------------------------------------------------------------
-- Who marks
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal1');
select throws_ok('select public.mock_marking_queue()', '42501', 'not_allowed', 'A tutor needs two-step');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok('select public.mock_marking_queue()', '42501', 'not_allowed', 'So does an admin');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
select throws_ok('select public.mock_marking_queue()', '42501', 'not_allowed', 'A parent can''t mark');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal1');
select is((select count(*) from storage.objects where name like '%c001/%f9.png'), 0::bigint,
  'No picture without two-step');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select is((select count(*) from storage.objects where name like '%c001/%f9.png'), 1::bigint,
  'A marker sees a written question''s picture');
select is((select row(q->0->'components'->0->>'to_mark', q->0->'components'->0->>'marked')::text
           from (select public.mock_marking_queue() as q) x), '(2,0)',
  'The queue counts written answers, the timed-out one included, blanks not');
create temp table sheet as select public.mock_marking_answers(pg_temp.c1()) as s;
select is((select jsonb_array_length(s->'answers') from sheet), 2, 'Both answers');
select is((select s->'questions'->0->>'marking_notes' from sheet), 'SECRET NOTES', 'with the marking notes');
select is((select row(s->'questions'->0->>'number', s->'questions'->1->>'number')::text from sheet), '(2,3)',
  'numbered as on the paper');
select ok(not (select s::text ~ 'Test child|Signed Up|00000000-0000-0000-0000-0000000000c1|profile' from sheet),
  'and no name or person id');
select is((select count(*) from public.mock_test_questions), 0::bigint, 'A tutor still can''t read the tables');
select throws_ok('select answer_text from public.mock_test_answers', '42501', null, 'nor answers');
select throws_ok(format('select public.mock_exam_admin_results(%L)', pg_temp.e1()), '42501', 'not_admin',
  'nor the results table');

select throws_ok(format('select public.mock_save_mark(%L, %L, 11)', (select one from who), pg_temp.q(2)),
  'P0001', 'mock_mark_out_of_range', 'Not above the question''s marks');
select throws_ok(format('select public.mock_save_mark(%L, %L, -1)', (select one from who), pg_temp.q(2)),
  'P0001', 'mock_mark_out_of_range', 'nor below zero');
select throws_ok(format('select public.mock_save_mark(%L, %L, 1)', (select one from who), pg_temp.q(3)),
  'PGRST', null, 'A blank question has nothing to mark');
select throws_ok(format('select public.mock_save_mark(%L, %L, 1)', (select one from who), pg_temp.q(1)),
  'PGRST', null, 'nor does a choice question');
create temp table first as
select public.mock_save_mark((select one from who), pg_temp.q(2), 7, 'Good opening') as stamp;
grant select on first to authenticated;
select throws_ok(format('select public.mock_save_mark(%L, %L, 8)', (select one from who), pg_temp.q(2)),
  'P0001', 'mock_mark_changed', 'A second marker can''t overwrite unseen');
select lives_ok(format('select public.mock_save_mark(%L, %L, 8, ''Better'', %L)',
  (select one from who), pg_temp.q(2), (select stamp from first)), 'The mark can be changed');
reset role;
select is((select row(score, total)::text from public.mock_test_attempts where id = (select one from who)),
  '(10,17)', 'Score is the choice marks plus the awarded marks');

-- ---------------------------------------------------------------------------
-- One answer unmarked: nothing publishes, and the admin sees no ranking
-- ---------------------------------------------------------------------------

set local session_replication_role = replica; -- time passes: the window and results date are over
update public.mock_exams set opens_at = now() - interval '3 days', closes_at = now() - interval '2 days',
  results_at = now() - interval '1 day' where id = pg_temp.e1();
set local session_replication_role = origin;

select tests.authenticate_as('00000000-0000-0000-0000-000000000101');
select is(public.mock_exam_result(pg_temp.e1())->>'published', 'false', 'Not published while marking');
select ok(not (public.mock_exam_result(pg_temp.e1())::text ~ 'score|rank|answer|comment'), 'and nothing is told');
select is((select results_ready from public.mock_exams_for_me() where id = pg_temp.e1()), false, 'List agrees');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
create temp table admin_view as select public.mock_exam_admin_results(pg_temp.e1()) as r;
select is((select r->>'unmarked' from admin_view), '1', 'The admin is told how many are left');
select ok((select r->'highest' = 'null' and r->'median' = 'null' and r->'components'->0->'median' = 'null' from admin_view),
  'No highest or median yet');
select ok((select bool_and(row_->'rank' = 'null' and row_->'percentile' = 'null')
           from admin_view, jsonb_array_elements(r->'rows') row_), 'No ranks');
select is((select array_agg(coalesce(row_->>'score', 'waiting') order by row_->>'name')
           from admin_view, jsonb_array_elements(r->'rows') row_),
  array['58.8', 'waiting'], 'A fully marked paper has its score, the other none');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select lives_ok(format('select public.mock_save_mark(%L, %L, 4)', (select child from who), pg_temp.q(2)),
  'Marking carries on after closing');

-- ---------------------------------------------------------------------------
-- Published: the writer sees their answer, mark and comment; marks are locked
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-000000000101');
create temp table mine as select public.mock_exam_result(pg_temp.e1()) as r;
select is((select row(r->>'published', r->>'final_score')::text from mine), '(true,58.8)', 'The first read publishes');
select is((select row(r->'components'->0->'questions'->1->>'awarded_marks',
                      r->'components'->0->'questions'->1->>'marker_comment',
                      r->'components'->0->'questions'->2->>'awarded_marks')::text from mine),
  '(8,Better,0)', 'Mark and comment, and 0 for a blank');
select ok(not (select r::text ~ 'SECRET|marking_notes|Child story' from mine), 'No notes and no one else''s answer');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
select ok(not (public.parent_mock_result('00000000-0000-0000-0000-00000000f001', pg_temp.e1())::text
               ~ 'Child story|answer|comment|questions'), 'A parent sees no answer');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000d2');
select throws_ok(format('select public.parent_mock_result(%L, %L)', '00000000-0000-0000-0000-00000000f001', pg_temp.e1()),
  'PGRST', null, 'Another family sees nothing');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select throws_ok(format('select public.mock_save_mark(%L, %L, 1, '''', %L)',
  (select one from who), pg_temp.q(2), (select stamp from first)),
  'P0001', 'mock_results_published', 'Marks are locked');
select is(public.mock_marking_queue(), '[]'::jsonb, 'and the exam leaves the queue');

select * from finish();
rollback;
