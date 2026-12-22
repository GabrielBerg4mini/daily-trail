import type { Meta, StoryObj } from '@storybook/angular';

import { Button } from './button';

interface ButtonArgs {
  variant: 'primary' | 'secondary' | 'ghost' | 'danger';
  size: 'sm' | 'md';
  loading: boolean;
  disabled: boolean;
  label: string;
}

const meta: Meta<ButtonArgs> = {
  title: 'Components/Button',
  tags: ['autodocs'],
  component: Button as never,
  args: { variant: 'primary', size: 'md', loading: false, disabled: false, label: 'Save habit' },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' },
    label: { control: 'text' },
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Button] },
    template: `<button app-button [variant]="variant" [size]="size" [loading]="loading" [disabled]="disabled">{{ label }}</button>`,
  }),
};
export default meta;

type Story = StoryObj<ButtonArgs>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', label: 'Cancel' } };
export const Ghost: Story = { args: { variant: 'ghost', label: 'Skip' } };
export const Danger: Story = { args: { variant: 'danger', label: 'Delete habit' } };
export const Small: Story = { args: { size: 'sm' } };
export const Loading: Story = { args: { loading: true, label: 'Saving' } };
export const Disabled: Story = { args: { disabled: true } };

/** Every variant and state side by side, to compare in both themes. */
export const AllVariants: Story = {
  parameters: { layout: 'padded' },
  render: () => ({
    moduleMetadata: { imports: [Button] },
    template: `
      <div style="display: grid; gap: 16px; background: var(--color-bg); padding: 24px; border-radius: var(--radius-lg)">
        @for (variant of ['primary', 'secondary', 'ghost', 'danger']; track variant) {
          <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap">
            <button app-button [variant]="variant">Default</button>
            <button app-button [variant]="variant" size="sm">Small</button>
            <button app-button [variant]="variant" [loading]="true">Loading</button>
            <button app-button [variant]="variant" disabled>Disabled</button>
          </div>
        }
      </div>
    `,
  }),
};
