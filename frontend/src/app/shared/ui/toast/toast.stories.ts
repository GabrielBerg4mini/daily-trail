import type { Meta, StoryObj } from '@storybook/angular';

import { Toast, type ToastKind } from './toast';

interface ToastArgs {
  kind: ToastKind;
  message: string;
  duration: number;
  visible: boolean;
}

// The toast only reports `dismissed`; the story plays the part of whoever shows it.
// `duration: 0` by default so a story does not vanish while you look at it (or while tests run).
const meta: Meta<ToastArgs> = {
  title: 'Components/Toast',
  tags: ['autodocs'],
  component: Toast as never,
  args: { kind: 'success', message: 'Habit saved', duration: 0, visible: true },
  argTypes: {
    kind: { control: 'inline-radio', options: ['success', 'error', 'info'] },
    duration: { control: 'number' },
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [Toast] },
    template: `
      <div style="min-height: 72px">
        @if (visible) {
          <app-toast [kind]="kind" [message]="message" [duration]="duration" (dismissed)="visible = false" />
        }
        @if (!visible) {
          <button type="button" (click)="visible = true">Show again</button>
        }
      </div>`,
  }),
};
export default meta;

type Story = StoryObj<ToastArgs>;

export const Success: Story = {};
export const Error: Story = {
  args: { kind: 'error', message: 'Could not save. Tap to try again.' },
};
export const Info: Story = { args: { kind: 'info', message: 'You are viewing last week' } };
/** Closes itself after 3 seconds (hover or focus it to pause). */
export const AutoClose: Story = { args: { duration: 3000, message: 'Closes in 3 seconds' } };

export const AllKinds: Story = {
  render: () => ({
    moduleMetadata: { imports: [Toast] },
    template: `
      <div style="display: grid; gap: 12px">
        <app-toast kind="success" message="Habit saved" [duration]="0" />
        <app-toast kind="error" message="Could not save. Tap to try again." [duration]="0" />
        <app-toast kind="info" message="You are viewing last week" [duration]="0" />
      </div>`,
  }),
};
