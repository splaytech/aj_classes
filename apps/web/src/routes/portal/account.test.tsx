import { render, screen } from '@testing-library/react';
import { Outlet, createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { ACCOUNT_PAGE, PORTAL_ROUTES, ROLE_LABELS } from '@/constants';
import type { AppRole } from '@/constants';
import { getAccessState, hasPassword } from '@/services';
import type { AccessState } from '@/services';

import AccountPage, { clientLoader } from './account';

vi.mock('@/services', () => ({
  canAddAuthenticator: vi.fn(() => true),
  changePassword: vi.fn(),
  getAccessState: vi.fn(),
  hasPassword: vi.fn(),
  listAuthenticators: vi.fn(async () => ({ ok: true, data: [] })),
  removeAuthenticator: vi.fn(),
  sendReauthCode: vi.fn(),
}));

function accessFor(role: AppRole): AccessState {
  return {
    signedIn: true,
    userId: 'me',
    email: 'me@example.com',
    profile: { fullName: 'Me', role },
    onboarding: null,
    signUp: null,
    careTermsDue: false,
    policyUpdateDue: false,
    aal: 'aal2',
    hasVerifiedFactor: role === 'admin',
  };
}

function renderFor(role: AppRole, withPassword = true) {
  const access = accessFor(role);
  vi.mocked(getAccessState).mockResolvedValue(access);
  vi.mocked(hasPassword).mockResolvedValue({ ok: true, data: withPassword });
  const Stub = createRoutesStub([
    {
      Component: () => <Outlet context={access} />,
      children: [
        { path: PORTAL_ROUTES.account, Component: AccountPage, loader: () => clientLoader() },
      ],
    },
  ]);
  render(<Stub initialEntries={[PORTAL_ROUTES.account]} />);
}

describe('/portal/account for a signed-up user (AC-23)', () => {
  it('shows the e-mail, User and Change password, and nothing else', async () => {
    renderFor('user');

    expect(await screen.findByText('me@example.com')).toBeInTheDocument();
    expect(screen.getByText(ROLE_LABELS.user)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: ACCOUNT_PAGE.password.heading }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: ACCOUNT_PAGE.twoStep.heading }),
    ).not.toBeInTheDocument();
  });

  it('hides Change password for a Google-only account with no password', async () => {
    renderFor('user', false);
    await screen.findByText('me@example.com');
    expect(
      screen.queryByRole('heading', { name: ACCOUNT_PAGE.password.heading }),
    ).not.toBeInTheDocument();
  });
});

describe('/portal/account has no appearance, notification or consent settings (8 Dec 2026)', () => {
  it.each(['parent', 'student', 'tutor', 'admin'] as const)('%s', async (role) => {
    renderFor(role);
    expect(
      await screen.findByRole('heading', { name: ACCOUNT_PAGE.password.heading }),
    ).toBeInTheDocument();
    for (const absent of ['Appearance', 'Notifications', 'Your choices']) {
      expect(screen.queryByRole('heading', { name: absent })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('staff still get Two-step sign-in', async () => {
    renderFor('tutor');
    expect(
      await screen.findByRole('heading', { name: ACCOUNT_PAGE.twoStep.heading }),
    ).toBeInTheDocument();
  });
});
