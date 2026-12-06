-- Mock test codes (docs/delivery/2026-12-03-mock-test-codes, ADR-0012 Amendment 5). Saurabh,
-- 3 Dec 2026: everyone signed in still sees every released mock test, but a test that needs a code
-- can only be opened past its instructions, started, answered or submitted by an account that has
-- used a code made for that test. One code unlocks one test for one account; there are no
-- exceptions (enrolled students and parents need one too); a code works until its test closes.
-- Also fixes L-6 for every test: a submit with no answer is refused, so a blank submit can no
-- longer reveal the answer key.
--
-- Existing tests don't need a code (they may be released, and released tests are frozen); new
-- tests do unless the admin turns it off before releasing.

-- ---------------------------------------------------------------------------
-- The switch
-- ---------------------------------------------------------------------------

-- Added with a constant false default (catalog only: no row is rewritten and no trigger fires, so
-- released tests keep working as before), then the default for new tests becomes true.
alter table public.mock_tests
  add column needs_code boolean not null default false;
alter table public.mock_tests
  alter column needs_code set default true;

comment on column public.mock_tests.needs_code is
  'True: takers must use a code made for this test before they can start it. Frozen once released. Tests made before 20261204100000 are false.';

grant insert (needs_code), update (needs_code) on public.mock_tests to authenticated;

-- Same body as 20261121100000 plus needs_code, which freezes with the title, instructions and pass
-- mark: changing it on a released test would lock out people part-way through, or open a paid test.
create or replace function private.check_mock_test()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_status text;
begin
  select t.status into current_status
  from public.mock_tests t
  where t.id = old.id
  for no key update;

  if coalesce(current_status, old.status) = 'released' then
    if tg_op = 'DELETE'
       or new.title is distinct from old.title
       or new.instructions is distinct from old.instructions
       or new.pass_mark is distinct from old.pass_mark
       or new.needs_code is distinct from old.needs_code then
      raise exception 'mock_released';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables (functions only, like the Test Night codes on feature/test-night)
-- ---------------------------------------------------------------------------

-- Plain text, so an admin can read and copy unused codes again. A used code keeps who used it; a
-- cancelled code can't be used. Deleting a draft test deletes its codes.
create table private.mock_test_codes (
  id           uuid primary key default gen_random_uuid(),
  test_id      uuid not null references public.mock_tests (id) on delete cascade,
  code         text not null unique
    constraint mock_test_codes_shape check (code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ2-9]{8}$'),
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  used_by      uuid references public.profiles (id) on delete set null,
  used_at      timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz,
  constraint mock_test_codes_used check (used_by is null or used_at is not null),
  constraint mock_test_codes_used_or_cancelled check (used_at is null or cancelled_at is null)
);

create index mock_test_codes_test_idx on private.mock_test_codes (test_id, created_at);
-- One code per account per test: a second code for a test already unlocked stays unused.
create unique index mock_test_codes_one_per_taker on private.mock_test_codes (test_id, used_by)
  where used_by is not null;

-- Only refused tries are written here; rows older than 15 minutes are trimmed on each try.
create table private.mock_test_code_tries (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  tried_at   timestamptz not null default clock_timestamp()
);

create index mock_test_code_tries_profile_idx on private.mock_test_code_tries (profile_id, tried_at);

comment on table private.mock_test_codes is
  'Single-use codes, one test each, in plain text so admins can copy them again. Functions only.';
comment on table private.mock_test_code_tries is
  'Refused code tries, for the per-account limit. Functions only.';

revoke all on private.mock_test_codes, private.mock_test_code_tries from public, anon, authenticated;
alter table private.mock_test_codes enable row level security;
alter table private.mock_test_code_tries enable row level security;

-- Audit actions: the list from 20261203100000 plus the three code actions.
alter table public.audit_log
  drop constraint audit_log_action_check,
  add constraint audit_log_action_check check (action in (
    'invite_sent', 'invite_resent', 'invite_cancelled',
    'role_changed', 'deactivated', 'reactivated',
    'two_step_reset', 'profile_edited_by_admin',
    'student_invited', 'parent_invited', 'parent_linked', 'parent_unlinked', 'consent_recorded',
    'account_activated', 'consent_changed',
    'sign_up_opened', 'sign_up_closed',
    'care_terms_accepted',
    'mock_codes_made', 'mock_code_used', 'mock_code_cancelled'));

-- ---------------------------------------------------------------------------
-- Private helpers
-- ---------------------------------------------------------------------------

-- 8 symbols of 5 bits each from 5 random bytes (as private.test_night_new_code on
-- feature/test-night). The alphabet leaves out I, O, 0 and 1, which are easy to misread.
create function private.mock_new_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea := extensions.gen_random_bytes(5);
  v bigint;
  result text := '';
begin
  v := (get_byte(b, 0)::bigint << 32) | (get_byte(b, 1)::bigint << 24) | (get_byte(b, 2)::bigint << 16)
     | (get_byte(b, 3)::bigint << 8) | get_byte(b, 4)::bigint;
  for i in 0..7 loop
    result := result || substr(alphabet, ((v >> (35 - 5 * i)) & 31)::int + 1, 1);
  end loop;
  return result;
end;
$$;

-- Whether the taker may go past the instructions: the test needs no code, or they used one for it.
create function private.mock_unlocked(target uuid, taker uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.mock_tests t where t.id = target and not t.needs_code)
      or exists (select 1 from private.mock_test_codes c where c.test_id = target and c.used_by = taker)
$$;

create function private.require_mock_unlocked(target uuid, taker uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.mock_unlocked(target, taker) then
    raise exception 'mock_locked';
  end if;
end;
$$;

revoke execute on function private.mock_new_code() from public, anon, authenticated;
revoke execute on function private.mock_unlocked(uuid, uuid) from public, anon, authenticated;
revoke execute on function private.require_mock_unlocked(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Admin functions
-- ---------------------------------------------------------------------------

-- Makes 1 to 200 new codes for a test that needs one and hasn't closed (a draft is fine, so codes
-- can be ready at release). Returns how many were made.
create function public.mock_make_codes(target uuid, how_many int)
returns int
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  test record;
  made int := 0;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if how_many is null or how_many < 1 or how_many > 200 then
    raise exception 'invalid_input';
  end if;

  select t.id, t.title, t.needs_code, (t.closes_at is not null and t.closes_at <= clock_timestamp()) as closed
  into test
  from public.mock_tests t
  where t.id = target
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if not test.needs_code then
    raise exception 'mock_no_code_needed';
  end if;
  if test.closed then
    raise exception 'mock_closed';
  end if;

  -- A clash with an existing code (1 in 2^40 per pair) just draws again.
  while made < how_many loop
    insert into private.mock_test_codes (test_id, code, created_by)
    values (target, private.mock_new_code(), auth.uid())
    on conflict (code) do nothing;
    if found then
      made := made + 1;
    end if;
  end loop;

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'mock_codes_made',
          jsonb_build_object('test_id', target, 'test_title', test.title, 'count', made));
  return made;
end;
$$;

-- Every code of a test, oldest first: Unused, Used (by whom, when) or Cancelled. The name is the
-- profile's, else the roster name (as mock_test_results), never the e-mail.
create function public.mock_test_codes(target uuid)
returns table (
  id           uuid,
  code         text,
  created_at   timestamptz,
  used_at      timestamptz,
  used_by_name text,
  cancelled_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  perform 1 from public.mock_tests t where t.id = target;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  return query
    select c.id, c.code, c.created_at, c.used_at,
           coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(s.full_name), '')),
           c.cancelled_at
    from private.mock_test_codes c
    left join public.profiles p on p.id = c.used_by
    left join public.students s on s.profile_id = p.id
    where c.test_id = target
    order by c.created_at, c.code;
end;
$$;

-- Cancels an unused code so nobody can use it. A used code can't be cancelled (mock_code_used).
create function public.mock_cancel_code(target uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  found_code record;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  select c.id, c.code, c.test_id, c.used_at, c.cancelled_at, t.title into found_code
  from private.mock_test_codes c
  join public.mock_tests t on t.id = c.test_id
  where c.id = target
  for update of c;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  if found_code.used_at is not null then
    raise exception 'mock_code_used';
  end if;
  if found_code.cancelled_at is not null then
    return;
  end if;

  update private.mock_test_codes c
  set cancelled_at = now(), cancelled_by = auth.uid()
  where c.id = found_code.id;

  insert into public.audit_log (actor_id, action, details)
  values (auth.uid(), 'mock_code_cancelled',
          jsonb_build_object('test_id', found_code.test_id, 'test_title', found_code.title,
                             'code', found_code.code));
end;
$$;

-- ---------------------------------------------------------------------------
-- Taker functions
-- ---------------------------------------------------------------------------

-- Uses a code for a released test. Never raises for a bad code: the reply says why, so the page
-- can say it, and the try counts towards the limit (10 refused tries per account per rolling 15
-- minutes; a try over the limit isn't checked or counted). Reasons: unknown, other_test, used,
-- cancelled, closed, too_many_tries. A test that needs no code, or that this account already
-- unlocked, replies unlocked without using the code.
create function public.mock_redeem_code(target uuid, code text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
  test record;
  recent_tries int;
  normalised text;
  found_code private.mock_test_codes%rowtype;
  reason text;
begin
  -- For share, like mock_start: a withdraw or close waits for this to finish.
  select t.id, t.title, t.needs_code, (t.closes_at is not null and t.closes_at <= clock_timestamp()) as closed
  into test
  from public.mock_tests t
  where t.id = target and t.status = 'released'
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  if private.mock_unlocked(target, me) then
    return jsonb_build_object('outcome', 'unlocked');
  end if;
  if test.closed then
    return jsonb_build_object('outcome', 'refused', 'reason', 'closed');
  end if;

  delete from private.mock_test_code_tries t
  where t.profile_id = me and t.tried_at < clock_timestamp() - interval '15 minutes';
  select count(*)::int into recent_tries from private.mock_test_code_tries t where t.profile_id = me;
  if recent_tries >= 10 then
    return jsonb_build_object('outcome', 'refused', 'reason', 'too_many_tries');
  end if;

  -- Case, spaces and dashes don't matter.
  normalised := upper(regexp_replace(coalesce(mock_redeem_code.code, ''), '[[:space:]-]', '', 'g'));
  select c.* into found_code from private.mock_test_codes c where c.code = normalised for update;
  reason := case
    when not found then 'unknown'
    when found_code.test_id <> target then 'other_test'
    when found_code.cancelled_at is not null then 'cancelled'
    when found_code.used_at is not null then 'used'
  end;
  if reason is not null then
    insert into private.mock_test_code_tries (profile_id) values (me);
    return jsonb_build_object('outcome', 'refused', 'reason', reason);
  end if;

  begin
    update private.mock_test_codes c
    set used_by = me, used_at = now()
    where c.id = found_code.id;
  exception when unique_violation then
    -- Another code for this test landed for this account in the meantime: it is already unlocked,
    -- and this code stays unused.
    return jsonb_build_object('outcome', 'unlocked');
  end;

  insert into public.audit_log (actor_id, action, target_id, details)
  values (me, 'mock_code_used', me,
          jsonb_build_object('test_id', target, 'test_title', test.title, 'code', found_code.code));
  return jsonb_build_object('outcome', 'unlocked');
end;
$$;

-- From 20261121100000, plus needs_code and unlocked per test. Visibility unchanged: everyone who
-- can take tests sees every released, open test, locked or not.
drop function public.mock_tests_for_me();

create function public.mock_tests_for_me()
returns table (
  id             uuid,
  title          text,
  question_count int,
  status         text,
  score          int,
  total          int,
  submitted_at   timestamptz,
  released_at    timestamptz,
  closes_at      timestamptz,
  subject        text,
  stream         text,
  year_levels    smallint[],
  any_year       boolean,
  percentage     int,
  passed         boolean,
  needs_code     boolean,
  unlocked       boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me uuid := private.require_mock_taker();
begin
  return query
    select t.id, t.title,
           (select count(*) from public.mock_test_questions q where q.test_id = t.id)::int,
           case when a.id is null then 'not_started'
                when a.submitted_at is null then 'in_progress'
                else 'submitted' end,
           a.score::int, a.total::int, a.submitted_at, t.released_at, t.closes_at,
           t.subject, t.stream, t.year_levels, t.any_year,
           private.mock_percentage(a.score::int, a.total::int),
           private.mock_passed(a.score::int, a.total::int, t.pass_mark::int),
           t.needs_code,
           not t.needs_code
             or exists (select 1 from private.mock_test_codes c where c.test_id = t.id and c.used_by = me)
    from public.mock_tests t
    left join public.mock_test_attempts a on a.test_id = t.id and a.profile_id = me
    where t.status = 'released'
      and (t.closes_at is null or t.closes_at > clock_timestamp() or a.submitted_at is not null)
    order by t.released_at desc, t.id;
end;
$$;

-- From 20261121100000, plus needs_code and locked. A locked test shows its instructions and
-- counts only: no questions come back before an attempt exists, and an attempt needs the code.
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

  if state = 'not_started' then
    questions := '[]'::jsonb;
  else
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'position', q.position,
        'prompt', q.prompt,
        'options', to_jsonb(q.options),
        'marks', q.marks,
        'selected_option', ans.selected_option
      ) || case when revealed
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

-- From 20261119100000, plus the code check after the test row is held.
create or replace function public.mock_start(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.require_mock_taker();
begin
  -- Held for share through the insert, so a concurrent mock_withdraw or close (for update) waits
  -- for us; a start that waited for a close re-checks the row and is refused.
  perform 1 from public.mock_tests t
  where t.id = target and t.status = 'released' and (t.closes_at is null or t.closes_at > clock_timestamp())
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  perform private.require_mock_unlocked(target, me);

  -- Idempotent: a double tap or a person who already submitted changes nothing.
  insert into public.mock_test_attempts (test_id, profile_id)
  values (target, me)
  on conflict (test_id, profile_id) do nothing;
end;
$$;

-- From 20261119100000, plus the code check after the test row is held.
create or replace function public.mock_save_answer(target_test uuid, target_question uuid, chosen_option int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me           uuid := private.require_mock_taker();
  attempt      record;
  option_count int;
begin
  -- Lock order everywhere: test row, then attempt row (as mock_start and mock_submit). Holding
  -- the test for share keeps mock_withdraw (for update) out until this save commits, and a save
  -- that waited for a withdraw sees the test is no longer released.
  perform 1 from public.mock_tests t
  where t.id = target_test and t.status = 'released' and (t.closes_at is null or t.closes_at > clock_timestamp())
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  perform private.require_mock_unlocked(target_test, me);

  -- Same lock as mock_submit, so a save can't land after a submit.
  select a.id, a.submitted_at into attempt
  from public.mock_test_attempts a
  where a.test_id = target_test and a.profile_id = me
  for update;
  if not found then
    raise exception 'mock_not_started';
  end if;
  if attempt.submitted_at is not null then
    raise exception 'already_submitted';
  end if;

  select cardinality(q.options) into option_count
  from public.mock_test_questions q
  where q.id = target_question and q.test_id = target_test;
  if not found then
    raise exception 'invalid_question';
  end if;
  if chosen_option is null or chosen_option < 0 or chosen_option >= option_count then
    raise exception 'invalid_option';
  end if;

  insert into public.mock_test_answers (attempt_id, question_id, selected_option)
  values (attempt.id, target_question, chosen_option)
  on conflict (attempt_id, question_id) do update set selected_option = excluded.selected_option;
end;
$$;

-- From 20261121100000, plus the code check and the L-6 fix: an attempt with no answer can't be
-- submitted (mock_no_answers), so nobody gets the answer key without trying the test. A repeat
-- submit still returns the stored result.
create or replace function public.mock_submit(target uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me         uuid := private.require_mock_taker();
  attempt    record;
  test_pass  int;
  new_total  int;
  new_score  int;
begin
  -- Test row first, for share, then the attempt (same order as mock_start and mock_save_answer).
  -- mock_withdraw holds the test for update between its submitted-check and its delete, so a
  -- submit can't commit in that gap; a submit that waited for a withdraw is refused here. Marks
  -- and the pass mark can't change while this share lock is held: a release needs the row for update.
  select t.pass_mark::int into test_pass from public.mock_tests t
  where t.id = target and t.status = 'released' and (t.closes_at is null or t.closes_at > clock_timestamp())
  for share;
  if not found then
    perform private.raise_mock_not_found();
  end if;
  perform private.require_mock_unlocked(target, me);

  select a.id, a.submitted_at, a.score, a.total into attempt
  from public.mock_test_attempts a
  where a.test_id = target and a.profile_id = me
  for update;
  if not found then
    raise exception 'mock_not_started';
  end if;

  -- Already submitted: return the stored result, change nothing.
  if attempt.submitted_at is not null then
    return jsonb_build_object(
      'score', attempt.score,
      'total', attempt.total,
      'percentage', private.mock_percentage(attempt.score::int, attempt.total::int),
      'passed', private.mock_passed(attempt.score::int, attempt.total::int, test_pass)
    );
  end if;

  if not exists (select 1 from public.mock_test_answers ans where ans.attempt_id = attempt.id) then
    raise exception 'mock_no_answers';
  end if;

  -- sum(smallint) is bigint: cast to int on the way in.
  select coalesce(sum(q.marks), 0)::int into new_total
  from public.mock_test_questions q where q.test_id = target;
  -- Unanswered questions add 0 marks.
  select coalesce(sum(q.marks), 0)::int into new_score
  from public.mock_test_answers ans
  join public.mock_test_questions q on q.id = ans.question_id
  where ans.attempt_id = attempt.id and ans.selected_option = q.correct_option;

  update public.mock_test_attempts
  set submitted_at = now(), score = new_score, total = new_total
  where id = attempt.id;

  return jsonb_build_object(
    'score', new_score,
    'total', new_total,
    'percentage', private.mock_percentage(new_score, new_total),
    'passed', private.mock_passed(new_score, new_total, test_pass)
  );
end;
$$;

-- From 20261121100000, plus the code each person used (null for a test that needs none).
drop function public.mock_test_results(uuid);

create function public.mock_test_results(target uuid)
returns table (
  attempt_id   uuid,
  taker_name   text,
  submitted_at timestamptz,
  score        int,
  total        int,
  percentage   int,
  passed       boolean,
  total_rows   bigint,
  code         text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  test_pass int;
begin
  if not private.is_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  select t.pass_mark::int into test_pass from public.mock_tests t where t.id = target;
  if not found then
    perform private.raise_mock_not_found();
  end if;

  -- Name (ruling L-8): the profile's name, else the roster name, else null. Never the e-mail. The
  -- code join can't repeat a row: one code per account per test (mock_test_codes_one_per_taker).
  return query
    select a.id,
           coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(s.full_name), '')),
           a.submitted_at, a.score::int, a.total::int,
           private.mock_percentage(a.score::int, a.total::int),
           private.mock_passed(a.score::int, a.total::int, test_pass),
           count(*) over (),
           c.code
    from public.mock_test_attempts a
    join public.profiles p on p.id = a.profile_id
    left join public.students s on s.profile_id = p.id
    left join private.mock_test_codes c on c.test_id = a.test_id and c.used_by = a.profile_id
    where a.test_id = target and a.submitted_at is not null
    order by a.submitted_at desc, a.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges: nobody, then authenticated (each function checks its own caller).
-- ---------------------------------------------------------------------------

revoke execute on function public.mock_make_codes(uuid, int) from public, anon, authenticated;
revoke execute on function public.mock_test_codes(uuid) from public, anon, authenticated;
revoke execute on function public.mock_cancel_code(uuid) from public, anon, authenticated;
revoke execute on function public.mock_redeem_code(uuid, text) from public, anon, authenticated;
revoke execute on function public.mock_tests_for_me() from public, anon, authenticated;
revoke execute on function public.mock_test_open(uuid) from public, anon, authenticated;
revoke execute on function public.mock_start(uuid) from public, anon, authenticated;
revoke execute on function public.mock_save_answer(uuid, uuid, int) from public, anon, authenticated;
revoke execute on function public.mock_submit(uuid) from public, anon, authenticated;
revoke execute on function public.mock_test_results(uuid) from public, anon, authenticated;

grant execute on function public.mock_make_codes(uuid, int) to authenticated;
grant execute on function public.mock_test_codes(uuid) to authenticated;
grant execute on function public.mock_cancel_code(uuid) to authenticated;
grant execute on function public.mock_redeem_code(uuid, text) to authenticated;
grant execute on function public.mock_tests_for_me() to authenticated;
grant execute on function public.mock_test_open(uuid) to authenticated;
grant execute on function public.mock_start(uuid) to authenticated;
grant execute on function public.mock_save_answer(uuid, uuid, int) to authenticated;
grant execute on function public.mock_submit(uuid) to authenticated;
grant execute on function public.mock_test_results(uuid) to authenticated;
