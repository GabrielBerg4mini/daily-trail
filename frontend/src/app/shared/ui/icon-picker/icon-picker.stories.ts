import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular';

import type { Icon } from '../../models/api.types';
import { IconPicker } from './icon-picker';

const meta: Meta = {
  title: 'Components/Icon picker',
  tags: ['autodocs'],
  component: IconPicker as never,
};
export default meta;

type Story = StoryObj;

const render =
  (initial: Icon | null, disabled = false): Story['render'] =>
  () => {
    const control = new FormControl<Icon | null>({ value: initial, disabled });
    return {
      props: { control },
      moduleMetadata: { imports: [IconPicker, ReactiveFormsModule] },
      template: `
      <app-icon-picker label="Icon" [formControl]="control" />
      <p data-testid="value">Value: {{ control.value ?? 'none' }}</p>`,
    };
  };

export const Empty: Story = { render: render(null) };
export const Selected: Story = { render: render('book') };
export const Disabled: Story = { render: render('music', true) };
