import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { STORYBOOK_URL } from '../../support/urls';

const story = (id: string, theme = 'light') =>
  `${STORYBOOK_URL}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`;

const BUTTON_STORIES = [
  'components-button--primary',
  'components-button--secondary',
  'components-button--ghost',
  'components-button--danger',
  'components-button--small',
  'components-button--loading',
  'components-button--disabled',
  'components-button--all-variants',
  'components-icon-button--default',
  'components-icon-button--small',
  'components-icon-button--disabled',
];

// T-010: "Switching the theme changes all colors", now through Tailwind utilities and components.
test.describe('tokens reach Tailwind utilities and components', () => {
  test('the primary button uses the primary token in each theme', async ({ page }) => {
    await page.goto(story('components-button--primary', 'light'));
    const button = page.getByRole('button', { name: 'Save habit' });
    await expect(button).toHaveCSS('background-color', 'rgb(201, 61, 32)');
    await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)');

    await page.goto(story('components-button--primary', 'dark'));
    await expect(page.getByRole('button', { name: 'Save habit' })).toHaveCSS('background-color', 'rgb(255, 122, 92)');
  });

  test('Tailwind utilities resolve to the design tokens and follow the theme', async ({ page }) => {
    await page.goto(story('foundations-tailwind--utilities', 'light'));
    const sample = page.getByTestId('utility-sample');
    await expect(sample).toHaveCSS('background-color', 'rgb(255, 255, 255)'); // bg-surface
    await expect(sample).toHaveCSS('color', 'rgb(43, 42, 51)'); // text-ink
    await expect(sample).toHaveCSS('border-radius', '16px'); // rounded-md

    await page.goto(story('foundations-tailwind--utilities', 'dark'));
    await expect(page.getByTestId('utility-sample')).toHaveCSS('background-color', 'rgb(33, 31, 39)');
    await expect(page.getByTestId('utility-sample')).toHaveCSS('color', 'rgb(244, 239, 230)');
  });
});

test.describe('buttons', () => {
  test('keyboard focus shows a visible ring with the focus color', async ({ page }) => {
    await page.goto(story('components-button--primary'));
    const button = page.getByRole('button', { name: 'Save habit' });
    await expect(button).toBeVisible();
    await page.keyboard.press('Tab');

    await expect(button).toBeFocused();
    await expect(button).toHaveCSS('outline-style', 'solid');
    await expect(button).toHaveCSS('outline-width', '3px');
    await expect(button).toHaveCSS('outline-color', 'rgb(45, 91, 255)');
  });

  test('the loading button is busy and cannot be clicked', async ({ page }) => {
    await page.goto(story('components-button--loading'));
    const button = page.getByRole('button', { name: 'Saving' });

    await expect(button).toHaveAttribute('aria-busy', 'true');
    await expect(button).toBeDisabled();
  });

  test('the touch target is at least 44 px (md)', async ({ page }) => {
    await page.goto(story('components-button--primary'));
    const box = await page.getByRole('button', { name: 'Save habit' }).boundingBox();

    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test('the icon button has an accessible name and a 44 px target', async ({ page }) => {
    await page.goto(story('components-icon-button--default'));
    const button = page.getByRole('button', { name: 'Delete habit' });

    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  for (const theme of ['light', 'dark']) {
    for (const id of BUTTON_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('button').first()).toBeVisible();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});
