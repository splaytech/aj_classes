-- One optional figure (graph, diagram) per mock test question
-- (docs/delivery/2026-12-04-mock-test-figures/00-design.md). The file lives in a private bucket;
-- the question row holds its path. mock_test_open is 20261205100000's, plus figure_path.
--
-- Additive: the old website ignores the new column and field.

alter table public.mock_test_questions
  add column figure_path text,
  -- Always inside the question's own test folder, so one test can't point at another's file.
  add constraint mock_test_questions_figure_path check (
    figure_path ~ ('^' || test_id::text || '/[0-9a-f-]{36}\.(png|jpg|webp)$')
  );

grant insert (figure_path), update (figure_path) on public.mock_test_questions to authenticated;

-- No SVG: it can carry scripts. 2 MB; the browser shrinks bigger pictures first.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mock-figures', 'mock-figures', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- A taker may fetch a figure exactly when mock_test_open would show them its question: a released
-- test they have started, which is still open or which they submitted before it closed.
create function private.can_see_mock_figure(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.can_take_mock_tests() and exists (
    select 1
    from public.mock_test_questions q
    join public.mock_tests t on t.id = q.test_id and t.status = 'released'
    join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = (select auth.uid())
    where q.figure_path = object_name
      and (a.submitted_at is not null or t.closes_at is null or t.closes_at > clock_timestamp())
  )
$$;

-- Released questions are frozen, so their files must not be removed either.
create function private.is_released_mock_figure(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.mock_test_questions q
    join public.mock_tests t on t.id = q.test_id
    where q.figure_path = object_name and t.status = 'released'
  )
$$;

revoke execute on function private.can_see_mock_figure(text) from public, anon;
revoke execute on function private.is_released_mock_figure(text) from public, anon;
grant execute on function private.can_see_mock_figure(text) to authenticated;
grant execute on function private.is_released_mock_figure(text) to authenticated;

create policy "Admins upload mock test figures"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'mock-figures' and (select private.is_admin()));

create policy "Admins and the question's takers read mock test figures"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'mock-figures'
    and ((select private.is_admin()) or private.can_see_mock_figure(name))
  );

-- No update policy: a file is never overwritten, a new picture gets a new path.
create policy "Admins remove mock test figures not in a released test"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'mock-figures'
    and (select private.is_admin())
    and not private.is_released_mock_figure(name)
  );

create or replace function public.mock_test_open(target uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me        uuid := private.require_mock_taker();
  test      record;
  attempt   record;
  state     text;
  revealed  boolean;
  keys      boolean;
  questions jsonb;
begin
  select t.id, t.title, t.instructions, t.closes_at, t.needs_code,
         (t.closes_at is not null and t.closes_at <= clock_timestamp()) as closed,
         t.subject, t.stream, t.year_levels, t.any_year, t.pass_mark::int as pass_mark,
         (select coalesce(sum(q.marks), 0) from public.mock_test_questions q where q.test_id = t.id)::int as total_marks
  into test
  from public.mock_tests t
  where t.id = target and t.status = 'released';
  if not found then
    perform private.raise_mock_not_found();
  end if;

  select a.id, a.submitted_at, a.score, a.total into attempt
  from public.mock_test_attempts a
  where a.test_id = target and a.profile_id = me;

  -- Closed: only a caller who submitted before closing still sees it (ruling S-1). Same reply as
  -- a draft or an unknown id, so nobody learns the test exists.
  if test.closed and attempt.submitted_at is null then
    perform private.raise_mock_not_found();
  end if;

  state := case when attempt.id is null then 'not_started'
                when attempt.submitted_at is null then 'in_progress'
                else 'submitted' end;
  revealed := state = 'submitted';
  -- With a closing date the keys wait for it, so an early finisher can't pass them to someone still
  -- to sit the test. Per-question marks wait too: they say which choices were right.
  keys := revealed and (test.closes_at is null or test.closed);

  if state = 'not_started' then
    questions := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'position', q.position,
        'prompt', q.prompt,
        'figure_path', q.figure_path,
        'options', to_jsonb(q.options),
        'marks', q.marks,
        'selected_option', ans.selected_option
      ) || case when keys
             then jsonb_build_object(
               'correct_option', q.correct_option,
               'explanation', q.explanation,
               'marks_earned', case when ans.selected_option = q.correct_option then q.marks else 0 end)
             else '{}'::jsonb end
      order by q.position
    ), '[]'::jsonb)
    into questions
    from public.mock_test_questions q
    left join public.mock_test_answers ans on ans.question_id = q.id and ans.attempt_id = attempt.id
    where q.test_id = target;
  end if;

  return jsonb_build_object(
    'id', test.id,
    'title', test.title,
    'instructions', test.instructions,
    'status', state,
    'question_count', (select count(*) from public.mock_test_questions q where q.test_id = target),
    'total_marks', test.total_marks,
    'pass_mark', test.pass_mark,
    'score', case when revealed then attempt.score end,
    'total', case when revealed then attempt.total end,
    'percentage', case when revealed
                  then private.mock_percentage(attempt.score::int, attempt.total::int) end,
    'passed', case when revealed
                then private.mock_passed(attempt.score::int, attempt.total::int, test.pass_mark) end,
    'submitted_at', case when revealed then attempt.submitted_at end,
    'answers_held', revealed and not keys,
    'closes_at', test.closes_at,
    'needs_code', test.needs_code,
    'locked', not private.mock_unlocked(target, me),
    'tags', jsonb_build_object(
      'subject', test.subject,
      'stream', test.stream,
      'year_levels', to_jsonb(test.year_levels),
      'any_year', test.any_year
    ),
    'questions', questions
  );
end;
$$;
