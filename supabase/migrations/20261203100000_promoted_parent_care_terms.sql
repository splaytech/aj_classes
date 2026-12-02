-- A signed-up user promoted to parent agrees to the care terms the first time they use the portal
-- as a parent (Saurabh, 3 Dec 2026). They never saw /portal/join, so they never ticked the health
-- and pick-up boxes that invited parents tick (20261202100000_care_and_conduct_terms.sql).
-- Only promotions from now on: parents who already exist owe nothing.

alter table public.profiles
  add column care_terms_due_at timestamptz;

comment on column public.profiles.care_terms_due_at is
  'Set when a signed-up user is promoted to parent: they must agree to the health and pick-up terms before using the portal. Cleared by accept_care_terms(). Null: nothing owed.';

-- Not in the authenticated update grant: only the functions below write it.

-- ---------------------------------------------------------------------------
-- Audit actions: the list from 20261114100100_open_sign_up.sql, plus care_terms_accepted
-- ---------------------------------------------------------------------------

alter table public.audit_log
  drop constraint audit_log_action_check,
  add constraint audit_log_action_check check (action in (
    'invite_sent', 'invite_resent', 'invite_cancelled',
    'role_changed', 'deactivated', 'reactivated',
    'two_step_reset', 'profile_edited_by_admin',
    'student_invited', 'parent_invited', 'parent_linked', 'parent_unlinked', 'consent_recorded',
    'account_activated', 'consent_changed',
    'sign_up_opened', 'sign_up_closed',
    'care_terms_accepted'));

-- ---------------------------------------------------------------------------
-- admin_promote_user: copied from 20261114100100_open_sign_up.sql; one change: the promoted
-- parent now owes the care terms.
-- ---------------------------------------------------------------------------

create or replace function public.admin_promote_user(target uuid, target_student uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  student_name text;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  perform 1
  from public.profiles p
  where p.id = target and p.role = 'user' and p.status = 'active' and p.is_active
  for update;
  if not found then
    raise exception 'not_a_signed_up_user';
  end if;

  select s.full_name into student_name
  from public.students s
  where s.id = target_student and s.is_active;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  -- The role first: the student_guardians trigger only accepts parent accounts.
  update public.profiles set role = 'parent', care_terms_due_at = now() where id = target;
  insert into public.student_guardians (student_id, parent_id) values (target_student, target);

  insert into public.audit_log (actor_id, action, target_id, details)
  values ((select auth.uid()), 'parent_linked', target, jsonb_build_object(
    'student_id', target_student,
    'student_name', student_name,
    'promoted_from', 'user',
    'signed_up_with', private.signed_up_with(target)
  ));
end;
$$;

-- ---------------------------------------------------------------------------
-- accept_care_terms: a promoted parent agrees to both care terms ("Before you continue")
-- ---------------------------------------------------------------------------

create function public.accept_care_terms(accepts_health_terms boolean, accepts_pickup_terms boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me constant uuid := (select auth.uid());
begin
  perform 1
  from public.profiles p
  where p.id = me and p.is_active and p.status = 'active' and p.role = 'parent'
    and p.care_terms_due_at is not null
  for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if accepts_health_terms is not true then
    raise exception 'health_terms_required';
  end if;
  if accepts_pickup_terms is not true then
    raise exception 'pickup_terms_required';
  end if;

  update public.profiles
  set health_terms_accepted_at = now(),
      pickup_terms_accepted_at = now(),
      care_terms_due_at = null
  where id = me;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'care_terms_accepted', me, jsonb_build_object('health_terms', true, 'pickup_terms', true));
end;
$$;

-- admin_promote_user keeps its grants (create or replace). The new function as usual:
revoke execute on function public.accept_care_terms(boolean, boolean) from public, anon;
grant execute on function public.accept_care_terms(boolean, boolean) to authenticated;
