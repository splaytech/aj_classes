-- Nightly clean-up of homework files left behind by a deleted student or assignment (ADR-0013).
-- Storage rows are inserted straight into storage.objects. The real Storage API and the
-- file-cleanup function are exercised in supabase/scripts/test-file-cleanup.mjs.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();
set local storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'assignment-files';

select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor1@test.local');
insert into public.classes (id, name, subject, tutor_id, is_active) values
  ('00000000-0000-0000-0000-00000000c001', 'Class one', 'maths', '00000000-0000-0000-0000-0000000000b1', true);
insert into public.students (id, full_name) values
  ('00000000-0000-0000-0000-00000000d001', 'Kid Stays'),
  ('00000000-0000-0000-0000-00000000d002', 'Kid Goes'),
  ('00000000-0000-0000-0000-00000000d003', 'Kid Archived');
insert into public.assignments (id, class_id, title, is_file_handin, status) values
  ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000c001', 'Kept', true, 'published'),
  ('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000c001', 'Deleted', true, 'published');
update public.students set is_active = false where id = '00000000-0000-0000-0000-00000000d003';

insert into storage.objects (bucket_id, name) values
  ('assignment-files', '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0001.pdf'),
  ('assignment-files', '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0002.pdf'),
  ('assignment-files', '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d002/00000000-0000-0000-0000-0000000f0003.jpg'),
  ('assignment-files', '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d003/00000000-0000-0000-0000-0000000f0004.pdf'),
  ('assignment-files', '00000000-0000-0000-0000-00000000e002/attachments/00000000-0000-0000-0000-0000000f0005.pdf'),
  ('assignment-files', '00000000-0000-0000-0000-00000000e002/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0006.pdf'),
  ('assignment-files', 'not-one-of-ours.pdf'),
  ('avatars', '00000000-0000-0000-0000-00000000e009/attachments/00000000-0000-0000-0000-0000000f0007.webp');

delete from vault.secrets where name in ('notify_worker_url', 'notify_worker_secret');
select vault.create_secret('http://worker.test/functions/v1/notifications', 'notify_worker_url');
select vault.create_secret('test-worker-secret', 'notify_worker_secret');
-- Notes what is left behind, then pretends that was this long ago.
create function pg_temp.seen_ago(age interval) returns void language sql as $$
  select private.note_left_behind_files();
  update private.left_behind_files set first_seen_at = now() - age;
$$;
create function pg_temp.cleanup_calls() returns int language sql as $$
  select count(*)::int from net.http_request_queue where url = 'http://worker.test/functions/v1/file-cleanup'
$$;

select is_empty($$ select * from public.left_behind_assignment_objects() $$,
  'Nothing is left behind while every student and assignment exists (unregistered and archived students'' files included)');
select private.kick_file_cleanup();
select is(pg_temp.cleanup_calls(), 0, 'Nothing left behind: the function isn''t called');

delete from public.students where id = '00000000-0000-0000-0000-00000000d002';
select private.kick_file_cleanup();
select is((select count(*) from private.left_behind_files), 1::bigint, 'The first night only notes the file');
select pg_temp.seen_ago('6 days 23 hours');
select private.kick_file_cleanup();
select is_empty($$ select * from public.left_behind_assignment_objects() $$, 'It waits for 7 days');
select is(pg_temp.cleanup_calls(), 0, 'so the function isn''t called');
select pg_temp.seen_ago('7 days');

savepoint before_undo;
insert into public.students (id, full_name) values ('00000000-0000-0000-0000-00000000d002', 'Kid Goes');
select is_empty($$ select * from public.left_behind_assignment_objects() $$,
  'A student put back keeps their files, even on the last day');
select private.kick_file_cleanup();
select is_empty($$ select * from private.left_behind_files $$, 'and their clock is forgotten');
rollback to savepoint before_undo;

select results_eq($$ select * from public.left_behind_assignment_objects() $$,
  $$ values ('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d002/00000000-0000-0000-0000-0000000f0003.jpg') $$,
  'A deleted student''s files are left behind, and nobody else''s');

delete from public.assignments where id = '00000000-0000-0000-0000-00000000e002';
select pg_temp.seen_ago('7 days');
select results_eq($$ select * from public.left_behind_assignment_objects() $$,
  $$ values
    ('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d002/00000000-0000-0000-0000-0000000f0003.jpg'),
    ('00000000-0000-0000-0000-00000000e002/attachments/00000000-0000-0000-0000-0000000f0005.pdf'),
    ('00000000-0000-0000-0000-00000000e002/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0006.pdf') $$,
  'So is everything under a deleted assignment; other buckets and unknown names are never listed');

select private.kick_file_cleanup();
select is(pg_temp.cleanup_calls(), 1, 'With files left behind, the function is called once');
select is(
  (select headers ->> 'x-notify-secret' from net.http_request_queue where url = 'http://worker.test/functions/v1/file-cleanup'),
  'test-worker-secret', 'carrying the shared worker secret');
delete from net.http_request_queue where url = 'http://worker.test/functions/v1/file-cleanup';

-- Set-up that isn't there or isn't understood: no call, and nothing breaks.
delete from vault.secrets where name = 'notify_worker_secret';
select private.kick_file_cleanup();
select vault.create_secret('test-worker-secret', 'notify_worker_secret');
delete from vault.secrets where name = 'notify_worker_url';
select private.kick_file_cleanup();
select vault.create_secret('http://worker.test/elsewhere', 'notify_worker_url');
select private.kick_file_cleanup();
select is((select count(*) from net.http_request_queue where url like 'http://worker.test/%'), 0::bigint,
  'No worker secret, no address, or an address that isn''t the notifications function: no call');

-- An empty table looks like a restore in progress, not like every child having been deleted.
savepoint before_empty;
delete from public.students;
select is_empty($$ select * from public.left_behind_assignment_objects() $$,
  'With no students at all, nothing is listed');
rollback to savepoint before_empty;
delete from public.assignments;
select is_empty($$ select * from public.left_behind_assignment_objects() $$,
  'With no assignments at all, nothing is listed');
rollback to savepoint before_empty;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$ select public.left_behind_assignment_objects() $$, '42501', null,
  'Signed-in people can''t list left-behind files');
select throws_ok($$ select private.kick_file_cleanup() $$, '42501', null, 'nor start the clean-up');
reset role;
set local role anon;
select throws_ok($$ select public.left_behind_assignment_objects() $$, '42501', null, 'nor can visitors');
reset role;
set local role service_role;
select is((select count(*) from public.left_behind_assignment_objects()), 3::bigint, 'The function''s own role can');
reset role;

select results_eq($$ select schedule, command, active from cron.job where jobname = 'homework-file-cleanup' $$,
  $$ values ('0 17 * * *', 'select private.kick_file_cleanup()', true) $$,
  'The nightly job runs the clean-up');

select * from finish();
rollback;
