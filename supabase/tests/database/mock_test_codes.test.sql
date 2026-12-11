-- Mock test codes and the L-6 fix (docs/delivery/2026-12-03-mock-test-codes/00-decisions.md,
-- migration 20261204100000_mock_test_codes.sql). Admins make, list and cancel codes; everyone who
-- can take tests sees a locked test but can't start, answer or submit it without a code made for
-- that test; one code, one account; a closed test takes no code; refused tries are limited; and a
-- submit with no answer is refused for every test.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();
delete from public.mock_tests;

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000000e1', 'kid@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000000c1', 'parent@test.local', 'parent');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f1', 'user@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f2', 'user2@test.local');
insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source, is_active)
values ('00000000-0000-0000-0000-00000000d001', 'Kid One', 8, '00000000-0000-0000-0000-0000000000e1', now(), 'admin', true);

-- T1, T2: need a code (the default); T3: needs none; T4: needs a code and has closed; T5: a draft.
insert into public.mock_tests (id, title, subject, stream, any_year) values
  ('00000000-0000-0000-0000-00000000f001', 'Coded A', 'maths', 'naplan', true),
  ('00000000-0000-0000-0000-00000000f002', 'Coded B', 'maths', 'naplan', true),
  ('00000000-0000-0000-0000-00000000f004', 'Closed coded', 'maths', 'naplan', true),
  ('00000000-0000-0000-0000-00000000f005', 'Draft coded', 'maths', 'naplan', true);
insert into public.mock_tests (id, title, subject, stream, any_year, needs_code) values
  ('00000000-0000-0000-0000-00000000f003', 'Free mock', 'maths', 'naplan', true, false);
insert into public.mock_test_questions (id, test_id, prompt, options, correct_option) values
  ('00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-00000000f001', 'One?', array['a','b'], 1),
  ('00000000-0000-0000-0000-0000000a0002', '00000000-0000-0000-0000-00000000f001', 'Two?', array['a','b'], 0),
  ('00000000-0000-0000-0000-0000000a0003', '00000000-0000-0000-0000-00000000f002', 'B?', array['a','b'], 0),
  ('00000000-0000-0000-0000-0000000a0004', '00000000-0000-0000-0000-00000000f003', 'Free?', array['a','b'], 0),
  ('00000000-0000-0000-0000-0000000a0005', '00000000-0000-0000-0000-00000000f004', 'Closed?', array['a','b'], 0),
  ('00000000-0000-0000-0000-0000000a0006', '00000000-0000-0000-0000-00000000f005', 'Draft?', array['a','b'], 0);
update public.mock_tests set status = 'released', released_at = now()
where id in ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002',
             '00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-00000000f004');
update public.mock_tests set closes_at = now() - interval '1 hour' where id = '00000000-0000-0000-0000-00000000f004';

create function pg_temp.tid(n int) returns uuid language sql immutable
as $$ select ('00000000-0000-0000-0000-00000000f00' || n)::uuid $$;

-- ---------------------------------------------------------------------------
-- The column, the tables and the functions
-- ---------------------------------------------------------------------------

select col_default_is('public', 'mock_tests', 'needs_code', 'true', 'New tests need a code by default');
select col_not_null('public', 'mock_tests', 'needs_code', 'needs_code is never null');
select ok(not has_table_privilege(r, 'private.mock_test_codes', 'select'), format('%s can''t read the codes table', r))
from unnest(array['anon', 'authenticated']) r;
select ok(not has_table_privilege(r, 'private.mock_test_code_tries', 'select'), format('%s can''t read the tries table', r))
from unnest(array['anon', 'authenticated']) r;
select is(
  (select array_agg(p.proname::text || ':' || p.prosecdef::text || ':' || array_to_string(p.proconfig, ',') order by p.proname)
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in ('mock_make_codes', 'mock_test_codes', 'mock_cancel_code', 'mock_redeem_code')),
  array['mock_cancel_code:true:search_path=""', 'mock_make_codes:true:search_path=""',
        'mock_redeem_code:true:search_path=""', 'mock_test_codes:true:search_path=""'],
  'The four code functions exist once, security definer with an empty search_path');
select ok(not has_function_privilege(r, f, 'execute'), format('%s can''t execute %s', r, f))
from unnest(array['anon']) r,
     unnest(array['public.mock_make_codes(uuid, int)', 'public.mock_test_codes(uuid)',
                  'public.mock_cancel_code(uuid)', 'public.mock_redeem_code(uuid, text)']) f;
select ok(not has_function_privilege('authenticated', f, 'execute'), format('authenticated can''t execute %s', f))
from unnest(array['private.mock_new_code()', 'private.mock_unlocked(uuid, uuid)',
                  'private.require_mock_unlocked(uuid, uuid)']) f;
select ok((select bool_and(private.mock_new_code() ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{8}$') from generate_series(1, 200)),
  'Every new code is 8 characters from the alphabet without I, O, 0 and 1');

-- ---------------------------------------------------------------------------
-- The switch: set on a draft, frozen once released
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok($$ update public.mock_tests set needs_code = false where id = '00000000-0000-0000-0000-00000000f005' $$,
  'An admin can turn the code off on a draft');
select lives_ok($$ update public.mock_tests set needs_code = true where id = '00000000-0000-0000-0000-00000000f005' $$,
  'and back on');
select throws_ok($$ update public.mock_tests set needs_code = false where id = '00000000-0000-0000-0000-00000000f001' $$,
  'P0001', 'mock_released', 'needs_code is frozen once released');

-- ---------------------------------------------------------------------------
-- Making codes (admin at aal2 only)
-- ---------------------------------------------------------------------------

select is(public.mock_make_codes(pg_temp.tid(1), 4), 4, 'An admin makes 4 codes for T1');
select is(public.mock_make_codes(pg_temp.tid(2), 2), 2, 'and 2 for T2');
select is(public.mock_make_codes(pg_temp.tid(5), 1), 1, 'and 1 for the draft T5 (ready for release)');
select throws_ok(format('select public.mock_make_codes(%L, 0)', pg_temp.tid(1)), 'P0001', 'invalid_input', 'Zero codes is refused');
select throws_ok(format('select public.mock_make_codes(%L, 201)', pg_temp.tid(1)), 'P0001', 'invalid_input', 'More than 200 at once is refused');
select throws_ok(format('select public.mock_make_codes(%L, 1)', pg_temp.tid(3)), 'P0001', 'mock_no_code_needed',
  'A test that needs no code gets none');
select throws_ok(format('select public.mock_make_codes(%L, 1)', pg_temp.tid(4)), 'P0001', 'mock_closed',
  'A closed test gets no new codes');
select throws_ok($$ select public.mock_make_codes('00000000-0000-0000-0000-0000000fffff', 1) $$, 'PGRST', null,
  'An unknown test is not found');
select is((select count(*)::int from public.mock_test_codes(pg_temp.tid(1)) c where c.used_at is null and c.cancelled_at is null),
  4, 'The admin list shows T1''s 4 codes, all unused');
reset role;
select is((select count(*)::int from private.mock_test_codes), 7, '7 codes stored');
select is((select count(*)::int from private.mock_test_codes where created_by = '00000000-0000-0000-0000-0000000000a1'), 7,
  'each recorded with who made it');
select is((select (details->>'count')::int from public.audit_log where action = 'mock_codes_made'
           and details->>'test_id' = pg_temp.tid(1)::text), 4, 'Making codes is audited with the count');
-- A code for the closed T4, made before it closed.
insert into private.mock_test_codes (test_id, code) values (pg_temp.tid(4), 'CLSD2222');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok(format('select public.mock_make_codes(%L, 1)', pg_temp.tid(1)), '42501', 'not_admin',
  'An admin without two-step can''t make codes');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1', 'aal2');
select throws_ok(format('select public.mock_make_codes(%L, 1)', pg_temp.tid(1)), '42501', 'not_admin', 'A tutor can''t make codes');
select throws_ok(format('select * from public.mock_test_codes(%L)', pg_temp.tid(1)), '42501', 'not_admin', 'or list them');
select throws_ok(format('select public.mock_redeem_code(%L, ''AAAAAAAA'')', pg_temp.tid(1)), '42501', 'not_taker',
  'or use one: staff aren''t takers');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000e1');
select throws_ok(format('select public.mock_make_codes(%L, 1)', pg_temp.tid(1)), '42501', 'not_admin', 'A student can''t make codes');
select throws_ok(format('select * from public.mock_test_codes(%L)', pg_temp.tid(1)), '42501', 'not_admin', 'or list them');
reset role;

create temp table codes as
select c.test_id, c.code, row_number() over (partition by c.test_id order by c.code) as n
from private.mock_test_codes c;
grant select on codes to authenticated;
-- Positional: in a SQL function a bare n would mean the column c.n, not the argument.
create function pg_temp.code(int, int) returns text language sql stable
as $$ select c.code from pg_temp.codes c where c.test_id = pg_temp.tid($1) and c.n = $2 $$;

-- ---------------------------------------------------------------------------
-- Locked: seen, never started, answered or submitted
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000e1');
select results_eq(
  $$ select l.title, l.needs_code, l.unlocked from public.mock_tests_for_me() l order by l.title $$,
  $$ values ('Coded A', true, false), ('Coded B', true, false), ('Free mock', false, true) $$,
  'A student sees every released open test: the two code tests locked, the free one unlocked');
select is(public.mock_test_open(pg_temp.tid(1)) - 'id' - 'closes_at' - 'tags' - 'instructions',
  jsonb_build_object('title', 'Coded A', 'status', 'not_started', 'question_count', 2, 'total_marks', 2,
                     'pass_mark', null, 'score', null, 'total', null, 'percentage', null, 'percentile', null, 'passed', null,
                     'submitted_at', null, 'needs_code', true, 'locked', true, 'questions', '[]'::jsonb, 'answers_held', false),
  'Opening a locked test shows its details and no questions');
select throws_ok(format('select public.mock_start(%L)', pg_temp.tid(1)), 'P0001', 'mock_locked', 'A locked test can''t be started');
select throws_ok(format('select public.mock_save_answer(%L, %L, 0)', pg_temp.tid(1), '00000000-0000-0000-0000-0000000a0001'),
  'P0001', 'mock_locked', 'or answered');
select throws_ok(format('select public.mock_submit(%L)', pg_temp.tid(1)), 'P0001', 'mock_locked', 'or submitted');

-- ---------------------------------------------------------------------------
-- Refused codes: a reason, no raise, and the try is counted
-- ---------------------------------------------------------------------------

select is(public.mock_redeem_code(pg_temp.tid(1), 'ZZZZZZZZ'), '{"outcome": "refused", "reason": "unknown"}'::jsonb,
  'An unknown code is refused as unknown');
select is(public.mock_redeem_code(pg_temp.tid(1), pg_temp.code(2, 1)), '{"outcome": "refused", "reason": "other_test"}'::jsonb,
  'A code for another test is refused as other_test');
select is(public.mock_redeem_code(pg_temp.tid(4), 'CLSD2222'), '{"outcome": "refused", "reason": "closed"}'::jsonb,
  'A closed test takes no code, even its own');
select throws_ok(format('select public.mock_redeem_code(%L, %L)', pg_temp.tid(5), pg_temp.code(5, 1)), 'PGRST', null,
  'A draft is not found to a taker');
reset role;
select is((select count(*)::int from private.mock_test_code_tries where profile_id = '00000000-0000-0000-0000-0000000000e1'), 2,
  'The unknown and other-test tries are counted; the closed one isn''t');

-- ---------------------------------------------------------------------------
-- A good code: case, spaces and dashes don't matter; it unlocks T1 for this account only
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000e1');
select is(public.mock_redeem_code(pg_temp.tid(1), lower(substr(pg_temp.code(1, 1), 1, 4)) || ' - ' || lower(substr(pg_temp.code(1, 1), 5))),
  '{"outcome": "unlocked"}'::jsonb, 'A good code unlocks the test (typed in lower case with a dash and spaces)');
select is((select l.unlocked from public.mock_tests_for_me() l where l.id = pg_temp.tid(1)), true, 'The list now says unlocked');
select is((public.mock_test_open(pg_temp.tid(1))->>'locked')::boolean, false, 'and the open view');
select lives_ok(format('select public.mock_start(%L)', pg_temp.tid(1)), 'The student can start it');
select is(public.mock_redeem_code(pg_temp.tid(1), pg_temp.code(1, 2)), '{"outcome": "unlocked"}'::jsonb,
  'A second code for a test already unlocked replies unlocked');
select is((select l.unlocked from public.mock_tests_for_me() l where l.id = pg_temp.tid(2)), false, 'T2 stays locked');
reset role;
select is((select used_by from private.mock_test_codes where code = pg_temp.code(1, 1)), '00000000-0000-0000-0000-0000000000e1'::uuid,
  'The code records who used it');
select ok((select used_at is not null from private.mock_test_codes where code = pg_temp.code(1, 1)), 'and when');
select ok((select used_at is null from private.mock_test_codes where code = pg_temp.code(1, 2)),
  'The second code wasn''t used up');
select is((select count(*)::int from public.audit_log where action = 'mock_code_used'
           and actor_id = '00000000-0000-0000-0000-0000000000e1' and details->>'code' = pg_temp.code(1, 1)), 1,
  'Using a code is audited once');

-- L-6: no answer, no submit (and so no answer key)
select tests.authenticate_as('00000000-0000-0000-0000-0000000000e1');
select throws_ok(format('select public.mock_submit(%L)', pg_temp.tid(1)), 'P0001', 'mock_no_answers',
  'L-6: a submit with no answer is refused');
select ok(public.mock_test_open(pg_temp.tid(1))::text !~ 'correct_option|explanation',
  'L-6: and nothing of the key has come back');
select lives_ok(format('select public.mock_save_answer(%L, %L, 1)', pg_temp.tid(1), '00000000-0000-0000-0000-0000000a0001'),
  'After answering one question');
select is((public.mock_submit(pg_temp.tid(1))->>'score')::int, 1, 'the submit works (one right, one blank)');
reset role;

-- One code, one account
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c1');
select is(public.mock_redeem_code(pg_temp.tid(1), pg_temp.code(1, 1)), '{"outcome": "refused", "reason": "used"}'::jsonb,
  'A parent can''t use the student''s used code: everyone needs their own');
select throws_ok(format('select public.mock_start(%L)', pg_temp.tid(1)), 'P0001', 'mock_locked', 'so the test stays locked for them');
select is(public.mock_redeem_code(pg_temp.tid(1), pg_temp.code(1, 3)), '{"outcome": "unlocked"}'::jsonb,
  'Their own code unlocks it');
reset role;

-- A test that needs no code: open to everyone as before, and the L-6 rule applies to it too
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select is(public.mock_redeem_code(pg_temp.tid(3), 'ANYTHING'), '{"outcome": "unlocked"}'::jsonb,
  'A test that needs no code is already unlocked; nothing is checked or counted');
select lives_ok(format('select public.mock_start(%L)', pg_temp.tid(3)), 'A free test starts with no code');
select throws_ok(format('select public.mock_submit(%L)', pg_temp.tid(3)), 'P0001', 'mock_no_answers',
  'L-6 holds on a free test too');
reset role;
select is((select count(*)::int from private.mock_test_code_tries where profile_id = '00000000-0000-0000-0000-0000000000f1'), 0,
  'No try was counted on the free test');

-- ---------------------------------------------------------------------------
-- The limit: 10 refused tries per account per 15 minutes
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select is(public.mock_redeem_code(pg_temp.tid(2), 'WRONG' || n), '{"outcome": "refused", "reason": "unknown"}'::jsonb,
  format('Wrong try %s is refused as unknown', n))
from generate_series(1, 10) n;
select is(public.mock_redeem_code(pg_temp.tid(2), pg_temp.code(2, 1)), '{"outcome": "refused", "reason": "too_many_tries"}'::jsonb,
  'The 11th try is refused unchecked, even with a good code');
reset role;
select is((select count(*)::int from private.mock_test_code_tries where profile_id = '00000000-0000-0000-0000-0000000000f2'), 10,
  'A try over the limit isn''t counted');
select ok((select used_at is null from private.mock_test_codes where code = pg_temp.code(2, 1)), 'and the good code wasn''t used');
update private.mock_test_code_tries set tried_at = tried_at - interval '16 minutes'
where profile_id = '00000000-0000-0000-0000-0000000000f2';
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select is(public.mock_redeem_code(pg_temp.tid(2), pg_temp.code(2, 1)), '{"outcome": "unlocked"}'::jsonb,
  'After 15 minutes the good code works');
reset role;
select is((select count(*)::int from private.mock_test_code_tries where profile_id = '00000000-0000-0000-0000-0000000000f2'), 0,
  'and the old tries were trimmed');

-- ---------------------------------------------------------------------------
-- Cancelling, and the admin views
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok(format('select public.mock_cancel_code(%L)',
  (select id from public.mock_test_codes(pg_temp.tid(1)) where code = pg_temp.code(1, 4))), 'An admin cancels an unused code');
select throws_ok(format('select public.mock_cancel_code(%L)',
  (select id from public.mock_test_codes(pg_temp.tid(1)) where code = pg_temp.code(1, 1))), 'P0001', 'mock_code_used',
  'A used code can''t be cancelled');
select throws_ok($$ select public.mock_cancel_code('00000000-0000-0000-0000-0000000fffff') $$, 'PGRST', null,
  'An unknown code is not found');
select results_eq(
  format($$ select c.code, c.used_by_name, c.used_at is not null, c.cancelled_at is not null
            from public.mock_test_codes(%L) c order by c.code $$, pg_temp.tid(1)),
  format($$ values (%L, (select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000e1'), true, false),
                   (%L, null::text, false, false),
                   (%L, (select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), true, false),
                   (%L, null::text, false, true) $$,
         pg_temp.code(1, 1), pg_temp.code(1, 2), pg_temp.code(1, 3), pg_temp.code(1, 4)),
  'The admin list says who used each code, and which is cancelled');
select is((select r.code from public.mock_test_results(pg_temp.tid(1)) r), pg_temp.code(1, 1),
  'The results page shows the code the student used');
reset role;
select is((select count(*)::int from public.audit_log where action = 'mock_code_cancelled'
           and details->>'code' = pg_temp.code(1, 4)), 1, 'Cancelling is audited');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select is(public.mock_redeem_code(pg_temp.tid(1), pg_temp.code(1, 4)), '{"outcome": "refused", "reason": "cancelled"}'::jsonb,
  'A cancelled code is refused as cancelled');
reset role;

select * from finish();
rollback;
