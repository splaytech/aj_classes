import { render, screen, waitFor, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  MOCK_CLOSING,
  MOCK_EXAM_TIME,
  MOCK_RESULTS_PAGE,
  MOCK_TAGS,
  MOCK_TEST_DIALOG,
  MOCK_TEST_STATUS_LABELS,
  MOCK_TESTS_ADMIN_PAGE,
  PORTAL_ROUTES,
  adminMockTestPath,
  adminMockTestResultsPath,
} from '@/constants';
import { formatDateTime } from '@/lib/format';
import { formatMelbourne } from '@/lib/melbourne-time';
import { createMockTest } from '@/services';
import type { MockExamSummary, MockTestSummary } from '@/services';
import { setupUser } from '@/test/user';

import AdminMockTestsPage, * as adminMockTestsRoute from './admin-mock-tests';

vi.mock('@/services', () => ({ createMockTest: vi.fn(), updateMockTest: vi.fn() }));

const DRAFT: MockTestSummary = {
  id: 't1',
  title: 'Year 7 Maths',
  status: 'draft',
  questionCount: 2,
  submittedCount: 0,
  createdByName: 'Ana Admin',
  createdAt: '2026-11-17T01:00:00Z',
  updatedAt: '2026-11-18T01:00:00Z',
  releasedAt: null,
  closesAt: null,
  tags: { subject: 'maths', stream: 'naplan', yearLevels: [], anyYear: true },
};
const RELEASED: MockTestSummary = {
  ...DRAFT,
  id: 't2',
  title: 'Reading',
  status: 'released',
  questionCount: 10,
  submittedCount: 4,
  createdByName: null,
  releasedAt: '2026-11-18T02:00:00Z',
};

function renderPage(tests: MockTestSummary[], exams: MockExamSummary[] = []) {
  const Stub = createRoutesStub([
    {
      path: PORTAL_ROUTES.adminMockTests,
      Component: AdminMockTestsPage,
      loader: () => ({ ok: true, data: tests, exams }),
    },
    { path: `${PORTAL_ROUTES.adminMockTests}/:testId`, Component: () => <p>edit page</p> },
  ]);
  render(<Stub initialEntries={[PORTAL_ROUTES.adminMockTests]} />);
}

beforeEach(() => vi.mocked(createMockTest).mockReset());

describe('admin mock tests list', () => {
  it('shows every test with status, counts, creator and a link to edit', async () => {
    renderPage([DRAFT, RELEASED]);
    await screen.findByRole('heading', { level: 1, name: MOCK_TESTS_ADMIN_PAGE.heading });

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    const draftRow = within(rows[0] as HTMLElement);
    expect(draftRow.getByRole('link', { name: DRAFT.title })).toHaveAttribute(
      'href',
      adminMockTestPath('t1'),
    );
    expect(draftRow.getByText(MOCK_TEST_STATUS_LABELS.draft)).toBeInTheDocument();
    expect(draftRow.getByText('Ana Admin')).toBeInTheDocument();
    const releasedRow = within(rows[1] as HTMLElement);
    expect(releasedRow.getByText(MOCK_TEST_STATUS_LABELS.released)).toBeInTheDocument();
    expect(releasedRow.getByText('4')).toBeInTheDocument();
  });

  it('links every row, draft or released, to its Results page, and names none or scores (AC 28, 39)', async () => {
    renderPage([DRAFT, RELEASED]);
    await screen.findByRole('heading', { level: 1, name: MOCK_TESTS_ADMIN_PAGE.heading });

    expect(screen.getByRole('columnheader', { name: MOCK_RESULTS_PAGE.viewResults })).toBeVisible();
    for (const test of [DRAFT, RELEASED]) {
      expect(
        screen.getByRole('link', { name: MOCK_RESULTS_PAGE.viewResultsFor(test.title) }),
      ).toHaveAttribute('href', adminMockTestResultsPath(test.id));
    }
    expect(screen.getAllByRole('link', { name: /^Results for / })).toHaveLength(2);
  });

  it('shows Closes <date> for an open test with a date, and a Closed chip with the date once closed (AC 6)', async () => {
    const closesLater = { ...RELEASED, id: 't3', title: 'Later', closesAt: '2999-01-01T09:00:00Z' };
    const closed = { ...RELEASED, id: 't4', title: 'Done', closesAt: '2020-01-01T09:00:00Z' };
    renderPage([RELEASED, closesLater, closed]);
    await screen.findByRole('heading', { level: 1, name: MOCK_TESTS_ADMIN_PAGE.heading });

    const rows = screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row as HTMLElement));
    expect(rows[0]?.queryByText(MOCK_CLOSING.closedChip)).not.toBeInTheDocument();
    expect(rows[0]?.queryByText(/^Close/)).not.toBeInTheDocument();
    expect(
      rows[1]?.getByText(MOCK_CLOSING.closes(formatDateTime('2999-01-01T09:00:00Z'))),
    ).toBeInTheDocument();
    expect(rows[1]?.queryByText(MOCK_CLOSING.closedChip)).not.toBeInTheDocument();
    expect(rows[2]?.getByText(MOCK_CLOSING.closedChip)).toBeInTheDocument();
    expect(
      rows[2]?.getByText(MOCK_CLOSING.closed(formatDateTime('2020-01-01T09:00:00Z'))),
    ).toBeInTheDocument();
  });

  it('shows a Closed chip and Closed <date> for a closed test with components', async () => {
    const exam: MockExamSummary = {
      id: 'e1',
      title: 'December edition',
      status: 'released',
      opensAt: '2019-12-31T09:00:00Z',
      closesAt: '2020-01-01T09:00:00Z',
      resultsAt: null,
      neverCloses: false,
      componentCount: 3,
      questionCount: 160,
      takerCount: 1,
    };
    const later = { ...exam, id: 'e2', title: 'Next edition', closesAt: '2999-01-01T09:00:00Z' };
    renderPage([], [exam, later]);
    await screen.findByRole('heading', { level: 1, name: MOCK_TESTS_ADMIN_PAGE.heading });

    const closedRow = within(screen.getByRole('row', { name: /December edition/ }));
    expect(closedRow.getByText(MOCK_CLOSING.closedChip)).toBeInTheDocument();
    expect(closedRow.getByRole('cell', { name: /Opens/ })).toHaveTextContent(
      MOCK_EXAM_TIME.closed(formatMelbourne(exam.closesAt!)),
    );
    const laterRow = within(screen.getByRole('row', { name: /Next edition/ }));
    expect(laterRow.queryByText(MOCK_CLOSING.closedChip)).not.toBeInTheDocument();
  });

  it('shows each test’s tags in a Tags column, with Not set for missing ones (AC 18, 28)', async () => {
    const untagged = {
      ...RELEASED,
      id: 't5',
      title: 'Old',
      tags: { subject: null, stream: null, yearLevels: [], anyYear: false },
    };
    renderPage([DRAFT, untagged]);
    await screen.findByRole('heading', { level: 1, name: MOCK_TESTS_ADMIN_PAGE.heading });

    expect(
      screen.getByRole('columnheader', { name: MOCK_TESTS_ADMIN_PAGE.columns.tags }),
    ).toBeVisible();
    const rows = screen
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row as HTMLElement));
    expect(rows[0]?.getByText(MOCK_TAGS.line(MOCK_TAGS.streamLabel, 'NAPLAN'))).toBeInTheDocument();
    expect(rows[1]?.getAllByText(new RegExp(`: ${MOCK_TAGS.notSet}$`))).toHaveLength(3);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument(); // no filter (D-C3)
  });

  it('shows the empty state', async () => {
    renderPage([]);
    expect(await screen.findByText(MOCK_TESTS_ADMIN_PAGE.empty)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('creates a draft and goes to its edit page', async () => {
    vi.mocked(createMockTest).mockResolvedValue({ ok: true, data: { id: 'new1' } });
    const user = setupUser();
    renderPage([]);

    await user.click(await screen.findByRole('button', { name: MOCK_TESTS_ADMIN_PAGE.newButton }));
    await user.type(screen.getByLabelText(new RegExp(MOCK_TEST_DIALOG.titleLabel)), 'Fractions');
    await user.click(screen.getByRole('button', { name: MOCK_TEST_DIALOG.create }));

    expect(await screen.findByText('edit page')).toBeInTheDocument();
    expect(createMockTest).toHaveBeenCalledWith({
      title: 'Fractions',
      instructions: '',
      tags: { subject: null, stream: null, yearLevels: [], anyYear: false },
      passMark: null,
      timeLimitMinutes: null,
      needsCode: true,
    });
  });

  it('refuses a one-character title inline and sends nothing', async () => {
    const user = setupUser();
    renderPage([]);

    await user.click(await screen.findByRole('button', { name: MOCK_TESTS_ADMIN_PAGE.newButton }));
    await user.type(screen.getByLabelText(new RegExp(MOCK_TEST_DIALOG.titleLabel)), 'a');
    await user.click(screen.getByRole('button', { name: MOCK_TEST_DIALOG.create }));

    await waitFor(() => expect(createMockTest).not.toHaveBeenCalled());
    expect(screen.getByLabelText(new RegExp(MOCK_TEST_DIALOG.titleLabel))).toBeInvalid();
  });

  it('exports its own ErrorBoundary (AC 39)', () => {
    expect(adminMockTestsRoute.ErrorBoundary).toBeTypeOf('function');
  });
});
