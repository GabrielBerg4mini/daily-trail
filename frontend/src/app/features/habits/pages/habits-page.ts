import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';

import type { Color } from '../../../shared/models/api.types';
import type { Habit } from '../data-access/habits.models';
import { Button } from '../../../shared/ui/button/button';
import { EmptyState } from '../../../shared/ui/empty-state/empty-state';
import { Icon } from '../../../shared/ui/icon/icon';
import { Skeleton } from '../../../shared/ui/skeleton/skeleton';
import { HabitsActions } from '../store/habits.actions';
import {
  selectActiveHabits,
  selectArchivedHabits,
  selectHabitsStatus,
} from '../store/habits.selectors';
import { frequencyLabel } from './frequency-label';

// Whole class names, written out: Tailwind finds classes by scanning the source, so they cannot be
// built by string concatenation.
const CHIP_CLASSES: Record<Color, string> = {
  coral: 'bg-habit-coral-soft text-habit-coral-strong',
  mustard: 'bg-habit-mustard-soft text-habit-mustard-strong',
  olive: 'bg-habit-olive-soft text-habit-olive-strong',
  teal: 'bg-habit-teal-soft text-habit-teal-strong',
  blue: 'bg-habit-blue-soft text-habit-blue-strong',
  lilac: 'bg-habit-lilac-soft text-habit-lilac-strong',
};

interface HabitRow {
  id: number;
  name: string;
  icon: Habit['icon'];
  /** Tailwind classes of the colored chip around the icon. */
  chip: string;
  frequency: string;
}

/** RF-10: the active habits and, in a separate section, the archived ones. */
@Component({
  selector: 'app-habits-page',
  imports: [RouterLink, Button, EmptyState, Icon, Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './habits-page.html',
})
export class HabitsPage {
  private readonly store = inject(Store);

  protected readonly active = this.store.selectSignal(selectActiveHabits);
  protected readonly archived = this.store.selectSignal(selectArchivedHabits);
  private readonly status = this.store.selectSignal(selectHabitsStatus);

  /** The archived list is fetched only the first time the section is opened. */
  protected readonly archivedOpen = signal(false);
  private archivedRequested = false;

  protected readonly rows = computed(() => this.active().map((habit) => this.toRow(habit)));
  protected readonly archivedRows = computed(() =>
    this.archived().map((habit) => this.toRow(habit)),
  );

  // The store has a single status for every request, so the page reads it together with what is on
  // screen: "loading" only matters where there is nothing to show yet.
  protected readonly loadingActive = computed(
    () => this.status() === 'loading' && this.active().length === 0 && !this.archivedOpen(),
  );
  protected readonly loadingArchived = computed(
    () => this.status() === 'loading' && this.archivedOpen() && this.archived().length === 0,
  );
  protected readonly failedActive = computed(
    () => this.status() === 'error' && this.active().length === 0 && !this.archivedOpen(),
  );
  protected readonly failedArchived = computed(
    () => this.status() === 'error' && this.archivedOpen() && this.archived().length === 0,
  );
  // Only reached when the page is neither loading nor failed (the template checks those first).
  protected readonly showEmpty = computed(() => this.active().length === 0);

  constructor() {
    this.loadActive();
  }

  protected loadActive(): void {
    this.store.dispatch(HabitsActions.load({ archived: false }));
  }

  protected loadArchived(): void {
    this.store.dispatch(HabitsActions.load({ archived: true }));
  }

  protected toggleArchived(): void {
    const open = !this.archivedOpen();
    this.archivedOpen.set(open);

    if (open && !this.archivedRequested) {
      this.archivedRequested = true;
      this.loadArchived();
    }
  }

  private toRow(habit: Habit): HabitRow {
    return {
      id: habit.id,
      name: habit.name,
      icon: habit.icon,
      chip: CHIP_CLASSES[habit.color],
      frequency: frequencyLabel(habit.weekdays),
    };
  }
}
