-- Homework file uploads (build-queue item 2, ADR-0002 and ADR-0003; 03-design §2.10): the file
-- hand-in flag, the files table, the private bucket's policies, the register/remove RPCs, the
-- submit rule and what each role can see.
-- Storage rows are inserted straight into storage.objects as the acting user, with the metadata
-- Storage would write ({"size", "mimetype"}). The real Storage API is exercised in
-- supabase/scripts/test-assignment-files.mjs.

begin;
select no_plan();
select tests.remove_all_accounts();
select tests.remove_all_classes();

-- Staff: admin (two-step), tutor 1 (class 1), tutor 2 (class 2)
select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.add_verified_factor('00000000-0000-0000-0000-0000000000a1');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor1@test.local');
select tests.create_staff('00000000-0000-0000-0000-0000000000b2', 'tutor2@test.local');

-- Students: kid1 and kid4 (deactivated) and kid5 (still invited) in class 1, kid3 in class 2.
-- Parents: parent1 → kid1, parent2 → kid3.
select tests.create_family_account('00000000-0000-0000-0000-0000000005a1', 'kid1@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000005a3', 'kid3@test.local', 'student');
select tests.create_family_account('00000000-0000-0000-0000-0000000005a4', 'kid4@test.local', 'student', p_active => false);
select tests.create_family_account('00000000-0000-0000-0000-0000000005a5', 'kid5@test.local', 'student', p_joined => false);
select tests.create_family_account('00000000-0000-0000-0000-0000000006a1', 'parent1@test.local', 'parent');
select tests.create_family_account('00000000-0000-0000-0000-0000000006a2', 'parent2@test.local', 'parent');

insert into public.classes (id, name, subject, tutor_id, is_active) values
  ('00000000-0000-0000-0000-00000000c001', 'Class one', 'maths', '00000000-0000-0000-0000-0000000000b1', true),
  ('00000000-0000-0000-0000-00000000c002', 'Class two', 'english', '00000000-0000-0000-0000-0000000000b2', true);

insert into public.students (id, full_name, year_level, profile_id, consent_recorded_at, consent_source) values
  ('00000000-0000-0000-0000-00000000d001', 'Kid One', 8, '00000000-0000-0000-0000-0000000005a1', now(), 'admin'),
  ('00000000-0000-0000-0000-00000000d003', 'Kid Three', 5, '00000000-0000-0000-0000-0000000005a3', now(), 'admin'),
  ('00000000-0000-0000-0000-00000000d004', 'Kid Four', 8, '00000000-0000-0000-0000-0000000005a4', now(), 'admin'),
  ('00000000-0000-0000-0000-00000000d005', 'Kid Five', 8, '00000000-0000-0000-0000-0000000005a5', now(), 'admin');

insert into public.enrolments (class_id, student_id) values
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000d001'),
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-00000000d003'),
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000d004'),
  ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000d005');

insert into public.student_guardians (student_id, parent_id) values
  ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-0000000006a1'),
  ('00000000-0000-0000-0000-00000000d003', '00000000-0000-0000-0000-0000000006a2');

-- Assignments in class 1 unless named otherwise:
--   e001 file hand-in (max 20)      e002 online, one written question   e003 paper (max 10)
--   e004 file hand-in draft         e005 draft with a question          e006 class 2 file hand-in
--   e007 file hand-in, no max mark
insert into public.assignments (id, class_id, title, max_mark, is_file_handin) values
  ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000c001', 'Hand-in', 20, true),
  ('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000c001', 'Online', null, false),
  ('00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-00000000c001', 'Paper', 10, false),
  ('00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-00000000c001', 'Draft hand-in', null, true),
  ('00000000-0000-0000-0000-00000000e005', '00000000-0000-0000-0000-00000000c001', 'Draft with a question', null, false),
  ('00000000-0000-0000-0000-00000000e006', '00000000-0000-0000-0000-00000000c002', 'Other class hand-in', 20, true),
  ('00000000-0000-0000-0000-00000000e007', '00000000-0000-0000-0000-00000000c001', 'Hand-in, no mark', null, true);

insert into public.assignment_questions (id, assignment_id, kind, prompt, marks) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000e002', 'written', 'Explain', 3),
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-00000000e005', 'written', 'Draft question', 1);

update public.assignments set status = 'published'
where id not in ('00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-00000000e005');


-- AC-2.2 The file hand-in flag ---------------------------------------------------------
select is(
  (select is_file_handin from public.assignments where id = '00000000-0000-0000-0000-00000000e002'), false,
  'The flag is off by default');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select lives_ok(
  $$ insert into public.assignments (class_id, title, is_file_handin)
     values ('00000000-0000-0000-0000-00000000c001', 'New hand-in', true) $$,
  'A tutor can create a file hand-in');
select lives_ok(
  $$ update public.assignments set is_file_handin = false where title = 'New hand-in' $$,
  'A tutor can turn the flag off on a draft');
select lives_ok(
  $$ update public.assignments set is_file_handin = true where title = 'New hand-in' $$,
  'A tutor can turn the flag back on on a draft');
select throws_ok(
  $$ update public.assignments set is_file_handin = false where id = '00000000-0000-0000-0000-00000000e001' $$,
  'P0001', 'assignment_published', 'The type is locked once published');
select throws_ok(
  $$ update public.assignments set is_file_handin = true where id = '00000000-0000-0000-0000-00000000e003' $$,
  'P0001', 'assignment_published', 'Published paper homework can''t become a file hand-in');
select throws_ok(
  $$ update public.assignments set is_file_handin = true where id = '00000000-0000-0000-0000-00000000e005' $$,
  'P0001', 'file_handin_has_questions', 'A draft with questions can''t become a file hand-in');
select throws_ok(
  $$ insert into public.assignment_questions (assignment_id, kind, prompt)
     values ('00000000-0000-0000-0000-00000000e004', 'written', 'Sneaky question') $$,
  'P0001', 'file_handin_has_no_questions', 'A file hand-in never gets questions');
select lives_ok(
  $$ update public.assignments set title = 'Renamed' where id = '00000000-0000-0000-0000-00000000e001' $$,
  'Other changes to a published file hand-in still work');
delete from public.assignments where title = 'New hand-in';
select throws_ok(
  $$ update public.assignments set hold_results = true where id = '00000000-0000-0000-0000-00000000e004' $$,
  'P0001', 'hold_needs_questions', 'A file hand-in can''t hold results: a tutor always returns it (AC-7.2)');
reset role;

select is(private.is_online_assignment('00000000-0000-0000-0000-00000000e001'), true,
  'A file hand-in is online work');
select is(private.is_online_assignment('00000000-0000-0000-0000-00000000e002'), true,
  'Work with questions is still online');
select is(private.is_online_assignment('00000000-0000-0000-0000-00000000e003'), false,
  'Paper homework is not online');


-- AC-2.8 Staff can't set Submitted or Marked on a file hand-in ----------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok(
  $$ insert into public.assignment_results (assignment_id, student_id, status)
     values ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000d001', 'submitted') $$,
  'P0001', 'invalid_status', 'A tutor can''t mark a file hand-in as handed in');
select throws_ok(
  $$ insert into public.assignment_results (assignment_id, student_id, status, mark)
     values ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000d001', 'marked', 10) $$,
  'P0001', 'invalid_status', 'A tutor can''t mark a file hand-in as marked');
reset role;


-- Helpers for the storage cases ---------------------------------------------------------
-- Puts an object into the bucket as the acting user, with the metadata Storage would record.
-- Runs as the caller, so the bucket's INSERT policy applies.
create function tests.put_object(p_name text, p_size bigint default 1000, p_type text default 'application/pdf')
returns void
language sql
as $$
  insert into storage.objects (bucket_id, name, owner_id, metadata)
  values ('assignment-files', p_name, (select auth.uid())::text,
          jsonb_build_object('size', p_size, 'mimetype', p_type))
$$;

-- The same as superuser, for an upload the policy would have let through in parallel.
create function tests.put_object_for(p_owner uuid, p_name text, p_size bigint default 1000, p_type text default 'application/pdf')
returns void
language sql
security definer
as $$
  insert into storage.objects (bucket_id, name, owner_id, metadata)
  values ('assignment-files', p_name, p_owner::text, jsonb_build_object('size', p_size, 'mimetype', p_type))
$$;

-- How many objects the acting user can see under a prefix (Storage's SELECT policy).
create function tests.visible_objects(p_prefix text)
returns bigint
language sql
as $$
  select count(*) from storage.objects where bucket_id = 'assignment-files' and name like p_prefix || '%'
$$;


-- Paths and the bucket ------------------------------------------------------------------
select is(
  (select row(assignment_id, student_id, file_id, folder)::text
   from private.parse_assignment_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0001.pdf')),
  row('00000000-0000-0000-0000-00000000e001'::uuid, null::uuid, '00000000-0000-0000-0000-0000000f0001'::uuid,
      '00000000-0000-0000-0000-00000000e001/attachments')::text,
  'An attachment path is parsed');
select is(
  (select student_id from private.parse_assignment_object(
     '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0001.jpg')),
  '00000000-0000-0000-0000-00000000d001'::uuid, 'A hand-in path names its student');
select is(
  (select assignment_id from private.parse_assignment_object(
     '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0001.html')),
  null, 'Another extension is not a valid path');
select is(
  (select assignment_id from private.parse_assignment_object(
     '00000000-0000-0000-0000-00000000e001/attachments/../00000000-0000-0000-0000-0000000f0001.pdf')),
  null, 'A path with extra parts is not valid');

select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'assignment-files' $$,
  $$ values (false, 10485760::bigint, array['application/pdf',
       'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
       'image/jpeg', 'image/png', 'image/webp']) $$,
  'The bucket is private, 10 MB, PDF/DOCX/JPEG/PNG/WebP only (AC-2.4, AC-2.11)');


-- AC-2.1 Tutor attachments, on a draft and a published assignment -----------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select lives_ok($$ select tests.put_object('00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0001.pdf') $$,
  'A tutor uploads an attachment to a draft');
select tests.put_object('00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0002.pdf');
select tests.put_object('00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0003.pdf');
select tests.put_object('00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0004.pdf');
select tests.put_object('00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0005.pdf');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0006.pdf') $$,
  '42501', null, 'Storage refuses a 6th object in the folder (sequential uploads, carry-over 3)');

select is(
  public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
    '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0001.pdf', '  Worksheet.pdf  '),
  '00000000-0000-0000-0000-0000000f0001'::uuid, 'Registering returns the file id from the path');
select is(
  (select file_name || ' ' || byte_size || ' ' || mime_type || ' ' || uploaded_by
   from public.assignment_files where id = '00000000-0000-0000-0000-0000000f0001'),
  'Worksheet.pdf 1000 application/pdf 00000000-0000-0000-0000-0000000000b1',
  'The row records the trimmed name, and the size and type Storage recorded');
select public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
  '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0002.pdf', 'Notes 2.pdf');
select public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
  '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0003.pdf', 'Notes 3.pdf');
select public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
  '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0004.pdf', 'Notes 4.pdf');
select lives_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
       '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0005.pdf', 'Notes 5.pdf') $$,
  'A tutor can attach 5 files');
reset role;

-- A 6th object that got past the soft cap (parallel uploads): the register refuses it.
select tests.put_object_for('00000000-0000-0000-0000-0000000000b1',
  '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0006.pdf');
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
       '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0006.pdf', 'Six.pdf') $$,
  'P0001', 'too_many_files', 'A 6th attachment is refused (hard cap on registered files)');

select lives_ok($$ select tests.put_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0007.pdf') $$,
  'A tutor uploads an attachment to published work');
select lives_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0007.pdf', 'Worksheet.pdf') $$,
  'A tutor attaches a file to published work');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e004',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0007.pdf', 'Wrong.pdf') $$,
  'P0001', 'invalid_input', 'A path in another assignment''s folder is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0009.pdf', 'Wrong.pdf') $$,
  'P0001', 'invalid_input', 'Staff can''t register a file in a student''s folder');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', 'Never uploaded.pdf') $$,
  'P0001', 'file_missing', 'A file that was never uploaded can''t be registered');
select tests.put_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', '   ') $$,
  'P0001', 'invalid_input', 'A blank file name is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', repeat('x', 201)) $$,
  'P0001', 'invalid_input', 'A file name over 200 characters is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', E'answers\u202Efdp.exe') $$,
  'P0001', 'invalid_input', 'A name with a right-to-left override ("answers‮fdp.exe") is refused (S1)');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', E'work\u2066.pdf') $$,
  'P0001', 'invalid_input', 'A name with a bidi isolate is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', E'line\u0085break.pdf') $$,
  'P0001', 'invalid_input', 'A name with a C1 control character is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', E'tab\there.pdf') $$,
  'P0001', 'invalid_input', 'A name with a tab is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', '../work.pdf') $$,
  'P0001', 'invalid_input', 'A name with a slash is refused');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', E'C:\\work.pdf') $$,
  'P0001', 'invalid_input', 'A name with a backslash is refused');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b2');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0010.pdf') $$,
  '42501', null, 'Another class''s tutor can''t upload an attachment');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', 'Mine.pdf') $$,
  'P0002', 'not_found', 'Another class''s tutor can''t attach files');
select throws_ok(
  $$ select public.staff_remove_attachment('00000000-0000-0000-0000-0000000f0007') $$,
  'P0002', 'not_found', 'Another class''s tutor can''t remove an attachment');
select is_empty($$ select id from public.assignment_files $$, 'Another class''s tutor sees none of class 1''s files');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0010.pdf') $$,
  '42501', null, 'An admin without two-step can''t upload');
select is_empty($$ select id from public.assignment_files $$, 'An admin without two-step sees no files');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select lives_ok($$ select tests.put_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0008.pdf') $$,
  'An admin uploads an attachment');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0009.pdf', 'Not mine.pdf') $$,
  'P0001', 'file_missing', 'Only the uploader can register an object');
select lives_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0008.pdf', 'Answers.pdf') $$,
  'An admin attaches a file');
reset role;


-- AC-2.4 The server refuses what the browser would have -------------------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0011.pdf', 1000, 'text/html');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
       '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0011.pdf', 'Page.pdf') $$,
  'P0001', 'file_type', 'A web page is refused');
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0012.jpg', 2097153, 'image/jpeg');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
       '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0012.jpg', 'Big.jpg') $$,
  'P0001', 'file_too_large', 'A photo over 2 MB is refused');
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0013.pdf', 10485761);
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
       '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0013.pdf', 'Big.pdf') $$,
  'P0001', 'file_too_large', 'A document over 10 MB is refused');
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0016.pdf', 0);
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
       '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0016.pdf', 'Blank.pdf') $$,
  'P0001', 'file_empty', 'An empty file is refused as empty, not too large (R1-7)');
reset role;
-- Clear the refused objects (as Storage would on the client's clean-up), then fill to 20 MB.
set local storage.allow_delete_query = 'true';
delete from storage.objects where name like '00000000-0000-0000-0000-00000000e007/attachments/%';
select tests.put_object_for('00000000-0000-0000-0000-0000000000b1',
  '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0014.pdf', 1048576);
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0011.pdf', 5242880);
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0012.pdf', 5242880);
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0013.pdf', 5242880);
select tests.put_object('00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0015.pdf', 5242880);
select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
  '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0011.pdf', 'Part 1.pdf');
select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
  '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0012.pdf', 'Part 2.pdf');
select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
  '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0013.pdf', 'Part 3.pdf');
select lives_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
       '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0015.pdf', 'Part 4.pdf') $$,
  'Files can add up to exactly 20 MB');
select throws_ok(
  $$ select public.staff_register_attachment('00000000-0000-0000-0000-00000000e007',
       '00000000-0000-0000-0000-00000000e007/attachments/00000000-0000-0000-0000-0000000f0014.pdf', 'Part 5.pdf') $$,
  'P0001', 'files_too_large', 'Going over 20 MB in total is refused');
reset role;


-- Removing an attachment ---------------------------------------------------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select is(
  (select count(*) from storage.objects where name = '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0002.pdf'),
  1::bigint, 'The tutor can read their attachment''s object');
set local storage.allow_delete_query = 'true';
select is_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0002.pdf' returning id $$,
  'A registered object can''t be deleted while its row exists');
select is(
  public.staff_remove_attachment('00000000-0000-0000-0000-0000000f0002'),
  '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0002.pdf',
  'Removing an attachment returns its path');
select is_empty($$ select id from public.assignment_files where id = '00000000-0000-0000-0000-0000000f0002' $$,
  'The removed attachment''s row is gone');
select isnt_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e004/attachments/00000000-0000-0000-0000-0000000f0002.pdf' returning id $$,
  'Then its object can be deleted');
select throws_ok($$ select public.staff_remove_attachment('00000000-0000-0000-0000-0000000f0002') $$,
  'P0002', 'not_found', 'An attachment can''t be removed twice');
reset role;


-- AC-2.3 Student uploads: online and file hand-in work only -----------------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select is(jsonb_array_length(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'attachments'), 2,
  'A student sees a published assignment''s attachments');
select is(
  (select array_agg(item ->> 'name' order by item ->> 'name')
   from jsonb_array_elements(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'attachments') item),
  array['Answers.pdf', 'Worksheet.pdf'], 'Attachments are listed with their names');
select results_eq(
  $$ select title, is_file_handin from public.student_assignments() order by title $$,
  $$ values ('Hand-in, no mark', true), ('Online', false), ('Paper', false), ('Renamed', true) $$,
  'The student''s list says which work is a file hand-in');
select throws_ok($$ select public.student_assignment('00000000-0000-0000-0000-00000000e004') $$,
  'P0002', 'not_found', 'A draft and its attachments are not visible to students');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e004/'), 0::bigint,
  'A student can''t read a draft''s attachments in Storage');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/attachments/'), 2::bigint,
  'A student can read published attachments in Storage');

select lives_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021.jpg', 800000, 'image/jpeg') $$,
  'A student uploads into their own folder');
select is(
  public.student_register_file('00000000-0000-0000-0000-00000000e001',
    '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021.jpg', 'page1.jpg'),
  '00000000-0000-0000-0000-0000000f0021'::uuid, 'A student registers their file');
select is(
  (select status from public.student_assignments() where assignment_id = '00000000-0000-0000-0000-00000000e001'),
  'in_progress', 'The first file starts the work');
select is(jsonb_array_length(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'files'), 1,
  'The student sees their own file');
select is(public.student_assignment('00000000-0000-0000-0000-00000000e001') ->> 'isFileHandin', 'true',
  'The view says it''s a file hand-in');
select is(public.student_assignment('00000000-0000-0000-0000-00000000e001') ->> 'studentId',
  '00000000-0000-0000-0000-00000000d001', 'The view names the student, for building upload paths');

select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d003/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A student can''t upload into another student''s folder');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/attachments/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A student can''t add an attachment');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e003/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A student can''t upload to paper homework (AC-2.3)');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e004/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A student can''t upload to a draft');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e006/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A student can''t upload to another class''s work');
reset role;

select tests.put_object_for('00000000-0000-0000-0000-0000000005a1',
  '00000000-0000-0000-0000-00000000e003/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0041.pdf');
select tests.put_object_for('00000000-0000-0000-0000-0000000005a3',
  '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0042.pdf');
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select throws_ok(
  $$ select public.student_register_file('00000000-0000-0000-0000-00000000e003',
       '00000000-0000-0000-0000-00000000e003/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0041.pdf', 'paper.pdf') $$,
  'P0001', 'not_online', 'Paper homework takes no student files');
select throws_ok(
  $$ select public.student_register_file('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d003/00000000-0000-0000-0000-0000000f0029.pdf', 'x.pdf') $$,
  'P0001', 'invalid_input', 'A student can''t register a path in another student''s folder');
select throws_ok(
  $$ select public.student_register_file('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0042.pdf', 'x.pdf') $$,
  'P0001', 'file_missing', 'A student can''t register an object someone else put in their folder');
select throws_ok(
  $$ select public.student_register_file('00000000-0000-0000-0000-00000000e004',
       '00000000-0000-0000-0000-00000000e004/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0029.pdf', 'x.pdf') $$,
  'P0002', 'not_found', 'A student can''t register files on a draft');
select throws_ok($$ select public.student_remove_file('00000000-0000-0000-0000-0000000f0007') $$,
  'P0002', 'not_found', 'A student can''t remove an attachment');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok(
  $$ update public.assignments set status = 'draft' where id = '00000000-0000-0000-0000-00000000e001' $$,
  'P0001', 'has_submissions', 'Once a student has added a file, the tutor can''t unpublish (AC-2.3)');
select throws_ok(
  $$ select public.student_register_file('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0029.pdf', 'x.pdf') $$,
  '42501', 'not_student', 'Staff can''t register a student''s file');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000005a4');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d004/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A deactivated student can''t upload');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/'), 0::bigint,
  'A deactivated student can''t read any file');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000005a5');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d005/00000000-0000-0000-0000-0000000f0029.pdf') $$,
  '42501', null, 'A student still at the invite stage can''t upload');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/'), 0::bigint,
  'A student still at the invite stage can''t read any file');
reset role;


-- AC-2.7 While in progress, only the student sees their files ---------------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select is_empty($$ select id from public.assignment_files where student_id is not null $$,
  'The tutor sees no student files while the work is in progress');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/'), 0::bigint,
  'The tutor can''t read in-progress files in Storage');
select throws_ok(
  $$ update public.assignment_results set status = 'submitted'
     where assignment_id = '00000000-0000-0000-0000-00000000e001' and student_id = '00000000-0000-0000-0000-00000000d001' $$,
  'P0001', 'invalid_status', 'A tutor can''t hand in a student''s file hand-in for them (AC-2.8)');
select throws_ok(
  $$ update public.assignment_results set status = 'marked'
     where assignment_id = '00000000-0000-0000-0000-00000000e001' and student_id = '00000000-0000-0000-0000-00000000d001' $$,
  'P0001', 'invalid_status', 'A tutor can''t mark in-progress file hand-in work (AC-2.8)');
select is_empty($$ select id from public.assignment_files where student_id is not null $$,
  'After the refused change the files stay hidden from the tutor (AC-2.8)');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is_empty($$ select id from public.assignment_files where student_id is not null $$,
  'An admin sees no student files while the work is in progress');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000006a1');
select is(
  public.parent_child_assignment('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000e001') -> 'files',
  '[]'::jsonb, 'A parent sees none of the child''s files while in progress (AC-2.10)');
select is(
  jsonb_array_length(public.parent_child_assignment('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000e001') -> 'attachments'),
  2, 'A parent sees the attachments');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/'), 0::bigint,
  'A parent can''t read in-progress files in Storage');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/attachments/'), 2::bigint,
  'A parent can read published attachments in Storage');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e004/'), 0::bigint,
  'A parent can''t read a draft''s attachments');
reset role;

-- Unfinished uploads, removing before hand-in, and no replacing
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/'), 1::bigint,
  'A student reads their own registered file, not one someone else put in their folder');
select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0022.pdf', 4321);
select ok(
  public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'unfinishedUploads' @> '[{"size": 4321}]',
  'An upload that was never registered is listed as unfinished, with its size');
select is(jsonb_array_length(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'unfinishedUploads'), 2,
  'Every unregistered object in the student''s folder is listed (so a planted one can be removed too)');
set local storage.allow_delete_query = 'true';
select isnt_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0022.pdf' returning id $$,
  'A student can remove their own unfinished upload');
select is_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021.jpg' returning id $$,
  'A registered file can''t be deleted straight from Storage');
select is_empty(
  $$ update storage.objects set metadata = '{"size": 1, "mimetype": "application/pdf"}'
     where name = '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021.jpg' returning id $$,
  'A student can''t replace a file (no update policy)');

select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0023.pdf');
select public.student_register_file('00000000-0000-0000-0000-00000000e001',
  '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0023.pdf', 'oops.pdf');
select is(
  public.student_remove_file('00000000-0000-0000-0000-0000000f0023'),
  '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0023.pdf',
  'A student removes a file before handing in and gets its path');
select isnt_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0023.pdf' returning id $$,
  'Then its object can be deleted');
select is(
  (select status from public.student_assignments() where assignment_id = '00000000-0000-0000-0000-00000000e001'),
  'in_progress', 'Removing a file leaves the work in progress');

-- One unregistered object left in the folder: after hand-in it can't be removed any more.
select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0024.pdf');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000005a3');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/attachments/'), 0::bigint,
  'A student in another class can''t read this work''s attachments');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021'), 0::bigint,
  'A student can''t read another student''s file');
select throws_ok($$ select public.student_remove_file('00000000-0000-0000-0000-0000000f0021') $$,
  'P0002', 'not_found', 'A student can''t remove another student''s file');
reset role;


-- AC-2.6 Handing in -----------------------------------------------------------------------------
update public.assignments set due_on = current_date - 1 where id = '00000000-0000-0000-0000-00000000e001';
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select throws_ok($$ select public.student_submit('00000000-0000-0000-0000-00000000e007') $$,
  'P0001', 'no_files', 'A file hand-in needs at least one file');
select is(public.student_submit('00000000-0000-0000-0000-00000000e001'), 'submitted',
  'A file hand-in with a file is handed in');
select is(
  (select status from public.student_assignments() where assignment_id = '00000000-0000-0000-0000-00000000e001'),
  'submitted', 'It waits for marking (never comes straight back)');
select is(
  (select is_late from public.student_assignments() where assignment_id = '00000000-0000-0000-0000-00000000e001'),
  true, 'A late hand-in is labelled late');
select is(public.student_submit('00000000-0000-0000-0000-00000000e002'), 'submitted',
  'Online work can be handed in without files');

select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0025.pdf') $$,
  '42501', null, 'No uploads after handing in');
select throws_ok(
  $$ select public.student_register_file('00000000-0000-0000-0000-00000000e001',
       '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0024.pdf', 'late.pdf') $$,
  'P0001', 'already_submitted', 'No new files after handing in');
select throws_ok($$ select public.student_remove_file('00000000-0000-0000-0000-0000000f0021') $$,
  'P0001', 'already_submitted', 'No removing files after handing in');
set local storage.allow_delete_query = 'true';
select is_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0024.pdf' returning id $$,
  'No deleting objects after handing in');
reset role;


-- AC-2.7 / AC-2.11 Once handed in: the student, their tutors, admins and linked parents ------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select results_eq(
  $$ select student_id, count(*)::int from public.assignment_files
     where assignment_id = '00000000-0000-0000-0000-00000000e001' and student_id is not null group by student_id $$,
  $$ values ('00000000-0000-0000-0000-00000000d001'::uuid, 1) $$,
  'The tutor sees the handed-in file, counted per student (AC-2.9)');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021'), 1::bigint,
  'The tutor can read the handed-in file in Storage');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0024'), 0::bigint,
  'The tutor can''t read the student''s unregistered object');
select is_empty(
  $$ update storage.objects set metadata = '{}'
     where name like '00000000-0000-0000-0000-00000000e001/%' returning id $$,
  'The tutor can''t replace any file (no update policy)');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is((select count(*) from public.assignment_files where student_id is not null), 1::bigint,
  'An admin sees handed-in files');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/'), 0::bigint,
  'An admin without two-step can''t read any file in Storage');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b2');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/'), 0::bigint,
  'Another class''s tutor can''t read any of this work''s files');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000006a1');
select is(
  public.parent_child_assignment('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000e001') #>> '{files,0,name}',
  'page1.jpg', 'A parent sees the child''s files once handed in (AC-2.10)');
select is(
  public.parent_child_assignment('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000e001') -> 'unfinishedUploads',
  '[]'::jsonb, 'A parent never sees unfinished uploads');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021'), 1::bigint,
  'A parent can read the handed-in file in Storage');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0026.pdf') $$,
  '42501', null, 'A parent can''t upload');
select results_eq(
  $$ select title, is_file_handin from public.parent_child_assignments('00000000-0000-0000-0000-00000000d001') order by title $$,
  $$ values ('Hand-in, no mark', true), ('Online', false), ('Paper', false), ('Renamed', true) $$,
  'The parent''s list says which work is a file hand-in');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000006a2');
select throws_ok(
  $$ select public.parent_child_assignment('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000e001') $$,
  '42501', 'not_found', 'Another parent can''t open the work (item 3''s 42501)');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/'), 0::bigint,
  'Another parent can''t read any of it in Storage');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000005a3');
select is_empty($$ select id from public.assignment_files $$, 'A student can''t read the files table');
reset role;


-- AC-2.9 Marking a file hand-in: one overall mark, then Return ------------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok(
  $$ update public.assignment_results set mark = 21
     where assignment_id = '00000000-0000-0000-0000-00000000e001' and student_id = '00000000-0000-0000-0000-00000000d001' $$,
  'P0001', 'mark_too_high', 'The mark can''t be over the maximum');
select lives_ok(
  $$ update public.assignment_results set mark = 20, feedback = 'Neat working', status = 'returned'
     where assignment_id = '00000000-0000-0000-0000-00000000e001' and student_id = '00000000-0000-0000-0000-00000000d001' $$,
  'A tutor gives the full mark and returns the work');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select results_eq(
  $$ select status, mark from public.student_assignments() where assignment_id = '00000000-0000-0000-0000-00000000e001' $$,
  $$ values ('returned', 20::numeric) $$,
  'The student sees the mark once returned');
select is(jsonb_array_length(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'files'), 1,
  'The student still sees their file once returned');

-- The same with no maximum: no mark, and Return still works.
select tests.put_object('00000000-0000-0000-0000-00000000e007/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0031.png', 5000, 'image/png');
select public.student_register_file('00000000-0000-0000-0000-00000000e007',
  '00000000-0000-0000-0000-00000000e007/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0031.png', 'work.png');
select public.student_submit('00000000-0000-0000-0000-00000000e007');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok(
  $$ update public.assignment_results set mark = 5
     where assignment_id = '00000000-0000-0000-0000-00000000e007' and student_id = '00000000-0000-0000-0000-00000000d001' $$,
  'P0001', 'no_marks', 'No mark on a file hand-in without a maximum');
select lives_ok(
  $$ update public.assignment_results set status = 'returned', feedback = 'Thanks'
     where assignment_id = '00000000-0000-0000-0000-00000000e007' and student_id = '00000000-0000-0000-0000-00000000d001' $$,
  'Work is returned without a mark (the mark is optional)');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select results_eq(
  $$ select status, mark from public.student_assignments() where assignment_id = '00000000-0000-0000-0000-00000000e007' $$,
  $$ values ('returned', null::numeric) $$,
  'The student sees it returned with no mark');
reset role;


-- The edge function's object list is for the service role only -----------------------------
select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select throws_ok($$ select public.assignment_storage_objects('00000000-0000-0000-0000-00000000e001') $$,
  '42501', null, 'Signed-in users can''t list every object of an assignment');
reset role;
set local role service_role;
select is(
  (select count(*) from public.assignment_storage_objects('00000000-0000-0000-0000-00000000e001')),
  6::bigint, 'The service role lists every object under the assignment, registered or not');
reset role;


-- AC-2.14 Removed from the class, then the assignment deleted -------------------------------
-- Work still in progress when the student is removed (R1-6): e009, one registered file and one
-- unfinished upload.
insert into public.assignments (id, class_id, title, is_file_handin, status) values
  ('00000000-0000-0000-0000-00000000e009', '00000000-0000-0000-0000-00000000c001', 'In progress hand-in', true, 'published');
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select tests.put_object('00000000-0000-0000-0000-00000000e009/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0051.pdf');
select public.student_register_file('00000000-0000-0000-0000-00000000e009',
  '00000000-0000-0000-0000-00000000e009/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0051.pdf', 'draft.pdf');
select tests.put_object('00000000-0000-0000-0000-00000000e009/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0052.pdf');
reset role;

delete from public.enrolments
where class_id = '00000000-0000-0000-0000-00000000c001' and student_id = '00000000-0000-0000-0000-00000000d001';
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
select throws_ok($$ select public.student_remove_file('00000000-0000-0000-0000-0000000f0051') $$,
  'P0002', 'not_found', 'A student removed from the class can''t remove a file from work in progress (R1-6)');
set local storage.allow_delete_query = 'true';
select is_empty(
  $$ delete from storage.objects where name = '00000000-0000-0000-0000-00000000e009/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0052.pdf' returning id $$,
  'Nor delete an unfinished upload from it (R1-6)');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e009/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0053.pdf') $$,
  '42501', null, 'Nor upload to it');
reset role;
select is((select count(*) from public.assignment_files where id = '00000000-0000-0000-0000-0000000f0051'), 1::bigint,
  'The in-progress file stays stored (R3b F8)');
select tests.authenticate_as('00000000-0000-0000-0000-0000000005a1');
-- Work in progress is gone for them; returned work stays readable with its files (ADR-0007, AC-7.15).
select throws_ok($$ select public.student_assignment('00000000-0000-0000-0000-00000000e009') $$,
  'P0002', 'not_found', 'A student removed from the class loses work that wasn''t returned');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e009/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0051'), 0::bigint,
  'And can''t read the registered file on it');
select is(jsonb_array_length(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'files'), 1,
  'Returned work still lists their file after they leave the class');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021'), 1::bigint,
  'And they can still read it');
select is(
  tests.visible_objects('00000000-0000-0000-0000-00000000e001/attachments/'),
  jsonb_array_length(public.student_assignment('00000000-0000-0000-0000-00000000e001') -> 'attachments')::bigint,
  'And the tutor''s attachments listed on it');
select cmp_ok(tests.visible_objects('00000000-0000-0000-0000-00000000e001/attachments/'), '>', 0::bigint,
  'There is at least one attachment to read');
select throws_ok(
  $$ select tests.put_object('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0054.pdf') $$,
  '42501', null, 'They can''t upload to returned work');
select throws_ok($$ select public.student_register_file('00000000-0000-0000-0000-00000000e001',
    '00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021.jpg', 'again.jpg') $$,
  'P0002', 'not_found', 'Nor register a file on it');
select throws_ok($$ select public.student_remove_file('00000000-0000-0000-0000-0000000f0021') $$,
  'P0002', 'not_found', 'Nor remove their file from it');
reset role;
select tests.authenticate_as('00000000-0000-0000-0000-0000000006a1');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e001/submissions/00000000-0000-0000-0000-00000000d001/00000000-0000-0000-0000-0000000f0021'), 1::bigint,
  'Their parent can still read the returned file');
select is(tests.visible_objects('00000000-0000-0000-0000-00000000e009/'), 0::bigint,
  'Their parent can''t read files on work that wasn''t returned');
reset role;
select is((select count(*) from public.assignment_files where student_id = '00000000-0000-0000-0000-00000000d001'), 3::bigint,
  'The removed student''s files stay stored (R3b F8)');

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
delete from public.assignments where id = '00000000-0000-0000-0000-00000000e001';
reset role;
select is((select count(*) from public.assignment_files where assignment_id = '00000000-0000-0000-0000-00000000e001'), 0::bigint,
  'Deleting an assignment deletes its file rows (objects: the edge function, AC-2.14)');


select * from finish();
rollback;
