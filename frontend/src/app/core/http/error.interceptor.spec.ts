import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';

import { TokenStorage } from '../auth/token-storage';
import { NotificationService } from '../notifications/notification.service';
import { API_BASE_URL } from './api-base-url.token';
import { errorInterceptor } from './error.interceptor';

const API = 'http://api.test/api';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let tokens: TokenStorage;
  let notifications: NotificationService;
  const navigateByUrl = vi.fn();

  /** Faz a chamada, responde com o erro e devolve o erro que o chamador recebe. */
  function falhar(
    url: string,
    status: number,
    body: object | null = null,
    headers: Record<string, string> = {},
  ): HttpErrorResponse {
    let recebido!: HttpErrorResponse;
    http.get(url).subscribe({ error: (e: HttpErrorResponse) => (recebido = e) });
    controller.expectOne(url).flush(body, { status, statusText: 'erro', headers });
    return recebido;
  }

  beforeEach(() => {
    localStorage.clear();
    navigateByUrl.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenStorage);
    notifications = TestBed.inject(NotificationService);
  });

  afterEach(() => controller.verify());

  describe('401 UNAUTHENTICATED (token ausente, revogado ou expirado)', () => {
    it('limpa a sessão, avisa e leva para /entrar', () => {
      tokens.set('abc123');

      falhar(`${API}/habits`, 401, { message: 'Não autenticado.', code: 'UNAUTHENTICATED' });

      expect(tokens.get()).toBeNull();
      expect(navigateByUrl).toHaveBeenCalledWith('/entrar');
      expect(notifications.items().map((n) => n.message)).toEqual([
        'Sua sessão expirou. Entre novamente.',
      ]);
    });

    it('repassa o erro ao chamador (para o NgRx reverter a marcação otimista)', () => {
      const erro = falhar(`${API}/habits`, 401, { message: 'x', code: 'UNAUTHENTICATED' });

      expect(erro.status).toBe(401);
    });
  });

  it('422: não mexe na sessão nem avisa; repassa os erros de campo ao formulário', () => {
    tokens.set('abc123');

    const erro = falhar(`${API}/habits`, 422, {
      message: 'Os dados informados são inválidos.',
      code: 'VALIDATION_ERROR',
      errors: { name: ['O nome deve ter entre 2 e 60 caracteres.'] },
    });

    expect(erro.error.errors.name).toHaveLength(1);
    expect(tokens.get()).toBe('abc123');
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(notifications.items()).toEqual([]);
  });

  describe('429 TOO_MANY_REQUESTS', () => {
    it('mostra a espera indicada pelo Retry-After', () => {
      falhar(
        `${API}/auth/login`,
        429,
        { message: 'x', code: 'TOO_MANY_REQUESTS' },
        { 'Retry-After': '30' },
      );

      expect(notifications.items()[0]).toMatchObject({
        kind: 'error',
        message: 'Muitas tentativas. Tente de novo em 30 segundos.',
      });
    });

    it('usa o singular quando falta 1 segundo', () => {
      falhar(
        `${API}/auth/login`,
        429,
        { message: 'x', code: 'TOO_MANY_REQUESTS' },
        { 'Retry-After': '1' },
      );

      expect(notifications.items()[0].message).toBe(
        'Muitas tentativas. Tente de novo em 1 segundo.',
      );
    });

    it('tem mensagem genérica quando o Retry-After não vem', () => {
      falhar(`${API}/auth/login`, 429, { message: 'x', code: 'TOO_MANY_REQUESTS' });

      expect(notifications.items()[0].message).toBe(
        'Muitas tentativas. Tente de novo em instantes.',
      );
    });
  });

  it('5xx: avisa que o servidor falhou', () => {
    falhar(`${API}/today`, 500, { message: 'x' });

    expect(notifications.items()[0]).toMatchObject({
      kind: 'error',
      message: 'Algo deu errado no servidor. Tente novamente em instantes.',
    });
  });

  it('sem conexão (status 0): avisa que o servidor não respondeu', () => {
    http.get(`${API}/today`).subscribe({ error: () => undefined });

    controller.expectOne(`${API}/today`).error(new ProgressEvent('error'));

    expect(notifications.items()[0].message).toBe(
      'Sem conexão com o servidor. Verifique a internet e tente de novo.',
    );
  });

  it('decide pelo `code` e não pelo texto da mensagem', () => {
    tokens.set('abc123');

    falhar(`${API}/habits`, 401, { message: 'qualquer texto diferente', code: 'UNAUTHENTICATED' });

    expect(tokens.get()).toBeNull();
  });

  it('404 e outros erros de regra ficam para a tela decidir', () => {
    falhar(`${API}/habits/99`, 404, { message: 'Recurso não encontrado.', code: 'NOT_FOUND' });

    expect(notifications.items()).toEqual([]);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('ignora erros de endereços que não são da nossa API', () => {
    tokens.set('abc123');

    falhar('https://terceiro.example/dados', 500);
    falhar('https://terceiro.example/outro', 401);

    expect(notifications.items()).toEqual([]);
    expect(tokens.get()).toBe('abc123');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
