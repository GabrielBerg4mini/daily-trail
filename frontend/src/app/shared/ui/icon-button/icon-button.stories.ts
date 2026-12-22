import type { Meta, StoryObj } from '@storybook/angular';

import { IconButton } from './icon-button';

interface IconButtonArgs {
  size: 'sm' | 'md';
  disabled: boolean;
  label: string;
}

const meta: Meta<IconButtonArgs> = {
  title: 'Components/Icon button',
  tags: ['autodocs'],
  component: IconButton as never,
  args: { size: 'md', disabled: false, label: 'Delete habit' },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    disabled: { control: 'boolean' },
    label: {
      control: 'text',
      description: 'Required: it is the accessible name (there is no visible text).',
    },
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [IconButton] },
    template: `
      <button app-icon-button [label]="label" [size]="size" [disabled]="disabled">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6" />
        </svg>
      </button>
    `,
  }),
};
export default meta;

type Story = StoryObj<IconButtonArgs>;

export const Default: Story = {};
export const Small: Story = { args: { size: 'sm' } };
export const Disabled: Story = { args: { disabled: true } };
