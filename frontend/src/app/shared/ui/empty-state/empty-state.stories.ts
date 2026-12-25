import type { Meta, StoryObj } from '@storybook/angular';

import { Button } from '../button/button';
import { EmptyState } from './empty-state';

interface EmptyStateArgs {
  title: string;
  description: string | null;
}

const meta: Meta<EmptyStateArgs> = {
  title: 'Components/Empty state',
  tags: ['autodocs'],
  component: EmptyState as never,
  args: {
    title: 'No habits yet',
    description: 'Create your first habit to start your trail.',
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [EmptyState, Button] },
    template: `
      <app-empty-state [title]="title" [description]="description">
        <button app-button>Create habit</button>
      </app-empty-state>`,
  }),
};
export default meta;

type Story = StoryObj<EmptyStateArgs>;

export const NoHabits: Story = {};
export const NothingScheduledToday: Story = {
  args: { title: 'Nothing scheduled today', description: 'Enjoy the rest day.' },
};
export const WithoutDescription: Story = { args: { description: null } };
