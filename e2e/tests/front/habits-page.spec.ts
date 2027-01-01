import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { dto, signInWithMockedApi } from '../../support/habits-mock';

// T-033 in a real browser (CSS applied), with the API mocked at the network edge (see support/habits-mock.ts).

const ACTIVE = [
  dto(1, { name: 'Drink water' }),
  dto(2, { name: 'Gym', color: 'blue', icon: 'running', weekdays: [1, 3, 5] }),
  dto(3, { name: 'Read 20 minutes', color: 'lilac', icon: 'book' }),
];
const ARCHIVED = [
  dto(9, { name: 'Play chess', color: 'mustard', icon: 'study', archived_at: '2026-12-30T08:00:00+00:00' }),
];

test.describe('habits page', () => {
  test('an anonymous visit goes to /login and remembers /habits', async ({ page }) => {
    await page.goto('/habits');

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fhabits$/);
  });

  test('lists the active habits with their frequency, and keeps the archived ones collapsed', async ({ page }) => {
    const { requests } = await signInWithMockedApi(page, { active: ACTIVE, archived: ARCHIVED });
    await page.goto('/habits');

    await expect(page.getByRole('heading', { name: 'Habits', level: 1 })).toBeVisible();
    const list = page.getByRole('list', { name: 'Active habits' });
    await expect(list.getByRole('listitem')).toHaveCount(3);
    await expect(list).toContainText('Drink water');
    await expect(list).toContainText('Every day');
    await expect(list).toContainText('Mon · Wed · Fri');

    const toggle = page.getByRole('button', { name: /Archived/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('Play chess')).toHaveCount(0);
    expect(requests).toEqual(['GET /api/habits']);
  });

  test('opening the archived section loads and shows them, once', async ({ page }) => {
    const { requests } = await signInWithMockedApi(page, { active: ACTIVE, archived: ARCHIVED });
    await page.goto('/habits');
    const toggle = page.getByRole('button', { name: /Archived/ });

    await toggle.click();

    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toContainText('(1)');
    await expect(page.getByRole('list', { name: 'Archived habits' })).toContainText('Play chess');

    await toggle.click();
    await toggle.click();
    expect(requests.filter((r) => r.includes('archived=true'))).toHaveLength(1);
  });

  test('shows the empty state with a way to create the first habit', async ({ page }) => {
    await signInWithMockedApi(page, { active: [] });
    await page.goto('/habits');

    await expect(page.getByRole('heading', { name: 'No habits yet' })).toBeVisible();
    // The form page arrives with T-034; until then only the destination of the link can be checked.
    await expect(page.getByRole('link', { name: 'Create habit' })).toHaveAttribute('href', '/habits/new');
  });

  test('a failed load shows an alert and recovers with "Try again"', async ({ page }) => {
    await signInWithMockedApi(page, { active: ACTIVE, failures: 1 });
    await page.goto('/habits');

    const pageAlert = page.locator('main').getByRole('alert');
    await expect(pageAlert).toContainText("We couldn't load your habits");
    // One toast (from the error interceptor, for a 500) plus the alert of the page: never two toasts.
    await expect(page.locator('app-notification-host').getByRole('alert')).toHaveCount(1);

    await page.getByRole('button', { name: 'Try again' }).click();

    await expect(page.getByRole('list', { name: 'Active habits' }).getByRole('listitem')).toHaveCount(3);
    await expect(pageAlert).toHaveCount(0);
  });

  test('has no horizontal scrolling and no accessibility violations (axe), collapsed and expanded', async ({ page }) => {
    await signInWithMockedApi(page, { active: ACTIVE, archived: ARCHIVED });
    await page.goto('/habits');
    await expect(page.getByRole('list', { name: 'Active habits' })).toBeVisible();

    const collapsed = await new AxeBuilder({ page }).analyze();
    expect(collapsed.violations, JSON.stringify(collapsed.violations.map((v) => v.id))).toEqual([]);

    await page.getByRole('button', { name: /Archived/ }).click();
    await expect(page.getByRole('list', { name: 'Archived habits' })).toBeVisible();
    const expanded = await new AxeBuilder({ page }).analyze();
    expect(expanded.violations, JSON.stringify(expanded.violations.map((v) => v.id))).toEqual([]);

    const { scroll, viewport } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(viewport);
  });

  test('a long habit name is cut with an ellipsis instead of breaking the layout', async ({ page }) => {
    await signInWithMockedApi(page, { active: [dto(1, { name: 'A'.repeat(60) })] });
    await page.goto('/habits');

    await expect(page.getByRole('list', { name: 'Active habits' })).toBeVisible();
    const { scroll, viewport } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(viewport);
  });
});
