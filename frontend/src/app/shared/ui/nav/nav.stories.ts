import { provideLocationMocks } from '@angular/common/testing';
import { Component, inject, provideAppInitializer } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular';

import { Button } from '../button/button';
import { BottomNav } from './bottom-nav';
import type { NavItem } from './nav-item';
import { SideNav } from './side-nav';

@Component({ template: '' })
class BlankPage {}

const ITEMS: NavItem[] = [
  { label: 'Today', route: '/today', icon: 'today' },
  { label: 'Week', route: '/week', icon: 'week' },
  { label: 'Habits', route: '/habits', icon: 'habits' },
  { label: 'Stats', route: '/stats', icon: 'stats' },
];

/** A router that does not touch the iframe URL, already standing on `route`. */
const routerAt = (route: string) =>
  applicationConfig({
    providers: [
      provideLocationMocks(),
      provideRouter(ITEMS.map((item) => ({ path: item.route.slice(1), component: BlankPage }))),
      provideAppInitializer(() => {
        void inject(Router).navigateByUrl(route);
      }),
    ],
  });

interface NavArgs {
  items: NavItem[];
}

const meta: Meta<NavArgs> = {
  title: 'Components/Navigation',
  args: { items: ITEMS },
};
export default meta;

type Story = StoryObj<NavArgs>;

/** Mobile bar. Active page: Today. */
export const BottomNavToday: Story = {
  decorators: [routerAt('/today')],
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [BottomNav] },
    template: `<div style="width: 360px; max-width: 100%"><app-bottom-nav [items]="items" /></div>`,
  }),
};

/** Same bar with another page active, to compare the active mark. */
export const BottomNavStats: Story = {
  decorators: [routerAt('/stats')],
  render: BottomNavToday.render,
};

/** Desktop column, with the controls the shell projects below the links. Active page: Week. */
export const SideNavWeek: Story = {
  decorators: [routerAt('/week')],
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [SideNav, Button] },
    template: `
      <div style="width: 240px; height: 360px">
        <app-side-nav [items]="items">
          <button app-button variant="ghost" size="sm">Sign out</button>
        </app-side-nav>
      </div>`,
  }),
};
