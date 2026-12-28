import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter, map, switchMap, take } from 'rxjs';

import {
  selectIsAuthenticated,
  selectIsSessionReady,
} from '../../features/auth/store/auth.selectors';
import { safeReturnUrl } from './safe-return-url';

/** Waits until the app knows whether the stored session is valid, then tells if the user is signed in. */
function isSignedIn() {
  const store = inject(Store);

  return store.select(selectIsSessionReady).pipe(
    filter((ready) => ready),
    take(1),
    switchMap(() => store.select(selectIsAuthenticated)),
    take(1),
  );
}

/** Private pages (RF-04): anonymous users go to /login and come back to where they were going. */
export const authGuard: CanActivateFn = (_route, state) => {
  const router = inject(Router);

  return isSignedIn().pipe(
    map(
      (signedIn) =>
        signedIn || router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } }),
    ),
  );
};

/** Login and register: a signed-in user has nothing to do there. */
export const guestGuard: CanActivateFn = (route) => {
  const router = inject(Router);

  return isSignedIn().pipe(
    map(
      (signedIn) =>
        signedIn === false || router.parseUrl(safeReturnUrl(route.queryParams['returnUrl'])),
    ),
  );
};
