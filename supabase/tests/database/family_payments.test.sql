-- Payment codes and the admin payments list (docs/delivery/2026-12-17-family-payments; migrations
-- 20261220100000 and 20261223100000): every student and every account that is not a student's has
-- its own code, AA-01 to ZZ-99; payments match on the code in the bank description; only admins
-- see payments. Every check names its own rows, so data already in a local database doesn't matter.

begin;
select no_plan();
select tests.remove_all_accounts();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000006a1', 'parent1@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000006a2', 'parent2@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000005a1', 'kid1@test.local', 'student');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f1', 'user@test.local');

insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-0000000005e1', 'Fam Student One', 7, '00000000-0000-0000-0000-0000000005a1', now(), 'admin'),
  ('00000000-0000-0000-0000-0000000005e2', 'Fam Student Two', 9, null, null, null),
  ('00000000-0000-0000-0000-0000000005e3', 'Fam Student Three', 5, null, null, null);
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-0000000005e1', '00000000-0000-0000-0000-0000000006a1'),
  ('00000000-0000-0000-0000-0000000005e2', '00000000-0000-0000-0000-0000000006a1'),
  ('00000000-0000-0000-0000-0000000005e3', '00000000-0000-0000-0000-0000000006a2');

create function pg_temp.student_code(student uuid) returns text language sql
as $$ select f.code from public.families f join public.students s on s.family_id = f.id where s.id = student $$;
create function pg_temp.account_code(account uuid) returns text language sql
as $$ select f.code from public.families f join public.profiles p on p.family_id = f.id where p.id = account $$;

-- ---------------------------------------------------------------------------
-- The sequence: AA-01 ... AA-99, AB-01 ... AZ-99, BA-01 ... ZZ-99
-- ---------------------------------------------------------------------------

select results_eq(
  $$ select private.payment_code_for(n) from unnest(array[1, 2, 98, 99, 100, 198, 199, 2574, 2575, 66923, 66924]) n $$,
  $$ values ('AA-01'), ('AA-02'), ('AA-98'), ('AA-99'), ('AB-01'), ('AB-99'), ('AC-01'), ('AZ-99'), ('BA-01'), ('ZZ-98'), ('ZZ-99') $$,
  'Codes run AA-01 to AA-99, then AB-01, through AZ-99, then BA-01, to ZZ-99');
select throws_ok('select private.payment_code_for(66925)', 'P0001', 'payment_codes_exhausted', 'There are 66,924 codes and no more');
select throws_ok('select private.payment_code_for(0)', 'P0001', 'payment_codes_exhausted', 'and no code 0');
select is((select count(distinct private.payment_code_for(n)) from generate_series(1, 66924) n)::int, 66924,
  'Every one of the 66,924 codes is different');

-- ---------------------------------------------------------------------------
-- Everyone has their own code
-- ---------------------------------------------------------------------------

select matches(pg_temp.student_code('00000000-0000-0000-0000-0000000005e1'), '^[A-Z]{2}-[0-9]{2}$',
  'A student gets a code like AA-01 on their own');
select is((select count(distinct s.family_id)::int from public.students s
           where s.id in ('00000000-0000-0000-0000-0000000005e1', '00000000-0000-0000-0000-0000000005e2',
                          '00000000-0000-0000-0000-0000000005e3')), 3,
  'Brothers and sisters each have their own code');
select throws_ok($$update public.students set family_id = (select family_id from public.students
                     where id = '00000000-0000-0000-0000-0000000005e1')
                   where id = '00000000-0000-0000-0000-0000000005e2'$$, '23505', null,
  'Two students can''t share a code');
select is((select count(*)::int from public.students where family_id is null), 0, 'No student is without a code');
select matches(pg_temp.account_code('00000000-0000-0000-0000-0000000006a1'), '^[A-Z]{2}-[0-9]{2}$', 'A parent has a code');
select matches(pg_temp.account_code('00000000-0000-0000-0000-0000000000f1'), '^[A-Z]{2}-[0-9]{2}$', 'so does a signed-up user');
select matches(pg_temp.account_code('00000000-0000-0000-0000-0000000000b1'), '^[A-Z]{2}-[0-9]{2}$', 'a tutor');
select matches(pg_temp.account_code('00000000-0000-0000-0000-0000000000a1'), '^[A-Z]{2}-[0-9]{2}$', 'and an admin');
select is(pg_temp.account_code('00000000-0000-0000-0000-0000000005a1'), null,
  'A student''s own account has none: it uses its student record''s code');
select is((select count(*)::int from public.profiles where role <> 'student' and family_id is null), 0,
  'No account that is not a student''s is without a code');
select is((select count(*) - count(distinct code) from public.families)::int, 0, 'No two codes are the same');

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', f, 'execute'), format('anon can''t execute %s', f))
from unnest(array['public.admin_record_payment(date, int, text, text, text, text)',
  'public.admin_assign_payment(uuid, text)', 'public.admin_delete_payment(uuid)']) f;
select ok(not has_function_privilege('authenticated', f, 'execute'), format('users can''t execute %s', f))
from unnest(array['private.family_from_text(text)', 'private.next_payment_code()', 'private.payment_code_for(bigint)']) f;
select ok(not has_table_privilege('authenticated', 'public.family_payments', 'insert'),
  'Payments can only be written through the admin functions');
select ok(not has_column_privilege('authenticated', 'public.students', 'family_id', 'update'),
  'A student''s code can''t be changed by a user');
select ok(not has_column_privilege('authenticated', 'public.profiles', 'family_id', 'update'),
  'nor can an account''s');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$select public.admin_record_payment(current_date, 5000, 'X', 'AA-01', '', '')$$,
  '42501', 'not_admin', 'A tutor can''t record a payment');
select is((select count(*)::int from public.family_payments), 0, 'and sees no payments');
reset role;

-- ---------------------------------------------------------------------------
-- Payments: matched by the one code in the bank description
-- ---------------------------------------------------------------------------

create temp table codes as
select pg_temp.student_code('00000000-0000-0000-0000-0000000005e1') as one,
       pg_temp.student_code('00000000-0000-0000-0000-0000000005e2') as two,
       pg_temp.account_code('00000000-0000-0000-0000-0000000000f1') as signed_up;
grant select on codes to authenticated;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is(public.admin_record_payment(current_date, 33000, 'Pat Parent',
            'Fees ' || (select one from codes) || ' term 1', 'INV-12', '')->>'matched', 'true',
  'A description with the code matches');
select is(public.admin_record_payment(current_date, 33000, 'Pat Parent',
            'fees ' || replace(lower((select one from codes)), '-', ' '), '', '')->>'matched', 'true',
  'in any case, with a space instead of the dash');
select is(public.admin_record_payment(current_date, 33000, 'Pat Parent',
            'fees ' || replace((select one from codes), '-', ''), '', '')->>'matched', 'true',
  'or with no dash at all');
select is(public.admin_record_payment(current_date, 5000, 'Sign Up', 'mock test ' || (select signed_up from codes), '', '')->>'code',
          (select signed_up from codes), 'A signed-up user''s code matches too, and the answer says which');
select is(public.admin_record_payment(current_date, 5000, 'Someone', 'for the kids', '', '')->>'matched', 'false',
  'No code leaves it unmatched');
select is(public.admin_record_payment(current_date, 5000, 'Both', (select one from codes) || ' and ' || (select two from codes), '', '')->>'matched',
          'false', 'Two different codes in one description could be either, so it is left for an admin');
select is(public.admin_record_payment(current_date, 5000, 'Same', (select one from codes) || ' ' || (select one from codes), '', '')->>'matched',
          'true', 'but the same code twice is fine');
select is(public.admin_record_payment(current_date, 5000, 'Longer', (select one from codes) || '123', '', '')->>'matched', 'false',
  'A code with more digits after it is not that code');
select throws_ok($$select public.admin_record_payment(current_date, 0, 'Pat', '', '', '')$$,
  '23514', null, 'A zero amount is refused');
select throws_ok($$select public.admin_record_payment(current_date + 30, 100, 'Pat', '', '', '')$$,
  '23514', null, 'and so is a date in the future');

select lives_ok(format($f$select public.admin_assign_payment(%L, %L)$f$,
  (select id from public.family_payments where reference = 'for the kids'), (select two from codes)),
  'An admin assigns an unmatched payment');
select throws_ok(format($f$select public.admin_assign_payment(%L, 'AJ-9999999')$f$,
  (select id from public.family_payments where payer_name = 'Both')), 'P0001', 'family_not_found',
  'Assigning to a code nobody has is refused');
select lives_ok(format($f$select public.admin_delete_payment(%L)$f$,
  (select id from public.family_payments where payer_name = 'Longer')), 'A wrong entry is deleted');
select is((select sum(amount_cents)::int from public.family_payments
           where family_id = (select family_id from public.students where id = '00000000-0000-0000-0000-0000000005e1')),
  104000, 'A code''s payments add up');
reset role;

-- ---------------------------------------------------------------------------
-- Who can read a code
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000006a1');
select is((select count(*)::int from public.family_payments), 0, 'A parent sees no payments');
select is((select array_agg(code order by code) from public.families),
          (select array_agg(c order by c) from (values ((select one from codes)), ((select two from codes)),
              (pg_temp.account_code('00000000-0000-0000-0000-0000000006a1'))) v(c)),
  'and sees their own code and each of their children''s, and no one else''s');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000006a1');
select results_eq($$ select holder, is_own from public.my_payment_codes() $$,
  $$ values ('', true), ('Fam Student One', false), ('Fam Student Two', false) $$,
  'A parent is told their own code first, then each child''s by name');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select results_eq($$ select holder, is_own from public.my_payment_codes() $$, $$ values ('', true) $$,
  'A signed-up user is told only their own code');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select results_eq($$ select holder, is_own from public.my_payment_codes() $$, $$ values ('', true) $$,
  'A student is told their own code, the one on their student record');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000006a2');
select is((select count(*)::int from public.families where id = (select family_id from public.students where id = '00000000-0000-0000-0000-0000000005e1')), 0,
  'A parent can''t see another child''s code');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select is((select array_agg(code) from public.families), array[(select signed_up from codes)],
  'A signed-up user sees only their own code');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select is((select array_agg(code) from public.families), array[(select one from codes)],
  'A student sees their own code, the one on their student record');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select is((select array_agg(code) from public.families), array[pg_temp.account_code('00000000-0000-0000-0000-0000000000b1')],
  'A tutor sees only their own code');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select ok((select count(*) from public.families) >= 6 and (select count(*) from public.family_payments) >= 5,
  'An admin sees every code and the payments');
reset role;

select * from finish();
rollback;
