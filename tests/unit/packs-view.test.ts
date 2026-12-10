import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderPacksView } from '../../src/packs';
import { boot, settle, type Harness } from './helpers/app-harness';
import { PREFS_KEY } from './helpers/fake-storage';

let h: Harness | undefined;

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
});

/** Start the app with the Starter packs view mounted through the frame, and open it. */
async function start(options: Parameters<typeof boot>[0] = {}): Promise<Harness> {
  const harness = await boot(options);
  harness.app.mountView({
    id: 'packs',
    title: 'Starter packs',
    render: (root) => renderPacksView(root, { frame: harness.app, channel: harness.ch }),
  });
  h = harness;
  await open(harness);
  return harness;
}

async function open(harness: Harness): Promise<void> {
  window.location.hash = '#/packs';
  await settle();
  await settle();
  expect(harness.get('packs-heading')).not.toBeNull();
}

async function leave(): Promise<void> {
  window.location.hash = '';
  await settle();
}

const checked = (testid: string) => h?.need(testid).getAttribute('aria-checked');

describe('Starter packs view', () => {
  it('shows the five packs, all on, and the kind filter on All for a first visit', async () => {
    const harness = await start();
    const switches = harness.root.ownerDocument.querySelectorAll('[role="switch"]');
    expect(switches).toHaveLength(5);
    for (const node of switches) expect(node.getAttribute('aria-checked')).toBe('true');
    expect(checked('kind-chip-all')).toBe('true');
    expect(harness.get('packs-off-note')).toBeNull();
    expect(document.querySelectorAll('h1[data-testid="packs-heading"]')).toHaveLength(1);
    expect(document.activeElement).toBe(harness.need('packs-heading'));
  });

  it('saves a switch and shows it as left when the view is opened again', async () => {
    const harness = await start();
    await harness.press('pack-switch-quick-reset');
    expect(checked('pack-switch-quick-reset')).toBe('false');
    expect(JSON.parse(harness.fake.data.get(PREFS_KEY) ?? '{}')).toBeTruthy();
    await leave();
    await open(harness);
    expect(checked('pack-switch-quick-reset')).toBe('false');
    expect(checked('pack-switch-tiny-tidy')).toBe('true');
  });

  it('leaves a switched-off pack out of suggestions', async () => {
    const harness = await start();
    const others = ['deep-work-warmup', 'quick-reset', 'creative-spark', 'weekend-leisure'];
    for (const id of others) await harness.press(`pack-switch-${id}`);
    const reply = await harness.ch.request('suggestion/request', {
      time: '15',
      energy: 'medium',
      mode: 'change-of-pace',
    });
    expect(reply.action.packId).toBe('tiny-tidy');
  });

  it('puts a switch back with a plain note when the save fails', async () => {
    const harness = await start();
    harness.fake.failWrites = true;
    await harness.press('pack-switch-tiny-tidy');
    expect(checked('pack-switch-tiny-tidy')).toBe('true');
    expect(harness.need('packs-status-note').textContent).toMatch(/could not be saved/);
    expect(checked('pack-switch-quick-reset')).toBe('true');
    expect(harness.need('announcer').textContent).toMatch(/could not be saved/);
  });

  it('shows the note in place of the filter when every pack is off, and brings the filter back', async () => {
    const harness = await start();
    const ids = [
      'deep-work-warmup',
      'quick-reset',
      'tiny-tidy',
      'creative-spark',
      'weekend-leisure',
    ];
    await harness.press('kind-chip-watch');
    for (const id of ids) await harness.press(`pack-switch-${id}`);
    expect(harness.need('packs-off-note').textContent).toMatch(/Every pack is off/);
    expect(harness.get('kind-row')).toBeNull();
    await harness.press('pack-switch-quick-reset');
    expect(harness.get('packs-off-note')).toBeNull();
    expect(checked('kind-chip-watch')).toBe('true');
  });

  it('saves the kind filter and restores it when the view is opened again', async () => {
    const harness = await start();
    await harness.press('kind-chip-play');
    expect(checked('kind-chip-play')).toBe('true');
    await leave();
    await open(harness);
    expect(checked('kind-chip-play')).toBe('true');
    expect(checked('kind-chip-all')).toBe('false');
  });

  it('keeps only eat actions in suggestions when the filter is Eat', async () => {
    const harness = await start();
    await harness.press('kind-chip-eat');
    const all = harness.core.library.peekAll();
    for (let i = 0; i < 5; i += 1) {
      const reply = await harness.ch.request('suggestion/request', {
        time: '30',
        energy: 'medium',
        mode: 'unwind',
      });
      expect(all.find((a) => a.id === reply.action.id)?.kind).toBe('eat');
    }
  });

  it('puts the filter back with a plain note when its save fails', async () => {
    const harness = await start();
    harness.fake.failWrites = true;
    await harness.press('kind-chip-watch');
    expect(checked('kind-chip-all')).toBe('true');
    expect(checked('kind-chip-watch')).toBe('false');
    expect(harness.need('packs-status-note').textContent).toMatch(/could not be saved/);
  });

  it('uses native switch buttons, so Space and Enter work, and the filter moves with the arrow keys', async () => {
    const harness = await start();
    const control = harness.need('pack-switch-tiny-tidy');
    expect(control.tagName).toBe('BUTTON');
    expect(control.getAttribute('role')).toBe('switch');
    expect(control.textContent).toContain('Tiny Tidy');
    const all = harness.need('kind-chip-all');
    all.focus();
    all.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle();
    expect(checked('kind-chip-eat')).toBe('true');
    expect(document.activeElement).toBe(harness.need('kind-chip-eat'));
  });

  it('names an unreadable preferences record once and uses the defaults', async () => {
    const harness = await boot({
      before: ({ fake }) => fake.data.set(PREFS_KEY, '{not json'),
    });
    h = harness;
    // The frame's own first read has taken the unreadable name; the view is told again here.
    const first = await harness.ch.request('preferences/get', {});
    expect(first.unreadable).toEqual([]);
    harness.ch.respond('preferences/get', () => ({
      ...first,
      unreadable: ['preferences' as const],
    }));
    harness.app.mountView({
      id: 'packs',
      title: 'Starter packs',
      render: (root) => renderPacksView(root, { frame: harness.app, channel: harness.ch }),
    });
    await open(harness);
    expect(harness.need('packs-status-note').textContent).toMatch(/could not be read/);
    expect(checked('pack-switch-tiny-tidy')).toBe('true');
    expect(checked('kind-chip-all')).toBe('true');
  });

  it('opens within 200 milliseconds', async () => {
    const harness = await boot();
    h = harness;
    harness.app.mountView({
      id: 'packs',
      title: 'Starter packs',
      render: (root) => renderPacksView(root, { frame: harness.app, channel: harness.ch }),
    });
    const begin = performance.now();
    window.location.hash = '#/packs';
    await settle();
    await settle();
    expect(harness.get('pack-switch-tiny-tidy')).not.toBeNull();
    expect(performance.now() - begin).toBeLessThan(200);
  });
});
