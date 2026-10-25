-- Homework file uploads (build-queue item 2: R3-03, R3-04).
--   * ADR-0002: a "file hand-in" is online work with no questions (assignments.is_file_handin).
--   * ADR-0003: files live in the private `assignment-files` bucket; public.assignment_files is
--     the source of truth for what exists. Storage policies and the register RPCs below decide
--     who may add, read and remove them.
-- Design: docs/delivery/2026-10-25-pending-requirements/03-design.md §2.2 (steps 1–12, in order).
-- The size, type and count limits below must match WORK_FILE_LIMITS in
-- apps/web/src/constants/app.constants.ts.
--
-- Family functions dropped and recreated here start from their definitions as of item 3
-- (20261025110000), not the R3b originals.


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
-- Step 12. Grants
-- ---------------------------------------------------------------------------

-- Trigger functions run only from their triggers.
revoke execute on function
  private.check_file_handin_flag(),
  private.check_question_not_file_handin()
from public, anon, authenticated;
