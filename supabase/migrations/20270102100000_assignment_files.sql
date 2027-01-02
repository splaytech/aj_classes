-- Homework file uploads (build-queue item 2: R3-03, R3-04).
--   * ADR-0002: a "file hand-in" is online work with no questions (assignments.is_file_handin).
--   * ADR-0003: files live in the private `assignment-files` bucket; public.assignment_files is
--     the source of truth for what exists. Storage policies and the register RPCs below decide
--     who may add, read and remove them.
-- Design: docs/delivery/2026-10-25-pending-requirements/03-design.md §2.2 (steps 1–12, in order).
-- The size, type and count limits below must match WORK_FILE_LIMITS in
-- apps/web/src/constants/app.constants.ts.
--
-- Family functions dropped and recreated here start from their definitions in
-- 20261027100000_fair_results.sql (the latest): hold_results, is_past_class and the rule that
-- returned work stays readable after leaving the class (ADR-0007) are kept.


-- ---------------------------------------------------------------------------
-- Step 1. The flag (ADR-0002)
-- ---------------------------------------------------------------------------

alter table public.assignments
  add column is_file_handin boolean not null default false;

comment on column public.assignments.is_file_handin is
  'File hand-in (ADR-0002): online work with no questions; the student''s answer is their files.';

grant insert (is_file_handin), update (is_file_handin) on public.assignments to authenticated;


-- ---------------------------------------------------------------------------
-- Step 2. Flag guards
-- ---------------------------------------------------------------------------

-- Set at insert or changed while a draft; never on a draft with questions; locked once published.
create function private.check_file_handin_flag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.is_file_handin is distinct from old.is_file_handin
     and old.status = 'published' then
    raise exception 'assignment_published';
  end if;
  if new.is_file_handin and (tg_op = 'INSERT' or not old.is_file_handin)
     and exists (select 1 from public.assignment_questions q where q.assignment_id = new.id) then
    raise exception 'file_handin_has_questions';
  end if;
  return new;
end;
$$;

create trigger assignments_check_file_handin
  before insert or update of is_file_handin on public.assignments
  for each row execute function private.check_file_handin_flag();

-- A file hand-in never gets questions. Runs after assignment_questions_check (name order), which
-- has already locked the assignment row, so a concurrent flag change can't slip between them.
create function private.check_question_not_file_handin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.assignments a where a.id = new.assignment_id and a.is_file_handin
  ) then
    raise exception 'file_handin_has_no_questions';
  end if;
  return new;
end;
$$;

create trigger assignment_questions_not_file_handin
  before insert on public.assignment_questions
  for each row execute function private.check_question_not_file_handin();


-- ---------------------------------------------------------------------------
-- Step 3. Online = the flag or questions. check_assignment_result (item 3's version) needs no
-- change: it refuses staff Submitted/Marked on online work, allows staff submitted → returned,
-- and finds no unmarked answers on a file hand-in.
-- ---------------------------------------------------------------------------

create or replace function private.is_online_assignment(target_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
           select 1 from public.assignments a where a.id = target_assignment and a.is_file_handin
         )
      or exists (
           select 1 from public.assignment_questions q where q.assignment_id = target_assignment
         )
$$;


-- ---------------------------------------------------------------------------
-- Step 4. What files exist (ADR-0003)
-- ---------------------------------------------------------------------------

create table public.assignment_files (
  id            uuid primary key, -- the {file_id} in the storage path (set by the register RPCs)
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id    uuid references public.students (id) on delete cascade, -- null: tutor attachment
  storage_path  text not null unique check (char_length(storage_path) <= 200),
  file_name     text not null check (char_length(trim(file_name)) between 1 and 200), -- shown as text
  byte_size     bigint not null check (byte_size between 1 and 10485760), -- must match WORK_FILE_LIMITS
  mime_type     text not null check (mime_type in (
                  'application/pdf',
                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                  'image/jpeg', 'image/png', 'image/webp')), -- must match WORK_FILE_LIMITS.storedTypes
  uploaded_by   uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  -- A student's file belongs to their result row (MATCH SIMPLE: not checked for attachments).
  foreign key (assignment_id, student_id)
    references public.assignment_results (assignment_id, student_id) on delete cascade
);

create index assignment_files_owner_idx on public.assignment_files (assignment_id, student_id);

comment on table public.assignment_files is
  'Files on assignments (ADR-0003): tutor attachments (student_id null) and students'' hand-ins. Source of truth for what exists.';


-- ---------------------------------------------------------------------------
-- Step 5. Path parsing, the read rule and the file checks (helpers)
-- ---------------------------------------------------------------------------

-- '{a}/attachments/{f}.{ext}' or '{a}/submissions/{s}/{f}.{ext}' → its parts; else all null.
create function private.parse_assignment_object(
  object_name text,
  out assignment_id uuid,
  out student_id uuid,
  out file_id uuid,
  out folder text
)
language plpgsql
immutable
set search_path = ''
as $$
declare
  uuid_re constant text := '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  parts text[] := regexp_match(
    object_name,
    '^(' || uuid_re || ')/(attachments|submissions/(' || uuid_re || '))/(' || uuid_re
      || ')\.(pdf|docx|jpg|png|webp)$'
  );
begin
  if parts is null then
    return;
  end if;
  assignment_id := parts[1]::uuid;
  student_id := parts[3]::uuid; -- null for attachments
  file_id := parts[4]::uuid;
  folder := parts[1] || '/' || parts[2];
end;
$$;

-- AC-2.7 / AC-2.11 in one place: used by the table policy and the storage SELECT policy. Read
-- only, so it follows assignment_readable_by: returned work keeps its files after the student
-- leaves the class (ADR-0007). Every write below keeps assignment_visible_to.
create function private.can_read_assignment_file(target_assignment uuid, target_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when target_student is null then -- a tutor attachment: staff always, families once published
      private.can_manage_assignment(target_assignment)
      or coalesce(private.assignment_readable_by(private.my_student_id(), target_assignment), false)
      or exists (
        select 1 from public.student_guardians g
        where g.parent_id = (select auth.uid())
          and private.is_my_child(g.student_id)
          and private.assignment_readable_by(g.student_id, target_assignment))
    else -- a student's hand-in: theirs while drafting, everyone's once handed in
      (target_student = private.my_student_id()
        and private.assignment_readable_by(target_student, target_assignment))
      or (exists (
            select 1 from public.assignment_results r
            where r.assignment_id = target_assignment and r.student_id = target_student
              and r.status in ('submitted', 'returned'))
          and (private.can_manage_assignment(target_assignment)
               or (private.is_my_child(target_student)
                   and private.assignment_readable_by(target_student, target_assignment))))
  end
$$;

-- Size and type rules shared by both register RPCs. Literals must match WORK_FILE_LIMITS.
create function private.check_work_file(byte_size bigint, mime_type text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if mime_type is null or mime_type not in (
       'application/pdf',
       'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
       'image/jpeg', 'image/png', 'image/webp') then
    raise exception 'file_type';
  end if;
  if coalesce(byte_size, 0) < 1 then
    raise exception 'file_empty'; -- its own message, not "too large" (Tester R1-7)
  end if;
  if (mime_type like 'image/%' and byte_size > 2097152) -- maxImageBytes
     or byte_size > 10485760 then                           -- maxDocumentBytes
    raise exception 'file_too_large';
  end if;
end;
$$;


-- ---------------------------------------------------------------------------
-- Step 6. RLS on the table: staff only (families read through assignment_view, R3b D4), and a
-- student's files only once handed in. Writes go through the RPCs in step 9.
-- ---------------------------------------------------------------------------

revoke all on public.assignment_files from anon, authenticated;
grant select on public.assignment_files to authenticated;
alter table public.assignment_files enable row level security;

create policy "Staff read the files they may see"
  on public.assignment_files for select to authenticated
  using (
    (select private.is_active_staff())
    and private.can_read_assignment_file(assignment_id, student_id)
  );


-- ---------------------------------------------------------------------------
-- Step 7. The private bucket. Limits must match WORK_FILE_LIMITS (maxDocumentBytes, storedTypes).
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assignment-files', 'assignment-files', false, 10485760, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;


-- ---------------------------------------------------------------------------
-- Step 8. Storage policies (03 §2.2 step 8, review-3 finding 1).
-- Storage checks the INSERT policy in a permission test it always rolls back, uploads the bytes,
-- then writes the object row as superuser. So the 5-object count is a soft cap: sequential
-- uploads (all the app makes) are held to it, parallel ones can pass together. The hard cap is
-- on registered files, in the register RPCs. Delete and signed URLs go through the SELECT
-- policy too, which is why it has an "unregistered" branch.
-- ---------------------------------------------------------------------------

-- INSERT: right folder, caller may add here, and fewer than 5 objects already in the folder.
create function private.can_upload_assignment_object(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target        record;
  me            uuid;
  result_status text;
begin
  select * into target from private.parse_assignment_object(object_name);
  if target.assignment_id is null then
    return false;
  end if;

  if target.student_id is null then
    if not private.can_manage_assignment(target.assignment_id) then
      return false;
    end if;
  else
    me := private.my_student_id();
    if me is null or target.student_id <> me
       or not private.assignment_visible_to(me, target.assignment_id)
       or not private.is_online_assignment(target.assignment_id) then
      return false; -- paper homework: staff-only status, no student uploads (AC-2.3)
    end if;
    select r.status into result_status
    from public.assignment_results r
    where r.assignment_id = target.assignment_id and r.student_id = me;
    if coalesce(result_status, 'not_submitted') not in ('not_submitted', 'in_progress') then
      return false;
    end if;
  end if;

  return (
    select count(*) from storage.objects o
    where o.bucket_id = 'assignment-files' and o.name like target.folder || '/%'
  ) < 5; -- maxFiles
end;
$$;

-- SELECT (signed URLs, and Storage's DELETE … RETURNING): registered → the AC-2.7 rule;
-- unregistered → its uploader, or anyone who manages the assignment for an attachment.
create function private.can_read_assignment_object(object_name text, object_owner text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  registered record;
  target     record;
begin
  select f.assignment_id, f.student_id into registered
  from public.assignment_files f
  where f.storage_path = object_name;
  if found then
    return private.can_read_assignment_file(registered.assignment_id, registered.student_id);
  end if;

  select * into target from private.parse_assignment_object(object_name);
  return private.my_active_role() is not null
     and (object_owner = (select auth.uid())::text
          or (target.assignment_id is not null and target.student_id is null
              and private.can_manage_assignment(target.assignment_id)));
end;
$$;

-- DELETE: only unregistered objects (the remove RPCs delete the row first, so a row never
-- points at a missing object). Attachments: managers. Hand-ins: the student, before submitting.
create function private.can_remove_assignment_object(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target        record;
  me            uuid;
  result_status text;
begin
  if exists (select 1 from public.assignment_files f where f.storage_path = object_name) then
    return false;
  end if;
  select * into target from private.parse_assignment_object(object_name);
  if target.assignment_id is null then
    return false;
  end if;
  if target.student_id is null then
    return private.can_manage_assignment(target.assignment_id);
  end if;

  me := private.my_student_id();
  -- Visible as for uploads: a student removed from the class can't change the work (03 §2.4).
  if me is null or target.student_id <> me
     or not private.assignment_visible_to(me, target.assignment_id) then
    return false;
  end if;
  select r.status into result_status
  from public.assignment_results r
  where r.assignment_id = target.assignment_id and r.student_id = me;
  return coalesce(result_status, 'not_submitted') in ('not_submitted', 'in_progress');
end;
$$;

create policy "Assignment files: upload into an allowed folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'assignment-files' and private.can_upload_assignment_object(name));

create policy "Assignment files: read what you may see"
  on storage.objects for select to authenticated
  using (bucket_id = 'assignment-files' and private.can_read_assignment_object(name, owner_id));

create policy "Assignment files: remove unregistered files you may remove"
  on storage.objects for delete to authenticated
  using (bucket_id = 'assignment-files' and private.can_remove_assignment_object(name));
-- No UPDATE policy: nobody replaces a file (AC-2.7). No anon policy: nothing is public.


-- ---------------------------------------------------------------------------
-- Step 9. Register and remove (the only writes to assignment_files)
-- ---------------------------------------------------------------------------

-- Checks an uploaded object and the running totals, then records it. Shared by both register
-- RPCs; the caller has already checked who may add here and locked the row that serialises
-- registers (the assignment for attachments, the result row for hand-ins). Returns the file id.
create function private.register_assignment_file(
  target_assignment uuid,
  target_student uuid,
  object_path text,
  display_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target         record;
  file_size      bigint;
  file_type      text;
  existing_count int;
  existing_bytes bigint;
  clean_name     text := trim(display_name);
begin
  select * into target from private.parse_assignment_object(object_path);

  select (o.metadata ->> 'size')::bigint, o.metadata ->> 'mimetype'
  into file_size, file_type
  from storage.objects o
  where o.bucket_id = 'assignment-files'
    and o.name = object_path
    and o.owner_id = (select auth.uid())::text;
  if not found then
    raise exception 'file_missing';
  end if;

  perform private.check_work_file(file_size, file_type);

  select count(*), coalesce(sum(f.byte_size), 0)
  into existing_count, existing_bytes
  from public.assignment_files f
  where f.assignment_id = target_assignment
    and f.student_id is not distinct from target_student;
  if existing_count >= 5 then -- maxFiles
    raise exception 'too_many_files';
  end if;
  if existing_bytes + file_size > 20971520 then -- maxTotalBytes
    raise exception 'files_too_large';
  end if;

  if clean_name is null or char_length(clean_name) not between 1 and 200 then -- fileNameMax
    raise exception 'invalid_input';
  end if;
  -- The name is offered as the download name, so no control characters (C0, C1), no bidi
  -- controls that can make "fdp.exe" read as "exe.pdf", and no / or \ (Security item 2, S1).
  -- Must match WORK_FILE_LIMITS.unsafeNameRanges.
  if clean_name ~ '[\u0001-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069/\\]' then
    raise exception 'invalid_input';
  end if;

  insert into public.assignment_files
    (id, assignment_id, student_id, storage_path, file_name, byte_size, mime_type, uploaded_by)
  values
    (target.file_id, target_assignment, target_student, object_path, clean_name, file_size,
     file_type, (select auth.uid()));
  return target.file_id;
end;
$$;

-- Staff: register an uploaded attachment. Returns the file id.
create function public.staff_register_attachment(
  target_assignment uuid,
  object_path text,
  display_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target record;
begin
  if not private.can_manage_assignment(target_assignment) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  select * into target from private.parse_assignment_object(object_path);
  if target.assignment_id is distinct from target_assignment or target.student_id is not null then
    raise exception 'invalid_input';
  end if;

  -- Serialises registers on one assignment, so parallel uploads can't pass the cap together.
  perform 1 from public.assignments a where a.id = target_assignment for update;

  return private.register_assignment_file(target_assignment, null, object_path, display_name);
end;
$$;

-- Staff: remove an attachment's row. Returns its storage path for the client to delete.
create function public.staff_remove_attachment(target_file uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed_path text;
begin
  delete from public.assignment_files f
  where f.id = target_file
    and f.student_id is null
    and private.can_manage_assignment(f.assignment_id)
  returning f.storage_path into removed_path;
  if removed_path is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  return removed_path;
end;
$$;

-- Student: register an uploaded hand-in file; the first file starts the work. Returns the file id.
create function public.student_register_file(
  target_assignment uuid,
  object_path text,
  display_name text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me             uuid := private.require_student();
  target         record;
  current_status text;
begin
  if not private.assignment_visible_to(me, target_assignment) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not private.is_online_assignment(target_assignment) then
    raise exception 'not_online';
  end if;
  select * into target from private.parse_assignment_object(object_path);
  if target.assignment_id is distinct from target_assignment or target.student_id is distinct from me then
    raise exception 'invalid_input';
  end if;

  -- Start (or find) the work, locked so registers and a submit from another tab queue up
  -- (as student_save_answer does).
  insert into public.assignment_results (assignment_id, student_id, status)
  values (target_assignment, me, 'in_progress')
  on conflict (assignment_id, student_id) do nothing;

  select r.status into current_status
  from public.assignment_results r
  where r.assignment_id = target_assignment and r.student_id = me
  for update;

  if current_status not in ('not_submitted', 'in_progress') then
    raise exception 'already_submitted';
  end if;
  if current_status = 'not_submitted' then
    update public.assignment_results
    set status = 'in_progress'
    where assignment_id = target_assignment and student_id = me;
  end if;

  return private.register_assignment_file(target_assignment, me, object_path, display_name);
end;
$$;

-- Student: remove one of their files before handing in. Returns its storage path. The status
-- stays In progress, as it does when answers are cleared.
create function public.student_remove_file(target_file uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me             uuid := private.require_student();
  file           record;
  current_status text;
begin
  select f.assignment_id, f.storage_path into file
  from public.assignment_files f
  where f.id = target_file and f.student_id = me;
  -- Visible as for uploads: a student removed from the class can't change the work (03 §2.4).
  if not found or not private.assignment_visible_to(me, file.assignment_id) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select r.status into current_status
  from public.assignment_results r
  where r.assignment_id = file.assignment_id and r.student_id = me
  for update;
  if current_status not in ('not_submitted', 'in_progress') then
    raise exception 'already_submitted';
  end if;

  delete from public.assignment_files f where f.id = target_file;
  return file.storage_path;
end;
$$;

-- Edge function only (service role): every object under '{assignment}/', registered or not, so
-- deleting an assignment can remove orphans too (AC-2.14).
create function public.assignment_storage_objects(target_assignment uuid)
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'assignment-files' and o.name like target_assignment::text || '/%'
$$;


-- ---------------------------------------------------------------------------
-- Step 10. Submit: a file hand-in needs at least one file and never comes back automatically.
-- Body as in 20261027100000 (held work waits for staff), with those two rules added.
-- ---------------------------------------------------------------------------

create or replace function public.student_submit(target_assignment uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me             uuid := private.require_student();
  current_status text;
  handin         boolean;
begin
  if not private.assignment_visible_to(me, target_assignment) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if not private.is_online_assignment(target_assignment) then
    raise exception 'not_online';
  end if;
  select a.is_file_handin into handin from public.assignments a where a.id = target_assignment;

  insert into public.assignment_results (assignment_id, student_id, status)
  values (target_assignment, me, 'in_progress')
  on conflict (assignment_id, student_id) do nothing;

  select r.status into current_status
  from public.assignment_results r
  where r.assignment_id = target_assignment and r.student_id = me
  for update;

  if current_status not in ('not_submitted', 'in_progress') then
    raise exception 'already_submitted';
  end if;
  if handin and not exists (
    select 1 from public.assignment_files f
    where f.assignment_id = target_assignment and f.student_id = me
  ) then
    raise exception 'no_files';
  end if;

  -- Every question gets an answer row, so unanswered ones can be marked too.
  insert into public.assignment_answers (assignment_id, question_id, student_id)
  select target_assignment, q.id, me
  from public.assignment_questions q
  where q.assignment_id = target_assignment
  on conflict (question_id, student_id) do nothing;

  update public.assignment_results
  set status = 'submitted'
  where assignment_id = target_assignment and student_id = me;

  update public.assignment_answers ans
  set awarded_marks = case
                        when q.kind = 'multiple_choice' and ans.selected_option = q.correct_option then q.marks
                        else 0
                      end
  from public.assignment_questions q
  where q.id = ans.question_id
    and ans.assignment_id = target_assignment
    and ans.student_id = me
    and (q.kind = 'multiple_choice' or trim(ans.response) = '');

  -- A tutor marks a file hand-in (02 risk 1), so it waits like work with a written question.
  -- Held work also waits for staff to return it (fair results, AC-7.3).
  if handin or exists (
    select 1 from public.assignment_questions q
    where q.assignment_id = target_assignment and q.kind = 'written'
  ) or (select a.hold_results from public.assignments a where a.id = target_assignment) then
    return 'submitted';
  end if;

  update public.assignment_results
  set status = 'returned'
  where assignment_id = target_assignment and student_id = me;
  return 'returned';
end;
$$;


-- ---------------------------------------------------------------------------
-- Step 11. Family functions: the list gains is_file_handin; the view gains the files.
-- Bodies as in 20261027100000, plus the new column and keys. Changing a returned table
-- needs drop and recreate, so their grants are given again in step 12.
-- ---------------------------------------------------------------------------

drop function public.student_assignments();
drop function public.parent_child_assignments(uuid);
drop function private.assignments_for_student(uuid, boolean);

create function private.assignments_for_student(target_student uuid, for_parent boolean)
returns table (
  assignment_id  uuid,
  title          text,
  class_name     text,
  subject        text,
  due_on         date,
  published_at   timestamptz,
  question_count int,
  answered_count int,
  total_marks    int,
  status         text,
  submitted_at   timestamptz,
  returned_at    timestamptz,
  is_late        boolean,
  mark           numeric,
  comment        text,
  is_past_class  boolean,
  is_file_handin boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id,
         a.title,
         c.name,
         c.subject,
         a.due_on,
         a.published_at,
         (select count(*)::int from public.assignment_questions q where q.assignment_id = a.id),
         case when not for_parent then (
           select count(*)::int
           from public.assignment_answers ans
           where ans.assignment_id = a.id
             and ans.student_id = target_student
             and (ans.selected_option is not null or trim(ans.response) <> '')
         ) end,
         private.assignment_total_marks(a.id),
         private.family_status(r.status),
         case when r.status in ('submitted', 'marked', 'returned') then r.submitted_at end,
         case when r.status = 'returned' then r.returned_at end,
         private.is_late(r.submitted_at, a.due_on),
         case when r.status = 'returned' then r.mark end,
         case when r.status = 'returned' then r.feedback else '' end,
         not (e.student_id is not null and c.is_active), -- is_past_class (AC-7.12)
         a.is_file_handin
  from public.assignments a
  join public.classes c on c.id = a.class_id
  left join public.enrolments e on e.class_id = a.class_id and e.student_id = target_student
  left join public.assignment_results r on r.assignment_id = a.id and r.student_id = target_student
  where a.status = 'published'
    and ((e.student_id is not null and c.is_active) or r.status = 'returned') -- rule (a) or (b)
  order by a.due_on nulls last, a.published_at desc
$$;

create function public.student_assignments()
returns table (
  assignment_id  uuid,
  title          text,
  class_name     text,
  subject        text,
  due_on         date,
  published_at   timestamptz,
  question_count int,
  answered_count int,
  total_marks    int,
  status         text,
  submitted_at   timestamptz,
  returned_at    timestamptz,
  is_late        boolean,
  mark           numeric,
  comment        text,
  is_past_class  boolean,
  is_file_handin boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.assignments_for_student(private.require_student(), false)
$$;

create function public.parent_child_assignments(target_student uuid)
returns table (
  assignment_id  uuid,
  title          text,
  class_name     text,
  subject        text,
  due_on         date,
  published_at   timestamptz,
  question_count int,
  answered_count int,
  total_marks    int,
  status         text,
  submitted_at   timestamptz,
  returned_at    timestamptz,
  is_late        boolean,
  mark           numeric,
  comment        text,
  is_past_class  boolean,
  is_file_handin boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from private.assignments_for_student(private.require_my_child(target_student), true)
$$;

-- One file as families see it (the same keys for attachments and hand-ins).
create function private.file_json(f public.assignment_files)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', f.id,
    'path', f.storage_path,
    'name', f.file_name,
    'size', f.byte_size,
    'mimeType', f.mime_type,
    'createdAt', f.created_at
  )
$$;

create or replace function private.assignment_view(
  target_student uuid,
  target_assignment uuid,
  for_parent boolean
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  summary      record;
  is_returned  boolean;
  show_answers boolean;
begin
  select s.* into summary
  from private.assignments_for_student(target_student, for_parent) s
  where s.assignment_id = target_assignment;

  if not found then
    return null;
  end if;

  is_returned := summary.status = 'returned';
  show_answers := not for_parent or summary.status in ('submitted', 'returned');

  return jsonb_build_object(
    'id', summary.assignment_id,
    'title', summary.title,
    'instructions', (select a.instructions from public.assignments a where a.id = target_assignment),
    'className', summary.class_name,
    'subject', summary.subject,
    'dueOn', summary.due_on,
    'status', summary.status,
    'submittedAt', summary.submitted_at,
    'returnedAt', summary.returned_at,
    'isLate', summary.is_late,
    'totalMarks', summary.total_marks,
    'mark', summary.mark,
    'comment', summary.comment,
    'isPastClass', summary.is_past_class,
    'questions', coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'id', q.id,
                 'kind', q.kind,
                 'prompt', q.prompt,
                 'options', to_jsonb(q.options),
                 'marks', q.marks,
                 'selectedOption', case when show_answers then ans.selected_option end,
                 'response', case when show_answers then coalesce(ans.response, '') else '' end,
                 'correctOption', case when is_returned then q.correct_option end,
                 'explanation', case when is_returned then q.explanation else '' end,
                 'awardedMarks', case when is_returned then ans.awarded_marks end,
                 'feedback', case when is_returned then coalesce(ans.feedback, '') else '' end
               )
               order by q.position
             )
      from public.assignment_questions q
      left join public.assignment_answers ans
        on ans.question_id = q.id and ans.student_id = target_student
      where q.assignment_id = target_assignment
    ), '[]'::jsonb),
    'isFileHandin', summary.is_file_handin,
    'studentId', target_student,
    -- The view runs only for work the student can see, so a draft's attachments never get here.
    'attachments', coalesce((
      select jsonb_agg(private.file_json(f) order by f.created_at)
      from public.assignment_files f
      where f.assignment_id = target_assignment and f.student_id is null
    ), '[]'::jsonb),
    -- Parents see the files once handed in (AC-2.7), as they do the answers.
    'files', case when show_answers then coalesce((
      select jsonb_agg(private.file_json(f) order by f.created_at)
      from public.assignment_files f
      where f.assignment_id = target_assignment and f.student_id = target_student
    ), '[]'::jsonb) else '[]'::jsonb end,
    -- The student's own uploads that never got registered (tab closed mid-way): shown with
    -- Remove so a stuck one can't use up a slot (02 §2.2). Never shown to parents.
    'unfinishedUploads', case when for_parent then '[]'::jsonb else coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'path', o.name,
                 'size', (o.metadata ->> 'size')::bigint,
                 'createdAt', o.created_at
               )
               order by o.created_at
             )
      from storage.objects o
      where o.bucket_id = 'assignment-files'
        and o.name like target_assignment::text || '/submissions/' || target_student::text || '/%'
        and not exists (select 1 from public.assignment_files f where f.storage_path = o.name)
    ), '[]'::jsonb) end
  );
end;
$$;


-- ---------------------------------------------------------------------------
-- Step 12. Grants
-- ---------------------------------------------------------------------------

-- Private helpers run only inside the definer functions and triggers above (owned by postgres).
revoke execute on function
  private.check_file_handin_flag(),
  private.check_question_not_file_handin(),
  private.parse_assignment_object(text),
  private.can_read_assignment_file(uuid, uuid),
  private.check_work_file(bigint, text),
  private.can_upload_assignment_object(text),
  private.can_read_assignment_object(text, text),
  private.can_remove_assignment_object(text),
  private.register_assignment_file(uuid, uuid, text, text),
  private.file_json(public.assignment_files),
  private.assignments_for_student(uuid, boolean),
  private.assignment_view(uuid, uuid, boolean)
from public, anon, authenticated;

-- Policies run as the caller, so their functions must be callable by signed-in users.
grant execute on function
  private.can_read_assignment_file(uuid, uuid),
  private.can_upload_assignment_object(text),
  private.can_read_assignment_object(text, text),
  private.can_remove_assignment_object(text)
to authenticated;

-- The public functions check the caller themselves.
revoke execute on function
  public.student_assignments(),
  public.parent_child_assignments(uuid),
  public.staff_register_attachment(uuid, text, text),
  public.staff_remove_attachment(uuid),
  public.student_register_file(uuid, text, text),
  public.student_remove_file(uuid),
  public.assignment_storage_objects(uuid)
from public, anon, authenticated;

grant execute on function
  public.student_assignments(),
  public.parent_child_assignments(uuid),
  public.staff_register_attachment(uuid, text, text),
  public.staff_remove_attachment(uuid),
  public.student_register_file(uuid, text, text),
  public.student_remove_file(uuid)
to authenticated;

grant execute on function public.assignment_storage_objects(uuid) to service_role;
