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
    // Evidência só quando algo falha: trace (linha do tempo navegável) e print.
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // O container já isola o navegador; o sandbox do Chrome exige privilégios que ele não tem.
    launchOptions: { args: ['--no-sandbox'] },
  },
  projects: [
    // Google Chrome (Chromium) no desktop.
    { name: 'chrome-desktop', use: { ...devices['Desktop Chrome'] } },
    // Celular com a largura mínima do projeto (RNF-02: 360 px).
    {
      name: 'chrome-mobile-360',
      use: { ...devices['Pixel 5'], viewport: { width: 360, height: 740 } },
    },
  ],
});
