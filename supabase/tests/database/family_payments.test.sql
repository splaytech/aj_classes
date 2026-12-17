-- Family codes and the admin payments list (docs/delivery/2026-12-17-family-payments;
-- migration 20261220100000_family_payments.sql): every student has a family code, siblings can
-- share one, payments match on the code in the bank description, and only admins see payments.
-- Every check names its own rows, so data already in a local database doesn't matter.

begin;
select no_plan();
select tests.remove_all_accounts();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000006a1', 'parent1@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000006a2', 'parent2@test.local', 'parent');

insert into public.students (id, full_name, year_level) values
  ('00000000-0000-0000-0000-0000000005e1', 'Fam Student One', 7),
  ('00000000-0000-0000-0000-0000000005e2', 'Fam Student Two', 9),
  ('00000000-0000-0000-0000-0000000005e3', 'Fam Student Three', 5);
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-0000000005e1', '00000000-0000-0000-0000-0000000006a1'),
  ('00000000-0000-0000-0000-0000000005e3', '00000000-0000-0000-0000-0000000006a2');

create function pg_temp.code_of(student uuid) returns text language sql
as $$ select f.code from public.families f join public.students s on s.family_id = f.id where s.id = student $$;

-- ---------------------------------------------------------------------------
-- Codes
-- ---------------------------------------------------------------------------

select matches(pg_temp.code_of('00000000-0000-0000-0000-0000000005e1'), '^AJ-[0-9]{4,}$',
  'A new student gets a family code on their own');
select isnt(pg_temp.code_of('00000000-0000-0000-0000-0000000005e1'),
            pg_temp.code_of('00000000-0000-0000-0000-0000000005e2'), 'and each student their own');
select is((select count(*)::int from public.students where family_id is null), 0, 'No student is without a family');

-- ---------------------------------------------------------------------------
-- Who may do what
-- ---------------------------------------------------------------------------

select ok(not has_function_privilege('anon', f, 'execute'), format('anon can''t execute %s', f))
from unnest(array['public.admin_record_payment(date, int, text, text, text, text)',
  'public.admin_assign_payment(uuid, text)', 'public.admin_delete_payment(uuid)',
  'public.admin_set_student_family(uuid, text)']) f;
select ok(not has_function_privilege('authenticated', 'private.family_from_text(text)', 'execute'),
  'The code lookup is not callable by users');
select ok(not has_table_privilege('authenticated', 'public.family_payments', 'insert'),
  'Payments can only be written through the admin functions');
select ok(not has_column_privilege('authenticated', 'public.students', 'family_id', 'update'),
  'A student''s family is changed only through the admin function');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$select public.admin_record_payment(current_date, 5000, 'X', 'AJ-1001', '', '')$$,
  '42501', 'not_admin', 'A tutor can''t record a payment');
select throws_ok($$select public.admin_set_student_family('00000000-0000-0000-0000-0000000005e1', '')$$,
  '42501', 'not_admin', 'or change a family');
select is((select count(*)::int from public.family_payments), 0, 'and sees no payments');
reset role;

-- ---------------------------------------------------------------------------
-- Siblings share a family
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is(public.admin_set_student_family('00000000-0000-0000-0000-0000000005e2',
            lower(pg_temp.code_of('00000000-0000-0000-0000-0000000005e1'))),
          pg_temp.code_of('00000000-0000-0000-0000-0000000005e1'),
  'A student joins a sibling''s family by code, in any case');
select is(pg_temp.code_of('00000000-0000-0000-0000-0000000005e2'),
          pg_temp.code_of('00000000-0000-0000-0000-0000000005e1'), 'and now shares it');
select throws_ok($$select public.admin_set_student_family('00000000-0000-0000-0000-0000000005e2', 'AJ-9999999')$$,
  'P0001', 'family_not_found', 'An unknown code is refused');
select throws_ok($$select public.admin_set_student_family('00000000-0000-0000-0000-0000000005ff', '')$$,
  'P0001', 'student_not_found', 'and so is an unknown student');
select isnt(public.admin_set_student_family('00000000-0000-0000-0000-0000000005e3', ''),
            pg_temp.code_of('00000000-0000-0000-0000-0000000005e1'), 'A blank code starts a new family');
reset role;

-- ---------------------------------------------------------------------------
-- Payments: matched by the code in the bank description
-- ---------------------------------------------------------------------------

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is(public.admin_record_payment(current_date, 33000,  'Pat Parent',
            'Fees ' || pg_temp.code_of('00000000-0000-0000-0000-0000000005e1') || ' term 1', 'INV-12', '')->>'matched',
  'true', 'A description with the code matches the family');
select is(public.admin_record_payment(current_date, 33000, 'Pat Parent',
            'fees ' || replace(lower(pg_temp.code_of('00000000-0000-0000-0000-0000000005e1')), '-', ' '), '', '')->>'matched',
  'true', 'in any case, with a space instead of the dash');
select is(public.admin_record_payment(current_date, 5000, 'Someone', 'for the kids', '', '')->>'matched',
  'false', 'No code leaves it unmatched');
select is(public.admin_record_payment(current_date, 5000, 'Someone', 'AJ-9999999 oops', '', '')->>'matched',
  'false', 'and so does a code nobody has');
select throws_ok($$select public.admin_record_payment(current_date, 0, 'Pat', '', '', '')$$,
  '23514', null, 'A zero amount is refused');
select throws_ok($$select public.admin_record_payment(current_date + 30, 100, 'Pat', '', '', '')$$,
  '23514', null, 'and so is a date in the future');
select is((select count(*)::int from public.family_payments where family_id is null and payer_name = 'Someone'), 2,
  'Both unmatched payments are listed as unmatched');

select lives_ok(format($f$select public.admin_assign_payment(%L, %L)$f$,
  (select id from public.family_payments where reference = 'for the kids'),
  pg_temp.code_of('00000000-0000-0000-0000-0000000005e3')), 'An admin assigns an unmatched payment');
select is((select count(*)::int from public.family_payments where family_id is null and payer_name = 'Someone'), 1,
  'and it leaves the unmatched list');
select throws_ok(format($f$select public.admin_assign_payment(%L, 'AJ-9999999')$f$,
  (select id from public.family_payments where reference like 'AJ-9999999%')),
  'P0001', 'family_not_found', 'Assigning to an unknown code is refused');
select lives_ok(format($f$select public.admin_delete_payment(%L)$f$,
  (select id from public.family_payments where reference like 'AJ-9999999%')), 'A wrong entry is deleted');
select is((select sum(amount_cents)::int from public.family_payments
           where family_id = (select family_id from public.students where id = '00000000-0000-0000-0000-0000000005e1')),
  66000, 'A family''s payments add up');
reset role;

-- ---------------------------------------------------------------------------
-- Who can read
-- ---------------------------------------------------------------------------

create temp table first_code as select pg_temp.code_of('00000000-0000-0000-0000-0000000005e1') as code;
grant select on first_code to authenticated;
select tests.authenticate_as('00000000-0000-0000-0000-0000000006a1');
select is((select count(*)::int from public.family_payments), 0, 'A parent sees no payments');
select is((select code from public.families), (select code from first_code),
  'and sees only their own family code');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000006a2');
select is((select count(*)::int from public.families
           where id = (select family_id from public.students where id = '00000000-0000-0000-0000-0000000005e1')), 0,
  'A parent can''t see another family''s code');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select is((select count(*)::int from public.families), 0, 'A tutor sees no family codes');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select ok((select count(*)::int from public.family_payments) >= 3, 'An admin sees the payments');
reset role;

select * from finish();
rollback;
