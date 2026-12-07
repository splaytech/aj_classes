-- The finish step of a website sign-up gets the optional media box next to the Terms box, as the
-- parent setup form has (Saurabh, 7 Dec 2026: "have both checkboxes so in future i do not have to
-- ask this again"; docs/delivery/2026-12-07-finish-step-media). complete_sign_up is
-- 20261114100100's plus allows_media. A new third argument with a default, so the old website's
-- two-argument call keeps working until the website is released.

drop function public.complete_sign_up(text, boolean);

create function public.complete_sign_up(
  new_full_name text,
  accepts_terms boolean default false,
  allows_media boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me constant uuid := (select auth.uid());
  this_session constant uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
  clean_name constant text := trim(coalesce(new_full_name, ''));
  set_at timestamptz;
  session_started timestamptz;
  via text;
begin
  -- Locks the row, so this can't race an invite replacing the sign-up (account-admin).
  select p.password_set_at into set_at
  from public.profiles p
  where p.id = me and p.role = 'user' and p.status = 'invited' and p.is_active
  for update;
  if not found then
    raise exception 'not_invited' using errcode = '42501';
  end if;

  if (select u.email_confirmed_at from auth.users u where u.id = me) is null then
    raise exception 'not_invited' using errcode = '42501';
  end if;

  if not private.session_can_finish_sign_up() then
    raise exception 'sign_up_link_needed' using errcode = '42501';
  end if;

  via := private.signed_up_with(me);
  if via = 'email' then
    select s.created_at into session_started
    from auth.sessions s
    where s.id = this_session and s.user_id = me;
    if session_started is null or set_at is null or set_at < session_started then
      raise exception 'password_not_set';
    end if;
  end if;

  if accepts_terms is not true then
    raise exception 'terms_required';
  end if;
  if not private.is_valid_full_name(clean_name) then
    raise exception 'invalid_name';
  end if;

  update public.profiles
  set full_name = clean_name,
      terms_accepted_at = now(),
      -- The optional box on the finish step: results and testimonial videos, as on the parent
      -- setup form. Left empty (no consent) unless ticked.
      results_publicity_consent_at = case when allows_media is true then now() end,
      video_publicity_consent_at = case when allows_media is true then now() end,
      status = 'active',
      joined_at = now()
  where id = me;

  -- Anything added before this point by someone else is gone (AC-14 case 6).
  delete from auth.mfa_factors f where f.user_id = me;
  delete from auth.sessions s where s.user_id = me and s.id is distinct from this_session;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'account_activated', me, jsonb_build_object('role', 'user', 'via', via));
end;
$$;

revoke execute on function public.complete_sign_up(text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.complete_sign_up(text, boolean, boolean) to authenticated;

