import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import type { AuthFailure } from '../data-access/auth.models';
import { retryCountdown } from './retry-countdown';

const failure = (code: AuthFailure['code'], retryAfterSeconds: number | null): AuthFailure => ({
  code,
  message: 'x',
  fieldErrors: {},
  retryAfterSeconds,
  status: null,
});

describe('retryCountdown', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function start(initial: AuthFailure | null) {
    const source = signal<AuthFailure | null>(initial);
    const seconds = TestBed.runInInjectionContext(() => retryCountdown(source));
    TestBed.tick();
    return { source, seconds };
  }

  it('is 0 when there is no failure or it is not a 429', () => {
    expect(start(null).seconds()).toBe(0);
    expect(start(failure('INVALID_CREDENTIALS', null)).seconds()).toBe(0);
  });

  it('counts down the Retry-After seconds of a 429 and stops at 0', () => {
    const { seconds } = start(failure('TOO_MANY_REQUESTS', 3));
    expect(seconds()).toBe(3);

    vi.advanceTimersByTime(1000);
    expect(seconds()).toBe(2);

    vi.advanceTimersByTime(5000);
    expect(seconds()).toBe(0);
  });

  it('leaves no timer running once it reaches 0', () => {
    start(failure('TOO_MANY_REQUESTS', 2));
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(2000);

    expect(vi.getTimerCount()).toBe(0);
  });

  it('ignores a 429 without a usable Retry-After', () => {
    expect(start(failure('TOO_MANY_REQUESTS', null)).seconds()).toBe(0);
  });

  it('restarts when a new 429 arrives and resets when the failure goes away', () => {
    const { source, seconds } = start(failure('TOO_MANY_REQUESTS', 10));
    vi.advanceTimersByTime(4000);
    expect(seconds()).toBe(6);

    source.set(failure('TOO_MANY_REQUESTS', 30));
    TestBed.tick();
    expect(seconds()).toBe(30);

    source.set(null);
    TestBed.tick();
    expect(seconds()).toBe(0);
  });
});
