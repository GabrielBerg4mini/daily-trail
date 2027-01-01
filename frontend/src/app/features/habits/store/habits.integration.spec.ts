import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DefaultUrlSerializer, Router } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState, provideStore, Store } from '@ngrx/store';
import { vi } from 'vitest';

import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { authInterceptor } from '../../../core/http/auth.interceptor';
import { errorInterceptor } from '../../../core/http/error.interceptor';
import { AuthActions } from '../../auth/store/auth.actions';
import { AuthEffects } from '../../auth/store/auth.effects';
import { AUTH_FEATURE_KEY, authReducer } from '../../auth/store/auth.reducer';
import { HabitsActions } from './habits.actions';
import { HabitsEffects } from './habits.effects';
import { HABITS_FEATURE_KEY, habitsReducer } from './habits.reducer';
import { selectActiveHabits, selectArchivedHabits, selectHabitsError } from './habits.selectors';

// Real store, effects, HTTP layer and interceptors together.

const API = 'http://api.test/api';
const dto = (id: number, archivedAt: string | null = null) => ({
  id,
  name: `Habit ${id}`,
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2, 3],
  archived_at: archivedAt,
  created_at: '2026-12-29T10:00:00+00:00',
});

describe('habits slice, end to end inside the app', () => {
  let store: Store<object>;
  let controller: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        {
          provide: Router,
          useValue: {
            navigateByUrl: vi.fn(),
            url: '/habits',
            currentNavigation: () => null,
            serializeUrl: (url: string) => url,
            parseUrl: (url: string) => new DefaultUrlSerializer().parse(url),
          },
        },
        provideStore(),
        provideState(AUTH_FEATURE_KEY, authReducer),
        provideState(HABITS_FEATURE_KEY, habitsReducer),
        provideEffects(AuthEffects, HabitsEffects),
      ],
    });
    store = TestBed.inject(Store) as Store<object>;
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  const selectNow = <T>(selector: (state: object) => T): T => {
    let value!: T;
    store
      .select(selector)
      .subscribe((v) => (value = v))
      .unsubscribe();
    return value;
  };

  it('loads the active habits, then creates one and sees it in the list', () => {
    store.dispatch(HabitsActions.load({ archived: false }));
    controller.expectOne(`${API}/habits`).flush({ data: [dto(1)] });
    expect(selectNow(selectActiveHabits).map((h) => h.id)).toEqual([1]);

    store.dispatch(
      HabitsActions.create({ draft: { name: 'Read', color: 'blue', icon: 'book', weekdays: [1] } }),
    );
    controller
      .expectOne(`${API}/habits`)
      .flush({ data: dto(2) }, { status: 201, statusText: 'Created' });

    expect(selectNow(selectActiveHabits).map((h) => h.id)).toEqual([1, 2]);
  });

  it('archiving moves a habit from the active list to the archived one', () => {
    store.dispatch(HabitsActions.load({ archived: false }));
    controller.expectOne(`${API}/habits`).flush({ data: [dto(1)] });

    store.dispatch(HabitsActions.archive({ id: 1 }));
    controller
      .expectOne(`${API}/habits/1/archive`)
      .flush({ data: dto(1, '2026-12-30T08:00:00+00:00') });

    expect(selectNow(selectActiveHabits)).toEqual([]);
    expect(selectNow(selectArchivedHabits).map((h) => h.id)).toEqual([1]);
  });

  it('keeps the field errors of a 422 for the form', () => {
    store.dispatch(
      HabitsActions.create({ draft: { name: 'a', color: 'blue', icon: 'book', weekdays: [1] } }),
    );
    controller.expectOne(`${API}/habits`).flush(
      {
        code: 'VALIDATION_ERROR',
        message: 'bad',
        errors: { name: ['The name field must be at least 2 characters.'] },
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    expect(selectNow(selectHabitsError)?.fieldErrors['name']).toEqual([
      'The name field must be at least 2 characters.',
    ]);
  });

  it('a 401 ends the session and empties the habits in memory', () => {
    localStorage.setItem('trilha.token', 'tok');
    store.dispatch(HabitsActions.load({ archived: false }));
    controller.expectOne(`${API}/habits`).flush({ data: [dto(1)] });
    expect(selectNow(selectActiveHabits)).toHaveLength(1);

    store.dispatch(HabitsActions.archive({ id: 1 }));
    controller
      .expectOne(`${API}/habits/1/archive`)
      .flush(
        { code: 'UNAUTHENTICATED', message: 'no' },
        { status: 401, statusText: 'Unauthorized' },
      );

    expect(selectNow(selectActiveHabits)).toEqual([]);
  });

  it('logging out empties the habits, so the next person on this browser never sees them', () => {
    store.dispatch(HabitsActions.load({ archived: false }));
    controller.expectOne(`${API}/habits`).flush({ data: [dto(1)] });

    store.dispatch(AuthActions.logout());
    controller
      .expectOne(`${API}/auth/logout`)
      .flush(null, { status: 204, statusText: 'No Content' });

    expect(selectNow(selectActiveHabits)).toEqual([]);
  });
});
