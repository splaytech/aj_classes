-- "Delete my account", request path only (mobile app backend B3;
-- docs/delivery/2026-12-04-mobile-app-backend). A signed-in person asks; an admin sees the request
-- and deletes by hand (supabase/README.md, "Account deletion requests"). Nothing is deleted here.

-- One open request per account. It goes when the account is deleted.
create table private.account_deletion_requests (
  profile_id   uuid primary key references public.profiles (id) on delete cascade,
  requested_at timestamptz not null default now()
);

comment on table private.account_deletion_requests is
  'Accounts that asked to be deleted. Functions only.';

revoke all on private.account_deletion_requests from public, anon, authenticated;
alter table private.account_deletion_requests enable row level security; -- no policies

-- Audit actions: the list from 20261204100000 plus the request.
alter table public.audit_log
  drop constraint audit_log_action_check,
  add constraint audit_log_action_check check (action in (
    'invite_sent', 'invite_resent', 'invite_cancelled',
    'role_changed', 'deactivated', 'reactivated',
    'two_step_reset', 'profile_edited_by_admin',
    'student_invited', 'parent_invited', 'parent_linked', 'parent_unlinked', 'consent_recorded',
    'account_activated', 'consent_changed',
    'sign_up_opened', 'sign_up_closed',
    'care_terms_accepted',
    'mock_codes_made', 'mock_code_used', 'mock_code_cancelled',
    'account_deletion_requested'));

-- For the caller's own account only (no parameter). Safe to call twice: the first time stands and
-- is the only one logged.
create function public.request_account_deletion()
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me constant uuid := (select auth.uid());
begin
  if not exists (select 1 from public.profiles p where p.id = me and p.is_active) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  insert into private.account_deletion_requests (profile_id)
  values (me)
  on conflict (profile_id) do nothing;

  if found then
    insert into public.audit_log (actor_id, action, target_id)
    values (me, 'account_deletion_requested', me);
  end if;

  return (select r.requested_at from private.account_deletion_requests r where r.profile_id = me);
end;
$$;

-- Every open request, oldest first, because the oldest is the one due soonest.
create function public.admin_list_deletion_requests()
returns table (
  profile_id uuid,
  full_name text,
  email text,
  role public.app_role,
  requested_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  return query
    select p.id, p.full_name, p.email, p.role, r.requested_at
    from private.account_deletion_requests r
    join public.profiles p on p.id = r.profile_id
    order by r.requested_at, p.id;
end;
$$;

revoke execute on function public.request_account_deletion() from public, anon, authenticated;
revoke execute on function public.admin_list_deletion_requests() from public, anon, authenticated;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.admin_list_deletion_requests() to authenticated;
