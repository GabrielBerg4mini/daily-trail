import type { HabitInput } from '../../../shared/models/api.types';
import type { Habit, HabitColor, HabitDraft, HabitIcon } from './habits.models';

/**
 * Mappers between the API (snake_case DTOs) and the domain (camelCase), ADR-0014.
 * Data that comes from the network is `unknown` and is narrowed here, in one place.
 */

// `Record<Color, true>` makes the compiler fail when the contract gains a color this list lacks.
const COLORS: Record<HabitColor, true> = {
  coral: true,
  mustard: true,
  olive: true,
  teal: true,
  blue: true,
  lilac: true,
};
const ICONS: Record<HabitIcon, true> = {
  water: true,
  book: true,
  running: true,
  meditation: true,
  sleep: true,
  study: true,
  code: true,
  apple: true,
  music: true,
  money: true,
  walking: true,
  heart: true,
};

const isColor = (value: unknown): value is HabitColor =>
  typeof value === 'string' && Object.hasOwn(COLORS, value);
const isIcon = (value: unknown): value is HabitIcon =>
  typeof value === 'string' && Object.hasOwn(ICONS, value);
const isWeekday = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 7;

/** Builds a habit from an untrusted body, keeping only the known fields. Throws if it is malformed. */
export function toHabit(body: unknown): Habit {
  if (
    isRecord(body) &&
    typeof body['id'] === 'number' &&
    typeof body['name'] === 'string' &&
    isColor(body['color']) &&
    isIcon(body['icon']) &&
    Array.isArray(body['weekdays']) &&
    body['weekdays'].every(isWeekday) &&
    (body['archived_at'] === null || typeof body['archived_at'] === 'string') &&
    typeof body['created_at'] === 'string'
  ) {
    return {
      id: body['id'],
      name: body['name'],
      color: body['color'],
      icon: body['icon'],
      weekdays: [...body['weekdays']],
      archivedAt: body['archived_at'],
      createdAt: body['created_at'],
    };
  }

  throw new Error('Unexpected response: not a habit.');
}

/** `{ data: Habit }` (create, update, archive, unarchive). */
export function toHabitResponse(body: unknown): Habit {
  return toHabit(isRecord(body) ? body['data'] : null);
}

/** `{ data: Habit[] }`. One malformed item fails the whole list: it is never silently skipped. */
export function toHabitList(body: unknown): Habit[] {
  if (isRecord(body) && Array.isArray(body['data'])) {
    return body['data'].map(toHabit);
  }

  throw new Error('Unexpected response: not a list of habits.');
}

/** The request body: only the contract's fields, whatever else the draft object carries. */
export function toHabitInput(draft: HabitDraft): HabitInput {
  return {
    name: draft.name,
    color: draft.color,
    icon: draft.icon,
    weekdays: [...draft.weekdays],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
