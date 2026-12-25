import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/** "Nothing here yet" with a way forward. The call to action is projected: `<button app-button>`. */
@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.html',
  styleUrl: './empty-state.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
}
