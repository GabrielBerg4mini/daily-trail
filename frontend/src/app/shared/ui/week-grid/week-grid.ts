import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  ViewEncapsulation,
} from '@angular/core';

import type { Color, WeekCell } from '../../models/api.types';
import { WEEKDAYS } from '../weekdays';

/** One habit of the week: its 7 cells, Monday first (the shape the `/week` mapper will produce). */
export interface WeekGridRow {
  habitId: number;
  name: string;
  color: Color;
  cells: readonly WeekCell[];
}

/** What the user asks for: the parent owns the state and performs the PUT/DELETE. */
export interface WeekGridToggle {
  habitId: number;
  date: string;
  done: boolean;
}

type CellState = WeekCell['state'];

const STATE_TEXT: Record<Exclude<CellState, 'done' | 'pending'>, string> = {
  not_expected: 'not expected',
  locked: 'locked, older than 7 days',
  future: 'not yet',
};

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/**
 * The week of every habit as an accessible table. Done and pending days are checkboxes; days that
 * are not expected, locked (beyond the 7-day window) or in the future are not interactive but are
 * still described in text, and each state has its own icon so color is never the only cue.
 */
@Component({
  selector: 'app-week-grid',
  templateUrl: './week-grid.html',
  styleUrl: './week-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class WeekGrid {
  readonly rows = input.required<readonly WeekGridRow[]>();
  /** ISO date (`YYYY-MM-DD`) of today in the user's timezone, to highlight the column. */
  readonly today = input<string | null>(null);

  readonly cellToggled = output<WeekGridToggle>();

  protected readonly weekdays = WEEKDAYS;

  /** Column of today, found through the dates of the first row (the grid has no week start input). */
  protected readonly todayColumn = computed(() => {
    const today = this.today();
    const first = this.rows()[0];
    return today === null || first === undefined
      ? -1
      : first.cells.findIndex((cell) => cell.date === today);
  });

  protected modifier(state: CellState): string {
    return state.replace('_', '-');
  }

  protected isToggleable(state: CellState): boolean {
    return state === 'done' || state === 'pending';
  }

  protected dateLabel(date: string): string {
    const parsed = new Date(`${date}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? date : DATE_FORMAT.format(parsed);
  }

  protected checkboxLabel(row: WeekGridRow, cell: WeekCell): string {
    return `${row.name}, ${this.dateLabel(cell.date)}`;
  }

  protected stateText(cell: WeekCell): string {
    const text = cell.state === 'done' || cell.state === 'pending' ? '' : STATE_TEXT[cell.state];
    return `${this.dateLabel(cell.date)}: ${text}`;
  }

  protected toggle(row: WeekGridRow, cell: WeekCell): void {
    this.cellToggled.emit({ habitId: row.habitId, date: cell.date, done: cell.state !== 'done' });
  }
}
