import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MessageChannel,
  NoActiveSessionError,
  StorageFullError,
  type TimerStateNotice,
  type TimerTickNotice,
} from '../../src/contracts';
import { TimerSession } from '../../src/timer';
import { FakeStorage, installFakeStorage } from './helpers/fake-storage';

const KEY = 'wsid:v1:active-session';
const T0 = Date.parse('2025-06-01T10:00:00.000Z');
const HOUR = 3600 * 1000;

let fake: FakeStorage;
let now: number;
let ch: MessageChannel;
let timer: TimerSession;
let states: TimerStateNotice[];
let ticks: TimerTickNotice[];

const clock = () => now;
const advance = (seconds: number) => {
  now += seconds * 1000;
};
const start = (seconds: number, extra: Record<string, unknown> = {}) =>
  ch.request('timer/start', { actionId: 'a1', seconds, ...extra });
const control = (command: 'pause' | 'resume' | 'stop' | 'extend') =>
  ch.request('timer/control', { command });
const get = () => ch.request('timer/get', {});
const saved = () => JSON.parse(fake.data.get(KEY) as string);

/** A second visit: a new TimerSession on its own channel reads what the first one saved. */
function reload(): { timer2: TimerSession; ch2: MessageChannel } {
  const ch2 = new MessageChannel();
  const timer2 = new TimerSession(ch2, clock);
  timer2.register();
  return { timer2, ch2 };
}

beforeEach(() => {
  fake = installFakeStorage();
  now = T0;
  ch = new MessageChannel();
  timer = new TimerSession(ch, clock);
  timer.register();
  states = [];
  ticks = [];
  ch.subscribe('timer/state', (n) => states.push(n));
  ch.subscribe('timer/tick', (n) => ticks.push(n));
});

afterEach(() => {
  timer.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('starting (BR1.1 to BR1.3)', () => {
  it('starts a countdown from an end moment and saves it', async () => {
    const reply = await start(300, { actionName: 'Stretch', packId: 'calm-pack' });
    expect(reply).toEqual({ state: 'running' });
    const record = saved();
    expect(record).toMatchObject({
      actionId: 'a1',
      actionName: 'Stretch',
      packId: 'calm-pack',
      openEnded: false,
      state: 'running',
      totalSeconds: 300,
      endsAt: new Date(T0 + 300_000).toISOString(),
    });
    expect(states).toEqual([
      {
        state: 'running',
        openEnded: false,
        actionId: 'a1',
        actionName: 'Stretch',
        packId: 'calm-pack',
        secondsLeft: 300,
      },
    ]);
  });

  it('starts an open-ended timer that counts up', async () => {
    expect(await start(0)).toEqual({ state: 'open-ended' });
    expect(saved()).toMatchObject({ openEnded: true, elapsedSeconds: 0, totalSeconds: 0 });
    advance(90);
    const reply = await get();
    expect(reply).toMatchObject({ active: true, state: 'open-ended', elapsedSeconds: 90 });
    expect(reply.secondsLeft).toBeUndefined();
  });

  it('refuses bad seconds and bad ids, and saves nothing', async () => {
    const bad: Record<string, unknown>[] = [
      { seconds: -1 },
      { seconds: 1.5 },
      { seconds: 14401 },
      { seconds: '5' },
      { seconds: Number.NaN },
      { actionId: '' },
      { actionId: 'x'.repeat(65) },
      { actionName: '   ' },
      { actionName: 'n'.repeat(61) },
      { packId: 'Bad Pack' },
    ];
    for (const patch of bad) {
      const request = { actionId: 'a1', seconds: 60, ...patch };
      await expect(ch.request('timer/start', request as never)).rejects.toBeInstanceOf(RangeError);
    }
    await expect(
      ch.request('timer/start', { actionId: 'a1', seconds: 60, packId: 'Bad' }),
    ).rejects.toThrow(/packId/);
    await expect(start(14401)).rejects.toThrow(/seconds/);
    expect(fake.data.size).toBe(0);
    expect(states).toEqual([]);
  });

  it('accepts the longest start and a start with a bad request body leaves the timer alone', async () => {
    await start(14400);
    await expect(ch.request('timer/start', null as never)).rejects.toThrow(/actionId/);
    expect(saved().totalSeconds).toBe(14400);
  });

  it('replaces a saved timer with a new one in one write', async () => {
    await start(300);
    const first = saved().id;
    await ch.request('timer/start', { actionId: 'a2', seconds: 600 });
    expect(saved().id).not.toBe(first);
    expect(await get()).toMatchObject({ actionId: 'a2', secondsLeft: 600 });
  });
});

describe('controls (BR2.1 to BR2.5)', () => {
  it('keeps the time left over a pause and resume', async () => {
    await start(300);
    advance(100);
    expect(await control('pause')).toEqual({ state: 'paused' });
    expect(saved()).toMatchObject({ state: 'paused', secondsLeft: 200 });
    expect(saved().endsAt).toBeUndefined();
    advance(1000);
    expect(await get()).toMatchObject({ state: 'paused', secondsLeft: 200 });
    expect(await control('resume')).toEqual({ state: 'running' });
    expect(await get()).toMatchObject({ state: 'running', secondsLeft: 200 });
    advance(50);
    expect((await get()).secondsLeft).toBe(150);
  });

  it('keeps the time counted over a pause and resume of an open-ended timer', async () => {
    await start(0);
    advance(30);
    await control('pause');
    advance(500);
    expect(await get()).toMatchObject({ state: 'paused', openEnded: true, elapsedSeconds: 30 });
    expect(await control('resume')).toEqual({ state: 'open-ended' });
    advance(10);
    expect((await get()).elapsedSeconds).toBe(40);
  });

  it('lets a countdown at zero end when it is paused', async () => {
    await start(60);
    advance(61);
    expect(await control('pause')).toEqual({ state: 'ended' });
    expect(await get()).toMatchObject({ state: 'ended', secondsLeft: 0 });
    expect(saved().state).toBe('ended');
    expect(states.at(-1)).toMatchObject({ state: 'ended', secondsLeft: 0 });
  });

  it('removes the timer on stop and sends the stopped notice', async () => {
    await start(300);
    expect(await control('stop')).toEqual({ state: 'stopped' });
    expect(fake.data.has(KEY)).toBe(false);
    expect(fake.data.has('wsid:v1:completion-records')).toBe(false);
    expect(await get()).toEqual({ active: false, unreadable: [] });
    expect(states.at(-1)).toEqual({ state: 'stopped' });
  });

  it('adds 5 minutes each time a countdown has ended', async () => {
    await start(60);
    advance(60);
    expect(await control('extend')).toEqual({ state: 'running' });
    expect(await get()).toMatchObject({ state: 'running', secondsLeft: 300 });
    expect(saved().totalSeconds).toBe(360);
    advance(300);
    await control('extend');
    expect(saved().totalSeconds).toBe(660);
    expect((await get()).secondsLeft).toBe(300);
  });

  it('changes nothing when extend, pause or resume do not apply', async () => {
    await start(300);
    const writes = vi.spyOn(fake, 'setItem');
    expect(await control('extend')).toEqual({ state: 'running' });
    expect(await control('resume')).toEqual({ state: 'running' });
    await control('pause');
    writes.mockClear();
    const before = fake.data.get(KEY);
    expect(await control('pause')).toEqual({ state: 'paused' });
    expect(await control('extend')).toEqual({ state: 'paused' });
    expect(writes).not.toHaveBeenCalled();
    expect(fake.data.get(KEY)).toBe(before);
  });

  it('refuses a control with no timer, and an unknown command', async () => {
    await expect(control('pause')).rejects.toBeInstanceOf(NoActiveSessionError);
    await expect(control('stop')).rejects.toBeInstanceOf(NoActiveSessionError);
    await start(60);
    await expect(ch.request('timer/control', { command: 'explode' } as never)).rejects.toThrow(
      RangeError,
    );
    expect(saved().state).toBe('running');
  });
});

describe('ending and ticking (BR3.1, BR3.2)', () => {
  it('ends a countdown once, by the clock, and ticks stop', async () => {
    vi.useFakeTimers();
    await start(3);
    for (let i = 0; i < 6; i++) {
      advance(1);
      vi.advanceTimersByTime(1000);
    }
    expect(states.filter((s) => s.state === 'ended')).toHaveLength(1);
    expect(ticks.map((t) => t.secondsLeft)).toEqual([2, 1]);
    expect(saved().state).toBe('ended');
    expect(await get()).toMatchObject({ state: 'ended', secondsLeft: 0 });
  });

  it('sends ticks that carry numbers only', async () => {
    vi.useFakeTimers();
    await start(10);
    advance(1);
    vi.advanceTimersByTime(1000);
    expect(ticks).toEqual([{ state: 'running', openEnded: false, secondsLeft: 9 }]);
    await start(0);
    ticks.length = 0;
    advance(1);
    vi.advanceTimersByTime(1000);
    expect(ticks).toEqual([{ state: 'open-ended', openEnded: true, elapsedSeconds: 1 }]);
  });

  it('stops ticking while paused', async () => {
    vi.useFakeTimers();
    await start(60);
    await control('pause');
    advance(5);
    vi.advanceTimersByTime(5000);
    expect(ticks).toEqual([]);
  });

  it('refreshes updatedAt every 5 minutes while a timer is saved', async () => {
    vi.useFakeTimers();
    await start(0);
    advance(300);
    vi.advanceTimersByTime(300_000);
    expect(saved().updatedAt).toBe(new Date(now).toISOString());
    await control('pause');
    advance(300);
    vi.advanceTimersByTime(300_000);
    expect(saved().updatedAt).toBe(new Date(now).toISOString());
  });

  it('reports a clock-driven write that fails once and does not throw', async () => {
    vi.useFakeTimers();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await start(2);
    fake.failWrites = true;
    advance(2);
    expect(() => vi.advanceTimersByTime(1000)).not.toThrow();
    advance(300);
    vi.advanceTimersByTime(300_000); // the refresh also fails, and is not reported again
    expect(spy).toHaveBeenCalledTimes(1);
    expect(await get()).toMatchObject({ state: 'ended', secondsLeft: 0 });
    expect(saved().state).toBe('running'); // never saved; restored as ended after a reload
    fake.failWrites = false;
    const { ch2 } = reload();
    expect(await ch2.request('timer/get', {})).toMatchObject({ active: true, state: 'ended' });
  });
});

describe('restoring after a reload (BR4.1 to BR4.5)', () => {
  it('restores a running countdown with the time left, and its notice follows the reply', async () => {
    await start(300, { actionName: 'Walk' });
    advance(100);
    const { timer2, ch2 } = reload();
    const events: string[] = [];
    ch2.subscribe('timer/state', (n) => events.push(`notice:${n.state}`));
    const reply = await ch2.request('timer/get', {});
    events.push('reply');
    expect(reply).toMatchObject({
      active: true,
      state: 'running',
      openEnded: false,
      actionName: 'Walk',
      secondsLeft: 200,
      unreadable: [],
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(events).toEqual(['reply', 'notice:running']);
    await ch2.request('timer/get', {});
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(events).toEqual(['reply', 'notice:running']); // one notice only
    timer2.dispose();
  });

  it('restores a paused timer, an ended timer and a running open-ended timer', async () => {
    await start(300);
    advance(60);
    await control('pause');
    let r = reload();
    expect(await r.ch2.request('timer/get', {})).toMatchObject({
      state: 'paused',
      secondsLeft: 240,
    });
    r.timer2.dispose();

    await control('resume');
    advance(300); // the countdown ends while the page is closed
    r = reload();
    expect(await r.ch2.request('timer/get', {})).toMatchObject({
      state: 'ended',
      secondsLeft: 0,
    });
    expect(saved().state).toBe('ended');
    r.timer2.dispose();

    await start(0);
    advance(120); // counts as time spent
    r = reload();
    expect(await r.ch2.request('timer/get', {})).toMatchObject({
      state: 'open-ended',
      elapsedSeconds: 120,
    });
    r.timer2.dispose();
  });

  it('keeps a timer that waited exactly 12 hours and drops one that waited a second more', async () => {
    await start(600);
    await control('pause');
    advance(12 * 3600);
    let r = reload();
    expect(await r.ch2.request('timer/get', {})).toMatchObject({ active: true, state: 'paused' });
    r.timer2.dispose();
    advance(1);
    r = reload();
    expect(await r.ch2.request('timer/get', {})).toEqual({ active: false, unreadable: [] });
    expect(fake.data.has(KEY)).toBe(false);
    r.timer2.dispose();
  });

  it('counts the wait of a running countdown from its end', async () => {
    await start(600);
    now = T0 + 600_000 + 12 * HOUR;
    let r = reload();
    expect(await r.ch2.request('timer/get', {})).toMatchObject({ active: true, state: 'ended' });
    r.timer2.dispose();
    fake.data.clear();
    now = T0;
    await start(600);
    now = T0 + 600_000 + 12 * HOUR + 1000;
    r = reload();
    expect((await r.ch2.request('timer/get', {})).active).toBe(false);
    r.timer2.dispose();
  });

  it('starts clean and names an unreadable or invalid record once', async () => {
    const bad = [
      'not json',
      JSON.stringify({ id: 'x', actionId: 'a', openEnded: false, state: 'weird' }),
      JSON.stringify([1, 2]),
      JSON.stringify({
        id: 'x',
        actionId: 'a',
        openEnded: false,
        state: 'paused',
        totalSeconds: 60,
        secondsLeft: 61,
        updatedAt: new Date(T0).toISOString(),
      }),
      JSON.stringify({
        id: 'x',
        actionId: 'a',
        openEnded: true,
        state: 'running',
        totalSeconds: 0,
        elapsedSeconds: 0,
        runStartedAt: new Date(T0 + 6 * 60_000).toISOString(),
        updatedAt: new Date(T0).toISOString(),
      }),
    ];
    for (const raw of bad) {
      fake.data.set(KEY, raw);
      const r = reload();
      expect(await r.ch2.request('timer/get', {})).toEqual({
        active: false,
        unreadable: ['active-session'],
      });
      expect(await r.ch2.request('timer/get', {})).toEqual({ active: false, unreadable: [] });
      expect(fake.data.get(KEY)).toBe(raw); // left alone until the next start
      r.timer2.dispose();
    }
  });

  it('rejects further bad saved fields', async () => {
    await start(300, { actionName: 'Walk', packId: 'calm-pack' });
    const good = saved();
    const variants: Record<string, unknown>[] = [
      { ...good, id: '' },
      { ...good, actionId: 5 },
      { ...good, actionName: '' },
      { ...good, packId: 'Bad Pack' },
      { ...good, openEnded: 'no' },
      { ...good, totalSeconds: -1 },
      { ...good, totalSeconds: 0 },
      { ...good, updatedAt: 'nope' },
      { ...good, updatedAt: new Date(T0 + 6 * 60_000).toISOString() },
      { ...good, endsAt: new Date(T0 + 300_000 + 6 * 60_000).toISOString() },
      { ...good, endsAt: undefined },
      { ...good, state: 'paused', secondsLeft: 1.5 },
      { ...good, openEnded: true, totalSeconds: 0, state: 'ended' },
      { ...good, openEnded: true, totalSeconds: 0, elapsedSeconds: -1 },
      { ...good, openEnded: true, totalSeconds: 0, elapsedSeconds: 0, runStartedAt: 'nope' },
    ];
    for (const variant of variants) {
      fake.data.set(KEY, JSON.stringify(variant));
      const r = reload();
      expect((await r.ch2.request('timer/get', {})).unreadable).toEqual(['active-session']);
      r.timer2.dispose();
    }
  });

  it('never makes a number below 0 or above the countdown length, and never counts back', async () => {
    await start(300);
    now = T0 - 10 * 60_000; // the clock moves back
    expect((await get()).secondsLeft).toBe(300);
    now = T0 + 400_000;
    expect((await get()).secondsLeft).toBe(0);
    await start(0);
    now = T0 + 400_000 - 3600_000; // back an hour before the start
    expect((await get()).elapsedSeconds).toBe(0);
  });

  it('reports a failed removal of a stale timer once and carries on', async () => {
    await start(600);
    await control('pause');
    advance(13 * 3600);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fake.removeItem = () => {
      throw new Error('blocked');
    };
    const r = reload();
    expect((await r.ch2.request('timer/get', {})).active).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
    r.timer2.dispose();
  });

  it('restores before a control that arrives first', async () => {
    await start(300);
    advance(10);
    const r = reload();
    expect(await r.ch2.request('timer/control', { command: 'pause' })).toEqual({
      state: 'paused',
    });
    r.timer2.dispose();
  });
});

describe('writes the caller asked for (BR4.6)', () => {
  it('leaves the timer as it was when a write is refused', async () => {
    await start(300);
    const before = fake.data.get(KEY);
    const seen = states.length;
    fake.failWrites = true;
    await expect(control('pause')).rejects.toBeInstanceOf(StorageFullError);
    await expect(ch.request('timer/start', { actionId: 'a2', seconds: 60 })).rejects.toBeInstanceOf(
      StorageFullError,
    );
    fake.removeItem = () => {
      throw new Error('blocked');
    };
    await expect(control('stop')).rejects.toBeInstanceOf(StorageFullError);
    expect(fake.data.get(KEY)).toBe(before);
    expect(states).toHaveLength(seen);
    expect(await get()).toMatchObject({ state: 'running', actionId: 'a1', secondsLeft: 300 });
  });
});

describe('closing after a finish (BR3.3)', () => {
  it('clears the timer, sends the stopped notice and never throws', async () => {
    await start(300);
    timer.close();
    expect(fake.data.has(KEY)).toBe(false);
    expect(states.at(-1)).toEqual({ state: 'stopped' });
    expect(await get()).toEqual({ active: false, unreadable: [] });
    expect(() => timer.close()).not.toThrow();
  });

  it('clears it in memory, reports once and tries the removal again when it fails', async () => {
    await start(300);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const realRemove = fake.removeItem.bind(fake);
    fake.removeItem = () => {
      throw new Error('blocked');
    };
    timer.close();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(await get()).toEqual({ active: false, unreadable: [] });
    expect(fake.data.has(KEY)).toBe(true);
    fake.removeItem = realRemove;
    await get(); // the next load retries the removal
    expect(fake.data.has(KEY)).toBe(false);
  });

  it('closes a timer that was saved by an earlier visit', async () => {
    await start(300);
    const r = reload();
    r.timer2.close();
    expect(fake.data.has(KEY)).toBe(false);
    r.timer2.dispose();
  });
});
