import type { Meta, StoryObj } from '@storybook/angular';

import { StreakBadge } from './streak-badge';

interface StreakBadgeArgs {
  days: number;
}

const meta: Meta<StreakBadgeArgs> = {
  title: 'Components/Streak badge',
  tags: ['autodocs'],
  component: StreakBadge as never,
  args: { days: 12 },
  argTypes: { days: { control: { type: 'number', min: 0 } } },
};
export default meta;

type Story = StoryObj<StreakBadgeArgs>;

export const Default: Story = {};
export const NoStreak: Story = { args: { days: 0 } };
export const OneDay: Story = { args: { days: 1 } };
export const Milestone: Story = { args: { days: 7 } };
export const Hundred: Story = { args: { days: 128 } };

export const AllValues: Story = {
  render: () => ({
    moduleMetadata: { imports: [StreakBadge] },
    props: { values: [0, 1, 6, 7, 30, 128] },
    template: `
      <div style="display: flex; gap: 12px; flex-wrap: wrap">
        @for (v of values; track v) { <app-streak-badge [days]="v" /> }
      </div>`,
  }),
};
