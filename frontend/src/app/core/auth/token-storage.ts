import { Injectable } from '@angular/core';

const TOKEN_KEY = 'trilha.token';

/**
 * Guarda o token Sanctum no localStorage para a sessão sobreviver ao recarregar a página (C-03).
 * Risco conhecido: um XSS consegue ler o token. Mitigações: lint contra innerHTML e
 * bypassSecurityTrust*, CSP e expiração de 7 dias.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorage {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
  }
}
