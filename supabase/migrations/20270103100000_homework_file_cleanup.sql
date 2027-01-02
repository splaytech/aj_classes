-- Nightly clean-up of homework files (ADR-0013). Deleting a student or an assignment cascades to
-- public.assignment_files, but Storage keeps the objects. This lists the ones whose student or
-- assignment is gone and has the file-cleanup edge function remove them through the Storage API.

-- Edge function only (service role). Names the parser doesn't know are never listed, so nothing
-- put in the bucket by hand is removed. An empty students or assignments table looks like a
-- restore in progress, so nothing is listed then. At most 1000 a night (PostgREST's own cap).
create function public.left_behind_assignment_objects()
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
  order by o.name
  limit 1000
$$;

revoke execute on function public.left_behind_assignment_objects() from public, anon, authenticated;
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
