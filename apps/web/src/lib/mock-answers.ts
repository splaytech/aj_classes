// How one answer of a submitted mock test went, for the admin's feedback page.

import type { MockTakerQuestion } from '@/services';

export type MockAnswerOutcome = 'correct' | 'partly' | 'incorrect' | 'blank' | 'unmarked';

export function answerOutcome(question: MockTakerQuestion): MockAnswerOutcome {
  if (question.selectedOption === null && question.answerText === null) return 'blank';
  if (question.marksEarned === null) return 'unmarked';
  if (question.marksEarned === question.marks) return 'correct';
  return question.marksEarned === 0 ? 'incorrect' : 'partly';
}

export function countOutcome(questions: MockTakerQuestion[], outcome: MockAnswerOutcome): number {
  return questions.filter((question) => answerOutcome(question) === outcome).length;
}
