import { createFeatureSelector, createSelector } from '@ngrx/store';

import { HABITS_FEATURE_KEY, habitsAdapter, type HabitsState } from './habits.reducer';

const selectHabitsState = createFeatureSelector<HabitsState>(HABITS_FEATURE_KEY);
const { selectAll } = habitsAdapter.getSelectors();

export const selectAllHabits = createSelector(selectHabitsState, selectAll);
export const selectActiveHabits = createSelector(selectAllHabits, (habits) =>
  habits.filter((habit) => habit.archivedAt === null),
);
export const selectArchivedHabits = createSelector(selectAllHabits, (habits) =>
  habits.filter((habit) => habit.archivedAt !== null),
);

export const selectShowArchived = createSelector(selectHabitsState, (state) => state.showArchived);
/** The list the habits page shows, according to its filter. */
export const selectVisibleHabits = createSelector(
  selectShowArchived,
  selectActiveHabits,
  selectArchivedHabits,
  (showArchived, active, archived) => (showArchived ? archived : active),
);

export const selectHabitById = (id: number) =>
  createSelector(selectHabitsState, (state) => state.entities[id] ?? null);

export const selectHabitsStatus = createSelector(selectHabitsState, (state) => state.status);
export const selectIsHabitsLoading = createSelector(
  selectHabitsStatus,
  (status) => status === 'loading',
);
export const selectHabitsError = createSelector(selectHabitsState, (state) => state.error);
export const selectHabitsFieldErrors = createSelector(
  selectHabitsError,
  (error): Record<string, string[]> => error?.fieldErrors ?? {},
);
