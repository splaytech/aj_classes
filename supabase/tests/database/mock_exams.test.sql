-- Mock tests made of components (docs/delivery/2026-12-16-mock-test-components, slice 1;
-- migration 20261216100000_mock_exams.sql): who is refused what, the release checks, what freezes,
-- one code for every component, one component at a time, the window, timed-out attempts, and that
-- today's functions can't see a component. Single tests behave as before.
-- Every check names its own rows, so tests already in a local database don't matter.

begin;
select no_plan();
select tests.remove_all_accounts();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f1', 'user@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f2', 'user2@test.local');

create function pg_temp.exam(n int) returns uuid language sql immutable
as $$ select ('00000000-0000-0000-0000-00000000e00' || n)::uuid $$;
create function pg_temp.part(n int) returns uuid language sql immutable
as $$ select ('00000000-0000-0000-0000-00000000c00' || n)::uuid $$;
create function pg_temp.q(n int) returns uuid language sql immutable
as $$ select ('00000000-0000-0000-0000-0000000d000' || n)::uuid $$;
-- Moves a window past what the freeze rules allow, to put an exam before or after it.
create function pg_temp.set_window(target uuid, opens interval, closes interval) returns void
language plpgsql as $$
begin
  alter table public.mock_exams disable trigger mock_exams_check;
  update public.mock_exams
  set opens_at = now() + opens, closes_at = now() + closes,
      results_at = greatest(now() + closes, now() + closes + interval '1 day')
  where id = target;
  alter table public.mock_exams enable trigger mock_exams_check;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', f, 'execute'), format('anon can''t execute %s', f))
from unnest(array[
  'public.mock_exams_admin_list()', 'public.mock_exam_add_component(uuid, text, text, int, int, int)',
  'public.mock_exam_release(uuid)', 'public.mock_exams_for_me()', 'public.mock_exam_open(uuid)',
  'public.mock_redeem_exam_code(uuid, text)', 'public.mock_component_start(uuid)',
  'public.mock_component_open(uuid)', 'public.mock_component_submit(uuid)']) f;
select ok(not has_function_privilege('authenticated', f, 'execute'), format('authenticated can''t execute %s', f))
from unnest(array['private.mock_finalise_attempt(uuid)', 'private.mock_finalise_expired(uuid, uuid)',
                  'private.mock_exam_unlocked(uuid, uuid)', 'private.mock_finalise_all_expired()']) f;
select ok((select relrowsecurity from pg_class where oid = 'public.mock_exams'::regclass),
  'mock_exams has row-level security on');

-- ---------------------------------------------------------------------------
-- Results date default: the next Monday-to-Friday after closing, 11:59 pm Melbourne
-- ---------------------------------------------------------------------------

select is(private.mock_default_results_at((c || ' Australia/Melbourne')::timestamptz),
          (r || ' 23:59 Australia/Melbourne')::timestamptz, format('closing %s gives results %s', c, r))
from (values ('2027-03-05 17:00', '2027-03-08'),   -- Friday
             ('2027-03-06 09:00', '2027-03-08'),   -- Saturday
             ('2027-03-07 23:59', '2027-03-08'),   -- Sunday
             ('2027-03-08 12:00', '2027-03-09'),   -- Monday
             ('2027-04-03 23:00', '2027-04-05')    -- Saturday before daylight saving ends
     ) v(c, r);

-- ---------------------------------------------------------------------------
-- Building a draft
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok($$ insert into public.mock_exams (title) values ('Exam one') $$, 'An admin creates a draft');
reset role;
update public.mock_exams set id = pg_temp.exam(1) where title = 'Exam one' and status = 'draft';

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_dates_missing', 'Release needs dates');
update public.mock_exams set opens_at = now() + interval '1 day', closes_at = now() - interval '1 day'
where id = pg_temp.exam(1);
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_dates_order', 'Opening must be before closing');
update public.mock_exams set opens_at = now() - interval '1 hour', closes_at = now() + interval '2 days',
  results_at = now() where id = pg_temp.exam(1);
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_dates_order', 'Results can''t be before closing');
update public.mock_exams set results_at = null where id = pg_temp.exam(1);
select ok((select results_at > closes_at from public.mock_exams where id = pg_temp.exam(1)),
  'An empty results date is filled in after closing');
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_no_components', 'Release needs a component');

select lives_ok(format('select public.mock_exam_add_component(%L, %L, %L, %s, 0)', pg_temp.exam(1), n, '', 'null'),
  'An admin adds ' || n) from unnest(array['Maths', 'Reading', 'Writing']) n;
reset role;
update public.mock_tests set id = pg_temp.part(position) where exam_id = pg_temp.exam(1);

select results_eq(format('select title, position, status from public.mock_tests where exam_id = %L order by position', pg_temp.exam(1)),
  $$ values ('Maths', 1, 'draft'), ('Reading', 2, 'draft'), ('Writing', 3, 'draft') $$,
  'Components are added in order and stay draft');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_component_no_questions', 'Every component needs a question');
insert into public.mock_test_questions (test_id, prompt, options, correct_option)
select pg_temp.part(n), 'Question ' || n, array['a','b'], 1 from generate_series(1, 3) n;
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_component_no_time_limit', 'Every component needs a time limit');
update public.mock_tests set time_limit_minutes = 30 where exam_id = pg_temp.exam(1);
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)),
  'P0001', 'mock_weights_total', 'Weightings must total 100');
select lives_ok(format('select public.mock_exam_split_weights(%L)', pg_temp.exam(1)), 'Split evenly');
select results_eq(format('select weight::int from public.mock_tests where exam_id = %L order by position', pg_temp.exam(1)),
  $$ values (34), (33), (33) $$, 'Three components split 34, 33, 33');
select lives_ok(format('select public.mock_exam_move_component(%L, -1)', pg_temp.part(2)), 'Move up');
select results_eq(format('select title from public.mock_tests where exam_id = %L order by position', pg_temp.exam(1)),
  $$ values ('Reading'), ('Maths'), ('Writing') $$, 'The order changed');
select throws_ok(format('update public.mock_tests set exam_id = null where id = %L', pg_temp.part(1)),
  '42501', null, 'An admin can''t move a component out of its exam');
reset role;
update public.mock_test_questions set id = pg_temp.q(substr(prompt, 10)::int)
where test_id in (pg_temp.part(1), pg_temp.part(2), pg_temp.part(3));

-- Today's functions on a draft component
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is((select count(*)::int from public.mock_tests_admin_list() l
           where l.id in (pg_temp.part(1), pg_temp.part(2), pg_temp.part(3))), 0,
  'Today''s admin list leaves components out');
select throws_ok(format('select public.mock_release(%L)', pg_temp.part(1)), 'PGRST', null,
  'A component can''t be released on its own');
select throws_ok(format('select public.mock_make_codes(%L, 1)', pg_temp.part(1)), 'PGRST', null,
  'or given codes of its own');
select throws_ok(format('select * from public.mock_test_results(%L)', pg_temp.part(1)), 'PGRST', null,
  'or read through the single-test results');
select throws_ok(format('select public.mock_withdraw(%L)', pg_temp.part(1)), 'P0001', 'invalid_status',
  'or withdrawn');
reset role;

-- Takers and tutors can't use any admin function or see a draft
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select is((select count(*)::int from public.mock_exams), 0, 'A taker reads no exam rows');
select throws_ok('select * from public.mock_exams_admin_list()', '42501', 'not_admin', 'A taker can''t list exams as admin');
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)), '42501', 'not_admin', 'or release');
select throws_ok(format('select public.mock_exam_make_codes(%L, 1)', pg_temp.exam(1)), '42501', 'not_admin', 'or make codes');
select throws_ok(format('select * from public.mock_exam_codes(%L)', pg_temp.exam(1)), '42501', 'not_admin', 'or read codes');
select throws_ok(format('select public.mock_exam_open(%L)', pg_temp.exam(1)), 'PGRST', null, 'A draft exam is not found');
select throws_ok(format('select public.mock_component_start(%L)', pg_temp.part(1)), 'PGRST', null, 'nor its components');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select throws_ok('select * from public.mock_exams_admin_list()', '42501', 'not_admin', 'A tutor can''t list exams');
select throws_ok('select * from public.mock_exams_for_me()', '42501', 'not_taker', 'or take them');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)), '42501', 'not_admin',
  'An admin without two-step can''t release');
select tests.authenticate_as_anon();
select throws_ok('select * from public.mock_exams_for_me()', '42501', null, 'A visitor can''t list exams');
reset role;

-- ---------------------------------------------------------------------------
-- Release and freeze
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok(format('select public.mock_exam_release(%L)', pg_temp.exam(1)), 'Release');
select throws_ok(format('update public.mock_exams set title = ''Other'' where id = %L', pg_temp.exam(1)),
  'P0001', 'mock_released', 'The title is frozen');
select throws_ok(format('delete from public.mock_exams where id = %L', pg_temp.exam(1)),
  'P0001', 'mock_released', 'A released exam can''t be deleted');
select throws_ok(format('update public.mock_tests set weight = 10 where id = %L', pg_temp.part(1)),
  'P0001', 'mock_released', 'Weightings are frozen');
select throws_ok(format('update public.mock_tests set time_limit_minutes = 90 where id = %L', pg_temp.part(1)),
  'P0001', 'mock_released', 'Time limits are frozen');
select throws_ok(format('delete from public.mock_tests where id = %L', pg_temp.part(1)),
  'P0001', 'mock_released', 'A component can''t be removed');
select throws_ok(format('update public.mock_test_questions set marks = 9 where id = %L', pg_temp.q(1)),
  'P0001', 'mock_released', 'Questions are frozen');
select throws_ok(format('insert into public.mock_test_questions (test_id, prompt, options, correct_option) values (%L, ''Late'', array[''a'',''b''], 0)', pg_temp.part(1)),
  'P0001', 'mock_released', 'No question can be added');
select throws_ok(format('select public.mock_exam_add_component(%L, ''Late'', '''', 10, 0)', pg_temp.exam(1)),
  'P0001', 'mock_released', 'No component can be added');
select throws_ok(format('update public.mock_exams set opens_at = now() + interval ''1 hour'' where id = %L', pg_temp.exam(1)),
  'P0001', 'mock_opening_fixed', 'Opening is fixed once the exam has opened');
select throws_ok(format('update public.mock_exams set closes_at = closes_at - interval ''1 hour'' where id = %L', pg_temp.exam(1)),
  'P0001', 'mock_closing_earlier', 'Closing can''t be moved earlier');
select lives_ok(format('update public.mock_exams set closes_at = closes_at + interval ''1 day'', results_at = closes_at + interval ''5 days'' where id = %L', pg_temp.exam(1)),
  'Closing can be moved later');
select lives_ok(format('update public.mock_exams set results_at = closes_at where id = %L', pg_temp.exam(1)),
  'The results date can be any time from closing');
select throws_ok(format('update public.mock_exams set results_at = closes_at - interval ''1 minute'' where id = %L', pg_temp.exam(1)),
  'P0001', 'mock_dates_order', 'but never before it');
select is(public.mock_exam_make_codes(pg_temp.exam(1), 3), 3, 'An admin makes codes');
select is((select count(*)::int from public.mock_exam_codes(pg_temp.exam(1))), 3, 'and lists them');
reset role;

create temp table codes as
select c.code, row_number() over (order by c.code) as n
from private.mock_test_codes c where c.exam_id = pg_temp.exam(1);
grant select on codes to authenticated;
create function pg_temp.code(int) returns text language sql stable
as $$ select c.code from pg_temp.codes c where c.n = $1 $$;

-- A single test beside the exam, as today.
insert into public.mock_tests (id, title, subject, stream, any_year) values
  (pg_temp.part(9), 'Single', 'maths', 'naplan', true);
insert into public.mock_test_questions (id, test_id, prompt, options, correct_option) values
  (pg_temp.q(9), pg_temp.part(9), 'Nine?', array['a','b'], 1);
update public.mock_tests set status = 'released', released_at = now() where id = pg_temp.part(9);

-- ---------------------------------------------------------------------------
-- One code unlocks every component; today's functions never see one
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select is((select count(*)::int from public.mock_tests_for_me() l
           where l.id in (pg_temp.part(1), pg_temp.part(2), pg_temp.part(3))), 0,
  'Today''s list shows no component');
select throws_ok(format('select %s(%L)', f, pg_temp.part(1)), 'PGRST', null, f || ' refuses a component')
from unnest(array['public.mock_test_open', 'public.mock_start', 'public.mock_submit',
                  'public.mock_test_cover']) f;
select throws_ok(format('select public.mock_save_answer(%L, %L, 0)', pg_temp.part(1), pg_temp.q(1)), 'PGRST', null,
  'mock_save_answer refuses a component');
select is(public.mock_test_text_count(pg_temp.part(1)), 0, 'mock_test_text_count counts nothing for a component');
select throws_ok(format('select public.mock_test_passages(%L)', pg_temp.part(1)), 'PGRST', null,
  'mock_test_passages refuses a component');
select throws_ok(format('select public.mock_redeem_code(%L, %L)', pg_temp.part(1), pg_temp.code(1)), 'PGRST', null,
  'mock_redeem_code refuses a component');
select is(public.mock_redeem_code(pg_temp.part(9), pg_temp.code(1))->>'reason', 'other_test',
  'An exam''s code is refused on a single test, not used up');

select is((select row(component_count, done_count, unlocked, running)::text
           from public.mock_exams_for_me() l where l.id = pg_temp.exam(1)), '(3,0,f,f)',
  'The exam is listed, locked');
select is(public.mock_exam_open(pg_temp.exam(1))->>'locked', 'true', 'and opens locked');
select throws_ok(format('select public.mock_component_start(%L)', pg_temp.part(1)),
  'P0001', 'mock_locked', 'A locked component can''t be started');
select throws_ok(format('select public.mock_component_open(%L)', pg_temp.part(1)),
  'P0001', 'mock_locked', 'or opened');
select is(public.mock_redeem_exam_code(pg_temp.exam(1), 'ZZZZZZZZ')->>'reason', 'unknown', 'A wrong code is refused');
select is(public.mock_redeem_exam_code(pg_temp.exam(1), lower(pg_temp.code(1)))->>'outcome', 'unlocked', 'One code unlocks');
select is(public.mock_component_open(pg_temp.part(1))->>'status', 'not_started', 'Every component is unlocked: 1');
select is(public.mock_component_open(pg_temp.part(3))->>'status', 'not_started', 'and 3');
select is(public.mock_component_open(pg_temp.part(1))->'questions', '[]'::jsonb, 'No questions before Start');

-- ---------------------------------------------------------------------------
-- One component at a time
-- ---------------------------------------------------------------------------

select lives_ok(format('select public.mock_component_start(%L)', pg_temp.part(3)), 'Start any component first');
select lives_ok(format('select public.mock_component_start(%L)', pg_temp.part(3)), 'Start again changes nothing');
select throws_ok(format('select public.mock_component_start(%L)', pg_temp.part(1)),
  'P0001', 'mock_component_running', 'No second component while one runs');
select ok((public.mock_component_open(pg_temp.part(3))->'questions'->0) ?& array['prompt', 'options']
          and not (public.mock_component_open(pg_temp.part(3))->'questions'->0) ?| array['correct_option', 'explanation', 'marks_earned'],
  'The paper has questions and no key');
select lives_ok(format('select public.mock_component_save_answer(%L, %L, 1)', pg_temp.part(3), pg_temp.q(3)), 'Save an answer');
select throws_ok(format('select public.mock_component_save_answer(%L, %L, 1)', pg_temp.part(3), pg_temp.q(1)),
  'P0001', 'invalid_question', 'A question of another component is refused');
select is(public.mock_component_open(pg_temp.part(3))->'questions'->0->>'selected_option', '1', 'The answer is kept');
select lives_ok(format('select public.mock_component_submit(%L)', pg_temp.part(3)), 'Submit it');
select is(public.mock_component_open(pg_temp.part(3))->>'status', 'submitted', 'It shows as submitted');
select is(public.mock_component_open(pg_temp.part(3))->'questions', '[]'::jsonb, 'with no questions or answers');
select ok(not (public.mock_component_open(pg_temp.part(3)) ?| array['score', 'total', 'percentage', 'passed', 'percentile'])
          and not (public.mock_exam_open(pg_temp.exam(1))::text ~ 'score|percent|correct|passed'),
  'and no score anywhere');
select throws_ok(format('select public.mock_component_save_answer(%L, %L, 0)', pg_temp.part(3), pg_temp.q(3)),
  'P0001', 'already_submitted', 'No change after submit');
select throws_ok(format('select public.mock_test_open(%L)', pg_temp.part(3)), 'PGRST', null,
  'Today''s open still refuses the submitted component');
reset role;
select is((select row(score, total)::text from public.mock_test_attempts where test_id = pg_temp.part(3)), '(1,1)',
  'The score is stored for later');

-- A second person's code is their own
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select is(public.mock_redeem_exam_code(pg_temp.exam(1), pg_temp.code(1))->>'reason', 'used', 'A used code is refused');
select throws_ok(format('select public.mock_component_submit(%L)', pg_temp.part(1)),
  'P0001', 'mock_not_started', 'Submitting something never started is refused');
select is(public.mock_redeem_exam_code(pg_temp.exam(1), pg_temp.code(2))->>'outcome', 'unlocked', 'Their own code works');
select lives_ok(format('select public.mock_component_start(%L)', pg_temp.part(1)), 'and they start');
select lives_ok(format('select public.mock_component_save_answer(%L, %L, 1)', pg_temp.part(1), pg_temp.q(1)), 'and answer');
reset role;

-- ---------------------------------------------------------------------------
-- Time limit: an attempt past it counts as finished, scored from what was saved
-- ---------------------------------------------------------------------------

update public.mock_test_attempts set started_at = now() - interval '30 minutes 30 seconds'
where test_id = pg_temp.part(1);
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select lives_ok(format('select public.mock_component_save_answer(%L, %L, 1)', pg_temp.part(1), pg_temp.q(1)),
  'A save inside the minute of grace is taken');
reset role;
update public.mock_test_attempts set started_at = now() - interval '32 minutes' where test_id = pg_temp.part(1);
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select throws_ok(format('select public.mock_component_save_answer(%L, %L, 0)', pg_temp.part(1), pg_temp.q(1)),
  'P0001', 'mock_time_up', 'No save after the time');
select lives_ok(format('select public.mock_component_start(%L)', pg_temp.part(2)),
  'The timed-out component no longer blocks the next one');
reset role;
select results_eq(
  format('select score::int, total::int, submitted_at = started_at + interval ''30 minutes'' from public.mock_test_attempts where test_id = %L and profile_id = ''00000000-0000-0000-0000-0000000000f2''', pg_temp.part(1)),
  $$ values (1, 1, true) $$, 'It was finalised at its deadline with the saved answer');

-- Withdraw keeps a timed-out attempt and refuses
update public.mock_test_attempts set started_at = now() - interval '32 minutes' where test_id = pg_temp.part(2);
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select throws_ok(format('select public.mock_exam_withdraw(%L)', pg_temp.exam(1)),
  'P0001', 'mock_has_attempts', 'Withdraw is refused once someone has finished a component');
reset role;

-- The minute job closes expired attempts nobody has looked at, and leaves running ones alone
select private.mock_finalise_all_expired();
select is((select submitted_at is not null from public.mock_test_attempts where test_id = pg_temp.part(2)
           and profile_id = '00000000-0000-0000-0000-0000000000f2'), true,
  'The sweep closed the timed-out attempt');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select lives_ok(format('select public.mock_component_start(%L)', pg_temp.part(3)), 'A third component starts');
reset role;
select private.mock_finalise_all_expired();
select is((select submitted_at is null from public.mock_test_attempts where test_id = pg_temp.part(3)
           and profile_id = '00000000-0000-0000-0000-0000000000f2'), true,
  'and the sweep leaves a running one alone');
delete from public.mock_test_attempts where test_id = pg_temp.part(3)
  and profile_id = '00000000-0000-0000-0000-0000000000f2';

-- ---------------------------------------------------------------------------
-- Before the window and after it
-- ---------------------------------------------------------------------------

select pg_temp.set_window(pg_temp.exam(1), interval '1 hour', interval '2 days');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select is(public.mock_exam_open(pg_temp.exam(1))->>'phase', 'upcoming', 'Before opening it says so');
select throws_ok(format('select public.mock_component_start(%L)', pg_temp.part(2)),
  'P0001', 'mock_not_open', 'and nothing starts');
reset role;

delete from public.mock_test_attempts where test_id = pg_temp.part(2)
  and profile_id = '00000000-0000-0000-0000-0000000000f2';
select pg_temp.set_window(pg_temp.exam(1), interval '-1 day', interval '10 minutes');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select lives_ok(format('select public.mock_component_start(%L)', pg_temp.part(2)), 'Start close to closing');
select ok((public.mock_component_open(pg_temp.part(2))->>'seconds_left')::int between 590 and 600,
  'The time left is up to closing, not the whole limit');
reset role;
select pg_temp.set_window(pg_temp.exam(1), interval '-1 day', interval '-1 second');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select throws_ok(format('select public.mock_component_save_answer(%L, %L, 0)', pg_temp.part(2), pg_temp.q(2)),
  'P0001', 'mock_closed', 'Closing is a hard cut, with no grace');
select throws_ok(format('select public.mock_component_start(%L)', pg_temp.part(3)),
  'P0001', 'mock_closed', 'Nothing starts after closing');
select is(public.mock_exam_open(pg_temp.exam(1))->>'phase', 'closed', 'A taker still sees the closed exam');
select is(public.mock_component_open(pg_temp.part(2))->>'status', 'submitted', 'and the cut component is done');
reset role;
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f3', 'user3@test.local');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f3');
select is((select count(*)::int from public.mock_exams_for_me() l where l.id = pg_temp.exam(1)), 0,
  'Someone who never took it doesn''t see a closed exam');
select throws_ok(format('select public.mock_exam_open(%L)', pg_temp.exam(1)), 'PGRST', null, 'or open it');
select is(public.mock_redeem_code(pg_temp.part(9), 'ZZZZZZZZ')->>'outcome', 'refused', 'Today''s code entry still answers');

-- ---------------------------------------------------------------------------
-- A single test behaves as before
-- ---------------------------------------------------------------------------

reset role;
update public.mock_tests set needs_code = needs_code where id = pg_temp.part(9);
insert into private.mock_test_codes (test_id, code) values (pg_temp.part(9), 'SNGL2222');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f3');
select is(public.mock_redeem_code(pg_temp.part(9), 'SNGL2222')->>'outcome', 'unlocked', 'A single test''s code works');
select lives_ok(format('select public.mock_start(%L)', pg_temp.part(9)), 'Start');
select lives_ok(format('select public.mock_save_answer(%L, %L, 1)', pg_temp.part(9), pg_temp.q(9)), 'Answer');
select is(public.mock_submit(pg_temp.part(9)) - 'passed',
  '{"score": 1, "total": 1, "percentage": 100}'::jsonb, 'Submit returns the score as before');
select is(public.mock_test_open(pg_temp.part(9))->'questions', '[]'::jsonb,
  'and opening it shows no questions or answers, only the marks');

-- A draft exam goes with its components
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
insert into public.mock_exams (title) values ('Exam to delete');
select public.mock_exam_add_component((select id from public.mock_exams where title = 'Exam to delete'), 'Only', '', 10, 100);
select lives_ok($$ delete from public.mock_exams where title = 'Exam to delete' $$, 'A draft exam can be deleted');
reset role;
select is((select count(*)::int from public.mock_tests where title = 'Only' and exam_id is not null), 0,
  'and its components with it');

select * from finish();
rollback;
