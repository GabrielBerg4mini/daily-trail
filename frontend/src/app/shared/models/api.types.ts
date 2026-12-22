import type { components } from './api.generated';

/**
 * Readable aliases for the types generated from the contract (api/openapi.yaml).
 * Do not hand-write API types: regenerate with `npm run api:types` and add the alias here.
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
