import { expect, test } from '@playwright/test';

import { API_URL } from '../../support/urls';

test.describe('API: health, security and error format', () => {
  test('the health route responds 200', async ({ request }) => {
    const response = await request.get(`${API_URL}/up`);

    expect(response.status()).toBe(200);
  });

  test('sends the nginx security headers (C-03)', async ({ request }) => {
    // Do not destructure `headers`: it is a method and would lose the response's `this`.
    const response = await request.get(`${API_URL}/up`);
    const headers = response.headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['content-security-policy']).toContain("default-src 'none'");
  });

  test('does not reveal the PHP or server version', async ({ request }) => {
    const response = await request.get(`${API_URL}/up`);

    expect(response.headers()['x-powered-by']).toBeUndefined();
  });

  test('401 without a token: contract-shaped JSON, even without asking for JSON', async ({ request }) => {
    const response = await request.get(`${API_URL}/auth/me`);

    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ message: 'Unauthenticated.', code: 'UNAUTHENTICATED' });
  });

  test('401 with an invalid token', async ({ request }) => {
    const response = await request.get(`${API_URL}/auth/me`, {
      headers: { Authorization: 'Bearer token-that-does-not-exist' },
    });

    expect(response.status()).toBe(401);
    expect((await response.json()).code).toBe('UNAUTHENTICATED');
  });

  test('404 on a nonexistent route follows the contract format', async ({ request }) => {
    const response = await request.get(`${API_URL}/does-not-exist`);

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ message: 'Resource not found.', code: 'NOT_FOUND' });
  });

  test('does not expose hidden files such as .env', async ({ request }) => {
    const response = await request.get('http://localhost:8000/.env');

    expect([403, 404]).toContain(response.status());
    expect(await response.text()).not.toContain('APP_KEY');
  });
});
