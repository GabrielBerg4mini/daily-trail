import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { toHabitInput, toHabitList, toHabitResponse } from './habits.mappers';
import type { Habit, HabitDraft } from './habits.models';

/** The only place of the habits feature that talks HTTP (ADR-0014). Responses are `unknown` until mapped. */
@Injectable({ providedIn: 'root' })
export class HabitsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Active habits by default; `archived: true` returns only the archived ones. */
  list(archived: boolean): Observable<Habit[]> {
    const params = archived ? new HttpParams().set('archived', 'true') : undefined;

    return this.http.get<unknown>(`${this.baseUrl}/habits`, { params }).pipe(map(toHabitList));
  }

  create(draft: HabitDraft): Observable<Habit> {
    return this.http
      .post<unknown>(`${this.baseUrl}/habits`, toHabitInput(draft))
      .pipe(map(toHabitResponse));
  }

  update(id: number, draft: HabitDraft): Observable<Habit> {
    return this.http
      .put<unknown>(`${this.baseUrl}/habits/${id}`, toHabitInput(draft))
      .pipe(map(toHabitResponse));
  }

  archive(id: number): Observable<Habit> {
    return this.http
      .patch<unknown>(`${this.baseUrl}/habits/${id}/archive`, null)
      .pipe(map(toHabitResponse));
  }

  unarchive(id: number): Observable<Habit> {
    return this.http
      .patch<unknown>(`${this.baseUrl}/habits/${id}/unarchive`, null)
      .pipe(map(toHabitResponse));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/habits/${id}`);
  }
}
