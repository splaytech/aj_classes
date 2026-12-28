// Turns the JSON of the marking functions (20261218100000) into app types.

import { dateOrNull } from './database-dates';
import type { MockMarkingExam, MockMarkingSheet, MockPassage } from './types';

export type MockMarkingExamJson = {
  exam_id: string;
  title: string;
  results_at: string;
  components: { id: string; title: string; to_mark: number; marked: number }[];
};

export type MockMarkingSheetJson = {
  exam_id: string;
  exam_title: string;
  component_id: string;
  title: string;
  results_at: string;
  published: boolean;
  questions: {
    id: string;
    number: number;
    prompt: string;
    figure_path: string | null;
    marks: number;
    word_limit: number | null;
    marking_notes: string;
    passage_id: string | null;
  }[];
  passages: Omit<MockPassage, 'questionIds'>[];
  answers: {
    attempt_id: string;
    question_id: string;
    answer_text: string;
    awarded_marks: number | null;
    comment: string;
    marked_at: string | null;
  }[];
};

export function toMockMarkingExam(json: MockMarkingExamJson): MockMarkingExam {
  return {
    examId: json.exam_id,
    title: json.title,
    resultsAt: dateOrNull(json.results_at),
    components: json.components.map(({ to_mark, ...component }) => ({
      ...component,
      toMark: to_mark,
    })),
  };
}

export function toMockMarkingSheet(json: MockMarkingSheetJson): MockMarkingSheet {
  return {
    examId: json.exam_id,
    examTitle: json.exam_title,
    componentId: json.component_id,
    title: json.title,
    resultsAt: dateOrNull(json.results_at),
    published: json.published,
    questions: json.questions.map((question) => {
      const passage = json.passages.find((item) => item.id === question.passage_id);
      return {
        id: question.id,
        number: question.number,
        prompt: question.prompt,
        marks: question.marks,
        wordLimit: question.word_limit,
        markingNotes: question.marking_notes,
        passage: passage ? { ...passage, questionIds: [question.id] } : null,
        ...(question.figure_path && { figure: { path: question.figure_path, url: null } }),
      };
    }),
    answers: json.answers.map((answer) => ({
      attemptId: answer.attempt_id,
      questionId: answer.question_id,
      text: answer.answer_text,
      awardedMarks: answer.awarded_marks,
      comment: answer.comment,
      markedAt: answer.marked_at,
    })),
  };
}
