import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Design tokens contract (T-010). The single source is `src/tailwind.css`:
 * light values in `@theme static`, dark overrides in `[data-theme='dark']`.
 * These tests parse that file, so a token that fails contrast (RNF-01) breaks the build.
 */
const css = readFileSync(join(process.cwd(), 'src/tailwind.css'), 'utf8');

function declarations(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name !== undefined && value !== undefined) out[name] = value.trim();
  }
  return out;
}

function blockAfter(selector: string): string {
  const start = css.indexOf(selector);
  if (start === -1) return '';
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  return '';
}

const light = declarations(blockAfter('@theme static'));
const darkOverrides = declarations(blockAfter("[data-theme='dark']"));
const dark = { ...light, ...darkOverrides };

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** A missing token must fail the test with a clear message, not turn into `undefined`. */
function token(tokens: Record<string, string>, name: string): string {
  const value = tokens[name];
  if (value === undefined) throw new Error(`Missing design token ${name}`);
  return value;
}

const TEXT_PAIRS: [string, string][] = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['ink', 'surface-alt'],
  ['ink-muted', 'bg'],
  ['ink-muted', 'surface'],
  ['ink-muted', 'surface-alt'],
  ['primary-ink', 'primary'],
  ['success', 'bg'],
  ['success', 'surface'],
  ['danger', 'bg'],
  ['danger', 'surface'],
];

const HABITS = ['coral', 'mustard', 'olive', 'teal', 'blue', 'lilac'];

// What each non-text group is measured against. The coverage test below reads these lists, so a token
// only counts as "measured" if a contrast test really uses it.
const BORDER_STRONG_BACKGROUNDS = ['bg', 'surface', 'surface-alt'];
const ARC_COLORS = ['primary', 'success'];
const ARC_BACKGROUNDS = ['bg', 'surface'];
const FOCUS_BACKGROUNDS = ['bg', 'surface'];

/**
 * Color tokens that are deliberately NOT contrast-tested, each with the reason. Anything not measured
 * and not listed here fails the coverage test, so a new color cannot slip past the WCAG AA ruler.
 */
const EXEMPT: Record<string, string> = {
  border:
    'decorative divider only (WCAG 1.4.11 exempts purely decorative lines); controls use border-strong',
};

/** Tokens that appear in at least one contrast test of this file. */
function measuredTokens(): Set<string> {
  const names = new Set<string>(['border-strong', 'focus', 'habit-ink']);
  for (const [fg, bg] of TEXT_PAIRS) {
    names.add(fg);
    names.add(bg);
  }
  for (const name of [
    ...BORDER_STRONG_BACKGROUNDS,
    ...ARC_COLORS,
    ...ARC_BACKGROUNDS,
    ...FOCUS_BACKGROUNDS,
  ]) {
    names.add(name);
  }
  for (const habit of HABITS) {
    names.add(`habit-${habit}-soft`);
    names.add(`habit-${habit}-strong`);
  }
  return names;
}

describe('design tokens', () => {
  it('defines every color token of the design system in the light theme', () => {
    for (const name of [
      'bg',
      'surface',
      'surface-alt',
      'ink',
      'ink-muted',
      'border',
      'border-strong',
      'habit-ink',
      'primary',
      'primary-ink',
      'success',
      'danger',
      'focus',
    ]) {
      expect(light[`--color-${name}`], `--color-${name}`).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('defines the soft/strong pair for the 6 habit colors', () => {
    for (const habit of HABITS) {
      expect(light[`--color-habit-${habit}-soft`], habit).toMatch(/^#[0-9a-f]{6}$/i);
      expect(light[`--color-habit-${habit}-strong`], habit).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('measures every color token, or exempts it with a reason (a new color cannot skip WCAG AA)', () => {
    const all = Object.keys(light)
      .filter((name) => name.startsWith('--color-'))
      .map((name) => name.slice('--color-'.length));
    const measured = measuredTokens();

    const unaccounted = all.filter((name) => !measured.has(name) && !(name in EXEMPT));

    expect(
      unaccounted,
      'New color token(s) with no contrast test. Add them to a pair/list in this file, or to EXEMPT with the reason.',
    ).toEqual([]);
  });

  it('keeps the exemption list honest: only existing tokens that are really not measured', () => {
    const all = Object.keys(light).map((name) => name.slice('--color-'.length));
    const measured = measuredTokens();

    const stale = Object.keys(EXEMPT).filter((name) => !all.includes(name) || measured.has(name));

    expect(stale, 'EXEMPT lists a token that does not exist or is already measured').toEqual([]);
  });

  it('overrides in the dark theme only color tokens that exist in the light theme', () => {
    for (const name of Object.keys(darkOverrides)) {
      if (name.startsWith('--color-')) expect(light[name], name).toBeDefined();
    }
  });

  describe.each([
    ['light', light],
    ['dark', dark],
  ])('contrast in the %s theme (WCAG AA)', (_theme, tokens) => {
    it.each(TEXT_PAIRS)('text %s on %s is at least 4.5:1', (fg, bg) => {
      const ratio = contrast(token(tokens, `--color-${fg}`), token(tokens, `--color-${bg}`));
      expect(ratio, `${fg} on ${bg}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
    });

    it.each(BORDER_STRONG_BACKGROUNDS)(
      'form control border (border-strong) on %s is at least 3:1',
      (bg) => {
        const ratio = contrast(
          token(tokens, '--color-border-strong'),
          token(tokens, `--color-${bg}`),
        );
        expect(ratio, `border-strong on ${bg}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      },
    );

    it.each(ARC_COLORS)('the progress ring arc (%s) is at least 3:1 on bg and surface', (arc) => {
      for (const bg of ARC_BACKGROUNDS) {
        const ratio = contrast(token(tokens, `--color-${arc}`), token(tokens, `--color-${bg}`));
        expect(ratio, `${arc} on ${bg}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      }
    });

    it.each(FOCUS_BACKGROUNDS)('focus ring on %s is at least 3:1', (bg) => {
      const ratio = contrast(token(tokens, '--color-focus'), token(tokens, `--color-${bg}`));
      expect(ratio, `focus on ${bg}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
    });

    it.each(HABITS)(
      'habit %s: the check mark (habit-ink) on the strong color is at least 3:1',
      (habit) => {
        const ratio = contrast(
          token(tokens, '--color-habit-ink'),
          token(tokens, `--color-habit-${habit}-strong`),
        );
        expect(ratio, `habit-ink on ${habit}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      },
    );

    it.each(HABITS)(
      'habit %s: strong color on its soft color and on the surface is at least 3:1',
      (habit) => {
        const strong = token(tokens, `--color-habit-${habit}-strong`);
        const onSoft = contrast(strong, token(tokens, `--color-habit-${habit}-soft`));
        const onSurface = contrast(strong, token(tokens, '--color-surface'));
        expect(onSoft, `${habit} on soft: ${onSoft.toFixed(2)}`).toBeGreaterThanOrEqual(3);
        expect(onSurface, `${habit} on surface: ${onSurface.toFixed(2)}`).toBeGreaterThanOrEqual(3);
      },
    );
  });
});
