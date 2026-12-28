// Rules for mock tests made of components that the pages show before the database checks them.

import {
  MOCK_EXAM_LIMITS,
  MOCK_EXAM_RESULT,
  MOCK_EXAM_TIME,
  MOCK_EXAM_VALIDATION,
  MOCK_EXAM_EDIT,
  MOCK_TEST_LIMITS,
  MOCK_WRITTEN_ANSWER,
} from '@/constants';
import type { MockExamDraftView, MockExamView } from '@/services';

import { formatMelbourne } from './melbourne-time';
import { validatePassMarkText, wholeNumberFromText } from './mock-tests';

export type MockComponentErrors = Partial<
  Record<'name' | 'instructions' | 'time' | 'weight' | 'passMark', string>
>;

function inRange(text: string, min: number, max: number): boolean {
  const value = wholeNumberFromText(text);
  return Number.isInteger(value) && value >= min && value <= max;
}

export function validateMockComponent(input: {
  name: string;
  timeText: string;
  weightText: string;
  passMarkText: string;
}): MockComponentErrors {
  const errors: MockComponentErrors = {};
  const name = input.name.trim();
  if (name.length < MOCK_TEST_LIMITS.titleMin || name.length > MOCK_TEST_LIMITS.titleMax) {
    errors.name = MOCK_EXAM_VALIDATION.name;
  }
  if (!inRange(input.timeText, MOCK_TEST_LIMITS.timeLimitMin, MOCK_TEST_LIMITS.timeLimitMax)) {
    errors.time = MOCK_EXAM_VALIDATION.time;
  }
  if (!inRange(input.weightText, MOCK_EXAM_LIMITS.weightMin, MOCK_EXAM_LIMITS.weightMax)) {
    errors.weight = MOCK_EXAM_VALIDATION.weight;
  }
  const passMark = validatePassMarkText(input.passMarkText);
  if (passMark) errors.passMark = passMark;
  return errors;
}

export function totalWeight(components: { weight: number }[]): number {
  return components.reduce((total, component) => total + component.weight, 0);
}

/** Why the draft can't be released yet, in the order an admin would fix it. */
export function releaseBlockers(exam: MockExamDraftView, now: Date): string[] {
  const { blockers } = MOCK_EXAM_EDIT;
  const found: string[] = [];
  const { opensAt, closesAt, resultsAt, openEnded, components } = exam;
  if (openEnded && !opensAt) {
    found.push(blockers.opening);
  } else if (openEnded && !closesAt) {
    // Nothing else to check: it stays open.
  } else if (!opensAt || !closesAt || (!resultsAt && !openEnded)) {
    found.push(blockers.dates);
  } else if (
    new Date(opensAt) >= new Date(closesAt) ||
    (resultsAt && new Date(resultsAt) < new Date(closesAt))
  ) {
    found.push(blockers.dateOrder);
  } else if (new Date(closesAt) <= now) {
    found.push(blockers.closesPast);
  }
  if (components.length === 0) return [...found, blockers.noComponents];

  const empty = components.filter((component) => component.questionCount === 0);
  if (empty.length > 0) {
    found.push(blockers.noQuestions(empty.map((component) => component.title).join(', ')));
  }
  const total = totalWeight(components);
  if (total !== MOCK_EXAM_LIMITS.weightTotal) found.push(blockers.weights(total));
  return found;
}

/**
 * Whole minutes left before closing when that is less than the component's time limit, else null:
 * the person is warned before they start. Null too when there is no closing date.
 */
export function shortMinutes(
  exam: Pick<MockExamView, 'secondsToClose' | 'receivedAt'>,
  timeLimitMinutes: number,
  now: number = Date.now(),
): number | null {
  if (exam.secondsToClose === null) return null;
  const left = exam.secondsToClose - (now - exam.receivedAt) / 1000;
  return left < timeLimitMinutes * 60 ? Math.max(1, Math.floor(left / 60)) : null;
}

/** An untagged mock test shows takers no tag line, rather than three "Not set"s. */
export function hasAnyTag(tags: MockExamView['tags']): boolean {
  return Boolean(tags.subject || tags.stream || tags.anyYear || tags.yearLevels.length > 0);
}

/** The component whose timer is running, if any: no other one can start. */
export function runningComponent(exam: Pick<MockExamView, 'components'>) {
  return exam.components.find((component) => component.status === 'in_progress') ?? null;
}

/** What to say while there is no result: when it is due, or that it is being marked. The database
 * only holds results back past their date while something is unmarked. No date: they come when the
 * person has finished. */
export function pendingResultsText(resultsAt: string | null, now: Date, withZone = false): string {
  if (!resultsAt) return MOCK_EXAM_RESULT.dueWhenFinished;
  if (new Date(resultsAt) <= now) return MOCK_WRITTEN_ANSWER.beingMarked;
  const due = MOCK_EXAM_RESULT.due(formatMelbourne(resultsAt));
  return withZone ? MOCK_EXAM_TIME.inZone(due) : due;
}
