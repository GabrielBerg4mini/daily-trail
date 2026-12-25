import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { BottomNav } from './bottom-nav';
import type { NavItem } from './nav-item';
import { SideNav } from './side-nav';

@Component({ template: '' })
class PageComponent {}

const ITEMS: NavItem[] = [
  { label: 'Today', route: '/today', icon: 'today' },
  { label: 'Week', route: '/week', icon: 'week' },
  { label: 'Habits', route: '/habits', icon: 'habits' },
  { label: 'Stats', route: '/stats', icon: 'stats' },
];

@Component({
  imports: [BottomNav],
  template: `<app-bottom-nav [items]="items()" />`,
})
class BottomHost {
  readonly items = signal(ITEMS);
}

@Component({
  imports: [SideNav],
  template: `<app-side-nav [items]="items()"
    ><button class="footer-action">Sign out</button></app-side-nav
  >`,
})
class SideHost {
  readonly items = signal(ITEMS);
}

describe.each([
  ['BottomNav', BottomHost, 'bottom-nav'],
  ['SideNav', SideHost, 'side-nav'],
] as const)('%s', (_name, hostType, block) => {
  let fixture: ComponentFixture<BottomHost | SideHost>;
  let root: HTMLElement;

  const links = () => Array.from(root.querySelectorAll<HTMLAnchorElement>('a'));

  async function navigate(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'today', component: PageComponent },
          { path: 'week', component: PageComponent },
          { path: 'habits', component: PageComponent },
          { path: 'stats', component: PageComponent },
        ]),
      ],
    });
    fixture = TestBed.createComponent<BottomHost | SideHost>(hostType);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('is a navigation landmark with a name', () => {
    const nav = root.querySelector('nav');

    expect(nav).not.toBeNull();
    expect(nav?.getAttribute('aria-label')).toBe('Main');
  });

  it('lists the items as links with text and real hrefs', () => {
    expect(links().map((a) => a.textContent?.trim())).toEqual(['Today', 'Week', 'Habits', 'Stats']);
    expect(links().map((a) => a.getAttribute('href'))).toEqual([
      '/today',
      '/week',
      '/habits',
      '/stats',
    ]);
  });

  it('draws a decorative icon on each item', () => {
    expect(links().every((a) => a.querySelector('svg[aria-hidden="true"]') !== null)).toBe(true);
  });

  it('marks no item before any navigation', () => {
    expect(root.querySelector('[aria-current]')).toBeNull();
  });

  it('marks the current page with aria-current and the active modifier', async () => {
    await navigate('/week');

    const current = root.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent?.trim()).toBe('Week');
    expect(current[0]?.classList).toContain(`${block}__link--active`);
  });

  it('moves the mark when the route changes', async () => {
    await navigate('/week');
    await navigate('/stats');

    expect(root.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('Stats');
    expect(root.querySelectorAll('[aria-current]')).toHaveLength(1);
  });
});

describe('SideNav footer', () => {
  it('projects extra controls (theme, sign out) below the links', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SideHost);
    fixture.detectChanges();
    await fixture.whenStable();

    const footer = (fixture.nativeElement as HTMLElement).querySelector(
      '.side-nav__footer .footer-action',
    );
    expect(footer?.textContent).toBe('Sign out');
  });
});
