import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import {
  BUSINESS,
  FAMILY_CODE_CARD,
  MOCK_TESTS_LINK_CARD,
  PORTAL_ROUTES,
  ROUTES,
} from '@/constants';

import ParentHomePage from './parent-home';

vi.mock('@/services', () => ({
  giveConsent: vi.fn(),
  listChildAssignments: vi.fn(),
  listMyChildren: vi.fn(),
  listMyFamilyCodes: vi.fn(),
}));
vi.mock('./member-layout', () => ({
  usePortalAccess: () => ({ profile: { fullName: 'Pat Parent', role: 'parent' } }),
}));

describe('parent home, mock tests link (mock tests AC 8)', () => {
  it('links to the parent mock tests, even with no linked child yet', async () => {
    const Stub = createRoutesStub([
      {
        path: PORTAL_ROUTES.parent,
        Component: ParentHomePage,
        loader: () => ({ summaries: { ok: true, data: [] }, codes: [] }),
      },
    ]);
    render(<Stub initialEntries={[PORTAL_ROUTES.parent]} />);

    expect(await screen.findByRole('link', { name: MOCK_TESTS_LINK_CARD.link })).toHaveAttribute(
      'href',
      PORTAL_ROUTES.parentMockTests,
    );
  });
});

describe('parent home, family code', () => {
  function renderWith(codes: { code: string; studentNames: string[] }[]) {
    const Stub = createRoutesStub([
      {
        path: PORTAL_ROUTES.parent,
        Component: ParentHomePage,
        loader: () => ({ summaries: { ok: true, data: [] }, codes }),
      },
    ]);
    render(<Stub initialEntries={[PORTAL_ROUTES.parent]} />);
  }

  it('shows the family code, the PayID and a link to how to pay', async () => {
    renderWith([{ code: 'AJ-1001', studentNames: ['Aarav Demo'] }]);

    expect(await screen.findByText('AJ-1001')).toBeVisible();
    expect(screen.getByText(FAMILY_CODE_CARD.payId(BUSINESS.abn))).toBeVisible();
    for (const link of screen.getAllByRole('link', { name: FAMILY_CODE_CARD.more })) {
      expect(link).toHaveAttribute('href', ROUTES.pay);
    }
  });

  it('names the children for each code when there is more than one family', async () => {
    renderWith([
      { code: 'AJ-1001', studentNames: ['Aarav Demo'] },
      { code: 'AJ-1002', studentNames: ['Riya Demo'] },
    ]);

    expect(await screen.findByText('AJ-1002')).toBeVisible();
    expect(screen.getByText(FAMILY_CODE_CARD.codeLabelFor('Riya Demo'))).toBeVisible();
  });

  it('shows no card without a code', async () => {
    renderWith([]);

    await screen.findByRole('link', { name: MOCK_TESTS_LINK_CARD.link });
    expect(screen.queryByText(FAMILY_CODE_CARD.heading)).not.toBeInTheDocument();
  });
});
