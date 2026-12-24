import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';

/** From this many days on the badge is a milestone and gets a stronger look (RN of the streak copy). */
const MILESTONE_DAYS = 7;

/** Consecutive-days badge. The server computes the streak; this only shows it. */
@Component({
  selector: 'app-streak-badge',
  templateUrl: './streak-badge.html',
  styleUrl: './streak-badge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class StreakBadge {
  readonly days = input.required<number>();

  // Never trust the input: a negative or fractional count would print nonsense.
  protected readonly count = computed(() => Math.max(0, Math.floor(this.days())));
  protected readonly text = computed(
    () => `${this.count()} ${this.count() === 1 ? 'day' : 'days'}`,
  );

  protected readonly classes = computed(() => {
    const classes = [
      'streak-badge',
      this.count() > 0 ? 'streak-badge--active' : 'streak-badge--none',
    ];
    if (this.count() >= MILESTONE_DAYS) classes.push('streak-badge--milestone');
    return classes.join(' ');
  });
}
