// Every page: loads cleanly, carries its search tags, fits the screen and passes the automated
// accessibility rules.

import AxeBuilder from '@axe-core/playwright';

import {
  ALL_PAGES,
  INDEXED_PAGES,
  MISSING_PAGE,
  SITE_URL,
  slugFor,
  WIDTHS,
} from './support/site.js';
import { expect, openPage, test } from './support/test.js';

for (const path of ALL_PAGES) {
  test(`loads cleanly: ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('response', (response) => {
      const isMissingPage = response.url().endsWith(MISSING_PAGE);
      if (response.status() >= 400 && !isMissingPage) errors.push(`${response.url()} failed`);
    });

    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(path === MISSING_PAGE ? 404 : 200);
    // The browser logs the 404 page's own status; that one is expected.
    const expected = path === MISSING_PAGE ? /status of 404/ : /$^/;
    expect(errors.filter((error) => !expected.test(error))).toEqual([]);

    await expect(page.locator('html')).toHaveAttribute('lang', /^en/);
    await expect(page.locator('h1')).toHaveCount(1);
    const images = await page
      .locator('img')
      .evaluateAll((all) =>
        (all as HTMLImageElement[])
          .filter((image) => !image.hasAttribute('alt'))
          .map((image) => image.src),
      );
    expect(images, 'images without alt text').toEqual([]);
  });
}

test('search tags are present, unique and point at the right page', async ({ page }) => {
  test.setTimeout(120_000);
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  for (const path of INDEXED_PAGES) {
    await openPage(page, path);
    const content = async (selector: string, name = 'content') => {
      await expect(page.locator(selector), `${path}: one ${selector}`).toHaveCount(1);
      return (await page.locator(selector).getAttribute(name)) ?? '';
    };
    const address = `${SITE_URL}${path === '/' ? '/' : path}`;
    expect(await content('link[rel="canonical"]', 'href'), path).toBe(address);
    expect(await content('meta[property="og:url"]'), path).toBe(address);
    expect(await content('meta[property="og:image"]'), path).toContain(SITE_URL);
    await content('meta[property="og:title"]');
    await expect(page.locator('meta[name="robots"][content*="noindex"]'), path).toHaveCount(0);

    titles.set(await page.title(), path);
    descriptions.set(await content('meta[name="description"]'), path);
  }
  expect(titles.size, 'every title is different').toBe(INDEXED_PAGES.length);
  expect(descriptions.size, 'every description is different').toBe(INDEXED_PAGES.length);
});

for (const [name, viewport] of Object.entries(WIDTHS)) {
  test.describe(`at ${name} width`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });

    for (const path of ALL_PAGES) {
      test(`${slugFor(path)}: no sideways scrolling, no accessibility violations`, async ({
        page,
      }) => {
        await openPage(page, path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, 'pixels wider than the screen').toBeLessThanOrEqual(0);

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(
          violations.map((v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target).join(' | ')}`),
        ).toEqual([]);
      });
    }
  });
}
