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

const STAT_STORIES = [
  'components-streak-badge--default',
  'components-streak-badge--no-streak',
  'components-streak-badge--one-day',
  'components-streak-badge--milestone',
  'components-streak-badge--hundred',
  'components-streak-badge--all-values',
  'components-stat-card--with-value',
  'components-stat-card--text',
  'components-stat-card--percentage',
  'components-stat-card--zero',
  'components-stat-card--no-data',
  'components-stat-card--loading',
  'components-stat-card--row',
  'components-week-grid--current-week',
  'components-week-grid--no-today',
  'components-week-grid--with-locked-days',
  'components-week-grid--one-habit',
  'components-week-grid--no-habits',
];

const FEEDBACK_STORIES = [
  'components-skeleton--line',
  'components-skeleton--card',
  'components-skeleton--list-placeholder',
  'components-empty-state--no-habits',
  'components-empty-state--nothing-scheduled-today',
  'components-empty-state--without-description',
  'components-toast--success',
  'components-toast--error',
  'components-toast--info',
  'components-toast--auto-close',
  'components-toast--all-kinds',
  'components-confirm-dialog--closed',
  'components-confirm-dialog--open',
  'components-confirm-dialog--busy',
  'components-confirm-dialog--not-destructive',
  'components-navigation--bottom-nav-today',
  'components-navigation--bottom-nav-stats',
  'components-navigation--side-nav-week',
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

test.describe('week grid, stat card and streak badge', () => {
  test('week grid: the table fits 360 px without horizontal scroll and cells are 44 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(story('components-week-grid--current-week'));
    const cell = page.getByRole('checkbox', { name: 'Drink water, Monday, Dec 21' });
    await expect(cell).toBeVisible();

    const box = await cell.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('week grid: clicking a day toggles it and the state reaches aria-checked', async ({ page }) => {
    await page.goto(story('components-week-grid--current-week'));
    const today = page.getByRole('checkbox', { name: 'Drink water, Thursday, Dec 24' });
    await expect(today).toHaveAttribute('aria-checked', 'false');

    await today.click();
    await expect(today).toHaveAttribute('aria-checked', 'true');
  });

  test('week grid: the real keyboard reaches a day, shows the focus ring and Space toggles it', async ({ page }) => {
    await page.goto(story('components-week-grid--current-week'));
    const first = page.getByRole('checkbox', { name: 'Drink water, Monday, Dec 21' });
    await expect(first).toBeVisible();
    await expect(first).toHaveAttribute('aria-checked', 'true');

    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await expect(first).toHaveCSS('outline-width', '3px');
    await expect(first).toHaveCSS('outline-color', 'rgb(45, 91, 255)');

    await page.keyboard.press('Space');
    await expect(first).toHaveAttribute('aria-checked', 'false');
  });

  test('week grid: a done cell is filled with the habit strong color, a pending one is outlined', async ({ page }) => {
    await page.goto(story('components-week-grid--current-week'));

    const done = page.getByRole('checkbox', { name: 'Drink water, Monday, Dec 21' });
    await expect(done).toHaveCSS('background-color', 'rgb(226, 85, 63)'); // habit-coral-strong
    await expect(done).toHaveCSS('color', 'rgb(255, 255, 255)'); // habit-ink

    const pending = page.getByRole('checkbox', { name: 'Drink water, Thursday, Dec 24' });
    await expect(pending).toHaveCSS('border-top-color', 'rgb(133, 127, 143)'); // border-strong
  });

  test('week grid: today is announced and non-toggleable days are described in text', async ({ page }) => {
    await page.goto(story('components-week-grid--with-locked-days'));

    await expect(page.getByRole('columnheader', { name: 'Saturday' })).toHaveAttribute('aria-current', 'date');
    await expect(page.getByRole('cell', { name: /Monday, Dec 21: locked, older than 7 days/ }).first()).toBeAttached();
    await expect(page.getByRole('checkbox', { name: /Monday, Dec 21/ })).toHaveCount(0);
  });

  test('streak badge: shows days with a singular and a three-digit count', async ({ page }) => {
    await page.goto(story('components-streak-badge--one-day'));
    await expect(page.locator('.streak-badge')).toHaveText('1 day');

    await page.goto(story('components-streak-badge--hundred'));
    await expect(page.locator('.streak-badge')).toHaveText('128 days');
    await expect(page.locator('.streak-badge')).toHaveCSS('border-top-color', 'rgb(185, 121, 26)'); // milestone
  });

  test('stat card: zero is shown, no data is a dash, loading is busy', async ({ page }) => {
    await page.goto(story('components-stat-card--zero'));
    await expect(page.locator('.stat-card__value')).toHaveText('0');

    await page.goto(story('components-stat-card--no-data'));
    await expect(page.locator('.stat-card__value')).toContainText('—');
    await expect(page.locator('.stat-card__value')).toContainText('No data');

    await page.goto(story('components-stat-card--loading'));
    await expect(page.locator('.stat-card')).toHaveAttribute('aria-busy', 'true');
  });

  for (const theme of ['light', 'dark']) {
    for (const id of STAT_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('#storybook-root > *').first()).toBeAttached();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});

test.describe('feedback components and navigation (T-017)', () => {
  test('confirm dialog: opens with focus on Cancel and keeps Tab inside (real focus trap)', async ({ page }) => {
    await page.goto(story('components-confirm-dialog--closed'));
    const trigger = page.getByRole('button', { name: 'Delete habit' });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const dialog = page.getByRole('dialog', { name: 'Delete habit?' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAccessibleDescription(/cannot be undone/);
    await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();

    // Native modal: Tab cycles through the dialog and may reach the browser UI (body), but no
    // element of the page behind ever gets the focus.
    const pageElementOutsideHasFocus = () =>
      page.evaluate(() => {
        const active = document.activeElement;
        return active !== null && active !== document.body && active.closest('dialog') === null;
      });
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await pageElementOutsideHasFocus()).toBe(false);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await pageElementOutsideHasFocus()).toBe(false);
  });

  test('confirm dialog: Esc closes it and the focus goes back to the trigger', async ({ page }) => {
    await page.goto(story('components-confirm-dialog--closed'));
    const trigger = page.getByRole('button', { name: 'Delete habit' });
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('confirm dialog: the backdrop closes it, a click inside does not, Delete confirms', async ({ page }) => {
    await page.goto(story('components-confirm-dialog--closed'));
    await page.getByRole('button', { name: 'Delete habit' }).click();
    const dialog = page.getByRole('dialog');

    await dialog.getByRole('heading', { name: 'Delete habit?' }).click();
    await expect(dialog).toBeVisible();

    await page.mouse.click(5, 5); // outside the panel: the backdrop
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Delete habit' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('confirm dialog: the page behind is inert while it is open', async ({ page }) => {
    await page.goto(story('components-confirm-dialog--closed'));
    const trigger = page.getByRole('button', { name: 'Delete habit' });
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await trigger.focus({ timeout: 1000 }).catch(() => undefined);
    await expect(trigger).not.toBeFocused();
  });

  test('confirm dialog: while busy, Esc is ignored and the confirm button is blocked', async ({ page }) => {
    await page.goto(story('components-confirm-dialog--busy'));
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Delete' })).toBeDisabled();
  });

  test('toast: the error one is an alert, the others are polite statuses', async ({ page }) => {
    await page.goto(story('components-toast--all-kinds'));

    await expect(page.getByRole('alert')).toHaveText(/Could not save/);
    await expect(page.getByRole('status')).toHaveCount(2);
  });

  test('toast: the close button removes it and it can be shown again', async ({ page }) => {
    await page.goto(story('components-toast--success'));
    await page.getByRole('button', { name: 'Dismiss notification' }).click();
    await expect(page.getByRole('status')).toHaveCount(0);

    await page.getByRole('button', { name: 'Show again' }).click();
    await expect(page.getByRole('status')).toHaveText(/Habit saved/);
  });

  test('toast: closes by itself after its duration, but waits while hovered', async ({ page }) => {
    await page.goto(story('components-toast--auto-close'));
    const toast = page.getByRole('status');
    await expect(toast).toBeVisible();

    await toast.hover();
    await page.waitForTimeout(3600);
    await expect(toast).toBeVisible();

    await page.mouse.move(0, 400);
    await expect(toast).toHaveCount(0, { timeout: 5000 });
  });

  test('skeleton: shimmers, and stops under prefers-reduced-motion', async ({ page }) => {
    await page.goto(story('components-skeleton--card'));
    await expect(page.locator('.skeleton')).toHaveCSS('animation-name', 'skeleton-shimmer');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('.skeleton')).toHaveCSS('animation-name', 'none');
  });

  test('empty state: a heading and a reachable call to action', async ({ page }) => {
    await page.goto(story('components-empty-state--no-habits'));

    await expect(page.getByRole('heading', { name: 'No habits yet', level: 2 })).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Create habit' })).toBeFocused();
  });

  test('bottom nav: the active item has aria-current and a bar, items are at least 44 px tall', async ({ page }) => {
    await page.goto(story('components-navigation--bottom-nav-stats'));
    const stats = page.getByRole('link', { name: 'Stats' });
    await expect(stats).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current', /.*/);
    await expect(stats).toHaveCSS('font-weight', '800');

    for (const name of ['Today', 'Week', 'Habits', 'Stats']) {
      const box = await page.getByRole('link', { name }).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
    }
  });

  test('navigation: the real keyboard reaches the links and shows the focus ring', async ({ page }) => {
    await page.goto(story('components-navigation--bottom-nav-today'));
    const first = page.getByRole('link', { name: 'Today' });
    await expect(first).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await expect(first).toHaveCSS('outline-width', '3px');
    await expect(first).toHaveCSS('outline-color', 'rgb(45, 91, 255)');
  });

  test('side nav: marks Week as current and projects the footer control', async ({ page }) => {
    await page.goto(story('components-navigation--side-nav-week'));

    await expect(page.getByRole('link', { name: 'Week' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
    const box = await page.getByRole('link', { name: 'Habits' }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  for (const theme of ['light', 'dark']) {
    for (const id of FEEDBACK_STORIES) {
      test(`${id} has no WCAG 2.1 A/AA violations in the ${theme} theme`, async ({ page }) => {
        await page.goto(story(id, theme));
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('#storybook-root > *').first()).toBeAttached();

        const result = await new AxeBuilder({ page })
          .include('#storybook-root')
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        expect(result.violations).toEqual([]);
      });
    }
  }
});
