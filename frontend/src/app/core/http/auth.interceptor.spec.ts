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

  it('anexa o token Bearer às chamadas da API', () => {
    tokens.set('abc123');

    http.get(`${API}/habits`).subscribe();

    const req = controller.expectOne(`${API}/habits`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc123');
    req.flush({});
  });

  it('não envia cabeçalho Authorization quando não há token', () => {
    http.get(`${API}/habits`).subscribe();

    const req = controller.expectOne(`${API}/habits`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('nunca manda o token para outro endereço (vazamento para terceiros)', () => {
    tokens.set('abc123');

    http.get('https://terceiro.example/dados').subscribe();

    const req = controller.expectOne('https://terceiro.example/dados');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('não confunde um endereço parecido com a API', () => {
    tokens.set('abc123');

    http.get('http://api.test/api-falsa/habits').subscribe();

    const req = controller.expectOne('http://api.test/api-falsa/habits');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
