import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NoFitError } from '../../src/contracts';
import { boot, type Harness } from './helpers/app-harness';

const root = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

// ---- contrast ------------------------------------------------------------------------

type Rgb = [number, number, number];

const tokens = read('src/styles/tokens.css');
const hex = (name: string): Rgb => {
  const found = new RegExp(`${name}:\\s*#([0-9a-fA-F]{6});`).exec(tokens);
  if (!found) throw new Error(`Token ${name} not found`);
  const n = parseInt(found[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const luminance = ([r, g, b]: Rgb): number => {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

const ratio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** `top` laid over `under` at the given opacity, as color-mix with transparent does. */
const over = (top: Rgb, under: Rgb, alpha: number): Rgb =>
  top.map((c, i) => Math.round(c * alpha + under[i] * (1 - alpha))) as Rgb;

interface Look {
  name: string;
  bg: Rgb;
  surface: Rgb;
  ink: Rgb;
  muted: Rgb;
  action: Rgb;
  actionInk: Rgb;
}

const LOOKS: Look[] = [
  {
    name: 'light',
    bg: hex('--p-bg'),
    surface: hex('--p-surface'),
    ink: hex('--p-ink'),
    muted: hex('--p-muted'),
    action: hex('--p-action'),
    actionInk: hex('--p-inv-ink'),
  },
  {
    name: 'dark',
    bg: hex('--p-inv-bg'),
    surface: hex('--p-inv-surface'),
    ink: hex('--p-inv-ink'),
    muted: hex('--p-inv-muted'),
    action: hex('--p-inv-ink'),
    actionInk: hex('--p-inv-bg'),
  },
];

describe('contrast (WCAG 2.1 AA)', () => {
  it.each(LOOKS)('body text and controls meet 4.5 to 1 in the $name look', (look) => {
    const body: Array<[string, Rgb, Rgb]> = [
      ['ink on ground', look.ink, look.bg],
      ['ink on surface', look.ink, look.surface],
      ['muted on ground', look.muted, look.bg],
      ['button text on action fill', look.actionInk, look.action],
      // The ambient background is the ink at 6 percent over the ground (main-flow.css).
      ['ink over the ambient background', look.ink, over(look.ink, look.bg, 0.06)],
      ['muted over the ambient background', look.muted, over(look.ink, look.bg, 0.06)],
      // A hovered chip or secondary button is the ink at 8 percent over the ground or surface.
      ['ink on a hovered chip', look.ink, over(look.ink, look.bg, 0.08)],
      ['ink on a hovered button on the card', look.ink, over(look.ink, look.surface, 0.08)],
    ];
    for (const [what, fg, bg] of body) {
      expect(ratio(fg, bg), `${what} (${look.name})`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(LOOKS)('large text, control edges and the ring meet 3 to 1 in the $name look', (look) => {
    const edges: Array<[string, Rgb, Rgb]> = [
      ['chip and button edge on ground', look.muted, look.bg],
      ['edge on surface', look.muted, look.surface],
      ['ring over the card', look.ink, look.surface],
      ['time text over the ring', look.ink, look.surface],
      ['focus ring over the ground', look.action, look.bg],
      ['focus ring over the card', look.action, look.surface],
      ['focus ring over a chosen chip', look.action, look.bg],
    ];
    for (const [what, fg, bg] of edges) {
      expect(ratio(fg, bg), `${what} (${look.name})`).toBeGreaterThanOrEqual(3);
    }
  });
});

// ---- stylesheet ----------------------------------------------------------------------

describe('stylesheet', () => {
  const css = read('src/styles/main-flow.css');

  it('writes no colour of its own and animates only transform and opacity', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/);
    const keyframes = [...css.matchAll(/@keyframes\s+[\w-]+\s*\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)];
    expect(keyframes.length).toBeGreaterThanOrEqual(4);
    for (const block of keyframes) {
      const properties = [...block[1].matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
      for (const property of properties) expect(['opacity', 'transform']).toContain(property);
    }
  });

  it('keeps 44 pixel targets, a 2 pixel focus ring and the three width ranges', () => {
    expect(tokens).toContain('--target-min: 44px;');
    for (const selector of ['.chip', '.btn', '.still-control', '.top-link']) {
      const escaped = selector.replace('.', '\\.');
      const block = new RegExp(`(?:^|\\n)${escaped}(?:,[^{]*)?\\s*\\{[^}]*\\}`).exec(css);
      expect(block?.[0], selector).toMatch(/var\(--target-min\)/);
    }
    expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid[^}]*outline-offset:\s*2px/);
    expect(css).toContain('(min-width: 640px)');
    expect(css).toContain('(min-width: 1024px)');
    expect(css).toContain('(max-width: 639px)');
    expect(css).toMatch(/:root\[data-still\][^{]*\{[^}]*animation:\s*none/);
  });
});

// ---- sources -------------------------------------------------------------------------

function sourceFiles(dir: string): string[] {
  return readdirSync(resolve(root, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sourceFiles(join(dir, entry.name))
      : entry.name.endsWith('.ts')
        ? [join(dir, entry.name)]
        : [],
  );
}

describe('sources of the frame and the steps', () => {
  const files = [...sourceFiles('src/app'), ...sourceFiles('src/main-flow')];

  it('finds the files it is meant to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(15);
  });

  it('never builds markup from text and never writes to the console', () => {
    for (const file of files) {
      const code = read(file);
      expect(code, file).not.toMatch(
        /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/,
      );
      expect(code, file).not.toMatch(/\bconsole\./);
    }
  });

  it('imports only contract types and the channel from other Units', () => {
    const banned =
      /from\s+['"](?:\.\.\/)+(?:preferences|library|recommender|timer|history|storage|core-logic|timer-and-history)(?:\/[^'"]*)?['"]/;
    for (const file of files) expect(read(file), file).not.toMatch(banned);
  });
});

// ---- the rendered steps --------------------------------------------------------------

describe('rendered steps', () => {
  let h: Harness | undefined;
  afterEach(() => {
    h?.dispose();
    h = undefined;
    vi.restoreAllMocks();
  });

  it('gives every interactive element a test id, in every step', async () => {
    h = await boot();
    const check = (where: string) => {
      const interactive = document.querySelectorAll(
        'button, a[href], [role="radio"], [role="switch"], input, select, textarea',
      );
      expect(interactive.length, where).toBeGreaterThan(0);
      for (const node of interactive) {
        expect(
          node.getAttribute('data-testid'),
          `${where}: ${node.outerHTML.slice(0, 80)}`,
        ).toBeTruthy();
      }
    };
    check('context');
    h.need('time-chip-15').click();
    await h.press('main-button');
    check('card');
    await h.press('try-another-button');
    check('card with reasons');
    await h.press('start-button');
    check('timer');
    await h.press('done-button');
    check('done');
    h.ch.respond('suggestion/request', () => {
      throw new NoFitError('all-packs-off');
    });
    await h.press('another-one-button');
    check('nothing fits');
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelector('header')).not.toBeNull();
    expect(document.querySelectorAll('main')).toHaveLength(1);
  });
});
