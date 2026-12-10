import { afterEach, describe, expect, it, vi } from 'vitest';
import { boot, settle, T0, type Harness } from './helpers/app-harness';

let h: Harness | undefined;

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
});

const showCard = async (harness: Harness, time = '15') => {
  harness.need(`time-chip-${time}`).click();
  await harness.press('main-button');
};

const savedFinishes = (harness: Harness): Array<{ finishedAt: string; packId?: string }> => {
  const raw = harness.fake.data.get('wsid:v1:completion-records');
  return raw ? (JSON.parse(raw) as { records: [] }).records : [];
};

describe('Done step', () => {
  it('saves a finish when Done is pressed on the card', async () => {
    h = await boot();
    const spy = vi.spyOn(h.ch, 'request');
    await showCard(h);
    const pack = h.app.card!.action.packId;
    await h.press('done-button');
    expect(spy).toHaveBeenCalledWith('history/record', {
      finishedAt: new Date(T0).toISOString(),
      packId: pack,
    });
    expect(h.need('step-heading').textContent).toBe('Nicely done.');
    expect(savedFinishes(h)).toHaveLength(1);
    expect((await h.ch.request('insights/request', {})).hasData).toBe(true);
  });

  it('leaves the pack out for the person\u2019s own action', async () => {
    h = await boot();
    h.ch.respond('suggestion/request', () => ({
      action: {
        id: 'mine-1',
        name: 'Read ten pages',
        durationMinutes: 10,
        reason: 'Yours.',
        packId: '',
      },
      fit: 'exact' as const,
    }));
    await showCard(h);
    await h.press('done-button');
    expect(savedFinishes(h)).toHaveLength(1);
    expect(savedFinishes(h)[0].packId).toBeUndefined();
  });

  it('stops a running timer when Done is pressed on it', async () => {
    h = await boot();
    await showCard(h);
    await h.press('start-button');
    expect((await h.ch.request('timer/get', {})).active).toBe(true);
    await h.press('done-button');
    expect(h.need('step-heading').textContent).toBe('Nicely done.');
    expect((await h.ch.request('timer/get', {})).active).toBe(false);
    expect(h.fake.data.has('wsid:v1:active-session')).toBe(false);
    expect(savedFinishes(h)).toHaveLength(1);
  });

  it('shows one quiet line, no counter, and focuses Another one', async () => {
    h = await boot();
    await showCard(h);
    await h.press('done-button');
    const step = h.need('step-heading').closest('section')!;
    expect(h.need('done-line').textContent).toBe('A quiet moment. Nothing to count.');
    expect(step.textContent).not.toMatch(/\d/);
    expect(step.textContent).not.toMatch(/streak|score|total|so far/i);
    expect(document.activeElement).toBe(h.need('another-one-button'));
    expect(h.get('rest-button')).not.toBeNull();
  });

  it('treats a second press in a moment as the same finish', async () => {
    h = await boot();
    await showCard(h);
    const done = h.need('done-button');
    done.click();
    done.click();
    await settle();
    expect(savedFinishes(h)).toHaveLength(1);
    expect(h.need('step-heading').textContent).toBe('Nicely done.');
  });

  it('shows a new card for the same context on Another one', async () => {
    h = await boot();
    await showCard(h, '30');
    const first = h.app.card!.action.id;
    await h.press('done-button');
    await h.press('another-one-button');
    expect(h.get('action-card')).not.toBeNull();
    expect(h.app.card!.action.id).not.toBe(first);
    expect(h.app.card!.action.durationMinutes).toBeLessThanOrEqual(30);
    expect(h.need('context-summary').textContent).toContain('Time 30 min');
    expect(document.activeElement).toBe(h.need('start-button'));
  });

  it('returns to Context with the saved choices on Rest', async () => {
    h = await boot();
    h.need('energy-chip-low').click();
    await showCard(h, '5');
    await h.press('done-button');
    await h.press('rest-button');
    expect(h.get('time-row')).not.toBeNull();
    expect(h.need('time-chip-5').getAttribute('aria-checked')).toBe('true');
    expect(h.need('energy-chip-low').getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(h.need('time-chip-5'));
    expect(h.need('step-heading').classList.contains('entrance-heading')).toBe(false);
  });

  it('shows the Done step with a plain note and stops the timer when the finish cannot be saved', async () => {
    h = await boot();
    await showCard(h);
    await h.press('start-button');
    h.fake.failWrites = true;
    await h.press('done-button');
    expect(h.need('step-heading').textContent).toBe('Nicely done.');
    expect(h.need('status-note').textContent).toContain('could not be saved');
    expect(h.need('status-note').textContent).not.toMatch(/quota|storage|error/i);
    h.fake.failWrites = false;
    expect((await h.ch.request('timer/get', {})).active).toBe(false);
    expect(savedFinishes(h)).toHaveLength(0);
    expect((await h.ch.request('insights/request', {})).hasData).toBe(false);
  });
});
