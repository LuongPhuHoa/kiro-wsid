import { beforeEach, describe, expect, it } from 'vitest';
import {
  MessageChannel,
  NoFitError,
  type ActionItem,
  type EnergyChoice,
  type ModeChoice,
  type NoFitReason,
} from '../../src/contracts';
import { ActionLibrary, PACK_IDS } from '../../src/library';
import { Preferences } from '../../src/preferences';
import {
  Recommender,
  buildPool,
  candidates,
  fitOf,
  pick,
  relaxedAxes,
  type Cycle,
} from '../../src/recommender';
import { installFakeStorage } from './helpers/fake-storage';

function act(
  id: string,
  durationMinutes: number,
  energy: EnergyChoice,
  modes: ModeChoice[],
  extra: Partial<ActionItem> = {},
): ActionItem {
  return { id, name: id, durationMinutes, energy, modes, kind: 'none', reason: 'r', ...extra };
}
const ctx = (time: '5' | '15' | '30' | '60' | 'open', energy: EnergyChoice, mode: ModeChoice) => ({
  time,
  energy,
  mode,
});
const fresh = (): Cycle => ({ contextKey: 'k', shownIds: [] });
const first = () => 0;
const ids = (list: ActionItem[]) => list.map((a) => a.id);

describe('matching and closest fit (pure)', () => {
  it('matches time at or below the choice, and open time fits any duration', () => {
    const pool = [
      act('a5', 5, 'low', ['focus']),
      act('a15', 15, 'low', ['focus']),
      act('a90', 90, 'low', ['focus']),
    ];
    expect(ids(buildPool(pool, ctx('5', 'low', 'focus')).actions)).toEqual(['a5']);
    expect(ids(buildPool(pool, ctx('15', 'low', 'focus')).actions)).toEqual(['a5', 'a15']);
    expect(ids(buildPool(pool, ctx('open', 'low', 'focus')).actions)).toEqual(['a5', 'a15', 'a90']);
  });

  it('matches energy at or below the choice and the mode tag; a personal action with no mode fits any', () => {
    const pool = [
      act('low', 5, 'low', ['focus']),
      act('high', 5, 'high', ['focus']),
      act('other', 5, 'low', ['unwind']),
      act('mine', 5, 'low', [], { kind: 'none' }),
    ];
    expect(ids(buildPool(pool, ctx('5', 'medium', 'focus')).actions)).toEqual(['low', 'mine']);
    expect(ids(buildPool(pool, ctx('5', 'high', 'focus')).actions)).toEqual([
      'low',
      'high',
      'mine',
    ]);
  });

  it('keeps only packs that are on and the kind filter, with personal actions always candidates', () => {
    const all = [
      act('s1', 5, 'low', ['focus'], { packId: 'p1', kind: 'eat' }),
      act('s2', 5, 'low', ['focus'], { packId: 'p2', kind: 'eat' }),
      act('mine', 5, 'low', [], { kind: 'none' }),
      act('mine-eat', 5, 'low', [], { kind: 'eat' }),
    ];
    expect(ids(candidates(all, new Set(['p1']), 'all'))).toEqual(['s1', 'mine', 'mine-eat']);
    expect(ids(candidates(all, new Set(['p1']), 'eat'))).toEqual(['s1', 'mine-eat']);
    expect(ids(candidates(all, new Set(), 'watch'))).toEqual([]);
  });

  it('relaxes mode, then energy, then time, and names only the axes the pick fails', () => {
    const wrongMode = act('wm', 5, 'low', ['unwind']);
    const p1 = buildPool([wrongMode], ctx('5', 'low', 'focus'));
    expect(p1.step).toBe(1);
    expect(fitOf(p1)).toBe('closest-fit');
    expect(relaxedAxes(wrongMode, ctx('5', 'low', 'focus'))).toEqual(['mode']);

    const higher = act('hi', 5, 'medium', ['unwind']);
    const p2 = buildPool([higher], ctx('5', 'low', 'focus'));
    expect(p2.step).toBe(2);
    expect(relaxedAxes(higher, ctx('5', 'low', 'focus'))).toEqual(['mode', 'energy']);

    const longer = act('long', 20, 'low', ['focus']);
    const p3 = buildPool([longer], ctx('15', 'low', 'focus'));
    expect(p3.step).toBe(3);
    expect(relaxedAxes(longer, ctx('15', 'low', 'focus'))).toEqual(['time']);

    expect(
      buildPool([act('far', 30, 'low', ['focus'])], ctx('15', 'low', 'focus')).actions,
    ).toEqual([]);
    expect(buildPool([act('top', 5, 'high', ['focus'])], ctx('5', 'low', 'focus')).actions).toEqual(
      [],
    );
  });

  it('labels a single exact match only-fit and several exact', () => {
    const a = act('a', 5, 'low', ['focus']);
    const b = act('b', 5, 'low', ['focus']);
    expect(fitOf(buildPool([a], ctx('5', 'low', 'focus')))).toBe('only-fit');
    expect(fitOf(buildPool([a, b], ctx('5', 'low', 'focus')))).toBe('exact');
  });
});

describe('picking (pure, fixed random)', () => {
  it('prefers actions not shown, and restarts once all are shown while avoiding the last', () => {
    const pool = [act('a', 5, 'low', []), act('b', 5, 'low', []), act('c', 5, 'low', [])];
    const cycle = fresh();
    const seen = [1, 2, 3].map(() => pick(pool, cycle, undefined, undefined, first).id);
    expect(seen).toEqual(['a', 'b', 'c']);
    const restart = pick(pool, cycle, undefined, undefined, first);
    expect(restart.id).toBe('a'); // list cleared; last was c, so c is dropped, then first of a, b
    expect(cycle.shownIds).toEqual(['a']);
    expect(pick(pool, cycle, undefined, undefined, () => 0.99).id).toBe('c');
  });

  it('never repeats the last action when more than one is left, and repeats the only one', () => {
    const pool = [act('a', 5, 'low', []), act('b', 5, 'low', [])];
    const cycle: Cycle = { contextKey: 'k', shownIds: [], lastId: 'a' };
    expect(pick(pool, cycle, undefined, undefined, first).id).toBe('b');
    const single = [act('only', 5, 'low', [])];
    const c2 = fresh();
    expect(pick(single, c2, undefined, undefined, first).id).toBe('only');
    expect(pick(single, c2, undefined, undefined, first).id).toBe('only');
  });

  it('narrows too-tired to lower energy than the last action, before the shown list, and only when something is left', () => {
    const low = act('low', 5, 'low', []);
    const med = act('med', 5, 'medium', []);
    const high = act('high', 5, 'high', []);
    const pool = [low, med, high];
    // last is high: pool narrows to low and med, and the shown list then applies inside that.
    const c1: Cycle = { contextKey: 'k', shownIds: ['low'], lastId: 'high' };
    expect(pick(pool, c1, 'too-tired', high, first).id).toBe('med');
    // last is low: nothing lower exists, so the pool stays whole.
    const c2: Cycle = { contextKey: 'k', shownIds: [], lastId: 'low' };
    expect(pick(pool, c2, 'too-tired', low, () => 0.99).id).toBe('high');
    // last unknown: no effect; other reasons change nothing.
    expect(pick([low, high], fresh(), 'too-tired', undefined, () => 0.99).id).toBe('high');
    expect(pick([low, high], fresh(), 'not-in-the-mood', high, () => 0.99).id).toBe('high');
  });
});

describe('Recommender over the channel', () => {
  let ch: MessageChannel;
  let prefs: Preferences;
  let lib: ActionLibrary;

  beforeEach(() => {
    installFakeStorage();
    ch = new MessageChannel();
    prefs = new Preferences(ch);
    lib = new ActionLibrary(ch);
    prefs.register();
    lib.register();
    new Recommender(prefs, lib, ch, first).register();
  });

  const packsOff = async (except: string[] = []) => {
    for (const id of PACK_IDS) {
      if (!except.includes(id))
        await ch.request('preferences/set', { key: 'pack', packId: id, on: false });
    }
  };
  const mine = (name: string, energy: EnergyChoice = 'low', modes: ModeChoice[] = ['focus']) =>
    ch.request('library/personal-action/save', { name, durationMinutes: 5, energy, modes });
  const reasonOf = async (p: Promise<unknown>): Promise<NoFitReason | undefined> =>
    p.then(
      () => undefined,
      (e: unknown) => (e instanceof NoFitError ? e.reason : undefined),
    );

  it('suggests from the starter packs with an exact fit and plain codes', async () => {
    const r = await ch.request('suggestion/request', {
      time: '15',
      energy: 'medium',
      mode: 'focus',
    });
    expect(r.fit).toBe('exact');
    expect(r.action.durationMinutes).toBeLessThanOrEqual(15);
    expect(r.action.packId).not.toBe('');
    expect(r.relaxed).toBeUndefined();
  });

  it('returns the personal action with an empty pack id, and the only-fit label on a reroll of the only match', async () => {
    await packsOff();
    const { id } = await mine('Mine');
    const a = await ch.request('suggestion/request', { time: '5', energy: 'low', mode: 'focus' });
    expect(a).toMatchObject({ fit: 'only-fit', action: { id, packId: '' } });
    const b = await ch.request('suggestion/next', {});
    expect(b).toMatchObject({ fit: 'only-fit', action: { id } });
  });

  it('throws NoFitError with the reasons time-missing, all-packs-off and no-match', async () => {
    const missing = ch.request('suggestion/request', { energy: 'low', mode: 'focus' } as never);
    expect(await reasonOf(missing)).toBe('time-missing');
    expect(await reasonOf(ch.request('suggestion/next', {}))).toBe('time-missing'); // saved time unset

    await packsOff();
    expect(
      await reasonOf(ch.request('suggestion/request', { time: '5', energy: 'low', mode: 'focus' })),
    ).toBe('all-packs-off');
    await ch.request('preferences/set', { key: 'pack', packId: 'weekend-leisure', on: true });
    await ch.request('preferences/set', { key: 'kind', value: 'eat' });
    expect(
      await reasonOf(ch.request('suggestion/request', { time: '5', energy: 'low', mode: 'focus' })),
    ).toBe('no-match');
  });

  it('reroll uses the saved choices when no request was made this visit', async () => {
    await ch.request('preferences/set', { key: 'time', value: '5' });
    await ch.request('preferences/set', { key: 'energy', value: 'low' });
    await ch.request('preferences/set', { key: 'mode', value: 'unwind' });
    const r = await ch.request('suggestion/next', {});
    expect(r.action.durationMinutes).toBeLessThanOrEqual(5);
  });

  it('gives a closest fit with the relaxed list from the picked action', async () => {
    await packsOff();
    await mine('Wrong mode', 'low', ['unwind']);
    const r = await ch.request('suggestion/request', { time: '5', energy: 'low', mode: 'focus' });
    expect(r).toMatchObject({ fit: 'closest-fit', relaxed: ['mode'] });
  });

  it('keeps the closest-fit label when too-tired narrows the pool', async () => {
    await packsOff();
    await mine('Medium wrong mode', 'medium', ['unwind']);
    await mine('Low wrong mode', 'low', ['unwind']);
    const a = await ch.request('suggestion/request', {
      time: '5',
      energy: 'medium',
      mode: 'focus',
    });
    expect(a.fit).toBe('closest-fit');
    const b = await ch.request('suggestion/next', { reasonChip: 'too-tired' });
    expect(b.fit).toBe('closest-fit');
    expect(b.relaxed).toEqual(['mode']);
  });

  it('restarts after every match is shown and does not repeat the last one back to back', async () => {
    await packsOff();
    const a = await mine('A');
    const b = await mine('B');
    const req = { time: '5', energy: 'low', mode: 'focus' } as const;
    const seq = [(await ch.request('suggestion/request', req)).action.id];
    for (let i = 0; i < 5; i++) seq.push((await ch.request('suggestion/next', {})).action.id);
    expect(new Set(seq)).toEqual(new Set([a.id, b.id]));
    for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1]);
  });

  it('clears the shown list when the context, a pack switch or the kind filter changes', async () => {
    await packsOff();
    const a = await mine('A');
    const b = await mine('B');
    const req = { time: '5', energy: 'low', mode: 'focus' } as const;
    expect((await ch.request('suggestion/request', req)).action.id).toBe(a.id);
    expect((await ch.request('suggestion/next', {})).action.id).toBe(b.id);
    // Same context keeps the list: the next unshown action would not exist, so it restarts at a.
    // A pack change clears it: with random fixed at 0 the first action comes back at once.
    await ch.request('preferences/set', { key: 'pack', packId: 'quick-reset', on: true });
    await ch.request('preferences/set', { key: 'pack', packId: 'quick-reset', on: false });
    expect((await ch.request('suggestion/next', {})).action.id).toBe(a.id);
    await ch.request('suggestion/next', {});
    await ch.request('preferences/set', { key: 'kind', value: 'all' });
    expect((await ch.request('suggestion/next', {})).action.id).toBe(a.id);
    await ch.request('suggestion/next', {});
    expect((await ch.request('suggestion/request', { ...req, time: '15' })).action.id).toBe(a.id);
  });

  it('removes a deleted action from the cycle so it is not shown again', async () => {
    await packsOff();
    const a = await mine('A');
    const b = await mine('B');
    const req = { time: '5', energy: 'low', mode: 'focus' } as const;
    await ch.request('suggestion/request', req);
    await ch.request('library/personal-action/delete', { id: a.id });
    for (let i = 0; i < 3; i++)
      expect((await ch.request('suggestion/next', {})).action.id).toBe(b.id);
    // Deleting a different action leaves the cycle alone.
    const c = await mine('C');
    await ch.request('library/personal-action/delete', { id: c.id });
    expect((await ch.request('suggestion/next', {})).action.id).toBe(b.id);
  });

  it('ignores a kind on the request and uses the kind filter from Preferences', async () => {
    await ch.request('preferences/set', { key: 'kind', value: 'watch' });
    const r = await ch.request('suggestion/request', {
      time: '60',
      energy: 'high',
      mode: 'bored',
      kind: 'play',
    });
    const all = lib.peekAll();
    expect(all.find((x) => x.id === r.action.id)?.kind).toBe('watch');
  });

  it('refuses a request value that is not allowed', async () => {
    await expect(
      ch.request('suggestion/request', { time: '7', energy: 'low', mode: 'focus' } as never),
    ).rejects.toBeInstanceOf(RangeError);
  });
});
