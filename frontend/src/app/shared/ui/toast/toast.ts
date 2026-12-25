import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  ViewEncapsulation,
} from '@angular/core';

import { IconButton } from '../icon-button/icon-button';

export type ToastKind = 'success' | 'error' | 'info';

/**
 * One notification. Presentational: whoever shows it (a store/service, later) decides when it
 * exists; this only reports `dismissed` (by the close button or after `duration`).
 * Errors use `role="alert"` (interrupts), the others `role="status"` (polite).
 * The timer waits while the pointer or the keyboard focus is on the toast (WCAG 2.2.1).
 */
@Component({
  selector: 'app-toast',
  imports: [IconButton],
  templateUrl: './toast.html',
  styleUrl: './toast.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class Toast {
  readonly kind = input<ToastKind>('info');
  readonly message = input.required<string>();
  /** Milliseconds until it closes itself; `0` keeps it until the user closes it. */
  readonly duration = input(5000);

  readonly dismissed = output();

  private readonly hovered = signal(false);
  private readonly focused = signal(false);

  protected readonly role = computed(() => (this.kind() === 'error' ? 'alert' : 'status'));
  protected readonly classes = computed(() => `toast toast--${this.kind()}`);

  constructor() {
    effect((onCleanup) => {
      const duration = this.duration();
      if (duration <= 0 || this.hovered() || this.focused()) return;

      const timer = setTimeout(() => this.dismissed.emit(), duration);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected setHovered(value: boolean): void {
    this.hovered.set(value);
  }

  protected setFocused(value: boolean): void {
    this.focused.set(value);
  }

  protected dismiss(): void {
    this.dismissed.emit();
  }
}
