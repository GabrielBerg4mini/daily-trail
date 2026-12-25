import { expectTypeOf } from 'vitest';

import type { ApiError, Habit, LogResult, TodayView, User, WeekCell } from './api.types';

// These are TYPE tests: if the contract (api/openapi.yaml) loses a `required`, stops listing an
// error code or changes a field, this file stops compiling and `ng test` fails.

describe('types generated from the OpenAPI contract', () => {
  it('required response fields are not optional', () => {
    expectTypeOf<User['id']>().toEqualTypeOf<number>();
    expectTypeOf<Habit['id']>().toEqualTypeOf<number>();
    expectTypeOf<Habit['name']>().toEqualTypeOf<string>();
    expectTypeOf<LogResult['current_streak']>().toEqualTypeOf<number>();
    expectTypeOf<TodayView['items']>().toBeArray();
  });

  it('nullable fields are "required and null", not absent', () => {
    expectTypeOf<Habit['archived_at']>().toEqualTypeOf<string | null>();
  });

  it('the error code is a closed union, not a loose string', () => {
    expectTypeOf<ApiError['code']>().toEqualTypeOf<
      | 'UNAUTHENTICATED'
      | 'NOT_FOUND'
      | 'VALIDATION_ERROR'
      | 'INVALID_CREDENTIALS'
      | 'TOO_MANY_REQUESTS'
      | 'INVALID_DATE'
      | 'DATE_IN_FUTURE'
      | 'DATE_OUT_OF_RANGE'
      | 'HABIT_ARCHIVED'
      | 'DAY_NOT_EXPECTED'
      | 'METHOD_NOT_ALLOWED'
      | 'REQUEST_REJECTED'
      | 'INTERNAL_ERROR'
    >();
  });

  it('the week cell state is a closed union', () => {
    expectTypeOf<WeekCell['state']>().toEqualTypeOf<
      'done' | 'pending' | 'not_expected' | 'locked' | 'future'
    >();
  });
});
