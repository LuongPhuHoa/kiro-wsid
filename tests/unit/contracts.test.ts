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

  it('keeps error class names', () => {
    expect(new NoFitError().name).toBe('NoFitError');
    expect(new UnreadableDataError().name).toBe('UnreadableDataError');
    expect(new StorageFullError().name).toBe('StorageFullError');
    expect(new InvalidActionError().name).toBe('InvalidActionError');
    expect(new NoFitError()).toBeInstanceOf(Error);
  });
});
