// Marking written answers of mock tests (docs/delivery/2026-12-16-mock-test-components): tutors
// and admins with two-step sign-in. The database checks that; this module only calls it, and never
// asks who wrote an answer.

import { toErrorKey } from './auth-errors';
import { toMockMarkingExam, toMockMarkingSheet } from './mock-marking-data';
import type { MockMarkingExamJson, MockMarkingSheetJson } from './mock-marking-data';
import { withFigureUrls } from './mock-figures.service';
import { attempt, fail, succeed } from './result';
import { getStaffClient } from './staff-client';
import { getSupabase } from './supabase.client';
import type { MockMarkInput, MockMarkingExam, MockMarkingSheet, Result } from './types';

export async function getMockMarkingQueue(): Promise<Result<MockMarkingExam[]>> {
  return attempt(async () => {
    const supabase = await getStaffClient();
    if (!supabase) return fail('notAllowed'); // the layout shows the refusal; no request goes out
    const { data, error } = await supabase.rpc('mock_marking_queue');
    if (error) return fail(toErrorKey(error));
    return succeed((data as unknown as MockMarkingExamJson[]).map(toMockMarkingExam));
  });
}

export async function getMockMarkingSheet(componentId: string): Promise<Result<MockMarkingSheet>> {
  return attempt(async () => {
    const supabase = await getStaffClient();
    if (!supabase) return fail('notAllowed');
    const { data, error } = await supabase.rpc('mock_marking_answers', { target: componentId });
    if (error) return fail(toErrorKey(error));
    const sheet = toMockMarkingSheet(data as unknown as MockMarkingSheetJson);
    return succeed({ ...sheet, questions: await withFigureUrls(supabase, sheet.questions) });
  });
}

/** Returns when the mark was saved, which the next change to it must send back. */
export async function saveMockMark(input: MockMarkInput): Promise<Result<string>> {
  return attempt(async () => {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc('mock_save_mark', {
      target_attempt: input.attemptId,
      target_question: input.questionId,
      awarded: input.marks,
      feedback: input.comment,
      seen: input.seenMarkedAt ?? undefined,
    });
    return error ? fail(toErrorKey(error)) : succeed(data);
  });
}
