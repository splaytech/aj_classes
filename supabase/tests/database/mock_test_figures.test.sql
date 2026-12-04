-- Question figures (docs/delivery/2026-12-04-mock-test-figures, migration 20261206100000): who may
-- upload, see and remove a file in mock-figures. Size and type limits are enforced by the Storage
-- API, and deletes go through it too, so those are checked in E2E.

begin;
select no_plan();
select tests.remove_all_accounts();
delete from public.mock_tests;

select tests.create_staff('00000000-0000-0000-0000-0000000000a1', 'admin@test.local', 'admin');
select tests.create_staff('00000000-0000-0000-0000-0000000000b1', 'tutor@test.local');
select tests.add_verified_factor('00000000-0000-0000-0000-0000000000a1');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f1', 'started@test.local');
select tests.create_sign_up('00000000-0000-0000-0000-0000000000f2', 'not-started@test.local');

select results_eq(
  $$ select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'mock-figures' $$,
  $$ values (false, 2097152::bigint, array['image/png', 'image/jpeg', 'image/webp']) $$,
  'The figures bucket is private, 2 MB, PNG/JPEG/WebP only (no SVG)'
);

-- T1 released and open, T2 closed, T3 draft.
insert into public.mock_tests (id, title, subject, stream, any_year, needs_code) values
  ('00000000-0000-0000-0000-00000000f001', 'Open', 'maths', 'naplan', true, false),
  ('00000000-0000-0000-0000-00000000f002', 'Closed', 'maths', 'naplan', true, false),
  ('00000000-0000-0000-0000-00000000f003', 'Draft', 'maths', 'naplan', true, false);
insert into public.mock_test_questions (test_id, prompt, options, correct_option, figure_path)
select id, 'Which line?', array['a','b'], 1,
       id::text || '/11111111-1111-1111-1111-111111111111.png'
from public.mock_tests;

select throws_ok(
  $$ update public.mock_test_questions
     set figure_path = '00000000-0000-0000-0000-00000000f001/11111111-1111-1111-1111-111111111111.png'
     where test_id = '00000000-0000-0000-0000-00000000f003' $$,
  '23514', null, 'A question cannot point at another test''s file'
);
select throws_ok(
  $$ update public.mock_test_questions
     set figure_path = test_id::text || '/11111111-1111-1111-1111-111111111111.svg'
     where test_id = '00000000-0000-0000-0000-00000000f003' $$,
  '23514', null, 'Nor at an SVG'
);

insert into storage.objects (bucket_id, name)
select 'mock-figures', figure_path from public.mock_test_questions;

update public.mock_tests set status = 'released', released_at = now() where title <> 'Draft';
update public.mock_tests set closes_at = now() - interval '1 hour' where title = 'Closed';

insert into public.mock_test_attempts (test_id, profile_id) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-0000000000f1');

create function pg_temp.seen() returns setof text language sql as
  $$ select left(name, 36) from storage.objects where bucket_id = 'mock-figures' order by 1 $$;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select results_eq(
  'select * from pg_temp.seen()',
  $$ values ('00000000-0000-0000-0000-00000000f001') $$,
  'A taker sees the figure of the open test they started, not the closed unsubmitted or draft one'
);
select is(
  public.mock_test_open('00000000-0000-0000-0000-00000000f001')->'questions'->0->>'figure_path',
  '00000000-0000-0000-0000-00000000f001/11111111-1111-1111-1111-111111111111.png',
  'mock_test_open returns the figure path'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('mock-figures', 'x/y.png') $$,
  '42501', null, 'A taker cannot upload'
);
reset role;

update public.mock_test_attempts set submitted_at = now() - interval '2 hours', score = 0, total = 1
where test_id = '00000000-0000-0000-0000-00000000f002';
select tests.authenticate_as('00000000-0000-0000-0000-0000000000f1');
select results_eq(
  'select * from pg_temp.seen()',
  $$ values ('00000000-0000-0000-0000-00000000f001'), ('00000000-0000-0000-0000-00000000f002') $$,
  'After closing, someone who submitted still sees the figure'
);
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000f2');
select is_empty('select * from pg_temp.seen()', 'Someone who has not started sees no figure');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000b1');
select is_empty('select * from pg_temp.seen()', 'A tutor sees no figure');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('mock-figures', 'x/y.png') $$,
  '42501', null, 'A tutor cannot upload'
);
reset role;

select tests.authenticate_as_anon();
select is_empty(
  $$ select name from storage.objects where bucket_id = 'mock-figures' $$,
  'A visitor sees no figure'
);
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal1');
select is_empty('select * from pg_temp.seen()', 'An admin without two-step sees no figure');
reset role;

select tests.authenticate_as('00000000-0000-0000-0000-0000000000a1', 'aal2');
select is((select count(*)::int from pg_temp.seen()), 3, 'An admin sees every figure');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('mock-figures',
     '00000000-0000-0000-0000-00000000f003/22222222-2222-2222-2222-222222222222.png') $$,
  'An admin can upload'
);
select is_empty(
  $$ update storage.objects set metadata = '{}' where bucket_id = 'mock-figures' returning id $$,
  'Not even an admin can overwrite a figure'
);
select throws_ok(
  $$ update public.mock_test_questions set figure_path = null
     where test_id = '00000000-0000-0000-0000-00000000f001' $$,
  'P0001', 'mock_released', 'A released question keeps its figure'
);
select lives_ok(
  $$ update public.mock_test_questions set figure_path = null
     where test_id = '00000000-0000-0000-0000-00000000f003' $$,
  'A draft question''s figure can be removed'
);
reset role;

-- Deletes go through the Storage API, so the rule itself is checked here.
select ok(
  private.is_released_mock_figure(
    '00000000-0000-0000-0000-00000000f001/11111111-1111-1111-1111-111111111111.png'),
  'A released test''s file is protected from removal'
);
select ok(
  not private.is_released_mock_figure(
    '00000000-0000-0000-0000-00000000f003/11111111-1111-1111-1111-111111111111.png'),
  'A draft test''s file is not'
);

select * from finish();
rollback;
