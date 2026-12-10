import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  InvalidActionError,
  MessageChannel,
  StorageFullError,
  type Topics,
} from '../../src/contracts';
import { ActionLibrary, PERSONAL_REASON } from '../../src/library';
import { FakeStorage, PERSONAL_KEY, installFakeStorage } from './helpers/fake-storage';

type Save = Topics['library/personal-action/save']['request'];

let fake: FakeStorage;
let ch: MessageChannel;
let lib: ActionLibrary;

const stretch: Save = { name: '  Stretch  ', durationMinutes: 10, energy: 'low' };

beforeEach(() => {
  fake = installFakeStorage();
  ch = new MessageChannel();
  lib = new ActionLibrary(ch);
  lib.register();
});

describe('ActionLibrary', () => {
  it('lists the five packs with action counts and no switch state', async () => {
    const { packs } = await ch.request('library/packs/list', {});
    expect(packs).toHaveLength(5);
    expect(packs[0]).toEqual({ id: 'deep-work-warmup', name: 'Deep Work Warmup', actionCount: 11 });
    expect(Object.keys(packs[0]).sort()).toEqual(['actionCount', 'id', 'name']);
  });

  it('saves a personal action: trimmed name, defaults, my- id, and survives a reload', async () => {
    const { id } = await ch.request('library/personal-action/save', stretch);
    expect(id.startsWith('my-')).toBe(true);
    const again = new ActionLibrary(new MessageChannel()).list();
    expect(again.actions).toEqual([
      {
        id,
        name: 'Stretch',
        durationMinutes: 10,
        energy: 'low',
        modes: [],
        kind: 'none',
        reason: PERSONAL_REASON,
      },
    ]);
  });

  it('names each field to fix in InvalidActionError and saves nothing', async () => {
    const bad = {
      name: '   ',
      durationMinutes: 0,
      energy: 'huge',
      modes: ['dance'],
      kind: 'sleep',
    } as unknown as Save;
    const err = await ch.request('library/personal-action/save', bad).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(InvalidActionError);
    expect((err as InvalidActionError).fields).toEqual([
      'name',
      'durationMinutes',
      'energy',
      'modes',
      'kind',
    ]);
    expect(fake.data.has(PERSONAL_KEY)).toBe(false);
    for (const d of [1.5, 241, '5']) {
      await expect(
        ch.request('library/personal-action/save', { ...stretch, durationMinutes: d as number }),
      ).rejects.toBeInstanceOf(InvalidActionError);
    }
    await expect(
      ch.request('library/personal-action/save', { ...stretch, name: 'x'.repeat(61) }),
    ).rejects.toBeInstanceOf(InvalidActionError);
  });

  it('allows two actions with the same name and gives each its own id', async () => {
    const a = await ch.request('library/personal-action/save', stretch);
    const b = await ch.request('library/personal-action/save', stretch);
    expect(a.id).not.toBe(b.id);
    expect(lib.list().actions.map((x) => x.name)).toEqual(['Stretch', 'Stretch']);
  });

  it('updates the merged action and keeps its id and place', async () => {
    const a = await ch.request('library/personal-action/save', stretch);
    await ch.request('library/personal-action/save', { ...stretch, name: 'Second' });
    await ch.request('library/personal-action/update', {
      id: a.id,
      name: 'Walk',
      kind: 'play',
      modes: ['unwind'],
    });
    const [first] = lib.list().actions;
    expect(first).toMatchObject({
      id: a.id,
      name: 'Walk',
      kind: 'play',
      modes: ['unwind'],
      durationMinutes: 10,
    });
    await expect(
      ch.request('library/personal-action/update', { id: a.id, durationMinutes: 999 }),
    ).rejects.toBeInstanceOf(InvalidActionError);
  });

  it('refuses an update of an unknown id and returns removed false for an unknown delete', async () => {
    await expect(
      ch.request('library/personal-action/update', { id: 'my-nope', name: 'x' }),
    ).rejects.toThrow('my-nope');
    expect(await ch.request('library/personal-action/delete', { id: 'my-nope' })).toEqual({
      removed: false,
    });
    expect(fake.data.has(PERSONAL_KEY)).toBe(false);
  });

  it('deletes for good', async () => {
    const a = await ch.request('library/personal-action/save', stretch);
    expect(await ch.request('library/personal-action/delete', { id: a.id })).toEqual({
      removed: true,
    });
    expect(lib.list().actions).toEqual([]);
    expect(new ActionLibrary(new MessageChannel()).list().actions).toEqual([]);
  });

  it('leaves the list as it was when a write fails, with no notice', async () => {
    const a = await ch.request('library/personal-action/save', stretch);
    const notice = vi.fn();
    ch.subscribe('library/personal-action/changed', notice);
    fake.failWrites = true;
    await expect(ch.request('library/personal-action/save', stretch)).rejects.toBeInstanceOf(
      StorageFullError,
    );
    await expect(
      ch.request('library/personal-action/update', { id: a.id, name: 'New' }),
    ).rejects.toBeInstanceOf(StorageFullError);
    await expect(ch.request('library/personal-action/delete', { id: a.id })).rejects.toBeInstanceOf(
      StorageFullError,
    );
    expect(lib.list().actions.map((x) => x.name)).toEqual(['Stretch']);
    expect(notice).not.toHaveBeenCalled();
  });

  it('gives starter actions only for an unreadable record and names it once; a later save replaces it', async () => {
    fake.data.set(PERSONAL_KEY, '{broken');
    const first = lib.list();
    expect(first.unreadable).toEqual(['personal-actions']);
    expect(first.actions).toEqual([]);
    expect(lib.list().unreadable).toEqual([]);
    expect(lib.peekAll().every((a) => a.packId)).toBe(true);
    expect(fake.data.get(PERSONAL_KEY)).toBe('{broken'); // not overwritten until a save
    await ch.request('library/personal-action/save', stretch);
    expect(JSON.parse(fake.data.get(PERSONAL_KEY) as string).actions).toHaveLength(1);
  });

  it('drops a bad item from a readable record and keeps the rest', () => {
    fake.data.set(
      PERSONAL_KEY,
      JSON.stringify({
        actions: [
          { id: 'my-1', name: 'Good', durationMinutes: 5, energy: 'low' },
          { id: 'my-2', name: '', durationMinutes: 5, energy: 'low' },
          { name: 'No id', durationMinutes: 5, energy: 'low' },
          { id: 'my-1', name: 'Duplicate id', durationMinutes: 5, energy: 'low' },
        ],
      }),
    );
    expect(lib.list().actions.map((a) => a.id)).toEqual(['my-1']);
    fake.data.set(PERSONAL_KEY, JSON.stringify({ actions: 'nope' }));
    expect(new ActionLibrary(new MessageChannel()).list().actions).toEqual([]);
  });

  it('sends a changed notice on add, update and delete', async () => {
    const notice = vi.fn();
    ch.subscribe('library/personal-action/changed', notice);
    const { id } = await ch.request('library/personal-action/save', stretch);
    await ch.request('library/personal-action/update', { id, name: 'Other' });
    await ch.request('library/personal-action/delete', { id });
    expect(notice.mock.calls.map((c) => c[0])).toEqual([
      { id, change: 'added' },
      { id, change: 'updated' },
      { id, change: 'deleted' },
    ]);
  });
});
