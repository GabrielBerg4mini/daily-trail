import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';

/**
 * One number of the stats screen (label + value). `null` means "no data" (a dash), which is not
 * the same as 0. While `loading` it keeps its size so the page does not jump.
 */
@Component({
  selector: 'app-stat-card',
  templateUrl: './stat-card.html',
  styleUrl: './stat-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input<string | number | null>(null);
  readonly loading = input(false, { transform: booleanAttribute });

  protected readonly empty = computed(() => this.value() === null);

  protected readonly classes = computed(() => {
    const classes = ['stat-card'];
    if (this.loading()) classes.push('stat-card--loading');
    else if (this.empty()) classes.push('stat-card--empty');
    return classes.join(' ');
  });
}
