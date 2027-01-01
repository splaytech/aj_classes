// Turns the JSON of the results functions (20261217100000) into app types.

import { dateOrNull } from './database-dates';
import type {
  MockAdminResults,
  MockExamResult,
  MockLeaderboard,
  MockPassage,
  MockTakeStatus,
  MockTakerAnswers,
  MockTakerComponent,
  MockTakerQuestion,
} from './types';

type ResultComponentJson = {
  id: string;
  title: string;
  attempted: boolean;
  weight?: number;
  score?: number | null;
};

export type MockExamResultJson = {
  exam_id: string;
  title: string;
  results_at: string;
} & (
  | { published: false }
  | {
      published: true;
      final_score: number;
      ranked: boolean;
      rank: number | null;
      percentile: number | null;
      show_component_scores: boolean;
      components: ResultComponentJson[];
    }
);

export type MockLeaderboardJson = {
  exam_id: string;
  title: string;
  rows: MockLeaderboard['rows'];
};

export type MockAdminResultsJson = {
  exam_id: string;
  title: string;
  results_at: string | null;
  published: boolean;
  show_component_scores: boolean;
  highest: number | null;
  median: number | null;
  lowest: number | null;
  unmarked: number;
  components: MockAdminResults['components'];
  rows: {
    taker_id: string;
    name: string | null;
    rank: number | null;
    score: number | null;
    percentile: number | null;
    components: { id: string; status: MockTakeStatus; score: number | null; unmarked: number }[];
  }[];
};

type TakerQuestionJson = {
  id: string;
  number: number;
  prompt: string;
  figure_path: string | null;
  passage_id: string | null;
  options: string[] | null;
  correct_option: number | null;
  explanation: string;
  marks: number;
  selected_option: number | null;
  answer_text: string | null;
  comment: string;
  marks_earned: number | null;
};

type TakerComponentJson = {
  id: string;
  title: string;
  status: MockTakeStatus;
  score: number | null;
  total: number | null;
  questions: TakerQuestionJson[];
  passages: Omit<MockPassage, 'questionIds'>[];
};

export type MockTakerAnswersJson = {
  exam_id: string;
  title: string;
  name: string | null;
  components: TakerComponentJson[];
};

export function toMockExamResult(json: MockExamResultJson): MockExamResult {
  return {
    examId: json.exam_id,
    title: json.title,
    resultsAt: dateOrNull(json.results_at),
    standing: json.published
      ? {
          finalScore: json.final_score,
          ranked: json.ranked,
          rank: json.rank,
          percentile: json.percentile,
          showComponentScores: json.show_component_scores,
          components: json.components,
        }
      : null,
  };
}

export function toMockLeaderboard(json: MockLeaderboardJson): MockLeaderboard {
  return { examId: json.exam_id, title: json.title, rows: json.rows };
}

export function toMockAdminResults(json: MockAdminResultsJson): MockAdminResults {
  return {
    examId: json.exam_id,
    title: json.title,
    resultsAt: dateOrNull(json.results_at),
    published: json.published,
    showComponentScores: json.show_component_scores,
    highest: json.highest,
    median: json.median,
    lowest: json.lowest,
    unmarked: json.unmarked,
    components: json.components,
    rows: json.rows.map(({ taker_id, ...row }) => ({ takerId: taker_id, ...row })),
  };
}

export function toMockTakerAnswers(json: MockTakerAnswersJson): MockTakerAnswers {
  return {
    examId: json.exam_id,
    title: json.title,
    name: json.name,
    components: json.components.map(toTakerComponent),
  };
}

function toTakerComponent(json: TakerComponentJson): MockTakerComponent {
  return {
    id: json.id,
    title: json.title,
    status: json.status,
    score: json.score,
    total: json.total,
    questions: json.questions.map((question) => toTakerQuestion(question, json)),
  };
}

function toTakerQuestion(
  json: TakerQuestionJson,
  component: TakerComponentJson,
): MockTakerQuestion {
  return {
    id: json.id,
    number: json.number,
    prompt: json.prompt,
    ...(json.figure_path && { figure: { path: json.figure_path, url: null } }),
    passage: passageOf(json.passage_id, component),
    options: json.options ?? [],
    correctOption: json.correct_option,
    explanation: json.explanation,
    marks: json.marks,
    selectedOption: json.selected_option,
    answerText: json.answer_text,
    comment: json.comment,
    marksEarned: json.marks_earned,
  };
}

function passageOf(
  passageId: string | null,
  { passages, questions }: TakerComponentJson,
): MockTakerQuestion['passage'] {
  const passage = passages.find((item) => item.id === passageId);
  if (!passage) return null;
  const about = questions.filter((question) => question.passage_id === passageId);
  return {
    ...passage,
    questionIds: about.map((question) => question.id),
    first: Math.min(...about.map((question) => question.number)),
    last: Math.max(...about.map((question) => question.number)),
  };
}
