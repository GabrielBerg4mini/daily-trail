import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';

import { Button } from '../button/button';

let nextId = 0;

/**
 * Confirmation modal on the native `<dialog>`: `showModal()` gives the focus trap, the inert
 * background, the top layer and focus return for free, instead of re-implementing them.
 * Controlled: the parent owns `open`; Esc and the backdrop only ask (`cancelled`).
 * Initial focus is on Cancel, the safe choice for a destructive action.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Button],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class ConfirmDialog {
  readonly open = input(false, { transform: booleanAttribute });
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Delete');
  readonly cancelLabel = input('Cancel');
  readonly destructive = input(true, { transform: booleanAttribute });
  /** The confirmed action is running: blocks a double confirm and ignores Esc/backdrop. */
  readonly busy = input(false, { transform: booleanAttribute });

  readonly confirmed = output();
  readonly cancelled = output();

  protected readonly titleId = `dialog-title-${nextId}`;
  protected readonly messageId = `dialog-message-${nextId++}`;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const open = this.open();
      const element = this.dialog().nativeElement;
      if (open && !element.open) element.showModal();
      else if (!open && element.open) element.close();
    });
  }

  /** Esc. The browser would close it by itself; the parent decides instead (it owns `open`). */
  protected handleCancel(event: Event): void {
    event.preventDefault();
    if (!this.busy()) this.cancelled.emit();
  }

  /** A click on the <dialog> itself (not on the panel inside) is a click on the backdrop. */
  protected handleClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement && !this.busy()) this.cancelled.emit();
  }
}
