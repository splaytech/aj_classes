// Mock tests (docs/delivery/2026-11-17-mock-tests). Admins write them as drafts and release them;
// students, parents and signed-up users take them once. The database is the gate: this module
// only calls it and names the problem when it refuses (design §3).

import { toErrorKey } from './auth-errors';
import { removeMockFigures, uploadMockFigure, withFigureUrls } from './mock-figures.service';
import {
  MOCK_QUESTION_COLUMNS,
  toMockAdminQuestion,
  toMockCode,
  toMockResultRow,
  toMockTagColumns,
  toMockTags,
  toMockTestListItem,
  toMockTestSummary,
  toMockTestView,
} from './mock-tests-data';
import type {
  MockCodeRow,
  MockListRow,
  MockOpenJson,
  MockQuestionRow,
  MockResultRowJson,
  MockSummaryRow,
} from './mock-tests-data';
import { attempt, fail, succeed } from './result';
import { getAdminClient, getTakerClient } from './staff-client';
import { getSupabase } from './supabase.client';
import type {
  ErrorKey,
  MockCode,
  MockCover,
  MockPassage,
  MockQuestionInput,
  MockResult,
  MockTags,
  MockTestDraftView,
  MockTestInput,
  MockTestListItem,
  MockTestResultsView,
  MockTestStatus,
  MockTestSummary,
  MockTestView,
  Result,
} from './types';

// --- Admin --------------------------------------------------------------------------

export async function listMockTestsAdmin(): Promise<Result<MockTestSummary[]>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_tests_admin_list');
    if (error) return fail(toErrorKey(error));
    return succeed((data as MockSummaryRow[]).map(toMockTestSummary));
  });
}

/**
 * Who submitted a test and what they scored (admin only). The header read tells an unknown test
 * from an empty one; the function refuses anyone but an admin at aal2.
 */
export async function getMockTestResults(testId: string): Promise<Result<MockTestResultsView>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const test = await supabase
      .from('mock_tests')
      .select('id, title, status, closes_at, pass_mark')
      .eq('id', testId)
      .maybeSingle();
    if (test.error) return fail(toErrorKey(test.error));
    if (!test.data) return fail('notFound');

    const { data, error } = await supabase.rpc('mock_test_results', { target: testId });
    if (error) return fail(toErrorKey(error));
    const rows = data as MockResultRowJson[];

    return succeed({
      testId: test.data.id,
      title: test.data.title,
      status: test.data.status as MockTestStatus,
      closesAt: test.data.closes_at,
      passMark: test.data.pass_mark,
      rows: rows.map(toMockResultRow),
      totalRows: rows[0]?.total_rows ?? 0,
    });
  });
}

/** The test and its questions, with the correct options. Only admins get rows (RLS). */
export async function getMockTestForEdit(testId: string): Promise<Result<MockTestDraftView>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const test = await supabase
      .from('mock_tests')
      .select(
        'id, title, instructions, status, closes_at, pass_mark, time_limit_minutes, needs_code, subject, stream, year_levels, any_year',
      )
      .eq('id', testId)
      .maybeSingle();
    if (test.error) return fail(toErrorKey(test.error));
    // No row is either no such test or not an admin (RLS): notFound's text covers both, neutrally.
    if (!test.data) return fail('notFound');

    const questions = await supabase
      .from('mock_test_questions')
      .select(MOCK_QUESTION_COLUMNS)
      .eq('test_id', testId)
      .order('position');
    if (questions.error) return fail(toErrorKey(questions.error));

    return succeed({
      id: test.data.id,
      title: test.data.title,
      instructions: test.data.instructions,
      status: test.data.status as MockTestStatus,
      closesAt: test.data.closes_at,
      passMark: test.data.pass_mark,
      timeLimitMinutes: test.data.time_limit_minutes,
      tags: toMockTags(test.data),
      needsCode: test.data.needs_code,
      questions: await withFigureUrls(
        supabase,
        (questions.data as MockQuestionRow[]).map(toMockAdminQuestion),
      ),
    });
  });
}

export async function createMockTest(input: MockTestInput): Promise<Result<{ id: string }>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_tests')
      .insert({
        title: input.title.trim(),
        instructions: input.instructions.trim(),
        pass_mark: input.passMark,
        time_limit_minutes: input.timeLimitMinutes,
        needs_code: input.needsCode,
        ...toMockTagColumns(input.tags),
      })
      .select('id')
      .single();
    if (error) return fail(toErrorKey(error));
    return succeed({ id: data.id });
  });
}

export async function updateMockTest(testId: string, input: MockTestInput): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_tests')
      .update({
        title: input.title.trim(),
        instructions: input.instructions.trim(),
        pass_mark: input.passMark,
        time_limit_minutes: input.timeLimitMinutes,
        needs_code: input.needsCode,
        ...toMockTagColumns(input.tags),
      })
      .eq('id', testId)
      .select('id')
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    return data ? succeed() : fail('notAllowed');
  });
}

/**
 * Saves only the four tag columns, so it works on a released or closed test too (AC 15): its title
 * and instructions stay frozen. The database refuses a value off the lists and clearing a set tag
 * on a released test.
 */
export async function updateMockTestTags(testId: string, tags: MockTags): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_tests')
      .update(toMockTagColumns(tags))
      .eq('id', testId)
      .select('id')
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    return data ? succeed() : fail('notAllowed');
  });
}

/** Drafts only: the database refuses a released test. */
export async function deleteMockTest(testId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    // Read first: the questions, and with them the paths, go when the test goes.
    const figures = await supabase
      .from('mock_test_questions')
      .select('figure_path')
      .eq('test_id', testId)
      .not('figure_path', 'is', null);
    if (figures.error) return fail(toErrorKey(figures.error));
    const { data, error } = await supabase
      .from('mock_tests')
      .delete()
      .eq('id', testId)
      .select('id')
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    if (!data) return fail('notAllowed');
    await removeMockFigures(
      supabase,
      figures.data.map((row) => row.figure_path as string),
    );
    return succeed();
  });
}

/** `closesAt` (ISO) is when it closes for takers; null never closes. It must be in the future. */
export async function releaseMockTest(testId: string, closesAt: string | null): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_release', {
      target: testId,
      closes: closesAt ?? undefined, // left out: the database default, never closes
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** Sets, changes or (with null) clears the closing time of a released test, open or closed. */
export async function setMockTestClosing(testId: string, closesAt: string | null): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_set_closing', {
      target: testId,
      // The generated types can't say that a timestamptz argument accepts null; null clears it.
      closes: closesAt as string,
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** Closes a released test for takers straight away, even when people have submitted it. */
export async function closeMockTestNow(testId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_close_now', { target: testId });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** Back to draft; the database refuses once anyone has submitted (in-progress attempts are deleted). */
export async function withdrawMockTest(testId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_withdraw', { target: testId });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** Errors that mean the database turned the write down, so nothing was saved. */
const REFUSALS: ErrorKey[] = [
  'invalidInput',
  'mockReleased',
  'mockTooManyQuestions',
  'notAllowed',
  'notFound',
];

/**
 * Adds a question (it goes last) or updates one. A new figure is uploaded first; if the database
 * then refuses the question, that file is removed again, and a replaced one goes only on success.
 */
export async function saveMockQuestion(input: MockQuestionInput): Promise<Result> {
  const written = input.kind === 'written';
  if (!written && input.correctOption === null) return fail('invalidInput');
  const columns = {
    prompt: input.prompt.trim(),
    options: written ? null : input.options.map((option) => option.trim()),
    correct_option: written ? null : input.correctOption,
    explanation: input.explanation.trim(),
    marks: input.marks,
    // Sent only for a component: a single test's questions stay exactly as they were.
    ...(input.kind && {
      kind: input.kind,
      word_limit: written ? (input.wordLimit ?? null) : null,
      marking_notes: written ? (input.markingNotes?.trim() ?? '') : '',
    }),
  };
  const { figureChange } = input;

  return attempt(async () => {
    const supabase = await getSupabase();
    if (figureChange === undefined) return writeMockQuestion(supabase, input, columns);

    let newPath: string | null = null;
    if (figureChange) {
      newPath = await uploadMockFigure(supabase, input.testId, figureChange);
      if (!newPath) return fail('figureNotSaved');
    }
    const saved = await writeMockQuestion(supabase, input, { ...columns, figure_path: newPath });
    if (saved.ok) await removeMockFigures(supabase, [input.figurePath]);
    // Only a clear refusal proves the question didn't save. After a lost connection or a gateway
    // error it may have, and its file must stay.
    else if (REFUSALS.includes(saved.error)) await removeMockFigures(supabase, [newPath]);
    return saved;
  });
}

async function writeMockQuestion(
  supabase: Awaited<ReturnType<typeof getSupabase>>,
  input: MockQuestionInput,
  columns: {
    prompt: string;
    options: string[] | null;
    correct_option: number | null;
    explanation: string;
    marks: number;
    kind?: string;
    word_limit?: number | null;
    marking_notes?: string;
    figure_path?: string | null;
  },
): Promise<Result> {
  const { data, error } = input.id
    ? await supabase
        .from('mock_test_questions')
        .update(columns)
        .eq('id', input.id)
        .select('id')
        .maybeSingle()
    : await supabase
        .from('mock_test_questions')
        .insert({ test_id: input.testId, ...columns })
        .select('id')
        .maybeSingle();
  if (error) return fail(toErrorKey(error));
  return data ? succeed() : fail('notAllowed');
}

export async function deleteMockQuestion(questionId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_test_questions')
      .delete()
      .eq('id', questionId)
      .select('id, figure_path')
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    if (!data) return fail('notAllowed');
    await removeMockFigures(supabase, [data.figure_path]);
    return succeed();
  });
}

/** Swaps a question with the one above (-1) or below (+1). */
export async function moveMockQuestion(questionId: string, step: -1 | 1): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_move_question', { target: questionId, step });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

// --- Codes (docs/delivery/2026-12-03-mock-test-codes) ------------------------------------

/** Every code of a test, oldest first (admin only). */
export async function listMockCodes(testId: string): Promise<Result<MockCode[]>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_test_codes', { target: testId });
    if (error) return fail(toErrorKey(error));
    return succeed((data as MockCodeRow[]).map(toMockCode));
  });
}

/** Makes 1 to 200 new codes for a test that needs one and hasn't closed. */
export async function makeMockCodes(testId: string, count: number): Promise<Result<number>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('mock_make_codes', {
      target: testId,
      how_many: count,
    });
    return error ? fail(toErrorKey(error)) : succeed(data);
  });
}

/** Cancels an unused code; the database refuses a used one. */
export async function cancelMockCode(codeId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_cancel_code', { target: codeId });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

// The database says why a code was refused rather than raising, so the page can say it.
const CODE_REFUSALS: Record<string, ErrorKey> = {
  unknown: 'mockCodeUnknown',
  other_test: 'mockCodeOtherTest',
  used: 'mockCodeTaken',
  cancelled: 'mockCodeCancelled',
  closed: 'mockClosed',
  too_many_tries: 'mockCodeTooManyTries',
};

/** Uses a code to unlock a test for this person. Case, spaces and dashes don't matter. */
export async function redeemMockCode(testId: string, code: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('mock_redeem_code', { target: testId, code });
    if (error) return fail(toErrorKey(error));
    const reply = data as { outcome: string; reason?: string };
    if (reply.outcome === 'unlocked') return succeed();
    return fail(CODE_REFUSALS[reply.reason ?? ''] ?? 'mockCodeUnknown');
  });
}

// --- Takers: students, parents and signed-up users --------------------------------------

export async function listMyMockTests(): Promise<Result<MockTestListItem[]>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_tests_for_me');
    if (error) return fail(toErrorKey(error));
    return succeed((data as MockListRow[]).map(toMockTestListItem));
  });
}

/** The answer keys are in the reply only after the person has submitted. */
export async function getMyMockTest(testId: string): Promise<Result<MockTestView>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_test_open', { target: testId });
    if (error) return fail(toErrorKey(error));
    const view = toMockTestView(data as unknown as MockOpenJson);
    return succeed({ ...view, questions: await withFigureUrls(supabase, view.questions) });
  });
}

export async function getMockCover(testId: string): Promise<Result<MockCover>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_test_cover', { target: testId });
    if (error) return fail(toErrorKey(error));
    const texts = await supabase.rpc('mock_test_text_count', { target: testId });
    const cover = data as {
      time_limit_minutes: number | null;
      seconds_left: number | null;
      figure_questions: number;
      option_count: number | null;
    };
    return succeed({
      timeLimitMinutes: cover.time_limit_minutes,
      secondsLeft: cover.seconds_left,
      figureQuestions: cover.figure_questions,
      optionCount: cover.option_count,
      textCount: texts.error ? 0 : (texts.data as number),
    });
  });
}

/** The reading texts of a test the caller has started. */
export async function getMockPassages(testId: string): Promise<Result<MockPassage[]>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_test_passages', { target: testId });
    if (error) return fail(toErrorKey(error));
    type Row = Omit<MockPassage, 'questionIds'> & { question_ids: string[] | null };
    return succeed(
      (data as unknown as Row[]).map(({ question_ids, ...passage }) => ({
        ...passage,
        questionIds: question_ids ?? [],
      })),
    );
  });
}

export async function startMockTest(testId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_start', { target: testId });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** Saves one chosen option while the mock test isn't submitted yet (autosave). */
export async function saveMockAnswer(
  testId: string,
  questionId: string,
  option: number,
): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_save_answer', {
      target_test: testId,
      target_question: questionId,
      chosen_option: option,
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

/** Hands the mock test in. Questions left blank count as incorrect. */
export async function submitMockTest(testId: string): Promise<Result<MockResult>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('mock_submit', { target: testId });
    if (error) return fail(toErrorKey(error));
    return succeed(data as unknown as MockResult);
  });
}
