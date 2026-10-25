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


select * from finish();
rollback;
