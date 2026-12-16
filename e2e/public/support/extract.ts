// Reads every word a page holds: its head tags, then each piece of text and each label, including
// text that is closed, off screen or only read aloud. One item per line, so a diff is readable.

import type { Page } from '@playwright/test';

export async function pageWords(page: Page): Promise<string> {
  const lines = await page.evaluate(() => {
    const found: string[] = [`title: ${document.title}`];
    const attribute = (element: Element, name: string) => element.getAttribute(name) ?? '';

    for (const meta of document.querySelectorAll('meta[name], meta[property]')) {
      const key = attribute(meta, 'name') || attribute(meta, 'property');
      if (key !== 'viewport') found.push(`meta ${key}: ${attribute(meta, 'content')}`);
    }
    for (const link of document.querySelectorAll('link[rel="canonical"]')) {
      found.push(`canonical: ${attribute(link, 'href')}`);
    }
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      const data: unknown = JSON.parse(script.textContent ?? 'null');
      found.push('structured data:', ...JSON.stringify(data, null, 2).split('\n'));
    }

    found.push('--- page ---');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ALL);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node instanceof Text) {
        if (!node.parentElement?.closest('script, style, noscript, template')) {
          found.push(node.textContent ?? '');
        }
      } else if (node instanceof Element) {
        for (const name of ['alt', 'aria-label', 'placeholder', 'title']) {
          if (node.hasAttribute(name)) found.push(`[${name}] ${attribute(node, name)}`);
        }
      }
    }
    return found;
  });

  return `${lines
    .map((line) => line.replace(/\s+$/g, '').replace(/^\s*\n\s*/, ''))
    .filter((line) => line.trim() !== '')
    .join('\n')
    .replace(/© \d{4}/g, '© <year>')}\n`;
}
