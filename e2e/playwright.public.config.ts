// The public website suite (public/README.md): words, pixels, links, forms, search tags and
// accessibility, on a local production build. It needs no database and calls no outside service.

import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PUBLIC_SITE_PORT ?? 4174);
const URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './public',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  // Words are the same everywhere; pixels depend on the machine's fonts, so one set per platform.
  snapshotPathTemplate: '{testDir}/__snapshots__/{arg}{ext}',
  updateSnapshots: 'none',
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      pathTemplate: '{testDir}/__screenshots__/{platform}/{arg}{ext}',
      animations: 'disabled',
      maxDiffPixels: 0,
    },
  },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: URL,
    locale: 'en-AU',
    timezoneId: 'Australia/Melbourne',
    colorScheme: 'light',
    deviceScaleFactor: 1,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `node public/support/build-and-serve.mjs ${PORT}`,
    url: URL,
    // Never reuse: a server left running could be serving an older build.
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
