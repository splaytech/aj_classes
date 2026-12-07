import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { POLICIES_PAGE, ROUTES } from '@/constants';
import { publicSitemapPaths } from './sitemap';

import PoliciesPage, { meta } from './policies';

describe('/policies', () => {
  it('lists the Terms and the Privacy Policy and says how to opt out', () => {
    const Stub = createRoutesStub([{ path: ROUTES.policies, Component: PoliciesPage }]);
    render(<Stub initialEntries={[ROUTES.policies]} />);
    expect(
      screen.getByRole('heading', { level: 1, name: POLICIES_PAGE.heading }),
    ).toBeInTheDocument();
    for (const item of POLICIES_PAGE.items) {
      const links = screen.getAllByRole('link', { name: item.label }); // the site menu has them too
      expect(links.some((link) => link.getAttribute('href') === item.href)).toBe(true);
    }
    for (const line of POLICIES_PAGE.covers) expect(screen.getByText(line)).toBeInTheDocument();
    expect(screen.getByText(POLICIES_PAGE.choices)).toBeInTheDocument();
    expect(POLICIES_PAGE.choices).toContain('hello@ajclasses.com.au');
  });

  it('is public but kept out of search results and the sitemap', () => {
    expect(meta()).toContainEqual({ name: 'robots', content: 'noindex' });
    expect(publicSitemapPaths(true)).not.toContain(ROUTES.policies);
    expect(publicSitemapPaths(false)).not.toContain(ROUTES.policies);
  });
});
