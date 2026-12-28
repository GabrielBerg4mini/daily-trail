import type { ErrorCode, User } from '../../../shared/models/api.types';

/** The generated `User` is already camelCase (single-word fields), so it is aliased, not mapped (ADR-0014). */
export type AuthUser = User;

export interface Session {
  token: string;
  user: AuthUser;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Registration {
  name: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  timezone: string;
}

/** What the screens need to know about a failed auth call. They decide by `code`, never by `message`. */
export interface AuthFailure {
  /** `null` when the response did not follow the contract (network down, nginx page...). */
  code: ErrorCode | null;
  message: string;
  /** Field errors of a 422, keyed by the API's snake_case field names. */
  fieldErrors: Record<string, string[]>;
  /** Seconds to wait before trying again (429 `Retry-After`), or `null`. */
  retryAfterSeconds: number | null;
}
