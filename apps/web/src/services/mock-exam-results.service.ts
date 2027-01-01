// Results of mock tests with components. The database decides what may be seen and when; this
// module only calls it.

import { toErrorKey } from './auth-errors';
import { dateOrNull } from './database-dates';
import { getFamilyClient } from './family-client';
import {
  toMockAdminResults,
  toMockExamResult,
  toMockLeaderboard,
  toMockTakerAnswers,
} from './mock-exam-results-data';
import type {
  MockAdminResultsJson,
  MockExamResultJson,
  MockLeaderboardJson,
  MockTakerAnswersJson,
} from './mock-exam-results-data';
import { withFigureUrls } from './mock-figures.service';
import { attempt, fail, succeed } from './result';
import { getAdminClient, getTakerClient } from './staff-client';
import type {
  MockAdminResults,
  MockChildResultItem,
  MockExamResult,
  MockLeaderboard,
  MockTakerAnswers,
  Result,
} from './types';

export async function getMyMockExamResult(examId: string): Promise<Result<MockExamResult>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_result', { target: examId });
    if (error) return fail(toErrorKey(error));
    return succeed(toMockExamResult(data as unknown as MockExamResultJson));
  });
}

export async function getMyMockLeaderboard(examId: string): Promise<Result<MockLeaderboard>> {
  return attempt(async () => {
    const supabase = await getTakerClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_leaderboard', { target: examId });
    if (error) return fail(toErrorKey(error));
    return succeed(toMockLeaderboard(data as unknown as MockLeaderboardJson));
  });
}

// --- Parent --------------------------------------------------------------------------

export async function getChildMockLeaderboard(
  studentId: string,
  examId: string,
): Promise<Result<MockLeaderboard>> {
  return attempt(async () => {
    const supabase = await getFamilyClient('parent');
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_leaderboard', {
      target: examId,
      target_student: studentId,
    });
    if (error) return fail(toErrorKey(error));
    return succeed(toMockLeaderboard(data as unknown as MockLeaderboardJson));
  });
}

export async function listChildMockResults(
  studentId: string,
): Promise<Result<MockChildResultItem[]>> {
  return attempt(async () => {
    const supabase = await getFamilyClient('parent');
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('parent_mock_results', {
      target_student: studentId,
    });
    if (error) return fail(toErrorKey(error));
    return succeed(
      data.map(({ results_at, ...item }) => ({ ...item, resultsAt: dateOrNull(results_at) })),
    );
  });
}

export async function getChildMockResult(
  studentId: string,
  examId: string,
): Promise<Result<MockExamResult>> {
  return attempt(async () => {
    const supabase = await getFamilyClient('parent');
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('parent_mock_result', {
      target_student: studentId,
      target_exam: examId,
    });
    if (error) return fail(toErrorKey(error));
    return succeed(toMockExamResult(data as unknown as MockExamResultJson));
  });
}

// --- Admin --------------------------------------------------------------------------

export async function getMockExamResults(examId: string): Promise<Result<MockAdminResults>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_admin_results', { target: examId });
    if (error) return fail(toErrorKey(error));
    return succeed(toMockAdminResults(data as unknown as MockAdminResultsJson));
  });
}

/** One person's answers, for feedback. The database refuses everyone but an admin. */
export async function getMockTakerAnswers(
  examId: string,
  takerId: string,
): Promise<Result<MockTakerAnswers>> {
  return attempt(async () => {
    const supabase = await getAdminClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_exam_admin_answers', {
      target: examId,
      taker: takerId,
    });
    if (error) return fail(toErrorKey(error));
    const answers = toMockTakerAnswers(data as unknown as MockTakerAnswersJson);
    const components = await Promise.all(
      answers.components.map(async (component) => ({
        ...component,
        questions: await withFigureUrls(supabase, component.questions),
      })),
    );
    return succeed({ ...answers, components });
  });
}
