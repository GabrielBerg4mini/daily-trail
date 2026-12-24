import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { IconButton } from '../icon-button/icon-button';

export type TextFieldType = 'text' | 'email' | 'password';

let nextId = 0;

/**
 * Labeled text input with hint, error message and, for passwords, a show/hide button.
 * Works with Reactive Forms (`[formControl]`, `formControlName`) as a ControlValueAccessor.
 * The error text comes from the parent (`error`), which maps validation errors to messages.
 */
@Component({
  selector: 'app-text-field',
  imports: [IconButton],
  templateUrl: './text-field.html',
  styleUrl: './text-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TextField), multi: true },
  ],
})
export class TextField implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly type = input<TextFieldType>('text');
  readonly placeholder = input('');
  readonly autocomplete = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);

  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);
  protected readonly revealed = signal(false);

  private readonly uid = nextId++;
  protected readonly inputId = `field-${this.uid}`;
  protected readonly hintId = `field-${this.uid}-hint`;
  protected readonly errorId = `field-${this.uid}-error`;

  protected readonly isPassword = computed(() => this.type() === 'password');
  protected readonly inputType = computed(() =>
    this.isPassword() && this.revealed() ? 'text' : this.type(),
  );

  /** Ids of the hint and error elements that exist, for `aria-describedby`. */
  protected readonly describedBy = computed(() => {
    const ids: string[] = [];
    if (this.hint()) ids.push(this.hintId);
    if (this.error()) ids.push(this.errorId);
    return ids.length > 0 ? ids.join(' ') : null;
  });

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.isDisabled.set(disabled);
  }

  protected handleInput(event: Event): void {
    const element = event.target;
    if (!(element instanceof HTMLInputElement)) return;
    this.value.set(element.value);
    this.onChange(element.value);
  }

  protected handleBlur(): void {
    this.onTouched();
  }

  protected toggleReveal(): void {
    this.revealed.update((revealed) => !revealed);
  }
}
