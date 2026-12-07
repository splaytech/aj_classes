-- Minimum app version (mobile app backend B5;
-- docs/delivery/2026-12-04-mobile-app-backend, AC-10 to AC-12).

begin;
select no_plan();
delete from private.app_minimum_builds;

select has_table('private', 'app_minimum_builds', 'The table exists');
select ok((select relrowsecurity from pg_class where oid = 'private.app_minimum_builds'::regclass),
  'Row-level security is on');
select ok(not has_table_privilege(r, 'private.app_minimum_builds', p), format('%s has no %s', r, p))
from unnest(array['anon', 'authenticated']) as r,
     unnest(array['select', 'insert', 'update', 'delete']) as p;
select ok(has_function_privilege(r, 'public.app_minimum_build(text)', 'execute'), format('%s can call it', r))
from unnest(array['anon', 'authenticated']) as r;
select is(
  (select p.prosecdef::text || ':' || array_to_string(p.proconfig, ',')
   from pg_proc p where p.oid = 'public.app_minimum_build(text)'::regprocedure),
  'true:search_path=""', 'Security definer with an empty search_path');

select is(public.app_minimum_build('ios'), 0, 'No row: no minimum');

insert into private.app_minimum_builds (platform, minimum_build) values ('ios', 7), ('android', 9);
select is(public.app_minimum_build('ios'), 7, 'iOS reads its own number');
select is(public.app_minimum_build('android'), 9, 'Android reads its own number');
select is(public.app_minimum_build('windows'), 0, 'Any other platform: 0');
select is(public.app_minimum_build('IOS'), 0, 'The platform is lower case, exactly');
select is(public.app_minimum_build(null), 0, 'null: 0');

select throws_ok($$ insert into private.app_minimum_builds values ('web', 1) $$, '23514', null,
  'Only ios and android can be stored');
select throws_ok($$ update private.app_minimum_builds set minimum_build = -1 $$, '23514', null,
  'A negative build is refused');

select tests.authenticate_as_anon();
select is(public.app_minimum_build('ios'), 7, 'Signed out, the number can be read');

select * from finish();
rollback;
