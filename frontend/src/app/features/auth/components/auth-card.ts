import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Centered card (~420 px) shared by the login and register pages. Presentational. */
@Component({
  selector: 'app-auth-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-card.html',
})
export class AuthCard {
  readonly heading = input.required<string>();
  readonly subheading = input('');
}
