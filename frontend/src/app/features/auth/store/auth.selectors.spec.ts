import { initialAuthState } from './auth.reducer';
import {
  selectAuthError,
  selectAuthStatus,
  selectFieldErrors,
  selectIsAuthenticated,
  selectIsLoading,
  selectIsSessionReady,
  selectUser,
} from './auth.selectors';

const USER = { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' };
const root = (auth: typeof initialAuthState) => ({ auth });

describe('auth selectors', () => {
  it('is not authenticated without a user, even with a token in the state', () => {
    expect(selectIsAuthenticated(root({ ...initialAuthState, token: '1|abc' }))).toBe(false);
  });

  it('is authenticated when there is a user', () => {
    const state = root({ ...initialAuthState, user: USER, token: '1|abc' });

    expect(selectIsAuthenticated(state)).toBe(true);
    expect(selectUser(state)).toEqual(USER);
  });

  it('exposes status, loading flag and readiness', () => {
    const state = root({ ...initialAuthState, status: 'loading', sessionReady: true });

    expect(selectAuthStatus(state)).toBe('loading');
    expect(selectIsLoading(state)).toBe(true);
    expect(selectIsSessionReady(state)).toBe(true);
  });

  it('exposes the failure and its field errors (empty when there is none)', () => {
    expect(selectFieldErrors(root(initialAuthState))).toEqual({});

    const failure = {
      code: 'VALIDATION_ERROR' as const,
      message: 'Invalid.',
      fieldErrors: { email: ['This email is already in use.'] },
      retryAfterSeconds: null,
      status: null,
    };
    const state = root({ ...initialAuthState, status: 'error', error: failure });

    expect(selectAuthError(state)).toEqual(failure);
    expect(selectFieldErrors(state)).toEqual({ email: ['This email is already in use.'] });
  });
});
