import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NoActiveSessionError } from '../../src/contracts';
import { clockText } from '../../src/main-flow/labels';
import { T0, advance, boot, settle, type Harness } from './helpers/app-harness';

let h: Harness | undefined;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  h?.dispose();
  h = undefined;
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete (window as { matchMedia?: unknown }).matchMedia;
});

const text = (id: string) => h!.need(id).textContent;
const visible = (id: string) => h!.get(id) !== null && !h!.need(id).hidden;

/** Choose a time, ask, and press Start. */
const startTimer = async (harness: Harness, time = '15') => {
  harness.need(`time-chip-${time}`).click();
  await harness.press('main-button');
  await harness.press('start-button');
};

describe('Timer step', () => {
  it('starts with the ring and the time, and focuses Pause', async () => {
    h = await boot();
    const spy = vi.spyOn(h.ch, 'request');
    await startTimer(h);
    const card = h.app.card!.action;
    expect(spy).toHaveBeenCalledWith('timer/start', {
      actionId: card.id,
      seconds: card.durationMinutes * 60,
      actionName: card.name,
      packId: card.packId,
    });
    expect(h.need('step-heading').textContent).toBe(card.name);
    expect(text('timer-time')).toBe(clockText(card.durationMinutes * 60));
    expect(h.need('timer-ring').getAttribute('role')).toBe('timer');
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('running');
    expect(document.activeElement).toBe(h.need('pause-button'));
    expect(h.get('stop-button')).not.toBeNull();
    await advance(h, 3000);
    expect(text('timer-time')).toBe(clockText(card.durationMinutes * 60 - 3));
    // Seconds are never announced.
    expect(text('announcer')).not.toMatch(/\d\d:\d\d/);
  });

  it('pauses with a Resume button and the word paused, then resumes from the time left', async () => {
    h = await boot();
    await startTimer(h);
    const total = h.app.card!.action.durationMinutes * 60;
    await advance(h, 4000);
    const pause = h.need('pause-button');
    await h.press('pause-button');
    expect(h.need('resume-button')).toBe(pause);
    expect(pause.textContent).toBe('Resume');
    expect(text('timer-status')).toBe('paused');
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('paused');
    expect(text('announcer')).toBe('Paused');
    expect(document.activeElement).toBe(pause);
    await advance(h, 5000);
    expect(text('timer-time')).toBe(clockText(total - 4));
    await h.press('resume-button');
    expect(pause.textContent).toBe('Pause');
    expect(text('timer-status')).toBe('');
    expect(text('announcer')).toBe('Resumed');
    await advance(h, 2000);
    expect(text('timer-time')).toBe(clockText(total - 6));
  });

  it('stops back to the same card without counting it as done', async () => {
    h = await boot();
    await startTimer(h);
    const name = h.app.card!.action.name;
    await h.press('stop-button');
    expect(h.need('step-heading').textContent).toBe(name);
    expect(h.get('action-card')).not.toBeNull();
    expect(document.activeElement).toBe(h.need('start-button'));
    expect((await h.ch.request('insights/request', {})).hasData).toBe(false);
    expect((await h.ch.request('timer/get', {})).active).toBe(false);
  });

  it('ends softly with Done and 5 more minutes, no sound, and extends as often as wanted', async () => {
    h = await boot();
    await startTimer(h, '5');
    const total = h.app.card!.action.durationMinutes * 60;
    await advance(h, total * 1000);
    expect(text('timer-time')).toBe('00:00');
    expect(text('timer-status')).toBe('Time is up.');
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('ended');
    expect(visible('done-button')).toBe(true);
    expect(visible('extend-button')).toBe(true);
    expect(visible('pause-button')).toBe(false);
    expect(visible('stop-button')).toBe(false);
    expect(text('announcer')).toBe('Time is up');
    expect(document.activeElement).toBe(h.need('done-button'));
    expect(document.querySelector('audio, video')).toBeNull();

    for (let round = 0; round < 2; round += 1) {
      await h.press('extend-button');
      expect(text('timer-time')).toBe('05:00');
      expect(visible('extend-button')).toBe(false);
      expect(document.activeElement).toBe(h.need('pause-button'));
      await advance(h, 300_000);
      expect(text('timer-status')).toBe('Time is up.');
    }
  });

  it('counts up for an open time, never ends, and can be paused', async () => {
    h = await boot();
    const spy = vi.spyOn(h.ch, 'request');
    await startTimer(h, 'open');
    expect(spy).toHaveBeenCalledWith('timer/start', expect.objectContaining({ seconds: 0 }));
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('open-ended');
    await advance(h, 3000);
    expect(text('timer-time')).toBe('00:03');
    await h.press('pause-button');
    expect(text('timer-status')).toBe('paused');
    await advance(h, 4000);
    expect(text('timer-time')).toBe('00:03');
    await h.press('resume-button');
    await advance(h, 2000);
    expect(text('timer-time')).toBe('00:05');
    await advance(h, 3_600_000);
    expect(visible('done-button')).toBe(true);
    expect(text('timer-status')).toBe('');
    expect(text('timer-time')).toBe('1:00:05');
  });

  it('restores a running, a paused and an ended timer after a reload', async () => {
    const first = await boot();
    await startTimer(first);
    const total = first.app.card!.action.durationMinutes * 60;
    await advance(first, 10_000);
    const fake = first.fake;
    first.dispose();

    h = await boot({ fake, clockStart: T0 + 20_000 });
    expect(h.get('action-card')).toBeNull();
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('running');
    expect(text('timer-time')).toBe(clockText(total - 20));
    expect(text('announcer')).not.toBe('Resumed');
    await advance(h, 2000);
    expect(text('timer-time')).toBe(clockText(total - 22));
    await h.press('pause-button');
    const paused = h.fake;
    h.dispose();

    h = await boot({ fake: paused, clockStart: T0 + 600_000 });
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('paused');
    expect(text('timer-time')).toBe(clockText(total - 22));
    expect(h.need('resume-button').textContent).toBe('Resume');
    expect(document.activeElement).toBe(h.need('resume-button'));
    await h.press('resume-button');
    const resumed = h.fake;
    h.dispose();

    h = await boot({ fake: resumed, clockStart: T0 + 600_000 + (total + 60) * 1000 });
    expect(text('timer-status')).toBe('Time is up.');
    expect(text('timer-time')).toBe('00:00');
    expect(document.activeElement).toBe(h.need('done-button'));
    // After a reload the card is not kept, so Stop would return to Context; Done still works.
    await h.press('done-button');
    expect(h.get('another-one-button')).not.toBeNull();
  });

  it('returns to Context when Stop is pressed after a reload', async () => {
    const first = await boot();
    first.need('time-chip-30').click();
    await first.press('main-button');
    await first.press('start-button');
    const fake = first.fake;
    first.dispose();
    h = await boot({ fake, clockStart: T0 + 5000 });
    await h.press('stop-button');
    expect(h.get('time-row')).not.toBeNull();
    expect(h.need('time-chip-30').getAttribute('aria-checked')).toBe('true');
  });

  it('freezes the ring with the still control and saves the choice', async () => {
    h = await boot();
    await startTimer(h);
    const still = h.need('still-control');
    expect(still.getAttribute('aria-label')).toBe('Stop the gentle movement');
    expect(still.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.hasAttribute('data-still')).toBe(false);
    await h.press('still-control');
    expect(still.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-still')).toBe('true');
    expect((await h.ch.request('preferences/get', {})).theme.stillMotion).toBe(true);
    await h.press('still-control');
    expect(document.documentElement.hasAttribute('data-still')).toBe(false);
    expect((await h.ch.request('preferences/get', {})).theme.stillMotion).toBe(false);
  });

  it('starts frozen when the device asks for reduced motion, and everything still works', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia;
    h = await boot();
    expect(document.documentElement.getAttribute('data-still')).toBe('true');
    await startTimer(h);
    expect(h.need('still-control').getAttribute('aria-pressed')).toBe('true');
    await h.press('pause-button');
    expect(text('timer-status')).toBe('paused');
    await h.press('resume-button');
    await advance(h, 1000);
    expect(h.need('timer-ring').getAttribute('data-state')).toBe('running');
  });

  it('shows a plain note when the timer cannot start or change, and returns to Context with no timer', async () => {
    h = await boot();
    h.need('time-chip-15').click();
    await h.press('main-button');
    h.fake.failWrites = true;
    await h.press('start-button');
    expect(h.need('kind-note').textContent).toContain('timer could not start');
    expect(h.get('action-card')).not.toBeNull();
    h.fake.failWrites = false;
    await h.press('start-button');
    h.fake.failWrites = true;
    await h.press('pause-button');
    expect(h.need('kind-note').textContent).toContain('could not change');
    h.fake.failWrites = false;
    h.ch.respond('timer/control', () => {
      throw new NoActiveSessionError();
    });
    await h.press('pause-button');
    expect(h.get('time-row')).not.toBeNull();
  });
});

describe('ring update cost', () => {
  it('redraws the time in under 4 milliseconds', async () => {
    vi.useRealTimers();
    h = await boot();
    await startTimer(h);
    await settle();
    const runs = 20;
    const started = performance.now();
    for (let i = 0; i < runs; i += 1) {
      h.ch.publish('timer/tick', { state: 'running', openEnded: false, secondsLeft: 800 - i });
    }
    expect((performance.now() - started) / runs).toBeLessThan(4);
    expect(text('timer-time')).toBe(clockText(800 - (runs - 1)));
  });
});
