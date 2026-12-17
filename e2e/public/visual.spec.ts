// Every pixel: a full-page screenshot of each page at phone, tablet and desktop width must match
// its baseline in __screenshots__/<platform>/.

import type { Page } from '@playwright/test';

import { ALL_PAGES, slugFor, WIDTHS } from './support/site.js';
import { expect, openPage, test } from './support/test.js';

// A fixed "now", so nothing on a page changes from one day to the next.
const FROZEN_TIME = new Date('2026-01-15T12:00:00+11:00');

/** Loads every lazy image and freezes the footer's year. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager';
    await Promise.all([...document.images].map((image) => image.decode()));

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement?.closest('footer');
      if (parent && /^(©\s*)?20\d\d$/.test(node.textContent?.trim() ?? '')) {
        node.textContent = node.textContent!.replace(/20\d\d/, '2026');
      }
    }
  });
}

for (const [name, viewport] of Object.entries(WIDTHS)) {
  test.describe(`pixels at ${name} width`, () => {
    // Reduced motion stops the hero slideshow on its first slide.
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } });

    for (const path of ALL_PAGES) {
      test(`pixels: ${path}`, async ({ page }) => {
        await page.clock.setFixedTime(FROZEN_TIME);
        await openPage(page, path);
        await settle(page);
        await expect(page).toHaveScreenshot(`${slugFor(path)}-${name}.png`, { fullPage: true });
      });
    }
  });
}
