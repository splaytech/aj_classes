-- Care and conduct terms (20261202100000): parents must agree to the health and pick-up terms,
-- students to the code of conduct; parents get two more optional choices (class recordings,
-- leaving on their own), withdrawable and logged like the first three.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();

-- Invited (signed in, password chosen, not finished): parent p1, tutor t1, student s1.
select tests.create_family_account('00000000-0000-0000-0000-0000000006e1', 'carep1@test.local', 'parent', p_joined => false);
select tests.create_staff('00000000-0000-0000-0000-0000000000e1', 'caretutor@test.local', p_joined => false);
select tests.create_family_account('00000000-0000-0000-0000-0000000005e1', 'carekid@test.local', 'student', p_joined => false);
insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-00000000de01', 'Care Kid', 7, '00000000-0000-0000-0000-0000000005e1', now(), 'admin');
update auth.users set email_confirmed_at = now(), last_sign_in_at = now(), encrypted_password = 'bcrypt-hash'
where id in ('00000000-0000-0000-0000-0000000006e1', '00000000-0000-0000-0000-0000000000e1',
             '00000000-0000-0000-0000-0000000005e1');

-- ---------------------------------------------------------------------------
-- Parents: both care terms are required
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000006e1');
select throws_ok(
  $$ select public.complete_onboarding('Parent One', null, null, true) $$,
  'health_terms_required', 'A parent must agree to the health and emergency terms'
);
select throws_ok(
  $$ select public.complete_onboarding('Parent One', null, null, true, accepts_health_terms => true) $$,
  'pickup_terms_required', 'A parent must also agree to the drop-off and pick-up terms'
);
select throws_ok(
  $$ select public.complete_onboarding('Parent One', null, null, false,
       accepts_health_terms => true, accepts_pickup_terms => true) $$,
  'terms_required', 'The care terms do not replace the Terms'
);
select throws_ok(
  $$ select public.complete_onboarding('Parent One', null, null, true,
       accepts_health_terms => true, accepts_pickup_terms => true, accepts_conduct => true) $$,
  'invalid_input', 'A parent cannot agree to the student code of conduct'
);
select lives_ok(
  $$ select public.complete_onboarding('Parent One', null, null, true,
       accepts_health_terms => true, accepts_pickup_terms => true,
       allows_recording => true, allows_leaving_alone => false) $$,
  'A parent with both care terms is activated, with the optional choices they made'
);
reset role;

select ok(
  (select health_terms_accepted_at is not null and pickup_terms_accepted_at is not null
          and conduct_accepted_at is null
          and recording_consent_at is not null and leave_alone_consent_at is null
   from public.profiles where id = '00000000-0000-0000-0000-0000000006e1'),
  'Care terms saved, no conduct time; recording yes, leaving alone no'
);
select is(
  (select details from public.audit_log
   where action = 'account_activated' and target_id = '00000000-0000-0000-0000-0000000006e1'),
  '{"role": "parent", "marketing": false, "results_publicity": false, "video_publicity": false, "recording": true, "leave_alone": false}'::jsonb,
  'The activation log records the new choices too'
);

-- ---------------------------------------------------------------------------
-- Students: the code of conduct is required; nothing for parents
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000005e1');
select throws_ok(
  $$ select public.complete_onboarding('Care Kid', null, '7', true) $$,
  'conduct_required', 'A student must agree to the code of conduct'
);
select throws_ok(
  $$ select public.complete_onboarding('Care Kid', null, '7', true,
       accepts_conduct => true, accepts_health_terms => true) $$,
  'invalid_input', 'A student cannot agree to the parent care terms'
);
select throws_ok(
  $$ select public.complete_onboarding('Care Kid', null, '7', true,
       accepts_conduct => true, allows_leaving_alone => true) $$,
  'invalid_input', 'A student (a minor) cannot give the leaving-alone permission'
);
select lives_ok(
  $$ select public.complete_onboarding('Care Kid', null, '7', true, accepts_conduct => true) $$,
  'A student who agrees to the code of conduct is activated'
);
reset role;

select ok(
  (select conduct_accepted_at is not null and health_terms_accepted_at is null
          and pickup_terms_accepted_at is null
   from public.profiles where id = '00000000-0000-0000-0000-0000000005e1'),
  'The conduct time is saved, and no care terms for a student'
);

-- ---------------------------------------------------------------------------
-- Staff: none of these
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000e1');
select throws_ok(
  $$ select public.complete_onboarding('Care Tutor', '0412 345 678', null, true, accepts_pickup_terms => true) $$,
  'invalid_input', 'A tutor cannot agree to the parent care terms'
);
select throws_ok(
  $$ select public.complete_onboarding('Care Tutor', '0412 345 678', null, true, accepts_conduct => true) $$,
  'invalid_input', 'A tutor cannot agree to the student code of conduct'
);
select throws_ok(
  $$ select public.complete_onboarding('Care Tutor', '0412 345 678', null, true, allows_recording => true) $$,
  'invalid_input', 'A tutor cannot give the recording permission'
);
select lives_ok(
  $$ select public.complete_onboarding('Care Tutor', '0412 345 678', null, true) $$,
  'A tutor finishes setup with none of the new boxes'
);
reset role;
select ok(
  (select health_terms_accepted_at is null and pickup_terms_accepted_at is null
          and conduct_accepted_at is null
   from public.profiles where id = '00000000-0000-0000-0000-0000000000e1'),
  'No care or conduct times for staff'
);

-- ---------------------------------------------------------------------------
-- Nobody writes the columns directly
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000006e1');
select throws_ok(
  $$ update public.profiles set leave_alone_consent_at = now()
     where id = '00000000-0000-0000-0000-0000000006e1' $$,
  '42501', null, 'A parent cannot set the leaving-alone column directly'
);
select throws_ok(
  $$ update public.profiles set health_terms_accepted_at = null
     where id = '00000000-0000-0000-0000-0000000006e1' $$,
  '42501', null, 'A parent cannot clear the care terms time directly'
);
reset role;

-- ---------------------------------------------------------------------------
-- set_my_consents: the new choices
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000006e1');
select lives_ok(
  $$ select public.set_my_consents(false, false, false, false, true) $$,
  'A parent can withdraw recording and allow leaving alone'
);
reset role;
select ok(
  (select recording_consent_at is null and leave_alone_consent_at is not null
   from public.profiles where id = '00000000-0000-0000-0000-0000000006e1'),
  'Recording cleared, leaving alone set'
);
select is(
  (select details from public.audit_log
   where action = 'consent_changed' and target_id = '00000000-0000-0000-0000-0000000006e1'),
  '{"recording": false, "leave_alone": true}'::jsonb,
  'Only the new choices that changed are logged'
);

-- An older caller that sends only the first three choices leaves the new ones as they are.
select tests.authenticate_as('00000000-0000-0000-0000-0000000006e1');
select lives_ok(
  $$ select public.set_my_consents(true, false, false) $$,
  'The three-choice call still works'
);
reset role;
select ok(
  (select marketing_consent_at is not null and recording_consent_at is null
          and leave_alone_consent_at is not null
   from public.profiles where id = '00000000-0000-0000-0000-0000000006e1'),
  'Leaving alone is kept when the call leaves it out'
);

select tests.authenticate_as('00000000-0000-0000-0000-0000000005e1');
select throws_ok(
  $$ select public.set_my_consents(false, false, false, true, true) $$,
  '42501', null, 'A student cannot set the new parent choices'
);
reset role;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

select ok(
  not has_function_privilege('anon',
    'public.complete_onboarding(text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean)',
    'execute'),
  'Signed-out visitors cannot call complete_onboarding'
);
select ok(
  not has_function_privilege('anon', 'public.set_my_consents(boolean, boolean, boolean, boolean, boolean)', 'execute'),
  'Signed-out visitors cannot call set_my_consents'
);
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in ('complete_onboarding', 'set_my_consents')),
  2, 'The old signatures are gone: one complete_onboarding and one set_my_consents'
);

select * from finish();
rollback;
