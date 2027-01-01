import type { Color, Icon } from '../../../shared/models/api.types';

export type HabitColor = Color;
export type HabitIcon = Icon;

/** A habit as the front end uses it (camelCase). The API's `archived_at`/`created_at` are mapped, ADR-0014. */
export interface Habit {
  id: number;
  name: string;
  color: HabitColor;
  icon: HabitIcon;
  /** ISO weekdays, 1 = Monday .. 7 = Sunday, ascending. */
  weekdays: number[];
  /** ISO date-time, or `null` for an active habit. */
  archivedAt: string | null;
  createdAt: string;
}

/** What the form edits (create and update): the contract's `HabitInput`, whose fields are single words. */
export interface HabitDraft {
  name: string;
  color: HabitColor;
  icon: HabitIcon;
  weekdays: number[];
}
