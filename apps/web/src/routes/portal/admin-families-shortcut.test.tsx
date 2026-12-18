import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { ADMIN_DASHBOARD, PORTAL_ROUTES } from '@/constants';

import AdminDashboard from './admin-dashboard';

vi.mock('@/services', () => ({}));

describe('Admin home', () => {
  it('has a shortcut to Families', async () => {
    const counts = { staff: 0, invites: 0, classes: 0, students: 0 };
    const Stub = createRoutesStub([
      {
        path: PORTAL_ROUTES.admin,
        Component: AdminDashboard,
        loader: () => ({ counts, recent: [] }),
      },
    ]);
    render(<Stub initialEntries={[PORTAL_ROUTES.admin]} />);

    expect(
      await screen.findByRole('link', { name: ADMIN_DASHBOARD.shortcuts.families }),
    ).toHaveAttribute('href', PORTAL_ROUTES.adminFamilies);
  });
});
