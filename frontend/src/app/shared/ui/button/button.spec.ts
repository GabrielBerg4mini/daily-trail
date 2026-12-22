import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Button, ButtonSize, ButtonVariant } from './button';

@Component({
  imports: [Button],
  template: `
    <button
      app-button
      [variant]="variant()"
      [size]="size()"
      [loading]="loading()"
      [disabled]="disabled()"
      (click)="clicks.set(clicks() + 1)"
    >
      Save
    </button>
  `,
})
class HostComponent {
  readonly variant = signal<ButtonVariant>('primary');
  readonly size = signal<ButtonSize>('md');
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly clicks = signal(0);
}

describe('Button', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let button: HTMLButtonElement;

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await render();
    const found = (fixture.nativeElement as HTMLElement).querySelector('button');
    if (!found) throw new Error('The button was not rendered');
    button = found;
  });

  it('is a native button with the label projected', () => {
    expect(button.tagName).toBe('BUTTON');
    expect(button.textContent).toContain('Save');
  });

  it('defaults to the primary variant, md size and type="button" (never submits a form by accident)', () => {
    expect(button.classList).toContain('btn');
    expect(button.classList).toContain('btn--primary');
    expect(button.classList).toContain('btn--md');
    expect(button.getAttribute('type')).toBe('button');
  });

  it.each<ButtonVariant>(['primary', 'secondary', 'ghost', 'danger'])(
    'applies the %s variant modifier',
    async (variant) => {
      host.variant.set(variant);
      await render();

      expect(button.classList).toContain(`btn--${variant}`);
      for (const other of ['primary', 'secondary', 'ghost', 'danger'].filter(
        (v) => v !== variant,
      )) {
        expect(button.classList).not.toContain(`btn--${other}`);
      }
    },
  );

  it('applies the sm size modifier', async () => {
    host.size.set('sm');
    await render();

    expect(button.classList).toContain('btn--sm');
    expect(button.classList).not.toContain('btn--md');
  });

  it('emits click when enabled', () => {
    button.click();

    expect(host.clicks()).toBe(1);
  });

  it('is natively disabled and ignores clicks when disabled', async () => {
    host.disabled.set(true);
    await render();
    button.click();

    expect(button.disabled).toBe(true);
    expect(host.clicks()).toBe(0);
  });

  describe('loading', () => {
    beforeEach(async () => {
      host.loading.set(true);
      await render();
    });

    it('announces busy state, shows the spinner and keeps the label', () => {
      expect(button.getAttribute('aria-busy')).toBe('true');
      expect(button.classList).toContain('btn--loading');
      expect(button.querySelector('.btn__spinner')).not.toBeNull();
      expect(button.textContent).toContain('Save');
    });

    it('blocks clicks, so a double submit is impossible', () => {
      button.click();

      expect(button.disabled).toBe(true);
      expect(host.clicks()).toBe(0);
    });

    it('goes back to normal when loading ends', async () => {
      host.loading.set(false);
      await render();

      expect(button.getAttribute('aria-busy')).toBeNull();
      expect(button.querySelector('.btn__spinner')).toBeNull();
      expect(button.disabled).toBe(false);
    });
  });
});
