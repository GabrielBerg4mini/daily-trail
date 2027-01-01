import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState, provideStore, Store } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { API_BASE_URL } from './core/http/api-base-url.token';
import { authInterceptor } from './core/http/auth.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';
import { maskSecrets } from './core/store/mask-secrets';
import { AuthEffects } from './features/auth/store/auth.effects';
import { AuthActions } from './features/auth/store/auth.actions';
import { AUTH_FEATURE_KEY, authReducer } from './features/auth/store/auth.reducer';
import { HabitsEffects } from './features/habits/store/habits.effects';
import { HABITS_FEATURE_KEY, habitsReducer } from './features/habits/store/habits.reducer';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Order matters: auth attaches the token on the way out; error handles the response on the way back.
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
    { provide: API_BASE_URL, useValue: environment.apiUrl },
    // NgRx: slices (auth, habits, logs) are added per feature, with provideState/provideEffects.
    provideStore(),
    provideState(AUTH_FEATURE_KEY, authReducer),
    provideState(HABITS_FEATURE_KEY, habitsReducer),
    provideEffects(AuthEffects, HabitsEffects),
    // On every startup, find out whether the stored token still belongs to a valid session.
    provideAppInitializer(() => {
      inject(Store).dispatch(AuthActions.restoreSession());
    }),
    provideStoreDevtools({
      maxAge: 25,
      logOnly: !isDevMode(),
      // The DevTools records every action and state: never let it see passwords or the token.
      actionSanitizer: <A>(action: A): A => maskSecrets(action) as A,
      stateSanitizer: <S>(state: S): S => maskSecrets(state) as S,
    }),
  ],
};
