import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { HabitsApi } from './habits.api';
import type { Habit, HabitDraft } from './habits.models';

const API = 'http://api.test/api';
const DTO = {
  id: 1,
  name: 'Drink water',
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2, 3],
  archived_at: null,
  created_at: '2026-12-29T10:00:00+00:00',
};
const HABIT: Habit = {
  id: 1,
  name: 'Drink water',
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2, 3],
  archivedAt: null,
  createdAt: '2026-12-29T10:00:00+00:00',
};
const DRAFT: HabitDraft = {
  name: 'Drink water',
  color: 'teal',
  icon: 'water',
  weekdays: [1, 2, 3],
};

describe('HabitsApi', () => {
  let api: HabitsApi;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    api = TestBed.inject(HabitsApi);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('lists the active habits with GET /habits (no query)', () => {
    let habits: Habit[] = [];
    api.list(false).subscribe((h) => (habits = h));

    const request = controller.expectOne(`${API}/habits`);
    expect(request.request.method).toBe('GET');
    request.flush({ data: [DTO] });

    expect(habits).toEqual([HABIT]);
  });

  it('lists the archived ones with ?archived=true', () => {
    api.list(true).subscribe();

    const request = controller.expectOne(`${API}/habits?archived=true`);
    expect(request.request.method).toBe('GET');
    request.flush({ data: [] });
  });

  it('creates with POST /habits and returns the mapped habit', () => {
    let created: Habit | undefined;
    api.create(DRAFT).subscribe((h) => (created = h));

    const request = controller.expectOne(`${API}/habits`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(DRAFT);
    request.flush({ data: DTO }, { status: 201, statusText: 'Created' });

    expect(created).toEqual(HABIT);
  });

  it('updates with PUT /habits/{id}', () => {
    let updated: Habit | undefined;
    api.update(1, { ...DRAFT, name: 'Run' }).subscribe((h) => (updated = h));

    const request = controller.expectOne(`${API}/habits/1`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toMatchObject({ name: 'Run' });
    request.flush({ data: { ...DTO, name: 'Run' } });

    expect(updated?.name).toBe('Run');
  });

  it.each([
    ['archive', 'archive'],
    ['unarchive', 'unarchive'],
  ] as const)('%s with PATCH /habits/{id}/%s', (method, path) => {
    let habit: Habit | undefined;
    api[method](1).subscribe((h) => (habit = h));

    const request = controller.expectOne(`${API}/habits/1/${path}`);
    expect(request.request.method).toBe('PATCH');
    request.flush({
      data: { ...DTO, archived_at: method === 'archive' ? '2026-12-30T08:00:00+00:00' : null },
    });

    expect(habit?.archivedAt).toBe(method === 'archive' ? '2026-12-30T08:00:00+00:00' : null);
  });

  it('deletes with DELETE /habits/{id}', () => {
    let done = false;
    api.remove(1).subscribe({ complete: () => (done = true) });

    const request = controller.expectOne(`${API}/habits/1`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(done).toBe(true);
  });

  it('errors when the server answers with something that is not a habit', () => {
    let failed = false;
    api.create(DRAFT).subscribe({ error: () => (failed = true) });

    controller.expectOne(`${API}/habits`).flush({ data: { id: 'x' } });

    expect(failed).toBe(true);
  });
});
