-- The oldest mobile app build still allowed (mobile app backend B5). Set a row by hand to force an
-- update (supabase/README.md, "Minimum app version"); with no row every build is accepted.

create table private.app_minimum_builds (
  platform      text primary key check (platform in ('ios', 'android')),
  minimum_build integer not null check (minimum_build >= 0)
);

comment on table private.app_minimum_builds is
  'Oldest mobile app build number still allowed, per platform. Set by hand.';

revoke all on private.app_minimum_builds from public, anon, authenticated;
alter table private.app_minimum_builds enable row level security; -- no policies

-- 0 means "no minimum": an unknown platform, null or no row.
create function public.app_minimum_build(platform text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select b.minimum_build
     from private.app_minimum_builds b
     where b.platform = app_minimum_build.platform),
    0)
$$;

-- anon on purpose: the app asks before anyone signs in. It returns one number and nothing personal.
revoke execute on function public.app_minimum_build(text) from public;
grant execute on function public.app_minimum_build(text) to anon, authenticated;
