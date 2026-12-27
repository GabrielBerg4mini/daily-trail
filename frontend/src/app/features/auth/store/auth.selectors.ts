import { createFeatureSelector, createSelector } from '@ngrx/store';

import { AUTH_FEATURE_KEY, type AuthState } from './auth.reducer';

const selectAuthState = createFeatureSelector<AuthState>(AUTH_FEATURE_KEY);

export const selectUser = createSelector(selectAuthState, (state) => state.user);
export const selectAuthStatus = createSelector(selectAuthState, (state) => state.status);
export const selectAuthError = createSelector(selectAuthState, (state) => state.error);
export const selectIsSessionReady = createSelector(selectAuthState, (state) => state.sessionReady);

/** Authenticated means "we know the user", not merely "a token exists" (it may be expired). */
export const selectIsAuthenticated = createSelector(selectUser, (user) => user !== null);
export const selectIsLoading = createSelector(selectAuthStatus, (status) => status === 'loading');
export const selectFieldErrors = createSelector(
  selectAuthError,
  (error): Record<string, string[]> => error?.fieldErrors ?? {},
);
