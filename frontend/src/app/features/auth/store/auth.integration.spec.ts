import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DefaultUrlSerializer, Router } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState, provideStore, Store } from '@ngrx/store';
import { vi } from 'vitest';

import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { authInterceptor } from '../../../core/http/auth.interceptor';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { AuthActions } from './auth.actions';
import { AuthEffects } from './auth.effects';
import { AUTH_FEATURE_KEY, authReducer } from './auth.reducer';
import { selectIsAuthenticated, selectIsSessionReady, selectUser } from './auth.selectors';

// Real store, effects and interceptors together: this is the acceptance criterion of T-022
// ("reloading keeps the session; a 401 clears it and goes to /login").

const API = 'http://api.test/api';
const USER = { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' };

describe('auth slice, end to end inside the app', () => {
  let store: Store<object>;
  let controller: HttpTestingController;
  const navigateByUrl = vi.fn();
  let currentUrl = '/login';

  /** A fresh app start: new injector, same localStorage (that is what a page reload keeps). */
  function startApp(): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        {
          provide: Router,
          useValue: {
            navigateByUrl,
            get url() {
              return currentUrl;
            },
            currentNavigation: () => null,
            serializeUrl: (url: string) => url,
            parseUrl: (url: string) => new DefaultUrlSerializer().parse(url),
          },
        },
        provideStore(),
        provideState(AUTH_FEATURE_KEY, authReducer),
        provideEffects(AuthEffects),
      ],
    });
    store = TestBed.inject(Store) as Store<object>;
    controller = TestBed.inject(HttpTestingController);
  }

  beforeEach(() => {
    localStorage.clear();
    navigateByUrl.mockReset();
    currentUrl = '/login';
  });

  it('logging in saves the token; reloading restores the user from /auth/me with that token', () => {
    startApp();
    store.dispatch(
      AuthActions.login({ credentials: { email: 'ana@example.com', password: 'correct-horse' } }),
    );
    controller.expectOne(`${API}/auth/login`).flush({ token: '1|abc', data: USER });
    expect(store.selectSignal(selectIsAuthenticated)()).toBe(true);

    startApp(); // reload
    expect(store.selectSignal(selectIsSessionReady)()).toBe(false);
    store.dispatch(AuthActions.restoreSession());
    const request = controller.expectOne(`${API}/auth/me`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer 1|abc');
    request.flush({ data: USER });

    expect(store.selectSignal(selectUser)()).toEqual(USER);
    expect(store.selectSignal(selectIsSessionReady)()).toBe(true);
  });

  it('signing in goes to /today, and a reload does not navigate anywhere', () => {
    startApp();
    store.dispatch(
      AuthActions.login({ credentials: { email: 'ana@example.com', password: 'correct-horse' } }),
    );
    controller.expectOne(`${API}/auth/login`).flush({ token: '1|abc', data: USER });
    expect(navigateByUrl).toHaveBeenCalledWith('/today');

    navigateByUrl.mockReset();
    startApp();
    store.dispatch(AuthActions.restoreSession());
    controller.expectOne(`${API}/auth/me`).flush({ data: USER });

    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('a reload without a token is anonymous and makes no request', () => {
    startApp();

    store.dispatch(AuthActions.restoreSession());

    controller.expectNone(`${API}/auth/me`);
    expect(store.selectSignal(selectIsAuthenticated)()).toBe(false);
    expect(store.selectSignal(selectIsSessionReady)()).toBe(true);
  });

  it('a 401 clears the token and the user, and goes to /login remembering the page', () => {
    currentUrl = '/habits?filter=archived';
    localStorage.setItem('trilha.token', '1|old');
    startApp();
    store.dispatch(AuthActions.restoreSession());
    controller.expectOne(`${API}/auth/me`).flush({ data: USER });
    expect(store.selectSignal(selectIsAuthenticated)()).toBe(true);

    TestBed.inject(HttpClient)
      .get(`${API}/habits`)
      .subscribe({ error: () => undefined });
    controller
      .expectOne(`${API}/habits`)
      .flush(
        { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(localStorage.getItem('trilha.token')).toBeNull();
    expect(store.selectSignal(selectIsAuthenticated)()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/login?returnUrl=%2Fhabits%3Ffilter%3Darchived');
  });

  it('an expired token found on startup ends anonymous and cleaned', () => {
    localStorage.setItem('trilha.token', '1|expired');
    startApp();

    store.dispatch(AuthActions.restoreSession());
    controller
      .expectOne(`${API}/auth/me`)
      .flush(
        { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(localStorage.getItem('trilha.token')).toBeNull();
    expect(store.selectSignal(selectIsAuthenticated)()).toBe(false);
    expect(store.selectSignal(selectIsSessionReady)()).toBe(true);
  });

  it('logging out revokes the token, clears everything and goes to /login', () => {
    localStorage.setItem('trilha.token', '1|abc');
    startApp();
    store.dispatch(AuthActions.restoreSession());
    controller.expectOne(`${API}/auth/me`).flush({ data: USER });

    store.dispatch(AuthActions.logout());
    const request = controller.expectOne(`${API}/auth/logout`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer 1|abc');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(localStorage.getItem('trilha.token')).toBeNull();
    expect(store.selectSignal(selectIsAuthenticated)()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
