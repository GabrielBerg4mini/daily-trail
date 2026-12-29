import { loginUrlFor } from './login-redirect';

describe('loginUrlFor (the login page URL that brings the person back)', () => {
  it('remembers an in-app destination, encoded', () => {
    expect(loginUrlFor('/habits?filter=archived')).toBe(
      '/login?returnUrl=%2Fhabits%3Ffilter%3Darchived',
    );
  });

  it.each([
    ['the login page itself', '/login'],
    ['the register page', '/register?x=1'],
    ['an external URL', 'https://evil.example'],
    ['a protocol-relative URL', '//evil.example'],
    ['an empty string', ''],
  ])('does not remember %s', (_name, destination) => {
    expect(loginUrlFor(destination)).toBe('/login');
  });

  it('remembers the root too (the app sends it to /today after the sign-in)', () => {
    expect(loginUrlFor('/')).toBe('/login?returnUrl=%2F');
  });
});
