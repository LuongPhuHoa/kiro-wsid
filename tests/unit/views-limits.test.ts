import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { registerViews } from '../../src/views';
import { boot, type Harness } from './helpers/app-harness';
import { bootViews, openView, typeInto } from './helpers/views-harness';

const root = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

// ---- contrast (the same WCAG 2.1 function as tests/unit/main-flow-limits.test.ts) --------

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

describe('contrast of the two views (WCAG 2.1 AA)', () => {
  it.each(LOOKS)(
    'field error text, labels and row text meet 4.5 to 1 in the $name look',
    (look) => {
      const text: Array<[string, Rgb, Rgb]> = [
        ['field error text on the ground', look.ink, look.bg],
        ['field error text on the form card', look.ink, look.surface],
        ['row name on its row', look.ink, look.surface],
        ['row detail on its row', look.muted, look.surface],
        ['pack count on its row', look.muted, look.surface],
        ['hint under a group', look.muted, look.bg],
        ['button text on the action fill', look.actionInk, look.action],
      ];
      for (const [what, fg, bg] of text) {
        expect(ratio(fg, bg), `${what} (${look.name})`).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it.each(LOOKS)('input borders and the switch track meet 3 to 1 in the $name look', (look) => {
    const parts: Array<[string, Rgb, Rgb]> = [
      ['input border on the form card', look.muted, look.surface],
      ['input border on the ground', look.muted, look.bg],
      ['invalid input border on the form card', look.ink, look.surface],
      ['switch track edge, off, on its row', look.muted, look.surface],
      ['switch knob, off, on its row', look.ink, look.surface],
      ['switch track fill, on, against its row', look.action, look.surface],
      ['switch knob, on, on the track fill', look.actionInk, look.action],
      ['focus ring on the form card', look.action, look.surface],
    ];
    for (const [what, fg, bg] of parts) {
      expect(ratio(fg, bg), `${what} (${look.name})`).toBeGreaterThanOrEqual(3);
    }
  });
});

// ---- stylesheet ----------------------------------------------------------------------

describe('stylesheet of the views', () => {
  const css = read('src/styles/views.css');

  it('writes no colour of its own and animates only transform and opacity', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/);
    expect(css).not.toMatch(/@keyframes/);
    for (const [, property] of css.matchAll(/transition:\s*([a-z-]+)/g)) {
      expect(['transform', 'opacity', 'none']).toContain(property);
    }
  });

  it('keeps 44 pixel targets, the three width ranges and one column of switches on a phone', () => {
    expect(css).toMatch(/\.field-input\s*\{[^}]*min-height:\s*var\(--target-min\)/);
    expect(css).toMatch(/\.option\s*\{[^}]*min-height:\s*var\(--target-min\)/);
    expect(css).toContain('(min-width: 640px)');
    expect(css).toContain('(min-width: 1024px)');
    expect(css).toContain('(max-width: 639px)');
    const base = /\.switch-list\s*\{[^}]*grid-template-columns:\s*1fr;/.exec(css);
    expect(base?.[0]).toBeTruthy();
    expect(css).toMatch(/@media \(min-width: 640px\)\s*\{\s*\.switch-list\s*\{[^}]*1fr 1fr/);
  });

  it('slides the knob by transform over 180 milliseconds and stops it under reduced motion and still', () => {
    const main = read('src/styles/main-flow.css');
    expect(main).toMatch(/\.switch-knob\s*\{[^}]*transition:\s*transform 180ms/);
    expect(main).toMatch(/\.switch\[aria-checked='true'\] \.switch-knob\s*\{[^}]*transform:/);
    expect(css).toMatch(
      /prefers-reduced-motion: reduce\)\s*\{\s*\.switch-knob\s*\{[^}]*transition:\s*none/,
    );
    expect(css).toMatch(/:root\[data-still\] \.switch-knob\s*\{[^}]*transition:\s*none/);
  });
});

// ---- sources -------------------------------------------------------------------------

function sourceFiles(path: string): string[] {
  const full = resolve(root, path);
  if (!statSync(full).isDirectory()) return [path];
  return readdirSync(full, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? sourceFiles(join(path, entry.name))
      : entry.name.endsWith('.ts')
        ? [join(path, entry.name)]
        : [],
  );
}

describe('sources of the views', () => {
  const files = [...sourceFiles('src/packs'), ...sourceFiles('src/my-actions'), 'src/views.ts'];

  it('finds the files it is meant to check', () => {
    expect(files.length).toBeGreaterThanOrEqual(9);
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

  it('imports only contract types, the channel and the shared controls', () => {
    const logicUnits =
      /from\s+['"](?:\.\.?\/)+(?:preferences|library|recommender|timer|history|storage|core-logic|timer-and-history)(?:\/[^'"]*)?['"]/;
    const otherMainFlow = /from\s+['"](?:\.\.\/)+main-flow\/(?!controls['"/])[^'"]*['"]/;
    const app = /from\s+['"](?:\.\.?\/)+app(?:\/[^'"]*)?['"]/;
    for (const file of files) {
      const code = read(file);
      expect(code, file).not.toMatch(logicUnits);
      expect(code, file).not.toMatch(otherMainFlow);
      expect(code, file).not.toMatch(app);
    }
  });
});

// ---- registration --------------------------------------------------------------------

describe('registerViews', () => {
  let h: Harness | undefined;
  afterEach(() => {
    h?.dispose();
    h = undefined;
  });

  it('mounts both views and labels both top bar links', async () => {
    h = await boot();
    registerViews(h.app, h.ch);
    expect(h.need('top-link-packs').textContent).toBe('Starter packs');
    expect(h.need('top-link-my-actions').textContent).toBe('My actions');
    await openView(h, 'packs');
    expect(h.need('packs-heading').textContent).toBe('Starter packs');
    await openView(h, 'my-actions');
    expect(h.need('my-actions-heading').textContent).toBe('My actions');
  });
});

// ---- the rendered views --------------------------------------------------------------

describe('rendered views', () => {
  let h: Harness | undefined;
  afterEach(() => {
    h?.dispose();
    h = undefined;
  });

  it('gives every interactive element of both views a test id and each view one h1', async () => {
    h = await bootViews();
    const check = (view: string, id: 'packs' | 'my-actions') => {
      const host = document.querySelector(`[data-testid="view-${id}"]`);
      const interactive = host?.querySelectorAll(
        'button, a[href], [role="radio"], [role="switch"], input, select, textarea',
      );
      expect(interactive?.length, view).toBeGreaterThan(0);
      for (const node of interactive ?? []) {
        expect(
          node.getAttribute('data-testid'),
          `${view}: ${node.outerHTML.slice(0, 80)}`,
        ).toBeTruthy();
      }
      expect(host?.querySelectorAll('h1'), view).toHaveLength(1);
    };
    await openView(h, 'packs');
    check('packs', 'packs');
    await openView(h, 'my-actions');
    check('my-actions (empty)', 'my-actions');
    await h.press('add-action');
    typeInto(h, 'action-name', 'Stretch');
    typeInto(h, 'action-duration', '5');
    h.need('more-options').click();
    check('my-actions (form)', 'my-actions');
    await h.press('save-action');
    check('my-actions (list)', 'my-actions');
    const rowId = (await h.ch.request('library/personal-action/list', {})).actions[0].id;
    await h.press(`delete-${rowId}`);
    check('my-actions (confirm)', 'my-actions');
  });
});
