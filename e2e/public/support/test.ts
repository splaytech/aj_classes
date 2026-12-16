// The test every public-site spec uses. No request leaves this machine: the services the pages
// talk to are faked, anything else is blocked and fails the test.

import { test as base, expect, type Page } from '@playwright/test';

export interface FakeServices {
  /** Bodies sent to the enquiry, lead and newsletter services. */
  enquiries: string[];
  leads: string[];
  subscriptions: string[];
  /** Set to false to make the enquiry service fail. */
  enquiriesWork: boolean;
}

const LOCAL_SUPABASE = 'http://127.0.0.1:55321';

export const test = base.extend<{ services: FakeServices }>({
  services: [
    async ({ context, baseURL }, use) => {
      const services: FakeServices = {
        enquiries: [],
        leads: [],
        subscriptions: [],
        enquiriesWork: true,
      };
      const blocked: string[] = [];
      const json = (body: unknown) => ({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
        body: JSON.stringify(body),
      });

      await context.route(
        (url) => url.origin !== new URL(baseURL ?? '').origin,
        (route) => {
          const request = route.request();
          const url = request.url();
          const body = request.postData() ?? '';
          if (url.startsWith('https://api.web3forms.com/')) {
            services.enquiries.push(body);
            const answer = json({ success: services.enquiriesWork });
            return route.fulfill({ ...answer, status: services.enquiriesWork ? 200 : 500 });
          }
          if (url.startsWith('https://app.convertkit.com/')) {
            services.subscriptions.push(body);
            return route.fulfill(json({ status: 'success' }));
          }
          if (url.startsWith(`${LOCAL_SUPABASE}/functions/v1/leads`)) {
            if (request.method() === 'POST') services.leads.push(body);
            return route.fulfill(json({ ok: true }));
          }
          // The news the home page and /posts read: none, so pages never change on their own.
          if (url.startsWith(`${LOCAL_SUPABASE}/rest/`)) return route.fulfill(json([]));
          blocked.push(url);
          return route.abort();
        },
      );
      await use(services);
      expect(blocked, 'requests to outside services').toEqual([]);
    },
    { auto: true },
  ],
});

/** Opens a page and waits until it has stopped changing. */
export async function openPage(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: 'networkidle' });
  // The news is read after the page arrives, and "network idle" can come before it is shown.
  await expect(page.getByText(/^Loading/)).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
}

export { expect };
