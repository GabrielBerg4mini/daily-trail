import { expect, test } from '@playwright/test';

test.describe('front: basic loading', () => {
  test('opens the SPA with the correct title and language', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Daily Trail/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('app-root')).toBeAttached();
  });

  test('serves the brand assets: SVG favicon, fallback icons and the logo', async ({ page, request }) => {
    await page.goto('/');

    await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', 'favicon.svg');
    for (const path of ['/favicon.svg', '/favicon.ico', '/apple-touch-icon.png', '/logo.svg', '/logo-mark.svg']) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect((await response.body()).length, path).toBeGreaterThan(100);
    }
    expect((await request.get('/favicon.svg')).headers()['content-type']).toContain('image/svg+xml');
  });

  test('shows the logo with an accessible name on the sign-in page', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('img', { name: 'Daily Trail' })).toBeVisible();
  });

  test('produces no console errors or page exceptions', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`exception: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`);
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    expect(problems).toEqual([]);
  });

  test('has no horizontal scrolling (RNF-02)', async ({ page }) => {
    await page.goto('/');

    const { scroll, viewport } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));

    expect(scroll).toBeLessThanOrEqual(viewport);
  });
});
