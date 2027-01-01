import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Action, ActionsSubject, provideState, provideStore, Store } from '@ngrx/store';

import { AuthActions } from '../../auth/store/auth.actions';
import { AUTH_FEATURE_KEY, authReducer } from '../../auth/store/auth.reducer';
import { TodayPage } from './today-page';

describe('TodayPage (placeholder until T-045)', () => {
  const dispatched: Action[] = [];

  function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideStore(), provideState(AUTH_FEATURE_KEY, authReducer)],
    });
    dispatched.length = 0;
    TestBed.inject(ActionsSubject).subscribe((action) => dispatched.push(action));
    TestBed.inject(Store).dispatch(
      AuthActions.loginSuccess({
        session: {
          token: '1|abc',
          user: { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' },
        },
      }),
    );
    const fixture = TestBed.createComponent(TodayPage);
    fixture.detectChanges();
    return fixture;
  }

  it('greets the signed-in user by name', () => {
    expect((render().nativeElement as HTMLElement).textContent).toContain('Hello, Ana');
  });

  it('links to the habits page', () => {
    const link = (render().nativeElement as HTMLElement).querySelector('a[href="/habits"]');

    expect(link?.textContent).toContain('Manage habits');
  });

  it('signs out when the button is clicked', () => {
    const fixture = render();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();

    expect(dispatched).toContainEqual(AuthActions.logout());
  });
});
