import { expect, test } from '@playwright/test';

import { API_URL } from '../../support/urls';

test.describe('API: saúde, segurança e formato de erro', () => {
  test('a rota de saúde responde 200', async ({ request }) => {
    const resposta = await request.get(`${API_URL}/up`);

    expect(resposta.status()).toBe(200);
  });

  test('envia os cabeçalhos de segurança do nginx (C-03)', async ({ request }) => {
    // Não desestruture `headers`: é um método e perderia o `this` da resposta.
    const resposta = await request.get(`${API_URL}/up`);
    const headers = resposta.headers();

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('no-referrer');
    expect(headers['content-security-policy']).toContain("default-src 'none'");
  });

  test('não revela a versão do PHP nem do servidor', async ({ request }) => {
    const resposta = await request.get(`${API_URL}/up`);

    expect(resposta.headers()['x-powered-by']).toBeUndefined();
  });

  test('401 sem token: JSON no formato do contrato, mesmo sem pedir JSON', async ({ request }) => {
    const resposta = await request.get(`${API_URL}/user`);

    expect(resposta.status()).toBe(401);
    expect(await resposta.json()).toEqual({ message: 'Não autenticado.', code: 'UNAUTHENTICATED' });
  });

  test('401 com token inválido', async ({ request }) => {
    const resposta = await request.get(`${API_URL}/user`, {
      headers: { Authorization: 'Bearer token-que-nao-existe' },
    });

    expect(resposta.status()).toBe(401);
    expect((await resposta.json()).code).toBe('UNAUTHENTICATED');
  });

  test('404 em rota inexistente segue o formato do contrato', async ({ request }) => {
    const resposta = await request.get(`${API_URL}/nao-existe`);

    expect(resposta.status()).toBe(404);
    expect(await resposta.json()).toEqual({ message: 'Recurso não encontrado.', code: 'NOT_FOUND' });
  });

  test('não expõe arquivos ocultos como o .env', async ({ request }) => {
    const resposta = await request.get('http://localhost:8000/.env');

    expect([403, 404]).toContain(resposta.status());
    expect(await resposta.text()).not.toContain('APP_KEY');
  });
});
