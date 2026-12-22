import type { Meta, StoryObj } from '@storybook/angular';
import { Component } from '@angular/core';

/** Proof that Tailwind utilities read the design tokens and follow the theme (T-010). */
@Component({
  selector: 'app-utilities-preview',
  template: `
    <div
      data-testid="utility-sample"
      class="bg-surface text-ink border-border rounded-md border p-4 shadow-card font-body"
    >
      <p class="font-display text-h2 mb-2">Tailwind utilities</p>
      <p class="text-ink-muted text-sm">
        bg-surface, text-ink, border-border, rounded-md, shadow-card.
      </p>
      <p class="bg-primary text-primary-ink mt-3 inline-block rounded-full px-3 py-1 text-sm">
        bg-primary
      </p>
    </div>
  `,
})
class UtilitiesPreviewComponent {}

const meta: Meta<UtilitiesPreviewComponent> = {
  title: 'Foundations/Tailwind',
  component: UtilitiesPreviewComponent,
};
export default meta;

export const Utilities: StoryObj<UtilitiesPreviewComponent> = {};
