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

const PARENT_TERMS =
  'I agree to the Terms & Conditions, including fees and refunds, and the Privacy Policy, including emails and SMS from AJ Classes.';

describe('/portal/before-you-continue (promoted parents)', () => {
  it('shows the one parent Terms box from the setup form, with the policies opening in a new tab', async () => {
    renderAt(PORTAL_ROUTES.careTerms);
    expect(
      await screen.findByRole('heading', { name: CARE_TERMS_PAGE.heading }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByRole('checkbox', { name: PARENT_TERMS })).not.toBeChecked();
    expect(screen.getByText(CARE_TERMS_PAGE.choicesHint)).toBeInTheDocument();
    for (const [name, href] of [
      [JOIN_PAGE.parentTerms.termsLink, LEGAL_LINKS.terms],
      [JOIN_PAGE.parentTerms.privacyLink, LEGAL_LINKS.privacy],
    ] as const) {
      const link = screen.getByRole('link', { name: new RegExp(name) });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
    }
    expect(CARE_TERMS_PAGE.intro).not.toMatch(/health/i);
  });

  it('needs the box before anything is sent', async () => {
    const user = setupUser();
    renderAt(PORTAL_ROUTES.careTerms);
    await user.click(await screen.findByRole('button', { name: CARE_TERMS_PAGE.submit }));

    expect(screen.getAllByText(PORTAL_VALIDATION.agreementRequired)).toHaveLength(1);
    expect(acceptCareTerms).not.toHaveBeenCalled();
  });

  it('records the care terms and carries on to the page they were going to', async () => {
    const user = setupUser();
    renderAt(`${PORTAL_ROUTES.careTerms}?next=${encodeURIComponent(PORTAL_ROUTES.account)}`);
    await user.click(await screen.findByRole('checkbox', { name: PARENT_TERMS }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));

    expect(await screen.findByText('Account page')).toBeInTheDocument();
    expect(acceptCareTerms).toHaveBeenCalledWith({ health: true, pickup: true });
  });

  it('goes to the portal home when there is no safe next page', async () => {
    const user = setupUser();
    renderAt(`${PORTAL_ROUTES.careTerms}?next=${encodeURIComponent('https://evil.example')}`);
    await user.click(await screen.findByRole('checkbox', { name: PARENT_TERMS }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));
    expect(await screen.findByText('Portal home')).toBeInTheDocument();
  });

  it('shows the server refusal and stays on the page', async () => {
    vi.mocked(acceptCareTerms).mockResolvedValue({ ok: false, error: 'agreementRequired' });
    const user = setupUser();
    renderAt(PORTAL_ROUTES.careTerms);
    await user.click(await screen.findByRole('checkbox', { name: PARENT_TERMS }));
    await user.click(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit }));
    expect(await screen.findByText(PORTAL_ERRORS.agreementRequired)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: CARE_TERMS_PAGE.submit })).toBeEnabled();
  });
});
