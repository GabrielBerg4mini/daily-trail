import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { TokenStorage } from '../auth/token-storage';
import { NotificationService } from '../notifications/notification.service';
import { parseApiError, retryAfterSeconds } from './api-error';
import { API_BASE_URL } from './api-base-url.token';
import { isApiUrl } from './is-api-url';

/**
 * Trata os erros da API em um lugar só (doc 04, seção 4). O erro é sempre repassado ao chamador,
 * para o NgRx reverter a atualização otimista e os formulários mostrarem os erros de campo.
 *
 * Decide pelo `code` do contrato, nunca pelo texto da `message` (RNF-05).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const baseUrl = inject(API_BASE_URL);
  const tokens = inject(TokenStorage);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiUrl(req.url, baseUrl)) {
        const code = parseApiError(error)?.code;

        if (code === 'UNAUTHENTICATED' || error.status === 401) {
          tokens.clear();
          notifications.error('Sua sessão expirou. Entre novamente.');
          void router.navigateByUrl('/entrar');
        } else if (code === 'TOO_MANY_REQUESTS' || error.status === 429) {
          notifications.error(tooManyRequestsMessage(retryAfterSeconds(error)));
        } else if (error.status === 0) {
          notifications.error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
        } else if (error.status >= 500) {
          notifications.error('Algo deu errado no servidor. Tente novamente em instantes.');
        }
        // 422 (campos) e demais erros de regra: a tela decide o que mostrar.
      }

      return throwError(() => error);
    }),
  );
};

function tooManyRequestsMessage(seconds: number | null): string {
  if (seconds === null) {
    return 'Muitas tentativas. Tente de novo em instantes.';
  }

  return `Muitas tentativas. Tente de novo em ${seconds} ${seconds === 1 ? 'segundo' : 'segundos'}.`;
}
