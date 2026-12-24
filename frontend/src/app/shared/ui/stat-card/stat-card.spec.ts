import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StatCard } from './stat-card';

@Component({
  imports: [StatCard],
  template: `<app-stat-card label="Total check-ins" [value]="value()" [loading]="loading()" />`,
})
class HostComponent {
  readonly value = signal<string | number | null>(248);
  readonly loading = signal(false);
}

describe('StatCard', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const card = () => {
    const found = root.querySelector<HTMLElement>('.stat-card');
    if (!found) throw new Error('card not rendered');
    return found;
  };
  const value = () => root.querySelector<HTMLElement>('.stat-card__value');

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

  it('shows the label and the value', () => {
    expect(root.querySelector('.stat-card__label')?.textContent?.trim()).toBe('Total check-ins');
    expect(value()?.textContent?.trim()).toBe('248');
  });

  it('shows text values as they are (e.g. a weekday name or a percentage)', async () => {
    host.value.set('87%');
    await render();

    expect(value()?.textContent?.trim()).toBe('87%');
  });

  it('keeps a zero: 0 is data, not "no data"', async () => {
    host.value.set(0);
    await render();

    expect(value()?.textContent?.trim()).toBe('0');
    expect(card().classList).not.toContain('stat-card--empty');
  });

  describe('no data', () => {
    beforeEach(async () => {
      host.value.set(null);
      await render();
    });

    it('shows a dash to sighted users', () => {
      expect(value()?.textContent).toContain('—');
      expect(card().classList).toContain('stat-card--empty');
    });

    it('says "No data" to assistive technology instead of reading the dash', () => {
      expect(value()?.querySelector('[aria-hidden="true"]')?.textContent).toBe('—');
      expect(value()?.textContent).toContain('No data');
    });
  });

  describe('loading', () => {
    beforeEach(async () => {
      host.loading.set(true);
      await render();
    });

    it('is busy and hides the stale value', () => {
      expect(card().getAttribute('aria-busy')).toBe('true');
      expect(card().textContent).not.toContain('248');
      expect(card().classList).toContain('stat-card--loading');
    });

    it('keeps the label so the layout does not jump', () => {
      expect(root.querySelector('.stat-card__label')?.textContent?.trim()).toBe('Total check-ins');
    });

    it('announces the loading state', () => {
      expect(value()?.textContent).toContain('Loading');
    });

    it('goes back to the value when loaded', async () => {
      host.loading.set(false);
      await render();

      expect(card().getAttribute('aria-busy')).toBeNull();
      expect(value()?.textContent?.trim()).toBe('248');
    });
  });
});
