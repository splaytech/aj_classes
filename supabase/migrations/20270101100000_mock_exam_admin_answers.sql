-- One taker's answers in a mock test with components, for an admin giving feedback (Saurabh,
-- 1 Jan 2027). Admins with two-step sign-in only: takers, parents and tutors are refused, and the
-- functions they use still send marks only (20261222100000).
--
-- A component still running shows its status and nothing else, so nobody reads a half-done paper.

create function public.mock_exam_admin_answers(target uuid, taker uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.require_mock_admin();
  if not private.mock_took_exam(target, taker) then
    perform private.raise_mock_not_found();
  end if;
  perform private.mock_finalise_expired(target, taker);

  return (
    select jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'name', (select coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(s.full_name), ''))
               from public.profiles p
               left join public.students s on s.profile_id = p.id
               where p.id = taker),
      'components', (
        select jsonb_agg(jsonb_build_object(
          'id', t.id,
          'title', t.title,
          'status', case when a.id is null then 'not_started'
                         when a.submitted_at is null then 'in_progress'
                         else 'submitted' end,
          'submitted_at', a.submitted_at,
          'score', a.score,
          'total', a.total,
          'questions', coalesce((
            select jsonb_agg(jsonb_build_object(
              'id', q.id,
              'number', q.number,
              'kind', q.kind,
              'prompt', q.prompt,
              'figure_path', q.figure_path,
              'passage_id', q.passage_id,
              'options', to_jsonb(q.options),
              'correct_option', q.correct_option,
              'explanation', q.explanation,
              'marks', q.marks,
              'selected_option', ans.selected_option,
              'answer_text', ans.answer_text,
              'comment', coalesce(ans.marker_comment, ''),
              -- Null only for a written answer nobody has marked yet.
              'marks_earned', case when ans.answer_text is not null then ans.awarded_marks
                                   when ans.selected_option = q.correct_option then q.marks
                                   else 0 end
            ) order by q.number)
            from (select mq.*, row_number() over (order by mq.position) as number
                  from public.mock_test_questions mq where mq.test_id = t.id) q
            left join public.mock_test_answers ans on ans.question_id = q.id and ans.attempt_id = a.id
            where a.submitted_at is not null), '[]'::jsonb),
          'passages', coalesce((
            select jsonb_agg(jsonb_build_object(
              'id', p.id, 'kind', p.kind, 'title', p.title, 'byline', p.byline,
              'body', p.body, 'source', p.source))
            from public.mock_test_passages p
            where p.test_id = t.id and a.submitted_at is not null), '[]'::jsonb)
        ) order by t.position)
        from public.mock_tests t
        left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = taker
        where t.exam_id = e.id)
    )
    from public.mock_exams e where e.id = target
  );
end;
$$;

revoke execute on function public.mock_exam_admin_answers(uuid, uuid) from public, anon;
grant execute on function public.mock_exam_admin_answers(uuid, uuid) to authenticated;
