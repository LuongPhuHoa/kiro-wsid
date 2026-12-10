import { afterEach, describe, expect, it, vi } from 'vitest';
import { boot, settle, type Harness } from './helpers/app-harness';

let h: Harness | undefined;

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
});

const checked = (testid: string) => h!.need(testid).getAttribute('aria-checked');

describe('Context step', () => {
  it('selects nothing for time on a first visit and preselects Medium and Change of pace', async () => {
    h = await boot();
    for (const value of ['5', '15', '30', '60', 'open'])
      expect(checked(`time-chip-${value}`)).toBe('false');
    expect(checked('energy-chip-medium')).toBe('true');
    expect(checked('mode-chip-change-of-pace')).toBe('true');
    expect(h.need('main-button').getAttribute('aria-disabled')).toBe('true');
    expect(h.need('step-heading').textContent).toBe(
      'How much time and energy do you have right now?',
    );
    // The first time chip is the tab stop and takes focus on open.
    expect(document.activeElement).toBe(h.need('time-chip-5'));
    // The load entrance runs once per page load.
    expect(h.need('step-heading').classList.contains('entrance-heading')).toBe(true);
  });

  it('selects the saved choices on a returning visit and needs one tap', async () => {
    const first = await boot();
    first.need('time-chip-30').click();
    first.need('energy-chip-high').click();
    first.need('mode-chip-unwind').click();
    await settle();
    const fake = first.fake;
    first.dispose();

    h = await boot({ fake });
    expect(checked('time-chip-30')).toBe('true');
    expect(checked('energy-chip-high')).toBe('true');
    expect(checked('mode-chip-unwind')).toBe('true');
    expect(h.need('main-button').hasAttribute('aria-disabled')).toBe(false);
    expect(document.activeElement).toBe(h.need('time-chip-30'));
    await h.press('main-button');
    expect(h.get('action-card')).not.toBeNull();
  });

  it('shows a kind note for a missing time, keeps the other choices and asks for nothing', async () => {
    h = await boot();
    const spy = vi.spyOn(h.ch, 'request');
    h.need('energy-chip-high').click();
    await h.press('main-button');
    expect(h.need('kind-note').textContent).toContain('Choose a time first');
    expect(h.need('announcer').textContent).toContain('Choose a time first');
    expect(checked('energy-chip-high')).toBe('true');
    expect(checked('mode-chip-change-of-pace')).toBe('true');
    expect(spy.mock.calls.some(([topic]) => topic === 'suggestion/request')).toBe(false);
    // Choosing a time clears the note and makes the button ready.
    h.need('time-chip-5').click();
    expect(h.get('kind-note')).toBeNull();
    expect(h.need('main-button').hasAttribute('aria-disabled')).toBe(false);
  });

  it('saves each choice as it is made', async () => {
    h = await boot();
    h.need('time-chip-60').click();
    h.need('energy-chip-low').click();
    h.need('mode-chip-bored').click();
    await settle();
    const saved = await h.ch.request('preferences/get', {});
    expect(saved.context).toEqual({ time: '60', energy: 'low', mode: 'bored' });
    expect(checked('time-chip-60')).toBe('true');
  });

  it('keeps a choice and shows a plain note when it cannot be saved', async () => {
    h = await boot();
    h.fake.failWrites = true;
    h.need('mode-chip-focus').click();
    await settle();
    expect(checked('mode-chip-focus')).toBe('true');
    expect(h.need('status-note').textContent).toContain('could not be saved');
    expect(h.need('status-note').textContent).not.toMatch(/quota|error|storage/i);
    h.fake.failWrites = false;
    h.need('mode-chip-unwind').click();
    await settle();
    expect((await h.ch.request('preferences/get', {})).context.mode).toBe('unwind');
  });

  it('names an unreadable timer record once and goes on', async () => {
    h = await boot({ before: ({ fake }) => fake.data.set('wsid:v1:active-session', '{broken') });
    expect(document.querySelectorAll('[data-testid="status-note"]')).toHaveLength(1);
    expect(h.need('status-note').textContent).toContain('could not be read');
    h.need('time-chip-5').click();
    await h.press('main-button');
    expect(h.get('action-card')).not.toBeNull();
    expect(h.get('status-note')).toBeNull();
  });

  it('reaches the main button with the keyboard alone, in order', async () => {
    h = await boot();
    const order = [...document.querySelectorAll<HTMLElement>('button, a[href]')]
      .filter((node) => node.tabIndex >= 0 && node.getAttribute('aria-hidden') !== 'true')
      .map((node) => node.dataset.testid);
    const start = order.indexOf('time-chip-5');
    expect(order.slice(start)).toEqual([
      'time-chip-5',
      'energy-chip-medium',
      'mode-chip-change-of-pace',
      'main-button',
    ]);
    const chip = h.need('time-chip-5');
    chip.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(h.need('time-chip-15'));
    expect(checked('time-chip-15')).toBe('true');
    h.need('main-button').focus();
    h.need('main-button').click();
    await settle();
    expect(h.get('action-card')).not.toBeNull();
  });
});
