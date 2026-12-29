import { expect, test } from '@playwright/test';

import { SPA_URL } from '../../support/urls';

// The API URL the front end calls is read at start-up from /config.json, which the nginx container
// writes from the same variable that feeds the CSP (so build and container cannot disagree).

test.describe('runtime configuration of the production-like build', () => {
  test('serves /config.json with the API URL, never cached', async ({ request }) => {
    const response = await request.get(`${SPA_URL}/config.json`);

    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('no-cache');
    expect(response.headers()['content-type']).toContain('application/json');
    expect(await response.json()).toEqual({ apiUrl: 'http://localhost:8000/api' });
  });

  test('the app calls the API at the URL given by /config.json, not the built-in one', async ({ page }) => {
    // Same origin as the page, so the CSP (connect-src 'self') lets it through and we can see the request.
    const configured = `${SPA_URL}/configured-api`;
    await page.route('**/config.json', (route) =>
      route.fulfill({ json: { apiUrl: configured } }),
    );
    // A stored token makes the app ask /auth/me on start-up.
    await page.addInitScript(() => localStorage.setItem('trilha.token', 'any-token'));

    const request = page.waitForRequest(`${configured}/auth/me`);
    await page.goto(`${SPA_URL}/today`);

    expect((await request).url()).toBe(`${configured}/auth/me`);
  });

  test('a malformed config is ignored: the built-in URL is used', async ({ page }) => {
    await page.route('**/config.json', (route) =>
      route.fulfill({ json: { apiUrl: 'javascript:alert(1)' } }),
    );
    await page.addInitScript(() => localStorage.setItem('trilha.token', 'any-token'));

    const request = page.waitForRequest('http://localhost:8000/api/auth/me');
    await page.goto(`${SPA_URL}/today`);

    expect((await request).url()).toBe('http://localhost:8000/api/auth/me');
  });
});
