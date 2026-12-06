-- Admin → Users lists parents as well as website sign-ups, and says what each ticked: the Terms box
-- and the two media choices (docs/delivery/2026-12-07-users-consents). admin_list_users is
-- 20261114100100's, plus role and the three dates. The return type changes, so it is dropped and
-- made again with the same grants. Until the website is released, the old Users page ignores the
-- new fields and so shows parents among the users.

drop function public.admin_list_users();

create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  signed_up_at timestamptz,
  signed_up_with text,
  finished boolean,
  is_active boolean,
  role text,
  terms_accepted_at timestamptz,
  results_publicity_consent_at timestamptz,
  video_publicity_consent_at timestamptz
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
    select p.id, p.email, p.full_name, p.created_at, private.signed_up_with(p.id),
           p.status = 'active', p.is_active, p.role::text, p.terms_accepted_at,
           p.results_publicity_consent_at, p.video_publicity_consent_at
    from public.profiles p
    where p.role in ('user', 'parent')
    order by p.created_at desc, p.id;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon, authenticated;
grant execute on function public.admin_list_users() to authenticated;
