import { afterEach, describe, expect, it, vi } from 'vitest';
import { NoFitError, type SuggestedAction } from '../../src/contracts';
import { closestFitNote, noFitMessage } from '../../src/main-flow/notes';
import { durationText } from '../../src/main-flow/labels';
import { boot, settle, type Harness } from './helpers/app-harness';

let h: Harness | undefined;

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
});

const action = (over: Partial<SuggestedAction> = {}): SuggestedAction => ({
  id: 'a1',
  name: 'Take a short walk',
  durationMinutes: 15,
  reason: 'A change of pace helps.',
  packId: 'quick-reset',
  ...over,
});

const ask = async (harness: Harness, time = '15') => {
  harness.need(`time-chip-${time}`).click();
  await harness.press('main-button');
};

describe('Suggestion step', () => {
  it('shows one card with the reason and duration, announces it and focuses Start', async () => {
    h = await boot();
    await ask(h);
    expect(document.querySelectorAll('[data-testid="action-card"]')).toHaveLength(1);
    const card = h.app.card!;
    expect(card.action.durationMinutes).toBeLessThanOrEqual(15);
    expect(h.need('step-heading').tagName).toBe('H1');
    expect(h.need('step-heading').textContent).toBe(card.action.name);
    expect(h.need('card-reason').textContent).toBe(card.action.reason);
    expect(h.need('card-duration').textContent).toMatch(/^About \d+ min$/);
    expect(h.need('action-card').getAttribute('aria-labelledby')).toBe('card-title');
    expect(document.activeElement).toBe(h.need('start-button'));
    expect(h.need('announcer').textContent).toBe(`New suggestion: ${card.action.name}`);
    expect(h.need('context-summary').textContent).toContain(
      'Time 15 min | Medium | Change of pace',
    );
    expect(h.get('fit-note')?.textContent ?? '').not.toContain('only fit');
  });

  it('says what was loosened for a closest fit and offers Change context', async () => {
    h = await boot();
    h.ch.respond('suggestion/request', () => ({
      action: action(),
      fit: 'closest-fit' as const,
      relaxed: ['mode', 'energy'] as Array<'mode' | 'energy'>,
    }));
    await ask(h);
    expect(h.need('fit-note').textContent).toContain(
      'Nothing fit exactly, so mode and energy were loosened.',
    );
    expect(closestFitNote(['mode'])).toBe('Nothing fit exactly, so mode was loosened.');
    expect(closestFitNote(['mode', 'energy', 'time'])).toBe(
      'Nothing fit exactly, so mode, energy and time were loosened.',
    );
    expect(closestFitNote(undefined)).toContain('closest');
    await h.press('change-context-button');
    expect(h.get('time-row')).not.toBeNull();
    expect(h.need('time-chip-15').getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(h.need('time-chip-5'));
  });

  it('says so when the card is the only fit', async () => {
    h = await boot();
    h.ch.respond('suggestion/request', () => ({ action: action(), fit: 'only-fit' as const }));
    await ask(h);
    expect(h.need('fit-note').textContent).toBe('This is the only fit right now.');
    expect(durationText(60)).toBe('About 1 hour');
    expect(durationText(90)).toBe('About 1 hour 30 min');
    expect(durationText(120)).toBe('About 2 hours');
  });

  it('shows a kind message for each reason nothing fits and keeps the choices', async () => {
    h = await boot();
    h.need('energy-chip-high').click();
    h.need('time-chip-30').click();

    h.ch.respond('suggestion/request', () => {
      throw new NoFitError('no-match');
    });
    await h.press('main-button');
    expect(h.need('empty-message').textContent).toBe(noFitMessage('no-match').text);
    expect(h.get('action-card')).toBeNull();
    expect(h.need('context-summary').textContent).toContain('Time 30 min | High');
    await h.press('change-context-button');
    expect(h.need('energy-chip-high').getAttribute('aria-checked')).toBe('true');
    expect(h.need('time-chip-30').getAttribute('aria-checked')).toBe('true');

    h.ch.respond('suggestion/request', () => {
      throw new NoFitError('time-missing');
    });
    await h.press('main-button');
    expect(h.need('kind-note').textContent).toContain('Choose a time first');
    expect(h.get('time-row')).not.toBeNull();

    h.ch.respond('suggestion/request', () => {
      throw new Error('private detail that must not be shown');
    });
    await h.press('main-button');
    expect(h.need('empty-card').textContent).toContain('Nothing came up this time.');
    expect(h.need('empty-card').textContent).not.toContain('private detail');
  });

  it('points to Starter packs when every pack is off', async () => {
    h = await boot();
    for (const pack of (await h.ch.request('library/packs/list', {})).packs) {
      await h.ch.request('preferences/set', { key: 'pack', packId: pack.id, on: false });
    }
    await ask(h);
    expect(h.need('empty-message').textContent).toBe('Turn one on and something will fit.');
    expect(h.need('packs-link').getAttribute('href')).toBe('#/packs');
    expect(document.activeElement).toBe(h.need('step-heading'));
  });

  it('replaces the card on Try another, focuses Start and shows no count', async () => {
    h = await boot();
    await ask(h);
    const first = h.app.card!.action.id;
    const spy = vi.spyOn(h.ch, 'request');
    await h.press('try-another-button');
    expect(spy).toHaveBeenCalledWith('suggestion/next', {});
    expect(h.app.card!.action.id).not.toBe(first);
    expect(document.querySelectorAll('[data-testid="action-card"]')).toHaveLength(1);
    expect(document.activeElement).toBe(h.need('start-button'));
    expect(h.need('step-heading').textContent).toBe(h.app.card!.action.name);
    const text = h.root.textContent ?? '';
    expect(text).not.toMatch(/\b\d+\s*(of|left|tries|rerolls|remaining)\b/i);
    for (let i = 0; i < 12; i += 1) await h.press('try-another-button');
    expect(h.get('action-card')).not.toBeNull();
  });

  it('offers the reasons row only after Try another, and it can be ignored', async () => {
    h = await boot();
    await ask(h);
    expect(h.get('reasons-row')).toBeNull();
    await h.press('try-another-button');
    const row = h.need('reasons-row');
    expect(row.textContent).toContain('About the last one (optional)');
    for (const id of [
      'reason-too-tired',
      'reason-not-in-the-mood',
      'reason-not-possible-now',
      'reason-skip',
    ]) {
      expect(h.get(id)).not.toBeNull();
    }
    // Ignoring it blocks nothing.
    await h.press('try-another-button');
    expect(h.get('reasons-row')).not.toBeNull();
    await h.press('reason-skip');
    expect(h.get('reasons-row')).toBeNull();
    expect(document.activeElement).toBe(h.need('start-button'));
    expect(h.get('done-button')).not.toBeNull();
    expect(h.need('announcer').textContent).toMatch(/^New suggestion/);
  });

  it('replaces the card at once for a reason chip and brings the row back only after Try another', async () => {
    h = await boot();
    await ask(h);
    await h.press('try-another-button');
    const before = h.app.card!.action.id;
    const spy = vi.spyOn(h.ch, 'request');
    await h.press('reason-too-tired');
    expect(spy).toHaveBeenCalledWith('suggestion/next', { reasonChip: 'too-tired' });
    expect(h.app.card!.action.id).not.toBe(before);
    expect(h.get('reasons-row')).toBeNull();
    expect(document.activeElement).toBe(h.need('start-button'));
    await h.press('try-another-button');
    expect(h.get('reasons-row')).not.toBeNull();
  });

  it('shows a name with angle brackets as text', async () => {
    h = await boot();
    const hostile = '<img src=x onerror=alert(1)> & <b>bold</b>';
    h.ch.respond('suggestion/request', () => ({
      action: action({ name: hostile, reason: hostile }),
      fit: 'exact' as const,
    }));
    await ask(h);
    expect(h.need('step-heading').textContent).toBe(hostile);
    expect(h.need('card-reason').textContent).toBe(hostile);
    expect(h.root.querySelector('img, b')).toBeNull();
  });

  it('has the new card in the page and focus moved within 150 milliseconds', async () => {
    h = await boot();
    h.need('time-chip-15').click();
    const main = h.need('main-button');
    const started = performance.now();
    main.click();
    for (let i = 0; i < 200 && document.activeElement !== h.get('start-button'); i += 1) {
      await Promise.resolve();
    }
    const elapsed = performance.now() - started;
    expect(document.activeElement).toBe(h.need('start-button'));
    expect(elapsed).toBeLessThan(150);

    const again = performance.now();
    h.need('try-another-button').click();
    const previous = h.app.card!.action.id;
    for (let i = 0; i < 200 && h.app.card!.action.id === previous; i += 1) await Promise.resolve();
    await settle();
    expect(performance.now() - again).toBeLessThan(150);
    expect(document.activeElement).toBe(h.need('start-button'));
  });
});
