import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, exhaustMap, map, of, switchMap, takeUntil, tap } from 'rxjs';

import { safeReturnUrl } from '../../../core/auth/safe-return-url';
import { TokenStorage } from '../../../core/auth/token-storage';
import { AuthApi } from '../data-access/auth.api';
import { toAuthFailure } from '../data-access/auth.mappers';
import { AuthActions } from './auth.actions';

@Injectable()
export class AuthEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(AuthApi);
  private readonly tokens = inject(TokenStorage);
  private readonly router = inject(Router);

  /** `exhaustMap`: a double click on "Sign in" must not send two requests (and burn the 5/min limit). */
  readonly login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.login),
      exhaustMap(({ credentials }) =>
        this.api.login(credentials).pipe(
          map((session) => AuthActions.loginSuccess({ session })),
          catchError((error: unknown) =>
            of(AuthActions.loginFailure({ failure: toAuthFailure(error) })),
          ),
        ),
      ),
    ),
  );

  readonly register$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.register),
      exhaustMap(({ registration }) =>
        this.api.register(registration).pipe(
          map((session) => AuthActions.registerSuccess({ session })),
          catchError((error: unknown) =>
            of(AuthActions.registerFailure({ failure: toAuthFailure(error) })),
          ),
        ),
      ),
    ),
  );

  /** The token is saved as soon as there is a session, so the next requests and a reload keep it (C-03). */
  readonly persistToken$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.loginSuccess, AuthActions.registerSuccess),
        tap(({ session }) => this.tokens.set(session.token)),
      ),
    { dispatch: false },
  );

  /**
   * After signing in or up, go back to the page the person was heading to (`returnUrl`, RF-04) or to
   * /today. A reload (`restoreSession`) is not a sign-in, so it stays where it is.
   */
  readonly redirectAfterSignIn$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.loginSuccess, AuthActions.registerSuccess),
        tap(() => {
          const returnUrl: unknown = this.router.parseUrl(this.router.url).queryParams['returnUrl'];
          void this.router.navigateByUrl(safeReturnUrl(returnUrl));
        }),
      ),
    { dispatch: false },
  );

  /**
   * On startup: with a stored token, ask the API who it belongs to. A 401 is already handled by the
   * error interceptor (it clears the token and shows the toast); any other failure keeps the token,
   * so the next reload tries again.
   */
  readonly restoreSession$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.restoreSession),
      switchMap(() => {
        const token = this.tokens.get();

        if (token === null) {
          return of(AuthActions.restoreSessionFailure());
        }

        return this.api.me().pipe(
          // Someone logged in or out while we were asking: the late answer belongs to a dead session.
          takeUntil(
            this.actions$.pipe(
              ofType(
                AuthActions.login,
                AuthActions.loginSuccess,
                AuthActions.registerSuccess,
                AuthActions.logout,
                AuthActions.loggedOut,
              ),
            ),
          ),
          map((user) => AuthActions.restoreSessionSuccess({ session: { token, user } })),
          catchError(() => of(AuthActions.restoreSessionFailure())),
        );
      }),
    ),
  );

  /** Logs out locally even if the server call fails: the person asked to leave. */
  readonly logout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.logout),
      exhaustMap(() =>
        this.api.logout().pipe(
          catchError(() => of(undefined)),
          tap(() => this.tokens.clear()),
          map(() => AuthActions.loggedOut()),
        ),
      ),
    ),
  );

  readonly redirectAfterLogout$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.loggedOut),
        tap(() => void this.router.navigateByUrl('/login')),
      ),
    { dispatch: false },
  );
}
