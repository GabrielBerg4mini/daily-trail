import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IconButton } from './icon-button';

@Component({
  imports: [IconButton],
  template: `
    <button
      app-icon-button
      label="Delete habit"
      [size]="size()"
      [disabled]="disabled()"
      (click)="clicks.set(clicks() + 1)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18" /></svg>
    </button>
  `,
})
class HostComponent {
  readonly size = signal<'sm' | 'md'>('md');
  readonly disabled = signal(false);
  readonly clicks = signal(0);
}

describe('IconButton', () => {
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

  it('gets its accessible name from the required label, since it has no visible text', () => {
    expect(button.getAttribute('aria-label')).toBe('Delete habit');
  });

  it('is a native button of type="button" with the icon projected', () => {
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList).toContain('icon-btn');
    expect(button.querySelector('svg')).not.toBeNull();
  });

  it('applies the size modifier', async () => {
    expect(button.classList).toContain('icon-btn--md');

    host.size.set('sm');
    await render();

    expect(button.classList).toContain('icon-btn--sm');
    expect(button.classList).not.toContain('icon-btn--md');
  });

  it('emits click when enabled and ignores it when disabled', async () => {
    button.click();
    expect(host.clicks()).toBe(1);

    host.disabled.set(true);
    await render();
    button.click();

    expect(button.disabled).toBe(true);
    expect(host.clicks()).toBe(1);
  });
});
