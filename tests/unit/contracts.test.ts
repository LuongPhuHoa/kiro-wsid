import { describe, expect, it, vi } from 'vitest';
import {
  InvalidActionError,
  MessageChannel,
  NoFitError,
  StorageFullError,
  UnreadableDataError,
} from '../../src/contracts';

const action = { id: 'a1', name: 'Stretch', durationMinutes: 5, reason: 'easy', packId: 'core' };

describe('message channel', () => {
  it('gives a request its reply', async () => {
    const ch = new MessageChannel();
    ch.respond('suggestion/request', () => ({ action, fit: 'exact' as const }));
    const reply = await ch.request('suggestion/request', {
      time: '5',
      energy: 'low',
      mode: 'unwind',
    });
    expect(reply.action.id).toBe('a1');
    expect(reply.fit).toBe('exact');
  });

  it('delivers a notice to all subscribers', () => {
    const ch = new MessageChannel();
    const a = vi.fn();
    const b = vi.fn();
    ch.subscribe('preferences/changed', a);
    ch.subscribe('preferences/changed', b);
    ch.publish('preferences/changed', { key: 'theme' });
    expect(a).toHaveBeenCalledWith({ key: 'theme' });
    expect(b).toHaveBeenCalledWith({ key: 'theme' });
  });

  it('stops delivery after unsubscribe', () => {
    const ch = new MessageChannel();
    const a = vi.fn();
    const off = ch.subscribe('timer/state', a);
    off();
    ch.publish('timer/state', { state: 'running' });
    expect(a).not.toHaveBeenCalled();
  });

  it('sends a handler error back to the requester', async () => {
    const ch = new MessageChannel();
    ch.respond('suggestion/next', () => {
      throw new NoFitError();
    });
    await expect(ch.request('suggestion/next', {})).rejects.toBeInstanceOf(NoFitError);
    await expect(ch.request('timer/start', { actionId: 'x', seconds: 1 })).rejects.toThrow(
      'No provider',
    );
  });

  it('keeps delivering when one listener throws, and does not fail the publisher', () => {
    const ch = new MessageChannel();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const after = vi.fn();
    ch.subscribe('preferences/changed', () => {
      throw new Error('listener broke');
    });
    ch.subscribe('preferences/changed', after);
    expect(() => ch.publish('preferences/changed', { key: 'kind' })).not.toThrow();
    expect(after).toHaveBeenCalledWith({ key: 'kind' });
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('carries the timer and history additions of contract C3', async () => {
    const ch = new MessageChannel();
    const tick = vi.fn();
    const state = vi.fn();
    ch.subscribe('timer/tick', tick);
    ch.subscribe('timer/state', state);
    ch.respond('timer/start', ({ actionId, actionName, packId }) => {
      ch.publish('timer/state', {
        state: 'running',
        openEnded: false,
        actionId,
        actionName,
        packId,
        secondsLeft: 60,
      });
      ch.publish('timer/tick', { state: 'running', openEnded: false, secondsLeft: 59 });
      return { state: 'running' as const };
    });
    ch.respond('timer/get', () => ({ active: false, unreadable: ['active-session' as const] }));
    ch.respond('history/record', () => ({ saved: true, id: 'done-1' }));
    ch.respond('insights/request', () => ({
      hasData: true,
      mostFinishedTimeOfDay: 'night' as const,
      mostFinishedPackId: 'my-actions',
      unreadable: ['completion-records' as const],
    }));

    await ch.request('timer/start', {
      actionId: 'a1',
      seconds: 60,
      actionName: 'Walk',
      packId: 'x',
    });
    expect(state).toHaveBeenCalledWith(
      expect.objectContaining({ actionName: 'Walk', packId: 'x' }),
    );
    expect(tick).toHaveBeenCalledWith({ state: 'running', openEnded: false, secondsLeft: 59 });
    expect((await ch.request('timer/get', {})).unreadable).toEqual(['active-session']);
    expect((await ch.request('history/record', { finishedAt: 'x' })).id).toBe('done-1');
    const insights = await ch.request('insights/request', {});
    expect(insights.mostFinishedTimeOfDay).toBe('night');
    expect(insights.unreadable).toEqual(['completion-records']);
  });

  it('carries a reason on NoFitError and fields on InvalidActionError', () => {
    expect(new NoFitError().reason).toBe('no-match');
    expect(new NoFitError('all-packs-off').reason).toBe('all-packs-off');
    expect(new InvalidActionError('bad', ['name']).fields).toEqual(['name']);
  });

  it('keeps error class names', () => {
    expect(new NoFitError().name).toBe('NoFitError');
    expect(new UnreadableDataError().name).toBe('UnreadableDataError');
    expect(new StorageFullError().name).toBe('StorageFullError');
    expect(new InvalidActionError().name).toBe('InvalidActionError');
    expect(new NoFitError()).toBeInstanceOf(Error);
  });
});
