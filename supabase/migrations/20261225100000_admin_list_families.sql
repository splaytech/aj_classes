-- Admin → Families: one row per family with every parent and child, and the people who are not in
-- one. A family is everyone connected through student_guardians: parents who share any child are
-- one family, and brothers and sisters come with them. Admin only; holds families' email addresses.
--
-- Left out: deactivated accounts, people with no email and archived students. A child without an
-- account is still listed in their family, by name and year level.
--
-- One jsonb result, so a long list is never cut off by the API's row limit.

create function public.admin_list_families()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  return (
    with recursive
    -- Two students are siblings when they share a parent (every student is their own sibling).
    sibling as (
      select distinct a.student_id as one, b.student_id as other
      from public.student_guardians a
      join public.student_guardians b on b.parent_id = a.parent_id
    ),
    reach (start, reached) as (
      select distinct g.student_id, g.student_id from public.student_guardians g
      union
      select r.start, s.other from reach r join sibling s on s.one = r.reached
    ),
    -- Every student of one family gets the same key.
    family as (
      select r.start as student_id, min(r.reached::text) as family_key from reach r group by r.start
    ),
    account as (
      select p.id, p.full_name as name, p.email, p.role
      from public.profiles p
      where p.is_active and p.email <> ''
    ),
    parent as (
      select distinct f.family_key, a.id, a.name, a.email
      from family f
      join public.student_guardians g on g.student_id = f.student_id
      join account a on a.id = g.parent_id and a.role = 'parent'
    ),
    child as (
      select f.family_key, s.id, s.full_name as name, s.year_level, a.email
      from public.students s
      left join family f on f.student_id = s.id
      left join account a on a.id = s.profile_id
      where s.is_active
    ),
    -- A row needs someone on both sides: a parent to contact and a current child.
    complete as (
      select family_key from parent
      intersect
      select family_key from child
    ),
    family_row as (
      select
        (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', p.email)
                          order by lower(p.name), p.email)
         from parent p where p.family_key = c.family_key) as parents,
        (select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'year_level', k.year_level,
                                             'email', k.email)
                          order by k.year_level desc nulls last, lower(k.name), k.id)
         from child k where k.family_key = c.family_key) as children
      from complete c
    )
    select jsonb_build_object(
      'families', coalesce(
        (select jsonb_agg(jsonb_build_object('parents', r.parents, 'children', r.children)
                          order by lower(r.parents -> 0 ->> 'name'), r.parents -> 0 ->> 'email')
         from family_row r),
        '[]'::jsonb),
      'parents_without_children', coalesce(
        (select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'email', a.email)
                          order by lower(a.name), a.email)
         from account a
         where a.role = 'parent'
           and not exists (select 1 from parent p join complete c using (family_key) where p.id = a.id)),
        '[]'::jsonb),
      'students_without_parents', coalesce(
        (select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'year_level', k.year_level,
                                             'email', k.email)
                          order by lower(k.name), k.id)
         from child k
         where k.email is not null
           and not exists (select 1 from complete c where c.family_key = k.family_key)),
        '[]'::jsonb),
      'other_users', coalesce(
        (select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'email', a.email)
                          order by lower(a.name), a.email)
         from account a where a.role = 'user'),
        '[]'::jsonb)
    )
  );
end;
$$;

revoke execute on function public.admin_list_families() from public, anon, authenticated;
grant execute on function public.admin_list_families() to authenticated;
