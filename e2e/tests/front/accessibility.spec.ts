import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// RNF-01: no accessibility violations. This test becomes more valuable with each new screen:
// once pages exist, add a check per route.
test('the home page has no WCAG 2.1 A/AA violations', async ({ page }) => {
  await page.goto('/');

  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(result.violations).toEqual([]);
});
