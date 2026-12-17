-- Written questions and teacher marking for mock tests with components
-- (docs/delivery/2026-12-16-mock-test-components, slice 2).
--
-- A written question belongs only to a component of an exam. Its typed answer sits in
-- mock_test_answers beside the chosen options, so no grant or policy changes: a written answer
-- leaves the database only through functions, to its writer (while their attempt runs, and on a
-- published result), to markers, and to nobody else. Results publish once the results date has
-- passed and every written answer has a mark.
--
-- Additive: single tests and the functions they use are not changed. The replaced objects are ones
-- 20261216100000 and 20261217100000 made. Apply before the website that uses it is deployed.

-- ---------------------------------------------------------------------------
-- Questions
-- ---------------------------------------------------------------------------

alter table public.mock_test_questions
  add column kind          text not null default 'choice' check (kind in ('choice', 'written')),
  add column word_limit    int check (word_limit between 1 and 3000),
  -- What a good answer contains. Admin (RLS) and markers (mock_marking_answers) only.
  add column marking_notes text not null default '' check (char_length(marking_notes) <= 4000),
  alter column options drop not null,
  alter column correct_option drop not null,
  drop constraint mock_test_questions_shape,
  add constraint mock_test_questions_shape check (
    case kind
      when 'choice' then
        options is not null and correct_option is not null
        and cardinality(options) between 2 and 6
        and private.items_within_length(options, 300)
        and correct_option between 0 and cardinality(options) - 1
        and word_limit is null and marking_notes = ''
      else options is null and correct_option is null
    end);

grant insert (kind, word_limit, marking_notes), update (kind, word_limit, marking_notes)
  on public.mock_test_questions to authenticated;

create function private.check_mock_written_question()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind = 'written'
     and exists (select 1 from public.mock_tests t where t.id = new.test_id and t.exam_id is null) then
    raise exception 'mock_written_exam_only';
  end if;
  return new;
end;
$$;

create trigger mock_test_questions_check_written
  before insert or update on public.mock_test_questions
  for each row execute function private.check_mock_written_question();

-- ---------------------------------------------------------------------------
-- Answers: a chosen option or a written text, and the mark a teacher gave the text
-- ---------------------------------------------------------------------------

alter table public.mock_test_answers
  alter column selected_option drop not null,
  add column answer_text    text check (char_length(answer_text) <= 20000),
  add column awarded_marks  smallint check (awarded_marks >= 0),
  add column marker_comment text not null default '' check (char_length(marker_comment) <= 2000),
  add column marked_by      uuid references public.profiles (id) on delete set null,
  add column marked_at      timestamptz,
  add constraint mock_test_answers_one_kind check (num_nonnulls(selected_option, answer_text) = 1),
  add constraint mock_test_answers_mark_of_text check (awarded_marks is null or answer_text is not null);

-- Closing and the time limit stop answers, not marking: both guards now watch the answer columns
-- only. The functions that save an answer write nothing else, so they are refused as before.
drop trigger mock_test_answers_check_window on public.mock_test_answers;
create trigger mock_test_answers_check_window
  before insert or update of selected_option, answer_text on public.mock_test_answers
  for each row execute function private.check_mock_answer_window();

drop trigger mock_test_answers_check_time on public.mock_test_answers;
create trigger mock_test_answers_check_time
  before insert or update of selected_option, answer_text on public.mock_test_answers
  for each row execute function private.check_mock_answer_time();

-- ---------------------------------------------------------------------------
-- Who marks, and whether marking is finished
-- ---------------------------------------------------------------------------

create function private.is_mock_marker()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    private.my_active_role() in ('tutor', 'admin') and (select auth.jwt() ->> 'aal') = 'aal2',
    false)
$$;

create function private.require_mock_marker()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_mock_marker() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- The publishing gate of 20261217100000. It is only asked from the results date on, when every
-- attempt is over, so it counts answers of attempts not yet finalised too.
create or replace function private.mock_marking_complete(target uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (
    select 1
    from public.mock_test_answers ans
    join public.mock_test_attempts a on a.id = ans.attempt_id
    join public.mock_tests t on t.id = a.test_id
    where t.exam_id = target and ans.answer_text is not null and ans.awarded_marks is null)
$$;

revoke execute on function private.check_mock_written_question() from public, anon, authenticated;
revoke execute on function private.require_mock_marker() from public, anon, authenticated;
-- Used inside the storage policy below, which runs as the signed-in person.
revoke execute on function private.is_mock_marker() from public, anon;
grant execute on function private.is_mock_marker() to authenticated;

-- ---------------------------------------------------------------------------
-- Figures: a marker sees the picture of a written question
-- ---------------------------------------------------------------------------

create function private.is_marked_mock_figure(object_name text)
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
    join public.mock_exams e on e.id = t.exam_id and e.status = 'released'
    where q.figure_path = object_name and q.kind = 'written')
$$;

revoke execute on function private.is_marked_mock_figure(text) from public, anon;
grant execute on function private.is_marked_mock_figure(text) to authenticated;

create policy "Markers read the figures of written mock questions"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'mock-figures'
    and (select private.is_mock_marker())
    and private.is_marked_mock_figure(name)
  );

-- ---------------------------------------------------------------------------
-- Takers: saving, the paper and the result
-- ---------------------------------------------------------------------------

-- The caller's running attempt, locked, or the reason there is none.
create function private.require_running_mock_attempt(target uuid, taker uuid, closes timestamptz)
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  attempt record;
begin
  select a.id, a.submitted_at, a.started_at into attempt
  from public.mock_test_attempts a
  where a.test_id = target and a.profile_id = taker
  for update;
  if not found then
    raise exception 'mock_not_started';
  end if;
  if clock_timestamp() >= closes then
    raise exception 'mock_closed';
  end if;
  if clock_timestamp() >= (select private.mock_component_cutoff(attempt.started_at, t.time_limit_minutes, closes)
                           from public.mock_tests t where t.id = target) then
    raise exception 'mock_time_up';
  end if;
  if attempt.submitted_at is not null then
    raise exception 'already_submitted';
  end if;
  return attempt.id;
end;
$$;

revoke execute on function private.require_running_mock_attempt(uuid, uuid, timestamptz)
  from public, anon, authenticated;

-- 20261216100000's, refusing a written question (which has no option to choose).
create or replace function public.mock_component_save_answer(
  target_test uuid,
  target_question uuid,
  chosen_option int
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target_test);
  attempt uuid := private.require_running_mock_attempt(target_test, me, exam.closes_at);
  option_count int;
begin
  select cardinality(q.options) into option_count
  from public.mock_test_questions q
  where q.id = target_question and q.test_id = target_test and q.kind = 'choice';
  if not found then
    raise exception 'invalid_question';
  end if;
  if chosen_option is null or chosen_option < 0 or chosen_option >= option_count then
    raise exception 'invalid_option';
  end if;

  insert into public.mock_test_answers (attempt_id, question_id, selected_option)
  values (attempt, target_question, chosen_option)
  on conflict (attempt_id, question_id) do update set selected_option = excluded.selected_option;
end;
$$;

-- A blank text is no answer: nothing is kept, so it scores 0 and is never queued. The word limit
-- is advice shown on screen; typing over it is still saved, so nobody loses their work.
create function public.mock_component_save_text(
  target_test uuid,
  target_question uuid,
  response text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target_test);
  attempt uuid := private.require_running_mock_attempt(target_test, me, exam.closes_at);
begin
  if not exists (select 1 from public.mock_test_questions q
                 where q.id = target_question and q.test_id = target_test and q.kind = 'written') then
    raise exception 'invalid_question';
  end if;
  if char_length(response) > 20000 then
    raise exception 'answer_too_long';
  end if;

  if btrim(coalesce(response, ''), E' \t\r\n') = '' then
    delete from public.mock_test_answers ans
    where ans.attempt_id = attempt and ans.question_id = target_question;
    return;
  end if;
  insert into public.mock_test_answers (attempt_id, question_id, answer_text)
  values (attempt, target_question, response)
  on conflict (attempt_id, question_id) do update set answer_text = excluded.answer_text;
end;
$$;

-- 20261216100000's, plus each question's kind, word limit and the caller's written answer.
create or replace function public.mock_component_open(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  exam public.mock_exams := private.lock_released_mock_component(target);
  component public.mock_tests%rowtype;
  attempt public.mock_test_attempts%rowtype;
  state text;
  questions jsonb := '[]'::jsonb;
begin
  if not private.mock_exam_unlocked(exam.id, me) then
    raise exception 'mock_locked';
  end if;
  perform private.mock_finalise_expired(exam.id, me);
  select t.* into component from public.mock_tests t where t.id = target;
  select a.* into attempt from public.mock_test_attempts a where a.test_id = target and a.profile_id = me;
  -- Outside the window there is nothing to show someone who never started it.
  if attempt.id is null
     and (clock_timestamp() < exam.opens_at or clock_timestamp() >= exam.closes_at) then
    perform private.raise_mock_not_found();
  end if;

  state := case when attempt.id is null then 'not_started'
                when attempt.submitted_at is null then 'in_progress'
                else 'submitted' end;

  if state = 'in_progress' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', q.id,
      'position', q.position,
      'prompt', q.prompt,
      'figure_path', q.figure_path,
      'kind', q.kind,
      'options', coalesce(to_jsonb(q.options), '[]'::jsonb),
      'marks', q.marks,
      'word_limit', q.word_limit,
      'selected_option', ans.selected_option,
      'answer_text', ans.answer_text
    ) order by q.position), '[]'::jsonb)
    into questions
    from public.mock_test_questions q
    left join public.mock_test_answers ans on ans.question_id = q.id and ans.attempt_id = attempt.id
    where q.test_id = target;
  end if;

  return jsonb_build_object(
    'id', component.id,
    'exam_id', exam.id,
    'title', component.title,
    'instructions', component.instructions,
    'status', state,
    'question_count', (select count(*) from public.mock_test_questions q where q.test_id = target),
    'total_marks', (select coalesce(sum(q.marks), 0)::int
                    from public.mock_test_questions q where q.test_id = target),
    'closes_at', exam.closes_at,
    'seconds_left', case when state = 'in_progress' then greatest(0, floor(extract(epoch from
        private.mock_component_deadline(attempt.started_at, component.time_limit_minutes, exam.closes_at)
        - clock_timestamp())))::int end,
    'questions', questions
  );
end;
$$;

-- 20261217100000's, plus the written answer, its mark and the teacher's comment. Never the marking
-- notes.
create or replace function public.mock_exam_result(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me     uuid := private.require_mock_taker();
  result jsonb;
begin
  if not private.mock_took_exam(target, me) then
    perform private.raise_mock_not_found();
  end if;
  if not private.mock_publish_if_due(target) then
    return private.mock_exam_pending(target);
  end if;
  result := private.mock_exam_summary(target, me);

  return jsonb_set(result, '{components}', (
    select jsonb_agg(
      c.component || jsonb_build_object(
        'questions', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', q.id,
              'position', q.position,
              'prompt', q.prompt,
              'figure_path', q.figure_path,
              'kind', q.kind,
              'options', coalesce(to_jsonb(q.options), '[]'::jsonb),
              'marks', q.marks,
              'selected_option', ans.selected_option,
              'explanation', q.explanation)
            || case when q.kind = 'written'
                 then jsonb_build_object(
                   'word_limit', q.word_limit,
                   'answer_text', ans.answer_text,
                   'awarded_marks', coalesce(ans.awarded_marks, 0),
                   'marker_comment', coalesce(ans.marker_comment, ''))
                 else jsonb_build_object('correct_option', q.correct_option)
                   || case when (result->>'show_component_scores')::boolean
                        then jsonb_build_object('marks_earned',
                               case when ans.selected_option = q.correct_option then q.marks else 0 end)
                        else '{}'::jsonb end
                 end
            order by q.position)
          from public.mock_test_attempts a
          join public.mock_test_questions q on q.test_id = a.test_id
          left join public.mock_test_answers ans on ans.question_id = q.id and ans.attempt_id = a.id
          where a.test_id = (c.component->>'id')::uuid and a.profile_id = me), '[]'::jsonb),
        'passages', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', p.id,
            'kind', p.kind,
            'title', p.title,
            'byline', p.byline,
            'body', p.body,
            'source', p.source,
            'question_ids', (select jsonb_agg(q.id order by q.position)
                             from public.mock_test_questions q where q.passage_id = p.id)))
          from public.mock_test_passages p
          join public.mock_test_attempts a on a.test_id = p.test_id and a.profile_id = me
          where p.test_id = (c.component->>'id')::uuid), '[]'::jsonb))
      order by c.n)
    from jsonb_array_elements(result->'components') with ordinality c(component, n)
  ));
end;
$$;

-- ---------------------------------------------------------------------------
-- Marking. No taker's name or id is returned.
-- ---------------------------------------------------------------------------

-- Every released, unpublished exam with written questions, with what is left per component.
create function public.mock_marking_queue()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  waiting uuid;
begin
  perform private.require_mock_marker();

  -- Attempts whose time ran out without a submit join the queue.
  for waiting in
    select e.id from public.mock_exams e
    where e.status = 'released' and e.published_at is null
      and exists (select 1 from public.mock_tests t
                  join public.mock_test_questions q on q.test_id = t.id
                  where t.exam_id = e.id and q.kind = 'written')
    order by e.id
  loop
    perform private.mock_finalise_expired(waiting, null);
  end loop;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'results_at', e.results_at,
      'components', parts.list
    ) order by e.results_at, e.id)
    from public.mock_exams e
    cross join lateral (
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'title', t.title,
        'to_mark', counts.to_mark,
        'marked', counts.marked
      ) order by t.position) as list
      from public.mock_tests t
      cross join lateral (
        select count(*) filter (where ans.awarded_marks is null)::int as to_mark,
               count(ans.awarded_marks)::int as marked
        from public.mock_test_attempts a
        join public.mock_test_answers ans on ans.attempt_id = a.id and ans.answer_text is not null
        where a.test_id = t.id and a.submitted_at is not null
      ) counts
      where t.exam_id = e.id
        and exists (select 1 from public.mock_test_questions q where q.test_id = t.id and q.kind = 'written')
    ) parts
    where e.status = 'released' and e.published_at is null and parts.list is not null
  ), '[]'::jsonb);
end;
$$;

-- The written answers of one component's finished attempts, question by question. Within a question
-- the order is a hash, so it says nothing about who wrote what or when.
create function public.mock_marking_answers(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  exam public.mock_exams%rowtype;
begin
  perform private.require_mock_marker();
  exam := private.lock_released_mock_component(target);
  perform private.mock_finalise_expired(exam.id, null);

  return (
    with numbered as (
      select q.*, row_number() over (order by q.position) as number
      from public.mock_test_questions q
      where q.test_id = target
    ), written as (
      select * from numbered where kind = 'written'
    )
    select jsonb_build_object(
      'exam_id', exam.id,
      'exam_title', exam.title,
      'component_id', t.id,
      'title', t.title,
      'results_at', exam.results_at,
      'published', exam.published_at is not null,
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', w.id,
          'number', w.number,
          'prompt', w.prompt,
          'figure_path', w.figure_path,
          'marks', w.marks,
          'word_limit', w.word_limit,
          'marking_notes', w.marking_notes,
          'passage_id', w.passage_id
        ) order by w.number) from written w), '[]'::jsonb),
      'passages', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', p.id, 'kind', p.kind, 'title', p.title, 'byline', p.byline,
          'body', p.body, 'source', p.source))
        from public.mock_test_passages p
        where p.id in (select w.passage_id from written w)), '[]'::jsonb),
      'answers', coalesce((
        select jsonb_agg(jsonb_build_object(
          'attempt_id', a.id,
          'question_id', w.id,
          'answer_text', ans.answer_text,
          'awarded_marks', ans.awarded_marks,
          'comment', ans.marker_comment,
          'marked_at', ans.marked_at
        ) order by w.number, md5(a.id::text || w.id::text))
        from written w
        join public.mock_test_answers ans on ans.question_id = w.id and ans.answer_text is not null
        join public.mock_test_attempts a on a.id = ans.attempt_id and a.submitted_at is not null),
        '[]'::jsonb)
    )
    from public.mock_tests t where t.id = target
  );
end;
$$;

-- Marks one answer. seen is the marked_at the marker was looking at, so two markers can't silently
-- overwrite each other. Locked from the moment results are published.
create function public.mock_save_mark(
  target_attempt uuid,
  target_question uuid,
  awarded int,
  feedback text default '',
  seen timestamptz default null
)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  component uuid;
  exam public.mock_exams%rowtype;
  answer record;
  stamp timestamptz := clock_timestamp();
begin
  perform private.require_mock_marker();
  select a.test_id into component from public.mock_test_attempts a where a.id = target_attempt;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  -- Holds the exam for share: publishing waits, and this then reads what it committed.
  exam := private.lock_released_mock_component(component);
  if exam.published_at is not null then
    raise exception 'mock_results_published';
  end if;
  -- One marker at a time on a paper, so the score below adds up.
  perform 1 from public.mock_test_attempts a
  where a.id = target_attempt and a.submitted_at is not null
  for update;
  if not found then
    raise exception 'not_submitted';
  end if;

  select q.marks, ans.marked_at into answer
  from public.mock_test_answers ans
  join public.mock_test_questions q on q.id = ans.question_id
  where ans.attempt_id = target_attempt and ans.question_id = target_question
    and ans.answer_text is not null;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if awarded is null or awarded < 0 or awarded > answer.marks then
    raise exception 'mock_mark_out_of_range';
  end if;
  if answer.marked_at is distinct from seen then
    raise exception 'mock_mark_changed';
  end if;

  update public.mock_test_answers ans
  set awarded_marks = awarded, marker_comment = btrim(coalesce(feedback, ''), E' \t\r\n'),
      marked_by = auth.uid(), marked_at = stamp
  where ans.attempt_id = target_attempt and ans.question_id = target_question;

  update public.mock_test_attempts a
  set score = (select coalesce(sum(case when q.kind = 'written' then coalesce(ans.awarded_marks, 0)
                                        when ans.selected_option = q.correct_option then q.marks
                                        else 0 end), 0)
               from public.mock_test_answers ans
               join public.mock_test_questions q on q.id = ans.question_id
               where ans.attempt_id = a.id)
  where a.id = target_attempt;
  return stamp;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin results: nothing that marking can still change is shown as a result
-- ---------------------------------------------------------------------------

-- 20261217100000's. While written answers of finished attempts have no mark: no rank, percentile,
-- highest, median or lowest; no final score for the takers concerned; no component score or median
-- where one is waiting; and rows come in name order, not in an order that reads as a ranking.
create or replace function public.mock_exam_admin_results(target uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_mock_admin();
  perform 1 from public.mock_exams e where e.id = target;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  perform private.mock_finalise_expired(target, null);
  perform private.mock_publish_if_due(target);

  return (
    with standings as (
      select * from private.mock_exam_standings(target)
    ), cells as (
      select s.profile_id, t.id as component_id, t.position,
             case when a.id is null then 'not_started'
                  when a.submitted_at is null then 'in_progress'
                  else 'submitted' end as status,
             a.score::numeric * 100 / nullif(a.total, 0) as score,
             (select count(*) from public.mock_test_answers ans
              where ans.attempt_id = a.id and a.submitted_at is not null
                and ans.answer_text is not null and ans.awarded_marks is null) as unmarked
      from standings s
      join public.mock_tests t on t.exam_id = target
      left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = s.profile_id
    ), waiting as (
      select coalesce(sum(c.unmarked), 0)::int as total from cells c
    )
    select jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'results_at', e.results_at,
      'published', e.published_at is not null,
      'show_component_scores', e.show_component_scores,
      'unmarked', w.total,
      'highest', case when w.total = 0 then (select round(max(s.final_score), 1) from standings s) end,
      'median', case when w.total = 0 then
                  (select round(percentile_cont(0.5) within group (order by s.final_score)::numeric, 1)
                   from standings s) end,
      'lowest', case when w.total = 0 then (select round(min(s.final_score), 1) from standings s) end,
      'components', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', t.id,
          'title', t.title,
          'median', (select case when coalesce(sum(c.unmarked), 0) = 0
                       then round(percentile_cont(0.5) within group (order by coalesce(c.score, 0))::numeric, 1)
                     end
                     from cells c where c.component_id = t.id)
        ) order by t.position), '[]'::jsonb)
        from public.mock_tests t where t.exam_id = target
      ),
      'rows', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'taker_id', s.profile_id,
          'name', coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(st.full_name), '')),
          'rank', case when w.total = 0 then s.rank end,
          'score', case when not exists (select 1 from cells c
                                         where c.profile_id = s.profile_id and c.unmarked > 0)
                     then round(s.final_score, 1) end,
          'percentile', case when w.total = 0 then s.percentile end,
          'components', (select jsonb_agg(jsonb_build_object(
                                  'id', c.component_id, 'status', c.status,
                                  'score', case when c.unmarked = 0 then round(c.score, 1) end,
                                  'unmarked', c.unmarked)
                                order by c.position)
                         from cells c where c.profile_id = s.profile_id)
        ) order by
            case when w.total = 0 then s."position" end,
            lower(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(st.full_name), ''))),
            s.profile_id), '[]'::jsonb)
        from standings s
        join public.profiles p on p.id = s.profile_id
        left join public.students st on st.profile_id = p.id
      )
    )
    from public.mock_exams e cross join waiting w where e.id = target
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges of the new functions: nobody, then authenticated (each checks its own caller).
-- ---------------------------------------------------------------------------

do $$
declare
  f text;
begin
  foreach f in array array[
    'mock_component_save_text(uuid, uuid, text)', 'mock_marking_queue()',
    'mock_marking_answers(uuid)', 'mock_save_mark(uuid, uuid, int, text, timestamptz)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;
