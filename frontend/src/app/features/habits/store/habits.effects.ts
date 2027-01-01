import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Action } from '@ngrx/store';
import {
  catchError,
  concatMap,
  exhaustMap,
  map,
  Observable,
  of,
  switchMap,
  takeUntil,
  tap,
} from 'rxjs';

import { toApiFailure, type ApiFailure } from '../../../core/http/api-failure';
import { NotificationService } from '../../../core/notifications/notification.service';
import { AuthActions } from '../../auth/store/auth.actions';
import { HabitsApi } from '../data-access/habits.api';
import { HabitsActions } from './habits.actions';

/** Words for the person, chosen by the contract's `code`; the server's `message` is never shown. */
function messageFor(failure: ApiFailure): string {
  return failure.code === 'NOT_FOUND'
    ? 'This habit no longer exists.'
    : 'Something went wrong. Please try again.';
}

/**
 * The error interceptor already shows a toast for these (no connection, 401, 429, 5xx): a second one
 * from here would stack two messages about the same failure.
 */
function announcedByInterceptor({ status }: ApiFailure): boolean {
  return status !== null && (status === 0 || status === 401 || status === 429 || status >= 500);
}

@Injectable()
export class HabitsEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(HabitsApi);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  /**
   * `switchMap`: only the latest list matters. `takeUntil`: an answer that arrives after the session
   * ended (logout, expired token) belongs to someone who is gone and must not fill the store.
   */
  readonly load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HabitsActions.load),
      switchMap(({ archived }) =>
        this.api.list(archived).pipe(
          takeUntil(this.actions$.pipe(ofType(AuthActions.loggedOut, AuthActions.sessionExpired))),
          map((habits) => HabitsActions.loadSuccess({ archived, habits })),
          catchError((error: unknown) =>
            of(HabitsActions.loadFailure({ failure: toApiFailure(error) })),
          ),
        ),
      ),
    ),
  );

  /** `exhaustMap`: a double click on "Save" must not create the habit twice. */
  readonly create$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HabitsActions.create),
      exhaustMap(({ draft }) =>
        this.api.create(draft).pipe(
          map((habit) => HabitsActions.createSuccess({ habit })),
          catchError((error: unknown) =>
            of(HabitsActions.createFailure({ failure: toApiFailure(error) })),
          ),
        ),
      ),
    ),
  );

  // Changes to existing habits use `concatMap`: they leave in the order the person made them (archive
  // then unarchive must not swap), and the last intention is the one that stays on the server.
  readonly update$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HabitsActions.update),
      concatMap(({ id, draft }) =>
        this.api.update(id, draft).pipe(
          map((habit) => HabitsActions.updateSuccess({ habit })),
          catchError((error: unknown) =>
            of(HabitsActions.updateFailure({ failure: toApiFailure(error) })),
          ),
        ),
      ),
    ),
  );

  readonly archive$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HabitsActions.archive),
      concatMap(({ id }) =>
        this.api.archive(id).pipe(
          map((habit) => HabitsActions.archiveSuccess({ habit })),
          catchError((error: unknown) =>
            of(HabitsActions.archiveFailure({ failure: toApiFailure(error) })),
          ),
        ),
      ),
    ),
  );

  readonly unarchive$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HabitsActions.unarchive),
      concatMap(({ id }) =>
        this.api.unarchive(id).pipe(
          map((habit) => HabitsActions.unarchiveSuccess({ habit })),
          catchError((error: unknown) =>
            of(HabitsActions.unarchiveFailure({ failure: toApiFailure(error) })),
          ),
        ),
      ),
    ),
  );

  readonly delete$ = createEffect(() =>
    this.actions$.pipe(
      ofType(HabitsActions.delete),
      concatMap(({ id }) =>
        this.api.remove(id).pipe(
          map(() => HabitsActions.deleteSuccess({ id })),
          catchError((error: unknown) =>
            of(HabitsActions.deleteFailure({ failure: toApiFailure(error) })),
          ),
        ),
      ),
    ),
  );

  /**
   * A toast for failures nobody else announces. Not here: a 422 on create/update (the form shows it,
   * T-034) and what the error interceptor already told the person (network, 401, 429, 5xx).
   */
  readonly notifyFailure$: Observable<Action> = createEffect(
    () =>
      this.actions$.pipe(
        ofType(
          HabitsActions.loadFailure,
          HabitsActions.createFailure,
          HabitsActions.updateFailure,
          HabitsActions.archiveFailure,
          HabitsActions.unarchiveFailure,
          HabitsActions.deleteFailure,
        ),
        tap(({ type, failure }) => {
          const formHandlesIt =
            failure.code === 'VALIDATION_ERROR' &&
            (type === HabitsActions.createFailure.type ||
              type === HabitsActions.updateFailure.type);

          if (!formHandlesIt && !announcedByInterceptor(failure)) {
            this.notifications.error(messageFor(failure));
          }
        }),
      ),
    { dispatch: false },
  );

  /** The form is the only place that creates or edits a habit: tell the person it worked. */
  readonly notifySaved$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(HabitsActions.createSuccess, HabitsActions.updateSuccess),
        tap(({ type }) =>
          this.notifications.success(
            type === HabitsActions.createSuccess.type ? 'Habit created.' : 'Habit saved.',
          ),
        ),
      ),
    { dispatch: false },
  );

  /**
   * After saving, back to the list, where the habit is. (The spec says "back to Today", but Today is
   * still a placeholder until T-045; revisit then.)
   */
  readonly redirectAfterSave$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(HabitsActions.createSuccess, HabitsActions.updateSuccess),
        tap(() => void this.router.navigateByUrl('/habits')),
      ),
    { dispatch: false },
  );
}
