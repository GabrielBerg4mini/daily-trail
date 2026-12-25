import type { Meta, StoryObj } from '@storybook/angular';

import type { WeekCell } from '../../models/api.types';
import { WeekGrid, type WeekGridRow } from './week-grid';

const DATES = [
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
  '2026-12-26',
  '2026-12-27',
];

const cells = (states: WeekCell['state'][]): WeekCell[] =>
  states.map((state, i) => ({ date: DATES[i] ?? '', state }));

const ROWS: WeekGridRow[] = [
  {
    habitId: 1,
    name: 'Drink water',
    color: 'coral',
    cells: cells(['done', 'done', 'done', 'pending', 'future', 'future', 'future']),
  },
  {
    habitId: 2,
    name: 'Gym (Mon, Wed, Fri)',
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
  },
  {
    habitId: 3,
    name: 'Read 20 minutes',
    color: 'olive',
    cells: cells(['pending', 'done', 'done', 'done', 'future', 'future', 'future']),
  },
];

interface WeekGridArgs {
  rows: WeekGridRow[];
  today: string | null;
}

const meta: Meta<WeekGridArgs> = {
  title: 'Components/Week grid',
  tags: ['autodocs'],
  component: WeekGrid as never,
  args: { rows: ROWS, today: '2026-12-24' },
  // The grid is presentational: the story plays the store and applies the toggle.
  render: (args) => ({
    props: {
      ...args,
      // Called by the template with the component as `this`: plays the store.
      apply(this: WeekGridArgs, event: { habitId: number; date: string; done: boolean }) {
        this.rows = this.rows.map((row) =>
          row.habitId !== event.habitId
            ? row
            : {
                ...row,
                cells: row.cells.map((cell) =>
                  cell.date === event.date
                    ? { ...cell, state: event.done ? ('done' as const) : ('pending' as const) }
                    : cell,
                ),
              },
        );
      },
    },
    moduleMetadata: { imports: [WeekGrid] },
    template: `<div style="max-width: 480px"><app-week-grid [rows]="rows" [today]="today" (cellToggled)="apply($event)" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<WeekGridArgs>;

export const CurrentWeek: Story = {};
export const NoToday: Story = { args: { today: null } };
export const WithLockedDays: Story = {
  args: {
    rows: [
      {
        habitId: 1,
        name: 'Drink water',
        color: 'blue',
        cells: cells(['locked', 'locked', 'done', 'done', 'done', 'pending', 'future']),
      },
      {
        habitId: 2,
        name: 'Meditate',
        color: 'lilac',
        cells: cells(['locked', 'pending', 'done', 'pending', 'pending', 'future', 'future']),
      },
    ],
    today: '2026-12-26',
  },
};
export const OneHabit: Story = { args: { rows: [ROWS[0] as WeekGridRow] } };
export const NoHabits: Story = { args: { rows: [] } };
