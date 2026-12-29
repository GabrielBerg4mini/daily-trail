import { Router } from '@angular/router';

import { safeReturnUrl } from './safe-return-url';

/**
 * The login URL that sends the person back to `destination` after signing in again (RF-04).
 * A destination that is not a plain in-app path (or is the login/register page itself) is not
 * remembered: it would be refused by `safeReturnUrl` anyway, and the redirect would be pointless.
 */
export function loginUrlFor(destination: string): string {
  const returnable = destination !== '' && safeReturnUrl(destination) === destination;

  return returnable ? `/login?returnUrl=${encodeURIComponent(destination)}` : '/login';
}

/**
 * Where the person is, or is heading to. While the router is still navigating (for instance, the
 * page was opened with an old token), `router.url` is the previous page, so the pending target wins.
 */
export function currentDestination(router: Router): string {
  const navigation = router.currentNavigation();

  return navigation
    ? router.serializeUrl(navigation.finalUrl ?? navigation.extractedUrl)
    : router.url;
}
