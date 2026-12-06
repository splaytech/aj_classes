import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { PORTAL_ROUTES, STUDENTS_PAGE } from '@/constants';
import { listStudents } from '@/services';
import type { RosterStudent } from '@/services';

import AdminStudentsPage, { clientLoader } from './admin-students';

vi.mock('@/services', () => ({
  listStudents: vi.fn(),
  saveStudent: vi.fn(),
  setStudentActive: vi.fn(),
}));

const STUDENT: RosterStudent = {
  id: 's1',
  fullName: 'Mia Chen',
  yearLevel: 6,
  isActive: true,
  classes: [],
  account: null,
  parentCount: 2,
  parents: [
    { id: 'p1', name: 'Lin Chen', consent: 'termsAndMedia' },
    { id: 'p2', name: 'Joe Chen', consent: 'termsOnly' },
  ],
};
const NO_PARENTS: RosterStudent = {
  ...STUDENT,
  id: 's2',
  fullName: 'Sam Roy',
  parentCount: 0,
  parents: [],
};

function renderPage(students: RosterStudent[]) {
  vi.mocked(listStudents).mockResolvedValue({ ok: true, data: students });
  const Stub = createRoutesStub([
    {
      path: PORTAL_ROUTES.adminStudents,
      Component: AdminStudentsPage,
      loader: ({ request }) => clientLoader({ request } as never),
    },
  ]);
  render(<Stub initialEntries={[PORTAL_ROUTES.adminStudents]} />);
}

describe('Admin → Students: parent consents column', () => {
  it('shows what each parent agreed to, one line per parent', async () => {
    renderPage([STUDENT]);
    const table = await screen.findByRole('table');
    expect(
      within(table).getByRole('columnheader', { name: STUDENTS_PAGE.columns.consents }),
    ).toBeInTheDocument();
    const [, row] = within(table).getAllByRole('row');
    expect(row).toHaveTextContent(`Lin Chen: ${STUDENTS_PAGE.consent.termsAndMedia}`);
    expect(row).toHaveTextContent(`Joe Chen: ${STUDENTS_PAGE.consent.termsOnly}`);
  });

  it('shows a dash for a student with no parents', async () => {
    renderPage([NO_PARENTS]);
    const table = await screen.findByRole('table');
    const [, row] = within(table).getAllByRole('row');
    expect(row).toHaveTextContent(STUDENTS_PAGE.noParents);
  });
});
