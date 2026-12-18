-- Admin → Families (public.admin_list_families, migration 20261225100000): parents who share a
-- child are one family with all their children; leftovers are listed apart; admins only.

begin;
select no_plan();
select tests.remove_all_accounts();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_family_account('00000000-0000-0000-0000-0000000007a1', 'mum@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000007a2', 'dad@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000007a3', 'gran@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000007a4', 'lone@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000007a5', 'gone@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000007a6', 'past@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000007b1', 'eldest@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000007b2', 'orphan@test.local', 'student');
select tests.create_sign_up('00000000-0000-0000-0000-0000000007f1', 'user@test.local');
update public.profiles set is_active = false where id = '00000000-0000-0000-0000-0000000007a5';

insert into public.students (id, full_name, year_level, profile_id, is_active, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-0000000007e1', 'Eldest Child', 10, '00000000-0000-0000-0000-0000000007b1', true, now(), 'admin'),
  ('00000000-0000-0000-0000-0000000007e2', 'Middle Child', 8, null, true, null, null),
  ('00000000-0000-0000-0000-0000000007e3', 'Young Child', 5, null, true, null, null),
  ('00000000-0000-0000-0000-0000000007e4', 'Orphan Account', 7, '00000000-0000-0000-0000-0000000007b2', true, now(), 'admin'),
  ('00000000-0000-0000-0000-0000000007e5', 'No Account No Parent', 7, null, true, null, null),
  ('00000000-0000-0000-0000-0000000007e6', 'Archived Child', 9, null, false, null, null);
-- mum: eldest, middle. dad: middle. gran: dad's other child, so all three are one family.
insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-0000000007e1', '00000000-0000-0000-0000-0000000007a1'),
  ('00000000-0000-0000-0000-0000000007e2', '00000000-0000-0000-0000-0000000007a1'),
  ('00000000-0000-0000-0000-0000000007e2', '00000000-0000-0000-0000-0000000007a2'),
  ('00000000-0000-0000-0000-0000000007e3', '00000000-0000-0000-0000-0000000007a2'),
  ('00000000-0000-0000-0000-0000000007e3', '00000000-0000-0000-0000-0000000007a3'),
  ('00000000-0000-0000-0000-0000000007e1', '00000000-0000-0000-0000-0000000007a5'),
  ('00000000-0000-0000-0000-0000000007e6', '00000000-0000-0000-0000-0000000007a6');

create function pg_temp.emails(people jsonb) returns text language sql
as $$ select coalesce(string_agg(p ->> 'email', ',' order by p ->> 'email'), '')
      from jsonb_array_elements(people) p $$;
create function pg_temp.names(people jsonb) returns text language sql
as $$ select coalesce(string_agg(p ->> 'name', ',' order by n), '')
      from jsonb_array_elements(people) with ordinality as t(p, n) $$;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
create temporary table listed on commit drop as select public.admin_list_families() as result;

select is((select jsonb_array_length(result -> 'families') from listed), 1,
  'Parents who share any child are one family, in one row');
select is((select pg_temp.emails(result -> 'families' -> 0 -> 'parents') from listed),
  'dad@test.local,gran@test.local,mum@test.local', 'Every parent is in the row, a deactivated one is not');
select is((select pg_temp.names(result -> 'families' -> 0 -> 'children') from listed),
  'Eldest Child,Middle Child,Young Child', 'All the brothers and sisters are together, eldest first');
select is((select result #>> '{families,0,children,0,email}' from listed), 'eldest@test.local',
  'A child with an account shows their own email');
select is((select result #>> '{families,0,children,1,email}' from listed), null,
  'A child without one is still listed');
select is((select result #>> '{families,0,children,0,year_level}' from listed), '10', 'with the year level');
select is((select pg_temp.emails(result -> 'parents_without_children') from listed),
  'lone@test.local,past@test.local', 'A parent with no current child is listed apart');
select is((select pg_temp.emails(result -> 'students_without_parents') from listed), 'orphan@test.local',
  'A student with an account and no parent is listed apart; one with no email is left out');
select is((select pg_temp.emails(result -> 'other_users') from listed), 'user@test.local',
  'Signed-up users who are not parents are listed apart');
select ok((select result::text !~ '(tutor|admin|gone)@test' from listed),
  'Staff and deactivated accounts are nowhere in the list');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok('select public.admin_list_families()', '42501', 'not_admin',
  'An admin without two-step sign-in is refused');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok('select public.admin_list_families()', '42501', 'not_admin', 'A tutor is refused');
select tests.authenticate_as('00000000-0000-0000-0000-0000000007a1');
select throws_ok('select public.admin_list_families()', '42501', 'not_admin', 'A parent is refused');
select tests.authenticate_as('00000000-0000-0000-0000-0000000007b1');
select throws_ok('select public.admin_list_families()', '42501', 'not_admin', 'A student is refused');
select tests.authenticate_as('00000000-0000-0000-0000-0000000007f1');
select throws_ok('select public.admin_list_families()', '42501', 'not_admin', 'A signed-up user is refused');
select tests.authenticate_as_anon();
select throws_ok('select public.admin_list_families()', '42501', null, 'A visitor cannot call it at all');

select * from finish();
rollback;
