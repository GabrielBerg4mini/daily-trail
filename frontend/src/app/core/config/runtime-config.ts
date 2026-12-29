export interface RuntimeConfig {
  readonly apiUrl: string;
}

type FetchFn = (input: string, init: { cache: 'no-store' }) => Promise<Response>;

// Scheme + host (+ port) + optional plain path. No credentials, query, fragment, spaces or quotes:
// the value ends up as the prefix of every API call and the CSP still has the last word on the origin.
const API_URL =
  /^https?:\/\/[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?(:[0-9]{1,5})?(\/[A-Za-z0-9._~/-]*)?$/;

/** Narrows the untrusted content of /config.json. Returns null when it is not usable. */
export function parseRuntimeConfig(body: unknown): RuntimeConfig | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null;
  }
  const apiUrl: unknown = (body as Record<string, unknown>)['apiUrl'];
  if (typeof apiUrl !== 'string' || !API_URL.test(apiUrl)) {
    return null;
  }
  return { apiUrl: apiUrl.replace(/\/+$/, '') };
}

/**
 * Reads the API URL the container was started with (/config.json). Any problem (no file under
 * `ng serve`, network error, bad JSON, bad value) falls back to the URL baked into the build.
 */
export async function loadApiUrl(fallback: string, fetchFn: FetchFn = fetch): Promise<string> {
  try {
    const response = await fetchFn('/config.json', { cache: 'no-store' });
    if (!response.ok) {
      return fallback;
    }
    const body: unknown = await response.json();
    return parseRuntimeConfig(body)?.apiUrl ?? fallback;
  } catch {
    return fallback;
  }
}
