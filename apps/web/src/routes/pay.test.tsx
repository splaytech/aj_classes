import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { BUSINESS, PAY_PAGE, ROUTES } from '@/constants';
import routerConfig from '../../react-router.config';

import PayPage from './pay';

function renderPage() {
  const Stub = createRoutesStub([{ path: ROUTES.pay, Component: PayPage }]);
  render(<Stub initialEntries={[ROUTES.pay]} />);
}

describe('/pay', () => {
  it('gives the PayID, the name the bank shows and the three steps', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: PAY_PAGE.heading })).toBeVisible();
    expect(screen.getByText(BUSINESS.abn)).toBeVisible();
    expect(screen.getByText(PAY_PAGE.details.type)).toBeVisible();
    expect(screen.getByText(BUSINESS.name)).toBeVisible();
    for (const step of PAY_PAGE.steps) {
      expect(screen.getByRole('heading', { level: 3, name: step.title })).toBeVisible();
    }
  });

  it('links to the fees page and to our e-mail', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: PAY_PAGE.feesLink })).toHaveAttribute(
      'href',
      ROUTES.fees,
    );
    expect(screen.getByRole('link', { name: PAY_PAGE.help.link })).toHaveAttribute(
      'href',
      `mailto:${BUSINESS.email}`,
    );
  });

  it('is pre-rendered', () => {
    expect(routerConfig.prerender).toContain(ROUTES.pay);
  });
});
