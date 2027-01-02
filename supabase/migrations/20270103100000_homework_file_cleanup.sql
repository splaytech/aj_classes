-- Nightly clean-up of homework files (ADR-0013). Deleting a student or an assignment cascades to
-- public.assignment_files, but Storage keeps the objects. This lists the ones whose student or
-- assignment has been gone for a week and has the file-cleanup edge function remove them through
-- the Storage API.

-- When each file was first seen without its student or assignment. Files aren't in the database
-- backups, so they wait 7 days (as long as the backups are kept) before they are removed: a
-- student deleted by mistake can be put back with their files.
create table private.left_behind_files (
  name text primary key, -- the object's path in the assignment-files bucket
  first_seen_at timestamptz not null default now()
);
alter table private.left_behind_files enable row level security;
revoke all on private.left_behind_files from public, anon, authenticated;

-- Names the parser doesn't know are never listed, so nothing put in the bucket by hand is removed.
-- An empty students or assignments table looks like a restore in progress: nothing is listed.
create function private.files_without_owner()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  cross join lateral private.parse_assignment_object(o.name) p
  where o.bucket_id = 'assignment-files'
    and p.assignment_id is not null
    and exists (select 1 from public.students)
    and exists (select 1 from public.assignments)
    and (
      not exists (select 1 from public.assignments a where a.id = p.assignment_id)
      or (p.student_id is not null
          and not exists (select 1 from public.students s where s.id = p.student_id))
    )
$$;

-- Starts the clock for newly left-behind files, and forgets those removed or whose owner is back.
create function private.note_left_behind_files()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.left_behind_files f
  where f.name not in (select private.files_without_owner());
  insert into private.left_behind_files (name)
  select private.files_without_owner()
  on conflict (name) do nothing;
$$;

-- Edge function only (service role): what to remove now. The owner is checked again here, so a
-- student put back today keeps their files. Oldest first, at most 1000 a night (PostgREST's cap).
create function public.left_behind_assignment_objects()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select f.name
  from private.left_behind_files f
  where f.first_seen_at <= now() - interval '7 days'
    and f.name in (select private.files_without_owner())
  order by f.first_seen_at, f.name
  limit 1000
$$;

revoke execute on function
  private.files_without_owner(),
  private.note_left_behind_files(),
  public.left_behind_assignment_objects()
from public, anon, authenticated;
grant execute on function public.left_behind_assignment_objects() to service_role;

-- Uses the email worker's Vault address and secret, so there is nothing new to set up: both
-- functions live under the same /functions/v1/ address.
create function private.kick_file_cleanup()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  notify_url text;
  worker_secret text;
begin
  perform private.note_left_behind_files();
  if not exists (select 1 from public.left_behind_assignment_objects()) then
    return;
  end if;

  select decrypted_secret into notify_url from vault.decrypted_secrets where name = 'notify_worker_url';
  select decrypted_secret into worker_secret from vault.decrypted_secrets where name = 'notify_worker_secret';
  if coalesce(notify_url, '') !~ '/notifications$' or coalesce(worker_secret, '') = '' then
    raise warning 'homework file clean-up: notify_worker_url or notify_worker_secret is not set up';
    return;
  end if;

  perform net.http_post(
    url := regexp_replace(notify_url, '/notifications$', '/file-cleanup'),
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', worker_secret),
    timeout_milliseconds := 60000);
end;
$$;

revoke execute on function private.kick_file_cleanup() from public, anon, authenticated;

-- 17:00 UTC is 3 or 4 am in Melbourne. cron.schedule replaces a job of the same name, so
-- re-running this is safe. Kill switch: select cron.unschedule('homework-file-cleanup');
select cron.schedule('homework-file-cleanup', '0 17 * * *', $$select private.kick_file_cleanup()$$);
