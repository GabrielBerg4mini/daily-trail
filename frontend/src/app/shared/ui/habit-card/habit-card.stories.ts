import type { Meta, StoryObj } from '@storybook/angular';

import type { Color, Icon } from '../../models/api.types';
import { HabitCard } from './habit-card';

interface HabitCardArgs {
  name: string;
  color: Color;
  icon: Icon;
  done: boolean;
  streak: number | null;
  archived: boolean;
  saving: boolean;
  error: string | null;
}

const COLORS: Color[] = ['coral', 'mustard', 'olive', 'teal', 'blue', 'lilac'];
const ICONS: Icon[] = [
  'water', 'book', 'running', 'meditation', 'sleep', 'study',
  'code', 'apple', 'music', 'money', 'walking', 'heart',
]; // prettier-ignore

const meta: Meta<HabitCardArgs> = {
  title: 'Components/Habit card',
  tags: ['autodocs'],
  component: HabitCard as never,
  args: {
    name: 'Drink water',
    color: 'coral',
    icon: 'water',
    done: false,
    streak: 12,
    archived: false,
    saving: false,
    error: null,
  },
  argTypes: {
    color: { control: 'select', options: COLORS },
    icon: { control: 'select', options: ICONS },
    done: { control: 'boolean' },
    archived: { control: 'boolean' },
    saving: { control: 'boolean' },
  },
  // The card is presentational: the story plays the role of the store and applies the toggle.
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [HabitCard] },
    template: `
      <div style="max-width: 420px">
        <app-habit-card [name]="name" [color]="color" [icon]="icon" [done]="done" [streak]="streak"
          [archived]="archived" [saving]="saving" [error]="error" (toggled)="done = $event" />
      </div>`,
  }),
};
export default meta;

type Story = StoryObj<HabitCardArgs>;

export const Pending: Story = {};
export const Done: Story = { args: { done: true } };
export const NoStreak: Story = {
  args: { streak: 0, name: 'Read 10 pages', icon: 'book', color: 'teal' },
};
export const Archived: Story = {
  args: { archived: true, name: 'Morning run', icon: 'running', color: 'olive' },
};
export const Saving: Story = { args: { saving: true, done: true } };
export const WithError: Story = { args: { error: 'Could not save. Tap to try again.' } };

export const AllColors: Story = {
  render: () => ({
    moduleMetadata: { imports: [HabitCard] },
    props: { colors: COLORS, icons: ICONS },
    template: `
      <div style="display: grid; gap: 12px; max-width: 420px">
        @for (c of colors; track c; let i = $index) {
          <app-habit-card [name]="c" [color]="c" [icon]="icons[i]!" [done]="i % 2 === 1" [streak]="i" />
        }
      </div>`,
  }),
};

export const AllIcons: Story = {
  render: () => ({
    moduleMetadata: { imports: [HabitCard] },
    props: { icons: ICONS, colors: COLORS },
    template: `
      <div style="display: grid; gap: 12px; max-width: 420px">
        @for (icon of icons; track icon; let i = $index) {
          <app-habit-card [name]="icon" [icon]="icon" [color]="colors[i % 6]!" />
        }
      </div>`,
  }),
};
