import { describe, expect, it } from 'vitest';

import { MOCK_EXAM_EDIT } from '@/constants';
import type { MockExamDraftView } from '@/services';

import { releaseBlockers, shortMinutes, validateMockComponent } from './mock-exams';

const COMPONENT = {
  id: 'c1',
  title: 'Maths',
  instructions: '',
  timeLimitMinutes: 30,
  weight: 100,
  passMark: null,
  questionCount: 1,
};

const EXAM: MockExamDraftView = {
  id: 'e1',
  title: 'Exam',
  instructions: '',
  status: 'draft',
  opensAt: '2027-01-08T00:00:00Z',
  closesAt: '2027-01-10T00:00:00Z',
  resultsAt: '2027-01-11T00:00:00Z',
  needsCode: true,
  tags: { subject: null, stream: null, yearLevels: [], anyYear: false },
  components: [COMPONENT],
};

const NOW = new Date('2027-01-01T00:00:00Z');

describe('release blockers', () => {
  it('is empty for a complete draft', () => {
    expect(releaseBlockers(EXAM, NOW)).toEqual([]);
  });

  it('names what is missing', () => {
    const exam = {
      ...EXAM,
      resultsAt: null,
      components: [{ ...COMPONENT, weight: 40, questionCount: 0 }],
    };
    expect(releaseBlockers(exam, NOW)).toEqual([
      MOCK_EXAM_EDIT.blockers.dates,
      MOCK_EXAM_EDIT.blockers.noQuestions('Maths'),
      MOCK_EXAM_EDIT.blockers.weights(40),
    ]);
  });
});

describe('warning before a start close to closing (S5)', () => {
  const exam = { secondsToClose: 1800, receivedAt: 1_000_000 };

  it('gives the minutes left, counted from when the page loaded', () => {
    expect(shortMinutes(exam, 30, 1_000_000)).toBeNull();
    expect(shortMinutes(exam, 30, 1_000_000 + 600_000)).toBe(20);
    expect(shortMinutes(exam, 45, 1_000_000)).toBe(30);
  });
});

describe('component form', () => {
  it('needs a name, a time limit and a whole weighting', () => {
    const errors = validateMockComponent({
      name: ' ',
      timeText: '',
      weightText: '33.3',
      passMarkText: '',
    });
    expect(Object.keys(errors)).toEqual(['name', 'time', 'weight']);
  });
});
