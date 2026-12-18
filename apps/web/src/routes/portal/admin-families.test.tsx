import { render, screen, waitFor } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { FAMILY_LIST_PAGE, PORTAL_ROUTES } from '@/constants';
import type { FamilyList } from '@/services';
import { setupUser } from '@/test/user';

import AdminFamiliesPage from './admin-families';

vi.mock('@/services', () => ({ listFamilies: vi.fn() }));

const LIST: FamilyList = {
  families: [
    {
      parents: [
        { id: 'p1', name: 'Pat Demo', email: 'pat@example.test' },
        { id: 'p2', name: 'Sam Demo', email: 'sam@example.test' },
      ],
      children: [
        { id: 's1', name: 'Kid One', yearLevel: 8, email: 'kid@example.test' },
        { id: 's2', name: 'Kid Two', yearLevel: 5, email: null },
      ],
    },
    {
      parents: [{ id: 'p3', name: 'Ria Other', email: 'ria@example.test' }],
      children: [{ id: 's3', name: 'Kid Three', yearLevel: null, email: null }],
    },
  ],
  parentsWithoutChildren: [{ id: 'p4', name: 'Lone Parent', email: 'lone@example.test' }],
  studentsWithoutParents: [],
  otherUsers: [{ id: 'u1', name: '', email: 'user@example.test' }],
};

function renderPage() {
  const Stub = createRoutesStub([
    {
      path: PORTAL_ROUTES.adminFamilies,
      Component: AdminFamiliesPage,
      loader: () => ({ ok: true, data: LIST }),
    },
  ]);
  render(<Stub initialEntries={[PORTAL_ROUTES.adminFamilies]} />);
}

describe('Admin → Families', () => {
  it('shows one row per family with every parent and child, then the others', async () => {
    renderPage();
    expect(await screen.findByText(FAMILY_LIST_PAGE.familiesHeading(2))).toBeInTheDocument();
    for (const email of ['pat', 'sam', 'kid', 'ria', 'lone', 'user']) {
      expect(screen.getByText(`${email}@example.test`)).toBeInTheDocument();
    }
    expect(screen.getByText(/Kid Two/)).toHaveTextContent('Year 5');
    expect(screen.getByText(FAMILY_LIST_PAGE.noName)).toBeInTheDocument();
    expect(screen.getByText(FAMILY_LIST_PAGE.empty)).toBeInTheDocument(); // no orphan students
  });

  it('searches by name or email and keeps a family whole', async () => {
    const user = setupUser();
    renderPage();
    const box = await screen.findByLabelText(FAMILY_LIST_PAGE.searchLabel);
    await user.type(box, 'kid two');
    expect(screen.getByText('sam@example.test')).toBeInTheDocument();
    expect(screen.queryByText('ria@example.test')).toBeNull();
    await user.clear(box);
    await user.type(box, 'RIA@');
    expect(screen.getByText('ria@example.test')).toBeInTheDocument();
    expect(screen.queryByText('pat@example.test')).toBeNull();
  });

  it('copies every email in one family', async () => {
    const user = setupUser();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    renderPage();
    await user.click(
      await screen.findByRole('button', {
        name: FAMILY_LIST_PAGE.copyLabel('Pat Demo · Sam Demo'),
      }),
    );
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        'pat@example.test, sam@example.test, kid@example.test',
      ),
    );
    expect(screen.getByText(FAMILY_LIST_PAGE.copied(3))).toBeInTheDocument();
  });
});
