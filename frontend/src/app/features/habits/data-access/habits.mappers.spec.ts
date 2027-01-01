import { toHabit, toHabitInput, toHabitList } from './habits.mappers';
import type { Habit } from './habits.models';

const DTO = {
  id: 1,
  name: 'Drink water',
  color: 'teal',
  icon: 'water',
  weekdays: [1, 3, 5],
  archived_at: null,
  created_at: '2026-12-29T10:00:00+00:00',
};

const HABIT: Habit = {
  id: 1,
  name: 'Drink water',
  color: 'teal',
  icon: 'water',
  weekdays: [1, 3, 5],
  archivedAt: null,
  createdAt: '2026-12-29T10:00:00+00:00',
};

describe('habit mappers (ADR-0014)', () => {
  describe('toHabit', () => {
    it('maps the snake_case DTO to the camelCase domain model', () => {
      expect(toHabit(DTO)).toEqual(HABIT);
    });

    it('keeps the archive date of an archived habit', () => {
      const archived = toHabit({ ...DTO, archived_at: '2026-12-30T08:00:00+00:00' });

      expect(archived.archivedAt).toBe('2026-12-30T08:00:00+00:00');
    });

    it('keeps only the known fields (an extra field from the network is dropped)', () => {
      expect(toHabit({ ...DTO, user_id: 99, secret: 'x' })).toEqual(HABIT);
    });

    it.each([
      ['null', null],
      ['a string', 'habit'],
      ['an array', [DTO]],
      ['no id', { ...DTO, id: undefined }],
      ['id as text', { ...DTO, id: '1' }],
      ['no name', { ...DTO, name: undefined }],
      ['an unknown color', { ...DTO, color: 'pink' }],
      ['an unknown icon', { ...DTO, icon: 'rocket' }],
      ['weekdays not a list', { ...DTO, weekdays: '1,3' }],
      ['a weekday as text', { ...DTO, weekdays: ['1'] }],
      ['a weekday out of range', { ...DTO, weekdays: [0, 8] }],
      ['a fractional weekday', { ...DTO, weekdays: [1.5] }],
      ['archived_at as a number', { ...DTO, archived_at: 5 }],
      ['no created_at', { ...DTO, created_at: undefined }],
    ])('throws when the body is malformed: %s', (_name, body) => {
      expect(() => toHabit(body)).toThrow('Unexpected response: not a habit.');
    });
  });

  describe('toHabitList', () => {
    it('maps the items of { data: [...] }', () => {
      expect(toHabitList({ data: [DTO, { ...DTO, id: 2 }] })).toEqual([HABIT, { ...HABIT, id: 2 }]);
    });

    it('accepts an empty list', () => {
      expect(toHabitList({ data: [] })).toEqual([]);
    });

    it.each([
      ['no envelope', [DTO]],
      ['data not a list', { data: DTO }],
      ['null', null],
    ])('throws on %s', (_name, body) => {
      expect(() => toHabitList(body)).toThrow('Unexpected response: not a list of habits.');
    });

    it('throws when one item is malformed (never silently skips it)', () => {
      expect(() => toHabitList({ data: [DTO, { ...DTO, color: 'pink' }] })).toThrow();
    });
  });

  describe('toHabitInput', () => {
    it('builds the request body from a draft, with only the contract fields', () => {
      const draft = { name: 'Read', color: 'blue', icon: 'book', weekdays: [2, 4] } as const;

      expect(toHabitInput({ ...draft, id: 5, archivedAt: 'x' } as never)).toEqual({
        name: 'Read',
        color: 'blue',
        icon: 'book',
        weekdays: [2, 4],
      });
    });
  });
});
