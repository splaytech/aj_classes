import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { MOCK_EXAM_RESULT, MOCK_LEADERBOARD, mockExamResultPath } from '@/constants';
import type { MockExamResult, MockExamStanding } from '@/services';
import { setupUser } from '@/test/user';

import MockExamResultPage from './mock-exam-result';
import MockLeaderboardPage from './mock-leaderboard';

const STANDING: MockExamStanding = {
  finalScore: 81.6,
  rank: 12,
  takers: 100,
  percentile: 88,
  showComponentScores: false,
  components: [
    {
      id: 'c1',
      title: 'Maths',
      attempted: true,
      passages: [],
      questions: [
        {
          id: 'q1',
          position: 1,
          prompt: 'What is 2 + 2?',
          options: ['4', '5'],
          selectedOption: 1,
          correctOption: 0,
          explanation: 'Count them.',
          marks: 1,
        },
      ],
    },
    { id: 'c2', title: 'Writing', attempted: false, passages: [], questions: [] },
  ],
};

const RESULT: MockExamResult = {
  examId: 'e1',
  title: 'Selective entry mock',
  resultsAt: '2027-01-11T12:59:00Z',
  standing: STANDING,
};

function renderResult(result: MockExamResult) {
  const path = mockExamResultPath('student', result.examId);
  const Stub = createRoutesStub([
    { path, Component: MockExamResultPage, loader: () => ({ ok: true, data: result }) },
  ]);
  render(<Stub initialEntries={[path]} />);
}

describe('the result of a mock test with components', () => {
  it('says when results are due and shows no score before publishing', async () => {
    renderResult({ ...RESULT, standing: null });

    expect(await screen.findByRole('alert')).toHaveTextContent(/Results are due/);
    expect(screen.queryByText(MOCK_EXAM_RESULT.finalScore)).not.toBeInTheDocument();
  });

  it('shows score, rank and percentile, and no component scores by default', async () => {
    renderResult(RESULT);

    expect(await screen.findByText('81.6%')).toBeInTheDocument();
    expect(screen.getByText('12 of 100')).toBeInTheDocument();
    expect(screen.getByText('88')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText(MOCK_EXAM_RESULT.notAttempted)).toBeInTheDocument();
  });

  it('shows component scores when switched on', async () => {
    const [maths, writing] = STANDING.components;
    renderResult({
      ...RESULT,
      standing: {
        ...STANDING,
        showComponentScores: true,
        components: [
          { ...maths!, score: 75, weight: 60 },
          { ...writing!, score: null, weight: 40 },
        ],
      },
    });

    const table = await screen.findByRole('table');
    expect(within(table).getByRole('row', { name: /Maths/ })).toHaveTextContent('75.0%60%');
    expect(within(table).getByRole('row', { name: /Writing/ })).toHaveTextContent(
      MOCK_EXAM_RESULT.notAttempted,
    );
  });

  it('opens a component to its answers and explanations', async () => {
    const user = setupUser();
    renderResult(RESULT);

    await user.click(await screen.findByRole('button', { name: 'Maths' }));

    expect(await screen.findByText(/Count them\./)).toBeInTheDocument();
    expect(screen.getByText(/Your answer.*5/)).toBeInTheDocument();
  });
});

describe('the leaderboard', () => {
  it('marks one row and shows a gap only where places are left out', async () => {
    const row = (position: number, highlighted = false) => ({
      position,
      rank: position,
      score: 100 - position,
      percentile: null,
      highlighted,
    });
    const rows = [row(1), row(2), row(5, true), row(6)];
    const Stub = createRoutesStub([
      {
        path: '/portal/student/mock-tests/exams/e1/leaderboard',
        Component: MockLeaderboardPage,
        loader: () => ({
          studentId: null,
          board: { ok: true, data: { examId: 'e1', title: 'Mock', rows } },
        }),
      },
    ]);
    render(<Stub initialEntries={['/portal/student/mock-tests/exams/e1/leaderboard']} />);

    const table = await screen.findByRole('table');
    expect(within(table).getByRole('row', { name: /You/ })).toHaveTextContent('95.0%');
    expect(within(table).getAllByText(MOCK_LEADERBOARD.gap)).toHaveLength(1);
  });
});
