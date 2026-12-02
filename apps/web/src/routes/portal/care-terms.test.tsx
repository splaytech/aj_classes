import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CARE_TERMS_PAGE,
  JOIN_PAGE,
  LEGAL_LINKS,
  PORTAL_ERRORS,
  PORTAL_ROUTES,
  PORTAL_VALIDATION,
} from '@/constants';
import { acceptCareTerms } from '@/services';
import { setupUser } from '@/test/user';

import CareTermsPage from './care-terms';

vi.mock('@/services', () => ({
  acceptCareTerms: vi.fn(),
  signOut: vi.fn(),
}));

function renderAt(path: string) {
  const Stub = createRoutesStub([
    { path: PORTAL_ROUTES.careTerms, Component: CareTermsPage, loader: () => null },
    { path: PORTAL_ROUTES.root, Component: () => <p>Portal home</p> },
    { path: PORTAL_ROUTES.account, Component: () => <p>Account page</p> },
  ]);
  render(<Stub initialEntries={[path]} />);
}

beforeEach(() => {
  vi.mocked(acceptCareTerms).mockReset().mockResolvedValue({ ok: true, data: undefined });
});

describe('/portal/before-you-continue (promoted parents)', () => {
  it('shows the two care boxes from the setup form, with the policies opening in a new tab', async () => {
    renderAt(PORTAL_ROUTES.careTerms);
    expect(
      await screen.findByRole('heading', { name: CARE_TERMS_PAGE.heading }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.health })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.pickup })).not.toBeChecked();
    for (const [name, href] of [
      [CARE_TERMS_PAGE.legal.termsLink, LEGAL_LINKS.terms],
      [CARE_TERMS_PAGE.legal.privacyLink, LEGAL_LINKS.privacy],
    ] as const) {
      const link = screen.getByRole('link', { name: new RegExp(name) });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
    }
  });

  it('needs both boxes before anything is sent', async () => {
    const user = setupUser();
    renderAt(PORTAL_ROUTES.careTerms);
    await user.click(await screen.findByRole('checkbox', { name: JOIN_PAGE.agreements.health }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));

    expect(screen.getAllByText(PORTAL_VALIDATION.agreementRequired)).toHaveLength(1);
    expect(acceptCareTerms).not.toHaveBeenCalled();
  });

  it('records both and carries on to the page they were going to', async () => {
    const user = setupUser();
    renderAt(`${PORTAL_ROUTES.careTerms}?next=${encodeURIComponent(PORTAL_ROUTES.account)}`);
    await user.click(await screen.findByRole('checkbox', { name: JOIN_PAGE.agreements.health }));
    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.pickup }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));

    expect(await screen.findByText('Account page')).toBeInTheDocument();
    expect(acceptCareTerms).toHaveBeenCalledWith({ health: true, pickup: true });
  });

  it('goes to the portal home when there is no safe next page', async () => {
    const user = setupUser();
    renderAt(`${PORTAL_ROUTES.careTerms}?next=${encodeURIComponent('https://evil.example')}`);
    await user.click(await screen.findByRole('checkbox', { name: JOIN_PAGE.agreements.health }));
    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.pickup }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));
    expect(await screen.findByText('Portal home')).toBeInTheDocument();
  });

  it('shows the server refusal and stays on the page', async () => {
    vi.mocked(acceptCareTerms).mockResolvedValue({ ok: false, error: 'agreementRequired' });
    const user = setupUser();
    renderAt(PORTAL_ROUTES.careTerms);
    await user.click(await screen.findByRole('checkbox', { name: JOIN_PAGE.agreements.health }));
    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.pickup }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));
    expect(await screen.findByText(PORTAL_ERRORS.agreementRequired)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit })).toBeEnabled();
  });
});
