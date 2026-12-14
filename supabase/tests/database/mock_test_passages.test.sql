-- Reading texts: admin-only to read and write, frozen with their test, and a question can only
-- point at a text of its own test.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select table_privs_are('public', 'mock_test_passages', 'anon', array[]::text[],
  'signed-out visitors get nothing');
select function_privs_are('public', 'mock_test_passages', array['uuid'], 'anon', array[]::text[],
  'signed-out visitors cannot read texts');

insert into public.mock_tests (id, title, subject, stream, any_year, needs_code)
values ('00000000-0000-0000-0000-00000000b901', 'Texts', 'reading', 'naplan', true, false),
       ('00000000-0000-0000-0000-00000000b902', 'Other', 'reading', 'naplan', true, false);
insert into public.mock_test_passages (id, test_id, title, body)
values ('00000000-0000-0000-0000-00000000b903', '00000000-0000-0000-0000-00000000b901', 'A text', 'Words.');

select throws_ok(
  $$insert into public.mock_test_questions (test_id, prompt, options, correct_option, passage_id)
    values ('00000000-0000-0000-0000-00000000b902', 'Q?', array['a','b'], 0,
            '00000000-0000-0000-0000-00000000b903')$$,
  '23503', null, 'a question cannot use another test''s text');
select lives_ok(
  $$insert into public.mock_test_questions (test_id, prompt, options, correct_option, passage_id)
    values ('00000000-0000-0000-0000-00000000b901', 'Q?', array['a','b'], 0,
            '00000000-0000-0000-0000-00000000b903')$$,
  'a question can use its own test''s text');

update public.mock_tests set status = 'released', released_at = now() where title = 'Texts';
select throws_ok(
  $$update public.mock_test_passages set body = 'Changed' where title = 'A text'$$,
  'P0001', 'mock_released', 'a released text is frozen');

select * from finish();
rollback;
