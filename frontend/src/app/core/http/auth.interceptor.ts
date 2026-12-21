import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { TokenStorage } from '../auth/token-storage';
import { API_BASE_URL } from './api-base-url.token';
import { isApiUrl } from './is-api-url';

/** Anexa `Authorization: Bearer <token>` às chamadas da nossa API, e só a elas. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(TokenStorage).get();

  if (!token || !isApiUrl(req.url, inject(API_BASE_URL))) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
