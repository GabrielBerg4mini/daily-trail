import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { STORYBOOK_URL } from '../../support/urls';

const STORY = 'foundations-tokens--colors';

// T-005 acceptance criterion: "Theme toggle works in the stories".
test('the Storybook toolbar toggle switches the story theme', async ({ page }) => {
  await page.goto(`${STORYBOOK_URL}/?path=/story/${STORY}`);
  const preview = page.frameLocator('#storybook-preview-iframe');
  const swatch = preview.locator('.tokens');
  await expect(swatch).toBeVisible();

  // Light theme (default): cream background.
  await expect(preview.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(swatch).toHaveCSS('background-color', 'rgb(251, 246, 236)');

  // The "Theme" button switches between the two themes on each click.
  const toggleTheme = page.getByRole('button', { name: 'Theme' });
  await toggleTheme.click();

  // Dark theme: the attribute changes and the colors come from the dark tokens.
  await expect(preview.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(swatch).toHaveCSS('background-color', 'rgb(22, 21, 26)');

  // And back to light.
  await toggleTheme.click();
  await expect(preview.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(swatch).toHaveCSS('background-color', 'rgb(251, 246, 236)');
});

test('fonts come from the project itself, with no CDN', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol.startsWith('http')) {
      external.push(request.url());
    }
  });

  await page.goto(`${STORYBOOK_URL}/iframe.html?id=${STORY}&viewMode=story`);
  await expect(page.locator('.tokens')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const fonts = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')),
  );
  expect(fonts).toEqual(expect.arrayContaining(['Fraunces', 'Nunito']));
  expect(external).toEqual([]);
});

for (const theme of ['light', 'dark']) {
  test(`the tokens story has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
    await page.goto(`${STORYBOOK_URL}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`);
    await expect(page.locator('.tokens')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    const result = await new AxeBuilder({ page })
      .include('.tokens')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(result.violations).toEqual([]);
  });
}
