import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ACCOUNT_DELETION, BUSINESS, PRIVACY, ROUTES, SEO } from '@/constants';
import { renderAt } from '@/test/render';

import DeleteAccountPage, { meta } from './delete-account';
import { publicSitemapPaths } from './sitemap';

vi.mock('@/lib/use-has-news', () => ({ useHasNews: () => false }));

describe('/delete-account (mobile app backend AC-9)', () => {
  it('says how to ask, with an e-mail link, and links to the Privacy Policy', () => {
    renderAt(<DeleteAccountPage />, ROUTES.deleteAccount);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(ACCOUNT_DELETION.heading);
    for (const section of ACCOUNT_DELETION.sections) {
      expect(screen.getByRole('heading', { name: section.heading })).toBeInTheDocument();
      expect(screen.getByText(section.text)).toBeInTheDocument();
    }
    const mail = screen
      .getAllByRole('link', { name: BUSINESS.email })
      .map((link) => link.getAttribute('href'));
    expect(mail).toContain(`mailto:${BUSINESS.email}?subject=Delete%20my%20AJ%20Classes%20account`);
    expect(screen.getByRole('link', { name: ACCOUNT_DELETION.privacyLink })).toHaveAttribute(
      'href',
      ROUTES.privacy,
    );
  });

  it('promises the same 30 days and keeps as the Privacy Policy', () => {
    const policy = PRIVACY.sections.find(
      (item) => item.heading === 'Closing an account and deleting information',
    );
    const page = ACCOUNT_DELETION.sections.map((section) => section.text).join(' ');
    for (const promise of [
      'within 30 days',
      'invoices for 5 years',
      'media consent',
      'can still include an invited person’s email address and a child’s name',
    ]) {
      expect(policy?.text).toContain(promise);
      expect(page).toContain(promise);
    }
    expect(policy?.link?.href).toBe(ROUTES.deleteAccount);
    // The activity log keeps names and addresses, so neither page may say "only" the law's records.
    expect(`${policy?.text} ${page}`).not.toContain('keep only');
  });

  it('is indexable by its own title and listed in the sitemap', () => {
    expect(
      meta().some((tag) => 'title' in tag && String(tag.title).includes(SEO.deleteAccount.title)),
    ).toBe(true);
    expect(publicSitemapPaths(false)).toContain(ROUTES.deleteAccount);
  });
});
