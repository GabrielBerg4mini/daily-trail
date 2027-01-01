import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Action, ActionsSubject, provideState, provideStore, Store } from '@ngrx/store';
import { vi } from 'vitest';

import type { AuthFailure } from '../data-access/auth.models';
import { AuthActions } from '../store/auth.actions';
import { AUTH_FEATURE_KEY, authReducer } from '../store/auth.reducer';
import { LoginPage } from './login-page';

const failure = (over: Partial<AuthFailure>): AuthFailure => ({
  code: 'INVALID_CREDENTIALS',
  message: 'Invalid credentials.',
  fieldErrors: {},
  retryAfterSeconds: null,
  status: null,
  ...over,
});

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let store: Store<object>;
  const dispatched: Action[] = [];
  let root: HTMLElement;

  const email = () => root.querySelector<HTMLInputElement>('input[type="email"]')!;
  const password = () =>
    root.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')!;
  const submitButton = () => root.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const type = (input: HTMLInputElement, value: string) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = () => {
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  const loginCalls = () => dispatched.filter((a) => a.type === AuthActions.login.type);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore(), provideState(AUTH_FEATURE_KEY, authReducer)],
    });
    store = TestBed.inject(Store) as Store<object>;
    dispatched.length = 0;
    TestBed.inject(ActionsSubject).subscribe((action) => dispatched.push(action));
    fixture = TestBed.createComponent(LoginPage);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  it('has e-mail, password, a Sign in button and a link to the register page', () => {
    expect(root.querySelector('h1')?.textContent).toContain('Sign in');
    expect(email()).toBeTruthy();
    expect(password()).toBeTruthy();
    expect(submitButton().textContent).toContain('Sign in');
    expect(root.querySelector('a[href="/register"]')).toBeTruthy();
  });

  it('forgets a failure left from the other auth page', () => {
    expect(dispatched).toContainEqual(AuthActions.clearError());
  });

  it('does not show errors before the person interacts', () => {
    expect(root.querySelector('[role="alert"]')).toBeNull();
    expect(root.textContent).not.toContain('required');
  });

  it('on an empty submit shows what is missing and sends nothing', () => {
    submit();

    expect(root.textContent).toContain('Enter your e-mail.');
    expect(root.textContent).toContain('Enter your password.');
    expect(loginCalls()).toHaveLength(0);
  });

  it('rejects a malformed e-mail on the client', () => {
    type(email(), 'not-an-email');
    type(password(), 'x');
    submit();

    expect(root.textContent).toContain('Enter a valid e-mail.');
    expect(loginCalls()).toHaveLength(0);
  });

  it('sends the credentials (e-mail trimmed) when the form is valid', () => {
    type(email(), '  ana@example.com ');
    type(password(), 'correct-horse');
    submit();

    expect(loginCalls()).toEqual([
      AuthActions.login({ credentials: { email: 'ana@example.com', password: 'correct-horse' } }),
    ]);
  });

  it('shows the button as busy while the request is in flight', () => {
    store.dispatch(AuthActions.login({ credentials: { email: 'a@b.com', password: 'x' } }));
    fixture.detectChanges();

    expect(submitButton().disabled).toBe(true);
    expect(submitButton().getAttribute('aria-busy')).toBe('true');
  });

  it('wrong credentials: one generic message that does not say which field is wrong', () => {
    store.dispatch(AuthActions.loginFailure({ failure: failure({}) }));
    fixture.detectChanges();

    const alert = root.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Incorrect e-mail or password.');
    expect(root.querySelector('.field--error')).toBeNull();
  });

  it('does not render the server message, only its own text for the code', () => {
    store.dispatch(
      AuthActions.loginFailure({ failure: failure({ message: '<img src=x onerror=alert(1)>' }) }),
    );
    fixture.detectChanges();

    expect(root.querySelector('img[src="x"]')).toBeNull();
    expect(root.textContent).not.toContain('onerror');
  });

  it('429: disables the button and counts down the wait, then enables it again', () => {
    vi.useFakeTimers();
    try {
      store.dispatch(
        AuthActions.loginFailure({
          failure: failure({ code: 'TOO_MANY_REQUESTS', retryAfterSeconds: 2 }),
        }),
      );
      fixture.detectChanges();

      expect(submitButton().disabled).toBe(true);
      expect(submitButton().textContent).toContain('Try again in 2 s');

      vi.advanceTimersByTime(2000);
      fixture.detectChanges();

      expect(submitButton().disabled).toBe(false);
      expect(submitButton().textContent).toContain('Sign in');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not send while the 429 wait is running, even by pressing Enter', () => {
    vi.useFakeTimers();
    try {
      store.dispatch(
        AuthActions.loginFailure({
          failure: failure({ code: 'TOO_MANY_REQUESTS', retryAfterSeconds: 30 }),
        }),
      );
      fixture.detectChanges();
      type(email(), 'ana@example.com');
      type(password(), 'correct-horse');

      submit();

      expect(loginCalls()).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
