// Links to other sites. Run on request only (CHECK_EXTERNAL=1), so a slow or bot-shy site never
// fails a pull request. Only a clearly dead link fails: not found, gone, or no such host.

import { collectLinks } from './support/links.js';
import { ALL_PAGES, SITE_URL } from './support/site.js';
import { expect, test } from './support/test.js';

test.skip(!process.env.CHECK_EXTERNAL, 'set CHECK_EXTERNAL=1 to call other sites');

const DEAD = [404, 410];

test('links to other sites are not dead', async ({ page, request }, testInfo) => {
  test.setTimeout(300_000);
  const outside = new Set<string>();
  for (const path of ALL_PAGES) {
    for (const href of (await collectLinks(page, path)).links) {
      if (href.startsWith('https://') && !href.startsWith(SITE_URL)) outside.add(href);
    }
  }

  const dead: string[] = [];
  for (const url of outside) {
    const answer = await request.get(url, { timeout: 20_000 }).then(
      (response) => String(response.status()),
      (error: Error) => error.message.split('\n')[0]!,
    );
    testInfo.annotations.push({ type: 'external', description: `${answer} ${url}` });
    console.log(`${answer}  ${url}`);
    if (DEAD.includes(Number(answer)) || answer.includes('ENOTFOUND')) dead.push(url);
  }
  expect(dead).toEqual([]);
});
