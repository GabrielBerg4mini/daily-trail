export const DEFAULT_AFTER_LOGIN_URL = '/today';

/**
 * Where to go after signing in. The `returnUrl` comes from the address bar, so anyone can craft a link
 * to our login page that sends the person to another site (open redirect, used in phishing).
 * Only a plain in-app path is accepted; anything else falls back to the default.
 */
export function safeReturnUrl(value: unknown): string {
  if (typeof value !== 'string' || value === '') {
    return DEFAULT_AFTER_LOGIN_URL;
  }

  const isInAppPath = value.startsWith('/') && !value.startsWith('//') && !value.includes('\\');
  const hasControlCharacter = [...value].some((char) => char.charCodeAt(0) < 0x20);
  const isGuestPage = /^\/(login|register)(?:[/?#;]|$)/.test(value);

  return isInAppPath && !hasControlCharacter && !isGuestPage ? value : DEFAULT_AFTER_LOGIN_URL;
}
