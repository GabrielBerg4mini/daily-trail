import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TokenStorage } from '../auth/token-storage';
import { API_BASE_URL } from './api-base-url.token';
import { authInterceptor } from './auth.interceptor';

const API = 'http://api.test/api';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let tokens: TokenStorage;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenStorage);
  });

  afterEach(() => controller.verify());

  it('attaches the Bearer token to API calls', () => {
    tokens.set('abc123');

    http.get(`${API}/habits`).subscribe();

    const req = controller.expectOne(`${API}/habits`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc123');
    req.flush({});
  });

  it('does not send an Authorization header when there is no token', () => {
    http.get(`${API}/habits`).subscribe();

    const req = controller.expectOne(`${API}/habits`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('never sends the token to another origin (third-party leak)', () => {
    tokens.set('abc123');

    http.get('https://third-party.example/data').subscribe();

    const req = controller.expectOne('https://third-party.example/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('does not confuse a URL that merely looks like the API', () => {
    tokens.set('abc123');

    http.get('http://api.test/fake-api/habits').subscribe();

    const req = controller.expectOne('http://api.test/fake-api/habits');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
