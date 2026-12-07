import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  JOIN_PAGE,
  POLICY_UPDATE_PAGE,
  PORTAL_ROUTES,
  PORTAL_VALIDATION,
  ROUTES,
} from '@/constants';
import type { AppRole } from '@/constants';
import { acceptPolicyUpdate } from '@/services';
import { setupUser } from '@/test/user';

import PolicyUpdatePage from './policy-update';

vi.mock('@/services', () => ({ acceptPolicyUpdate: vi.fn(), signOut: vi.fn() }));
vi.mock('@/lib/portal-guard', () => ({ guardPortalPage: vi.fn() }));

function renderFor(role: AppRole) {
  const Stub = createRoutesStub([
    {
      path: PORTAL_ROUTES.policyUpdate,
      Component: PolicyUpdatePage,
      loader: () => ({ role }),
    },
    { path: PORTAL_ROUTES.root, Component: () => <p>Portal home</p> },
  ]);
  render(<Stub initialEntries={[PORTAL_ROUTES.policyUpdate]} />);
}

beforeEach(() =>
  vi.mocked(acceptPolicyUpdate).mockReset().mockResolvedValue({ ok: true, data: undefined }),
);

describe('/portal/policy-update', () => {
  it.each(['parent', 'user'] as const)(
    '%s: one box for everything, with a link to all our policies',
    async (role) => {
      renderFor(role);
      const box = await screen.findByRole('checkbox');
      expect(box).not.toBeChecked();
      expect(screen.getAllByRole('checkbox')).toHaveLength(1);
      expect(
        screen.getByText(JOIN_PAGE.parentTerms.afterWithConsents, { exact: false }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: JOIN_PAGE.parentTerms.policiesLink }),
      ).toHaveAttribute('href', ROUTES.policies);
    },
  );

  it.each(['student', 'tutor', 'admin'] as const)('%s: the two policies only', async (role) => {
    renderFor(role);
    await screen.findByRole('checkbox');
    expect(
      screen.queryByText(JOIN_PAGE.parentTerms.afterWithConsents, { exact: false }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: POLICY_UPDATE_PAGE.terms.policiesLink }),
    ).toHaveAttribute('href', ROUTES.policies);
  });

  it('will not carry on until the box is ticked, then accepts and goes on', async () => {
    const user = setupUser();
    renderFor('parent');
    await user.click(await screen.findByRole('button', { name: POLICY_UPDATE_PAGE.submit }));
    expect(screen.getByText(PORTAL_VALIDATION.agreementRequired)).toBeInTheDocument();
    expect(acceptPolicyUpdate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: POLICY_UPDATE_PAGE.submit }));
    expect(acceptPolicyUpdate).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Portal home')).toBeInTheDocument();
  });
});
