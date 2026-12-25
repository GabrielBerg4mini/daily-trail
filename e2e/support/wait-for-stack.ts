import { API_URL, FRONT_URL, SPA_URL, STORYBOOK_URL } from './urls';

const TIMEOUT_MS = 90_000;

async function isUp(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3_000) });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Runs once before all tests: waits for the front end, the API, Storybook and the production-like SPA to respond.
 * Without this, the first test would fail just because `ng serve` was still compiling.
 */
export default async function waitForStack(): Promise<void> {
  const targets = [
    { name: 'front', url: FRONT_URL },
    { name: 'api', url: `${API_URL}/up` },
    { name: 'storybook', url: STORYBOOK_URL },
    { name: 'spa', url: SPA_URL },
  ];
  const deadline = Date.now() + TIMEOUT_MS;
  let pending = targets;

  while (pending.length > 0 && Date.now() < deadline) {
    const status = await Promise.all(pending.map((target) => isUp(target.url)));
    pending = pending.filter((_, index) => !status[index]);
    if (pending.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }

  if (pending.length > 0) {
    const list = pending.map((target) => `${target.name} (${target.url})`).join(', ');
    throw new Error(`The environment did not respond within ${TIMEOUT_MS / 1000}s: ${list}. Run "docker compose --profile tools --profile prod-like up -d --build".`);
  }
}
