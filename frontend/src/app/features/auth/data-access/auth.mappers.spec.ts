import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';

import {
  toAuthFailure,
  toLoginRequest,
  toRegisterRequest,
  toSession,
  toUser,
} from './auth.mappers';

const USER = { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' };

describe('auth mappers', () => {
  it('maps the camelCase registration to the snake_case request', () => {
    expect(
      toRegisterRequest({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'correct-horse',
        passwordConfirmation: 'correct-horse',
        timezone: 'America/Sao_Paulo',
      }),
    ).toEqual({
      name: 'Ana',
      email: 'ana@example.com',
      password: 'correct-horse',
      password_confirmation: 'correct-horse',
      timezone: 'America/Sao_Paulo',
    });
  });

  it('sends only email and password on login', () => {
    expect(toLoginRequest({ email: 'ana@example.com', password: 'x' })).toEqual({
      email: 'ana@example.com',
      password: 'x',
    });
  });

  it('maps the auth response to a session', () => {
    expect(toSession({ token: '1|abc', data: USER })).toEqual({ token: '1|abc', user: USER });
  });

  it('keeps only the known user fields', () => {
    expect(toUser({ ...USER, password: 'leaked' })).toEqual(USER);
  });

  it.each([
    ['null', null],
    ['a string', 'oops'],
    ['no token', { data: USER }],
    ['empty token', { token: '', data: USER }],
    ['no user', { token: '1|abc' }],
    ['a user without id', { token: '1|abc', data: { ...USER, id: undefined } }],
    ['a user with a numeric e-mail', { token: '1|abc', data: { ...USER, email: 5 } }],
  ])('refuses a malformed response (%s)', (_name, body) => {
    expect(() => toSession(body)).toThrow();
  });

  describe('toAuthFailure', () => {
    it('reads code, message and field errors from the contract body', () => {
      const error = new HttpErrorResponse({
        status: 422,
        error: {
          message: 'The email field is required.',
          code: 'VALIDATION_ERROR',
          errors: { email: ['The email field is required.'] },
        },
      });

      expect(toAuthFailure(error)).toEqual({
        code: 'VALIDATION_ERROR',
        message: 'The email field is required.',
        fieldErrors: { email: ['The email field is required.'] },
        retryAfterSeconds: null,
        status: 422,
      });
    });

    it('carries the HTTP status (0 when the server was not reached)', () => {
      expect(toAuthFailure(new HttpErrorResponse({ status: 0 })).status).toBe(0);
      expect(
        toAuthFailure(new HttpErrorResponse({ status: 503, error: 'Service Unavailable' })).status,
      ).toBe(503);
    });

    it('has no status when the failure did not come from an HTTP response', () => {
      expect(toAuthFailure(new Error('Unexpected response: not a habit.')).status).toBeNull();
    });

    it('carries the Retry-After seconds of a 429', () => {
      const error = new HttpErrorResponse({
        status: 429,
        headers: new HttpHeaders({ 'Retry-After': '42' }),
        error: { message: 'Too many attempts.', code: 'TOO_MANY_REQUESTS' },
      });

      expect(toAuthFailure(error)).toMatchObject({
        code: 'TOO_MANY_REQUESTS',
        retryAfterSeconds: 42,
      });
    });

    it('has no field errors when the body does not bring any', () => {
      const error = new HttpErrorResponse({
        status: 422,
        error: { message: 'Invalid credentials.', code: 'INVALID_CREDENTIALS' },
      });

      expect(toAuthFailure(error).fieldErrors).toEqual({});
    });

    it('has a null code when the response is not the contract (network error)', () => {
      const failure = toAuthFailure(
        new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }),
      );

      expect(failure.code).toBeNull();
      expect(failure.fieldErrors).toEqual({});
    });

    it('has a null code for something that is not an HTTP error at all', () => {
      expect(toAuthFailure(new Error('bad response')).code).toBeNull();
    });
  });
});
