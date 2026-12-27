import { HttpErrorResponse } from '@angular/common/http';

import { parseApiError, retryAfterSeconds } from '../../../core/http/api-error';
import type { LoginRequest, RegisterRequest } from '../../../shared/models/api.types';
import type { AuthFailure, AuthUser, Credentials, Registration, Session } from './auth.models';

/**
 * Mappers between the API (snake_case DTOs) and the domain (camelCase), ADR-0014.
 * Data that comes from the network is `unknown` and is narrowed here, in one place.
 */

export function toLoginRequest(credentials: Credentials): LoginRequest {
  return { email: credentials.email, password: credentials.password };
}

export function toRegisterRequest(registration: Registration): RegisterRequest {
  return {
    name: registration.name,
    email: registration.email,
    password: registration.password,
    password_confirmation: registration.passwordConfirmation,
    timezone: registration.timezone,
  };
}

/** Builds the user from an untrusted body, keeping only the known fields. Throws if it is malformed. */
export function toUser(body: unknown): AuthUser {
  if (
    isRecord(body) &&
    typeof body['id'] === 'number' &&
    typeof body['name'] === 'string' &&
    typeof body['email'] === 'string' &&
    typeof body['timezone'] === 'string'
  ) {
    return {
      id: body['id'],
      name: body['name'],
      email: body['email'],
      timezone: body['timezone'],
    };
  }

  throw new Error('Unexpected response: not a user.');
}

/** `{ token, data }` (AuthResponse) to the domain session. Throws if it is malformed. */
export function toSession(body: unknown): Session {
  if (isRecord(body) && typeof body['token'] === 'string' && body['token'] !== '') {
    return { token: body['token'], user: toUser(body['data']) };
  }

  throw new Error('Unexpected response: not a session.');
}

/** Whatever went wrong becomes an `AuthFailure`; screens decide by `code`, never by `message`. */
export function toAuthFailure(error: unknown): AuthFailure {
  if (error instanceof HttpErrorResponse) {
    const apiError = parseApiError(error);

    if (apiError) {
      return {
        code: apiError.code,
        message: apiError.message,
        fieldErrors: narrowFieldErrors(apiError.errors),
        retryAfterSeconds: retryAfterSeconds(error),
      };
    }
  }

  return {
    code: null,
    message: 'Unable to complete the request.',
    fieldErrors: {},
    retryAfterSeconds: null,
  };
}

function narrowFieldErrors(errors: unknown): Record<string, string[]> {
  if (!isRecord(errors)) {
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
