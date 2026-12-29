import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ActionsSubject } from '@ngrx/store';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { vi } from 'vitest';

import { AuthActions } from '../../features/auth/store/auth.actions';
import { TokenStorage } from '../auth/token-storage';
import { NotificationService } from '../notifications/notification.service';
import { API_BASE_URL } from './api-base-url.token';
import { parseApiError } from './api-error';
import { errorInterceptor } from './error.interceptor';

const API = 'http://api.test/api';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let tokens: TokenStorage;
  let notifications: NotificationService;
  let dispatch: ReturnType<typeof vi.spyOn>;
  const navigateByUrl = vi.fn();
  // Only what the interceptor reads: where the person is (or is going, during a navigation).
  const router = {
    navigateByUrl,
    url: '/habits?filter=archived',
    currentNavigation: vi.fn<() => { finalUrl: string; extractedUrl: string } | null>(() => null),
    serializeUrl: (url: string) => url,
  };

  /** Makes the call, responds with the error and returns the error the caller receives. */
  function failWith(
    url: string,
    status: number,
    body: object | null = null,
    headers: Record<string, string> = {},
  ): HttpErrorResponse {
    let received!: HttpErrorResponse;
    http.get(url).subscribe({ error: (e: HttpErrorResponse) => (received = e) });
    controller.expectOne(url).flush(body, { status, statusText: 'error', headers });
    return received;
  }

  beforeEach(() => {
    localStorage.clear();
    navigateByUrl.mockReset();
    router.url = '/habits?filter=archived';
    router.currentNavigation.mockReturnValue(null);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        { provide: Router, useValue: router },
        provideMockStore(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenStorage);
    notifications = TestBed.inject(NotificationService);
    dispatch = vi.spyOn(TestBed.inject(MockStore), 'dispatch');
  });

  afterEach(() => controller.verify());

  describe('401 UNAUTHENTICATED (missing, revoked or expired token)', () => {
    it('clears the session, notifies and redirects to /login', () => {
      tokens.set('abc123');

      failWith(`${API}/habits`, 401, { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' });

      expect(tokens.get()).toBeNull();
      expect(navigateByUrl).toHaveBeenCalledWith('/login?returnUrl=%2Fhabits%3Ffilter%3Darchived');
      expect(notifications.items().map((n) => n.message)).toEqual([
        'Your session has expired. Please sign in again.',
      ]);
    });

    it('brings the person back to the page they were on after signing in again', () => {
      router.url = '/week?start=2026-12-21';

      failWith(`${API}/habits`, 401, { message: 'x', code: 'UNAUTHENTICATED' });

      expect(navigateByUrl).toHaveBeenCalledWith('/login?returnUrl=%2Fweek%3Fstart%3D2026-12-21');
    });

    it('during a navigation (e.g. the page opened with an old token) remembers where it was going', () => {
      router.url = '/'; // the router has not finished the first navigation yet
      router.currentNavigation.mockReturnValue({ finalUrl: '/habits', extractedUrl: '/habits' });

      failWith(`${API}/auth/me`, 401, { message: 'x', code: 'UNAUTHENTICATED' });

      expect(navigateByUrl).toHaveBeenCalledWith('/login?returnUrl=%2Fhabits');
    });

    it('reads where the person was BEFORE telling the store (the guard reacts to it and moves the router)', () => {
      // Bug found by the E2E: dispatching `sessionExpired` makes the auth guard redirect to /login at
      // once, so reading the URL after the dispatch saw /login and lost the page.
      TestBed.inject(ActionsSubject).subscribe(() => {
        router.url = '/login?returnUrl=%2Ftoday';
      });
      router.url = '/today?source=e2e';

      failWith(`${API}/auth/me`, 401, { message: 'x', code: 'UNAUTHENTICATED' });

      expect(navigateByUrl).toHaveBeenCalledWith('/login?returnUrl=%2Ftoday%3Fsource%3De2e');
    });

    it('does not remember the login page itself', () => {
      router.url = '/login';

      failWith(`${API}/auth/me`, 401, { message: 'x', code: 'UNAUTHENTICATED' });

      expect(navigateByUrl).toHaveBeenCalledWith('/login');
    });

    it('tells the auth slice, so the user in the state is cleared too', () => {
      failWith(`${API}/habits`, 401, { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' });

      expect(dispatch).toHaveBeenCalledWith(AuthActions.sessionExpired());
    });

    it('ignores a late 401 of an old session: the new token stays', () => {
      tokens.set('old-token');
      let received!: HttpErrorResponse;
      http.get(`${API}/habits`, { headers: { Authorization: 'Bearer old-token' } }).subscribe({
        error: (e: HttpErrorResponse) => (received = e),
      });
      tokens.set('new-token'); // the person logged in again while the call was in flight

      controller
        .expectOne(`${API}/habits`)
        .flush(
          { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' },
          { status: 401, statusText: 'Unauthorized' },
        );

      expect(tokens.get()).toBe('new-token');
      expect(dispatch).not.toHaveBeenCalled();
      expect(navigateByUrl).not.toHaveBeenCalled();
      expect(received.status).toBe(401);
    });

    it('does not warn "session expired" when the logout call itself gets a 401', () => {
      tokens.set('abc123');
      http.post(`${API}/auth/logout`, null).subscribe({ error: () => undefined });

      controller
        .expectOne(`${API}/auth/logout`)
        .flush(
          { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' },
          { status: 401, statusText: 'Unauthorized' },
        );

      expect(notifications.items()).toHaveLength(0);
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('passes the error on to the caller (so NgRx can roll back the optimistic update)', () => {
      const error = failWith(`${API}/habits`, 401, { message: 'x', code: 'UNAUTHENTICATED' });

      expect(error.status).toBe(401);
    });
  });

  it('422: leaves the session alone and shows no notification; passes field errors to the form', () => {
    tokens.set('abc123');

    const error = failWith(`${API}/habits`, 422, {
      message: 'The given data is invalid.',
      code: 'VALIDATION_ERROR',
      errors: { name: ['The name must be between 2 and 60 characters.'] },
    });

    // parseApiError returns a typed ApiError, so no `any` leaks from error.error.
    expect(parseApiError(error)?.errors?.['name']).toHaveLength(1);
    expect(tokens.get()).toBe('abc123');
    expect(dispatch).not.toHaveBeenCalled();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(notifications.items()).toEqual([]);
  });

  describe('429 TOO_MANY_REQUESTS', () => {
    it('shows the wait given by Retry-After', () => {
      failWith(
        `${API}/auth/login`,
        429,
        { message: 'x', code: 'TOO_MANY_REQUESTS' },
        { 'Retry-After': '30' },
      );

      expect(notifications.items()[0]).toMatchObject({
        kind: 'error',
        message: 'Too many attempts. Please try again in 30 seconds.',
      });
    });

    it('uses the singular when 1 second is left', () => {
      failWith(
        `${API}/auth/login`,
        429,
        { message: 'x', code: 'TOO_MANY_REQUESTS' },
        { 'Retry-After': '1' },
      );

      expect(notifications.items()[0]?.message).toBe(
        'Too many attempts. Please try again in 1 second.',
      );
    });

    it('has a generic message when Retry-After is missing', () => {
      failWith(`${API}/auth/login`, 429, { message: 'x', code: 'TOO_MANY_REQUESTS' });

      expect(notifications.items()[0]?.message).toBe(
        'Too many attempts. Please try again shortly.',
      );
    });
  });

  it('5xx: notifies that the server failed', () => {
    failWith(`${API}/today`, 500, { message: 'x' });

    expect(notifications.items()[0]).toMatchObject({
      kind: 'error',
      message: 'Something went wrong on the server. Please try again shortly.',
    });
  });

  it('no connection (status 0): notifies that the server did not respond', () => {
    http.get(`${API}/today`).subscribe({ error: () => undefined });

    controller.expectOne(`${API}/today`).error(new ProgressEvent('error'));

    expect(notifications.items()[0]?.message).toBe(
      'Unable to reach the server. Check your internet connection and try again.',
    );
  });

  it('decides by `code`, not by the message text', () => {
    tokens.set('abc123');

    failWith(`${API}/habits`, 401, { message: 'any different text', code: 'UNAUTHENTICATED' });

    expect(tokens.get()).toBeNull();
  });

  it('404 and other business-rule errors are left for the screen to handle', () => {
    failWith(`${API}/habits/99`, 404, { message: 'Resource not found.', code: 'NOT_FOUND' });

    expect(notifications.items()).toEqual([]);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('ignores errors from URLs that are not our API', () => {
    tokens.set('abc123');

    failWith('https://third-party.example/data', 500);
    failWith('https://third-party.example/other', 401);

    expect(notifications.items()).toEqual([]);
    expect(tokens.get()).toBe('abc123');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
