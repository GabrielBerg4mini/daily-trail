import { DEFAULT_AFTER_LOGIN_URL, safeReturnUrl } from './safe-return-url';

describe('safeReturnUrl (where to go after signing in)', () => {
  it.each(['/today', '/habits/12/edit', '/week?start=2026-12-21', '/stats#top'])(
    'keeps the in-app path %s',
    (url) => {
      expect(safeReturnUrl(url)).toBe(url);
    },
  );

  it.each([
    ['an absolute URL to another site', 'https://evil.example/phish'],
    ['a protocol-relative URL', '//evil.example'],
    ['a backslash trick', '/\\evil.example'],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a path without the leading slash', 'today'],
    ['a control character', '/today\n//evil.example'],
    ['the login page (would loop)', '/login'],
    ['the register page', '/register?x=1'],
    ['the login page with matrix params', '/login;a=1'],
    ['an empty string', ''],
    ['something that is not a string', 42],
    ['null', null],
    ['undefined', undefined],
  ])('falls back to the default for %s', (_name, value) => {
    expect(safeReturnUrl(value)).toBe(DEFAULT_AFTER_LOGIN_URL);
  });
});
