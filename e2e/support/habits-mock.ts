import type { Page } from '@playwright/test';

import { API_URL } from './urls';

// The habits API mocked at the network edge: no sign-up is needed (sign-ups are rate limited to 5/min per IP
// on the real stack, and the back end has its own tests).

export const USER = { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' };

export const dto = (id: number, overrides: object = {}) => ({
  id,
  name: `Habit ${id}`,
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  archived_at: null,
  created_at: '2026-12-29T10:00:00+00:00',
  ...overrides,
});

export interface Mock {
  active?: object[];
  archived?: object[];
  /** Number of GET /habits calls that fail with a 500 before it starts working. */
  failures?: number;
}

export interface MockedApi {
  /** "METHOD /path?query" of every call to /habits, in order. */
  requests: string[];
  /** JSON bodies of the POST/PUT calls, in order. */
  bodies: unknown[];
}

/**
 * A signed-in person (valid token) and a mocked habits API. `respond` can answer a write (POST/PUT/PATCH/DELETE)
 * before the default handler; return `undefined` to let the default one answer.
 */
export async function signInWithMockedApi(
  page: Page,
  mock: Mock = {},
  respond?: (method: string, path: string, body: unknown) => { status: number; json?: object } | undefined,
): Promise<MockedApi> {
  const api: MockedApi = { requests: [], bodies: [] };
  let failures = mock.failures ?? 0;

  await page.addInitScript(() => localStorage.setItem('trilha.token', 'test-token'));
  await page.route(`${API_URL}/auth/me`, (route) => route.fulfill({ json: { data: USER } }));
  await page.route(`${API_URL}/habits**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    api.requests.push(`${method} ${url.pathname}${url.search}`);

    if (method !== 'GET') {
      const body: unknown = request.postDataJSON();
      api.bodies.push(body);
      const answer = respond?.(method, url.pathname, body);
      if (answer) return route.fulfill({ status: answer.status, json: answer.json });
    }

    if (failures > 0) {
      failures -= 1;
      return route.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR', message: 'boom' } });
    }
    const archived = url.searchParams.get('archived') === 'true';
    return route.fulfill({ json: { data: archived ? (mock.archived ?? []) : (mock.active ?? []) } });
  });

  return api;
}
