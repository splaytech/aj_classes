// What the public site is made of, and the widths it is checked at.

export const SITE_URL = 'https://ajclasses.com.au';

/** Pages listed in the sitemap. A test compares the two, so a new page must be added here. */
export const INDEXED_PAGES = [
  '/',
  '/programmes/selective-entry',
  '/programmes/interviews',
  '/programmes/seal-and-scholarships',
  '/programmes/naplan',
  '/programmes/icas',
  '/programmes/maths-science-english',
  '/programmes/vce',
  '/programmes/vce-subject-selection',
  '/programmes/ucat-and-gamsat',
  '/resources',
  '/resources/victorian-selective-entry-exam',
  '/resources/naplan-for-parents',
  '/resources/victorian-school-scholarships',
  '/tutoring/melbourne-west',
  '/tutoring/melbourne-north',
  '/tutoring/truganina',
  '/tutoring/williams-landing',
  '/tutoring/craigieburn',
  '/privacy',
  '/terms',
  '/delete-account',
  '/careers',
  '/fees',
  '/make-up-classes',
  '/videos',
  '/posts',
];

/** A made-up address, which must show the 404 page. */
export const MISSING_PAGE = '/no-such-page';

/** Real pages that are deliberately left out of the sitemap, plus the 404 page. */
export const UNLISTED_PAGES = ['/policies', '/subscribed', '/pay', MISSING_PAGE];

export const ALL_PAGES = [...INDEXED_PAGES, ...UNLISTED_PAGES];

export const WIDTHS = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
};

/** "/programmes/vce" → "programmes-vce", for snapshot file names. */
export function slugFor(path: string): string {
  return path === '/' ? 'home' : path.slice(1).replaceAll('/', '-');
}
