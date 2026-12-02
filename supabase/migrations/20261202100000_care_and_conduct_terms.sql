-- Care and conduct terms on the setup form (December 2026, modelled on the school consent forms
-- Saurabh shared). Builds on 20261023110000_onboarding_consents.sql:
--   - parents must agree to two care terms: health and emergencies, and drop-off and pick-up;
--   - students must agree to the student code of conduct;
--   - parents get two more optional permissions: recording online classes, and leaving the centre
--     on their own after class.
-- New accounts only: existing rows are left as they are (Saurabh, 2 Dec 2026). Medical details
-- themselves stay outside the portal; the health box only confirms the parent will send them.
-- A timestamp means "agreed at"; null means no (or, for accounts set up before this, not asked).

alter table public.profiles
  add column health_terms_accepted_at timestamptz,
  add column pickup_terms_accepted_at timestamptz,
  add column conduct_accepted_at timestamptz,
  add column recording_consent_at timestamptz,
  add column leave_alone_consent_at timestamptz;

comment on column public.profiles.health_terms_accepted_at is
  'Parent agreed to tell AJ Classes in writing about their child''s medical conditions, allergies and medication, keep contact details up to date, and that staff may give first aid and call an ambulance at the parent''s cost. Required for parents set up from December 2026; null for earlier accounts.';
comment on column public.profiles.pickup_terms_accepted_at is
  'Parent agreed that AJ Classes supervises their child only during class times at the centre, and that they are responsible for drop-off and pick-up. Required for parents set up from December 2026; null for earlier accounts.';
comment on column public.profiles.conduct_accepted_at is
  'Student agreed to the student code of conduct (respect; no recording, screenshotting or sharing classes, tests or other students'' work; own work in tests). Required for students set up from December 2026; null for earlier accounts.';
comment on column public.profiles.recording_consent_at is
  'Parent agreed that AJ Classes may record online classes and walkthroughs their child takes part in, for students to review (not made public). Null: no.';
comment on column public.profiles.leave_alone_consent_at is
  'Parent agreed that their child may leave the centre on their own after class. Null: no.';

-- Like the other consent columns, these are not in the authenticated update grant: only the
-- functions below write them.

-- ---------------------------------------------------------------------------
-- complete_onboarding: copied from 20261114100100_open_sign_up.sql, plus the care terms, the
-- conduct box and the two new optional choices. The new arguments default to false, so a caller
-- that doesn't send them gets the matching *_required error rather than a silent pass.
-- ---------------------------------------------------------------------------

drop function public.complete_onboarding(text, text, text, boolean, boolean, boolean, boolean);

-- Finishes setup for the caller and makes the account active. All or nothing.
--   new_full_name, new_phone, new_year_level, accepts_terms: as in 20261023100000
--   wants_marketing, allows_results_publicity, allows_video_publicity: as in 20261023110000
--   accepts_health_terms, accepts_pickup_terms: parents only, required
--   accepts_conduct: students only, required
--   allows_recording, allows_leaving_alone: parents only, optional
create function public.complete_onboarding(
  new_full_name text,
  new_phone text default null,
  new_year_level text default null,
  accepts_terms boolean default false,
  wants_marketing boolean default false,
  allows_results_publicity boolean default false,
  allows_video_publicity boolean default false,
  accepts_health_terms boolean default false,
  accepts_pickup_terms boolean default false,
  accepts_conduct boolean default false,
  allows_recording boolean default false,
  allows_leaving_alone boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me constant uuid := (select auth.uid());
  my_role public.app_role;
  clean_name text := trim(coalesce(new_full_name, ''));
  clean_phone text;
  level smallint;
begin
  -- Locks the row, so two submits at once can't both get past here.
  select p.role into my_role
  from public.profiles p
  where p.id = me and p.is_active and p.status = 'invited' and p.role <> 'user'
  for update;

  if my_role is null then
    raise exception 'not_invited' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = me and p.password_set_at is not null
  ) then
    raise exception 'password_not_set';
  end if;

  if accepts_terms is not true then
    raise exception 'terms_required';
  end if;

  if my_role = 'parent' then
    if accepts_health_terms is not true then
      raise exception 'health_terms_required';
    end if;
    if accepts_pickup_terms is not true then
      raise exception 'pickup_terms_required';
    end if;
  elsif accepts_health_terms is true or accepts_pickup_terms is true then
    raise exception 'invalid_input';
  end if;

  if my_role = 'student' then
    if accepts_conduct is not true then
      raise exception 'conduct_required';
    end if;
  elsif accepts_conduct is true then
    raise exception 'invalid_input';
  end if;

  -- No control characters (newlines, tabs) and no text-direction overrides, which could make a
  -- name display misleadingly on admin pages and in the audit log.
  if char_length(clean_name) not between 2 and 100
     or clean_name ~ '[[:cntrl:]‪-‮⁦-⁩]' then
    raise exception 'invalid_name';
  end if;

  if my_role in ('tutor', 'admin') then
    clean_phone := private.normalise_au_phone(new_phone);
    if clean_phone is null then
      raise exception 'invalid_phone';
    end if;
  elsif new_phone is not null then
    raise exception 'invalid_input';
  end if;

  if my_role = 'student' then
    if new_year_level = 'other' then
      level := null;
    elsif new_year_level ~ '^([2-9]|1[0-2])$' then
      level := new_year_level::smallint;
    else
      raise exception 'invalid_year_level';
    end if;

    update public.students s set year_level = level where s.profile_id = me;
    if not found then
      raise exception 'not_found' using errcode = 'P0002';
    end if;
  elsif new_year_level is not null then
    raise exception 'invalid_input';
  end if;

  -- The optional choices are offered to parents only (a minor can't agree to publicity).
  if my_role <> 'parent'
     and (wants_marketing is true or allows_results_publicity is true
          or allows_video_publicity is true or allows_recording is true
          or allows_leaving_alone is true) then
    raise exception 'invalid_input';
  end if;

  update public.profiles
  set full_name = clean_name,
      phone = clean_phone,
      terms_accepted_at = now(),
      health_terms_accepted_at = case when my_role = 'parent' then now() end,
      pickup_terms_accepted_at = case when my_role = 'parent' then now() end,
      conduct_accepted_at = case when my_role = 'student' then now() end,
      marketing_consent_at = case when wants_marketing is true then now() end,
      results_publicity_consent_at = case when allows_results_publicity is true then now() end,
      video_publicity_consent_at = case when allows_video_publicity is true then now() end,
      recording_consent_at = case when allows_recording is true then now() end,
      leave_alone_consent_at = case when allows_leaving_alone is true then now() end,
      status = 'active',
      joined_at = now()
  where id = me;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'account_activated', me, jsonb_build_object(
    'role', my_role,
    'marketing', wants_marketing is true,
    'results_publicity', allows_results_publicity is true,
    'video_publicity', allows_video_publicity is true,
    'recording', allows_recording is true,
    'leave_alone', allows_leaving_alone is true
  ));
end;
$$;

-- ---------------------------------------------------------------------------
-- set_my_consents: copied from 20261023110000_onboarding_consents.sql, plus the two new choices.
-- They default to null, meaning "leave as it is", so a caller that sends only the first three
-- never withdraws the new ones by accident.
-- ---------------------------------------------------------------------------

drop function public.set_my_consents(boolean, boolean, boolean);

create function public.set_my_consents(
  wants_marketing boolean,
  allows_results_publicity boolean,
  allows_video_publicity boolean,
  allows_recording boolean default null,
  allows_leaving_alone boolean default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me constant uuid := (select auth.uid());
  had_marketing boolean;
  had_results boolean;
  had_video boolean;
  had_recording boolean;
  had_leave_alone boolean;
  wants_recording boolean;
  wants_leave_alone boolean;
  changes jsonb := '{}'::jsonb;
begin
  if wants_marketing is null or allows_results_publicity is null or allows_video_publicity is null then
    raise exception 'invalid_input';
  end if;

  select p.marketing_consent_at is not null,
         p.results_publicity_consent_at is not null,
         p.video_publicity_consent_at is not null,
         p.recording_consent_at is not null,
         p.leave_alone_consent_at is not null
  into had_marketing, had_results, had_video, had_recording, had_leave_alone
  from public.profiles p
  where p.id = me and p.is_active and p.status = 'active' and p.role = 'parent'
  for update;

  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  wants_recording := coalesce(allows_recording, had_recording);
  wants_leave_alone := coalesce(allows_leaving_alone, had_leave_alone);

  if wants_marketing <> had_marketing then
    changes := changes || jsonb_build_object('marketing', wants_marketing);
  end if;
  if allows_results_publicity <> had_results then
    changes := changes || jsonb_build_object('results_publicity', allows_results_publicity);
  end if;
  if allows_video_publicity <> had_video then
    changes := changes || jsonb_build_object('video_publicity', allows_video_publicity);
  end if;
  if wants_recording <> had_recording then
    changes := changes || jsonb_build_object('recording', wants_recording);
  end if;
  if wants_leave_alone <> had_leave_alone then
    changes := changes || jsonb_build_object('leave_alone', wants_leave_alone);
  end if;

  if changes = '{}'::jsonb then
    return; -- nothing changed: keep the original "agreed at" times
  end if;

  update public.profiles p
  set marketing_consent_at = case
        when not wants_marketing then null
        else coalesce(p.marketing_consent_at, now()) end,
      results_publicity_consent_at = case
        when not allows_results_publicity then null
        else coalesce(p.results_publicity_consent_at, now()) end,
      video_publicity_consent_at = case
        when not allows_video_publicity then null
        else coalesce(p.video_publicity_consent_at, now()) end,
      recording_consent_at = case
        when not wants_recording then null
        else coalesce(p.recording_consent_at, now()) end,
      leave_alone_consent_at = case
        when not wants_leave_alone then null
        else coalesce(p.leave_alone_consent_at, now()) end
  where p.id = me;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'consent_changed', me, changes);
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants (as before)
-- ---------------------------------------------------------------------------

revoke execute on function
  public.complete_onboarding(text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean),
  public.set_my_consents(boolean, boolean, boolean, boolean, boolean)
from public, anon;

grant execute on function
  public.complete_onboarding(text, text, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean),
  public.set_my_consents(boolean, boolean, boolean, boolean, boolean)
to authenticated;
