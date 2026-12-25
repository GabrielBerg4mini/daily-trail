import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { NavIcon } from './nav-icon';
import type { NavItem } from './nav-item';

/**
 * Mobile main navigation (a bar at the bottom of the screen).
 * The active page is read from the router (`routerLinkActive`) and announced with `aria-current`.
 */
@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink, RouterLinkActive, NavIcon],
  templateUrl: './bottom-nav.html',
  styleUrl: './bottom-nav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  // A custom element is `inline` by default; a navigation must fill the width it is given.
  host: { style: 'display: block' },
})
export class BottomNav {
  readonly items = input.required<readonly NavItem[]>();
  readonly label = input('Main');
}
