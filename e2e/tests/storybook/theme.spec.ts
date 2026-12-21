import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { STORYBOOK_URL } from '../../support/urls';

const STORY = 'fundamentos-tokens--cores';

// Critério de aceite do T-005: "Toggle de tema funciona nas stories".
test('o toggle da barra do Storybook troca o tema da story', async ({ page }) => {
  await page.goto(`${STORYBOOK_URL}/?path=/story/${STORY}`);
  const preview = page.frameLocator('#storybook-preview-iframe');
  const swatch = preview.locator('.tokens');
  await expect(swatch).toBeVisible();

  // Tema claro (padrão): fundo creme.
  await expect(preview.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(swatch).toHaveCSS('background-color', 'rgb(251, 246, 236)');

  // O botão "Theme" alterna entre os dois temas a cada clique.
  const alternarTema = page.getByRole('button', { name: 'Theme' });
  await alternarTema.click();

  // Tema escuro: o atributo muda e as cores vêm dos tokens escuros.
  await expect(preview.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(swatch).toHaveCSS('background-color', 'rgb(22, 21, 26)');

  // E de volta ao claro.
  await alternarTema.click();
  await expect(preview.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(swatch).toHaveCSS('background-color', 'rgb(251, 246, 236)');
});

test('as fontes vêm do próprio projeto, sem CDN', async ({ page }) => {
  const externos: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol.startsWith('http')) {
      externos.push(request.url());
    }
  });

  await page.goto(`${STORYBOOK_URL}/iframe.html?id=${STORY}&viewMode=story`);
  await expect(page.locator('.tokens')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const fontes = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')),
  );
  expect(fontes).toEqual(expect.arrayContaining(['Fraunces', 'Nunito']));
  expect(externos).toEqual([]);
});

for (const tema of ['light', 'dark']) {
  test(`a story de tokens não tem violações WCAG 2.1 A/AA no tema ${tema}`, async ({ page }) => {
    await page.goto(`${STORYBOOK_URL}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${tema === 'light' ? 'claro' : 'escuro'}`);
    await expect(page.locator('.tokens')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', tema);

    const resultado = await new AxeBuilder({ page })
      .include('.tokens')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(resultado.violations).toEqual([]);
  });
}
