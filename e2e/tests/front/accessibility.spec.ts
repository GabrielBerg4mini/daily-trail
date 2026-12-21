import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// RNF-01: nenhuma violação de acessibilidade. Este teste vai valendo mais a cada tela nova:
// quando as páginas existirem, acrescente uma verificação por rota.
test('a página inicial não tem violações WCAG 2.1 A/AA', async ({ page }) => {
  await page.goto('/');

  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(resultado.violations).toEqual([]);
});
