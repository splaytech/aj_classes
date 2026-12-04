-- "Delete my account" requests (mobile app backend B3;
-- docs/delivery/2026-12-04-mobile-app-backend, AC-4 to AC-8).

begin;
select no_plan();
select tests.remove_all_accounts();

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.create_staff('00000000-0000-0000-0000-0000000000b2', 'gone@test.local', p_active => false);
select tests.create_family_account('00000000-0000-0000-0000-0000000000c2', 'parent@test.local', 'parent');
select tests.create_staff('00000000-0000-0000-0000-0000000000d1', 'invited@test.local', p_joined => false);

-- Storage and grants
select has_table('private', 'account_deletion_requests', 'The requests table exists');
select ok((select relrowsecurity from pg_class where oid = 'private.account_deletion_requests'::regclass),
  'Row-level security is on');
select is((select count(*)::int from pg_policies
           where schemaname = 'private' and tablename = 'account_deletion_requests'),
  0, 'It has no policy');
select ok(not has_table_privilege(r, 'private.account_deletion_requests', p), format('%s has no %s', r, p))
from unnest(array['anon', 'authenticated']) as r,
     unnest(array['select', 'insert', 'update', 'delete']) as p;
-- Checked with has_function_privilege, never by calling as anon (local psql crash, README).
select ok(not has_function_privilege('anon', f, 'execute'), format('anon cannot run %s', f))
from unnest(array['public.request_account_deletion()', 'public.admin_list_deletion_requests()']) as f;
select is(
  (select array_agg(p.proname::text || ':' || p.prosecdef::text || ':' || array_to_string(p.proconfig, ',') order by p.proname)
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in ('request_account_deletion', 'admin_list_deletion_requests')),
  array['admin_list_deletion_requests:true:search_path=""', 'request_account_deletion:true:search_path=""'],
  'Both are security definer with an empty search_path');

-- Asking (AC-4, AC-5)
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c2');
select ok(public.request_account_deletion() is not null, 'A parent can ask, and gets the time back');
reset role;
-- An older first request, so a second call that moved the time would be seen.
update private.account_deletion_requests set requested_at = '2026-01-01T00:00:00Z';
select tests.authenticate_as('00000000-0000-0000-0000-0000000000c2');
select is(public.request_account_deletion(), '2026-01-01T00:00:00Z'::timestamptz,
  'Asking again returns the first time');
reset role;
select results_eq(
  'select profile_id from private.account_deletion_requests',
  $$ values ('00000000-0000-0000-0000-0000000000c2'::uuid) $$,
  'One request, for the caller only');
select is(
  (select count(*)::int from public.audit_log
   where action = 'account_deletion_requested'
     and actor_id = '00000000-0000-0000-0000-0000000000c2'
     and target_id = '00000000-0000-0000-0000-0000000000c2'),
  1, 'Logged once');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000d1');
select lives_ok('select public.request_account_deletion()', 'An unfinished account can ask');

-- Refusals (AC-6)
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b2');
select throws_ok('select public.request_account_deletion()', '42501', 'not_allowed',
  'A deactivated account is refused');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-00000000dead');
select throws_ok('select public.request_account_deletion()', '42501', 'not_allowed',
  'A session with no profile is refused');

-- The admin list (AC-7)
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok('select * from public.admin_list_deletion_requests()', '42501', 'not_admin',
  'A tutor cannot list them');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok('select * from public.admin_list_deletion_requests()', '42501', 'not_admin',
  'Nor an admin without two-step');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select results_eq(
  'select email, role::text from public.admin_list_deletion_requests()',
  $$ values ('parent@test.local', 'parent'), ('invited@test.local', 'tutor') $$,
  'An admin sees every open request, oldest first');

-- Deleting the account removes the request (AC-8)
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c2';
select is(
  (select count(*)::int from private.account_deletion_requests
   where profile_id = '00000000-0000-0000-0000-0000000000c2'),
  0, 'The request goes with the account');

select * from finish();
rollback;
