import { Injectable } from '@angular/core';

const TOKEN_KEY = 'trilha.token';

/**
 * Stores the Sanctum token in localStorage so the session survives a page reload (C-03).
 * Known risk: an XSS can read the token. Mitigations: lint rules against innerHTML and
 * bypassSecurityTrust*, CSP and a 7-day expiry.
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
