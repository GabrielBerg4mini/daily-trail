import { inject, Injectable } from '@angular/core';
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
  switch (failure.code) {
    case 'NOT_FOUND':
      return 'This habit no longer exists.';
    case 'TOO_MANY_REQUESTS':
      return 'Too many requests. Please wait a moment and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

@Injectable()
export class HabitsEffects {
  private readonly actions$ = inject(Actions);
  private readonly api = inject(HabitsApi);
  private readonly notifications = inject(NotificationService);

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
   * A toast for failures the person cannot fix in a form. A 422 on create/update is shown by the form
   * itself (T-034); a 401 was already announced by the error interceptor.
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

          if (failure.code !== 'UNAUTHENTICATED' && !formHandlesIt) {
            this.notifications.error(messageFor(failure));
          }
        }),
      ),
    { dispatch: false },
  );
}
