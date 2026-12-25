import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Toast, type ToastKind } from './toast';

@Component({
  imports: [Toast],
  template: `
    <app-toast
      [kind]="kind()"
      [message]="message()"
      [duration]="duration()"
      (dismissed)="dismissals = dismissals + 1"
    />
  `,
})
class HostComponent {
  readonly kind = signal<ToastKind>('success');
  readonly message = signal('Habit saved');
  readonly duration = signal(5000);
  dismissals = 0;
}

describe('Toast', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const toast = () => {
    const found = root.querySelector<HTMLElement>('.toast');
    if (!found) throw new Error('toast not rendered');
    return found;
  };
  const closeButton = () => {
    const found = root.querySelector<HTMLButtonElement>('button');
    if (!found) throw new Error('close button not rendered');
    return found;
  };

  // `detectChanges` only: with fake timers `whenStable` would wait on timers we control by hand.
  const render = () => fixture.detectChanges();

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    render();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('content and semantics', () => {
    it('shows the message', () => {
      expect(root.querySelector('.toast__message')?.textContent?.trim()).toBe('Habit saved');
    });

    it.each<[ToastKind, string]>([
      ['success', 'status'],
      ['info', 'status'],
      ['error', 'alert'],
    ])('a %s toast has role="%s"', (kind, role) => {
      host.kind.set(kind);
      render();

      expect(toast().getAttribute('role')).toBe(role);
    });

    it.each<ToastKind>(['success', 'error', 'info'])('applies the %s modifier', (kind) => {
      host.kind.set(kind);
      render();

      expect(toast().classList).toContain(`toast--${kind}`);
    });

    it('has an icon per kind, decorative', () => {
      expect(toast().querySelector('.toast__icon')?.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('dismiss', () => {
    it('has a named close button', () => {
      expect(closeButton().getAttribute('aria-label')).toBe('Dismiss notification');
    });

    it('asks to be dismissed when the close button is clicked', () => {
      closeButton().click();

      expect(host.dismissals).toBe(1);
    });
  });

  describe('auto-close', () => {
    it('dismisses itself after the duration', () => {
      vi.advanceTimersByTime(4999);
      expect(host.dismissals).toBe(0);

      vi.advanceTimersByTime(1);
      expect(host.dismissals).toBe(1);
    });

    it('stays until the user closes it when the duration is 0', () => {
      host.duration.set(0);
      render();

      vi.advanceTimersByTime(60_000);

      expect(host.dismissals).toBe(0);
    });

    it('waits while the pointer is over it (WCAG 2.2.1: time to read)', () => {
      vi.advanceTimersByTime(3000);
      toast().dispatchEvent(new MouseEvent('mouseenter'));
      render();

      vi.advanceTimersByTime(60_000);
      expect(host.dismissals).toBe(0);

      toast().dispatchEvent(new MouseEvent('mouseleave'));
      render();
      vi.advanceTimersByTime(5000);
      expect(host.dismissals).toBe(1);
    });

    it('waits while the keyboard focus is inside it', () => {
      closeButton().dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      render();

      vi.advanceTimersByTime(60_000);
      expect(host.dismissals).toBe(0);

      closeButton().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      render();
      vi.advanceTimersByTime(5000);
      expect(host.dismissals).toBe(1);
    });

    it('does not fire after being destroyed', () => {
      fixture.destroy();

      vi.advanceTimersByTime(60_000);

      expect(host.dismissals).toBe(0);
    });
  });
});
