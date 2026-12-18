import { render, screen, waitFor, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BUSINESS, DASHBOARD, PARENT_HOME, PORTAL_ROUTES, STUDENT_HOME } from '@/constants';
import { giveConsent } from '@/services';
import type { Child, FamilyAssignment } from '@/services';
import { usePaymentCodes } from '@/lib/use-payment-codes';
import { setupUser } from '@/test/user';

import ParentHomePage from './parent-home';
import StudentHomePage from './student-home';

vi.mock('@/services', () => ({
  giveConsent: vi.fn(),
  listChildAssignments: vi.fn(),
  listMyAssignments: vi.fn(),
  listMyChildren: vi.fn(),
}));
vi.mock('@/lib/use-payment-codes', () => ({ usePaymentCodes: vi.fn() }));
vi.mock('./member-layout', () => ({
  usePortalAccess: () => ({ profile: { fullName: 'Pat Demo', role: 'parent' } }),
}));

const WORK: FamilyAssignment = {
  id: 'a1',
  title: 'Ratios worksheet',
  className: 'Maths',
  dueOn: null,
  status: 'not_started',
  questionCount: 3,
  answeredCount: 0,
  totalMarks: null,
  mark: null,
  comment: '',
  submittedAt: null,
  returnedAt: null,
  isLate: false,
  isPastClass: false,
} as FamilyAssignment;

const CHILD: Child = {
  id: 'c1',
  fullName: 'Aarav Demo',
  yearLevel: 8,
  classNames: ['Maths'],
  accountStatus: 'none',
  consentRecordedAt: null,
} as unknown as Child;

function renderAt(path: string, Component: () => React.JSX.Element | null, data: unknown) {
  const Stub = createRoutesStub([{ path, Component, loader: () => ({ ok: true, data }) }]);
  render(<Stub initialEntries={[path]} />);
}

beforeEach(() => {
  vi.mocked(giveConsent).mockReset();
  vi.mocked(usePaymentCodes).mockReturnValue({
    own: 'AA-07',
    children: [{ name: 'Aarav Demo', code: 'AA-08' }],
  });
});

describe('parent home', () => {
  const data = [{ child: CHILD, assignments: [WORK] }];

  it('puts what needs doing first, with a way to it', async () => {
    renderAt(PORTAL_ROUTES.parent, ParentHomePage, data);
    const card = await screen.findByRole('heading', { name: DASHBOARD.attention });
    expect(card).toBeInTheDocument();
    expect(screen.getByText(DASHBOARD.workToDo('Aarav Demo', 1))).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: DASHBOARD.viewWorkLabel('Aarav Demo') }),
    ).toBeInTheDocument();
    expect(screen.getByText(PARENT_HOME.consent.heading('Aarav Demo'))).toBeInTheDocument();
  });

  it('records consent from that card, after asking', async () => {
    vi.mocked(giveConsent).mockResolvedValue({ ok: true, data: undefined });
    const user = setupUser();
    renderAt(PORTAL_ROUTES.parent, ParentHomePage, data);
    await user.click(await screen.findByRole('button', { name: PARENT_HOME.consent.allow }));
    expect(giveConsent).not.toHaveBeenCalled();
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: PARENT_HOME.consent.allow }),
    );
    await waitFor(() => expect(giveConsent).toHaveBeenCalledWith('c1'));
    expect(await screen.findByText(PARENT_HOME.consent.done)).toBeInTheDocument();
  });

  it('has tiles for paying, with every code, and for contacting us', async () => {
    renderAt(PORTAL_ROUTES.parent, ParentHomePage, data);
    const tiles = await screen.findByRole('navigation', { name: DASHBOARD.quickLinks });
    expect(within(tiles).getByText(DASHBOARD.ownCode('AA-07'))).toBeInTheDocument();
    expect(within(tiles).getByText(DASHBOARD.codeLine('Aarav Demo', 'AA-08'))).toBeInTheDocument();
    expect(within(tiles).getByRole('link', { name: DASHBOARD.contact })).toHaveAttribute(
      'href',
      `mailto:${BUSINESS.email}`,
    );
  });
});

describe('student home', () => {
  it('shows what to do next and a timetable tile', async () => {
    renderAt(PORTAL_ROUTES.student, StudentHomePage, [WORK]);
    expect(
      await screen.findByRole('heading', { name: STUDENT_HOME.toDo.heading }),
    ).toBeInTheDocument();
    expect(screen.getByText('Ratios worksheet')).toBeInTheDocument();
    expect(screen.getByText(DASHBOARD.toDoChip(1))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: STUDENT_HOME.timetableLink })).toHaveAttribute(
      'href',
      PORTAL_ROUTES.studentTimetable,
    );
  });
});
