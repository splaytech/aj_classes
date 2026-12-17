// Every word: each page's text and head tags must match its saved copy in __snapshots__/.
// A wording change fails here until the saved copy is updated on purpose (see README.md).

import { pageWords } from './support/extract.js';
import { ALL_PAGES, slugFor } from './support/site.js';
import { expect, openPage, test } from './support/test.js';

for (const path of ALL_PAGES) {
  test(`words: ${path}`, async ({ page }) => {
    await openPage(page, path);
    expect(await pageWords(page)).toMatchSnapshot(`${slugFor(path)}.txt`);
  });
}

test('words: form errors and thank-you messages', async ({ page }) => {
  await openPage(page, '/');
  const messages: string[] = [];
  const form = page.locator('#ask-a-question');
  await form.getByRole('button').click();
  messages.push(await form.innerText());

  await page.locator('#contact-name').fill('Test Parent');
  await page.locator('#contact-email').fill('parent@example.test');
  await form.getByRole('button').click();
  messages.push(await page.locator('#contact').getByRole('status').innerText());

  const newsletter = page.locator('footer form');
  await newsletter.getByRole('button').click();
  messages.push(await newsletter.innerText());

  expect(`${messages.join('\n---\n')}\n`).toMatchSnapshot('form-messages.txt');
});
