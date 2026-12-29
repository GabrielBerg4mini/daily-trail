import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { vi } from 'vitest';

import { environment } from '../../../environments/environment';
import { loadApiUrl, parseRuntimeConfig } from './runtime-config';

const FALLBACK = 'http://localhost:8000/api';

describe('parseRuntimeConfig (the content of /config.json, untrusted until checked)', () => {
  it.each([
    ['http://localhost:8000/api'],
    ['https://api.example.org/api'],
    ['https://api.example.org:8443/api/v1'],
    ['https://api.example.org'],
  ])('accepts %s', (apiUrl) => {
    expect(parseRuntimeConfig({ apiUrl })).toEqual({ apiUrl });
  });

  it('drops a trailing slash so URLs are joined the same way everywhere', () => {
    expect(parseRuntimeConfig({ apiUrl: 'https://api.example.org/api/' })).toEqual({
      apiUrl: 'https://api.example.org/api',
    });
  });

  it.each([
    ['null', null],
    ['a string', 'https://api.example.org'],
    ['an array', ['https://api.example.org']],
    ['no apiUrl', {}],
    ['a number', { apiUrl: 5 }],
    ['an empty string', { apiUrl: '' }],
    ['a javascript: URL', { apiUrl: 'javascript:alert(1)' }],
    ['a data: URL', { apiUrl: 'data:text/plain,hi' }],
    ['ftp', { apiUrl: 'ftp://api.example.org' }],
    ['no scheme', { apiUrl: 'api.example.org/api' }],
    ['a protocol-relative URL', { apiUrl: '//api.example.org/api' }],
    ['spaces', { apiUrl: 'https://api.example.org/a b' }],
    ['a query string', { apiUrl: 'https://api.example.org/api?x=1' }],
    ['a fragment', { apiUrl: 'https://api.example.org/api#x' }],
    ['credentials in the URL', { apiUrl: 'https://user:pass@api.example.org/api' }],
    ['a quote', { apiUrl: "https://api.example.org/api'" }],
  ])('refuses %s', (_name, body) => {
    expect(parseRuntimeConfig(body)).toBeNull();
  });
});

describe('loadApiUrl', () => {
  const answer = (body: unknown, init: { ok?: boolean; status?: number } = {}) =>
    vi.fn(() =>
      Promise.resolve({
        ok: init.ok ?? true,
        status: init.status ?? 200,
        json: () => Promise.resolve(body),
      } as Response),
    );

  it('uses the API URL of /config.json when it is valid', async () => {
    const fetchFn = answer({ apiUrl: 'https://api.example.org/api' });

    expect(await loadApiUrl(FALLBACK, fetchFn)).toBe('https://api.example.org/api');
    expect(fetchFn).toHaveBeenCalledWith('/config.json', { cache: 'no-store' });
  });

  it('falls back to the built-in URL when there is no config file (ng serve, 404)', async () => {
    expect(await loadApiUrl(FALLBACK, answer(null, { ok: false, status: 404 }))).toBe(FALLBACK);
  });

  it('falls back when the network call fails', async () => {
    const failing = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));

    expect(await loadApiUrl(FALLBACK, failing)).toBe(FALLBACK);
  });

  it('falls back when the file is not JSON', async () => {
    const notJson = vi.fn(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.reject(new SyntaxError('x')),
      } as Response),
    );

    expect(await loadApiUrl(FALLBACK, notJson)).toBe(FALLBACK);
  });

  it('falls back when the content is not a valid API URL', async () => {
    expect(await loadApiUrl(FALLBACK, answer({ apiUrl: 'javascript:alert(1)' }))).toBe(FALLBACK);
  });
});

describe('the default public/config.json', () => {
  it('is a valid runtime config that matches the environment file (so ng serve never 404s)', () => {
    const body: unknown = JSON.parse(
      readFileSync(join(process.cwd(), 'public/config.json'), 'utf8'),
    );

    expect(parseRuntimeConfig(body)).toEqual({ apiUrl: environment.apiUrl });
  });
});
