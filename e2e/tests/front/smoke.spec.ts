import { expect, test } from '@playwright/test';

test.describe('front: carregamento básico', () => {
  test('abre a SPA com título e idioma corretos', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('TrilhaDiária');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
    await expect(page.locator('app-root')).toBeAttached();
  });

  test('não gera erro de console nem exceção na página', async ({ page }) => {
    const problemas: string[] = [];
    page.on('pageerror', (erro) => problemas.push(`exceção: ${erro.message}`));
    page.on('console', (mensagem) => {
      if (mensagem.type() === 'error') problemas.push(`console: ${mensagem.text()}`);
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    expect(problemas).toEqual([]);
  });

  test('não tem rolagem horizontal (RNF-02)', async ({ page }) => {
    await page.goto('/');

    const { rolagem, janela } = await page.evaluate(() => ({
      rolagem: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));

    expect(rolagem).toBeLessThanOrEqual(janela);
  });
});
