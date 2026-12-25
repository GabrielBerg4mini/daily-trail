import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { NavIcon } from './nav-icon';
import type { NavItem } from './nav-item';

/**
 * Desktop main navigation (a column at the side); extra controls such as theme and sign out are projected below the links.
 * The active page is read from the router (`routerLinkActive`) and announced with `aria-current`.
 */
@Component({
  selector: 'app-side-nav',
  imports: [RouterLink, RouterLinkActive, NavIcon],
  templateUrl: './side-nav.html',
  styleUrl: './side-nav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  // A custom element is `inline` by default; a navigation must fill the width it is given.
  host: { style: 'display: block' },
})
export class SideNav {
  readonly items = input.required<readonly NavItem[]>();
  readonly label = input('Main');
}
