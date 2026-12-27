import { createReducer, on } from '@ngrx/store';

import type { AuthFailure, AuthUser } from '../data-access/auth.models';
import { AuthActions } from './auth.actions';

/** Key of the slice in the root state (`provideState`). */
export const AUTH_FEATURE_KEY = 'auth';

export interface AuthState {
  user: AuthUser | null;
  token: string | null;
  status: 'idle' | 'loading' | 'error';
  error: AuthFailure | null;
  /**
   * `false` until the app knows whether a stored session is valid. Guards wait for it, so a
   * reload on a private page does not flash the login screen.
   */
  sessionReady: boolean;
}

export const initialAuthState: AuthState = {
  user: null,
  token: null,
  status: 'idle',
  error: null,
  sessionReady: false,
};

export const authReducer = createReducer(
  initialAuthState,
  on(AuthActions.login, AuthActions.register, (state): AuthState => ({
    ...state,
    status: 'loading',
    error: null,
  })),
  on(
    AuthActions.loginSuccess,
    AuthActions.registerSuccess,
    AuthActions.restoreSessionSuccess,
    (state, { session }): AuthState => ({
      ...state,
      user: session.user,
      token: session.token,
      status: 'idle',
      error: null,
      sessionReady: true,
    }),
  ),
  on(AuthActions.loginFailure, AuthActions.registerFailure, (state, { failure }): AuthState => ({
    ...state,
    status: 'error',
    error: failure,
  })),
  on(
    AuthActions.restoreSessionFailure,
    AuthActions.loggedOut,
    AuthActions.sessionExpired,
    (): AuthState => ({ ...initialAuthState, sessionReady: true }),
  ),
  on(AuthActions.clearError, (state): AuthState => ({ ...state, status: 'idle', error: null })),
);
