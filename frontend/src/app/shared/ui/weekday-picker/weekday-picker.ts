import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { nextIndex } from '../keyboard/arrow-navigation';

/**
 * ISO-8601 weekday numbers (1 = Monday ... 7 = Sunday), the same ones the API stores.
 * `short` is what is seen; `short + rest` is the full name that assistive technology reads,
 * so the accessible name always contains the visible text (WCAG 2.5.3).
 */
const DAYS = [
  { iso: 1, short: 'Mon', rest: 'day' },
  { iso: 2, short: 'Tue', rest: 'sday' },
  { iso: 3, short: 'Wed', rest: 'nesday' },
  { iso: 4, short: 'Thu', rest: 'rsday' },
  { iso: 5, short: 'Fri', rest: 'day' },
  { iso: 6, short: 'Sat', rest: 'urday' },
  { iso: 7, short: 'Sun', rest: 'day' },
] as const;

let nextId = 0;

/**
 * Picks the weekdays a habit repeats on. Several days can be on at once, so each day is a
 * toggle button (`aria-pressed`) inside a `group`, not a radio. Arrows move the focus only;
 * Space/Enter toggle. The "no day" error shows once the user has left the group empty.
 */
@Component({
  selector: 'app-weekday-picker',
  templateUrl: './weekday-picker.html',
  styleUrl: './weekday-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => WeekdayPicker), multi: true },
  ],
})
export class WeekdayPicker implements ControlValueAccessor {
  /** Accessible name of the group. */
  readonly label = input.required<string>();

  protected readonly days = DAYS;
  protected readonly errorId = `weekday-picker-error-${nextId++}`;

  protected readonly value = signal<readonly number[]>([]);
  protected readonly isDisabled = signal(false);
  private readonly touched = signal(false);
  private readonly focused = signal<number | null>(null);

  protected readonly showError = computed(() => this.touched() && this.value().length === 0);

  /** The one day reachable with Tab: where the focus last was, else the first pressed, else Monday. */
  protected readonly tabStop = computed(() => {
    const focused = this.focused();
    if (focused !== null) return focused;
    const firstPressed = DAYS.findIndex((day) => this.value().includes(day.iso));
    return firstPressed === -1 ? 0 : firstPressed;
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private onChange: (value: number[]) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: readonly number[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.isDisabled.set(disabled);
  }

  protected isPressed(iso: number): boolean {
    return this.value().includes(iso);
  }

  protected toggle(iso: number, index: number): void {
    if (this.isDisabled()) return;
    this.focused.set(index);
    // New sorted array every time: never mutate what the form handed us.
    const days = this.isPressed(iso)
      ? this.value().filter((day) => day !== iso)
      : [...this.value(), iso].sort((a, b) => a - b);
    this.value.set(days);
    this.onChange(days);
  }

  protected handleKeydown(event: KeyboardEvent, index: number): void {
    if (this.isDisabled()) return;
    const target = nextIndex(event.key, index, DAYS.length);
    if (target === null) return;

    event.preventDefault();
    this.focused.set(target);
    this.host.nativeElement.querySelectorAll<HTMLElement>('button')[target]?.focus();
  }

  protected handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.touched.set(true);
    this.onTouched();
  }
}
