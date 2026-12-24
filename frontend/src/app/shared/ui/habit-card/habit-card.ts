import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  ViewEncapsulation,
} from '@angular/core';

import type { Color, Icon as IconName } from '../../models/api.types';
import { Icon } from '../icon/icon';

let nextId = 0;

/**
 * One habit of the day, as an accessible checkbox. Presentational: it never changes `done` by
 * itself, it only announces what the user asked for through `toggled`; the store owns the state.
 */
@Component({
  selector: 'app-habit-card',
  imports: [Icon],
  templateUrl: './habit-card.html',
  styleUrl: './habit-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Same reason as the button: the BEM prefix (habit-card) isolates, not the encapsulation.
  encapsulation: ViewEncapsulation.None,
})
export class HabitCard {
  readonly name = input.required<string>();
  readonly color = input<Color>('coral');
  readonly icon = input.required<IconName>();
  readonly done = input(false, { transform: booleanAttribute });
  /** Consecutive days; `null` when the server did not send it. */
  readonly streak = input<number | null>(null);
  readonly archived = input(false, { transform: booleanAttribute });
  readonly saving = input(false, { transform: booleanAttribute });
  readonly error = input<string | null>(null);

  /** The value the user is asking for (the opposite of `done`). */
  readonly toggled = output<boolean>();

  protected readonly errorId = `habit-card-error-${nextId++}`;

  protected readonly classes = computed(() => {
    const classes = ['habit-card', `habit-card--habit-${this.color()}`];
    if (this.done()) classes.push('habit-card--done');
    if (this.archived()) classes.push('habit-card--archived');
    if (this.saving()) classes.push('habit-card--saving');
    if (this.error()) classes.push('habit-card--error');
    return classes.join(' ');
  });

  protected readonly meta = computed(() => {
    if (this.archived()) return 'Archived';
    const streak = this.streak();
    if (streak === null) return null;
    return streak > 0 ? `${streak}-day streak` : 'No streak yet';
  });

  protected toggle(): void {
    if (this.archived()) return;
    this.toggled.emit(!this.done());
  }
}
