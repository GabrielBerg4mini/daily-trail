import type { ApiFailure } from '../../../core/http/api-failure';
import type { User } from '../../../shared/models/api.types';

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

/** A failed auth call: the generic API failure (`code`, field errors, `Retry-After`). */
export type AuthFailure = ApiFailure;
