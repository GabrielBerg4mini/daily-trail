import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { catchError, throwError } from 'rxjs';

import { AuthActions } from '../../features/auth/store/auth.actions';
import { currentDestination, loginUrlFor } from '../auth/login-redirect';
import { TokenStorage } from '../auth/token-storage';
import { NotificationService } from '../notifications/notification.service';
import { parseApiError, retryAfterSeconds } from './api-error';
import { API_BASE_URL } from './api-base-url.token';
import { isApiUrl } from './is-api-url';

/**
 * Handles API errors in a single place (doc 04, section 4). The error is always passed on to the
 * caller so NgRx can roll back the optimistic update and forms can show field errors.
 *
 * Decides by the contract's `code`, never by the `message` text (RNF-05).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = inject(API_BASE_URL);
  const tokens = inject(TokenStorage);
  const router = inject(Router);
  const store = inject(Store);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiUrl(req.url, baseUrl)) {
        const code = parseApiError(error)?.code;

        if (code === 'UNAUTHENTICATED' || error.status === 401) {
          // A 401 that belongs to an old session (the call left with another token) must not log out the new one,
          // and a 401 on logout itself only means "already revoked": the logout effect finishes the job.
          if (
            isFromCurrentSession(req.headers.get('Authorization'), tokens.get()) &&
            !isLogout(req.url)
          ) {
            // Read where the person is BEFORE telling the store: that makes the auth guard redirect at
            // once, and the router would already be on /login. Back to the same page after signing in
            // again: the person must not lose what they were doing.
            const loginUrl = loginUrlFor(currentDestination(router));
            tokens.clear();
            store.dispatch(AuthActions.sessionExpired());
            notifications.error('Your session has expired. Please sign in again.');
            void router.navigateByUrl(loginUrl);
          }
        } else if (code === 'TOO_MANY_REQUESTS' || error.status === 429) {
          notifications.error(tooManyRequestsMessage(retryAfterSeconds(error)));
        } else if (error.status === 0) {
          notifications.error(
            'Unable to reach the server. Check your internet connection and try again.',
          );
        } else if (error.status >= 500) {
          notifications.error('Something went wrong on the server. Please try again shortly.');
        }
        // 422 (fields) and other business-rule errors: the screen decides what to show.
      }

      return throwError(() => error);
    }),
  );
};

function tooManyRequestsMessage(seconds: number | null): string {
  if (seconds === null) {
    return 'Too many attempts. Please try again shortly.';
  }

  return `Too many attempts. Please try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
}

/** A call without an Authorization header (nothing was sent) counts as the current session: it is the "no token" 401. */
function isFromCurrentSession(authorization: string | null, currentToken: string | null): boolean {
  return authorization === null || authorization === `Bearer ${currentToken ?? ''}`;
}

function isLogout(url: string): boolean {
  return url.endsWith('/auth/logout');
}
