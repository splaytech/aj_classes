import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_PASS_LABELS, MOCK_RESULT } from '@/constants';
import { formatDateTime } from '@/lib/format';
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
  questions: [
    {
      id: 'q1',
      position: 1,
      prompt: 'First?',
      options: ['Yes', 'No'],
      marks: 1,
      selectedOption: 0,
      correctOption: 0,
      explanation: 'Because.',
    },
    {
      id: 'q2',
      position: 5,
      prompt: 'Second?',
      options: ['Red', 'Blue'],
      marks: 1,
      selectedOption: null,
      correctOption: 1,
      explanation: '',
    },
  ],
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

  it('shows marks earned under each question only when the number is there (AC 22)', () => {
    const questions = [
      { ...TEST.questions[0]!, marks: 3, marksEarned: 3 },
      { ...TEST.questions[1]!, marks: 2, marksEarned: 0 },
    ];
    render(<MockTestResult test={{ ...TEST, questions }} />);
    expect(screen.getByText(MOCK_RESULT.questionMarks(3, 3))).toBeInTheDocument();
    expect(screen.getByText(MOCK_RESULT.questionMarks(0, 2))).toBeInTheDocument();
  });

  it('holds correct answers until the closing date, but still shows the score and choices', () => {
    const closesAt = '2999-01-01T09:00:00.000Z';
    const questions = TEST.questions.map(
      ({ id, position, prompt, options, marks, selectedOption }) => ({
        id,
        position,
        prompt,
        options,
        marks,
        selectedOption,
      }),
    );
    render(<MockTestResult test={{ ...TEST, closesAt, answersHeld: true, questions }} />);
    expect(screen.getByText('1 of 2 marks (50%)')).toBeInTheDocument();
    expect(screen.getByText(MOCK_RESULT.answersHeld(formatDateTime(closesAt)))).toBeInTheDocument();
    expect(
      screen.getByText(MOCK_RESULT.line(MOCK_RESULT.yourAnswer, MOCK_RESULT.choice('A', 'Yes'))),
    ).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(`^${MOCK_RESULT.correctAnswer}:`))).toBeNull();
    expect(screen.queryByText(new RegExp(`^${MOCK_RESULT.explanation}:`))).toBeNull();
  });

  it('shows no per-question marks when marksEarned is absent', () => {
    render(<MockTestResult test={TEST} />);
    expect(screen.queryByText(/ of \d+ marks$/, { selector: 'p' })).toBeNull();
  });

  it('moves focus to the result heading only when asked, as right after Submit (BUG-4)', () => {
    const { unmount } = render(<MockTestResult test={TEST} />);
    expect(document.body).toHaveFocus();
    unmount();

    render(<MockTestResult test={TEST} focusOnShow />);
    expect(screen.getByRole('heading', { name: MOCK_RESULT.heading })).toHaveFocus();
  });

  it('wraps long unbroken answers and explanations (BUG-5)', () => {
    const long = 'w'.repeat(300);
    render(
      <MockTestResult
        test={{
          ...TEST,
          questions: [
            { ...TEST.questions[0]!, prompt: long, options: [long, 'No'], explanation: long },
          ],
        }}
      />,
    );

    for (const element of screen.getAllByText(new RegExp(long))) {
      expect(element).toHaveStyle({ overflowWrap: 'anywhere' });
    }
  });

  it('shows each choice, the correct option and the explanation, numbered by order', () => {
    render(<MockTestResult test={TEST} />);

    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      MOCK_RESULT.question(1),
      MOCK_RESULT.question(2),
    ]);
    expect(
      screen.getByText(MOCK_RESULT.line(MOCK_RESULT.yourAnswer, MOCK_RESULT.choice('A', 'Yes'))),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        MOCK_RESULT.line(MOCK_RESULT.correctAnswer, MOCK_RESULT.choice('B', 'Blue')),
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(MOCK_RESULT.line(MOCK_RESULT.explanation, 'Because.')),
    ).toBeInTheDocument();
  });

  it('says "No answer." for a blank question and skips an empty explanation', () => {
    render(<MockTestResult test={TEST} />);

    expect(
      screen.getByText(MOCK_RESULT.line(MOCK_RESULT.yourAnswer, MOCK_RESULT.noAnswer)),
    ).toBeInTheDocument();
    expect(screen.getAllByText(new RegExp(`^${MOCK_RESULT.explanation}:`))).toHaveLength(1);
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
