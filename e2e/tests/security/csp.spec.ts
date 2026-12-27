import { expect, test } from '@playwright/test';

import { API_URL, SPA_URL } from '../../support/urls';

// Security backlog (C-03): the token will live in localStorage, so any script injected into the
// page could read it. The CSP of the HTML that serves the Angular app is the main defense, and it
// is tested on the PRODUCTION build served by nginx (profile `prod-like`), not on `ng serve`.

const API_ORIGIN = new URL(API_URL).origin;

/** The value of one directive, e.g. directive(csp, 'script-src') -> ["'self'"]. */
function directive(csp: string, name: string): string[] | undefined {
  const found = csp
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .find(([key]) => key === name);
  return found?.slice(1);
}

test.describe('security headers of the SPA', () => {
  test('the HTML carries a strict CSP', async ({ request }) => {
    const response = await request.get(SPA_URL);
    expect(response.status()).toBe(200);
    const csp = response.headers()['content-security-policy'] ?? '';

    expect(directive(csp, 'default-src')).toEqual(["'self'"]);
    // Scripts: only our own files. No inline, no eval, no remote host.
    expect(directive(csp, 'script-src')).toEqual(["'self'"]);
    expect(directive(csp, 'object-src')).toEqual(["'none'"]);
    expect(directive(csp, 'base-uri')).toEqual(["'self'"]);
    expect(directive(csp, 'form-action')).toEqual(["'self'"]);
    expect(directive(csp, 'frame-ancestors')).toEqual(["'none'"]);
    // The app may talk to itself and to the API, nowhere else (an injected script could not exfiltrate).
    expect(directive(csp, 'connect-src')).toEqual(["'self'", API_ORIGIN]);
    expect(directive(csp, 'img-src')).toEqual(["'self'", 'data:']);
    expect(directive(csp, 'font-src')).toEqual(["'self'"]);
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  });

  test('the HTML carries the other hardening headers', async ({ request }) => {
    const headers = (await request.get(SPA_URL)).headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['permissions-policy']).toContain('geolocation=()');
    expect(headers['server']).not.toMatch(/\d/); // no nginx version
  });

  test('a deep link falls back to the app and keeps the same headers', async ({ request }) => {
    const root = await request.get(SPA_URL);
    const deep = await request.get(`${SPA_URL}/habits/42/edit`);

    expect(deep.status()).toBe(200);
    expect(await deep.text()).toBe(await root.text());
    expect(deep.headers()['content-security-policy']).toBeDefined();
    expect(deep.headers()['content-security-policy']).toBe(root.headers()['content-security-policy']);
  });

  test('a missing file is a real 404, not the app (and still has the headers)', async ({ request }) => {
    const response = await request.get(`${SPA_URL}/main-does-not-exist.js`);

    expect(response.status()).toBe(404);
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
  });

  test('the HTML is never cached, hashed files are cached for good', async ({ request }) => {
    const html = await request.get(SPA_URL);
    expect(html.headers()['cache-control']).toContain('no-cache');

    const script = /src="(main-[^"]+\.js)"/.exec(await html.text())?.[1];
    expect(script, 'the build must reference a hashed main-*.js').toBeTruthy();
    const asset = await request.get(`${SPA_URL}/${script}`);
    expect(asset.headers()['cache-control']).toContain('immutable');
    expect(asset.headers()['content-security-policy']).toBeDefined();
  });

  test('hidden files are not served', async ({ request }) => {
    for (const path of ['/.env', '/.git/config']) {
      expect((await request.get(`${SPA_URL}${path}`)).status()).toBeGreaterThanOrEqual(400);
    }
  });
});

test.describe('the CSP in a real browser', () => {
  test('the app boots without a single CSP violation', async ({ page }) => {
    const violations: string[] = [];
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { __csp: string[] }).__csp ??= [];
        (window as unknown as { __csp: string[] }).__csp.push(
          `${event.violatedDirective} blocked ${event.blockedURI}`,
        );
      });
    });
    page.on('console', (message) => {
      if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
    });

    await page.goto(SPA_URL);
    await expect(page.locator('app-root')).toBeAttached();
    await expect(page).toHaveTitle('TrilhaDiária');

    const fromEvents = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
    expect([...violations, ...fromEvents]).toEqual([]);
  });

  test('an injected inline script does not run', async ({ page }) => {
    await page.goto(SPA_URL);
    await expect(page.locator('app-root')).toBeAttached();

    const ran = await page.evaluate(async () => {
      const script = document.createElement('script');
      script.textContent = 'window.__pwned = true';
      document.body.appendChild(script);
      await new Promise((resolve) => setTimeout(resolve, 200));
      return (window as unknown as { __pwned?: boolean }).__pwned === true;
    });

    expect(ran).toBe(false);
  });

  test('string-to-code (setTimeout with a string) and an inline event handler are blocked too', async ({ page }) => {
    await page.goto(SPA_URL);
    await expect(page.locator('app-root')).toBeAttached();

    // Not `eval()` directly: the debugging protocol that Playwright uses lets code it evaluates call
    // eval even under a CSP, so that would test Playwright instead of the page.
    const result = await page.evaluate(async () => {
      const w = window as unknown as { __timer?: boolean; __handler?: boolean };
      (setTimeout as unknown as (code: string, ms: number) => void)('window.__timer = true', 0);
      const image = document.createElement('img');
      image.setAttribute('onerror', 'window.__handler = true');
      image.src = 'x:invalid';
      document.body.appendChild(image);
      await new Promise((resolve) => setTimeout(resolve, 300));
      return { timerRan: w.__timer === true, handlerRan: w.__handler === true };
    });

    expect(result).toEqual({ timerRan: false, handlerRan: false });
  });

  test('a script from another origin cannot be loaded', async ({ page }) => {
    await page.goto(SPA_URL);
    await expect(page.locator('app-root')).toBeAttached();

    const loaded = await page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const script = document.createElement('script');
          script.src = 'https://example.com/evil.js';
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        }),
    );

    expect(loaded).toBe(false);
  });

  test('the page cannot be framed (clickjacking)', async ({ page }) => {
    await page.goto(`${API_ORIGIN}/api/up`);
    const framed = await page.evaluate(
      (url) =>
        new Promise<boolean>((resolve) => {
          const frame = document.createElement('iframe');
          frame.src = url;
          frame.onload = () => {
            try {
              resolve(frame.contentDocument !== null && frame.contentDocument.body.innerHTML !== '');
            } catch {
              resolve(false);
            }
          };
          document.body.appendChild(frame);
          setTimeout(() => resolve(false), 3000);
        }),
      SPA_URL,
    );

    expect(framed).toBe(false);
  });
});
