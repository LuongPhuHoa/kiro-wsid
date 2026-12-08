import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('base styles', () => {
  it('defines every dealt token', () => {
    const css = read('src/styles/tokens.css').toLowerCase();
    const dealt: Record<string, string> = {
      '--p-bg': '#fffdf0',
      '--p-surface': '#f6f1e0',
      '--p-ink': '#5c4534',
      '--p-muted': '#7a6551',
      '--p-action': '#5c4534',
      '--p-inv-bg': '#5c4534',
      '--p-inv-surface': '#675040',
      '--p-inv-ink': '#fffdf0',
      '--p-inv-muted': '#d4ccbd',
    };
    for (const [name, value] of Object.entries(dealt)) {
      expect(css).toContain(`${name}: ${value};`);
    }
    expect(css).toContain('prefers-color-scheme: dark');
    expect(css).toContain("[data-theme='dark']");
  });

  it('stops all motion under reduced motion', () => {
    const css = read('src/styles/base.css');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toMatch(/animation:\s*none\s*!important/);
    expect(css).toMatch(/transition:\s*none\s*!important/);
  });

  it('uses saved font files and no font service link', () => {
    const css = read('src/styles/fonts.css');
    const files = [...css.matchAll(/url\('\/fonts\/([^']+)'\)/g)].map((m) => m[1]);
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const f of files) expect(existsSync(resolve(root, 'public/fonts', f))).toBe(true);
    expect(css).not.toMatch(/https?:/);
    expect(read('index.html')).not.toMatch(/fonts\.(googleapis|gstatic)|<link[^>]+https?:/);
  });
});
