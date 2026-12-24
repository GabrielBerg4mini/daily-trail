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

const TEXT_FIELD_STORIES = [
  'components-text-field--empty',
  'components-text-field--filled',
  'components-text-field--with-hint',
  'components-text-field--with-error',
  'components-text-field--disabled',
  'components-text-field--password',
  'components-text-field--password-with-error',
  'components-text-field--with-validation',
];

const HABIT_CARD_STORIES = [
  'components-habit-card--pending',
  'components-habit-card--done',
  'components-habit-card--no-streak',
  'components-habit-card--archived',
  'components-habit-card--saving',
  'components-habit-card--with-error',
  'components-habit-card--all-colors',
  'components-habit-card--all-icons',
];

const PROGRESS_RING_STORIES = [
  'components-progress-ring--partial',
  'components-progress-ring--empty',
  'components-progress-ring--complete',
  'components-progress-ring--no-habits',
  'components-progress-ring--small',
  'components-progress-ring--large',
];

const PICKER_STORIES = [
  'components-color-picker--empty',
  'components-color-picker--selected',
  'components-color-picker--disabled',
  'components-icon-picker--empty',
  'components-icon-picker--selected',
  'components-icon-picker--disabled',
  'components-weekday-picker--every-day',
  'components-weekday-picker--weekdays',
  'components-weekday-picker--no-day',
  'components-weekday-picker--disabled',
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

test.describe('text field', () => {
  test('the label focuses the input and keyboard focus shows a visible ring', async ({ page }) => {
    await page.goto(story('components-text-field--empty'));
    const input = page.getByLabel('Email');
    await expect(input).toBeVisible();

    await page.getByText('Email', { exact: true }).click();
    await expect(input).toBeFocused();

    const control = page.locator('.field__control');
    await expect(control).toHaveCSS('outline-style', 'solid');
    await expect(control).toHaveCSS('outline-width', '3px');
    await expect(control).toHaveCSS('outline-color', 'rgb(45, 91, 255)');
  });

  test('the border uses the strong border token and the error turns it to danger', async ({ page }) => {
    await page.goto(story('components-text-field--empty'));
    await expect(page.locator('.field__control')).toHaveCSS('border-top-color', 'rgb(133, 127, 143)');

    await page.goto(story('components-text-field--with-error'));
    await expect(page.locator('.field__control')).toHaveCSS('border-top-color', 'rgb(179, 38, 30)');
    await expect(page.getByRole('alert')).toHaveText('Enter a valid email');
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  });

  test('the input has a 44 px touch target', async ({ page }) => {
    await page.goto(story('components-text-field--empty'));
    const box = await page.getByLabel('Email').boundingBox();

    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test('the password toggle reveals and hides the characters', async ({ page }) => {
    await page.goto(story('components-text-field--password'));
    const input = page.getByLabel('Password', { exact: true });
    await expect(input).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(input).toHaveAttribute('type', 'text');
    await expect(input).toHaveValue('my-secret-pass');

    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(input).toHaveAttribute('type', 'password');
  });

  test('Reactive Forms validation shows the error only after the field is touched', async ({ page }) => {
    await page.goto(story('components-text-field--with-validation'));
    const input = page.getByLabel('Email');
    await expect(page.getByRole('alert')).toHaveCount(0);

    await input.fill('not-an-email');
    await expect(page.getByRole('alert')).toHaveCount(0);

    await input.blur();
    await expect(page.getByRole('alert')).toHaveText('Enter a valid email');

    await input.fill('ana@example.com');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  for (const theme of ['light', 'dark']) {
    for (const id of TEXT_FIELD_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('textbox').or(page.locator('input')).first()).toBeVisible();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});

test.describe('habit card', () => {
  test('Space and Enter toggle the checkbox with the real keyboard', async ({ page }) => {
    await page.goto(story('components-habit-card--pending'));
    const checkbox = page.getByRole('checkbox', { name: /Drink water/ });
    await expect(checkbox).toHaveAttribute('aria-checked', 'false');

    await page.keyboard.press('Tab');
    await expect(checkbox).toBeFocused();

    await page.keyboard.press('Space');
    await expect(checkbox).toHaveAttribute('aria-checked', 'true');

    await page.keyboard.press('Enter');
    await expect(checkbox).toHaveAttribute('aria-checked', 'false');
  });

  test('keyboard focus shows a visible ring with the focus color', async ({ page }) => {
    await page.goto(story('components-habit-card--pending'));
    const checkbox = page.getByRole('checkbox');
    await expect(checkbox).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(checkbox).toBeFocused();
    await expect(checkbox).toHaveCSS('outline-style', 'solid');
    await expect(checkbox).toHaveCSS('outline-width', '3px');
    await expect(checkbox).toHaveCSS('outline-color', 'rgb(45, 91, 255)');
  });

  test('the touch target is at least 44 px', async ({ page }) => {
    await page.goto(story('components-habit-card--pending'));
    const box = await page.getByRole('checkbox').boundingBox();

    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  });

  test('the done check fills with the habit strong color and the ink token', async ({ page }) => {
    await page.goto(story('components-habit-card--done'));
    const check = page.locator('.habit-card__check');

    await expect(check).toHaveCSS('background-color', 'rgb(226, 85, 63)'); // habit-coral-strong
    await expect(check).toHaveCSS('color', 'rgb(255, 255, 255)'); // habit-ink
  });

  test('the archived card is read-only', async ({ page }) => {
    await page.goto(story('components-habit-card--archived'));
    const checkbox = page.getByRole('checkbox');

    await expect(checkbox).toBeDisabled();
    await expect(checkbox).toContainText('Archived');
  });

  test('the error is an alert linked to the checkbox', async ({ page }) => {
    await page.goto(story('components-habit-card--with-error'));

    await expect(page.getByRole('alert')).toHaveText('Could not save. Tap to try again.');
    await expect(page.getByRole('checkbox')).toHaveAccessibleDescription('Could not save. Tap to try again.');
  });

  for (const theme of ['light', 'dark']) {
    for (const id of HABIT_CARD_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('checkbox').first()).toBeVisible();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});

test.describe('progress ring', () => {
  test('exposes the progress to assistive technology', async ({ page }) => {
    await page.goto(story('components-progress-ring--partial'));
    const ring = page.getByRole('progressbar', { name: 'Daily progress' });

    await expect(ring).toHaveAttribute('aria-valuenow', '3');
    await expect(ring).toHaveAttribute('aria-valuetext', '3 of 5 habits done');
    await expect(ring).toContainText('3/5');
  });

  test('the arc is primary while in progress and success when complete, per theme', async ({ page }) => {
    await page.goto(story('components-progress-ring--partial', 'light'));
    await expect(page.locator('.progress-ring__value')).toHaveCSS('stroke', 'rgb(201, 61, 32)');

    await page.goto(story('components-progress-ring--complete', 'light'));
    await expect(page.locator('.progress-ring__value')).toHaveCSS('stroke', 'rgb(47, 125, 79)');

    await page.goto(story('components-progress-ring--partial', 'dark'));
    await expect(page.locator('.progress-ring__value')).toHaveCSS('stroke', 'rgb(255, 122, 92)');
  });

  test('the arc animates in 250 ms by default', async ({ page }) => {
    await page.goto(story('components-progress-ring--partial'));

    await expect(page.locator('.progress-ring__value')).toHaveCSS('transition-duration', '0.25s, 0.25s');
  });

  test('prefers-reduced-motion turns the animation off', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(story('components-progress-ring--partial'));

    await expect(page.locator('.progress-ring__value')).toHaveCSS('transition-duration', '0s, 0s');
  });

  test('the size modifiers change the box', async ({ page }) => {
    await page.goto(story('components-progress-ring--small'));
    expect((await page.getByRole('progressbar').boundingBox())?.width).toBe(64);

    await page.goto(story('components-progress-ring--large'));
    expect((await page.getByRole('progressbar').boundingBox())?.width).toBe(220);
  });

  for (const theme of ['light', 'dark']) {
    for (const id of PROGRESS_RING_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('progressbar')).toBeVisible();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});

test.describe('pickers', () => {
  test('color picker: arrows select and move the focus, and the value reaches the form', async ({ page }) => {
    await page.goto(story('components-color-picker--selected'));
    const teal = page.getByRole('radio', { name: 'Teal' });
    await expect(teal).toHaveAttribute('aria-checked', 'true');

    await page.keyboard.press('Tab');
    await expect(teal).toBeFocused();
    await expect(teal).toHaveCSS('outline-width', '3px');
    await expect(teal).toHaveCSS('outline-color', 'rgb(45, 91, 255)');

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Blue' })).toBeFocused();
    await expect(page.getByRole('radio', { name: 'Blue' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('value')).toHaveText('Value: blue');
  });

  test('color picker: Tab leaves the group in one stop (roving tabindex)', async ({ page }) => {
    await page.goto(story('components-color-picker--selected'));
    await expect(page.getByRole('radio', { name: 'Teal' })).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Teal' })).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio').and(page.locator(':focus'))).toHaveCount(0);
  });

  test('color picker: options are 44 px, painted with their strong token, selection shows a check', async ({ page }) => {
    await page.goto(story('components-color-picker--selected'));
    const coral = page.getByRole('radio', { name: 'Coral' });

    const box = await coral.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await expect(coral).toHaveCSS('background-color', 'rgb(226, 85, 63)');
    await expect(page.getByRole('radio', { name: 'Teal' })).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(coral).toHaveCSS('color', 'rgba(0, 0, 0, 0)');
  });

  test('icon picker: click and arrows choose an icon', async ({ page }) => {
    await page.goto(story('components-icon-picker--empty'));
    await page.getByRole('radio', { name: 'Code' }).click();
    await expect(page.getByTestId('value')).toHaveText('Value: code');

    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Apple' })).toBeFocused();
    await expect(page.getByTestId('value')).toHaveText('Value: apple');
  });

  test('weekday picker: Space toggles, arrows only move the focus', async ({ page }) => {
    await page.goto(story('components-weekday-picker--weekdays'));
    await expect(page.getByTestId('value')).toHaveText('Value: 1,2,3,4,5');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Monday' })).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('button', { name: 'Sunday' })).toBeFocused();
    await expect(page.getByTestId('value')).toHaveText('Value: 1,2,3,4,5');

    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Sunday' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('value')).toHaveText('Value: 1,2,3,4,5,7');
  });

  test('weekday picker: leaving the group empty shows the "no day" error', async ({ page }) => {
    await page.goto(story('components-weekday-picker--no-day'));
    await expect(page.getByRole('alert')).toHaveCount(0);

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Monday' })).toBeFocused();
    await page.keyboard.press('Tab');

    await expect(page.getByRole('alert')).toHaveText('Select at least one day');
    await expect(page.getByRole('group', { name: 'Repeat on' })).toHaveAccessibleDescription('Select at least one day');

    await page.getByRole('button', { name: 'Wednesday' }).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('weekday picker: pressed days use the primary token and the targets are 44 px', async ({ page }) => {
    await page.goto(story('components-weekday-picker--weekdays'));
    const monday = page.getByRole('button', { name: 'Monday' });

    await expect(monday).toHaveCSS('background-color', 'rgb(201, 61, 32)');
    await expect(monday).toHaveCSS('color', 'rgb(255, 255, 255)');
    const box = await monday.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  for (const theme of ['light', 'dark']) {
    for (const id of PICKER_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByTestId('value')).toBeVisible();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});
