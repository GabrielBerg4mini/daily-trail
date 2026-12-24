import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';

export type ProgressRingSize = 'sm' | 'md' | 'lg';

// Circle drawn in a 100x100 box: radius 44 + stroke 10 fits inside with a 1 px margin.
const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Daily progress as a ring. Presentational: it receives the counts, the page computes them.
 * The arc animates through a CSS transition on `stroke-dashoffset` using `--motion-base`,
 * which the tokens set to 0 ms under `prefers-reduced-motion`.
 */
@Component({
  selector: 'app-progress-ring',
  templateUrl: './progress-ring.html',
  styleUrl: './progress-ring.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class ProgressRing {
  readonly done = input.required<number>();
  readonly total = input.required<number>();
  readonly size = input<ProgressRingSize>('md');

  protected readonly radius = RADIUS;
  protected readonly circumference = CIRCUMFERENCE;

  // Never trust the inputs: more done than total, or negatives, must not break the drawing.
  protected readonly max = computed(() => Math.max(0, this.total()));
  protected readonly value = computed(() => Math.min(this.max(), Math.max(0, this.done())));
  protected readonly fraction = computed(() => (this.max() === 0 ? 0 : this.value() / this.max()));
  protected readonly offset = computed(() => CIRCUMFERENCE * (1 - this.fraction()));

  protected readonly complete = computed(() => this.max() > 0 && this.value() === this.max());

  protected readonly valueText = computed(
    () => `${this.value()} of ${this.max()} ${this.max() === 1 ? 'habit' : 'habits'} done`,
  );

  protected readonly classes = computed(() => {
    const classes = ['progress-ring', `progress-ring--${this.size()}`];
    if (this.complete()) classes.push('progress-ring--complete');
    return classes.join(' ');
  });
}
