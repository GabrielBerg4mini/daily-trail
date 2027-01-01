import type { AuthFailure, Session } from '../data-access/auth.models';
import { AuthActions } from './auth.actions';
import { authReducer, initialAuthState } from './auth.reducer';

const SESSION: Session = {
  token: '1|abc',
  user: { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' },
};
const FAILURE: AuthFailure = {
  code: 'INVALID_CREDENTIALS',
  message: 'Invalid credentials.',
  fieldErrors: {},
  retryAfterSeconds: null,
  status: null,
};

describe('authReducer', () => {
  it('starts anonymous, idle, and without knowing yet whether a session exists', () => {
    expect(initialAuthState).toEqual({
      user: null,
      token: null,
      status: 'idle',
      error: null,
      sessionReady: false,
    });
  });

  it.each([
    ['login', AuthActions.login({ credentials: { email: 'a@b.com', password: 'x' } })],
    [
      'register',
      AuthActions.register({
        registration: {
          name: 'Ana',
          email: 'a@b.com',
          password: 'x',
          passwordConfirmation: 'x',
          timezone: 'UTC',
        },
      }),
    ],
  ])('%s: goes to loading and drops the previous error', (_name, action) => {
    const state = authReducer({ ...initialAuthState, status: 'error', error: FAILURE }, action);

    expect(state.status).toBe('loading');
    expect(state.error).toBeNull();
  });

  it.each([
    ['loginSuccess', AuthActions.loginSuccess({ session: SESSION })],
    ['registerSuccess', AuthActions.registerSuccess({ session: SESSION })],
    ['restoreSessionSuccess', AuthActions.restoreSessionSuccess({ session: SESSION })],
  ])('%s: stores the user and the token', (_name, action) => {
    const state = authReducer({ ...initialAuthState, status: 'loading' }, action);

    expect(state).toEqual({
      user: SESSION.user,
      token: SESSION.token,
      status: 'idle',
      error: null,
      sessionReady: true,
    });
  });

  it.each([
    ['loginFailure', AuthActions.loginFailure({ failure: FAILURE })],
    ['registerFailure', AuthActions.registerFailure({ failure: FAILURE })],
  ])('%s: keeps the failure for the screen and stays anonymous', (_name, action) => {
    const state = authReducer({ ...initialAuthState, status: 'loading' }, action);

    expect(state.status).toBe('error');
    expect(state.error).toEqual(FAILURE);
    expect(state.user).toBeNull();
  });

  it('restoreSessionFailure: anonymous, but the app now knows it (guards can decide)', () => {
    const state = authReducer(initialAuthState, AuthActions.restoreSessionFailure());

    expect(state).toEqual({ ...initialAuthState, sessionReady: true });
  });

  it.each([
    ['loggedOut', AuthActions.loggedOut()],
    ['sessionExpired', AuthActions.sessionExpired()],
  ])('%s: wipes user and token', (_name, action) => {
    const logged = authReducer(initialAuthState, AuthActions.loginSuccess({ session: SESSION }));

    const state = authReducer(logged, action);

    expect(state).toEqual({ ...initialAuthState, sessionReady: true });
  });

  it('clearError: removes the failure and goes back to idle', () => {
    const failed = authReducer(initialAuthState, AuthActions.loginFailure({ failure: FAILURE }));

    expect(authReducer(failed, AuthActions.clearError())).toMatchObject({
      status: 'idle',
      error: null,
    });
  });
});
