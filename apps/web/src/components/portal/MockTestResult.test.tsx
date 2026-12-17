import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_PASS_LABELS, MOCK_RESULT } from '@/constants';
import type { MockTestView } from '@/services';

import { MockTestResult } from './MockTestResult';

const TEST: MockTestView = {
  id: 't1',
  title: 'Year 7 Maths',
  instructions: '',
  status: 'submitted',
  questionCount: 2,
  score: 1,
  total: 2,
  totalMarks: 2,
  passMark: null,
  percentage: 50,
  passed: null,
  tags: { subject: 'maths', stream: 'naplan', yearLevels: [], anyYear: true },
  needsCode: false,
  locked: false,
  percentile: null,
  closesAt: null,
  answersHeld: false,
  // After submitting the database sends no questions: marks only.
  questions: [],
};

describe('MockTestResult', () => {
  it('shows marks and percentage, with no label when there is no pass mark (AC 15, 20)', () => {
    render(<MockTestResult test={TEST} />);
    expect(screen.getByText('1 of 2 marks (50%)')).toBeInTheDocument();
    expect(screen.queryByText(MOCK_PASS_LABELS.pass)).toBeNull();
    expect(screen.queryByText(MOCK_PASS_LABELS.notYet)).toBeNull();
  });

  it.each([
    [true, MOCK_PASS_LABELS.pass],
    [false, MOCK_PASS_LABELS.notYet],
  ])('shows the label next to the score when passed is %s (AC 19)', (passed, label) => {
    render(<MockTestResult test={{ ...TEST, passMark: 50, passed }} />);
    expect(screen.getByText('1 of 2 marks (50%)')).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('moves focus to the result heading only when asked, as right after Submit (BUG-4)', () => {
    const { unmount } = render(<MockTestResult test={TEST} />);
    expect(document.body).toHaveFocus();
    unmount();

    render(<MockTestResult test={TEST} focusOnShow />);
    expect(screen.getByRole('heading', { name: MOCK_RESULT.heading })).toHaveFocus();
  });

  it('shows only the marks: no question, choice, answer or explanation', () => {
    render(<MockTestResult test={TEST} />);

    expect(screen.getByText('1 of 2 marks (50%)')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(
      screen.queryByText(
        new RegExp(
          `^(${MOCK_RESULT.yourAnswer}|${MOCK_RESULT.correctAnswer}|${MOCK_RESULT.explanation}):`,
        ),
      ),
    ).toBeNull();
  });

  const CLOSED = '2020-01-01T09:00:00.000Z';
  const OPEN = '2999-01-01T09:00:00.000Z';

  it.each([
    ['a closed test', CLOSED, false, MOCK_RESULT.percentile(70)],
    ['an open test', OPEN, true, MOCK_RESULT.percentileSoFar(70)],
    ['a test with no closing date', null, false, MOCK_RESULT.percentileSoFar(70)],
  ])('says where the taker stands on %s', (_name, closesAt, answersHeld, line) => {
    render(<MockTestResult test={{ ...TEST, percentile: 70, closesAt, answersHeld }} />);
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(screen.queryByText(MOCK_RESULT.percentilePending)).toBeNull();
  });

  it('says the comparison is still to come while too few people have taken an open test', () => {
    render(<MockTestResult test={TEST} />);
    expect(screen.getByText(MOCK_RESULT.percentilePending)).toBeInTheDocument();
  });

  it.each([
    ['nobody scored lower', { percentile: 0 }],
    ['a closed test never got enough takers', { closesAt: CLOSED }],
  ])('shows no comparison line when %s', (_name, change) => {
    render(<MockTestResult test={{ ...TEST, ...change }} />);
    expect(screen.queryByText(/higher than|How you compare/)).toBeNull();
  });
});
