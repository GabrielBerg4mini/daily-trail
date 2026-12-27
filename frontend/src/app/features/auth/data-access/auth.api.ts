import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import type { AuthUser, Credentials, Registration, Session } from './auth.models';
import { toLoginRequest, toRegisterRequest, toSession, toUser } from './auth.mappers';

/** The only place of the auth feature that talks HTTP (ADR-0014). Responses are `unknown` until mapped. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  login(credentials: Credentials): Observable<Session> {
    return this.http
      .post<unknown>(`${this.baseUrl}/auth/login`, toLoginRequest(credentials))
      .pipe(map(toSession));
  }

  register(registration: Registration): Observable<Session> {
    return this.http
      .post<unknown>(`${this.baseUrl}/auth/register`, toRegisterRequest(registration))
      .pipe(map(toSession));
  }

  me(): Observable<AuthUser> {
    return this.http
      .get<unknown>(`${this.baseUrl}/auth/me`)
      .pipe(map((body) => toUser(isDataEnvelope(body) ? body['data'] : null)));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/auth/logout`, null);
  }
}

function isDataEnvelope(body: unknown): body is Record<string, unknown> {
  return typeof body === 'object' && body !== null && 'data' in body;
}
