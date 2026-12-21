import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';

export type IconButtonSize = 'sm' | 'md';

/**
 * Button that shows only an icon. Without visible text, the accessible name comes from the
 * required `label`: `<button app-icon-button label="Delete habit"><svg>...</svg></button>`.
 */
@Component({
  selector: 'button[app-icon-button]',
  template: '<ng-content />',
  styleUrl: './icon-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The host IS the native button, so emulated encapsulation would not reach it (it only styles
  // elements inside the template). The BEM prefix (btn / icon-btn) is what isolates the styles.
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'icon-btn',
    '[class]': 'modifiers()',
    type: 'button',
    '[attr.aria-label]': 'label()',
    '[disabled]': 'disabled()',
  },
})
export class IconButton {
  readonly label = input.required<string>();
  readonly size = input<IconButtonSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly modifiers = computed(() => `icon-btn--${this.size()}`);
}
