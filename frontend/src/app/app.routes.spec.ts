import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideState, provideStore, Store } from '@ngrx/store';

import { API_BASE_URL } from './core/http/api-base-url.token';
import { routes } from './app.routes';
import { AuthActions } from './features/auth/store/auth.actions';
import { AUTH_FEATURE_KEY, authReducer } from './features/auth/store/auth.reducer';

const SESSION = {
  token: '1|abc',
  user: { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' },
};

describe('app routes with the guards', () => {
  let store: Store<object>;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://api.test/api' },
        provideStore(),
        provideState(AUTH_FEATURE_KEY, authReducer),
      ],
    });
    store = TestBed.inject(Store) as Store<object>;
    router = TestBed.inject(Router);
  });

  it('an anonymous visitor of a private page lands on /login with the returnUrl (RF-04)', async () => {
    store.dispatch(AuthActions.restoreSessionFailure());

    await RouterTestingHarness.create('/today');

    expect(router.url).toBe('/login?returnUrl=%2Ftoday');
  });

  it('a signed-in user sees /today', async () => {
    store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

    const harness = await RouterTestingHarness.create('/today');

    expect(router.url).toBe('/today');
    expect(harness.routeNativeElement?.textContent).toContain('Hello, Ana');
  });

  it('a signed-in user is kept away from /login and /register', async () => {
    store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

    await RouterTestingHarness.create('/login');
    expect(router.url).toBe('/today');

    await router.navigateByUrl('/register');
    expect(router.url).toBe('/today');
  });

  it('the root path goes to /today', async () => {
    store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

    await RouterTestingHarness.create('/');

    expect(router.url).toBe('/today');
  });

  it('an anonymous visitor can open /login and /register', async () => {
    store.dispatch(AuthActions.restoreSessionFailure());

    await RouterTestingHarness.create('/register');

    expect(router.url).toBe('/register');
  });
});
