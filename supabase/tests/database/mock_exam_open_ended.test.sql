-- Open-ended mock tests by type (migration 20261226100000): NAPLAN needs no closing date, shows a
-- taker their own score once they have finished, and has no leaderboard, rank or percentile. Every
-- other type is unchanged.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_family_account('00000000-0000-0000-0000-0000000000c1', 'child@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000000d1', 'mum@test.local', 'parent');
select tests.create_sign_up('00000000-0000-0000-0000-000000000101', 'taker@test.local');
insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-00000000f001', 'The Child', 5, '00000000-0000-0000-0000-0000000000c1', now(), 'admin');
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000d1');

create function pg_temp.naplan() returns uuid language sql immutable
as $$ select '00000000-0000-0000-0000-00000000e001'::uuid $$;
create function pg_temp.kid() returns uuid language sql immutable
as $$ select '00000000-0000-0000-0000-00000000f001'::uuid $$;

-- ---------------------------------------------------------------------------
-- The type decides, while a draft
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
insert into public.mock_exams (title, stream, any_year, needs_code) values
  ('Naplan', 'naplan', true, false), ('Selective', 'selective-entry', true, false), ('Untyped', null, true, false);
select results_eq(
  $$ select title, open_ended, closes_at, results_at from public.mock_exams
     where title in ('Naplan', 'Selective', 'Untyped') order by title $$,
  $$ values ('Naplan', true, 'infinity'::timestamptz, 'infinity'::timestamptz),
            ('Selective', false, null, null), ('Untyped', false, null, null) $$,
  'Only NAPLAN is open-ended, and never closes unless told to');
update public.mock_exams set stream = 'icas' where title = 'Naplan';
select results_eq($$ select open_ended, closes_at, results_at from public.mock_exams where title = 'Naplan' $$,
  $$ values (false, null::timestamptz, null::timestamptz) $$, 'Changing the type of a draft clears "never"');
update public.mock_exams set stream = 'naplan', closes_at = now() + interval '9 days' where title = 'Naplan';
select is((select closes_at from public.mock_exams where title = 'Naplan'), now() + interval '9 days',
  'A NAPLAN draft may still have a closing date');
select throws_ok($$ update public.mock_exams set open_ended = true where title = 'Selective' $$, '42501', null,
  'No client writes the setting itself');
update public.mock_exams set closes_at = 'infinity' where title = 'Selective';
select is((select closes_at from public.mock_exams where title = 'Selective'), null,
  'A test of another type can''t be given "never"');
reset role;

-- ---------------------------------------------------------------------------
-- Release needs only an opening time
-- ---------------------------------------------------------------------------

insert into public.mock_exams (id, title, needs_code, any_year, stream) values
  (pg_temp.naplan(), 'Year 5', false, true, 'naplan');
insert into public.mock_tests (id, title, exam_id, position, weight, time_limit_minutes) values
  ('00000000-0000-0000-0000-00000000c001', 'Reading', pg_temp.naplan(), 1, 50, 30),
  ('00000000-0000-0000-0000-00000000c002', 'Numeracy', pg_temp.naplan(), 2, 50, 30);
insert into public.mock_test_questions (id, test_id, position, prompt, options, correct_option) values
  ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-00000000c001', 1, 'R', array['a', 'b'], 1),
  ('00000000-0000-0000-0000-00000000aa02', '00000000-0000-0000-0000-00000000c002', 1, 'N', array['a', 'b'], 1);

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.naplan()), 'mock_dates_missing',
  'An opening time is still needed');
update public.mock_exams set opens_at = now() - interval '1 hour' where id = pg_temp.naplan();
select lives_ok(format('select public.mock_exam_release(%L)', pg_temp.naplan()), 'No closing date is needed');

-- ---------------------------------------------------------------------------
-- A taker: open, no countdown, and their own score once every component is in
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select is(public.mock_exam_open(pg_temp.naplan())->>'phase', 'open', 'Open');
select is(public.mock_exam_open(pg_temp.naplan())->>'seconds_to_close', null, 'with nothing to count down to');
select is(public.mock_exam_open(pg_temp.naplan())->>'results_ready', 'false', 'and no result before starting');
select public.mock_component_start('00000000-0000-0000-0000-00000000c001');
select cmp_ok((public.mock_component_open('00000000-0000-0000-0000-00000000c001')->>'seconds_left')::int, '>', 1700,
  'The component''s own timer still runs');
select public.mock_component_save_answer('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000aa01', 1);
select is(public.mock_exam_result(pg_temp.naplan())->>'published', 'false', 'No score while one is running');
select public.mock_component_submit('00000000-0000-0000-0000-00000000c001');
select is((select results_ready from public.mock_exams_for_me() where id = pg_temp.naplan()), false,
  'No score with a component still to take');
select ok(not (public.mock_exam_result(pg_temp.naplan()) ? 'final_score'), 'and none in the reply');
select public.mock_component_start('00000000-0000-0000-0000-00000000c002');
select public.mock_component_save_answer('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-00000000aa02', 0);
select public.mock_component_submit('00000000-0000-0000-0000-00000000c002');
select is((select results_ready from public.mock_exams_for_me() where id = pg_temp.naplan()), true, 'Ready after the last one');
select is(public.mock_exam_open(pg_temp.naplan())->>'results_ready', 'true', 'on the page too');
select is(public.mock_exam_result(pg_temp.naplan())->>'final_score', '50.0', 'Their score');
select is(public.mock_exam_result(pg_temp.naplan())->>'ranked', 'false', 'not ranked');
select is(public.mock_exam_result(pg_temp.naplan())->>'rank', null, 'no rank');
select is(public.mock_exam_result(pg_temp.naplan())->>'percentile', null, 'no percentile');
select ok(not (public.mock_exam_result(pg_temp.naplan())::text ~ 'correct|explanation|prompt'), 'no answers');
select throws_ok(format('select public.mock_exam_leaderboard(%L)', pg_temp.naplan()), 'PGRST', null, 'No leaderboard');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
select is((select ready from public.parent_mock_results(pg_temp.kid()) where id = pg_temp.naplan()), true, 'The parent sees it is ready');
select is(public.parent_mock_result(pg_temp.kid(), pg_temp.naplan())->>'final_score', '50.0', 'and the score');
select is(public.parent_mock_result(pg_temp.kid(), pg_temp.naplan())->>'rank', null, 'but no rank');
select throws_ok(format('select public.mock_exam_leaderboard(%L, %L)', pg_temp.naplan(), pg_temp.kid()), 'PGRST', null,
  'nor the leaderboard');

-- One person's result says nothing to another, and doesn't stop them starting.
select tests.authenticate_as('00000000-0000-0000-0000-000000000101');
select is((select results_ready from public.mock_exams_for_me() where id = pg_temp.naplan()), false, 'Another taker has no result');
select lives_ok($$ select public.mock_component_start('00000000-0000-0000-0000-00000000c001') $$, 'and can still start');
reset role;
select is((select published_at from public.mock_exams where id = pg_temp.naplan()), null, 'It is never published as a whole');

-- Time running out finishes a component: the result needs no visit to it.
update public.mock_test_attempts set started_at = now() - interval '2 hours'
where profile_id = '00000000-0000-0000-0000-000000000101';
select private.mock_finalise_all_expired();
select isnt((select submitted_at from public.mock_test_attempts where profile_id = '00000000-0000-0000-0000-000000000101'),
  null, 'The expiry sweep works with no closing date');

-- A written answer holds back only its writer's score.
set local session_replication_role = replica;
insert into public.mock_test_questions (id, test_id, position, prompt, kind, options, correct_option, marks, word_limit) values
  ('00000000-0000-0000-0000-00000000aa03', '00000000-0000-0000-0000-00000000c002', 2, 'W', 'written', null, null, 5, 100);
insert into public.mock_test_answers (attempt_id, question_id, answer_text)
select a.id, '00000000-0000-0000-0000-00000000aa03', 'My writing' from public.mock_test_attempts a
where a.test_id = '00000000-0000-0000-0000-00000000c002' and a.profile_id = '00000000-0000-0000-0000-0000000000c1';
set local session_replication_role = origin;
select is(private.mock_results_ready_for(pg_temp.naplan(), '00000000-0000-0000-0000-0000000000c1'), false,
  'An unmarked written answer holds the score back');

-- ---------------------------------------------------------------------------
-- Until further notice: an admin can close it, or keep it open again
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select throws_ok(format($$ update public.mock_exams set closes_at = now() - interval '1 minute' where id = %L $$, pg_temp.naplan()),
  'mock_closes_in_past', 'Not a closing date in the past');
select lives_ok(format($$ update public.mock_exams set closes_at = now() + interval '2 days' where id = %L $$, pg_temp.naplan()),
  'A closing date can be set while it is live');
select lives_ok(format($$ update public.mock_exams set closes_at = now() + interval '1 day' where id = %L $$, pg_temp.naplan()),
  'and brought forward');
select lives_ok(format('update public.mock_exams set closes_at = null where id = %L', pg_temp.naplan()), 'and taken off again');
select is((select closes_at from public.mock_exams where id = pg_temp.naplan()), 'infinity'::timestamptz, 'which means open again');
reset role;
alter table public.mock_exams disable trigger user;
update public.mock_exams set closes_at = now() - interval '1 minute' where id = pg_temp.naplan();
alter table public.mock_exams enable trigger user;
select tests.authenticate_as('00000000-0000-0000-0000-000000000101');
select is(public.mock_exam_result(pg_temp.naplan())->>'published', 'true',
  'Once closed, someone who missed a component gets their score');
select throws_ok($$ select public.mock_component_start('00000000-0000-0000-0000-00000000c002') $$, 'mock_closed', 'and can''t start it');
reset role;

-- The setting changing later leaves a released exam alone.
update private.mock_test_options set open_ended = false where kind = 'stream' and key = 'naplan';
update public.mock_exams set show_component_scores = true where id = pg_temp.naplan();
select is((select open_ended from public.mock_exams where id = pg_temp.naplan()), true, 'A live test keeps its type''s setting');

select ok(not has_function_privilege('authenticated', f, 'execute'), format('authenticated can''t execute %s', f))
from unnest(array['private.mock_results_ready_for(uuid, uuid)', 'private.mock_show_results_to(uuid, uuid)']) f;

select * from finish();
rollback;
