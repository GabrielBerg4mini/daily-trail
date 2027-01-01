import type { ApiFailure } from '../../../core/http/api-failure';
import { AuthActions } from '../../auth/store/auth.actions';
import type { Habit } from '../data-access/habits.models';
import { HabitsActions } from './habits.actions';
import { habitsReducer, initialHabitsState, type HabitsState } from './habits.reducer';

const habit = (id: number, overrides: Partial<Habit> = {}): Habit => ({
  id,
  name: `Habit ${id}`,
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2, 3, 4, 5, 6, 7],
  archivedAt: null,
  createdAt: '2026-12-29T10:00:00+00:00',
  ...overrides,
});
const archivedHabit = (id: number) => habit(id, { archivedAt: '2026-12-30T08:00:00+00:00' });

const FAILURE: ApiFailure = {
  code: 'VALIDATION_ERROR',
  message: 'x',
  fieldErrors: {},
  retryAfterSeconds: null,
  status: null,
};

const run = (state: HabitsState, ...actions: Parameters<typeof habitsReducer>[1][]): HabitsState =>
  actions.reduce((current, action) => habitsReducer(current, action), state);

const ids = (state: HabitsState) => state.ids;

describe('habitsReducer', () => {
  it('starts empty and idle', () => {
    expect(initialHabitsState).toMatchObject({
      ids: [],
      status: 'idle',
      error: null,
      showArchived: false,
    });
  });

  describe('load', () => {
    it('goes to loading, clears the error and remembers which list is being shown', () => {
      const failed = run(initialHabitsState, HabitsActions.loadFailure({ failure: FAILURE }));

      const loading = run(failed, HabitsActions.load({ archived: true }));

      expect(loading).toMatchObject({ status: 'loading', error: null, showArchived: true });
    });

    it('stores the loaded habits, sorted by id, and goes back to idle', () => {
      const state = run(
        initialHabitsState,
        HabitsActions.load({ archived: false }),
        HabitsActions.loadSuccess({ archived: false, habits: [habit(3), habit(1), habit(2)] }),
      );

      expect(ids(state)).toEqual([1, 2, 3]);
      expect(state.status).toBe('idle');
    });

    it('replaces only the list that was loaded: the archived ones survive an active reload', () => {
      const state = run(
        initialHabitsState,
        HabitsActions.loadSuccess({ archived: true, habits: [archivedHabit(9)] }),
        HabitsActions.loadSuccess({ archived: false, habits: [habit(1)] }),
        HabitsActions.loadSuccess({ archived: false, habits: [habit(2)] }),
      );

      expect(ids(state)).toEqual([2, 9]);
    });

    it('drops an active habit the server no longer returns (deleted elsewhere)', () => {
      const state = run(
        initialHabitsState,
        HabitsActions.loadSuccess({ archived: false, habits: [habit(1), habit(2)] }),
        HabitsActions.loadSuccess({ archived: false, habits: [habit(2)] }),
      );

      expect(ids(state)).toEqual([2]);
    });

    it('keeps what it had and records the failure', () => {
      const state = run(
        initialHabitsState,
        HabitsActions.loadSuccess({ archived: false, habits: [habit(1)] }),
        HabitsActions.load({ archived: false }),
        HabitsActions.loadFailure({ failure: FAILURE }),
      );

      expect(state).toMatchObject({ status: 'error', error: FAILURE });
      expect(ids(state)).toEqual([1]);
    });
  });

  describe('changes', () => {
    const withTwo = run(
      initialHabitsState,
      HabitsActions.loadSuccess({ archived: false, habits: [habit(1), habit(2)] }),
    );

    it.each([
      [
        'create',
        HabitsActions.create({ draft: { name: 'x', color: 'blue', icon: 'book', weekdays: [1] } }),
      ],
      [
        'update',
        HabitsActions.update({
          id: 1,
          draft: { name: 'x', color: 'blue', icon: 'book', weekdays: [1] },
        }),
      ],
      ['archive', HabitsActions.archive({ id: 1 })],
      ['unarchive', HabitsActions.unarchive({ id: 1 })],
      ['delete', HabitsActions.delete({ id: 1 })],
    ])('%s: goes to loading and clears the previous error', (_name, action) => {
      const failed = run(withTwo, HabitsActions.loadFailure({ failure: FAILURE }));

      expect(run(failed, action)).toMatchObject({ status: 'loading', error: null });
    });

    it('adds a created habit', () => {
      const state = run(withTwo, HabitsActions.createSuccess({ habit: habit(3) }));

      expect(ids(state)).toEqual([1, 2, 3]);
      expect(state.status).toBe('idle');
    });

    it('replaces an updated habit', () => {
      const state = run(
        withTwo,
        HabitsActions.updateSuccess({ habit: habit(1, { name: 'Renamed' }) }),
      );

      expect(state.entities[1]?.name).toBe('Renamed');
      expect(ids(state)).toEqual([1, 2]);
    });

    it('keeps an archived habit in the store, marked as archived', () => {
      const state = run(withTwo, HabitsActions.archiveSuccess({ habit: archivedHabit(1) }));

      expect(state.entities[1]?.archivedAt).not.toBeNull();
    });

    it('marks an unarchived habit as active again', () => {
      const state = run(
        withTwo,
        HabitsActions.archiveSuccess({ habit: archivedHabit(1) }),
        HabitsActions.unarchiveSuccess({ habit: habit(1) }),
      );

      expect(state.entities[1]?.archivedAt).toBeNull();
    });

    it('removes a deleted habit', () => {
      const state = run(withTwo, HabitsActions.deleteSuccess({ id: 1 }));

      expect(ids(state)).toEqual([2]);
    });

    it.each([
      ['create', HabitsActions.createFailure({ failure: FAILURE })],
      ['update', HabitsActions.updateFailure({ failure: FAILURE })],
      ['archive', HabitsActions.archiveFailure({ failure: FAILURE })],
      ['unarchive', HabitsActions.unarchiveFailure({ failure: FAILURE })],
      ['delete', HabitsActions.deleteFailure({ failure: FAILURE })],
    ])('%s failure: records the error and changes nothing else', (_name, action) => {
      const state = run(withTwo, action);

      expect(state).toMatchObject({ status: 'error', error: FAILURE });
      expect(ids(state)).toEqual([1, 2]);
    });

    it('clears the error', () => {
      const failed = run(withTwo, HabitsActions.createFailure({ failure: FAILURE }));

      expect(run(failed, HabitsActions.clearError())).toMatchObject({
        status: 'idle',
        error: null,
      });
    });
  });

  describe('privacy: nothing of one session survives into the next', () => {
    const loaded = run(
      initialHabitsState,
      HabitsActions.loadSuccess({ archived: false, habits: [habit(1)] }),
      HabitsActions.loadFailure({ failure: FAILURE }),
    );

    it.each([
      ['logout', AuthActions.loggedOut()],
      ['an expired session', AuthActions.sessionExpired()],
      [
        'a new login',
        AuthActions.loginSuccess({
          session: { token: 't', user: { id: 2, name: 'B', email: 'b@x.com', timezone: 'UTC' } },
        }),
      ],
      [
        'a new sign-up',
        AuthActions.registerSuccess({
          session: { token: 't', user: { id: 3, name: 'C', email: 'c@x.com', timezone: 'UTC' } },
        }),
      ],
    ])('empties the habits on %s', (_name, action) => {
      expect(run(loaded, action)).toEqual(initialHabitsState);
    });

    it('does not empty them when a stored session is restored after a reload', () => {
      const restored = run(
        loaded,
        AuthActions.restoreSessionSuccess({
          session: { token: 't', user: { id: 1, name: 'A', email: 'a@x.com', timezone: 'UTC' } },
        }),
      );

      expect(ids(restored)).toEqual([1]);
    });
  });
});
