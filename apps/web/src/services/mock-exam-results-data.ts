// Turns the JSON of the results functions (20261217100000) into app types.

import { toMockTakeQuestion } from './mock-tests-data';
import type { MockOpenJson } from './mock-tests-data';
import type {
  MockAdminResults,
  MockExamResult,
  MockLeaderboard,
  MockPassage,
  MockResultComponent,
  MockTakeStatus,
} from './types';

type PassageJson = Omit<MockPassage, 'questionIds'> & { question_ids: string[] | null };

type ResultComponentJson = {
  id: string;
  title: string;
  attempted: boolean;
  weight?: number;
  score?: number | null;
  questions?: MockOpenJson['questions'];
  passages?: PassageJson[];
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
      rank: number;
      takers: number;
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

function toResultComponent(json: ResultComponentJson): MockResultComponent {
  const { questions = [], passages = [], ...component } = json;
  return {
    ...component,
    questions: questions.map(toMockTakeQuestion),
    passages: passages.map(({ question_ids, ...passage }) => ({
      ...passage,
      questionIds: question_ids ?? [],
    })),
  };
}

export function toMockExamResult(json: MockExamResultJson): MockExamResult {
  return {
    examId: json.exam_id,
    title: json.title,
    resultsAt: json.results_at,
    standing: json.published
      ? {
          finalScore: json.final_score,
          rank: json.rank,
          takers: json.takers,
          percentile: json.percentile,
          showComponentScores: json.show_component_scores,
          components: json.components.map(toResultComponent),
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
    resultsAt: json.results_at,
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
