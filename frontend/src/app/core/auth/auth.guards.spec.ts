import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideState, provideStore, Store } from '@ngrx/store';
import { firstValueFrom, isObservable, Observable } from 'rxjs';

import { AuthActions } from '../../features/auth/store/auth.actions';
import { AUTH_FEATURE_KEY, authReducer } from '../../features/auth/store/auth.reducer';
import { authGuard, guestGuard } from './auth.guards';

const SESSION = {
  token: '1|abc',
  user: { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' },
};

type GuardResult = boolean | UrlTree;

describe('route guards', () => {
  let store: Store<object>;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore(), provideState(AUTH_FEATURE_KEY, authReducer)],
    });
    store = TestBed.inject(Store) as Store<object>;
    router = TestBed.inject(Router);
  });

  function run(
    guard: typeof authGuard,
    url: string,
    queryParams: Record<string, string> = {},
  ): Promise<GuardResult> {
    const route = { queryParams } as unknown as ActivatedRouteSnapshot;
    const state = { url } as RouterStateSnapshot;
    const result = TestBed.runInInjectionContext(() => guard(route, state));
    return isObservable(result)
      ? firstValueFrom(result as Observable<GuardResult>)
      : Promise.resolve(result as GuardResult);
  }

  describe('authGuard (private pages)', () => {
    it('lets an authenticated user in', async () => {
      store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

      expect(await run(authGuard, '/habits')).toBe(true);
    });

    it('sends an anonymous user to /login and remembers where they were going', async () => {
      store.dispatch(AuthActions.restoreSessionFailure());

      const result = await run(authGuard, '/habits?filter=archived');

      expect(router.serializeUrl(result as UrlTree)).toBe(
        '/login?returnUrl=%2Fhabits%3Ffilter%3Darchived',
      );
    });

    it('waits for the stored session to be checked instead of redirecting too early', async () => {
      let settled = false;
      const pending = run(authGuard, '/today').then((value) => {
        settled = true;
        return value;
      });

      await Promise.resolve();
      expect(settled).toBe(false); // sessionReady is still false: no decision yet

      store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

      expect(await pending).toBe(true);
    });
  });

  describe('guestGuard (login and register)', () => {
    it('lets an anonymous user in', async () => {
      store.dispatch(AuthActions.restoreSessionFailure());

      expect(await run(guestGuard, '/login')).toBe(true);
    });

    it('sends a signed-in user to /today', async () => {
      store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

      const result = await run(guestGuard, '/login');

      expect(router.serializeUrl(result as UrlTree)).toBe('/today');
    });

    it('sends a signed-in user to the page they were heading to, if it is safe', async () => {
      store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

      const result = await run(guestGuard, '/login?returnUrl=/week', { returnUrl: '/week' });

      expect(router.serializeUrl(result as UrlTree)).toBe('/week');
    });

    it('never follows an external returnUrl (open redirect)', async () => {
      store.dispatch(AuthActions.restoreSessionSuccess({ session: SESSION }));

      const result = await run(guestGuard, '/login', { returnUrl: 'https://evil.example' });

      expect(router.serializeUrl(result as UrlTree)).toBe('/today');
    });
  });
});
