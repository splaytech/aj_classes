import { describe, expect, it } from 'vitest';

import type { MockTakerQuestion } from '@/services';

import { answerOutcome, countOutcome } from './mock-answers';

const QUESTION: MockTakerQuestion = {
  id: 'q1',
  number: 1,
  prompt: 'What is 2 + 2?',
  passage: null,
  options: ['3', '4'],
  correctOption: 1,
  explanation: '',
  marks: 2,
  selectedOption: 1,
  answerText: null,
  comment: '',
  marksEarned: 2,
};
const WRITTEN = { ...QUESTION, selectedOption: null, answerText: 'My story' };

describe('answerOutcome', () => {
  it.each([
    ['correct', QUESTION],
    ['incorrect', { ...QUESTION, selectedOption: 0, marksEarned: 0 }],
    ['blank', { ...QUESTION, selectedOption: null, marksEarned: 0 }],
    ['unmarked', { ...WRITTEN, marksEarned: null }],
    ['partly', { ...WRITTEN, marksEarned: 1 }],
    ['correct', WRITTEN],
  ] as const)('is %s', (outcome, question) => {
    expect(answerOutcome(question)).toBe(outcome);
  });
});

it('counts one outcome', () => {
  const blank = { ...QUESTION, selectedOption: null, marksEarned: 0 };
  expect(countOutcome([QUESTION, blank, blank], 'blank')).toBe(2);
});
