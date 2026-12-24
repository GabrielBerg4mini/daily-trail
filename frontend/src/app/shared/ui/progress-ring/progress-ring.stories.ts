import type { Meta, StoryObj } from '@storybook/angular';

import { ProgressRing, type ProgressRingSize } from './progress-ring';

interface ProgressRingArgs {
  done: number;
  total: number;
  size: ProgressRingSize;
}

const meta: Meta<ProgressRingArgs> = {
  title: 'Components/Progress ring',
  tags: ['autodocs'],
  component: ProgressRing as never,
  args: { done: 3, total: 5, size: 'md' },
  argTypes: {
    done: { control: { type: 'number', min: 0 } },
    total: { control: { type: 'number', min: 0 } },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
};
export default meta;

type Story = StoryObj<ProgressRingArgs>;

export const Partial: Story = {};
export const Empty: Story = { args: { done: 0, total: 5 } };
export const Complete: Story = { args: { done: 5, total: 5 } };
export const NoHabits: Story = { args: { done: 0, total: 0 } };
export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };

// Lets a person (and the E2E) see the animation between two values.
export const Interactive: Story = {
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [ProgressRing] },
    template: `
      <div style="display: grid; gap: 16px; justify-items: start">
        <app-progress-ring [done]="done" [total]="total" [size]="size" />
        <button type="button" (click)="done = done < total ? done + 1 : 0">Next habit</button>
      </div>`,
  }),
};
