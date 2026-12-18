import { render, screen, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { FEES, MAKE_UP_POLICY, POLICIES_PAGE, ROUTES, SEO } from '@/constants';
import routerConfig from '../../react-router.config';

import FeesPage from './fees';
import MakeUpClassesPage, { meta } from './make-up-classes';
import PoliciesPage from './policies';
import { publicSitemapPaths } from './sitemap';

function renderAt(path: string, Component: () => React.JSX.Element) {
  const Stub = createRoutesStub([{ path, Component }]);
  render(<Stub initialEntries={[path]} />);
}

describe('/make-up-classes', () => {
  it('shows the policy exactly as the business wrote it', () => {
    renderAt(ROUTES.makeUpClasses, MakeUpClassesPage);
    const article = screen.getByRole('article');
    expect(
      Array.from(article.querySelectorAll('h1, h2, p, li'), (node) => node.textContent),
    ).toEqual([
      'AJ Classes make-up class policy',
      'Dear parents and guardians,',
      'We understand that illness, family commitments and school events can sometimes keep a child from class. We would be grateful if you could kindly take note of the following.',
      'Please note that we do not offer make-up classes. We are truly sorry for any inconvenience and are grateful for your understanding.',
      'If your child misses a class',
      'We will gladly send you all the relevant worksheets from that lesson.',
      'We humbly request that you take responsibility for helping your child complete them and catch up on the missed learning.',
      'How you can help',
      'Please encourage your child to complete the worksheets before the next class.',
      'If anything in the worksheets is unclear, please feel welcome to ask us.',
      'We sincerely appreciate your understanding and support. Working together, we can help your child continue to learn with confidence.',
    ]);
    expect(within(article).getAllByRole('list')).toHaveLength(2);
  });

  it('has its own title, is pre-rendered and is listed in the sitemap', () => {
    expect(meta()).toContainEqual(
      expect.objectContaining({ title: expect.stringContaining(SEO.makeUpClasses.title) }),
    );
    expect(routerConfig.prerender).toContain(ROUTES.makeUpClasses);
    expect(publicSitemapPaths(false)).toContain(ROUTES.makeUpClasses);
  });

  it('is linked from the fees page, next to the refund terms', () => {
    renderAt(ROUTES.fees, FeesPage);
    expect(screen.getByRole('link', { name: FEES.makeUpLink })).toHaveAttribute(
      'href',
      ROUTES.makeUpClasses,
    );
  });

  it('is listed with our other policies', () => {
    renderAt(ROUTES.policies, PoliciesPage);
    expect(screen.getByRole('link', { name: MAKE_UP_POLICY.label })).toHaveAttribute(
      'href',
      ROUTES.makeUpClasses,
    );
    expect(POLICIES_PAGE.items.map((item) => item.href)).toContain(ROUTES.makeUpClasses);
  });
});
