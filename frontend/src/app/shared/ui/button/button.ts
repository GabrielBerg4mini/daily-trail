import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

/**
 * Design system button. Used as an attribute on a native `<button>`, so the browser keeps
 * the semantics (focus, Enter/Space, forms): `<button app-button variant="primary">Save</button>`.
 */
@Component({
  selector: 'button[app-button]',
  templateUrl: './button.html',
  styleUrl: './button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The host IS the native button, so emulated encapsulation would not reach it (it only styles
  // elements inside the template). The BEM prefix (btn / icon-btn) is what isolates the styles.
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'btn',
    '[class]': 'modifiers()',
    // `button` by default: inside a form it must not submit by accident.
    '[attr.type]': 'type()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    // While loading the button is really disabled, which blocks a double submit.
    '[disabled]': 'disabled() || loading()',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  protected readonly modifiers = computed(() => {
    const classes = [`btn--${this.variant()}`, `btn--${this.size()}`];
    if (this.loading()) classes.push('btn--loading');
    return classes.join(' ');
  });
}
