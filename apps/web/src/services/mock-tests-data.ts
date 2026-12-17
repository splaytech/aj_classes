// Turns the mock test functions' rows and JSON into app types (docs/delivery/2026-11-17-mock-tests,
// design §3). The taker JSON only has correct_option and explanation after the person submitted,
// so the mapper copies them only when they are there.

import type {
  MockAdminQuestion,
  MockCode,
  MockResultRow,
  MockTags,
  MockTakeQuestion,
  MockTakeStatus,
  MockTestListItem,
  MockTestStatus,
  MockTestSummary,
  MockTestView,
} from './types';

/** The four tag columns, as every mock test function and table read returns them. */
export type MockTagRow = {
  subject: string | null;
  stream: string | null;
  year_levels: number[];
  any_year: boolean;
};

export type MockSummaryRow = MockTagRow & {
  id: string;
  title: string;
  status: MockTestStatus;
  question_count: number;
  submitted_count: number;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
  released_at: string | null;
  closes_at: string | null;
};

export type MockListRow = MockTagRow & {
  id: string;
  title: string;
  question_count: number;
  status: MockTakeStatus;
  score: number | null;
  total: number | null;
  submitted_at: string | null;
  closes_at: string | null;
  percentage: number | null;
  passed: boolean | null;
  needs_code: boolean;
  unlocked: boolean;
};

export type MockQuestionRow = {
  id: string;
  position: number;
  prompt: string;
  options: string[] | null;
  marks: number;
  correct_option: number | null;
  explanation: string;
  figure_path?: string | null;
  kind?: string;
  word_limit?: number | null;
  marking_notes?: string;
};

/** JSON from mock_test_open. */
export type MockOpenJson = {
  id: string;
  title: string;
  instructions: string;
  status: MockTakeStatus;
  question_count: number;
  total_marks: number;
  pass_mark: number | null;
  score: number | null;
  total: number | null;
  percentage: number | null;
  passed: boolean | null;
  percentile: number | null;
  needs_code: boolean;
  locked: boolean;
  closes_at: string | null;
  answers_held: boolean;
  tags: MockTagRow;
  questions: {
    id: string;
    position: number;
    prompt: string;
    figure_path?: string | null;
    options: string[];
    marks: number;
    selected_option: number | null;
    correct_option?: number;
    explanation?: string;
    marks_earned?: number;
    kind?: string;
    word_limit?: number | null;
    answer_text?: string | null;
    awarded_marks?: number;
    marker_comment?: string;
  }[];
};

/** One row from mock_test_results. total_rows repeats on every row (rows before the limit). */
export type MockResultRowJson = {
  attempt_id: string;
  taker_name: string | null;
  submitted_at: string;
  score: number;
  total: number;
  percentage: number;
  passed: boolean | null;
  total_rows: number;
  code: string | null;
};

/** One row from mock_test_codes. */
export type MockCodeRow = {
  id: string;
  code: string;
  created_at: string;
  used_at: string | null;
  used_by_name: string | null;
  cancelled_at: string | null;
};

export const MOCK_QUESTION_COLUMNS =
  'id, position, prompt, options, marks, correct_option, explanation, figure_path, kind, word_limit, marking_notes';

export function toMockTags(row: MockTagRow): MockTags {
  return {
    subject: row.subject,
    stream: row.stream,
    yearLevels: row.year_levels,
    anyYear: row.any_year,
  };
}

/** The columns to write. Years go ascending: the database refuses any other order. */
export function toMockTagColumns(tags: MockTags): MockTagRow {
  return {
    subject: tags.subject,
    stream: tags.stream,
    year_levels: [...tags.yearLevels].sort((a, b) => a - b),
    any_year: tags.anyYear,
  };
}

export function toMockTestSummary(row: MockSummaryRow): MockTestSummary {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    questionCount: row.question_count,
    submittedCount: row.submitted_count,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    releasedAt: row.released_at,
    closesAt: row.closes_at,
    tags: toMockTags(row),
  };
}

export function toMockTestListItem(row: MockListRow): MockTestListItem {
  return {
    id: row.id,
    title: row.title,
    questionCount: row.question_count,
    status: row.status,
    score: row.score,
    total: row.total,
    submittedAt: row.submitted_at,
    closesAt: row.closes_at,
    percentage: row.percentage,
    passed: row.passed,
    tags: toMockTags(row),
    needsCode: row.needs_code,
    unlocked: row.unlocked,
  };
}

export function toMockAdminQuestion(row: MockQuestionRow): MockAdminQuestion {
  const question: MockAdminQuestion = {
    id: row.id,
    position: row.position,
    prompt: row.prompt,
    options: row.options ?? [],
    marks: row.marks,
    correctOption: row.correct_option,
    explanation: row.explanation,
  };
  if (row.kind === 'written') {
    question.kind = 'written';
    question.wordLimit = row.word_limit ?? null;
    question.markingNotes = row.marking_notes ?? '';
  }
  if (row.figure_path) question.figure = { path: row.figure_path, url: null };
  return question;
}

export function toMockTakeQuestion(json: MockOpenJson['questions'][number]): MockTakeQuestion {
  const question: MockTakeQuestion = {
    id: json.id,
    position: json.position,
    prompt: json.prompt,
    options: json.options,
    selectedOption: json.selected_option,
    marks: json.marks,
  };
  if (json.kind === 'written') {
    question.kind = 'written';
    question.wordLimit = json.word_limit ?? null;
    question.answerText = json.answer_text ?? null;
    if (json.awarded_marks !== undefined) question.awardedMarks = json.awarded_marks;
    if (json.marker_comment !== undefined) question.markerComment = json.marker_comment;
  }
  if (json.correct_option !== undefined) question.correctOption = json.correct_option;
  if (json.explanation !== undefined) question.explanation = json.explanation;
  if (json.marks_earned !== undefined) question.marksEarned = json.marks_earned;
  if (json.figure_path) question.figure = { path: json.figure_path, url: null };
  return question;
}

export function toMockTestView(json: MockOpenJson): MockTestView {
  return {
    id: json.id,
    title: json.title,
    instructions: json.instructions,
    status: json.status,
    questionCount: json.question_count,
    score: json.score,
    total: json.total,
    totalMarks: json.total_marks,
    passMark: json.pass_mark,
    percentage: json.percentage,
    passed: json.passed,
    // Missing until the percentile migration is applied.
    percentile: json.percentile ?? null,
    tags: toMockTags(json.tags),
    needsCode: json.needs_code,
    locked: json.locked,
    closesAt: json.closes_at,
    answersHeld: json.answers_held,
    questions: json.questions.map(toMockTakeQuestion),
  };
}

export function toMockResultRow(json: MockResultRowJson): MockResultRow {
  return {
    attemptId: json.attempt_id,
    takerName: json.taker_name,
    submittedAt: json.submitted_at,
    score: json.score,
    total: json.total,
    percentage: json.percentage,
    passed: json.passed,
    code: json.code,
  };
}

export function toMockCode(row: MockCodeRow): MockCode {
  return {
    id: row.id,
    code: row.code,
    createdAt: row.created_at,
    usedAt: row.used_at,
    usedByName: row.used_by_name,
    cancelledAt: row.cancelled_at,
  };
}
