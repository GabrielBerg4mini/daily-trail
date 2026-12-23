import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular';

import { TextField } from './text-field';

interface TextFieldArgs {
  label: string;
  type: 'text' | 'email' | 'password';
  placeholder: string;
  hint: string;
  error: string;
  /** Named initialValue, not `value`: Storybook copies args onto the component, and `value` is an internal signal. */
  initialValue: string;
  disabled: boolean;
}

const meta: Meta<TextFieldArgs> = {
  title: 'Components/Text field',
  tags: ['autodocs'],
  component: TextField as never,
  args: {
    label: 'Email',
    type: 'email',
    placeholder: 'you@example.com',
    hint: '',
    error: '',
    initialValue: '',
    disabled: false,
  },
  argTypes: {
    type: { control: 'inline-radio', options: ['text', 'email', 'password'] },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    hint: { control: 'text' },
    error: {
      control: 'text',
      description: 'Message mapped by the parent from the validation errors.',
    },
    initialValue: { control: 'text' },
    disabled: { control: 'boolean' },
  },
  render: (args) => ({
    props: {
      ...args,
      control: new FormControl({ value: args.initialValue, disabled: args.disabled }),
    },
    moduleMetadata: { imports: [TextField, ReactiveFormsModule] },
    template: `
      <div style="width: 320px">
        <app-text-field
          [label]="label"
          [type]="type"
          [placeholder]="placeholder"
          [hint]="hint || null"
          [error]="error || null"
          [formControl]="control"
        />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<TextFieldArgs>;

export const Empty: Story = {};
export const Filled: Story = { args: { initialValue: 'ana@example.com' } };
export const WithHint: Story = {
  args: { label: 'Name', type: 'text', placeholder: '', hint: 'Between 2 and 100 characters' },
};
export const WithError: Story = { args: { initialValue: 'ana@', error: 'Enter a valid email' } };
export const Disabled: Story = { args: { initialValue: 'ana@example.com', disabled: true } };
export const Password: Story = {
  args: {
    label: 'Password',
    type: 'password',
    placeholder: '',
    hint: 'At least 8 characters',
    initialValue: 'my-secret-pass',
  },
};
export const PasswordWithError: Story = {
  args: {
    label: 'Confirm password',
    type: 'password',
    placeholder: '',
    error: 'The passwords do not match',
    initialValue: 'abc',
  },
};

/** Real Reactive Forms validation: the error shows only after the field was touched. */
export const WithValidation: Story = {
  render: () => ({
    props: {
      control: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
    },
    moduleMetadata: { imports: [TextField, ReactiveFormsModule] },
    template: `
      <div style="width: 320px">
        <app-text-field
          label="Email"
          type="email"
          hint="Type something invalid, then leave the field"
          [error]="control.touched && control.invalid ? 'Enter a valid email' : null"
          [formControl]="control"
        />
      </div>
    `,
  }),
};
