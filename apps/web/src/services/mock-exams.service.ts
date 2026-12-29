// Mock tests made of components (docs/delivery/2026-12-16-mock-test-components). Components reuse
// the single test's tables, so their questions are edited through mock-tests.service. The database
// is the gate: this module only calls it.

import { toErrorKey } from './auth-errors';
import { dateOrNull } from './database-dates';
import { removeMockFigures, withFigureUrls } from './mock-figures.service';
import {
  toMockComponentView,
  toMockExamListItem,
  toMockExamSummary,
  toMockExamView,
} from './mock-exams-data';
import type {
  MockComponentJson,
  MockExamListRow,
  MockExamOpenJson,
  MockExamSummaryRow,
} from './mock-exams-data';
import { toMockCode, toMockTagColumns, toMockTags } from './mock-tests-data';
import type { MockCodeRow } from './mock-tests-data';
import { attempt, fail, succeed } from './result';
import { getAdminClient, getTakerClient } from './staff-client';
import { getSupabase } from './supabase.client';
import type {
  MockCode,
  MockComponentInput,
  MockComponentView,
  MockExamDraftView,
  MockExamInput,
  MockExamListItem,
  MockExamSummary,
  MockExamView,
  MockPassage,
  MockTestStatus,
  Result,
} from './types';

// --- Admin --------------------------------------------------------------------------

export async function listMockExamsAdmin(): Promise<Result<MockExamSummary[]>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_exams_admin_list');
    if (error) return fail(toErrorKey(error));
    return succeed((data as MockExamSummaryRow[]).map(toMockExamSummary));
  });
}

export async function getMockExamForEdit(examId: string): Promise<Result<MockExamDraftView>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed');
    const exam = await supabase
      .from('mock_exams')
      .select(
        'id, title, instructions, status, opens_at, closes_at, results_at, open_ended, needs_code, subject, stream, year_levels, any_year',
      )
      .eq('id', examId)
      .maybeSingle();
    if (exam.error) return fail(toErrorKey(exam.error));
    if (!exam.data) return fail('notFound');

    const components = await supabase
      .from('mock_tests')
      .select(
        'id, title, instructions, time_limit_minutes, weight, pass_mark, mock_test_questions(count)',
      )
      .eq('exam_id', examId)
      .order('position');
    if (components.error) return fail(toErrorKey(components.error));

    return succeed({
      id: exam.data.id,
      title: exam.data.title,
      instructions: exam.data.instructions,
      status: exam.data.status as MockTestStatus,
      opensAt: exam.data.opens_at,
      closesAt: dateOrNull(exam.data.closes_at),
      resultsAt: dateOrNull(exam.data.results_at),
      openEnded: exam.data.open_ended,
      needsCode: exam.data.needs_code,
      tags: toMockTags(exam.data),
      components: components.data.map((row) => ({
        id: row.id,
        title: row.title,
        instructions: row.instructions,
        timeLimitMinutes: row.time_limit_minutes,
        weight: row.weight ?? 0,
        passMark: row.pass_mark,
        questionCount: row.mock_test_questions[0]?.count ?? 0,
      })),
    });
  });
}

function examColumns(input: MockExamInput) {
  return {
    title: input.title.trim(),
    instructions: input.instructions.trim(),
    opens_at: input.opensAt,
    closes_at: input.closesAt,
    results_at: input.resultsAt,
    needs_code: input.needsCode,
    ...toMockTagColumns(input.tags),
  };
}

export async function createMockExam(input: MockExamInput): Promise<Result<{ id: string }>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_exams')
      .insert(examColumns(input))
      .select('id')
      .single();
    if (error) return fail(toErrorKey(error));
    return succeed({ id: data.id });
  });
}

type ExamColumns = Partial<ReturnType<typeof examColumns> & { show_component_scores: boolean }>;

async function writeMockExam(examId: string, columns: ExamColumns): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_exams')
      .update(columns)
      .eq('id', examId)
      .select('id')
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    return data ? succeed() : fail('notAllowed');
  });
}

/** Drafts only: everything can change. */
export async function updateMockExam(examId: string, input: MockExamInput): Promise<Result> {
  return writeMockExam(examId, examColumns(input));
}

/**
 * The dates of a released exam. Only the ones given are written: sending an unchanged opening or
 * closing time back would lose its seconds and be refused as a change.
 */
export async function updateMockExamDates(
  examId: string,
  dates: { opensAt?: string | null; closesAt?: string | null; resultsAt?: string | null },
): Promise<Result> {
  const columns = {
    ...(dates.opensAt !== undefined && { opens_at: dates.opensAt }),
    ...(dates.closesAt !== undefined && { closes_at: dates.closesAt }),
    ...(dates.resultsAt !== undefined && { results_at: dates.resultsAt }),
  };
  // Save with nothing changed: an empty update would read as refused.
  return Object.keys(columns).length === 0 ? succeed() : writeMockExam(examId, columns);
}

/** Drafts only. The components go with it; their figure files are removed afterwards. */
export async function deleteMockExam(examId: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const figures = await supabase
      .from('mock_test_questions')
      .select('figure_path, mock_tests!inner(exam_id)')
      .eq('mock_tests.exam_id', examId)
      .not('figure_path', 'is', null);
    if (figures.error) return fail(toErrorKey(figures.error));
    const { data, error } = await supabase
      .from('mock_exams')
      .delete()
      .eq('id', examId)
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

export async function addMockComponent(examId: string, input: MockComponentInput): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { error } = await supabase.rpc('mock_exam_add_component', {
      target: examId,
      name: input.title,
      instructions: input.instructions.trim(),
      minutes: input.timeLimitMinutes,
      weighting: input.weight,
      pass: input.passMark ?? undefined,
    });
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

export async function updateMockComponent(
  componentId: string,
  input: MockComponentInput,
): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('mock_tests')
      .update({
        title: input.title.trim(),
        instructions: input.instructions.trim(),
        time_limit_minutes: input.timeLimitMinutes,
        weight: input.weight,
        pass_mark: input.passMark,
      })
      .eq('id', componentId)
      .select('id')
      .maybeSingle();
    if (error) return fail(toErrorKey(error));
    return data ? succeed() : fail('notAllowed');
  });
}

async function examAction(
  call: (supabase: Awaited<ReturnType<typeof getSupabase>>) => PromiseLike<{ error: unknown }>,
): Promise<Result> {
  return attempt(async () => {
    const { error } = await call(await getSupabase());
    return error ? fail(toErrorKey(error)) : succeed();
  });
}

export function moveMockComponent(componentId: string, step: -1 | 1): Promise<Result> {
  return examAction((supabase) =>
    supabase.rpc('mock_exam_move_component', { target: componentId, step }),
  );
}

export function splitMockWeights(examId: string): Promise<Result> {
  return examAction((supabase) => supabase.rpc('mock_exam_split_weights', { target: examId }));
}

export function releaseMockExam(examId: string): Promise<Result> {
  return examAction((supabase) => supabase.rpc('mock_exam_release', { target: examId }));
}

export function withdrawMockExam(examId: string): Promise<Result> {
  return examAction((supabase) => supabase.rpc('mock_exam_withdraw', { target: examId }));
}

export async function listMockExamCodes(examId: string): Promise<Result<MockCode[]>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_codes', { target: examId });
    if (error) return fail(toErrorKey(error));
    return succeed((data as MockCodeRow[]).map(toMockCode));
  });
}

export async function makeMockExamCodes(examId: string, count: number): Promise<Result<number>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('mock_exam_make_codes', {
      target: examId,
      how_many: count,
    });
    return error ? fail(toErrorKey(error)) : succeed(data);
  });
}

// --- Takers --------------------------------------------------------------------------

export async function listMyMockExams(): Promise<Result<MockExamListItem[]>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exams_for_me');
    if (error) return fail(toErrorKey(error));
    return succeed((data as MockExamListRow[]).map(toMockExamListItem));
  });
}

export async function getMyMockExam(examId: string): Promise<Result<MockExamView>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_open', { target: examId });
    if (error) return fail(toErrorKey(error));
    return succeed(toMockExamView(data as unknown as MockExamOpenJson, Date.now()));
  });
}

// The database says why a code was refused rather than raising, so the page can say it.
const CODE_REFUSALS = {
  unknown: 'mockCodeUnknown',
  other_test: 'mockCodeOtherTest',
  used: 'mockCodeTaken',
  cancelled: 'mockCodeCancelled',
  closed: 'mockClosed',
  too_many_tries: 'mockCodeTooManyTries',
} as const;

export async function redeemMockExamCode(examId: string, code: string): Promise<Result> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('mock_redeem_exam_code', { target: examId, code });
    if (error) return fail(toErrorKey(error));
    const reply = data as { outcome: string; reason?: keyof typeof CODE_REFUSALS };
    if (reply.outcome === 'unlocked') return succeed();
    return fail(CODE_REFUSALS[reply.reason ?? 'unknown']);
  });
}

export function startMockComponent(componentId: string): Promise<Result> {
  return examAction((supabase) => supabase.rpc('mock_component_start', { target: componentId }));
}

export async function getMyMockComponent(componentId: string): Promise<Result<MockComponentView>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_component_open', { target: componentId });
    if (error) return fail(toErrorKey(error));
    const view = toMockComponentView(data as unknown as MockComponentJson);
    return succeed({ ...view, questions: await withFigureUrls(supabase, view.questions) });
  });
}

export async function getMockComponentPassages(
  componentId: string,
): Promise<Result<MockPassage[]>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_component_passages', { target: componentId });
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

export function saveMockComponentAnswer(
  componentId: string,
  questionId: string,
  option: number,
): Promise<Result> {
  return examAction((supabase) =>
    supabase.rpc('mock_component_save_answer', {
      target_test: componentId,
      target_question: questionId,
      chosen_option: option,
    }),
  );
}

export function saveMockComponentText(
  componentId: string,
  questionId: string,
  text: string,
): Promise<Result> {
  return examAction((supabase) =>
    supabase.rpc('mock_component_save_text', {
      target_test: componentId,
      target_question: questionId,
      response: text,
    }),
  );
}

/** Hands one component in. It returns nothing about how it went. */
export function submitMockComponent(componentId: string): Promise<Result> {
  return examAction((supabase) => supabase.rpc('mock_component_submit', { target: componentId }));
}

/** Whether takers and parents see component scores. Can change at any time. */
export function showMockComponentScores(examId: string, shown: boolean): Promise<Result> {
  return writeMockExam(examId, { show_component_scores: shown });
}
