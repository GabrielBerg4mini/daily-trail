import type { Meta, StoryObj } from '@storybook/angular';

import { StatCard } from './stat-card';

interface StatCardArgs {
  label: string;
  value: string | number | null;
  loading: boolean;
}

const meta: Meta<StatCardArgs> = {
  title: 'Components/Stat card',
  tags: ['autodocs'],
  component: StatCard as never,
  args: { label: 'Total check-ins', value: 248, loading: false },
  argTypes: { loading: { control: 'boolean' }, label: { control: 'text' } },
};
export default meta;

type Story = StoryObj<StatCardArgs>;

export const WithValue: Story = {};
export const Text: Story = { args: { label: 'Best day', value: 'Tuesday' } };
export const Percentage: Story = { args: { label: 'Last 30 days', value: '87%' } };
export const Zero: Story = { args: { label: 'Current streak', value: 0 } };
export const NoData: Story = { args: { label: 'Last 30 days', value: null } };
export const Loading: Story = { args: { loading: true } };

export const Row: Story = {
  render: () => ({
    moduleMetadata: { imports: [StatCard] },
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; max-width: 480px">
        <app-stat-card label="Current" [value]="12" />
        <app-stat-card label="Longest" [value]="31" />
        <app-stat-card label="30 days" [value]="null" />
      </div>`,
  }),
};
