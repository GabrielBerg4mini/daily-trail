import { expect, test } from '@playwright/test';

test.describe('front: basic loading', () => {
  test('opens the SPA with the correct title and language', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('TrilhaDiária');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('app-root')).toBeAttached();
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
