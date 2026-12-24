import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { TextField } from './text-field';

@Component({
  imports: [TextField, ReactiveFormsModule],
  template: `
    <app-text-field
      label="Email"
      [type]="type()"
      placeholder="you@example.com"
      autocomplete="email"
      [hint]="hint()"
      [error]="error()"
      [formControl]="control"
    />
    <app-text-field label="Other" />
  `,
})
class HostComponent {
  readonly control = new FormControl('', { nonNullable: true });
  readonly type = signal<'text' | 'email' | 'password'>('email');
  readonly hint = signal<string | null>(null);
  readonly error = signal<string | null>(null);
}

function find<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Not found: ${selector}`);
  return found;
}

describe('TextField', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let root: HTMLElement;

  const first = () => find<HTMLElement>(root, 'app-text-field');
  const input = () => find<HTMLInputElement>(first(), 'input');
  const describedBy = () => input().getAttribute('aria-describedby');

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

  describe('markup and accessibility basics', () => {
    it('links the label to the input, so clicking the label focuses it', () => {
      const label = find<HTMLLabelElement>(first(), 'label');

      expect(label.textContent).toContain('Email');
      expect(label.htmlFor).not.toBe('');
      expect(label.htmlFor).toBe(input().id);
    });

    it('passes type, placeholder and autocomplete to the native input', () => {
      expect(input().type).toBe('email');
      expect(input().placeholder).toBe('you@example.com');
      expect(input().autocomplete).toBe('email');
    });

    it('gives every field its own id', () => {
      const inputs = root.querySelectorAll('input');

      expect(inputs).toHaveLength(2);
      expect(inputs[0]?.id).not.toBe(inputs[1]?.id);
    });

    it('has no aria-describedby and no aria-invalid when there is no hint or error', () => {
      expect(describedBy()).toBeNull();
      expect(input().getAttribute('aria-invalid')).toBeNull();
    });
  });

  describe('as a ControlValueAccessor (Reactive Forms)', () => {
    it('shows the value set by the form control', async () => {
      host.control.setValue('ana@example.com');
      await render();

      expect(input().value).toBe('ana@example.com');
    });

    it('sends what the user types to the form control', async () => {
      input().value = 'bruno@example.com';
      input().dispatchEvent(new Event('input'));
      await render();

      expect(host.control.value).toBe('bruno@example.com');
    });

    it('marks the control as touched only after the field loses focus', async () => {
      expect(host.control.touched).toBe(false);

      input().dispatchEvent(new Event('blur'));
      await render();

      expect(host.control.touched).toBe(true);
    });

    it('clears the input when the control is reset', async () => {
      host.control.setValue('ana@example.com');
      await render();

      host.control.reset();
      await render();

      expect(input().value).toBe('');
    });

    it('follows the disabled state of the control', async () => {
      host.control.disable();
      await render();

      expect(input().disabled).toBe(true);
      expect(first().querySelector('.field--disabled')).not.toBeNull();

      host.control.enable();
      await render();

      expect(input().disabled).toBe(false);
      expect(first().querySelector('.field--disabled')).toBeNull();
    });
  });

  describe('hint and error', () => {
    it('shows the hint and links it with aria-describedby', async () => {
      host.hint.set('Use your work email');
      await render();

      const hint = find<HTMLElement>(first(), '.field__hint');
      expect(hint.textContent).toContain('Use your work email');
      expect(describedBy()).toBe(hint.id);
    });

    it('announces the error, marks the input as invalid and links the message', async () => {
      host.error.set('Enter a valid email');
      await render();

      const error = find<HTMLElement>(first(), '.field__error');
      expect(error.textContent).toContain('Enter a valid email');
      expect(error.getAttribute('role')).toBe('alert');
      expect(input().getAttribute('aria-invalid')).toBe('true');
      expect(describedBy()).toBe(error.id);
      expect(first().querySelector('.field--error')).not.toBeNull();
    });

    it('links both the hint and the error when both exist', async () => {
      host.hint.set('Use your work email');
      host.error.set('Enter a valid email');
      await render();

      const ids = (describedBy() ?? '').split(' ');
      expect(ids).toContain(find<HTMLElement>(first(), '.field__hint').id);
      expect(ids).toContain(find<HTMLElement>(first(), '.field__error').id);
    });

    it('removes the invalid state when the error goes away', async () => {
      host.error.set('Enter a valid email');
      await render();

      host.error.set(null);
      await render();

      expect(first().querySelector('.field__error')).toBeNull();
      expect(input().getAttribute('aria-invalid')).toBeNull();
      expect(describedBy()).toBeNull();
    });
  });

  describe('password type', () => {
    beforeEach(async () => {
      host.type.set('password');
      await render();
    });

    const toggle = () => find<HTMLButtonElement>(first(), 'button');

    it('hides the characters and offers a button to show them', () => {
      expect(input().type).toBe('password');
      expect(toggle().getAttribute('aria-label')).toBe('Show password');
    });

    it('reveals the password, then hides it again', async () => {
      toggle().click();
      await render();

      expect(input().type).toBe('text');
      expect(toggle().getAttribute('aria-label')).toBe('Hide password');

      toggle().click();
      await render();

      expect(input().type).toBe('password');
      expect(toggle().getAttribute('aria-label')).toBe('Show password');
    });

    it('keeps the typed value when toggling', async () => {
      host.control.setValue('s3cret-pass');
      await render();

      toggle().click();
      await render();

      expect(input().value).toBe('s3cret-pass');
    });

    it('disables the toggle together with the field', async () => {
      host.control.disable();
      await render();

      expect(toggle().disabled).toBe(true);
    });

    it('has no toggle for other types', async () => {
      host.type.set('email');
      await render();

      expect(first().querySelector('button')).toBeNull();
    });
  });
});
