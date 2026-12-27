import { createActionGroup, emptyProps, props } from '@ngrx/store';

import type { AuthFailure, Credentials, Registration, Session } from '../data-access/auth.models';

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    Login: props<{ credentials: Credentials }>(),
    'Login Success': props<{ session: Session }>(),
    'Login Failure': props<{ failure: AuthFailure }>(),

    Register: props<{ registration: Registration }>(),
    'Register Success': props<{ session: Session }>(),
    'Register Failure': props<{ failure: AuthFailure }>(),

    'Restore Session': emptyProps(),
    'Restore Session Success': props<{ session: Session }>(),
    'Restore Session Failure': emptyProps(),

    Logout: emptyProps(),
    'Logged Out': emptyProps(),

    /** The API answered 401 (token missing, revoked or older than 7 days). */
    'Session Expired': emptyProps(),

    'Clear Error': emptyProps(),
  },
});
