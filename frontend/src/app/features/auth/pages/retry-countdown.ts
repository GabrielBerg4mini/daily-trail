import { effect, signal, Signal } from '@angular/core';

import type { AuthFailure } from '../data-access/auth.models';

/**
 * Seconds left to wait after a 429 (`Retry-After`), counting down to 0. Must be called in an injection
 * context. While it is above 0 the screen keeps its submit button disabled.
 */
export function retryCountdown(failure: Signal<AuthFailure | null>): Signal<number> {
  const secondsLeft = signal(0);

  effect((onCleanup) => {
    const current = failure();
    const seconds = current?.code === 'TOO_MANY_REQUESTS' ? current.retryAfterSeconds : null;

    if (seconds === null || seconds <= 0) {
      secondsLeft.set(0);
      return;
    }

    secondsLeft.set(seconds);
    const timer = setInterval(() => {
      const next = secondsLeft() - 1;
      secondsLeft.set(Math.max(next, 0));
      if (next <= 0) clearInterval(timer);
    }, 1000);

    onCleanup(() => clearInterval(timer));
  });

  return secondsLeft.asReadonly();
}
