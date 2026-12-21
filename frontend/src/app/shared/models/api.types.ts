import type { components } from './api.generated';

/**
 * Apelidos legíveis para os tipos gerados do contrato (api/openapi.yaml).
 * Não escreva tipos de API à mão: regenere com `npm run api:types` e acrescente o apelido aqui.
 */
type Schemas = components['schemas'];

export type ApiError = Schemas['Error'];
export type ErrorCode = Schemas['ErrorCode'];

export type RegisterRequest = Schemas['RegisterRequest'];
export type LoginRequest = Schemas['LoginRequest'];
export type AuthResponse = Schemas['AuthResponse'];
export type User = Schemas['User'];

export type Color = Schemas['Color'];
export type Icon = Schemas['Icon'];
export type Weekdays = Schemas['Weekdays'];
export type Habit = Schemas['Habit'];
export type HabitInput = Schemas['HabitInput'];

export type LogResult = Schemas['LogResult'];
export type TodayItem = Schemas['TodayItem'];
export type TodayView = Schemas['TodayView'];
export type WeekCell = Schemas['WeekCell'];
export type WeekView = Schemas['WeekView'];
export type HabitStats = Schemas['HabitStats'];
export type Stats = Schemas['Stats'];
