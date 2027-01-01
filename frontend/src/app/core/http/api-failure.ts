import { HttpErrorResponse } from '@angular/common/http';

import type { ErrorCode } from '../../shared/models/api.types';
import { parseApiError, retryAfterSeconds } from './api-error';

/** What the screens need to know about a failed API call. They decide by `code`, never by `message`. */
export interface ApiFailure {
  /** `null` when the response did not follow the contract (network down, nginx page...). */
  code: ErrorCode | null;
  message: string;
  /** Field errors of a 422, keyed by the API's snake_case field names. */
  fieldErrors: Record<string, string[]>;
  /** Seconds to wait before trying again (429 `Retry-After`), or `null`. */
  retryAfterSeconds: number | null;
  /**
   * HTTP status (`0` when the server was not reached), or `null` when the failure did not come from an
   * HTTP response (e.g. a body that is not what the contract promises). Lets a feature know whether the
   * error interceptor already told the person (network, 401, 429, 5xx).
   */
  status: number | null;
}

/** Whatever went wrong becomes an `ApiFailure`. */
export function toApiFailure(error: unknown): ApiFailure {
  if (error instanceof HttpErrorResponse) {
    const apiError = parseApiError(error);

    if (apiError) {
      return {
        code: apiError.code,
        message: apiError.message,
        fieldErrors: narrowFieldErrors(apiError.errors),
        retryAfterSeconds: retryAfterSeconds(error),
        status: error.status,
      };
    }
  }

  return {
    code: null,
    message: 'Unable to complete the request.',
    fieldErrors: {},
    retryAfterSeconds: null,
    status: error instanceof HttpErrorResponse ? error.status : null,
  };
}

function narrowFieldErrors(errors: unknown): Record<string, string[]> {
  if (typeof errors !== 'object' || errors === null || Array.isArray(errors)) {
    return {};
  }

  const result: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(errors)) {
    if (Array.isArray(messages)) {
      result[field] = messages.filter((m): m is string => typeof m === 'string');
    }
  }

  return result;
}
