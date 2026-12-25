import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';

export type SkeletonVariant = 'line' | 'card';

/**
 * Placeholder while data loads. Purely decorative (`aria-hidden`): the page that owns the
 * loading state announces it (`aria-busy`), not each gray block.
 */
@Component({
  selector: 'app-skeleton',
  template: `<span [class]="classes()" aria-hidden="true"></span>`,
  styleUrl: './skeleton.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: block' },
})
export class Skeleton {
  readonly variant = input<SkeletonVariant>('line');

  protected readonly classes = computed(() => `skeleton skeleton--${this.variant()}`);
}
