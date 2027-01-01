import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { DefaultUrlSerializer, Router } from '@angular/router';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { TokenStorage } from '../../../core/auth/token-storage';
import { AuthApi } from '../data-access/auth.api';
import type { Session } from '../data-access/auth.models';
import { AuthActions } from './auth.actions';
import { AuthEffects } from './auth.effects';

const SESSION: Session = {
  token: '1|abc',
  user: { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' },
};
const CREDENTIALS = { email: 'ana@example.com', password: 'correct-horse' };
const REGISTRATION = {
  name: 'Ana',
  email: 'ana@example.com',
  password: 'correct-horse',
  passwordConfirmation: 'correct-horse',
  timezone: 'America/Sao_Paulo',
};

function apiError(status: number, body: object): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: body });
}

describe('AuthEffects', () => {
  let actions$: Observable<Action>;
  const api = { login: vi.fn(), register: vi.fn(), me: vi.fn(), logout: vi.fn() };
  const navigateByUrl = vi.fn();
  const router = {
    navigateByUrl,
    url: '/login',
    parseUrl: (u: string) => new DefaultUrlSerializer().parse(u),
  };
  let tokens: TokenStorage;

  function setup(): AuthEffects {
    TestBed.configureTestingModule({
      providers: [
        AuthEffects,
        provideMockActions(() => actions$),
        { provide: AuthApi, useValue: api },
        { provide: Router, useValue: router },
      ],
    });
    tokens = TestBed.inject(TokenStorage);
    return TestBed.inject(AuthEffects);
  }

  /** Subscribes, collects what the effect emits and returns it once the source completes. */
  function collect(effect: Observable<Action>): Action[] {
    const emitted: Action[] = [];
    effect.subscribe((action) => emitted.push(action));
    return emitted;
  }

  beforeEach(() => {
    localStorage.clear();
    Object.values(api).forEach((fn) => fn.mockReset());
    navigateByUrl.mockReset();
    router.url = '/login';
  });

  describe('login', () => {
    it('emits loginSuccess with the session', () => {
      api.login.mockReturnValue(of(SESSION));
      actions$ = of(AuthActions.login({ credentials: CREDENTIALS }));

      expect(collect(setup().login$)).toEqual([AuthActions.loginSuccess({ session: SESSION })]);
      expect(api.login).toHaveBeenCalledWith(CREDENTIALS);
    });

    it('emits loginFailure with the code of the contract (wrong credentials is 422, not 401)', () => {
      api.login.mockReturnValue(
        throwError(() =>
          apiError(422, { message: 'Invalid credentials.', code: 'INVALID_CREDENTIALS' }),
        ),
      );
      actions$ = of(AuthActions.login({ credentials: CREDENTIALS }));

      expect(collect(setup().login$)).toEqual([
        AuthActions.loginFailure({
          failure: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid credentials.',
            fieldErrors: {},
            retryAfterSeconds: null,
            status: 422,
          },
        }),
      ]);
    });

    it('ignores a second login while the first is still in flight (double click)', () => {
      const source = new Subject<Action>();
      actions$ = source;
      const response = new Subject<Session>();
      api.login.mockReturnValue(response);
      collect(setup().login$);

      source.next(AuthActions.login({ credentials: CREDENTIALS }));
      source.next(AuthActions.login({ credentials: CREDENTIALS }));

      expect(api.login).toHaveBeenCalledTimes(1);
    });

    it('survives a failure: the next login still works', () => {
      const source = new Subject<Action>();
      actions$ = source;
      api.login
        .mockReturnValueOnce(
          throwError(() => apiError(500, { message: 'x', code: 'INTERNAL_ERROR' })),
        )
        .mockReturnValueOnce(of(SESSION));
      const emitted = collect(setup().login$);

      source.next(AuthActions.login({ credentials: CREDENTIALS }));
      source.next(AuthActions.login({ credentials: CREDENTIALS }));

      expect(emitted.map((a) => a.type)).toEqual([
        AuthActions.loginFailure.type,
        AuthActions.loginSuccess.type,
      ]);
    });
  });

  describe('register', () => {
    it('emits registerSuccess with the session', () => {
      api.register.mockReturnValue(of(SESSION));
      actions$ = of(AuthActions.register({ registration: REGISTRATION }));

      expect(collect(setup().register$)).toEqual([
        AuthActions.registerSuccess({ session: SESSION }),
      ]);
    });

    it('emits registerFailure keeping the field errors of the 422', () => {
      api.register.mockReturnValue(
        throwError(() =>
          apiError(422, {
            message: 'The email has already been taken.',
            code: 'VALIDATION_ERROR',
            errors: { email: ['This email is already in use.'] },
          }),
        ),
      );
      actions$ = of(AuthActions.register({ registration: REGISTRATION }));

      const [action] = collect(setup().register$);

      expect(action).toEqual(
        AuthActions.registerFailure({
          failure: {
            code: 'VALIDATION_ERROR',
            message: 'The email has already been taken.',
            fieldErrors: { email: ['This email is already in use.'] },
            retryAfterSeconds: null,
            status: 422,
          },
        }),
      );
    });
  });

  describe('persistToken', () => {
    it.each([
      ['login', AuthActions.loginSuccess({ session: SESSION })],
      ['register', AuthActions.registerSuccess({ session: SESSION })],
    ])(
      'saves the token after %s so the next requests and a reload keep the session',
      (_n, action) => {
        actions$ = of(action);

        collect(setup().persistToken$);

        expect(tokens.get()).toBe('1|abc');
      },
    );
  });

  describe('restoreSession', () => {
    it('without a stored token it does not call the API and gives up quietly', () => {
      actions$ = of(AuthActions.restoreSession());

      expect(collect(setup().restoreSession$)).toEqual([AuthActions.restoreSessionFailure()]);
      expect(api.me).not.toHaveBeenCalled();
    });

    it('with a stored token it asks /auth/me and restores the session', () => {
      localStorage.setItem('trilha.token', '1|abc');
      api.me.mockReturnValue(of(SESSION.user));
      actions$ = of(AuthActions.restoreSession());

      expect(collect(setup().restoreSession$)).toEqual([
        AuthActions.restoreSessionSuccess({ session: SESSION }),
      ]);
    });

    it.each([
      ['a login succeeds', AuthActions.loginSuccess({ session: SESSION })],
      ['the person logs out', AuthActions.logout()],
    ])('drops the late answer of /auth/me if %s first (no zombie session)', (_n, interrupting) => {
      localStorage.setItem('trilha.token', 'old');
      const source = new Subject<Action>();
      actions$ = source;
      const me = new Subject<Session['user']>();
      api.me.mockReturnValue(me);
      const emitted = collect(setup().restoreSession$);

      source.next(AuthActions.restoreSession());
      source.next(interrupting);
      me.next(SESSION.user);

      expect(emitted).toEqual([]);
    });

    it('fails quietly when /auth/me fails', () => {
      localStorage.setItem('trilha.token', '1|abc');
      api.me.mockReturnValue(
        throwError(() => apiError(401, { message: 'Unauthenticated.', code: 'UNAUTHENTICATED' })),
      );
      actions$ = of(AuthActions.restoreSession());

      expect(collect(setup().restoreSession$)).toEqual([AuthActions.restoreSessionFailure()]);
    });

    it('keeps the token when the server is unreachable, so the next reload tries again', () => {
      localStorage.setItem('trilha.token', '1|abc');
      api.me.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
      actions$ = of(AuthActions.restoreSession());

      collect(setup().restoreSession$);

      expect(localStorage.getItem('trilha.token')).toBe('1|abc');
    });
  });

  describe('logout', () => {
    it('revokes the token on the server, then clears it and emits loggedOut', () => {
      localStorage.setItem('trilha.token', '1|abc');
      api.logout.mockReturnValue(of(undefined));
      actions$ = of(AuthActions.logout());

      expect(collect(setup().logout$)).toEqual([AuthActions.loggedOut()]);
      expect(localStorage.getItem('trilha.token')).toBeNull();
    });

    it('still logs out locally when the server call fails (offline, token already revoked)', () => {
      localStorage.setItem('trilha.token', '1|abc');
      api.logout.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
      actions$ = of(AuthActions.logout());

      expect(collect(setup().logout$)).toEqual([AuthActions.loggedOut()]);
      expect(localStorage.getItem('trilha.token')).toBeNull();
    });
  });

  describe('redirectAfterSignIn', () => {
    it.each([
      ['login', AuthActions.loginSuccess({ session: SESSION })],
      ['register', AuthActions.registerSuccess({ session: SESSION })],
    ])('after %s goes to /today when nothing was asked for', (_n, action) => {
      actions$ = of(action);

      collect(setup().redirectAfterSignIn$);

      expect(navigateByUrl).toHaveBeenCalledWith('/today');
    });

    it('goes back to the page the person was heading to (RF-04)', () => {
      router.url = '/login?returnUrl=%2Fhabits%3Ffilter%3Darchived';
      actions$ = of(AuthActions.loginSuccess({ session: SESSION }));

      collect(setup().redirectAfterSignIn$);

      expect(navigateByUrl).toHaveBeenCalledWith('/habits?filter=archived');
    });

    it('ignores a returnUrl that points to another site', () => {
      router.url = '/login?returnUrl=https%3A%2F%2Fevil.example';
      actions$ = of(AuthActions.loginSuccess({ session: SESSION }));

      collect(setup().redirectAfterSignIn$);

      expect(navigateByUrl).toHaveBeenCalledWith('/today');
    });

    it('does not redirect on restoreSession (a reload must stay on the same page)', () => {
      actions$ = of(AuthActions.restoreSessionSuccess({ session: SESSION }));

      collect(setup().redirectAfterSignIn$);

      expect(navigateByUrl).not.toHaveBeenCalled();
    });
  });

  describe('redirectAfterLogout', () => {
    it('goes to /login once logged out', () => {
      actions$ = of(AuthActions.loggedOut());

      collect(setup().redirectAfterLogout$);

      expect(navigateByUrl).toHaveBeenCalledWith('/login');
    });
  });
});
