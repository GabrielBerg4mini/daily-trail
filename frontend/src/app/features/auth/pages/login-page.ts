import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';

import { Button } from '../../../shared/ui/button/button';
import { TextField } from '../../../shared/ui/text-field/text-field';
import { AuthCard } from '../components/auth-card';
import { AuthActions } from '../store/auth.actions';
import { selectAuthError, selectIsLoading } from '../store/auth.selectors';
import { maxBytes } from './auth-validators';
import { retryCountdown } from './retry-countdown';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, TextField, Button, AuthCard],
  templateUrl: './login-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage implements OnInit {
  private readonly store = inject(Store);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, maxBytes(72)],
    }),
  });

  protected readonly submitted = signal(false);
  protected readonly loading = this.store.selectSignal(selectIsLoading);
  private readonly failure = this.store.selectSignal(selectAuthError);
  protected readonly waitSeconds = retryCountdown(this.failure);

  /** Our own text per `code`; the server `message` is never rendered. Wrong credentials never say which field. */
  protected readonly errorMessage = computed(() => {
    switch (this.failure()?.code) {
      case 'INVALID_CREDENTIALS':
        return 'Incorrect e-mail or password.';
      case 'VALIDATION_ERROR':
        return 'Check the fields and try again.';
      default:
        return null; // 429 shows the countdown on the button; network and 5xx errors already show a toast.
    }
  });

  protected readonly buttonLabel = computed(() =>
    this.waitSeconds() > 0 ? `Try again in ${this.waitSeconds()} s` : 'Sign in',
  );

  ngOnInit(): void {
    // A failure left by the register page must not show up here.
    this.store.dispatch(AuthActions.clearError());
  }

  protected emailError(): string | null {
    const control = this.form.controls.email;
    if (!this.visible(control)) return null;

    return control.hasError('required') ? 'Enter your e-mail.' : 'Enter a valid e-mail.';
  }

  protected passwordError(): string | null {
    const control = this.form.controls.password;
    if (!this.visible(control)) return null;

    return control.hasError('required') ? 'Enter your password.' : 'Use at most 72 bytes.';
  }

  protected submit(): void {
    this.submitted.set(true);

    if (this.form.invalid || this.waitSeconds() > 0) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.store.dispatch(AuthActions.login({ credentials: { email: email.trim(), password } }));
  }

  private visible(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }
}
