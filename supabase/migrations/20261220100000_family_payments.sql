-- Family payment codes and the admin payments list (docs/delivery/2026-12-17-family-payments).
-- Every student belongs to a family with a short code; families put it in the PayID description
-- and an admin records each bank line against it. Admin only: parents see their own code, never
-- payments.

create sequence private.family_code_seq start 1001;

create function private.next_family_code()
returns text
language sql
volatile
set search_path = ''
as $$ select 'AJ-' || nextval('private.family_code_seq')::text $$;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default private.next_family_code() check (code ~ '^AJ-[0-9]{4,}$'),
  created_at timestamptz not null default now()
);

comment on table public.families is
  'A family code for payments. Siblings share one family. No names are stored here.';

alter table public.students add column family_id uuid references public.families (id);

-- Existing students: one family each; an admin merges siblings afterwards.
do $$
declare
  one record;
  fam uuid;
begin
  for one in select id from public.students order by created_at, id loop
    insert into public.families default values returning id into fam;
    update public.students set family_id = fam where id = one.id;
  end loop;
end;
$$;

-- A new student starts in a family of their own: the column's default makes one.
create function private.new_family()
returns uuid
language sql
volatile
security definer
set search_path = ''
as $$ insert into public.families default values returning id $$;

revoke execute on function private.new_family() from public, anon;
grant execute on function private.new_family() to authenticated;

alter table public.students alter column family_id set default private.new_family();
alter table public.students alter column family_id set not null;
create index students_family_idx on public.students (family_id);

-- A parent may read the family of a student they are linked to (student_guardians is admin-only).
create function private.is_guardian_of_family(family uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    join public.student_guardians g on g.student_id = s.id
    where s.family_id = family and g.parent_id = (select auth.uid())
  )
$$;

revoke execute on function private.is_guardian_of_family(uuid) from public, anon;
grant execute on function private.is_guardian_of_family(uuid) to authenticated;

alter table public.families enable row level security;
revoke all on public.families from anon, authenticated;
grant select on public.families to authenticated;

create policy "Admins and the family's parents read families"
  on public.families for select to authenticated
  using ((select private.is_admin()) or private.is_guardian_of_family(id));

-- ---------------------------------------------------------------------------
-- Payments
-- ---------------------------------------------------------------------------

create table public.family_payments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.families (id) on delete restrict, -- null: unmatched
  paid_on date not null check (paid_on <= current_date + 1),
  amount_cents int not null check (amount_cents > 0 and amount_cents <= 100000000),
  payer_name text not null check (char_length(trim(payer_name)) between 1 and 100),
  reference text not null default '' check (char_length(reference) <= 200), -- as on the bank line
  invoice_ref text not null default '' check (char_length(invoice_ref) <= 50),
  note text not null default '' check (char_length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index family_payments_family_idx on public.family_payments (family_id, paid_on desc);
create index family_payments_unmatched_idx on public.family_payments (paid_on desc) where family_id is null;

comment on table public.family_payments is
  'Payments an admin recorded from the bank statement. Never shown to parents.';

alter table public.family_payments enable row level security;
revoke all on public.family_payments from anon, authenticated;
grant select on public.family_payments to authenticated;

create policy "Admins read payments"
  on public.family_payments for select to authenticated
  using ((select private.is_admin()));

-- The family a bank description names: the first "AJ-1234" (case, a space or no dash tolerated).
create function private.family_from_text(description text)
returns uuid
language sql
stable
set search_path = ''
as $$
  select f.id
  from public.families f
  where f.code = 'AJ-' || (regexp_match(upper(description), 'AJ[ -]?([0-9]{4,})'))[1]
$$;

create function public.admin_record_payment(
  paid date, amount_cents int, payer text, reference text, invoice_ref text, note text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  fam uuid;
  new_id uuid;
  fam_code text;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  fam := private.family_from_text(coalesce(reference, ''));
  select code into fam_code from public.families where id = fam;
  insert into public.family_payments
    (family_id, paid_on, amount_cents, payer_name, reference, invoice_ref, note, created_by)
  values (fam, paid, amount_cents, trim(payer), trim(coalesce(reference, '')),
          trim(coalesce(invoice_ref, '')), trim(coalesce(note, '')), (select auth.uid()))
  returning id into new_id;
  return jsonb_build_object('id', new_id, 'matched', fam is not null, 'code', fam_code);
end;
$$;

-- Matches (or re-matches) a payment to a family by its code.
create function public.admin_assign_payment(payment uuid, family_code text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  fam uuid;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  fam := private.family_from_text(coalesce(family_code, ''));
  if fam is null then
    raise exception 'family_not_found';
  end if;
  update public.family_payments set family_id = fam where id = payment;
  if not found then
    raise exception 'payment_not_found';
  end if;
end;
$$;

create function public.admin_delete_payment(payment uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  delete from public.family_payments where id = payment;
  if not found then
    raise exception 'payment_not_found';
  end if;
end;
$$;

-- Moves a student into the family with this code (siblings), or into a new family when blank.
create function public.admin_set_student_family(student uuid, family_code text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  fam uuid;
  result text;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if trim(coalesce(family_code, '')) = '' then
    insert into public.families default values returning id into fam;
  else
    fam := private.family_from_text(family_code);
    if fam is null then
      raise exception 'family_not_found';
    end if;
  end if;
  update public.students set family_id = fam where id = student;
  if not found then
    raise exception 'student_not_found';
  end if;
  select code into result from public.families where id = fam;
  return result;
end;
$$;

revoke execute on function private.family_from_text(text) from public, anon, authenticated;
revoke execute on function private.next_family_code() from public, anon, authenticated;
revoke execute on function public.admin_record_payment(date, int, text, text, text, text) from public, anon;
revoke execute on function public.admin_assign_payment(uuid, text) from public, anon;
revoke execute on function public.admin_delete_payment(uuid) from public, anon;
revoke execute on function public.admin_set_student_family(uuid, text) from public, anon;
grant execute on function public.admin_record_payment(date, int, text, text, text, text) to authenticated;
grant execute on function public.admin_assign_payment(uuid, text) to authenticated;
grant execute on function public.admin_delete_payment(uuid) to authenticated;
grant execute on function public.admin_set_student_family(uuid, text) to authenticated;
