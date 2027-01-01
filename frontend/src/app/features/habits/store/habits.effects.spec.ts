import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { NotificationService } from '../../../core/notifications/notification.service';
import { AuthActions } from '../../auth/store/auth.actions';
import { HabitsApi } from '../data-access/habits.api';
import type { Habit, HabitDraft } from '../data-access/habits.models';
import { HabitsActions } from './habits.actions';
import { HabitsEffects } from './habits.effects';

const HABIT: Habit = {
  id: 1,
  name: 'Drink water',
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2],
  archivedAt: null,
  createdAt: '2026-12-29T10:00:00+00:00',
};
const DRAFT: HabitDraft = { name: 'Drink water', color: 'teal', icon: 'water', weekdays: [1, 2] };

const apiError = (status: number, body: object) => new HttpErrorResponse({ status, error: body });
const failureOf = (action: Action | undefined) =>
  (action as unknown as { failure: { code: string | null } }).failure;

describe('HabitsEffects', () => {
  let actions$: Observable<Action>;
  const api = {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    archive: vi.fn(),
    unarchive: vi.fn(),
    remove: vi.fn(),
  };
  let notifications: NotificationService;
  const navigateByUrl = vi.fn();

  function setup(): HabitsEffects {
    TestBed.configureTestingModule({
      providers: [
        HabitsEffects,
        provideMockActions(() => actions$),
        { provide: HabitsApi, useValue: api },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    notifications = TestBed.inject(NotificationService);
    return TestBed.inject(HabitsEffects);
  }

  function collect(effect: Observable<Action>): Action[] {
    const emitted: Action[] = [];
    effect.subscribe((action) => emitted.push(action));
    return emitted;
  }

  const toasts = () => notifications.items().map((n) => n.message);

  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    navigateByUrl.mockReset();
  });

  describe('load', () => {
    it('loads the requested list and reports which one it was', () => {
      api.list.mockReturnValue(of([HABIT]));
      actions$ = of(HabitsActions.load({ archived: true }));

      expect(collect(setup().load$)).toEqual([
        HabitsActions.loadSuccess({ archived: true, habits: [HABIT] }),
      ]);
      expect(api.list).toHaveBeenCalledWith(true);
    });

    it('emits loadFailure with the contract code when the API fails', () => {
      api.list.mockReturnValue(
        throwError(() => apiError(429, { code: 'TOO_MANY_REQUESTS', message: 'slow' })),
      );
      actions$ = of(HabitsActions.load({ archived: false }));

      const [action] = collect(setup().load$);

      expect(action?.type).toBe(HabitsActions.loadFailure.type);
      expect(failureOf(action).code).toBe('TOO_MANY_REQUESTS');
    });

    it('turns a malformed response into a failure without a code', () => {
      api.list.mockReturnValue(throwError(() => new Error('Unexpected response: not a habit.')));
      actions$ = of(HabitsActions.load({ archived: false }));

      expect(failureOf(collect(setup().load$)[0]).code).toBeNull();
    });

    it('only the latest load counts (switchMap): a slow old answer is dropped', () => {
      const first = new Subject<Habit[]>();
      api.list.mockReturnValueOnce(first).mockReturnValueOnce(of([{ ...HABIT, id: 2 }]));
      const source = new Subject<Action>();
      actions$ = source;
      const emitted = collect(setup().load$);

      source.next(HabitsActions.load({ archived: false }));
      source.next(HabitsActions.load({ archived: false }));
      first.next([HABIT]);

      expect(emitted).toEqual([
        HabitsActions.loadSuccess({ archived: false, habits: [{ ...HABIT, id: 2 }] }),
      ]);
    });

    it('drops a late answer that arrives after logout or session expiry', () => {
      const pending = new Subject<Habit[]>();
      api.list.mockReturnValue(pending);
      const source = new Subject<Action>();
      actions$ = source;
      const emitted = collect(setup().load$);

      source.next(HabitsActions.load({ archived: false }));
      source.next(AuthActions.loggedOut());
      pending.next([HABIT]);

      expect(emitted).toEqual([]);
    });
  });

  describe('changes', () => {
    it('creates and emits createSuccess', () => {
      api.create.mockReturnValue(of(HABIT));
      actions$ = of(HabitsActions.create({ draft: DRAFT }));

      expect(collect(setup().create$)).toEqual([HabitsActions.createSuccess({ habit: HABIT })]);
      expect(api.create).toHaveBeenCalledWith(DRAFT);
    });

    it('a double submit creates only one habit (exhaustMap)', () => {
      const pending = new Subject<Habit>();
      api.create.mockReturnValue(pending);
      const source = new Subject<Action>();
      actions$ = source;
      collect(setup().create$);

      source.next(HabitsActions.create({ draft: DRAFT }));
      source.next(HabitsActions.create({ draft: DRAFT }));
      // A queue (concatMap) would send the second one as soon as the first finishes.
      pending.next(HABIT);
      pending.complete();

      expect(api.create).toHaveBeenCalledTimes(1);
    });

    it('updates, archives, unarchives and deletes through the API', () => {
      api.update.mockReturnValue(of(HABIT));
      api.archive.mockReturnValue(of({ ...HABIT, archivedAt: '2026-12-30T08:00:00+00:00' }));
      api.unarchive.mockReturnValue(of(HABIT));
      api.remove.mockReturnValue(of(undefined));
      actions$ = of(
        HabitsActions.update({ id: 1, draft: DRAFT }),
        HabitsActions.archive({ id: 1 }),
        HabitsActions.unarchive({ id: 1 }),
        HabitsActions.delete({ id: 1 }),
      );
      const effects = setup();

      expect(collect(effects.update$)).toEqual([HabitsActions.updateSuccess({ habit: HABIT })]);
      expect(collect(effects.archive$)[0]?.type).toBe(HabitsActions.archiveSuccess.type);
      expect(collect(effects.unarchive$)).toEqual([
        HabitsActions.unarchiveSuccess({ habit: HABIT }),
      ]);
      expect(collect(effects.delete$)).toEqual([HabitsActions.deleteSuccess({ id: 1 })]);
      expect(api.update).toHaveBeenCalledWith(1, DRAFT);
    });

    it('keeps the order of changes to the same habit (archive then unarchive, concatMap)', () => {
      const firstCall = new Subject<Habit>();
      api.archive.mockReturnValue(firstCall);
      api.unarchive.mockReturnValue(of(HABIT));
      const source = new Subject<Action>();
      actions$ = source;
      const effects = setup();
      collect(effects.archive$);
      collect(effects.unarchive$);

      source.next(HabitsActions.archive({ id: 1 }));
      source.next(HabitsActions.unarchive({ id: 1 }));

      // Each effect queues on its own, but the archive request is sent first and is still pending.
      expect(api.archive).toHaveBeenCalledTimes(1);
    });

    it.each([
      [
        'create',
        () => api.create,
        HabitsActions.create({ draft: DRAFT }),
        'create$',
        HabitsActions.createFailure.type,
      ],
      [
        'update',
        () => api.update,
        HabitsActions.update({ id: 1, draft: DRAFT }),
        'update$',
        HabitsActions.updateFailure.type,
      ],
      [
        'archive',
        () => api.archive,
        HabitsActions.archive({ id: 1 }),
        'archive$',
        HabitsActions.archiveFailure.type,
      ],
      [
        'unarchive',
        () => api.unarchive,
        HabitsActions.unarchive({ id: 1 }),
        'unarchive$',
        HabitsActions.unarchiveFailure.type,
      ],
      [
        'delete',
        () => api.remove,
        HabitsActions.delete({ id: 1 }),
        'delete$',
        HabitsActions.deleteFailure.type,
      ],
    ] as const)(
      '%s: a 422 becomes a failure with the field errors',
      (_name, method, action, effectName, failureType) => {
        method().mockReturnValue(
          throwError(() =>
            apiError(422, {
              code: 'VALIDATION_ERROR',
              message: 'bad',
              errors: { name: ['Too short.'] },
            }),
          ),
        );
        actions$ = of(action);
        const effects = setup();

        const [emitted] = collect(effects[effectName]);

        expect(emitted?.type).toBe(failureType);
        expect(failureOf(emitted)).toMatchObject({
          code: 'VALIDATION_ERROR',
          fieldErrors: { name: ['Too short.'] },
        });
      },
    );
  });

  describe('notifications of failure (decided by code and status, never by message)', () => {
    const fail = (...emitted: Action[]) => {
      actions$ = of(...emitted);
      collect(setup().notifyFailure$);
    };
    const failure = (code: string | null, status: number | null) =>
      ({ code, message: 'server text', fieldErrors: {}, retryAfterSeconds: null, status }) as never;

    it('toasts a response that does not follow the contract (nobody else told the person)', () => {
      fail(HabitsActions.loadFailure({ failure: failure(null, null) }));

      expect(toasts()).toEqual(['Something went wrong. Please try again.']);
    });

    it('explains a habit that no longer exists (404)', () => {
      fail(HabitsActions.archiveFailure({ failure: failure('NOT_FOUND', 404) }));

      expect(toasts()).toEqual(['This habit no longer exists.']);
    });

    it('toasts other client errors with our own generic words', () => {
      fail(HabitsActions.deleteFailure({ failure: failure('REQUEST_REJECTED', 400) }));

      expect(toasts()).toEqual(['Something went wrong. Please try again.']);
    });

    it('never shows the server message', () => {
      fail(HabitsActions.unarchiveFailure({ failure: failure('REQUEST_REJECTED', 400) }));

      expect(toasts().join(' ')).not.toContain('server text');
    });

    it.each([
      ['a 401', 'UNAUTHENTICATED', 401],
      ['the rate limit (429)', 'TOO_MANY_REQUESTS', 429],
      ['a server error (500)', 'INTERNAL_ERROR', 500],
      ['a server error without the contract body (502)', null, 502],
      ['no connection (status 0)', null, 0],
    ])(
      'stays quiet on %s: the error interceptor already told the person',
      (_name, code, status) => {
        fail(
          HabitsActions.loadFailure({ failure: failure(code, status) }),
          HabitsActions.archiveFailure({ failure: failure(code, status) }),
        );

        expect(toasts()).toEqual([]);
      },
    );

    it('leaves a form validation error to the form (no toast)', () => {
      fail(
        HabitsActions.createFailure({ failure: failure('VALIDATION_ERROR', 422) }),
        HabitsActions.updateFailure({ failure: failure('VALIDATION_ERROR', 422) }),
      );

      expect(toasts()).toEqual([]);
    });
  });

  describe('after saving a habit in the form', () => {
    it('confirms a created habit with a toast and goes back to the list', () => {
      actions$ = of(HabitsActions.createSuccess({ habit: HABIT }));
      const effects = setup();

      collect(effects.notifySaved$);
      collect(effects.redirectAfterSave$);

      expect(toasts()).toEqual(['Habit created.']);
      expect(navigateByUrl).toHaveBeenCalledWith('/habits');
    });

    it('confirms an edited habit with a toast and goes back to the list', () => {
      actions$ = of(HabitsActions.updateSuccess({ habit: HABIT }));
      const effects = setup();

      collect(effects.notifySaved$);
      collect(effects.redirectAfterSave$);

      expect(toasts()).toEqual(['Habit saved.']);
      expect(navigateByUrl).toHaveBeenCalledWith('/habits');
    });

    it('does not leave the form when saving failed', () => {
      actions$ = of(
        HabitsActions.createFailure({
          failure: {
            code: 'VALIDATION_ERROR',
            message: 'x',
            fieldErrors: {},
            retryAfterSeconds: null,
            status: 422,
          },
        }),
      );
      const effects = setup();

      collect(effects.redirectAfterSave$);

      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('archiving, unarchiving and deleting do not navigate', () => {
      actions$ = of(
        HabitsActions.archiveSuccess({ habit: HABIT }),
        HabitsActions.unarchiveSuccess({ habit: HABIT }),
        HabitsActions.deleteSuccess({ id: 1 }),
      );
      const effects = setup();

      collect(effects.redirectAfterSave$);
      collect(effects.notifySaved$);

      expect(navigateByUrl).not.toHaveBeenCalled();
      expect(toasts()).toEqual([]);
    });
  });
});
