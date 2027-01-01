import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Action, ActionsSubject, provideState, provideStore, Store } from '@ngrx/store';

import type { ApiFailure } from '../../../core/http/api-failure';
import type { Habit } from '../data-access/habits.models';
import { HabitsActions } from '../store/habits.actions';
import { HABITS_FEATURE_KEY, habitsReducer } from '../store/habits.reducer';
import { HabitFormPage } from './habit-form-page';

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

const failure = (overrides: Partial<ApiFailure> = {}): ApiFailure => ({
  code: 'VALIDATION_ERROR',
  message: 'secret server text',
  fieldErrors: {},
  retryAfterSeconds: null,
  status: 422,
  ...overrides,
});

describe('HabitFormPage', () => {
  let store: Store<object>;
  let dispatched: Action[];
  let root: HTMLElement;
  let fixtureRef: { detectChanges(): void };

  /** `id` is the `:id` of /habits/:id/edit; `null` means /habits/new. */
  function render(id: string | null, preload: Habit[] = []): void {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideStore(),
        provideState(HABITS_FEATURE_KEY, habitsReducer),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
        },
      ],
    });
    store = TestBed.inject(Store) as Store<object>;
    if (preload.length > 0) {
      store.dispatch(HabitsActions.loadSuccess({ archived: false, habits: preload }));
    }
    dispatched = [];
    TestBed.inject(ActionsSubject).subscribe((action) => dispatched.push(action));
    const fixture = TestBed.createComponent(HabitFormPage);
    fixtureRef = fixture;
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const update = (...actions: Action[]): void => {
    actions.forEach((action) => store.dispatch(action));
    fixtureRef.detectChanges();
  };
  const ofType = (type: string) => dispatched.filter((a) => a.type === type);
  const loads = () =>
    ofType(HabitsActions.load.type).map((a) => (a as Action & { archived: boolean }).archived);
  const text = () => root.textContent.replace(/\s+/g, ' ');

  const nameInput = () => root.querySelector<HTMLInputElement>('app-text-field input');
  const saveButton = () => root.querySelector<HTMLButtonElement>('button[type="submit"]');
  const radio = (label: string) =>
    Array.from(
      root.querySelectorAll<HTMLInputElement>('input[type="radio"][name="frequency"]'),
    ).find((r) => root.querySelector(`label[for="${r.id}"]`)?.textContent.trim() === label);
  const colorOption = (name: string) =>
    root.querySelector<HTMLButtonElement>(`app-color-picker [role="radio"][aria-label="${name}"]`);
  const iconOption = (name: string) =>
    root.querySelector<HTMLButtonElement>(`app-icon-picker [role="radio"][aria-label="${name}"]`);
  const dayButton = (short: string) =>
    Array.from(root.querySelectorAll<HTMLButtonElement>('app-weekday-picker button')).find((b) =>
      b.textContent.trim().startsWith(short),
    );

  function type(value: string): void {
    const input = nameInput();
    if (!input) throw new Error('no name input');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixtureRef.detectChanges();
  }
  function touchName(): void {
    nameInput()?.dispatchEvent(new Event('blur'));
    fixtureRef.detectChanges();
  }
  function submit(): void {
    root.querySelector('form')?.dispatchEvent(new Event('submit'));
    fixtureRef.detectChanges();
  }
  const click = (element: HTMLElement | null | undefined): void => {
    element?.click();
    fixtureRef.detectChanges();
  };
  const lastDraft = () => {
    const action = ofType(HabitsActions.create.type).at(-1) as
      (Action & { draft: unknown }) | undefined;
    return action?.draft;
  };

  describe('creating a habit', () => {
    beforeEach(() => render(null));

    it('has the heading, the fields and a way out', () => {
      expect(root.querySelector('h1')?.textContent).toContain('New habit');
      expect(nameInput()).not.toBeNull();
      expect(root.querySelector('app-color-picker')).not.toBeNull();
      expect(root.querySelector('app-icon-picker')).not.toBeNull();
      expect(radio('Every day')?.checked).toBe(true);
      expect(root.querySelector('a[href="/habits"]')).not.toBeNull();
    });

    it('starts with the save button disabled (the name is empty)', () => {
      expect(saveButton()?.disabled).toBe(true);
    });

    it('does not complain about an untouched empty field, and clears stale errors on open', () => {
      expect(root.querySelector('[role="alert"]')).toBeNull();
      expect(ofType(HabitsActions.clearError.type)).toHaveLength(1);
    });

    it('enables saving once the name is valid', () => {
      type('Read');

      expect(saveButton()?.disabled).toBe(false);
    });

    it.each([
      ['empty', '', 'Enter a name.'],
      ['one character', 'a', 'Use between 2 and 60 characters.'],
      ['blank spaces only', '     ', 'Enter a name.'],
      ['61 characters', 'a'.repeat(61), 'Use between 2 and 60 characters.'],
    ])('shows an error after touching the field when the name is %s', (_name, value, message) => {
      type(value);
      touchName();

      expect(text()).toContain(message);
      expect(saveButton()?.disabled).toBe(true);
    });

    it('accepts names of exactly 2 and 60 characters', () => {
      for (const name of ['ab', 'a'.repeat(60)]) {
        type(name);
        expect(saveButton()?.disabled, name.length.toString()).toBe(false);
      }
    });

    it('sends the draft with a trimmed name and the default color, icon and every day', () => {
      type('  Read 20 minutes  ');
      submit();

      expect(lastDraft()).toEqual({
        name: 'Read 20 minutes',
        color: 'coral',
        icon: 'water',
        weekdays: [1, 2, 3, 4, 5, 6, 7],
      });
    });

    it('sends the chosen color and icon', () => {
      type('Read');
      click(colorOption('Blue'));
      click(iconOption('Book'));
      submit();

      expect(lastDraft()).toMatchObject({ color: 'blue', icon: 'book' });
    });

    it('does not send anything while the form is invalid', () => {
      submit();

      expect(ofType(HabitsActions.create.type)).toHaveLength(0);
    });

    describe('frequency', () => {
      it('"Specific days" shows the day picker, and saving needs at least one day', () => {
        type('Gym');
        expect(root.querySelector('app-weekday-picker')).toBeNull();

        click(radio('Specific days'));

        expect(root.querySelector('app-weekday-picker')).not.toBeNull();
        expect(saveButton()?.disabled).toBe(true);
      });

      it('sends the picked days in week order', () => {
        type('Gym');
        click(radio('Specific days'));
        click(dayButton('Fri'));
        click(dayButton('Mon'));
        submit();

        expect(lastDraft()).toMatchObject({ weekdays: [1, 5] });
      });

      it('going back to "Every day" sends all seven days and ignores the picked ones', () => {
        type('Gym');
        click(radio('Specific days'));
        click(dayButton('Mon'));
        click(radio('Every day'));
        submit();

        expect(lastDraft()).toMatchObject({ weekdays: [1, 2, 3, 4, 5, 6, 7] });
      });

      it('deselecting the only day blocks saving again', () => {
        type('Gym');
        click(radio('Specific days'));
        click(dayButton('Mon'));
        expect(saveButton()?.disabled).toBe(false);

        click(dayButton('Mon'));

        expect(saveButton()?.disabled).toBe(true);
      });
    });

    describe('while saving and after the server answers', () => {
      beforeEach(() => type('Read'));

      it('shows the button as busy and blocks a second submit', () => {
        submit();
        update(
          HabitsActions.create({
            draft: { name: 'Read', color: 'coral', icon: 'water', weekdays: [1] },
          }),
        );

        expect(saveButton()?.getAttribute('aria-busy')).toBe('true');
        expect(saveButton()?.disabled).toBe(true);
      });

      it('shows the server message of a 422 under the field, in our own place, and clears it on edit', () => {
        submit();
        update(
          HabitsActions.createFailure({
            failure: failure({
              fieldErrors: { name: ['The name field must be at least 2 characters.'] },
            }),
          }),
        );

        expect(text()).toContain('The name field must be at least 2 characters.');

        type('Reading');
        expect(text()).not.toContain('The name field must be at least 2 characters.');
      });

      it('shows a server error about the days under the day picker', () => {
        click(radio('Specific days'));
        click(dayButton('Mon'));
        submit();
        update(
          HabitsActions.createFailure({
            failure: failure({
              fieldErrors: { 'weekdays.0': ['The weekdays.0 field has a duplicate value.'] },
            }),
          }),
        );

        expect(root.querySelector('[data-testid="weekdays-server-error"]')?.textContent).toContain(
          'The weekdays.0 field has a duplicate value.',
        );
      });

      it('shows a general alert when the server rejects a field this form has no place for', () => {
        submit();
        update(
          HabitsActions.createFailure({
            failure: failure({ fieldErrors: { color: ['The selected color is invalid.'] } }),
          }),
        );

        expect(root.querySelector('[data-testid="form-error"]')?.textContent).toContain(
          "We couldn't save the habit",
        );
      });

      it('does not treat a non-validation failure as a field error (the toast covers it)', () => {
        submit();
        update(
          HabitsActions.createFailure({
            failure: failure({
              code: 'NOT_FOUND',
              status: 404,
              fieldErrors: { name: ['should be ignored'] },
            }),
          }),
        );

        expect(text()).not.toContain('should be ignored');
        expect(root.querySelector('[data-testid="form-error"]')).toBeNull();
      });
    });
  });

  describe('editing a habit', () => {
    it('is filled with the habit and saves with update (specific days)', () => {
      render('5', [habit(5, { name: 'Gym', color: 'blue', icon: 'running', weekdays: [1, 3, 5] })]);

      expect(root.querySelector('h1')?.textContent).toContain('Edit habit');
      expect(nameInput()?.value).toBe('Gym');
      expect(colorOption('Blue')?.getAttribute('aria-checked')).toBe('true');
      expect(iconOption('Running')?.getAttribute('aria-checked')).toBe('true');
      expect(radio('Specific days')?.checked).toBe(true);
      expect(dayButton('Wed')?.getAttribute('aria-pressed')).toBe('true');
      expect(dayButton('Tue')?.getAttribute('aria-pressed')).toBe('false');
      expect(saveButton()?.disabled).toBe(false);

      type('Gym class');
      submit();

      const [action] = ofType(HabitsActions.update.type) as (Action & {
        id: number;
        draft: unknown;
      })[];
      expect(action?.id).toBe(5);
      expect(action?.draft).toEqual({
        name: 'Gym class',
        color: 'blue',
        icon: 'running',
        weekdays: [1, 3, 5],
      });
      expect(ofType(HabitsActions.create.type)).toHaveLength(0);
    });

    it('selects "Every day" when the habit has all seven days', () => {
      render('5', [habit(5)]);

      expect(radio('Every day')?.checked).toBe(true);
      expect(root.querySelector('app-weekday-picker')).toBeNull();
    });

    it('does not ask the API when the habit is already in the store', () => {
      render('5', [habit(5)]);

      expect(loads()).toEqual([]);
    });

    it('does not overwrite what the person typed when the store changes later', () => {
      render('5', [habit(5, { name: 'Gym' })]);
      type('My edit');

      update(
        HabitsActions.loadSuccess({
          archived: false,
          habits: [habit(5, { name: 'Gym' }), habit(6)],
        }),
      );

      expect(nameInput()?.value).toBe('My edit');
    });

    describe('when the habit is not in the store yet (opened by address)', () => {
      it('looks for it among the active ones, then the archived ones', () => {
        render('7');
        expect(loads()).toEqual([false]);

        update(HabitsActions.loadSuccess({ archived: false, habits: [] }));
        expect(loads()).toEqual([false, true]);
      });

      it('shows the form once it is found (an archived habit can be edited)', () => {
        render('7');
        update(HabitsActions.loadSuccess({ archived: false, habits: [] }));
        update(
          HabitsActions.loadSuccess({
            archived: true,
            habits: [habit(7, { name: 'Old one', archivedAt: '2026-12-30T08:00:00+00:00' })],
          }),
        );

        expect(nameInput()?.value).toBe('Old one');
        expect(root.querySelector('[data-testid="not-found"]')).toBeNull();
      });

      it('says it does not exist after both lists, with a link back', () => {
        render('7');
        update(HabitsActions.loadSuccess({ archived: false, habits: [] }));
        update(HabitsActions.loadSuccess({ archived: true, habits: [] }));

        expect(root.querySelector('[data-testid="not-found"]')?.textContent).toContain(
          "doesn't exist",
        );
        expect(root.querySelector('a[href="/habits"]')).not.toBeNull();
        expect(nameInput()).toBeNull();
      });

      it('shows a skeleton while searching, not the empty form nor "not found"', () => {
        render('7');

        expect(root.querySelector('app-skeleton')).not.toBeNull();
        expect(root.querySelector('[data-testid="not-found"]')).toBeNull();
        expect(nameInput()).toBeNull();
      });

      it('offers a retry when the lookup fails', () => {
        render('7');
        update(
          HabitsActions.loadFailure({ failure: failure({ code: 'INTERNAL_ERROR', status: 500 }) }),
        );

        expect(root.querySelector('[role="alert"]')?.textContent).toContain(
          "couldn't load this habit",
        );
        root.querySelector<HTMLButtonElement>('[data-testid="retry"]')?.click();
        expect(loads().at(-1)).toBe(false);
      });
    });

    it.each(['abc', '0', '-3', '1.5', '99999999999999999999', ''])(
      'treats the address id "%s" as not found without calling the API',
      (id) => {
        render(id);

        expect(root.querySelector('[data-testid="not-found"]')).not.toBeNull();
        expect(loads()).toEqual([]);
      },
    );
  });
});
