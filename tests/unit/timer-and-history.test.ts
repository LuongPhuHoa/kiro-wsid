import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MessageChannel, type TimerStateNotice } from '../../src/contracts';
import { registerTimerAndHistory, type TimerAndHistory } from '../../src/timer-and-history';
import { FakeStorage, installFakeStorage } from './helpers/fake-storage';

const T0 = Date.parse('2025-06-01T10:00:00.000Z');
let fake: FakeStorage;
let now: number;
let ch: MessageChannel;
let app: TimerAndHistory;

beforeEach(() => {
  fake = installFakeStorage();
  now = T0;
  ch = new MessageChannel();
  app = registerTimerAndHistory(ch, () => now);
});

afterEach(() => app.dispose());

describe('timer and history through the channel (contract C3)', () => {
  it('answers every request topic', async () => {
    expect(await ch.request('timer/get', {})).toEqual({ active: false, unreadable: [] });
    expect(await ch.request('timer/start', { actionId: 'a1', seconds: 60 })).toEqual({
      state: 'running',
    });
    expect(await ch.request('timer/control', { command: 'pause' })).toEqual({ state: 'paused' });
    const done = await ch.request('history/record', { finishedAt: new Date(now).toISOString() });
    expect(done.saved).toBe(true);
    expect(await ch.request('insights/request', {})).toMatchObject({ hasData: true });
  });

  it('names an unreadable record once to the caller', async () => {
    fake.data.set('wsid:v1:active-session', 'broken');
    fake.data.set('wsid:v1:completion-records', 'broken');
    expect((await ch.request('timer/get', {})).unreadable).toEqual(['active-session']);
    expect((await ch.request('timer/get', {})).unreadable).toEqual([]);
    expect(await ch.request('insights/request', {})).toEqual({
      hasData: false,
      unreadable: ['completion-records'],
    });
    expect((await ch.request('insights/request', {})).unreadable).toEqual([]);
  });

  it('clears the timer and sends the stopped notice when a finish is recorded', async () => {
    const notices: TimerStateNotice[] = [];
    ch.subscribe('timer/state', (n) => notices.push(n));
    await ch.request('timer/start', { actionId: 'a1', seconds: 300, packId: 'calm-pack' });
    await ch.request('history/record', {
      finishedAt: new Date(now).toISOString(),
      packId: 'calm-pack',
    });
    expect(notices.map((n) => n.state)).toEqual(['running', 'stopped']);
    expect(await ch.request('timer/get', {})).toEqual({ active: false, unreadable: [] });
    expect(fake.data.has('wsid:v1:active-session')).toBe(false);
    expect(fake.data.has('wsid:v1:completion-records')).toBe(true);
  });

  it('sends the reply of the first timer/get before its notice', async () => {
    await ch.request('timer/start', { actionId: 'a1', seconds: 300 });
    app.dispose();
    const ch2 = new MessageChannel();
    app = registerTimerAndHistory(ch2, () => now);
    const events: string[] = [];
    ch2.subscribe('timer/state', () => events.push('notice'));
    const reply = await ch2.request('timer/get', {});
    events.push(reply.active ? 'reply' : 'empty');
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(events).toEqual(['reply', 'notice']);
  });

  it('stops answering when disposed', async () => {
    app.dispose();
    await expect(ch.request('timer/get', {})).rejects.toThrow('No provider');
    await expect(ch.request('history/record', { finishedAt: 'x' })).rejects.toThrow('No provider');
  });
});
