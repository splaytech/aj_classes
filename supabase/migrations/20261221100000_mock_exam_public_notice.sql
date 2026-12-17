-- The public website's "mock test is live" bar.
--
-- Anyone, signed in or not, may ask which mock test is open now or opens within a week. The answer
-- is the title and the window and nothing else: no ids, no components, no questions, no codes.
-- Only released exams count, so a draft or a withdrawn exam never shows. At most one row, the
-- soonest, so the page never has to choose.
--
-- Additive: safe to apply before the website that uses it is deployed.

create function public.mock_exam_public_notice()
returns table (title text, opens_at timestamptz, closes_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select e.title, e.opens_at, e.closes_at
  from public.mock_exams e
  where e.status = 'released'
    and e.closes_at > now()
    and e.opens_at <= now() + interval '7 days'
  order by e.opens_at, e.closes_at
  limit 1
$$;

comment on function public.mock_exam_public_notice() is
  'Public: title and window of the soonest released mock test that is open now or opens within 7 days. Nothing else.';

revoke all on function public.mock_exam_public_notice() from public;
grant execute on function public.mock_exam_public_notice() to anon, authenticated;
