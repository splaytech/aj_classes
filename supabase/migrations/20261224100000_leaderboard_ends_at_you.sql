-- A taker's leaderboard stops at their own row, and nobody is told how many people sat the test
-- (Saurabh, 18 Dec 2026): the board shows the top ten, then the places just above them, then them.
-- Nothing below is returned, and neither the board nor a result carries the number of takers.
-- Every rank shown is still the true rank. The percentile is unchanged: it stays hidden until ten
-- people have taken the test.

create or replace function public.mock_exam_leaderboard(target uuid, target_student uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  whose uuid;
  own   int;
begin
  if target_student is null then
    whose := private.require_mock_taker();
  elsif private.is_my_child(target_student) then
    select s.profile_id into whose from public.students s where s.id = target_student;
  end if;
  if whose is null or not private.mock_took_exam(target, whose)
     or not private.mock_publish_if_due(target) then
    perform private.raise_mock_not_found();
  end if;

  select s."position" into own from private.mock_exam_standings(target) s where s.profile_id = whose;

  return (
    select jsonb_build_object(
      'exam_id', e.id,
      'title', e.title,
      'rows', (
        select jsonb_agg(jsonb_build_object(
          'position', s."position",
          'rank', s.rank,
          'score', round(s.final_score, 1),
          'percentile', s.percentile,
          'highlighted', s.profile_id = whose
        ) order by s."position")
        from private.mock_exam_standings(target) s
        where s."position" <= own and (s."position" <= 10 or s."position" >= own - 2)
      )
    )
    from public.mock_exams e where e.id = target
  );
end;
$$;

-- A result no longer says how many people took the test.
create or replace function private.mock_exam_summary(target uuid, taker uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'exam_id', e.id,
    'title', e.title,
    'results_at', e.results_at,
    'published', true,
    'final_score', round(s.final_score, 1),
    'rank', s.rank,
    'percentile', s.percentile,
    'show_component_scores', e.show_component_scores,
    'components', (
      select jsonb_agg(
        jsonb_build_object('id', t.id, 'title', t.title, 'attempted', a.id is not null)
        || case when e.show_component_scores
             then jsonb_build_object(
               'weight', t.weight,
               'score', round(a.score::numeric * 100 / nullif(a.total, 0), 1))
             else '{}'::jsonb end
        order by t.position)
      from public.mock_tests t
      left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = taker
      where t.exam_id = e.id
    )
  )
  from public.mock_exams e
  join private.mock_exam_standings(target) s on s.profile_id = taker
  where e.id = target
$$;
