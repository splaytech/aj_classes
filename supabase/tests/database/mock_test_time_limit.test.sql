-- Mock test time limit: the column is limited and frozen on release, and the server refuses an
-- answer once the time has passed.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select col_type_is('public', 'mock_tests', 'time_limit_minutes', 'smallint', 'limit is a column');
select function_privs_are('public', 'mock_test_cover', array['uuid'], 'anon', array[]::text[],
  'signed-out visitors cannot read a cover');

insert into public.mock_tests (id, title, subject, stream, any_year, needs_code, time_limit_minutes)
values ('00000000-0000-0000-0000-00000000a901', 'Timed', 'maths', 'naplan', true, false, 35);
select throws_ok(
  $$update public.mock_tests set time_limit_minutes = 241 where title = 'Timed'$$,
  '23514', null, 'a limit over 240 minutes is refused');

insert into public.mock_test_questions (id, test_id, prompt, options, correct_option)
values ('00000000-0000-0000-0000-00000000a902', '00000000-0000-0000-0000-00000000a901',
        'One?', array['a', 'b'], 0);
update public.mock_tests set status = 'released', released_at = now() where title = 'Timed';
select throws_ok(
  $$update public.mock_tests set time_limit_minutes = 40 where title = 'Timed'$$,
  'P0001', 'mock_released', 'the limit is frozen once released');

insert into auth.users (id, email)
values ('00000000-0000-0000-0000-00000000a903', 'late@local.test');
insert into public.mock_test_attempts (id, test_id, profile_id, started_at)
values ('00000000-0000-0000-0000-00000000a904', '00000000-0000-0000-0000-00000000a901',
        '00000000-0000-0000-0000-00000000a903', now() - interval '37 minutes');
select throws_ok(
  $$insert into public.mock_test_answers (attempt_id, question_id, selected_option)
    values ('00000000-0000-0000-0000-00000000a904', '00000000-0000-0000-0000-00000000a902', 0)$$,
  'P0001', 'mock_time_up', 'no answer is saved after the time is up');

select * from finish();
rollback;
