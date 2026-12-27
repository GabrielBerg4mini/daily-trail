import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { AuthApi } from './auth.api';

const API = 'http://api.test/api';
const USER = { id: 7, name: 'Ana', email: 'ana@example.com', timezone: 'America/Sao_Paulo' };

describe('AuthApi', () => {
  let api: AuthApi;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    api = TestBed.inject(AuthApi);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('posts the credentials to /auth/login and returns a session', () => {
    let session;
    api
      .login({ email: 'ana@example.com', password: 'correct-horse' })
      .subscribe((s) => (session = s));

    const request = controller.expectOne(`${API}/auth/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ email: 'ana@example.com', password: 'correct-horse' });
    request.flush({ token: '1|abc', data: USER });

    expect(session).toEqual({ token: '1|abc', user: USER });
  });

  it('posts the snake_case registration to /auth/register', () => {
    let session;
    api
      .register({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'correct-horse',
        passwordConfirmation: 'correct-horse',
        timezone: 'America/Sao_Paulo',
      })
      .subscribe((s) => (session = s));

    const request = controller.expectOne(`${API}/auth/register`);
    expect(request.request.body).toMatchObject({ password_confirmation: 'correct-horse' });
    request.flush({ token: '2|def', data: USER }, { status: 201, statusText: 'Created' });

    expect(session).toEqual({ token: '2|def', user: USER });
  });

  it('errors when the server answers with something that is not a session', () => {
    let failed = false;
    api.login({ email: 'a@b.com', password: 'x' }).subscribe({ error: () => (failed = true) });

    controller.expectOne(`${API}/auth/login`).flush({ unexpected: true });

    expect(failed).toBe(true);
  });

  it('reads the current user from GET /auth/me', () => {
    let user;
    api.me().subscribe((u) => (user = u));

    const request = controller.expectOne(`${API}/auth/me`);
    expect(request.request.method).toBe('GET');
    request.flush({ data: USER });

    expect(user).toEqual(USER);
  });

  it('posts to /auth/logout', () => {
    api.logout().subscribe();

    const request = controller.expectOne(`${API}/auth/logout`);
    expect(request.request.method).toBe('POST');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});
