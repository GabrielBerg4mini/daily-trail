import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmDialog } from './confirm-dialog';

@Component({
  imports: [ConfirmDialog],
  template: `
    <app-confirm-dialog
      [open]="open()"
      title="Delete habit?"
      message="This removes the habit and all its check-ins."
      [confirmLabel]="confirmLabel()"
      [destructive]="destructive()"
      [busy]="busy()"
      (confirmed)="confirmed = confirmed + 1"
      (cancelled)="cancelled = cancelled + 1"
    />
  `,
})
class HostComponent {
  readonly open = signal(false);
  readonly confirmLabel = signal('Delete');
  readonly destructive = signal(true);
  readonly busy = signal(false);
  confirmed = 0;
  cancelled = 0;
}

describe('ConfirmDialog', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  // jsdom does not implement the modal part of <dialog>. These stubs only record that the
  // component asks for it at the right moments; focus trap, Esc and the inert background are
  // checked in a real browser by the Playwright suite.
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  const close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });

  const dialog = () => {
    const found = root.querySelector<HTMLDialogElement>('dialog');
    if (!found) throw new Error('dialog not rendered');
    return found;
  };
  const button = (name: RegExp) =>
    Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      name.test(b.textContent ?? ''),
    );

  beforeEach(() => {
    showModal.mockClear();
    close.mockClear();
    Object.assign(HTMLDialogElement.prototype, { showModal, close });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  describe('opening and closing', () => {
    it('stays closed until asked', () => {
      expect(showModal).not.toHaveBeenCalled();
      expect(dialog().hasAttribute('open')).toBe(false);
    });

    it('opens as a modal when `open` becomes true', () => {
      host.open.set(true);
      fixture.detectChanges();

      expect(showModal).toHaveBeenCalledTimes(1);
      expect(dialog().hasAttribute('open')).toBe(true);
    });

    it('closes when `open` goes back to false', () => {
      host.open.set(true);
      fixture.detectChanges();
      host.open.set(false);
      fixture.detectChanges();

      expect(close).toHaveBeenCalledTimes(1);
      expect(dialog().hasAttribute('open')).toBe(false);
    });

    it('does not reopen a dialog that is already open', () => {
      host.open.set(true);
      fixture.detectChanges();
      host.busy.set(true);
      fixture.detectChanges();

      expect(showModal).toHaveBeenCalledTimes(1);
    });
  });

  describe('content', () => {
    it('is named by its title and described by its message', () => {
      const title = root.querySelector('.dialog__title');
      const message = root.querySelector('.dialog__message');

      expect(title?.textContent?.trim()).toBe('Delete habit?');
      expect(dialog().getAttribute('aria-labelledby')).toBe(title?.id);
      expect(dialog().getAttribute('aria-describedby')).toBe(message?.id);
      expect(message?.textContent).toContain('all its check-ins');
    });

    it('has Cancel and a configurable confirm button', () => {
      expect(button(/Cancel/)).toBeDefined();
      expect(button(/Delete/)).toBeDefined();

      host.confirmLabel.set('Archive');
      fixture.detectChanges();

      expect(button(/Archive/)).toBeDefined();
    });

    it('puts the initial focus on Cancel, the safe choice for a destructive action', () => {
      expect(button(/Cancel/)?.hasAttribute('autofocus')).toBe(true);
      expect(button(/Delete/)?.hasAttribute('autofocus')).toBe(false);
    });

    it('styles the confirm button as danger only when destructive', () => {
      expect(button(/Delete/)?.classList).toContain('btn--danger');

      host.destructive.set(false);
      fixture.detectChanges();

      expect(button(/Delete/)?.classList).toContain('btn--primary');
    });
  });

  describe('answers', () => {
    it('emits confirmed', () => {
      button(/Delete/)?.click();

      expect(host.confirmed).toBe(1);
      expect(host.cancelled).toBe(0);
    });

    it('emits cancelled from the Cancel button', () => {
      button(/Cancel/)?.click();

      expect(host.cancelled).toBe(1);
      expect(host.confirmed).toBe(0);
    });

    it('treats Esc (the native cancel event) as a cancel and lets the parent close it', () => {
      const event = new Event('cancel', { cancelable: true });
      dialog().dispatchEvent(event);

      expect(host.cancelled).toBe(1);
      expect(event.defaultPrevented).toBe(true);
    });

    it('treats a click on the backdrop as a cancel, but not a click inside', () => {
      dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(host.cancelled).toBe(1);

      root
        .querySelector('.dialog__title')
        ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(host.cancelled).toBe(1);
    });
  });

  describe('busy', () => {
    beforeEach(() => {
      host.busy.set(true);
      fixture.detectChanges();
    });

    it('shows the confirm button as loading, which blocks a double confirm', () => {
      const confirm = button(/Delete/);

      expect(confirm?.getAttribute('aria-busy')).toBe('true');
      expect(confirm?.disabled).toBe(true);
    });

    it('ignores Esc and backdrop clicks while the request is running', () => {
      const event = new Event('cancel', { cancelable: true });
      dialog().dispatchEvent(event);
      dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(host.cancelled).toBe(0);
      expect(event.defaultPrevented).toBe(true);
    });
  });
});
