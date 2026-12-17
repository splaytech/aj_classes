-- One payment code per person (Saurabh, 17 Dec 2026), in the form AA-01 to AA-99, then AB-01 and on
-- to ZZ-99 (66,924 codes). It replaces the shared family code: every student has their own code
-- and so does every account that is not a student's (parent, signed-up user, tutor, admin). A
-- payment is matched to a person by the code in its bank description.
--
-- The `families` table stays as the place codes live (it was made yesterday and holds nothing but
-- the code); a row now belongs to one student or one account.

-- ---------------------------------------------------------------------------
-- The code sequence: AA-01 ... AA-99, AB-01 ... AZ-99, BA-01 ... ZZ-99
-- ---------------------------------------------------------------------------

create sequence private.payment_code_seq minvalue 1 maxvalue 66924 no cycle;

-- The code for place n: 1 is AA-01, 99 is AA-99, 100 is AB-01, 2575 is BA-01, 66924 is ZZ-99.
create function private.payment_code_for(n bigint)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  pair int;
begin
  if n < 1 or n > 66924 then
    raise exception 'payment_codes_exhausted';
  end if;
  pair := ((n - 1) / 99)::int; -- 0 is AA, 1 is AB, 26 is BA
  return chr(65 + pair / 26) || chr(65 + pair % 26) || '-' || lpad(((n - 1) % 99 + 1)::text, 2, '0');
end;
$$;

create function private.next_payment_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
begin
  return private.payment_code_for(nextval('private.payment_code_seq'));
exception when sqlstate '2200H' then
  raise exception 'payment_codes_exhausted'; -- the sequence itself ran out
end;
$$;

revoke execute on function private.payment_code_for(bigint) from public, anon, authenticated;
revoke execute on function private.next_payment_code() from public, anon, authenticated;

-- New codes use the new form; the old AJ-1001 codes are replaced below.
alter table public.families drop constraint families_code_check;
alter table public.families alter column code set default private.next_payment_code();

do $$
declare
  one record;
begin
  for one in select id from public.families order by created_at, id loop
    update public.families set code = private.next_payment_code() where id = one.id;
  end loop;
end;
$$;

alter table public.families
  add constraint families_code_check check (code ~ '^[A-Z]{2}-[0-9]{2}$');

drop function private.next_family_code();
drop sequence private.family_code_seq;

comment on table public.families is
  'A payment code: AA-01 to ZZ-99. One per student, and one per account that is not a student''s.';

-- ---------------------------------------------------------------------------
-- One code per student (brothers and sisters no longer share one)
-- ---------------------------------------------------------------------------

do $$
declare
  extra record;
begin
  for extra in
    select s.id
    from (select id, row_number() over (partition by family_id order by created_at, id) as place
          from public.students) s
    where s.place > 1
  loop
    update public.students set family_id = private.new_family() where id = extra.id;
  end loop;
end;
$$;

create unique index students_family_unique on public.students (family_id);

-- Moving a student into another family no longer exists.
drop function public.admin_set_student_family(uuid, text);

-- ---------------------------------------------------------------------------
-- A code for every account that is not a student's
-- ---------------------------------------------------------------------------

alter table public.profiles add column family_id uuid references public.families (id);

do $$
declare
  one record;
  made uuid;
begin
  for one in select id from public.profiles where role <> 'student' order by created_at, id loop
    insert into public.families default values returning id into made;
    update public.profiles set family_id = made where id = one.id;
  end loop;
end;
$$;

create unique index profiles_family_unique on public.profiles (family_id);

-- A student's account shares the code of its student record, so it gets none of its own.
create function private.profiles_payment_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.family_id is null and new.role <> 'student' then
    new.family_id := private.new_family();
  end if;
  return new;
end;
$$;

revoke execute on function private.profiles_payment_code() from public, anon, authenticated;

create trigger profiles_payment_code
  before insert or update of role on public.profiles
  for each row execute function private.profiles_payment_code();

-- ---------------------------------------------------------------------------
-- Who may read a code: staff, the person it belongs to, and a student's parents
-- ---------------------------------------------------------------------------

create function private.own_family_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.family_id from public.profiles p where p.id = (select auth.uid())),
    (select s.family_id from public.students s where s.profile_id = (select auth.uid())))
$$;

revoke execute on function private.own_family_id() from public, anon;
grant execute on function private.own_family_id() to authenticated;

drop policy "Admins and the family's parents read families" on public.families;
create policy "Admins, the owner and a student's parents read a code"
  on public.families for select to authenticated
  using ((select private.is_admin())
         or id = (select private.own_family_id())
         or private.is_guardian_of_family(id));

-- ---------------------------------------------------------------------------
-- Matching a bank description to a code
-- ---------------------------------------------------------------------------

-- The one code a description names: "Fees AA-01 term 1", "aa 01", "AA01". Nothing when it names
-- none, or names two different codes (it could be either, so an admin decides).
create or replace function private.family_from_text(description text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select case when count(distinct f.id) = 1 then (array_agg(f.id))[1] end
  from regexp_matches(upper(description), '(?<![A-Z0-9])([A-Z]{2})[ -]?([0-9]{2})(?![0-9])', 'g') as found(parts)
  join public.families f on f.code = found.parts[1] || '-' || found.parts[2]
$$;

-- ---------------------------------------------------------------------------
-- What a signed-in person is shown: their own code, and a parent's children's codes
-- ---------------------------------------------------------------------------

-- holder is the child's name for a child's code, and empty for the caller's own code.
create function public.my_payment_codes()
returns table (code text, holder text, is_own boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select f.code,
         case when f.id = (select private.own_family_id()) then '' else coalesce(s.full_name, '') end,
         f.id = (select private.own_family_id())
  from public.families f
  left join public.students s on s.family_id = f.id
  where f.id = (select private.own_family_id()) or private.is_guardian_of_family(f.id)
  order by (f.id = (select private.own_family_id())) desc, s.full_name, f.code
$$;

revoke execute on function public.my_payment_codes() from public, anon;
grant execute on function public.my_payment_codes() to authenticated;
