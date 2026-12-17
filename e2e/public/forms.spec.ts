// The two public forms and the phone menu. The services behind the forms are fakes.

import { WIDTHS } from './support/site.js';
import { expect, openPage, test } from './support/test.js';

test.beforeEach(async ({ page }) => {
  await openPage(page, '/');
});

test('an empty enquiry shows errors, focuses the first and sends nothing', async ({
  page,
  services,
}) => {
  await page.locator('#ask-a-question').getByRole('button').click();
  await expect(page.locator('#contact-name')).toBeFocused();
  await expect(page.locator('#contact-name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#contact-email')).toHaveAttribute('aria-invalid', 'true');
  expect(services.enquiries).toEqual([]);
});

for (const [field, value] of [
  ['email', 'parent@'],
  ['phone', '12ab'],
]) {
  test(`a wrong ${field} is refused`, async ({ page, services }) => {
    await page.locator('#contact-name').fill('Test Parent');
    await page.locator('#contact-email').fill('parent@example.test');
    await page.locator(`#contact-${field}`).fill(value!);
    await page.locator('#ask-a-question').getByRole('button').click();
    await expect(page.locator(`#contact-${field}`)).toHaveAttribute('aria-invalid', 'true');
    expect(services.enquiries).toEqual([]);
  });
}

test('a good enquiry is sent once and thanked', async ({ page, services }) => {
  await page.locator('#contact-name').fill('Test Parent');
  await page.locator('#contact-email').fill('parent@example.test');
  await page.locator('#ask-a-question').getByRole('button').click();
  await expect(page.locator('#contact').getByRole('status')).toBeVisible();
  expect(services.enquiries).toHaveLength(1);
  expect(services.enquiries[0]).toContain('parent@example.test');
});

test('when sending fails, the form says so and keeps what was typed', async ({
  page,
  services,
}) => {
  services.enquiriesWork = false;
  await page.locator('#contact-name').fill('Test Parent');
  await page.locator('#contact-email').fill('parent@example.test');
  await page.locator('#ask-a-question').getByRole('button').click();
  await expect(page.locator('#ask-a-question').getByRole('alert')).toBeVisible();
  await expect(page.locator('#contact-email')).toHaveValue('parent@example.test');
});

test('the newsletter form refuses a bad address and accepts a good one', async ({
  page,
  services,
}) => {
  const form = page.locator('footer form');
  await form.getByRole('textbox').fill('nope');
  await form.getByRole('button').click();
  await expect(form.getByRole('alert')).toBeVisible();
  expect(services.subscriptions).toEqual([]);
  await form.getByRole('textbox').fill('parent@example.test');
  await form.getByRole('button').click();
  await expect(page.locator('footer').getByRole('status')).toBeVisible();
  expect(services.subscriptions).toHaveLength(1);
});

test.describe('on a phone', () => {
  test.use({ viewport: WIDTHS.mobile });

  test('the menu opens, leads somewhere and closes', async ({ page }) => {
    await page.getByRole('button', { name: /open menu/i }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Contact' }).first().click();
    await expect(page).toHaveURL(/#contact$/);
    await expect(page.locator('#contact')).toBeInViewport();
    await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible();
  });
});
