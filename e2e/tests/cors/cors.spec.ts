import { expect, test } from '@playwright/test';

import { API_URL, FRONT_URL_OTHER_ORIGIN, SPA_URL } from '../../support/urls';

// Here the real browser enforces the rule. It is the only way to prove that CORS
// works for the front end and blocks everything else (the back-end tests only check the headers).

type Result =
  | { blocked: false; status: number; body: unknown }
  | { blocked: true };

async function callFromPage(
  page: import('@playwright/test').Page,
  url: string,
  headers: Record<string, string> = {},
): Promise<Result> {
  return page.evaluate(
    async ({ url, headers }) => {
      try {
        const response = await fetch(url, { headers });
        return { blocked: false as const, status: response.status, body: await response.json() };
      } catch {
        return { blocked: true as const };
      }
    },
    { url, headers },
  );
}

test.describe('CORS as seen by the browser', () => {
  test('the front end (localhost:4200) can call the API', async ({ page }) => {
    await page.goto('/');

    const result = await callFromPage(page, `${API_URL}/auth/me`, { Accept: 'application/json' });

    // 401 is the correct response without a token. What matters: the browser allowed reading the body.
    expect(result).toEqual({
      blocked: false,
      status: 401,
      body: { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' },
    });
  });

  test('the production-like build (localhost:4300) can call the API too', async ({ page }) => {
    await page.goto(SPA_URL);

    const result = await callFromPage(page, `${API_URL}/auth/me`, {
      Accept: 'application/json',
      Authorization: 'Bearer anything',
    });

    expect(result).toEqual({
      blocked: false,
      status: 401,
      body: { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' },
    });
  });

  test('the Authorization header passes the preflight', async ({ page }) => {
    await page.goto('/');

    // Authorization forces the browser to make a preliminary check (OPTIONS).
    const result = await callFromPage(page, `${API_URL}/auth/me`, {
      Accept: 'application/json',
      Authorization: 'Bearer anything',
    });

    expect(result.blocked).toBe(false);
  });

  test('another origin cannot read the API response', async ({ page }) => {
    await page.goto(FRONT_URL_OTHER_ORIGIN);

    const result = await callFromPage(page, `${API_URL}/up`);

    expect(result).toEqual({ blocked: true });
  });
});
