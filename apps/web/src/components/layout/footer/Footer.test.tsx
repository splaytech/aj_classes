import { act, screen, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  A11Y,
  APP_CONFIG,
  FEES,
  VIDEOS,
  BUSINESS_ADDRESS,
  FOOTER,
  FOOTER_PORTAL,
  NAV,
  RESOURCES,
  ROUTES,
  SECTION_IDS,
  AREAS,
  AREA_PAGE,
  sectionLink,
  areaPath,
} from '@/constants';
import { getVisibleSocialLinks } from '@/lib/social';
import { useHasNews } from '@/lib/use-has-news';
import { renderAt } from '@/test/render';

import { Footer } from './Footer';

vi.mock('@/lib/use-has-news', () => ({ useHasNews: vi.fn(() => false) }));

beforeEach(() => {
  vi.mocked(useHasNews).mockReturnValue(false);
});

describe('footer News link (ADR-0001)', () => {
  it('links to /posts when there is news (AC-1.9)', () => {
    vi.mocked(useHasNews).mockReturnValue(true);
    renderAt(<Footer />);
    expect(screen.getByRole('link', { name: FOOTER.newsLink })).toHaveAttribute(
      'href',
      ROUTES.posts,
    );
  });

  it('is not shown when there is no news, or the check failed (AC-1.6, AC-1.9)', () => {
    renderAt(<Footer />);
    expect(screen.queryByRole('link', { name: FOOTER.newsLink })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: FOOTER.privacyLink })).toBeInTheDocument();
  });
});

describe('footer contact and follow links (Google Business Profile match)', () => {
  it('shows the same street address as the structured data', () => {
    renderAt(<Footer />);
    expect(screen.getByText(BUSINESS_ADDRESS)).toBeInTheDocument();
  });

  it('links every live social account in a new tab', () => {
    renderAt(<Footer />);
    const list = screen.getByRole('list', { name: A11Y.socialLinks });
    const hrefs = within(list)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(getVisibleSocialLinks().map((link) => link.url));
    for (const link of within(list).getAllByRole('link')) {
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });
});

describe('footer tutoring areas (local-seo.md)', () => {
  it('links to the west and north area pages, one click from any page', () => {
    renderAt(<Footer />);
    const nav = screen.getByRole('navigation', { name: AREA_PAGE.footerLabel });
    const hrefs = within(nav)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(AREAS.map((area) => areaPath(area.slug)));
  });

  it('labels the links with the direction alone, under the heading', () => {
    renderAt(<Footer />);
    const nav = screen.getByRole('navigation', { name: AREA_PAGE.footerLabel });
    const labels = within(nav)
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(labels).toEqual(["Melbourne's West", "Melbourne's North"]);
  });
});

describe('footer copyright year', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it('matches the saved page when opened in a later year, then shows that year', async () => {
    const page = (
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(page);
    document.body.append(container);
    vi.useFakeTimers({ now: new Date('2099-06-01T12:00:00Z'), toFake: ['Date'] });

    const onRecoverableError = vi.fn();
    const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(screen.getByText(FOOTER.copyright(2099))).toBeInTheDocument();
    act(() => root.unmount());
  });
});

describe('footer FAQ link (2026-10-30 tidy)', () => {
  it('links to the home page FAQ section', () => {
    renderAt(<Footer />);
    expect(screen.getByRole('link', { name: FOOTER.faqLink })).toHaveAttribute(
      'href',
      sectionLink(SECTION_IDS.faq),
    );
  });
});

describe('footer legal row (we-are-hiring)', () => {
  // The Resources link always shows, so its parent is the legal row whatever the flags are.
  function legalRowLinkTexts(): string[] {
    const row = screen.getByRole('link', { name: RESOURCES.footerLink }).parentElement;
    if (!row) throw new Error('legal row not found');
    return within(row)
      .getAllByRole('link')
      .map((link) => link.textContent ?? '');
  }

  function expectedOrder(hasNews: boolean): string[] {
    return [
      ...(hasNews ? [FOOTER.newsLink] : []),
      FEES.navLabel,
      VIDEOS.footerLabel,
      FOOTER.faqLink,
      RESOURCES.footerLink,
      NAV.careersLink.label,
      FOOTER.privacyLink,
      ...(APP_CONFIG.features.portal ? [FOOTER_PORTAL.signIn] : []),
    ];
  }

  it('links to /careers in the same tab (AC-1, AC-2)', () => {
    renderAt(<Footer />);
    const link = screen.getByRole('link', { name: NAV.careersLink.label });
    expect(link).toHaveAttribute('href', ROUTES.careers);
    expect(NAV.careersLink.href).toBe(ROUTES.careers);
    expect(link).not.toHaveAttribute('target');
  });

  it.each([false, true])(
    'sits between Resources and Privacy Policy (news %s) (AC-3)',
    (hasNews) => {
      vi.mocked(useHasNews).mockReturnValue(hasNews);
      renderAt(<Footer />);
      expect(legalRowLinkTexts()).toEqual(expectedOrder(hasNews));
    },
  );
});
