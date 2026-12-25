import type { Meta, StoryObj } from '@storybook/angular';

import { Skeleton, type SkeletonVariant } from './skeleton';

interface SkeletonArgs {
  variant: SkeletonVariant;
}

const meta: Meta<SkeletonArgs> = {
  title: 'Components/Skeleton',
  tags: ['autodocs'],
  component: Skeleton as never,
  args: { variant: 'line' },
  argTypes: { variant: { control: 'inline-radio', options: ['line', 'card'] } },
  decorators: [
    (story) => ({
      ...story(),
      template: `<div style="max-width: 360px">${story().template ?? ''}</div>`,
    }),
  ],
};
export default meta;

type Story = StoryObj<SkeletonArgs>;

export const Line: Story = {};
export const Card: Story = { args: { variant: 'card' } };

/** How a loading "Today" screen looks: a title line and a few cards. */
export const ListPlaceholder: Story = {
  render: () => ({
    moduleMetadata: { imports: [Skeleton] },
    template: `
      <div style="display: grid; gap: 12px; max-width: 360px" aria-busy="true">
        <app-skeleton variant="line" style="width: 40%" />
        <app-skeleton variant="card" />
        <app-skeleton variant="card" />
        <app-skeleton variant="card" />
      </div>`,
  }),
};
