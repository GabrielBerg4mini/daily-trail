import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular';

import { WeekdayPicker } from './weekday-picker';

const meta: Meta = {
  title: 'Components/Weekday picker',
  tags: ['autodocs'],
  component: WeekdayPicker as never,
};
export default meta;

type Story = StoryObj;

const render =
  (initial: number[], disabled = false): Story['render'] =>
  () => {
    const control = new FormControl<number[]>({ value: initial, disabled }, { nonNullable: true });
    return {
      props: { control },
      moduleMetadata: { imports: [WeekdayPicker, ReactiveFormsModule] },
      template: `
      <app-weekday-picker label="Repeat on" [formControl]="control" />
      <p data-testid="value">Value: {{ control.value.join(',') || 'none' }}</p>`,
    };
  };

export const EveryDay: Story = { render: render([1, 2, 3, 4, 5, 6, 7]) };
export const Weekdays: Story = { render: render([1, 2, 3, 4, 5]) };
/** Starts empty: tab through and leave the group to see the "no day" error. */
export const NoDay: Story = { render: render([]) };
export const Disabled: Story = { render: render([1, 3, 5], true) };
