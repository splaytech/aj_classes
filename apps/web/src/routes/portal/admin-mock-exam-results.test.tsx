import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import {
  MOCK_ADMIN_RESULTS,
  MOCK_MARKING,
  adminMockExamResultsPath,
  adminMockTakerAnswersPath,
} from '@/constants';
import { showMockComponentScores } from '@/services';
import type { MockAdminResults } from '@/services';
import { setupUser } from '@/test/user';

import AdminMockExamResultsPage from './admin-mock-exam-results';

vi.mock('@/services', () => ({
  getMockExamResults: vi.fn(),
  showMockComponentScores: vi.fn(),
}));

const RESULTS: MockAdminResults = {
  examId: 'e1',
  title: 'Mock',
  resultsAt: '2027-01-11T12:59:00Z',
  published: false,
  showComponentScores: false,
  highest: 95.1,
  median: 53.5,
  lowest: 8.4,
  unmarked: 0,
  components: [{ id: 'c1', title: 'Maths', median: 55 }],
  rows: [
    {
      takerId: 't1',
      name: 'Sam Lee',
      rank: 1,
      score: 95.1,
      percentile: null,
      components: [{ id: 'c1', status: 'not_started', score: null, unmarked: 0 }],
    },
  ],
};

function renderResults(results: MockAdminResults = RESULTS) {
  const path = adminMockExamResultsPath('e1');
  const Stub = createRoutesStub([
    { path, Component: AdminMockExamResultsPage, loader: () => ({ ok: true, data: results }) },
  ]);
  render(<Stub initialEntries={[path]} />);
}

describe('admin results of a mock test with components', () => {
  it('lists every taker with the middle scores', async () => {
    renderResults();

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Maths (55.0)')).toBeInTheDocument();
    expect(within(table).getByRole('row', { name: /Sam Lee/ })).toHaveTextContent('Not attempted');
    expect(screen.getByText('53.5%')).toBeInTheDocument();
  });

  it('opens a person’s answers from their name', async () => {
    renderResults();

    expect(
      await screen.findByRole('link', { name: MOCK_ADMIN_RESULTS.answersFor('Sam Lee') }),
    ).toHaveAttribute('href', adminMockTakerAnswersPath('e1', 't1'));
  });

  it('warns and shows no ranking while an answer is unmarked', async () => {
    renderResults({
      ...RESULTS,
      unmarked: 1,
      highest: null,
      median: null,
      lowest: null,
      rows: [
        {
          takerId: 't1',
          name: 'Sam Lee',
          rank: null,
          score: null,
          percentile: null,
          components: [{ id: 'c1', status: 'submitted', score: null, unmarked: 1 }],
        },
      ],
    });

    expect(await screen.findByRole('row', { name: /Sam Lee/ })).toHaveTextContent(
      MOCK_MARKING.beingMarkedCell,
    );
    expect(screen.getByText(MOCK_MARKING.adminWaiting(1), { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(MOCK_ADMIN_RESULTS.highest)).not.toBeInTheDocument();
  });

  it('switches component scores on', async () => {
    vi.mocked(showMockComponentScores).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderResults();

    await user.click(await screen.findByLabelText(MOCK_ADMIN_RESULTS.switchLabel));

    expect(showMockComponentScores).toHaveBeenCalledWith('e1', true);
    expect(await screen.findByText(MOCK_ADMIN_RESULTS.switchedOn)).toBeInTheDocument();
  });
});
