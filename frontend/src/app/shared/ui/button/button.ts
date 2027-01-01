import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

/**
 * Design system button. Used as an attribute on a native `<button>`, so the browser keeps
 * the semantics (focus, Enter/Space, forms): `<button app-button variant="primary">Save</button>`.
 * It also styles a link that navigates (`<a app-button routerLink="/habits/new">`): same look, and the
 * element stays a link (no button `type`, no `disabled`).
 */
@Component({
  selector: 'button[app-button], a[app-button]',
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
    '[attr.type]': 'isLink ? null : type()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    // While loading the button is really disabled, which blocks a double submit.
    '[attr.disabled]': '!isLink && (disabled() || loading()) ? "" : null',
  },
})
export class Button {
  protected readonly isLink =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';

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
