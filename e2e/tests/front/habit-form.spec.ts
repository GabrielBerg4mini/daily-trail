import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { dto, signInWithMockedApi } from '../../support/habits-mock';

// T-034 in a real browser (CSS applied), with the API mocked at the network edge.

const nameField = (page: Page) => page.getByLabel('Name');
const save = (page: Page) => page.getByRole('button', { name: 'Save habit' });
const toasts = (page: Page) => page.locator('app-notification-host');

test.describe('new habit', () => {
  test('an anonymous visit goes to /login and remembers the form', async ({ page }) => {
    await page.goto('/habits/new');

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fhabits%2Fnew$/);
  });

  test('creates a habit with the chosen color, icon and days, confirms it and goes back to the list', async ({ page }) => {
    const created = dto(11, { name: 'Gym', color: 'blue', icon: 'running', weekdays: [1, 3] });
    const api = await signInWithMockedApi(page, { active: [created] }, (method) =>
      method === 'POST' ? { status: 201, json: { data: created } } : undefined,
    );
    await page.goto('/habits/new');

    await expect(save(page)).toBeDisabled();
    await nameField(page).fill('  Gym  ');
    await page.getByRole('radio', { name: 'Blue' }).click();
    await page.getByRole('radio', { name: 'Running' }).click();
    await page.getByLabel('Specific days').check();
    await page.getByRole('button', { name: /^Mon/ }).click();
    await page.getByRole('button', { name: /^Wed/ }).click();
    await expect(save(page)).toBeEnabled();
    await save(page).click();

    await expect(page).toHaveURL(/\/habits$/);
    await expect(toasts(page)).toContainText('Habit created.');
    await expect(page.getByRole('list', { name: 'Active habits' })).toContainText('Gym');
    expect(api.bodies).toEqual([{ name: 'Gym', color: 'blue', icon: 'running', weekdays: [1, 3] }]);
  });

  test('"Every day" sends all seven days', async ({ page }) => {
    const api = await signInWithMockedApi(page, {}, (method) =>
      method === 'POST' ? { status: 201, json: { data: dto(1) } } : undefined,
    );
    await page.goto('/habits/new');

    await nameField(page).fill('Drink water');
    await save(page).click();

    await expect(page).toHaveURL(/\/habits$/);
    expect(api.bodies[0]).toMatchObject({ weekdays: [1, 2, 3, 4, 5, 6, 7], color: 'coral', icon: 'water' });
  });

  test('explains a name that is too short only after the field is touched, and blocks saving', async ({ page }) => {
    await signInWithMockedApi(page);
    await page.goto('/habits/new');

    await expect(page.getByText('Use between 2 and 60 characters.')).toHaveCount(0);
    await nameField(page).fill('a');
    await nameField(page).blur();

    await expect(page.getByText('Use between 2 and 60 characters.')).toBeVisible();
    await expect(save(page)).toBeDisabled();
  });

  test('"Specific days" with no day picked blocks saving and says why', async ({ page }) => {
    await signInWithMockedApi(page);
    await page.goto('/habits/new');
    await nameField(page).fill('Gym');

    await page.getByLabel('Specific days').check();
    await page.getByRole('button', { name: /^Mon/ }).click();
    await page.getByRole('button', { name: /^Mon/ }).click();
    // The picker explains itself once the focus leaves the group.
    await nameField(page).focus();

    await expect(page.getByText('Select at least one day')).toBeVisible();
    await expect(save(page)).toBeDisabled();
  });

  test('shows what the server said about a field (422) and lets the person fix it', async ({ page }) => {
    const api = await signInWithMockedApi(page, {}, (method) =>
      method === 'POST'
        ? {
            status: 422,
            json: { code: 'VALIDATION_ERROR', message: 'invalid', errors: { name: ['This name is not allowed.'] } },
          }
        : undefined,
    );
    await page.goto('/habits/new');
    await nameField(page).fill('Forbidden');

    await save(page).click();

    await expect(page.getByText('This name is not allowed.')).toBeVisible();
    await expect(page).toHaveURL(/\/habits\/new$/);
    await expect(save(page)).toBeDisabled();

    await nameField(page).fill('Allowed');
    await expect(page.getByText('This name is not allowed.')).toHaveCount(0);
    await expect(save(page)).toBeEnabled();
    expect(api.bodies).toHaveLength(1);
  });

  test('Cancel goes back to the list without saving', async ({ page }) => {
    const api = await signInWithMockedApi(page);
    await page.goto('/habits/new');
    await nameField(page).fill('Something');

    await page.getByRole('link', { name: 'Cancel' }).click();

    await expect(page).toHaveURL(/\/habits$/);
    expect(api.bodies).toEqual([]);
  });

  test('has no horizontal scrolling and no accessibility violations (axe), with every day and specific days', async ({ page }) => {
    await signInWithMockedApi(page);
    await page.goto('/habits/new');
    await expect(nameField(page)).toBeVisible();

    const everyDay = await new AxeBuilder({ page }).analyze();
    expect(everyDay.violations, JSON.stringify(everyDay.violations.map((v) => v.id))).toEqual([]);

    await nameField(page).fill('a');
    await nameField(page).blur();
    await page.getByLabel('Specific days').check();
    await page.getByRole('button', { name: /^Mon/ }).click();
    await page.getByRole('button', { name: /^Mon/ }).click();
    await nameField(page).focus();
    const withErrors = await new AxeBuilder({ page }).analyze();
    expect(withErrors.violations, JSON.stringify(withErrors.violations.map((v) => v.id))).toEqual([]);

    const { scroll, viewport } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(viewport);
  });
});

test.describe('edit habit', () => {
  const GYM = dto(5, { name: 'Gym', color: 'blue', icon: 'running', weekdays: [1, 3, 5] });

  test('opens filled in, saves with PUT and goes back to the list', async ({ page }) => {
    const api = await signInWithMockedApi(page, { active: [GYM] }, (method) =>
      method === 'PUT' ? { status: 200, json: { data: { ...GYM, name: 'Gym class' } } } : undefined,
    );
    await page.goto('/habits/5/edit');

    await expect(page.getByRole('heading', { name: 'Edit habit' })).toBeVisible();
    await expect(nameField(page)).toHaveValue('Gym');
    await expect(page.getByRole('radio', { name: 'Blue' })).toBeChecked();
    await expect(page.getByLabel('Specific days')).toBeChecked();
    await expect(page.getByRole('button', { name: /^Wed/ })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /^Tue/ })).toHaveAttribute('aria-pressed', 'false');

    await nameField(page).fill('Gym class');
    await save(page).click();

    await expect(page).toHaveURL(/\/habits$/);
    await expect(toasts(page)).toContainText('Habit saved.');
    expect(api.requests).toContain('PUT /api/habits/5');
    expect(api.bodies).toEqual([{ name: 'Gym class', color: 'blue', icon: 'running', weekdays: [1, 3, 5] }]);
  });

  test('opened by address, it finds an archived habit too', async ({ page }) => {
    const old = dto(8, { name: 'Old one', archived_at: '2026-12-30T08:00:00+00:00' });
    const api = await signInWithMockedApi(page, { active: [], archived: [old] });
    await page.goto('/habits/8/edit');

    await expect(nameField(page)).toHaveValue('Old one');
    expect(api.requests).toEqual(['GET /api/habits', 'GET /api/habits?archived=true']);
  });

  test('a habit that does not exist says so and links back', async ({ page }) => {
    await signInWithMockedApi(page, { active: [GYM] });
    await page.goto('/habits/999/edit');

    await expect(page.getByText("This habit doesn't exist")).toBeVisible();
    await page.getByRole('link', { name: 'Back to habits' }).click();
    await expect(page).toHaveURL(/\/habits$/);
  });

  test('an address id that is not a number says so without calling the API', async ({ page }) => {
    const api = await signInWithMockedApi(page);
    await page.goto('/habits/abc/edit');

    await expect(page.getByText("This habit doesn't exist")).toBeVisible();
    expect(api.requests).toEqual([]);
  });

  test('the list links its habits to the form', async ({ page }) => {
    await signInWithMockedApi(page, { active: [GYM] });
    await page.goto('/habits');

    await page.getByRole('link', { name: 'New habit' }).click();

    await expect(page).toHaveURL(/\/habits\/new$/);
  });
});
