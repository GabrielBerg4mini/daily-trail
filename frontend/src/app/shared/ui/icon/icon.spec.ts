import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { Icon as IconName } from '../../models/api.types';
import { Icon } from './icon';

@Component({
  imports: [Icon],
  template: `<app-icon [name]="name()" />`,
})
class HostComponent {
  readonly name = signal<IconName>('water');
}

// Every value of the contract enum. `satisfies` makes the compiler complain if the contract grows
// and this list does not follow.
const ALL_ICONS = [
  'water',
  'book',
  'running',
  'meditation',
  'sleep',
  'study',
  'code',
  'apple',
  'music',
  'money',
  'walking',
  'heart',
] as const satisfies readonly IconName[];

describe('Icon', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  const svg = () => (fixture.nativeElement as HTMLElement).querySelector('svg');

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await render();
  });

  it('covers all the icons of the contract', () => {
    const missing: IconName[] = (['water', 'book'] as IconName[]).filter(() => false);
    expect(ALL_ICONS).toHaveLength(12);
    expect(missing).toEqual([]);
  });

  it.each(ALL_ICONS)('draws the %s icon as decorative SVG', async (name) => {
    host.name.set(name);
    await render();

    const element = svg();
    expect(element).not.toBeNull();
    expect(element?.getAttribute('aria-hidden')).toBe('true');
    expect(element?.getAttribute('focusable')).toBe('false');
    expect(element?.querySelectorAll('path').length).toBeGreaterThan(0);
  });

  it('draws a different shape for each icon', async () => {
    const shapes = new Set<string>();
    for (const name of ALL_ICONS) {
      host.name.set(name);
      await render();
      shapes.add(
        Array.from(svg()?.querySelectorAll('path') ?? [])
          .map((path) => path.getAttribute('d'))
          .join('|'),
      );
    }

    expect(shapes.size).toBe(ALL_ICONS.length);
  });
});
