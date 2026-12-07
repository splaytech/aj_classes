-- Updated policies (20261208110000): accept_policy_update clears the debt, stamps the Terms date and
-- turns on the four consents a parent or signed-up user can have, never "leaving on their own".

begin;
select no_plan();
select tests.remove_all_accounts();
update private.sign_up_settings set email_open = true;

select tests.create_staff('00000000-0000-0000-0000-0000000dd001', 'pol-tutor@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000dd011', 'pol-parent@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000dd012', 'pol-student@test.local', 'student');
select tests.create_sign_up('00000000-0000-0000-0000-0000000dd013', 'pol-user@test.local');

select has_column('public', 'profiles', 'policy_update_due_at', 'profiles has policy_update_due_at');

-- Not due: refused.
select tests.authenticate_as('00000000-0000-0000-0000-0000000dd011');
select throws_ok($$ select public.accept_policy_update() $$, '42501', 'not_due', 'Nothing owed: refused');
reset role;

-- The release flags everyone who finished setup; the parent had said no to media before.
update public.profiles set policy_update_due_at = now()
where id in ('00000000-0000-0000-0000-0000000dd001', '00000000-0000-0000-0000-0000000dd011',
             '00000000-0000-0000-0000-0000000dd012', '00000000-0000-0000-0000-0000000dd013');
update public.profiles
set terms_accepted_at = '2026-11-01T00:00:00Z',
    marketing_consent_at = '2026-11-01T00:00:00Z',
    leave_alone_consent_at = null
where id = '00000000-0000-0000-0000-0000000dd011';

select tests.authenticate_as('00000000-0000-0000-0000-0000000dd011');
select lives_ok($$ select public.accept_policy_update() $$, 'A parent accepts');
reset role;
select results_eq(
  $$ select policy_update_due_at is null, terms_accepted_at > '2026-11-02'::timestamptz,
            marketing_consent_at = '2026-11-01T00:00:00Z'::timestamptz,
            recording_consent_at is not null, results_publicity_consent_at is not null,
            video_publicity_consent_at is not null, leave_alone_consent_at is null
     from public.profiles where id = '00000000-0000-0000-0000-0000000dd011' $$,
  $$ values (true, true, true, true, true, true, true) $$,
  'Debt cleared, Terms date new, earlier dates kept, the other three on, leaving-alone untouched');
select is((select details ->> 'policy_update' from public.audit_log
           where actor_id = '00000000-0000-0000-0000-0000000dd011' and action = 'consent_changed'
           order by created_at desc limit 1), 'true', 'and it is audited');

-- A tutor and a student: only the Terms date.
select tests.authenticate_as('00000000-0000-0000-0000-0000000dd001');
select lives_ok($$ select public.accept_policy_update() $$, 'A tutor accepts');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000dd012');
select lives_ok($$ select public.accept_policy_update() $$, 'A student accepts');
reset role;
select results_eq(
  $$ select policy_update_due_at is null, terms_accepted_at is not null,
            marketing_consent_at is null and recording_consent_at is null
            and results_publicity_consent_at is null and video_publicity_consent_at is null
     from public.profiles
     where id in ('00000000-0000-0000-0000-0000000dd001', '00000000-0000-0000-0000-0000000dd012')
     order by id $$,
  $$ values (true, true, true), (true, true, true) $$,
  'Staff and students get no consents turned on');

-- A signed-up user has consents too.
select tests.authenticate_as('00000000-0000-0000-0000-0000000dd013');
select lives_ok($$ select public.accept_policy_update() $$, 'A signed-up user accepts');
reset role;
select ok(
  (select results_publicity_consent_at is not null and recording_consent_at is not null
     from public.profiles where id = '00000000-0000-0000-0000-0000000dd013'),
  'and has the consents on');

-- Once only; and nobody can write the flag themselves.
select tests.authenticate_as('00000000-0000-0000-0000-0000000dd011');
select throws_ok($$ select public.accept_policy_update() $$, '42501', 'not_due', 'A second accept is refused');
select throws_ok(
  $$ update public.profiles set policy_update_due_at = null where id = '00000000-0000-0000-0000-0000000dd011' $$,
  '42501', null, 'The flag is not writable by the account');
reset role;

select tests.authenticate_as_anon();
select throws_ok($$ select public.accept_policy_update() $$, '42501', null, 'A visitor cannot call it');
reset role;

select * from finish();
rollback;
