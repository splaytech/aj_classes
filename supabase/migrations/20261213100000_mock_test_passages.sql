-- Reading texts for mock tests: one text shared by a set of questions. Additive: a new table, a
-- nullable column and two functions. A test without texts behaves exactly as before, and
-- mock_test_open is not changed.

create table public.mock_test_passages (
  id         uuid primary key default gen_random_uuid(),
  test_id    uuid not null references public.mock_tests (id) on delete cascade,
  -- How the text is laid out: prose paragraphs, a poem with line numbers, or a play script.
  kind       text not null default 'prose' check (kind in ('prose', 'poem', 'play')),
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  byline     text not null default '' check (char_length(byline) <= 200),
  body       text not null check (char_length(btrim(body, E' \t\r\n')) >= 1 and char_length(body) <= 20000),
  source     text not null default '' check (char_length(source) <= 500),
  created_at timestamptz not null default now(),
  -- Lets a question point at a text of its own test only (the composite key below).
  unique (id, test_id)
);

create index mock_test_passages_test_idx on public.mock_test_passages (test_id);

comment on table public.mock_test_passages is
  'Reading texts of a mock test. Admin-only through RLS; takers use mock_test_passages(). Frozen once released.';

alter table public.mock_test_questions
  add column passage_id uuid,
  add constraint mock_test_questions_passage
    foreign key (passage_id, test_id) references public.mock_test_passages (id, test_id);

grant insert (passage_id), update (passage_id) on public.mock_test_questions to authenticated;

-- Texts are frozen with their test, like its questions.
create function private.check_mock_passage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_test uuid := case when tg_op = 'DELETE' then old.test_id else new.test_id end;
  test_status text;
begin
  select t.status into test_status from public.mock_tests t where t.id = target_test for update;
  if not found then
    -- The test itself is being deleted (cascade): nothing left to protect.
    if tg_op = 'DELETE' then
      return old;
    end if;
    perform private.raise_mock_not_found();
  end if;
  if test_status <> 'draft' then
    raise exception 'mock_released';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger mock_test_passages_check
  before insert or update or delete on public.mock_test_passages
  for each row execute function private.check_mock_passage();

revoke execute on function private.check_mock_passage() from public, anon, authenticated;

revoke all on public.mock_test_passages from anon, authenticated;
grant select, delete on public.mock_test_passages to authenticated;
grant insert (test_id, kind, title, byline, body, source),
      update (kind, title, byline, body, source)
  on public.mock_test_passages to authenticated;

alter table public.mock_test_passages enable row level security;

create policy mock_test_passages_admin_select on public.mock_test_passages
  for select to authenticated using ((select private.is_admin()));
create policy mock_test_passages_admin_insert on public.mock_test_passages
  for insert to authenticated with check ((select private.is_admin()));
create policy mock_test_passages_admin_update on public.mock_test_passages
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy mock_test_passages_admin_delete on public.mock_test_passages
  for delete to authenticated using ((select private.is_admin()));

-- The texts of a test, with the questions each one belongs to. Only for someone who has started
-- it, under the same rules as mock_test_open: released, and once closed only after submitting.
create function public.mock_test_passages(target uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
begin
  if not exists (
    select 1
    from public.mock_tests t
    join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = me
    where t.id = target and t.status = 'released'
      and (a.submitted_at is not null or t.closes_at is null or t.closes_at > clock_timestamp())
  ) then
    perform private.raise_mock_not_found();
  end if;
  perform private.require_mock_unlocked(target, me);

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id,
      'kind', p.kind,
      'title', p.title,
      'byline', p.byline,
      'body', p.body,
      'source', p.source,
      'question_ids', (select jsonb_agg(q.id order by q.position)
                       from public.mock_test_questions q where q.passage_id = p.id)
    ))
    from public.mock_test_passages p
    where p.test_id = target
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.mock_test_passages(uuid) from public, anon;
grant execute on function public.mock_test_passages(uuid) to authenticated;

-- How many texts a test has, for the cover page before Start.
create function public.mock_test_text_count(target uuid)
returns int
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_mock_taker();
  return (
    select count(*)::int
    from public.mock_test_passages p
    join public.mock_tests t on t.id = p.test_id and t.status = 'released'
    where p.test_id = target
  );
end;
$$;

revoke execute on function public.mock_test_text_count(uuid) from public, anon;
grant execute on function public.mock_test_text_count(uuid) to authenticated;
