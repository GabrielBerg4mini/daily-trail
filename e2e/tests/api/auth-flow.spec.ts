import { expect, test, type Page } from '@playwright/test';

import { API_URL, FRONT_URL } from '../../support/urls';

// The flow the front end will run, from the front end's own origin in a real browser: a JSON POST
// (triggers the CORS preflight) and, after that, a call with the `Authorization` header (also
// preflighted). The back-end tests cover the rules; this proves the browser is allowed to do it.
//
// Only ONE sign-up per test run: the sign-up limit is 5/min per IP on the real stack, and the
// rate-limit rule itself is covered by the back-end tests.

interface Reply {
  status: number;
  body: unknown;
}

async function call(page: Page, path: string, init: { method: string; token?: string; body?: unknown }): Promise<Reply> {
  return page.evaluate(
    async ({ url, init }) => {
      const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
      if (init.token) headers['Authorization'] = `Bearer ${init.token}`;
      const response = await fetch(url, {
        method: init.method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
      });
      const text = await response.text();
      return { status: response.status, body: text === '' ? null : (JSON.parse(text) as unknown) };
    },
    { url: `${API_URL}${path}`, init },
  );
}

test('register, me, wrong login, login and logout from the front end origin', async ({ page }) => {
  await page.goto(FRONT_URL);
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const password = 'correct-horse-battery';

  const registered = await call(page, '/auth/register', {
    method: 'POST',
    body: { name: 'E2E User', email, password, password_confirmation: password, timezone: 'America/Sao_Paulo' },
  });
  expect(registered.status).toBe(201);
  const { token, data } = registered.body as { token: string; data: { email: string; timezone: string } };
  expect(token).toBeTruthy();
  expect(data).toMatchObject({ email, timezone: 'America/Sao_Paulo' });

  const me = await call(page, '/auth/me', { method: 'GET', token });
  expect(me.status).toBe(200);
  expect((me.body as { data: { email: string } }).data.email).toBe(email);

  // Wrong password: 422 with the generic code, never 401 (the front would read 401 as "session expired").
  const wrong = await call(page, '/auth/login', { method: 'POST', body: { email, password: 'not-the-password' } });
  expect(wrong).toEqual({ status: 422, body: { message: 'Invalid credentials.', code: 'INVALID_CREDENTIALS' } });

  const login = await call(page, '/auth/login', { method: 'POST', body: { email, password } });
  expect(login.status).toBe(200);
  const loginToken = (login.body as { token: string }).token;
  expect(loginToken).not.toBe(token);

  // Logout revokes only the token used.
  expect((await call(page, '/auth/logout', { method: 'POST', token: loginToken })).status).toBe(204);
  expect((await call(page, '/auth/me', { method: 'GET', token: loginToken })).status).toBe(401);
  expect((await call(page, '/auth/me', { method: 'GET', token })).status).toBe(200);
});
