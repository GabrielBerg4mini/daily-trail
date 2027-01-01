import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Action, ActionsSubject, provideState, provideStore, Store } from '@ngrx/store';
import { vi } from 'vitest';

import type { AuthFailure } from '../data-access/auth.models';
import { AuthActions } from '../store/auth.actions';
import { AUTH_FEATURE_KEY, authReducer } from '../store/auth.reducer';
import { RegisterPage } from './register-page';

const failure = (over: Partial<AuthFailure>): AuthFailure => ({
  code: 'VALIDATION_ERROR',
  message: 'Invalid.',
  fieldErrors: {},
  retryAfterSeconds: null,
  status: null,
  ...over,
});

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;
  let store: Store<object>;
  const dispatched: Action[] = [];
  let root: HTMLElement;

  const input = (autocomplete: string) =>
    root.querySelector<HTMLInputElement>(`input[autocomplete="${autocomplete}"]`)!;
  const name = () => input('name');
  const email = () => input('email');
  const password = () => input('new-password');
  const confirmation = () =>
    root.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]')[1]!;
  const submitButton = () => root.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const type = (el: HTMLInputElement, value: string) => {
    el.value = value;
    el.dispatchEvent(new Event('input'));
  };
  const submit = () => {
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const fillValid = () => {
    type(name(), 'Ana Souza');
    type(email(), 'ana@example.com');
    type(password(), 'correct-horse');
    type(confirmation(), 'correct-horse');
  };
  const registerCalls = () => dispatched.filter((a) => a.type === AuthActions.register.type);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore(), provideState(AUTH_FEATURE_KEY, authReducer)],
    });
    store = TestBed.inject(Store) as Store<object>;
    dispatched.length = 0;
    TestBed.inject(ActionsSubject).subscribe((action) => dispatched.push(action));
    fixture = TestBed.createComponent(RegisterPage);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('has the four fields, a Create account button and a link to sign in', () => {
    expect(root.querySelector('h1')?.textContent).toContain('Create account');
    expect(name()).toBeTruthy();
    expect(email()).toBeTruthy();
    expect(root.querySelectorAll('input[autocomplete="new-password"]')).toHaveLength(2);
    expect(submitButton().textContent).toContain('Create account');
    expect(root.querySelector('a[href="/login"]')).toBeTruthy();
  });

  it('does not ask for the time zone: it is detected', () => {
    expect(root.textContent?.toLowerCase()).not.toContain('time zone');
  });

  it('on an empty submit shows what is missing and sends nothing', () => {
    submit();

    expect(root.textContent).toContain('Enter your name.');
    expect(root.textContent).toContain('Enter your e-mail.');
    expect(root.textContent).toContain('Choose a password.');
    expect(root.textContent).toContain('Repeat the password.');
    expect(registerCalls()).toHaveLength(0);
  });

  it('asks for at least 8 characters', () => {
    type(password(), 'short');
    password().dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(root.textContent).toContain('Use at least 8 characters.');
  });

  it('refuses a password over 72 bytes, with the reason', () => {
    type(password(), 'é'.repeat(37));
    password().dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(root.textContent).toContain('Use at most 72 bytes');
  });

  it('shows "passwords do not match" on the confirmation', () => {
    type(password(), 'correct-horse');
    type(confirmation(), 'correct-hors');
    confirmation().dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(root.textContent).toContain('The passwords do not match.');
  });

  it('sends the registration with the detected time zone when the form is valid', () => {
    fillValid();
    submit();

    expect(registerCalls()).toEqual([
      AuthActions.register({
        registration: {
          name: 'Ana Souza',
          email: 'ana@example.com',
          password: 'correct-horse',
          passwordConfirmation: 'correct-horse',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
      }),
    ]);
  });

  it('puts the 422 field errors under the matching fields, even snake_case ones', () => {
    store.dispatch(
      AuthActions.registerFailure({
        failure: failure({
          fieldErrors: {
            email: ['This email is already in use.'],
            password_confirmation: ['The password confirmation does not match.'],
          },
        }),
      }),
    );
    fixture.detectChanges();

    expect(root.textContent).toContain('This email is already in use.');
    expect(root.textContent).toContain('The password confirmation does not match.');
    expect(email().getAttribute('aria-invalid')).toBe('true');
  });

  it('removes the server error from a field once the person edits it', () => {
    store.dispatch(
      AuthActions.registerFailure({
        failure: failure({ fieldErrors: { email: ['This email is already in use.'] } }),
      }),
    );
    fixture.detectChanges();

    type(email(), 'other@example.com');
    fixture.detectChanges();

    expect(root.textContent).not.toContain('This email is already in use.');
  });

  it('429: disables the button and counts down', () => {
    vi.useFakeTimers();
    try {
      store.dispatch(
        AuthActions.registerFailure({
          failure: failure({ code: 'TOO_MANY_REQUESTS', retryAfterSeconds: 5 }),
        }),
      );
      fixture.detectChanges();

      expect(submitButton().disabled).toBe(true);
      expect(submitButton().textContent).toContain('Try again in 5 s');
    } finally {
      vi.useRealTimers();
    }
  });
});
