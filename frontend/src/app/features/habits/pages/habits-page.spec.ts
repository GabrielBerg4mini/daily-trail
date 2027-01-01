import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Action, ActionsSubject, provideState, provideStore, Store } from '@ngrx/store';

import type { ApiFailure } from '../../../core/http/api-failure';
import type { Habit } from '../data-access/habits.models';
import { HabitsActions } from '../store/habits.actions';
import { HABITS_FEATURE_KEY, habitsReducer } from '../store/habits.reducer';
import { HabitsPage } from './habits-page';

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
const archived = (id: number, name = `Old ${id}`) =>
  habit(id, { name, archivedAt: '2026-12-30T08:00:00+00:00' });

const FAILURE: ApiFailure = {
  code: 'INTERNAL_ERROR',
  message: 'secret server text',
  fieldErrors: {},
  retryAfterSeconds: null,
  status: 500,
};

describe('HabitsPage', () => {
  let store: Store<object>;
  let dispatched: Action[];
  let root: HTMLElement;
  let fixtureRef: { detectChanges(): void };

  function render(): void {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideStore(),
        provideState(HABITS_FEATURE_KEY, habitsReducer),
      ],
    });
    store = TestBed.inject(Store) as Store<object>;
    dispatched = [];
    TestBed.inject(ActionsSubject).subscribe((action) => dispatched.push(action));
    const fixture = TestBed.createComponent(HabitsPage);
    fixtureRef = fixture;
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const update = (...actions: Action[]): void => {
    actions.forEach((action) => store.dispatch(action));
    fixtureRef.detectChanges();
  };
  const loads = () =>
    dispatched
      .filter((a) => a.type === HabitsActions.load.type)
      .map((a) => (a as Action & { archived: boolean }).archived);
  const text = () => root.textContent.replace(/\s+/g, ' ');
  const rows = () => Array.from(root.querySelectorAll('[data-testid="habit-row"]'));
  const toggle = () => root.querySelector<HTMLButtonElement>('[data-testid="archived-toggle"]');

  it('asks for the active habits when it opens', () => {
    render();

    expect(loads()).toEqual([false]);
  });

  it('has a heading and a link to create a habit', () => {
    render();

    expect(root.querySelector('h1')?.textContent).toContain('Habits');
    expect(root.querySelector('a[href="/habits/new"]')?.textContent).toContain('New habit');
  });

  describe('loading', () => {
    it('shows placeholders and announces it is busy, with no empty state flash', () => {
      render();

      expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
      expect(root.querySelectorAll('app-skeleton').length).toBeGreaterThan(0);
      expect(root.querySelector('app-empty-state')).toBeNull();
    });
  });

  describe('empty', () => {
    it('invites the person to create the first habit', () => {
      render();
      update(HabitsActions.loadSuccess({ archived: false, habits: [] }));

      expect(root.querySelector('app-empty-state')).not.toBeNull();
      expect(text()).toContain('No habits yet');
      expect(root.querySelector('app-empty-state a[href="/habits/new"]')).not.toBeNull();
      expect(root.querySelector('[aria-busy="true"]')).toBeNull();
      expect(root.querySelectorAll('app-skeleton')).toHaveLength(0);
    });
  });

  describe('active habits', () => {
    beforeEach(() => {
      render();
      update(
        HabitsActions.loadSuccess({
          archived: false,
          habits: [
            habit(1, { name: 'Drink water' }),
            habit(2, { name: 'Gym', weekdays: [1, 3, 5], color: 'blue', icon: 'running' }),
          ],
        }),
      );
    });

    it('lists each habit with its name and frequency', () => {
      expect(rows()).toHaveLength(2);
      expect(rows()[0]?.textContent).toContain('Drink water');
      expect(rows()[0]?.textContent).toContain('Every day');
      expect(rows()[1]?.textContent).toContain('Gym');
      expect(rows()[1]?.textContent).toContain('Mon · Wed · Fri');
    });

    it('is a real list for assistive technology', () => {
      const list = root.querySelector('ul[aria-label="Active habits"]');

      expect(list?.querySelectorAll(':scope > li')).toHaveLength(2);
    });

    it('colors each row with its habit color', () => {
      expect(rows()[1]?.querySelector('.bg-habit-blue-soft')).not.toBeNull();
    });

    it('shows the name as text, never as markup', () => {
      update(
        HabitsActions.loadSuccess({
          archived: false,
          habits: [habit(1, { name: '<img src=x onerror=alert(1)>' })],
        }),
      );

      expect(root.querySelector('img[src="x"]')).toBeNull();
      expect(rows()[0]?.textContent).toContain('<img src=x onerror=alert(1)>');
    });

    it('does not show the empty state or placeholders', () => {
      expect(root.querySelector('app-empty-state')).toBeNull();
      expect(root.querySelectorAll('app-skeleton')).toHaveLength(0);
    });
  });

  describe('error', () => {
    beforeEach(() => {
      render();
      update(HabitsActions.loadFailure({ failure: FAILURE }));
    });

    it('explains the problem in our own words, as an alert, without the server text', () => {
      const alert = root.querySelector('[role="alert"]');

      expect(alert?.textContent).toContain("We couldn't load your habits");
      expect(text()).not.toContain('secret server text');
      expect(root.querySelector('app-empty-state')).toBeNull();
    });

    it('retries when asked', () => {
      root.querySelector<HTMLButtonElement>('[data-testid="retry"]')?.click();

      expect(loads()).toEqual([false, false]);
    });
  });

  describe('archived section', () => {
    beforeEach(() => {
      render();
      update(HabitsActions.loadSuccess({ archived: false, habits: [habit(1)] }));
    });

    it('is collapsed by default and does not ask the API for archived habits yet', () => {
      expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
      expect(root.querySelector('ul[aria-label="Archived habits"]')).toBeNull();
      expect(loads()).toEqual([false]);
    });

    it('expands on click, loads the archived habits once and lists them', () => {
      toggle()?.click();
      fixtureRef.detectChanges();
      update(
        HabitsActions.loadSuccess({ archived: true, habits: [archived(7, 'Chess'), archived(8)] }),
      );

      expect(toggle()?.getAttribute('aria-expanded')).toBe('true');
      expect(loads()).toEqual([false, true]);
      const list = root.querySelector('ul[aria-label="Archived habits"]');
      expect(list?.querySelectorAll(':scope > li')).toHaveLength(2);
      expect(list?.textContent).toContain('Chess');
      expect(toggle()?.textContent).toContain('(2)');
    });

    it('keeps the archived habits out of the active list', () => {
      toggle()?.click();
      update(HabitsActions.loadSuccess({ archived: true, habits: [archived(7, 'Chess')] }));

      expect(root.querySelector('ul[aria-label="Active habits"]')?.textContent).not.toContain(
        'Chess',
      );
    });

    it('says so when there is nothing archived', () => {
      toggle()?.click();
      update(HabitsActions.loadSuccess({ archived: true, habits: [] }));

      expect(text()).toContain('No archived habits.');
    });

    it('shows a placeholder while the archived habits load', () => {
      toggle()?.click();
      fixtureRef.detectChanges();

      expect(root.querySelector('#archived-panel[aria-busy="true"]')).not.toBeNull();
    });

    it('collapses again without loading twice', () => {
      toggle()?.click();
      update(HabitsActions.loadSuccess({ archived: true, habits: [archived(7)] }));
      toggle()?.click();
      fixtureRef.detectChanges();
      toggle()?.click();
      fixtureRef.detectChanges();

      expect(loads().filter((archivedFlag) => archivedFlag === true)).toHaveLength(1);
    });

    it('offers a retry inside the section when loading archived habits fails', () => {
      toggle()?.click();
      update(HabitsActions.loadFailure({ failure: FAILURE }));

      const retry = root.querySelector<HTMLButtonElement>('#archived-panel [data-testid="retry"]');
      expect(retry).not.toBeNull();
      retry?.click();
      expect(loads().filter((archivedFlag) => archivedFlag === true)).toHaveLength(2);
    });

    it('links the toggle to its panel', () => {
      toggle()?.click();
      fixtureRef.detectChanges();

      expect(toggle()?.getAttribute('aria-controls')).toBe('archived-panel');
      expect(root.querySelector('#archived-panel')).not.toBeNull();
    });
  });
});
