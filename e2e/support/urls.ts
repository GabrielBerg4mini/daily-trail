/** Local environment addresses (docker compose). They can be overridden with environment variables. */
export const FRONT_URL = process.env['FRONT_URL'] ?? 'http://localhost:4200';
/** The production build served by nginx with the security headers (profile `prod-like`). */
export const SPA_URL = process.env['SPA_URL'] ?? 'http://localhost:4300';
export const STORYBOOK_URL = process.env['STORYBOOK_URL'] ?? 'http://localhost:6006';
export const API_URL = process.env['API_URL'] ?? 'http://localhost:8000/api';

/** Same machine, but a different *origin* for the browser: the API's CORS must not allow it. */
export const FRONT_URL_OTHER_ORIGIN = FRONT_URL.replace('localhost', '127.0.0.1');
