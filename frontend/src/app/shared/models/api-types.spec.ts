import { expectTypeOf } from 'vitest';

import type { ApiError, Habit, LogResult, TodayView, User, WeekCell } from './api.types';

// Estes testes são de TIPO: se o contrato (api/openapi.yaml) perder um `required`, deixar de
// listar um código de erro ou mudar um campo, este arquivo deixa de compilar e `ng test` falha.

describe('tipos gerados do contrato OpenAPI', () => {
  it('campos obrigatórios das respostas não são opcionais', () => {
    expectTypeOf<User['id']>().toEqualTypeOf<number>();
    expectTypeOf<Habit['id']>().toEqualTypeOf<number>();
    expectTypeOf<Habit['name']>().toEqualTypeOf<string>();
    expectTypeOf<LogResult['current_streak']>().toEqualTypeOf<number>();
    expectTypeOf<TodayView['items']>().toBeArray();
  });

  it('campos que podem ser nulos são "obrigatórios e nulos", e não ausentes', () => {
    expectTypeOf<Habit['archived_at']>().toEqualTypeOf<string | null>();
  });

  it('o código de erro é uma união fechada, e não string solta', () => {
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
    >();
  });

  it('o estado da célula da semana é uma união fechada', () => {
    expectTypeOf<WeekCell['state']>().toEqualTypeOf<
      'done' | 'pending' | 'not_expected' | 'locked' | 'future'
    >();
  });
});
