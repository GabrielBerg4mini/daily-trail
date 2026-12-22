import type { Meta, StoryObj } from '@storybook/angular';
import { Component } from '@angular/core';

const COLOR_TOKENS = [
  'bg',
  'surface',
  'surface-alt',
  'ink',
  'ink-muted',
  'border',
  'primary',
  'primary-ink',
  'success',
  'danger',
  'focus',
];

const HABIT_NAMES = ['coral', 'mustard', 'olive', 'teal', 'blue', 'lilac'];

@Component({
  selector: 'app-tokens-preview',
  template: `
    <section class="tokens">
      <h1 class="tokens__title">Color tokens</h1>
      <p class="tokens__lead">
        Switch the theme in the Storybook toolbar: all colors change together.
      </p>
      <ul class="tokens__grid">
        @for (token of colors; track token) {
          <li class="tokens__item">
            <span class="tokens__swatch" [style.background]="'var(--color-' + token + ')'"></span>
            <code>--color-{{ token }}</code>
          </li>
        }
      </ul>
      <h2 class="tokens__subtitle">Habit palette</h2>
      <ul class="tokens__grid">
        @for (name of habits; track name) {
          <li class="tokens__item">
            <span
              class="tokens__swatch"
              [style.background]="'var(--color-habit-' + name + '-soft)'"
            ></span>
            <span
              class="tokens__swatch"
              [style.background]="'var(--color-habit-' + name + '-strong)'"
            ></span>
            <code>{{ name }}</code>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    .tokens {
      background: var(--color-bg);
      color: var(--color-ink);
      font-family: var(--font-body);
      padding: 24px;
      border-radius: var(--radius-lg);
      max-width: 720px;
    }
    .tokens__title,
    .tokens__subtitle {
      font-family: var(--font-display);
      font-weight: 700;
      margin: 0 0 8px;
    }
    .tokens__lead {
      color: var(--color-ink-muted);
      margin: 0 0 16px;
    }
    .tokens__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
      list-style: none;
      padding: 0;
      margin: 0 0 24px;
    }
    .tokens__item {
      display: flex;
      align-items: center;
      gap: 8px;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      padding: 8px;
      font-size: 14px;
    }
    .tokens__swatch {
      width: 24px;
      height: 24px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-border);
      flex: none;
    }
  `,
})
class TokensPreviewComponent {
  readonly colors = COLOR_TOKENS;
  readonly habits = HABIT_NAMES;
}

const meta: Meta<TokensPreviewComponent> = {
  title: 'Foundations/Tokens',
  component: TokensPreviewComponent,
};
export default meta;

export const Colors: StoryObj<TokensPreviewComponent> = {};
