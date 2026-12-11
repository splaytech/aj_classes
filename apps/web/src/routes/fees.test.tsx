import { fireEvent, render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { FEES, ROUTES } from '@/constants';
import type { FeeYear } from '@/constants';
import routerConfig from '../../react-router.config';

import FeesPage from './fees';
import { publicSitemapPaths } from './sitemap';

const WEEKS = 10;
const years: readonly FeeYear[] = FEES.years;

function renderPage() {
  const Stub = createRoutesStub([{ path: ROUTES.fees, Component: FeesPage }]);
  render(<Stub initialEntries={[ROUTES.fees]} />);
}

describe('/fees', () => {
  it('shows one year at a time and switches with the picker', () => {
    renderPage();
    expect(screen.getByRole('region', { name: 'Year 7' })).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Year 12' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Year 12' }));

    const panel = screen.getByRole('region', { name: 'Year 12' });
    expect(within(panel).getByText('$750')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Year 7' })).toBeNull();
  });

  it('has 10-week totals that match the per-class price', () => {
    for (const { year, options, science } of years) {
      for (const option of options) {
        const total = option.perClass * option.classesPerWeek * WEEKS;
        expect(total, `Year ${year} ${option.name}`).toBe(option.total);
      }
      if (science) {
        expect(science.perClass * WEEKS, `Year ${year} Science`).toBe(science.total);
      }
    }
  });

  it('is pre-rendered and listed in the sitemap', () => {
    expect(routerConfig.prerender).toContain(ROUTES.fees);
    expect(publicSitemapPaths(false)).toContain(ROUTES.fees);
  });
});
