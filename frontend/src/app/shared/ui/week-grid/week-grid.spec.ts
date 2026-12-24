import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { WeekCell } from '../../models/api.types';
import { WeekGrid, type WeekGridRow, type WeekGridToggle } from './week-grid';

// Week of Mon 2026-12-21 .. Sun 2026-12-27; "today" is Thursday the 24th.
const DATES = [
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
  '2026-12-26',
  '2026-12-27',
];

function cells(states: WeekCell['state'][]): WeekCell[] {
  return states.map((state, i) => ({ date: DATES[i] ?? '', state }));
}

const WATER: WeekGridRow = {
  habitId: 1,
  name: 'Drink water',
  color: 'coral',
  cells: cells(['done', 'done', 'done', 'pending', 'future', 'future', 'future']),
};
const GYM: WeekGridRow = {
  habitId: 2,
  name: 'Gym',
  color: 'teal',
  cells: cells([
    'done',
    'not_expected',
    'pending',
    'not_expected',
    'future',
    'not_expected',
    'not_expected',
  ]),
};

@Component({
  imports: [WeekGrid],
  template: `<app-week-grid
    [rows]="rows()"
    [today]="today()"
    (cellToggled)="events.push($event)"
  />`,
})
class HostComponent {
  readonly rows = signal<WeekGridRow[]>([WATER, GYM]);
  readonly today = signal<string | null>('2026-12-24');
  readonly events: WeekGridToggle[] = [];
}

describe('WeekGrid', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const checkboxes = (scope: ParentNode = root) =>
    Array.from(scope.querySelectorAll<HTMLButtonElement>('button[role="checkbox"]'));
  const habitBody = (index: number) => {
    const found = root.querySelectorAll('tbody')[index];
    if (!found) throw new Error('habit body not rendered');
    return found;
  };
  const cellsOf = (index: number) =>
    Array.from(habitBody(index).querySelectorAll<HTMLElement>('td'));

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  describe('structure', () => {
    it('is a real table with a caption', () => {
      expect(root.querySelector('table')).not.toBeNull();
      expect(root.querySelector('caption')?.textContent).toContain('Habit completion by day');
    });

    it('has 7 column headers, Monday first, named in full', () => {
      const headers = Array.from(root.querySelectorAll('thead th')).map((th) =>
        th.textContent?.replace(/\s+/g, ''),
      );

      expect(headers).toEqual([
        'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
      ]); // prettier-ignore
    });

    it('has one group per habit: the name, then its 7 cells', () => {
      expect(root.querySelectorAll('tbody')).toHaveLength(2);
      expect(habitBody(0).querySelector('th')?.textContent?.trim()).toBe('Drink water');
      expect(habitBody(0).querySelector('th')?.getAttribute('scope')).toBe('rowgroup');
      expect(cellsOf(0)).toHaveLength(7);
      expect(cellsOf(1)).toHaveLength(7);
    });

    it('applies the habit color modifier', () => {
      expect(habitBody(0).classList).toContain('week-grid__habit--habit-coral');
      expect(habitBody(1).classList).toContain('week-grid__habit--habit-teal');
    });

    it('renders only the header when there are no habits', async () => {
      host.rows.set([]);
      await render();

      expect(root.querySelectorAll('tbody')).toHaveLength(0);
      expect(root.querySelectorAll('thead th')).toHaveLength(7);
    });
  });

  describe('cell states', () => {
    it.each([
      ['done', 0, 0],
      ['pending', 0, 3],
      ['future', 0, 4],
      ['not-expected', 1, 1],
    ])('marks a %s cell with its modifier', (modifier, habit, column) => {
      expect(cellsOf(habit)[column]?.classList).toContain(`week-grid__cell--${modifier}`);
    });

    it('marks a locked cell', async () => {
      host.rows.set([
        {
          ...WATER,
          cells: cells(['locked', 'locked', 'done', 'done', 'done', 'future', 'future']),
        },
      ]);
      await render();

      expect(cellsOf(0)[0]?.classList).toContain('week-grid__cell--locked');
    });

    it('only done and pending cells can be toggled', () => {
      // water: 3 done + 1 pending; gym: 1 done + 1 pending
      expect(checkboxes(habitBody(0))).toHaveLength(4);
      expect(checkboxes(habitBody(1))).toHaveLength(2);
    });

    it('exposes done and pending as a checked and an unchecked checkbox', () => {
      const [done, , , pending] = cellsOf(0);

      expect(done?.querySelector('button')?.getAttribute('aria-checked')).toBe('true');
      expect(pending?.querySelector('button')?.getAttribute('aria-checked')).toBe('false');
    });

    it('names each checkbox with habit and date', () => {
      const first = cellsOf(0)[0]?.querySelector('button');

      expect(first?.getAttribute('aria-label')).toBe('Drink water, Monday, Dec 21');
    });

    it.each([
      [1, 1, 'Tuesday, Dec 22: not expected'],
      [1, 4, 'Friday, Dec 25: not yet'],
    ])(
      'explains the cells that cannot be toggled to screen readers (habit %s, column %s)',
      (habit, column, text) => {
        expect(cellsOf(habit)[column]?.textContent?.replace(/\s+/g, ' ').trim()).toBe(text);
      },
    );

    it('explains a locked cell', async () => {
      host.rows.set([
        {
          ...WATER,
          cells: cells(['locked', 'done', 'done', 'done', 'future', 'future', 'future']),
        },
      ]);
      await render();

      expect(cellsOf(0)[0]?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
        'Monday, Dec 21: locked, older than 7 days',
      );
    });
  });

  describe('toggling', () => {
    it('asks to mark a pending cell as done', () => {
      cellsOf(0)[3]?.querySelector('button')?.click();

      expect(host.events).toEqual([{ habitId: 1, date: '2026-12-24', done: true }]);
    });

    it('asks to unmark a done cell', () => {
      cellsOf(1)[0]?.querySelector('button')?.click();

      expect(host.events).toEqual([{ habitId: 2, date: '2026-12-21', done: false }]);
    });

    it('does not change by itself: the parent owns the state', async () => {
      cellsOf(0)[3]?.querySelector('button')?.click();
      await render();

      expect(cellsOf(0)[3]?.querySelector('button')?.getAttribute('aria-checked')).toBe('false');
    });
  });

  describe('today', () => {
    it('flags the header and the cells of the current day', () => {
      const header = root.querySelectorAll('thead th')[3];

      expect(header?.getAttribute('aria-current')).toBe('date');
      expect(cellsOf(0)[3]?.classList).toContain('week-grid__cell--today');
      expect(cellsOf(1)[3]?.classList).toContain('week-grid__cell--today');
      expect(cellsOf(0)[2]?.classList).not.toContain('week-grid__cell--today');
    });

    it('flags nothing when today is outside the shown week', async () => {
      host.today.set('2026-12-30');
      await render();

      expect(root.querySelector('[aria-current]')).toBeNull();
      expect(root.querySelector('.week-grid__cell--today')).toBeNull();
    });

    it('flags nothing without a today', async () => {
      host.today.set(null);
      await render();

      expect(root.querySelector('[aria-current]')).toBeNull();
    });
  });
});
