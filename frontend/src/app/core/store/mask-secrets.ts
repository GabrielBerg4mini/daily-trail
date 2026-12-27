const SECRET_KEYS = new Set(['password', 'passwordConfirmation', 'password_confirmation', 'token']);

/**
 * Returns a copy with passwords and tokens hidden. Used by the Redux DevTools sanitizers: the DevTools
 * records every action and state (even in production, in `logOnly` mode), so a browser extension or a
 * shared screen could otherwise read the password and the Bearer token.
 */
export function maskSecrets(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(maskSecrets);
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [
        key,
        SECRET_KEYS.has(key) ? '***' : maskSecrets(inner),
      ]),
    );
  }

  return value;
}
