// Turns the rows and JSON of the exam functions (20261216100000) into app types.

import { dateOrNull, isNever } from './database-dates';
import { toMockTags, toMockTestView } from './mock-tests-data';
import type { MockOpenJson, MockTagRow } from './mock-tests-data';
import type {
  MockComponentView,
  MockExamListItem,
  MockExamPhase,
  MockExamSummary,
  MockExamView,
  MockTakeStatus,
  MockTestStatus,
} from './types';

export type MockExamSummaryRow = {
  id: string;
  title: string;
  status: MockTestStatus;
  opens_at: string | null;
  closes_at: string | null;
  results_at: string | null;
  component_count: number;
  question_count: number;
  taker_count: number;
};

export type MockExamListRow = MockTagRow & {
  id: string;
  title: string;
  opens_at: string;
  closes_at: string;
  needs_code: boolean;
  unlocked: boolean;
  component_count: number;
  done_count: number;
  running: boolean;
  results_at: string;
  results_ready: boolean;
};

export type MockExamOpenJson = {
  id: string;
  title: string;
  instructions: string;
  opens_at: string;
  closes_at: string;
  results_at: string;
  results_ready: boolean;
  phase: MockExamPhase;
  seconds_to_close: number | null;
  locked: boolean;
  tags: MockTagRow;
  components: {
    id: string;
    title: string;
    time_limit_minutes: number;
    question_count: number;
    status: MockTakeStatus;
  }[];
};

export type MockComponentJson = Pick<
  MockOpenJson,
  | 'id'
  | 'title'
  | 'instructions'
  | 'status'
  | 'question_count'
  | 'total_marks'
  | 'closes_at'
  | 'questions'
> & { exam_id: string; seconds_left: number | null };

export function toMockExamSummary(row: MockExamSummaryRow): MockExamSummary {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    opensAt: row.opens_at,
    closesAt: dateOrNull(row.closes_at),
    resultsAt: dateOrNull(row.results_at),
    neverCloses: isNever(row.closes_at),
    componentCount: row.component_count,
    questionCount: row.question_count,
    takerCount: row.taker_count,
  };
}

export function toMockExamListItem(row: MockExamListRow): MockExamListItem {
  return {
    id: row.id,
    title: row.title,
    opensAt: row.opens_at,
    closesAt: dateOrNull(row.closes_at),
    needsCode: row.needs_code,
    unlocked: row.unlocked,
    componentCount: row.component_count,
    doneCount: row.done_count,
    running: row.running,
    resultsAt: dateOrNull(row.results_at),
    resultsReady: row.results_ready,
    tags: toMockTags(row),
  };
}

export function toMockExamView(json: MockExamOpenJson, receivedAt: number): MockExamView {
  return {
    id: json.id,
    title: json.title,
    instructions: json.instructions,
    opensAt: json.opens_at,
    closesAt: dateOrNull(json.closes_at),
    resultsAt: dateOrNull(json.results_at),
    resultsReady: json.results_ready,
    phase: json.phase,
    secondsToClose: json.seconds_to_close,
    receivedAt,
    locked: json.locked,
    tags: toMockTags(json.tags),
    components: json.components.map((component) => ({
      id: component.id,
      title: component.title,
      timeLimitMinutes: component.time_limit_minutes,
      questionCount: component.question_count,
      status: component.status,
    })),
  };
}

/** A component's paper in the single test's shape; the parts a component never has are empty. */
export function toMockComponentView(json: MockComponentJson): MockComponentView {
  const view = toMockTestView({
    ...json,
    closes_at: dateOrNull(json.closes_at),
    pass_mark: null,
    score: null,
    total: null,
    percentage: null,
    passed: null,
    percentile: null,
    needs_code: false,
    locked: false,
    answers_held: false,
    tags: { subject: null, stream: null, year_levels: [], any_year: false },
  });
  return { ...view, examId: json.exam_id, secondsLeft: json.seconds_left };
}
