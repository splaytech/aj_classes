-- Updated policies (docs/delivery/2026-12-08-policy-update-gate): every account that has finished
-- setup must accept the new Terms and Privacy Policy on its next sign-in before it sees anything.
-- Accepting turns on the consents a parent or signed-up user can have (news by e-mail/SMS, class
-- recordings, results, testimonial videos). It never turns on "leaving on their own".

alter table public.profiles
  add column policy_update_due_at timestamptz;

comment on column public.profiles.policy_update_due_at is
  'Set for every account that had finished setup when the updated policies went out: it must accept them before using the portal. Cleared by accept_policy_update(). Null: nothing owed.';

-- Not in the authenticated update grant: only the function below writes it.

-- Everyone who has finished setup, deactivated accounts included (they owe it if reactivated).
-- Accounts still on their invite or sign-up finish step see the new wording there.
update public.profiles set policy_update_due_at = now() where joined_at is not null;

create function public.accept_policy_update()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me constant uuid := (select auth.uid());
  my_role public.app_role;
  has_consents boolean;
begin
  select p.role into my_role
  from public.profiles p
  where p.id = me and p.is_active and p.policy_update_due_at is not null
  for update;
  if not found then
    raise exception 'not_due' using errcode = '42501';
  end if;

  has_consents := my_role in ('parent', 'user');

  update public.profiles
  set policy_update_due_at = null,
      terms_accepted_at = now(),
      marketing_consent_at = case when has_consents then coalesce(marketing_consent_at, now()) else marketing_consent_at end,
      recording_consent_at = case when has_consents then coalesce(recording_consent_at, now()) else recording_consent_at end,
      results_publicity_consent_at = case when has_consents then coalesce(results_publicity_consent_at, now()) else results_publicity_consent_at end,
      video_publicity_consent_at = case when has_consents then coalesce(video_publicity_consent_at, now()) else video_publicity_consent_at end
  where id = me;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'consent_changed', me, jsonb_build_object(
    'policy_update', true,
    'role', my_role,
    'consents_turned_on', has_consents
  ));
end;
$$;

revoke execute on function public.accept_policy_update() from public, anon, authenticated;
grant execute on function public.accept_policy_update() to authenticated;
