import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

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
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiUrl(req.url, baseUrl)) {
        const code = parseApiError(error)?.code;

        if (code === 'UNAUTHENTICATED' || error.status === 401) {
          tokens.clear();
          notifications.error('Your session has expired. Please sign in again.');
          void router.navigateByUrl('/login');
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
