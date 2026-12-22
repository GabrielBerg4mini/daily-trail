import { HttpErrorResponse } from '@angular/common/http';

import type { ApiError } from '../../shared/models/api.types';

/**
 * Returns the contract's standard error body (`{ message, code, errors? }`), or `null` if the
 * response does not follow that format (e.g. network error, nginx error page).
 */
export function parseApiError(error: HttpErrorResponse): ApiError | null {
  const body: unknown = error.error;

  if (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as Record<string, unknown>)['code'] === 'string' &&
    typeof (body as Record<string, unknown>)['message'] === 'string'
  ) {
    return body as ApiError;
  }

  return null;
}

/** Seconds to wait given by the `Retry-After` header (429), or `null` if missing/invalid. */
export function retryAfterSeconds(error: HttpErrorResponse): number | null {
  const seconds = Number.parseInt(error.headers.get('Retry-After') ?? '', 10);

  return Number.isFinite(seconds) && seconds >= 1 ? seconds : null;
}
