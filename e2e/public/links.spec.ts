// Every link: each internal page, anchor and file a page points to must exist, and the home
// page's buttons must land where they say. Outside sites are checked by external.spec.ts.

import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { collectLinks, type PageLinks } from './support/links.js';
import { ALL_PAGES, INDEXED_PAGES, MISSING_PAGE, SITE_URL, WIDTHS } from './support/site.js';
import { expect, openPage, test } from './support/test.js';

test('every internal link, anchor and file exists', async ({ page, request }) => {
  test.setTimeout(180_000);
  const pages = new Map<string, PageLinks>();
  for (const path of ALL_PAGES) pages.set(path, await collectLinks(page, path));

  const problems: string[] = [];
  const checked = new Map<string, number>();
  const statusOf = async (path: string) => {
    if (!checked.has(path)) checked.set(path, (await request.get(path)).status());
    return checked.get(path);
  };

  for (const [from, { links, files }] of pages) {
    for (const href of [...links, ...files]) {
      if (/^(mailto|tel):/.test(href)) continue;
      const url = new URL(href.replace(SITE_URL, ''), new URL(from, page.url()));
      if (url.origin !== new URL(page.url()).origin) continue;
      // The canonical address of the 404 page is its own.
      const status = url.pathname === MISSING_PAGE ? 200 : await statusOf(url.pathname);
      if (status !== 200) problems.push(`${from} → ${href}: status ${status}`);
      const anchor = decodeURIComponent(url.hash.slice(1));
      const target = pages.get(url.pathname);
      if (anchor && !target?.ids.includes(anchor)) {
        problems.push(`${from} → ${href}: no element with id "${anchor}"`);
      }
    }
  }
  expect(problems).toEqual([]);
});

test('email and phone links are well formed', async ({ page }) => {
  const found = new Set<string>();
  for (const path of ALL_PAGES) {
    const { links } = await collectLinks(page, path);
    // A mailto may pre-fill a subject; the address is what has to be right.
    for (const href of links) if (/^(mailto|tel):/.test(href)) found.add(href.split('?')[0]!);
  }
  expect([...found].sort()).toEqual(['mailto:hello@ajclasses.com.au', 'tel:+61469800685']);
});

test('every page the build made is one this suite checks', () => {
  const build = fileURLToPath(new URL('../../apps/web/build/client', import.meta.url));
  const built = readdirSync(build, { recursive: true, encoding: 'utf8' })
    .filter((file) => file === 'index.html' || file.endsWith('/index.html'))
    .map((file) => `/${file.replace(/\/?index\.html$/, '')}`)
    // The 404 page is checked through MISSING_PAGE.
    .filter((path) => path !== '/404');
  expect(built.sort()).toEqual(ALL_PAGES.filter((path) => path !== MISSING_PAGE).sort());
});

test('the sitemap lists exactly the pages this suite checks', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]!).pathname,
  );
  expect(listed.sort()).toEqual([...INDEXED_PAGES].sort());
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
});

for (const [name, viewport] of Object.entries(WIDTHS)) {
  test.describe(`home buttons at ${name} width`, () => {
    test.use({ viewport });

    for (const [button, target] of [
      ['Ask a Question', 'ask-a-question'],
      ['Register Interest', 'contact'],
    ]) {
      test(`"${button}" lands on #${target}`, async ({ page }) => {
        await openPage(page, '/');
        await page.locator('#hero').getByRole('link', { name: button, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`#${target}$`));
        await expect(page.locator(`#${target}`)).toBeInViewport();
      });
    }
  });
}
