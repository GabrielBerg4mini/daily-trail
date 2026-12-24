import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular';

import type { Color } from '../../models/api.types';
import { ColorPicker } from './color-picker';

const meta: Meta = {
  title: 'Components/Color picker',
  tags: ['autodocs'],
  component: ColorPicker as never,
};
export default meta;

type Story = StoryObj;

const render =
  (initial: Color | null, disabled = false): Story['render'] =>
  () => {
    const control = new FormControl<Color | null>({ value: initial, disabled });
    return {
      props: { control },
      moduleMetadata: { imports: [ColorPicker, ReactiveFormsModule] },
      template: `
      <app-color-picker label="Color" [formControl]="control" />
      <p data-testid="value">Value: {{ control.value ?? 'none' }}</p>`,
    };
  };

export const Empty: Story = { render: render(null) };
export const Selected: Story = { render: render('teal') };
export const Disabled: Story = { render: render('olive', true) };
