import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageChannel, StorageFullError } from '../../src/contracts';
import { CompletionHistory, type CompletionRecord } from '../../src/history';
import { FakeStorage, installFakeStorage } from './helpers/fake-storage';

const KEY = 'wsid:v1:completion-records';
const T0 = Date.parse('2025-06-01T10:00:00.000Z');
const DAY = 24 * 3600 * 1000;

let fake: FakeStorage;
let now: number;
let ch: MessageChannel;
let history: CompletionHistory;
let closeTimer: ReturnType<typeof vi.fn>;

const clock = () => now;
const record = (finishedAt: string | number = now, packId?: string) =>
  ch.request('history/record', {
    finishedAt: typeof finishedAt === 'number' ? new Date(finishedAt).toISOString() : finishedAt,
    ...(packId === undefined ? {} : { packId }),
  });
const stored = (): CompletionRecord[] => JSON.parse(fake.data.get(KEY) as string).records;
const item = (id: string, ms: number, packId?: string): CompletionRecord => ({
  id,
  finishedAt: new Date(ms).toISOString(),
  ...(packId === undefined ? {} : { packId }),
});
const seed = (records: unknown[]) => fake.data.set(KEY, JSON.stringify({ records }));
const insights = () => ch.request('insights/request', {});

beforeEach(() => {
  fake = installFakeStorage();
  now = T0;
  ch = new MessageChannel();
  closeTimer = vi.fn();
  history = new CompletionHistory(ch, clock, closeTimer as () => void);
  history.register();
});

afterEach(() => vi.restoreAllMocks());

describe('saving a finish (BR5.1 to BR5.3, BR5.7)', () => {
  it('saves a finish with its pack and replies with only the id', async () => {
    const reply = await record(now, 'calm-pack');
    expect(Object.keys(reply).sort()).toEqual(['id', 'saved']);
    expect(reply.saved).toBe(true);
    expect(stored()).toEqual([
      { id: reply.id, finishedAt: new Date(T0).toISOString(), packId: 'calm-pack' },
    ]);
    expect(closeTimer).toHaveBeenCalledTimes(1);
  });

  it('saves a finish of an own action with no pack', async () => {
    await record(now);
    await record(now + 10_000, '');
    expect(stored().map((r) => r.packId)).toEqual([undefined, undefined]);
  });

  it('refuses a bad time or pack id and saves nothing', async () => {
    const bad = [
      { finishedAt: 'yesterday-ish' },
      { finishedAt: 5 },
      { finishedAt: new Date(now - 30 * DAY - 1000).toISOString() },
      { finishedAt: new Date(now + 5 * 60_000 + 1000).toISOString() },
      { finishedAt: new Date(now).toISOString(), packId: 'Bad Pack' },
      { finishedAt: new Date(now).toISOString(), packId: 'a'.repeat(65) },
      { finishedAt: new Date(now).toISOString(), packId: 7 },
    ];
    for (const request of bad) {
      await expect(ch.request('history/record', request as never)).rejects.toBeInstanceOf(
        RangeError,
      );
    }
    await expect(ch.request('history/record', { finishedAt: 'x' })).rejects.toThrow(/finishedAt/);
    await expect(
      ch.request('history/record', { finishedAt: new Date(now).toISOString(), packId: 'A' }),
    ).rejects.toThrow(/packId/);
    await expect(ch.request('history/record', null as never)).rejects.toThrow(/finishedAt/);
    expect(fake.data.has(KEY)).toBe(false);
    expect(closeTimer).not.toHaveBeenCalled();
  });

  it('accepts a finish exactly 30 days old and 5 minutes ahead', async () => {
    await record(now - 30 * DAY);
    await record(now + 5 * 60_000);
    expect(stored()).toHaveLength(2);
  });

  it('counts a second press of the same pack within 2 seconds as one finish', async () => {
    const first = await record(now, 'calm-pack');
    now += 2000;
    const again = await record(now, 'calm-pack');
    expect(again).toEqual({ saved: true, id: first.id });
    expect(stored()).toHaveLength(1);
    expect(closeTimer).toHaveBeenCalledTimes(1); // a timer started in between is left alone
    now += 1;
    await record(now, 'calm-pack');
    await record(now, 'other-pack');
    expect(stored()).toHaveLength(3);
  });

  it('keeps the list oldest first when a finish arrives out of order', async () => {
    await record(now);
    await record(now - 60_000);
    const times = stored().map((r) => Date.parse(r.finishedAt));
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});

describe('keeping the history (BR5.4 to BR5.6)', () => {
  it('keeps 30 days and removes 30 days and one second, whenever the list is loaded', async () => {
    seed([item('keep', now - 30 * DAY), item('old', now - 30 * DAY - 1000), item('new', now)]);
    const reply = await insights();
    expect(reply.hasData).toBe(true);
    expect(stored().map((r) => r.id)).toEqual(['keep', 'new']);
  });

  it('removes a record that turns 30 days old while the page stays open', async () => {
    seed([item('a', now), item('b', now + 10_000)]);
    await insights();
    now += 30 * DAY + 5000;
    await insights();
    expect(stored().map((r) => r.id)).toEqual(['b']);
  });

  it('drops the oldest records past the cap of 3000', async () => {
    const many = Array.from({ length: 3000 }, (_, i) => item(`r${i}`, now - 10_000_000 + i * 1000));
    seed(many);
    await record(now);
    const list = stored();
    expect(list).toHaveLength(3000);
    expect(list[0]?.id).toBe('r1');
    expect(list[2999]?.finishedAt).toBe(new Date(now).toISOString());
  });

  it('drops one bad item and keeps the others', async () => {
    seed([
      item('ok1', now - 1000, 'calm-pack'),
      { id: 5, finishedAt: new Date(now).toISOString() },
      { id: 'x', finishedAt: 'nope' },
      { id: 'y', finishedAt: new Date(now).toISOString(), packId: 'Bad Pack' },
      null,
      item('ok2', now),
    ]);
    const reply = await insights();
    expect(reply).toMatchObject({ hasData: true, unreadable: [] });
    await record(now + 10_000);
    expect(
      stored()
        .map((r) => r.id)
        .slice(0, 2),
    ).toEqual(['ok1', 'ok2']);
    expect(stored()).toHaveLength(3);
  });

  it('names an unreadable record once and leaves it alone until a finish is saved', async () => {
    for (const raw of ['{broken', JSON.stringify({ records: 'no' }), JSON.stringify([])]) {
      fake.data.set(KEY, raw);
      const h = new CompletionHistory(new MessageChannel(), clock);
      expect(h.insights()).toEqual({ hasData: false, unreadable: ['completion-records'] });
      expect(h.insights()).toEqual({ hasData: false, unreadable: [] });
      expect(fake.data.get(KEY)).toBe(raw);
    }
    await record(now);
    expect(stored()).toHaveLength(1);
    expect((await insights()).unreadable).toEqual(['completion-records']);
  });

  it('throws and changes nothing when a write is refused', async () => {
    await record(now);
    const before = fake.data.get(KEY);
    closeTimer.mockClear();
    fake.failWrites = true;
    await expect(record(now + 60_000)).rejects.toBeInstanceOf(StorageFullError);
    expect(fake.data.get(KEY)).toBe(before);
    expect(closeTimer).not.toHaveBeenCalled();
    fake.failWrites = false;
    await record(now + 120_000);
    expect(stored()).toHaveLength(2); // memory still held only the first finish
  });

  it('reports a failed clean-up write once and tries again at the next ask', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    seed([item('old', now - 31 * DAY), item('new', now)]);
    fake.failWrites = true;
    expect((await insights()).hasData).toBe(true);
    await insights();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(stored()).toHaveLength(2);
    fake.failWrites = false;
    await insights();
    expect(stored().map((r) => r.id)).toEqual(['new']);
  });

  it('keeps the finish when closing the timer fails, and says it is saved', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    closeTimer.mockImplementation(() => {
      throw new Error('cannot close');
    });
    const reply = await record(now);
    expect(reply.saved).toBe(true);
    expect(stored()).toHaveLength(1);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
