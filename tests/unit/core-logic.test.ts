import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageChannel } from '../../src/contracts';
import { registerCoreLogic } from '../../src/core-logic';
import {
  PERSONAL_KEY,
  PREFS_KEY,
  installFakeStorage,
  type FakeStorage,
} from './helpers/fake-storage';

let fake: FakeStorage;
let ch: MessageChannel;

beforeEach(() => {
  fake = installFakeStorage();
  ch = new MessageChannel();
});

describe('core logic wiring', () => {
  it('answers every request topic through the channel', async () => {
    registerCoreLogic(ch, () => 0);
    expect((await ch.request('preferences/get', {})).packs).toHaveLength(5);
    expect((await ch.request('preferences/set', { key: 'time', value: '15' })).context.time).toBe(
      '15',
    );
    expect((await ch.request('library/packs/list', {})).packs).toHaveLength(5);
    const { id } = await ch.request('library/personal-action/save', {
      name: 'Mine',
      durationMinutes: 5,
      energy: 'low',
    });
    expect((await ch.request('library/personal-action/list', {})).actions[0].id).toBe(id);
    expect(await ch.request('library/personal-action/update', { id, name: 'Mine 2' })).toEqual({
      id,
    });
    expect(
      await ch.request('suggestion/request', { time: '15', energy: 'low', mode: 'focus' }),
    ).toHaveProperty('action');
    expect(await ch.request('suggestion/next', { reasonChip: 'not-possible-now' })).toHaveProperty(
      'fit',
    );
    expect(await ch.request('library/personal-action/delete', { id })).toEqual({ removed: true });
  });

  it('delivers the unreadable list to the caller once per record', async () => {
    fake.data.set(PREFS_KEY, '{bad');
    fake.data.set(PERSONAL_KEY, '{bad');
    registerCoreLogic(ch);
    expect((await ch.request('preferences/get', {})).unreadable).toEqual(['preferences']);
    expect((await ch.request('library/personal-action/list', {})).unreadable).toEqual([
      'personal-actions',
    ]);
    expect((await ch.request('preferences/get', {})).unreadable).toEqual([]);
    expect((await ch.request('library/personal-action/list', {})).unreadable).toEqual([]);
  });

  it('keeps a delete a success when a listener of the changed notice throws', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    registerCoreLogic(ch);
    ch.subscribe('library/personal-action/changed', () => {
      throw new Error('screen broke');
    });
    const { id } = await ch.request('library/personal-action/save', {
      name: 'Mine',
      durationMinutes: 5,
      energy: 'low',
    });
    await expect(ch.request('library/personal-action/delete', { id })).resolves.toEqual({
      removed: true,
    });
    expect(JSON.parse(fake.data.get(PERSONAL_KEY) as string).actions).toEqual([]);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('stops answering after dispose', async () => {
    registerCoreLogic(ch).dispose();
    await expect(ch.request('preferences/get', {})).rejects.toThrow('No provider');
  });
});
