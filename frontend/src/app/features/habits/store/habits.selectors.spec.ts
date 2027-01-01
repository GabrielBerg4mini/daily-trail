import type { ApiFailure } from '../../../core/http/api-failure';
import type { Habit } from '../data-access/habits.models';
import { HabitsActions } from './habits.actions';
import { HABITS_FEATURE_KEY, habitsReducer, initialHabitsState } from './habits.reducer';
import {
  selectActiveHabits,
  selectArchivedHabits,
  selectHabitById,
  selectHabitsError,
  selectHabitsFieldErrors,
  selectHabitsStatus,
  selectIsHabitsLoading,
  selectShowArchived,
  selectVisibleHabits,
} from './habits.selectors';

const habit = (id: number, archivedAt: string | null = null): Habit => ({
  id,
  name: `Habit ${id}`,
  color: 'olive',
  icon: 'book',
  weekdays: [1],
  archivedAt,
  createdAt: '2026-12-29T10:00:00+00:00',
});

const rootWith = (habits: Habit[], archivedView = false) => ({
  [HABITS_FEATURE_KEY]: [
    HabitsActions.load({ archived: archivedView }),
    HabitsActions.loadSuccess({
      archived: false,
      habits: habits.filter((h) => h.archivedAt === null),
    }),
    HabitsActions.loadSuccess({
      archived: true,
      habits: habits.filter((h) => h.archivedAt !== null),
    }),
  ].reduce(habitsReducer, initialHabitsState),
});

const MIXED = [habit(1), habit(2, '2026-12-30T08:00:00+00:00'), habit(3)];

describe('habits selectors', () => {
  it('separates active and archived habits', () => {
    const root = rootWith(MIXED);

    expect(selectActiveHabits(root).map((h) => h.id)).toEqual([1, 3]);
    expect(selectArchivedHabits(root).map((h) => h.id)).toEqual([2]);
  });

  it('shows the list chosen by the filter', () => {
    expect(selectVisibleHabits(rootWith(MIXED, false)).map((h) => h.id)).toEqual([1, 3]);
    expect(selectVisibleHabits(rootWith(MIXED, true)).map((h) => h.id)).toEqual([2]);
    expect(selectShowArchived(rootWith(MIXED, true))).toBe(true);
  });

  it('finds a habit by id, or null when there is none', () => {
    const root = rootWith(MIXED);

    expect(selectHabitById(2)(root)?.name).toBe('Habit 2');
    expect(selectHabitById(99)(root)).toBeNull();
  });

  it('exposes status, loading flag and error', () => {
    const failure: ApiFailure = {
      code: 'VALIDATION_ERROR',
      message: 'x',
      fieldErrors: { name: ['Too short.'] },
      retryAfterSeconds: null,
      status: null,
    };
    const loading = {
      [HABITS_FEATURE_KEY]: habitsReducer(
        initialHabitsState,
        HabitsActions.load({ archived: false }),
      ),
    };
    const failed = {
      [HABITS_FEATURE_KEY]: habitsReducer(
        initialHabitsState,
        HabitsActions.createFailure({ failure }),
      ),
    };

    expect(selectHabitsStatus(loading)).toBe('loading');
    expect(selectIsHabitsLoading(loading)).toBe(true);
    expect(selectHabitsError(failed)).toEqual(failure);
    expect(selectHabitsFieldErrors(failed)).toEqual({ name: ['Too short.'] });
    expect(selectHabitsFieldErrors(rootWith([]))).toEqual({});
  });
});
