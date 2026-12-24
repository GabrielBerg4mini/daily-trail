import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import type { Icon as IconName } from '../../models/api.types';

// Simple 24x24 outline shapes, drawn for this project (no icon dependency). `Record<IconName, ...>`
// makes the compiler fail if the contract gets a new icon and this table does not.
const SHAPES: Record<IconName, readonly string[]> = {
  water: ['M12 3C12 3 5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 3 12 3Z'],
  book: [
    'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 0 4 21.5Z',
    'M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 1 1.5 1.5Z',
  ],
  running: [
    'M13 4.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
    'M7 21l3-6 3 1.5 1.5 4.5',
    'M10 15l1.5-5 3.5 1.5 2 3',
    'M4 12l4-3 3.5 1',
  ],
  meditation: [
    'M10.5 5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
    'M12 8.5v4.5',
    'M5 18c3 0 5-2 7-5 2 3 4 5 7 5',
    'M8 13.5l4-1.5 4 1.5',
  ],
  sleep: ['M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z', 'M16 4v3', 'M14.5 5.5h3'],
  study: [
    'M2.5 9.5L12 5l9.5 4.5L12 14Z',
    'M6.5 11.8V16c0 1.2 2.5 2.5 5.5 2.5s5.5-1.3 5.5-2.5v-4.2',
    'M21.5 9.5V15',
  ],
  code: ['M8.5 8L4 12l4.5 4', 'M15.5 8L20 12l-4.5 4', 'M13.5 5.5l-3 13'],
  apple: [
    'M12 7.5c-1.5-1.5-6-1.5-6 3.5 0 4 2.5 9 6 9s6-5 6-9c0-5-4.5-5-6-3.5Z',
    'M12 7.5c0-2 1-3.5 3-4',
  ],
  music: [
    'M9 18V6l10-2v12',
    'M3.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    'M13.5 16a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  ],
  money: [
    'M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5Z',
    'M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
    'M6 9.5v.01',
    'M18 14.5v.01',
  ],
  walking: [
    'M11 4.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
    'M12.5 8.5L11 14l3 2.5v4.5',
    'M11 14l-2 7',
    'M12.5 8.5l3.5 3',
    'M12.5 8.5L9 10.5l-.5 3',
  ],
  heart: ['M12 20S4 15 4 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20Z'],
};

/** Decorative habit icon. Whoever uses it names the control; the icon alone says nothing to a screen reader. */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      viewBox="0 0 24 24"
      width="100%"
      height="100%"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @for (d of shapes(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: 1.5rem;
      height: 1.5rem;
      line-height: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();

  protected readonly shapes = computed(() => SHAPES[this.name()]);
}
