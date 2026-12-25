import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { NavIconName } from './nav-item';

/** Decorative icon of a nav item: the link text names it. */
@Component({
  selector: 'app-nav-icon',
  template: `
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @switch (name()) {
        @case ('today') {
          <circle cx="12" cy="12" r="8.5" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" />
        }
        @case ('week') {
          <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
          <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
        }
        @case ('habits') {
          <path d="M5 7h14M5 12h14M5 17h9" />
        }
        @case ('stats') {
          <path d="M6 19V11M12 19V5M18 19v-6" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      line-height: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavIcon {
  readonly name = input.required<NavIconName>();
}
