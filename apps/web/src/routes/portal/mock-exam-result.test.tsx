import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { MOCK_EXAM_RESULT, MOCK_LEADERBOARD, mockExamResultPath } from '@/constants';
import type { MockExamResult, MockExamStanding } from '@/services';

import MockExamResultPage from './mock-exam-result';
import MockLeaderboardPage from './mock-leaderboard';

const STANDING: MockExamStanding = {
  finalScore: 81.6,
  ranked: true,
  rank: 12,
  percentile: 88,
  showComponentScores: false,
  components: [
    { id: 'c1', title: 'Maths', attempted: true },
    { id: 'c2', title: 'Writing', attempted: false },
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
    expect(screen.getByText('12')).toBeInTheDocument();
    // The rank stands alone: nobody is told how many people sat the test.
    expect(screen.queryByText(/\bof\b/)).not.toBeInTheDocument();
    expect(screen.getByText('88')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows only the score of a mock test with no ranking', async () => {
    renderResult({
      ...RESULT,
      resultsAt: null,
      standing: { ...STANDING, ranked: false, rank: null, percentile: null },
    });

    expect(await screen.findByText('81.6%')).toBeInTheDocument();
    for (const text of [MOCK_EXAM_RESULT.rank, MOCK_EXAM_RESULT.percentile]) {
      expect(screen.queryByText(text)).not.toBeInTheDocument();
    }
    expect(
      screen.queryByRole('link', { name: MOCK_EXAM_RESULT.leaderboard }),
    ).not.toBeInTheDocument();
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

  it('shows scores only: no component to open and no answers', async () => {
    renderResult(RESULT);

    await screen.findByText('81.6%');
    expect(screen.queryByRole('button', { name: 'Maths' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Your answer|Count them/)).not.toBeInTheDocument();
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
