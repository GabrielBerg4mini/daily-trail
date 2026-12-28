import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  OnInit,
  signal,
  untracked,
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
import type { AuthFailure } from '../data-access/auth.models';
import { AuthActions } from '../store/auth.actions';
import { selectAuthError, selectIsLoading } from '../store/auth.selectors';
import { maxBytes, passwordsMatch } from './auth-validators';
import { retryCountdown } from './retry-countdown';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, TextField, Button, AuthCard],
  templateUrl: './register-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterPage implements OnInit {
  private readonly store = inject(Store);

  protected readonly form = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2), Validators.maxLength(100)],
      }),
      email: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.email],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8), maxBytes(72)],
      }),
      passwordConfirmation: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: [passwordsMatch] },
  );

  protected readonly submitted = signal(false);
  protected readonly loading = this.store.selectSignal(selectIsLoading);
  private readonly failure = this.store.selectSignal(selectAuthError);
  protected readonly waitSeconds = retryCountdown(this.failure);

  protected readonly buttonLabel = computed(() =>
    this.waitSeconds() > 0 ? `Try again in ${this.waitSeconds()} s` : 'Create account',
  );

  /** API field name (snake_case) to form control (ADR-0014: the mapper of names lives next to the boundary). */
  private readonly controlsByApiField: Record<string, AbstractControl | undefined> = {
    name: this.form.controls.name,
    email: this.form.controls.email,
    password: this.form.controls.password,
    password_confirmation: this.form.controls.passwordConfirmation,
    passwordConfirmation: this.form.controls.passwordConfirmation,
  };

  constructor() {
    effect(() => {
      const failure = this.failure();
      untracked(() => this.showServerErrors(failure));
    });
  }

  ngOnInit(): void {
    // A failure left by the login page must not show up here.
    this.store.dispatch(AuthActions.clearError());
  }

  protected nameError(): string | null {
    const control = this.form.controls.name;
    if (!this.visible(control)) return null;

    return (
      this.serverError(control) ??
      (control.hasError('required') ? 'Enter your name.' : 'Use between 2 and 100 characters.')
    );
  }

  protected emailError(): string | null {
    const control = this.form.controls.email;
    if (!this.visible(control)) return null;

    return (
      this.serverError(control) ??
      (control.hasError('required') ? 'Enter your e-mail.' : 'Enter a valid e-mail.')
    );
  }

  protected passwordError(): string | null {
    const control = this.form.controls.password;
    if (!this.visible(control)) return null;

    if (control.hasError('required')) return 'Choose a password.';
    if (control.hasError('minlength')) return 'Use at least 8 characters.';
    if (control.hasError('maxBytes')) {
      return 'Use at most 72 bytes (accented characters count as 2 or more).';
    }
    return this.serverError(control);
  }

  protected confirmationError(): string | null {
    const control = this.form.controls.passwordConfirmation;
    const shown = control.touched || this.submitted();
    if (!shown) return null;

    if (control.hasError('required')) return 'Repeat the password.';
    if (this.form.hasError('passwordsMismatch')) return 'The passwords do not match.';
    return this.serverError(control);
  }

  protected submit(): void {
    this.submitted.set(true);

    if (this.form.invalid || this.waitSeconds() > 0) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.store.dispatch(
      AuthActions.register({
        registration: {
          name: value.name.trim(),
          email: value.email.trim(),
          password: value.password,
          passwordConfirmation: value.passwordConfirmation,
          // Detected in the background, there is no field for it (RF-05, ADR-0007).
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      }),
    );
  }

  private showServerErrors(failure: AuthFailure | null): void {
    if (!failure) return;

    for (const [field, messages] of Object.entries(failure.fieldErrors)) {
      const control = this.controlsByApiField[field];
      if (control) {
        // Angular drops this error by itself as soon as the person edits the field.
        control.setErrors({ server: messages[0] ?? 'This value is not valid.' });
        control.markAsTouched();
      }
    }
  }

  private serverError(control: AbstractControl): string | null {
    const message: unknown = control.errors?.['server'];
    return typeof message === 'string' ? message : null;
  }

  private visible(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }
}
