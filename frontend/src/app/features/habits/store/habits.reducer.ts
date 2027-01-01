import { createEntityAdapter, type EntityState } from '@ngrx/entity';
import { createReducer, on } from '@ngrx/store';

import type { ApiFailure } from '../../../core/http/api-failure';
import { AuthActions } from '../../auth/store/auth.actions';
import type { Habit } from '../data-access/habits.models';
import { HabitsActions } from './habits.actions';

/** Key of the slice in the root state (`provideState`). */
export const HABITS_FEATURE_KEY = 'habits';

export interface HabitsState extends EntityState<Habit> {
  status: 'idle' | 'loading' | 'error';
  error: ApiFailure | null;
  /** Which list the habits page is showing: the archived habits or the active ones. */
  showArchived: boolean;
}

export const habitsAdapter = createEntityAdapter<Habit>({
  sortComparer: (a, b) => a.id - b.id,
});

export const initialHabitsState: HabitsState = habitsAdapter.getInitialState({
  status: 'idle',
  error: null,
  showArchived: false,
});

const requested = (state: HabitsState): HabitsState => ({
  ...state,
  status: 'loading',
  error: null,
});
const failed = (state: HabitsState, { failure }: { failure: ApiFailure }): HabitsState => ({
  ...state,
  status: 'error',
  error: failure,
});

export const habitsReducer = createReducer(
  initialHabitsState,

  on(HabitsActions.load, (state, { archived }): HabitsState => ({
    ...requested(state),
    showArchived: archived,
  })),
  // Replaces only the list that was loaded (active or archived): the other one is left alone, and an
  // habit the server no longer returns (deleted elsewhere) is dropped from it.
  on(HabitsActions.loadSuccess, (state, { archived, habits }): HabitsState => {
    const stale = habitsAdapter
      .getSelectors()
      .selectAll(state)
      .filter((habit) => (habit.archivedAt !== null) === archived)
      .map((habit) => habit.id);

    return {
      ...habitsAdapter.upsertMany(habits, habitsAdapter.removeMany(stale, state)),
      status: 'idle',
      error: null,
    };
  }),

  on(
    HabitsActions.create,
    HabitsActions.update,
    HabitsActions.archive,
    HabitsActions.unarchive,
    HabitsActions.delete,
    requested,
  ),
  on(
    HabitsActions.createSuccess,
    HabitsActions.updateSuccess,
    HabitsActions.archiveSuccess,
    HabitsActions.unarchiveSuccess,
    (state, { habit }): HabitsState => ({
      ...habitsAdapter.upsertOne(habit, state),
      status: 'idle',
      error: null,
    }),
  ),
  on(HabitsActions.deleteSuccess, (state, { id }): HabitsState => ({
    ...habitsAdapter.removeOne(id, state),
    status: 'idle',
    error: null,
  })),

  on(
    HabitsActions.loadFailure,
    HabitsActions.createFailure,
    HabitsActions.updateFailure,
    HabitsActions.archiveFailure,
    HabitsActions.unarchiveFailure,
    HabitsActions.deleteFailure,
    failed,
  ),
  on(HabitsActions.clearError, (state): HabitsState => ({ ...state, status: 'idle', error: null })),

  // Privacy: the habits belong to one session. When it ends (logout, expired token) or another person
  // signs in, nothing of the previous one may stay in memory. A page reload restores the same session.
  on(
    AuthActions.loggedOut,
    AuthActions.sessionExpired,
    AuthActions.loginSuccess,
    AuthActions.registerSuccess,
    (): HabitsState => initialHabitsState,
  ),
);
