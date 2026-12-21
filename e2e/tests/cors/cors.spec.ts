import { expect, test } from '@playwright/test';

import { API_URL, FRONT_URL_OTHER_ORIGIN } from '../../support/urls';

// Aqui quem aplica a regra é o navegador de verdade. É o único jeito de provar que o CORS
// funciona para o front e bloqueia o resto (os testes do back só olham os cabeçalhos).

type Resultado =
  | { bloqueado: false; status: number; corpo: unknown }
  | { bloqueado: true };

async function chamarDaPagina(
  page: import('@playwright/test').Page,
  url: string,
  headers: Record<string, string> = {},
): Promise<Resultado> {
  return page.evaluate(
    async ({ url, headers }) => {
      try {
        const resposta = await fetch(url, { headers });
        return { bloqueado: false as const, status: resposta.status, corpo: await resposta.json() };
      } catch {
        return { bloqueado: true as const };
      }
    },
    { url, headers },
  );
}

test.describe('CORS visto pelo navegador', () => {
  test('o front (localhost:4200) consegue chamar a API', async ({ page }) => {
    await page.goto('/');

    const resultado = await chamarDaPagina(page, `${API_URL}/user`, { Accept: 'application/json' });

    // 401 é a resposta correta sem token. O que importa: o navegador deixou ler o corpo.
    expect(resultado).toEqual({
      bloqueado: false,
      status: 401,
      corpo: { message: 'Não autenticado.', code: 'UNAUTHENTICATED' },
    });
  });

  test('o cabeçalho Authorization passa pelo preflight', async ({ page }) => {
    await page.goto('/');

    // Authorization obriga o navegador a fazer uma checagem prévia (OPTIONS).
    const resultado = await chamarDaPagina(page, `${API_URL}/user`, {
      Accept: 'application/json',
      Authorization: 'Bearer qualquer',
    });

    expect(resultado.bloqueado).toBe(false);
  });

  test('outra origem não consegue ler a resposta da API', async ({ page }) => {
    await page.goto(FRONT_URL_OTHER_ORIGIN);

    const resultado = await chamarDaPagina(page, `${API_URL}/up`);

    expect(resultado).toEqual({ bloqueado: true });
  });
});
