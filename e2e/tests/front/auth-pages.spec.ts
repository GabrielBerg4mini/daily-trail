import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { FRONT_URL } from '../../support/urls';

// T-023, in a real browser against the real API: sign-up, sign-in, guards and the safe redirect.
// Sign-ups are limited to 5/min per IP on the real stack, so there is ONE sign-up per test run here
// (and one in api/auth-flow.spec.ts); the rate-limit rules themselves are covered by the back-end tests.

const PASSWORD = 'correct-horse-battery';

const passwordField = (page: Page) => page.getByLabel('Password', { exact: true });

test.describe('guards and the redirect to /login', () => {
  test('an anonymous visit to a private page lands on /login and remembers the destination', async ({ page }) => {
    await page.goto('/today');

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Ftoday$/);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  test('the root and unknown paths end on /login when anonymous', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/does-not-exist');
    await expect(page).toHaveURL(/\/login/);
  });

  test('the links between sign in and sign up keep the returnUrl', async ({ page }) => {
    await page.goto('/login?returnUrl=%2Ftoday');

    await page.getByRole('link', { name: 'Sign up' }).click();

    await expect(page).toHaveURL(/\/register\?returnUrl=%2Ftoday$/);
  });
});

test.describe('forms', () => {
  test('an empty sign-in shows what is missing and stays on the page', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText('Enter your e-mail.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('the sign-up form validates on the client before calling the API', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Name').fill('Ana');
    await page.getByLabel('E-mail').fill('ana@example.com');
    await passwordField(page).fill('short');
    await page.getByLabel('Confirm password', { exact: true }).fill('different');

    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
    await expect(page.getByText('The passwords do not match.')).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  for (const path of ['/login', '/register']) {
    test(`${path} has no WCAG 2.1 A/AA violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      expect(result.violations).toEqual([]);
    });
  }
});

test('sign up, keep the session on reload, sign out, wrong password, sign in, guest pages are closed', async ({ page }) => {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;

  // Sign up from the form: the time zone is not asked, it is detected.
  await page.goto('/register');
  await page.getByLabel('Name').fill('Ana Souza');
  await page.getByLabel('E-mail').fill(email);
  await passwordField(page).fill(PASSWORD);
  await page.getByLabel('Confirm password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByText('Hello, Ana Souza.')).toBeVisible();

  // The session survives a reload (T-022 + guards waiting for the stored session).
  await page.reload();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByText('Hello, Ana Souza.')).toBeVisible();

  // A signed-in user has nothing to do on the guest pages.
  await page.goto('/login');
  await expect(page).toHaveURL(/\/today$/);

  // Sign out: the token is gone from the browser and the private page is closed again.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('trilha.token'))).toBeNull();
  await page.goto('/today');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Ftoday$/);

  // Wrong password: one generic message, it never says which field is wrong.
  await page.getByLabel('E-mail').fill(email);
  await passwordField(page).fill('wrong-password-123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Incorrect e-mail or password.');

  // Right password: goes back to where the person was heading, with its query string.
  await page.goto('/login?returnUrl=%2Ftoday%3Fsource%3De2e');
  await page.getByLabel('E-mail').fill(email);
  await passwordField(page).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/today\?source=e2e$/);
  await expect(page.getByText('Hello, Ana Souza.')).toBeVisible();

  // The session expires (revoked or older than 7 days): the person sees the notice and, after signing
  // in again, lands on the same page, so nothing they were doing is lost.
  await page.evaluate(() => localStorage.setItem('trilha.token', 'expired-or-revoked-token'));
  await page.reload();
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Ftoday%3Fsource%3De2e$/);
  await expect(page.getByText('Your session has expired. Please sign in again.')).toBeVisible();
  await page.getByLabel('E-mail').fill(email);
  await passwordField(page).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/today\?source=e2e$/);

  // A malicious link cannot send a freshly signed-in person to another site.
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.goto('/login?returnUrl=https%3A%2F%2Fevil.example%2Fphish');
  await page.getByLabel('E-mail').fill(email);
  await passwordField(page).fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/today$/);
  expect(new URL(page.url()).origin).toBe(new URL(FRONT_URL).origin);
  expect(page.url()).not.toContain('evil.example');
});
