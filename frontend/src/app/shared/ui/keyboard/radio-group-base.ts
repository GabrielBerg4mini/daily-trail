import { Directive, ElementRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';

import { nextIndex } from './arrow-navigation';

/**
 * Behavior shared by the single-choice pickers (color, icon): a `radiogroup` as a
 * ControlValueAccessor, with roving tabindex, arrows that move focus AND selection, and
 * "touched" only when focus leaves the whole group (not when it moves between options).
 */
@Directive()
export abstract class RadioGroupBase<T extends string> implements ControlValueAccessor {
  /** Accessible name of the group. */
  readonly label = input.required<string>();

  protected abstract readonly options: readonly T[];

  protected readonly value = signal<T | null>(null);
  protected readonly isDisabled = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private onChange: (value: T) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: T | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: T) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.isDisabled.set(disabled);
  }

  /** The one option reachable with Tab: the selected one, or the first when nothing is selected. */
  protected tabIndexFor(option: T): 0 | -1 {
    const selected = this.value();
    const stop = selected !== null && this.options.includes(selected) ? selected : this.options[0];
    return option === stop ? 0 : -1;
  }

  protected optionName(option: T): string {
    return option.charAt(0).toUpperCase() + option.slice(1);
  }

  protected select(option: T): void {
    if (this.isDisabled()) return;
    this.value.set(option);
    this.onChange(option);
  }

  protected handleKeydown(event: KeyboardEvent, index: number): void {
    if (this.isDisabled()) return;
    const target = nextIndex(event.key, index, this.options.length);
    const option = target === null ? undefined : this.options[target];
    if (target === null || option === undefined) return;

    event.preventDefault();
    this.select(option);
    this.host.nativeElement.querySelectorAll<HTMLElement>('[role="radio"]')[target]?.focus();
  }

  protected handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.onTouched();
  }
}
