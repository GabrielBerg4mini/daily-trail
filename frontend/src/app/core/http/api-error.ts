import { HttpErrorResponse } from '@angular/common/http';

import type { ApiError } from '../../shared/models/api.types';

/**
 * Devolve o corpo de erro padrão do contrato (`{ message, code, errors? }`) ou `null` se a
 * resposta não seguir o formato (ex.: erro de rede, página de erro do nginx).
 */
export function parseApiError(error: HttpErrorResponse): ApiError | null {
  const body: unknown = error.error;

  if (
    typeof body === 'object' &&
    body !== null &&
    typeof (body as Record<string, unknown>)['code'] === 'string' &&
    typeof (body as Record<string, unknown>)['message'] === 'string'
  ) {
    return body as ApiError;
  }

  return null;
}

/** Segundos de espera indicados pelo cabeçalho `Retry-After` (429), ou `null` se ausente/inválido. */
export function retryAfterSeconds(error: HttpErrorResponse): number | null {
  const seconds = Number.parseInt(error.headers.get('Retry-After') ?? '', 10);

  return Number.isFinite(seconds) && seconds >= 1 ? seconds : null;
}
