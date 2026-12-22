import { defineConfig, devices } from '@playwright/test';

import { FRONT_URL } from './support/urls';

export default defineConfig({
  testDir: './tests',
  globalSetup: './support/wait-for-stack.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: FRONT_URL,
    // Evidence only when something fails: trace (navigable timeline) and screenshot.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // The container already isolates the browser; Chrome's sandbox requires privileges it does not have.
    launchOptions: { args: ['--no-sandbox'] },
  },
  projects: [
    // Google Chrome (Chromium) on desktop.
    { name: 'chrome-desktop', use: { ...devices['Desktop Chrome'] } },
    // Phone with the project's minimum width (RNF-02: 360 px).
    {
      name: 'chrome-mobile-360',
      use: { ...devices['Pixel 5'], viewport: { width: 360, height: 740 } },
    },
  ],
});
