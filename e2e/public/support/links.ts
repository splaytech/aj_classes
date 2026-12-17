// Gathers what one page points to, and the ids other links can jump to.

import type { Page } from '@playwright/test';

import { openPage } from './test.js';

export interface PageLinks {
  links: string[];
  files: string[];
  ids: string[];
}

export async function collectLinks(page: Page, path: string): Promise<PageLinks> {
  await openPage(page, path);
  return page.evaluate(() => {
    const values = (selector: string, name: string) =>
      [...document.querySelectorAll(selector)].map((element) => element.getAttribute(name) ?? '');
    return {
      links: values('a[href]', 'href'),
      files: [
        ...values('img[src], script[src], source[src]', 'src'),
        ...values('link[href]', 'href'),
        ...values('meta[property="og:image"], meta[name="twitter:image"]', 'content'),
      ],
      ids: values('[id]', 'id'),
    };
  });
}
