import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StreakBadge } from './streak-badge';

@Component({
  imports: [StreakBadge],
  template: `<app-streak-badge [days]="days()" />`,
})
class HostComponent {
  readonly days = signal(12);
}

describe('StreakBadge', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const badge = () => {
    const found = root.querySelector<HTMLElement>('.streak-badge');
    if (!found) throw new Error('badge not rendered');
    return found;
  };

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    await render();
  });

  it.each([
    [0, '0 days'],
    [1, '1 day'],
    [7, '7 days'],
    [12, '12 days'],
    [128, '128 days'],
  ])('shows %s as "%s"', async (days, text) => {
    host.days.set(days);
    await render();

    expect(badge().textContent?.trim()).toBe(text);
  });

  it('draws a decorative flame: the text already says everything', () => {
    const flame = badge().querySelector('svg');

    expect(flame?.getAttribute('aria-hidden')).toBe('true');
  });

  it('looks muted without a streak and active with one', async () => {
    host.days.set(0);
    await render();
    expect(badge().classList).toContain('streak-badge--none');
    expect(badge().classList).not.toContain('streak-badge--active');

    host.days.set(3);
    await render();
    expect(badge().classList).toContain('streak-badge--active');
    expect(badge().classList).not.toContain('streak-badge--none');
  });

  it('marks a milestone from 7 days on', async () => {
    host.days.set(6);
    await render();
    expect(badge().classList).not.toContain('streak-badge--milestone');

    host.days.set(7);
    await render();
    expect(badge().classList).toContain('streak-badge--milestone');
  });

  it('treats a negative or fractional value as the nearest valid count', async () => {
    host.days.set(-3);
    await render();
    expect(badge().textContent?.trim()).toBe('0 days');

    host.days.set(4.7);
    await render();
    expect(badge().textContent?.trim()).toBe('4 days');
  });
});
