-- The public website's "mock test is live" bar (migration 20261221100000_mock_exam_public_notice.sql):
-- anyone may ask, only released exams that are open now or open within 7 days show, ones with a
-- closing date first and then the soonest, and the answer is the title, window and type and nothing
-- else (20261226100000_open_ended_mock_exams.sql).
-- Every check names its own rows, so exams already in a local database don't matter.

begin;
select no_plan();

-- Other released exams in a local database must not hide ours: set them aside inside the rollback.
update public.mock_exams set status = 'draft', released_at = null where status = 'released';

create function pg_temp.exam(n int, exam_status text, opens interval, closes interval) returns void
language plpgsql as $$
begin
  alter table public.mock_exams disable trigger user;
  insert into public.mock_exams (id, title, status, opens_at, closes_at, results_at, released_at)
  values (('00000000-0000-0000-0000-00000000e10' || n)::uuid, 'Exam ' || n, exam_status,
          now() + opens, now() + closes, now() + closes + interval '1 day',
          case when exam_status = 'released' then now() end);
  alter table public.mock_exams enable trigger user;
end;
$$;

select tests.authenticate_as_anon();

select ok(has_function_privilege('anon', 'public.mock_exam_public_notice()', 'execute'),
  'anon can call the notice');
select ok(has_function_privilege('authenticated', 'public.mock_exam_public_notice()', 'execute'),
  'a signed-in user can call the notice');
select results_eq($$ select count(*)::int from public.mock_exam_public_notice() $$, $$ values (0) $$,
  'with no exam released the notice is empty');

-- Rows that must never show (as the owner, then back to a visitor).
reset role;
select pg_temp.exam(1, 'draft',    interval '-1 day',  interval '1 day');   -- not released
select pg_temp.exam(2, 'released', interval '-3 days', interval '-1 day');  -- already closed
select pg_temp.exam(3, 'released', interval '8 days',  interval '9 days');  -- too far away
select tests.authenticate_as_anon();
select results_eq($$ select count(*)::int from public.mock_exam_public_notice() $$, $$ values (0) $$,
  'a draft, a closed exam and one more than 7 days away are not shown');

-- Rows that show: soonest first, one row.
reset role;
select pg_temp.exam(4, 'released', interval '3 days',  interval '4 days');
select pg_temp.exam(5, 'released', interval '-1 hour', interval '2 days');
select tests.authenticate_as_anon();
select results_eq($$ select title from public.mock_exam_public_notice() $$, $$ values ('Exam 5'), ('Exam 4') $$,
  'the exam open now comes before one opening later');

reset role;
select pg_temp.exam(6, 'released', interval '-9 days', 'infinity');
select tests.authenticate_as_anon();
select results_eq($$ select title, closes_at is null from public.mock_exam_public_notice() $$,
  $$ values ('Exam 5', false), ('Exam 4', false), ('Exam 6', true) $$,
  'an always-open exam comes after those with a closing date, and gives none');
reset role;
update public.mock_exams set status = 'draft', released_at = null
where id = '00000000-0000-0000-0000-00000000e106';

reset role;
update public.mock_exams set status = 'draft', released_at = null
where id = '00000000-0000-0000-0000-00000000e105';
select tests.authenticate_as_anon();
select results_eq($$ select title from public.mock_exam_public_notice() $$, $$ values ('Exam 4') $$,
  'an exam withdrawn back to draft drops out and the next one shows');

select is(
  (select pg_get_function_result(p.oid) from pg_proc p
   where p.oid = 'public.mock_exam_public_notice()'::regprocedure),
  'TABLE(title text, opens_at timestamp with time zone, closes_at timestamp with time zone, stream text)',
  'the answer is the title, the window and the type and no other field');
select throws_ok($$ select * from public.mock_exams $$, '42501', null,
  'a visitor still can''t read the exams table');

select * from finish();
rollback;
