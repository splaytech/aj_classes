-- Percentile on a mock test result (docs/delivery/2026-12-11-mock-test-percentile).
--
-- mock_test_open gains one field, percentile: of the other submitted attempts on the same test,
-- the whole percentage that scored lower than the caller (a tie is not lower), rounded down. It is
-- null until 10 attempts, the caller's included, have been submitted, and for a caller who has not
-- submitted. Worked out on every read. No count, name or score of anyone else leaves the database,
-- and mock_test_attempts keeps no grant and no policy.

-- Takes the caller's score so it reads no one's identity. Only mock_test_open calls it.
create function private.mock_percentile(target uuid, own_score int)
returns int
language sql
stable
set search_path = ''
as $$
  select case when count(*) >= 10
              then (count(*) filter (where a.score < own_score) * 100 / (count(*) - 1))::int
         end
  from public.mock_test_attempts a
  where a.test_id = target and a.submitted_at is not null
$$;

revoke execute on function private.mock_percentile(uuid, int) from public, anon, authenticated;

-- Same body as 20261206100000 plus 'percentile'.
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
    'percentile', case when revealed
                  then private.mock_percentile(target, attempt.score::int) end,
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
