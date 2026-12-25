import type { Meta, StoryObj } from '@storybook/angular';

import { Button } from '../button/button';
import { ConfirmDialog } from './confirm-dialog';

interface ConfirmDialogArgs {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive: boolean;
  busy: boolean;
}

// The dialog is controlled: the story keeps `open` and flips it from the buttons and events.
const meta: Meta<ConfirmDialogArgs> = {
  title: 'Components/Confirm dialog',
  tags: ['autodocs'],
  component: ConfirmDialog as never,
  args: {
    open: false,
    title: 'Delete habit?',
    message: 'This removes the habit and all its check-ins. This cannot be undone.',
    confirmLabel: 'Delete',
    destructive: true,
    busy: false,
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [ConfirmDialog, Button] },
    template: `
      <button app-button variant="danger" (click)="open = true">Delete habit</button>
      <app-confirm-dialog
        [open]="open" [title]="title" [message]="message" [confirmLabel]="confirmLabel"
        [destructive]="destructive" [busy]="busy"
        (confirmed)="open = false" (cancelled)="open = false" />`,
  }),
};
export default meta;

type Story = StoryObj<ConfirmDialogArgs>;

/** Click "Delete habit" to open it. Tab stays inside, Esc and the backdrop cancel. */
export const Closed: Story = {};
export const Open: Story = { args: { open: true } };
export const Busy: Story = { args: { open: true, busy: true } };
export const NotDestructive: Story = {
  args: {
    open: true,
    title: 'Archive habit?',
    message: 'It will stop showing on Today. You can restore it later.',
    confirmLabel: 'Archive',
    destructive: false,
  },
};
