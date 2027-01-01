import { describe, expect, it } from 'vitest';

import { toMockTakerAnswers } from './mock-exam-results-data';
import type { MockTakerAnswersJson } from './mock-exam-results-data';

const QUESTION = {
  id: 'q1',
  number: 4,
  prompt: 'Why?',
  figure_path: 'c1/picture.png',
  passage_id: 'p1',
  options: ['a', 'b'],
  correct_option: 1,
  explanation: 'Because',
  marks: 1,
  selected_option: 0,
  answer_text: null,
  comment: '',
  marks_earned: 0,
};

const JSON_ANSWERS: MockTakerAnswersJson = {
  exam_id: 'e1',
  title: 'Year 5 test',
  name: 'Sam Lee',
  components: [
    {
      id: 'c1',
      title: 'Reading',
      status: 'submitted',
      score: 0,
      total: 2,
      questions: [
        QUESTION,
        { ...QUESTION, id: 'q2', number: 5, figure_path: null },
        { ...QUESTION, id: 'q3', number: 6, passage_id: null, options: null },
      ],
      passages: [
        { id: 'p1', kind: 'prose', title: 'The Kite', byline: '', body: 'It flew.', source: '' },
      ],
    },
  ],
};

describe('toMockTakerAnswers', () => {
  const questions = toMockTakerAnswers(JSON_ANSWERS).components[0]?.questions;

  it('gives a question its reading text and the numbers it covers', () => {
    expect(questions?.[0]?.passage).toMatchObject({ title: 'The Kite', first: 4, last: 5 });
    expect(questions?.[2]?.passage).toBeNull();
  });

  it('keeps the chosen and the correct answer apart', () => {
    expect(questions?.[0]).toMatchObject({ selectedOption: 0, correctOption: 1, marksEarned: 0 });
  });

  it('has a picture only where there is one, and no options for a written question', () => {
    expect(questions?.[0]?.figure).toEqual({ path: 'c1/picture.png', url: null });
    expect(questions?.[1]).not.toHaveProperty('figure');
    expect(questions?.[2]?.options).toEqual([]);
  });
});
