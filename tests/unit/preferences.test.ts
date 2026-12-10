import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageChannel, StorageFullError } from '../../src/contracts';
import { Preferences } from '../../src/preferences';
import { FakeStorage, PREFS_KEY, installFakeStorage } from './helpers/fake-storage';

let fake: FakeStorage;
let ch: MessageChannel;
let prefs: Preferences;

beforeEach(() => {
  fake = installFakeStorage();
  ch = new MessageChannel();
  prefs = new Preferences(ch);
  prefs.register();
});

describe('Preferences', () => {
  it('gives the defaults on a first visit (time unset)', async () => {
    const r = await ch.request('preferences/get', {});
    expect(r.context).toEqual({ energy: 'medium', mode: 'change-of-pace' });
    expect(r.context.time).toBeUndefined();
    expect(r.packs).toHaveLength(5);
    expect(r.packs.every((p) => p.on)).toBe(true);
    expect(r.kind).toEqual({ kind: 'all' });
    expect(r.theme).toEqual({ themeOverride: 'device', stillMotion: false });
    expect(r.unreadable).toEqual([]);
  });

  it('round trips each choice through storage into a new instance', async () => {
    await ch.request('preferences/set', { key: 'time', value: '30' });
    await ch.request('preferences/set', { key: 'energy', value: 'low' });
    await ch.request('preferences/set', { key: 'mode', value: 'unwind' });
    await ch.request('preferences/set', { key: 'kind', value: 'eat' });
    await ch.request('preferences/set', { key: 'themeOverride', value: 'dark' });
    await ch.request('preferences/set', { key: 'stillMotion', value: true });
    await ch.request('preferences/set', { key: 'pack', packId: 'quick-reset', on: false });
    const again = new Preferences(new MessageChannel()).get();
    expect(again.context).toEqual({ time: '30', energy: 'low', mode: 'unwind' });
    expect(again.kind.kind).toBe('eat');
    expect(again.theme).toEqual({ themeOverride: 'dark', stillMotion: true });
    expect(again.packs.find((p) => p.packId === 'quick-reset')?.on).toBe(false);
  });

  it('replaces a bad field with its default and keeps the good ones', () => {
    fake.data.set(
      PREFS_KEY,
      JSON.stringify({
        context: { time: '99', energy: 'high', mode: 'nope' },
        kind: { kind: 'play' },
        theme: { themeOverride: 'purple', stillMotion: 'yes' },
      }),
    );
    const r = prefs.get();
    expect(r.context).toEqual({ energy: 'high', mode: 'change-of-pace' });
    expect(r.kind.kind).toBe('play');
    expect(r.theme).toEqual({ themeOverride: 'device', stillMotion: false });
    expect(r.unreadable).toEqual([]);
  });

  it('ignores an unknown pack id and keeps a pack with no switch on', () => {
    fake.data.set(
      PREFS_KEY,
      JSON.stringify({
        packs: [
          { packId: 'gone-pack', on: false },
          { packId: 'tiny-tidy', on: false },
          { packId: 'quick-reset', on: 'maybe' },
        ],
      }),
    );
    const r = prefs.get();
    expect(r.packs.map((p) => p.packId)).not.toContain('gone-pack');
    expect(r.packs.find((p) => p.packId === 'tiny-tidy')?.on).toBe(false);
    expect(r.packs.find((p) => p.packId === 'quick-reset')?.on).toBe(true);
    expect(r.packs.find((p) => p.packId === 'creative-spark')?.on).toBe(true);
  });

  it('uses the defaults for an unreadable record and names it once', () => {
    fake.data.set(PREFS_KEY, '{not json');
    const first = prefs.get();
    expect(first.unreadable).toEqual(['preferences']);
    expect(first.context.energy).toBe('medium');
    expect(prefs.get().unreadable).toEqual([]);
  });

  it('does not clear the unreadable flag when an in-process reader peeks', () => {
    fake.data.set(PREFS_KEY, 'broken');
    prefs.peek();
    expect(prefs.get().unreadable).toEqual(['preferences']);
  });

  it('throws StorageFullError on a failed write and leaves memory unchanged, with no notice', async () => {
    const notice = vi.fn();
    ch.subscribe('preferences/changed', notice);
    await ch.request('preferences/set', { key: 'energy', value: 'high' });
    notice.mockClear();
    fake.failWrites = true;
    await expect(
      ch.request('preferences/set', { key: 'energy', value: 'low' }),
    ).rejects.toBeInstanceOf(StorageFullError);
    expect(prefs.get().context.energy).toBe('high');
    expect(notice).not.toHaveBeenCalled();
  });

  it('sends a changed notice with the key after a successful save', async () => {
    const notice = vi.fn();
    ch.subscribe('preferences/changed', notice);
    await ch.request('preferences/set', { key: 'kind', value: 'watch' });
    await ch.request('preferences/set', { key: 'pack', packId: 'tiny-tidy', on: false });
    expect(notice.mock.calls.map((c) => (c[0] as { key: string }).key)).toEqual(['kind', 'pack']);
  });

  it('saves all packs off and keeps the kind filter and context', async () => {
    await ch.request('preferences/set', { key: 'kind', value: 'play' });
    await ch.request('preferences/set', { key: 'energy', value: 'low' });
    for (const id of [
      'deep-work-warmup',
      'quick-reset',
      'tiny-tidy',
      'creative-spark',
      'weekend-leisure',
    ]) {
      await ch.request('preferences/set', { key: 'pack', packId: id, on: false });
    }
    const again = new Preferences(new MessageChannel()).get();
    expect(again.packs.every((p) => !p.on)).toBe(true);
    expect(again.kind.kind).toBe('play');
    expect(again.context.energy).toBe('low');
  });

  it('refuses a value that is not allowed and saves nothing', async () => {
    await expect(
      ch.request('preferences/set', { key: 'energy', value: 'extreme' as never }),
    ).rejects.toBeInstanceOf(RangeError);
    await expect(
      ch.request('preferences/set', { key: 'pack', packId: 'nope', on: true }),
    ).rejects.toBeInstanceOf(RangeError);
    await expect(ch.request('preferences/set', { key: 'weird' } as never)).rejects.toBeInstanceOf(
      RangeError,
    );
    await expect(ch.request('preferences/set', null as never)).rejects.toBeInstanceOf(RangeError);
    expect(fake.data.has(PREFS_KEY)).toBe(false);
  });
});
