-- A signed-up user promoted to parent owes the care terms (20261203100000): promotion sets
-- care_terms_due_at, accept_care_terms records both and clears it. Existing parents owe nothing.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();
update private.sign_up_settings set email_open = true;

select tests.create_staff('00000000-0000-0000-0000-0000000cc001', 'care-admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000cc002', 'care-tutor@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-0000000cc011', 'care-user@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000cc012', 'care-old-parent@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000cc013', 'care-kid@test.local', 'student');
insert into public.students (id, full_name, year_level) values
  ('00000000-0000-0000-0000-0000000cc021', 'Care Child', 6);

select has_column('public', 'profiles', 'care_terms_due_at', 'profiles has care_terms_due_at');
select ok(
  (select care_terms_due_at is null from public.profiles where id = '00000000-0000-0000-0000-0000000cc012'),
  'A parent who already exists owes nothing (new promotions only)'
);

-- ---------------------------------------------------------------------------
-- Promotion sets the debt
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000cc001', 'aal2');
select lives_ok(
  $$ select public.admin_promote_user('00000000-0000-0000-0000-0000000cc011', '00000000-0000-0000-0000-0000000cc021') $$,
  'An admin promotes a finished user to parent'
);
reset role;
select ok(
  (select role = 'parent' and care_terms_due_at is not null
          and health_terms_accepted_at is null and pickup_terms_accepted_at is null
   from public.profiles where id = '00000000-0000-0000-0000-0000000cc011'),
  'The promoted parent owes the care terms and has agreed to neither yet'
);
select is(
  (select count(*)::int from public.student_guardians
   where parent_id = '00000000-0000-0000-0000-0000000cc011'
     and student_id = '00000000-0000-0000-0000-0000000cc021'),
  1, 'Promotion still links the child'
);
select is(
  (select details ->> 'promoted_from' from public.audit_log
   where action = 'parent_linked' and target_id = '00000000-0000-0000-0000-0000000cc011'),
  'user', 'Promotion is still audited as before'
);

-- ---------------------------------------------------------------------------
-- accept_care_terms: refusals
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000cc011');
select throws_ok(
  $$ select public.accept_care_terms(false, true) $$,
  'health_terms_required', 'The health and emergency terms are required'
);
select throws_ok(
  $$ select public.accept_care_terms(true, false) $$,
  'pickup_terms_required', 'The drop-off and pick-up terms are required'
);
select throws_ok(
  $$ select public.accept_care_terms(true, null) $$,
  'pickup_terms_required', 'No answer is not agreement'
);
select throws_ok(
  $$ update public.profiles set care_terms_due_at = null
     where id = '00000000-0000-0000-0000-0000000cc011' $$,
  '42501', null, 'The promoted parent cannot clear the debt directly'
);
reset role;
select ok(
  (select care_terms_due_at is not null from public.profiles
   where id = '00000000-0000-0000-0000-0000000cc011'),
  'A refusal leaves the debt in place'
);

select tests.authenticate_as('00000000-0000-0000-0000-0000000cc012');
select throws_ok(
  $$ select public.accept_care_terms(true, true) $$,
  '42501', 'not_allowed', 'A parent who owes nothing cannot call it'
);
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000cc013');
select throws_ok(
  $$ select public.accept_care_terms(true, true) $$,
  '42501', 'not_allowed', 'A student cannot call it'
);
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000cc002');
select throws_ok(
  $$ select public.accept_care_terms(true, true) $$,
  '42501', 'not_allowed', 'A tutor cannot call it'
);
reset role;
select ok(
  not has_function_privilege('anon', 'public.accept_care_terms(boolean, boolean)', 'execute'),
  'Signed-out visitors cannot call accept_care_terms'
);

-- A deactivated promoted parent cannot accept either.
update public.profiles set is_active = false where id = '00000000-0000-0000-0000-0000000cc011';
select tests.authenticate_as('00000000-0000-0000-0000-0000000cc011');
select throws_ok(
  $$ select public.accept_care_terms(true, true) $$,
  '42501', 'not_allowed', 'A deactivated parent cannot accept'
);
reset role;
update public.profiles set is_active = true where id = '00000000-0000-0000-0000-0000000cc011';

-- ---------------------------------------------------------------------------
-- accept_care_terms: agreeing clears the debt
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000cc011');
select lives_ok(
  $$ select public.accept_care_terms(true, true) $$,
  'The promoted parent agrees to both care terms'
);
reset role;
select ok(
  (select care_terms_due_at is null and health_terms_accepted_at is not null
          and pickup_terms_accepted_at is not null
   from public.profiles where id = '00000000-0000-0000-0000-0000000cc011'),
  'Both times are saved and nothing is owed any more'
);
select results_eq(
  $$ select actor_id, details from public.audit_log
     where action = 'care_terms_accepted' and target_id = '00000000-0000-0000-0000-0000000cc011' $$,
  $$ values ('00000000-0000-0000-0000-0000000cc011'::uuid, '{"health_terms": true, "pickup_terms": true}'::jsonb) $$,
  'Agreeing is audited once, by the parent'
);

select tests.authenticate_as('00000000-0000-0000-0000-0000000cc011');
select throws_ok(
  $$ select public.accept_care_terms(true, true) $$,
  '42501', 'not_allowed', 'Once agreed, it cannot be called again'
);
reset role;

select * from finish();
rollback;
