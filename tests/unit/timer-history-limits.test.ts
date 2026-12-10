import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageChannel } from '../../src/contracts';
import { CompletionHistory } from '../../src/history';
import { registerTimerAndHistory, type TimerAndHistory } from '../../src/timer-and-history';
import { FakeStorage, installFakeStorage } from './helpers/fake-storage';

const HKEY = 'wsid:v1:completion-records';
const T0 = Date.parse('2025-06-01T10:00:00.000Z');

let fake: FakeStorage;
let now: number;
let ch: MessageChannel;
let app: TimerAndHistory | undefined;

function fullHistory(): string {
  const packs = ['calm-pack', 'move-pack', 'focus-pack', ''];
  const records = Array.from({ length: 3000 }, (_, i) => ({
    id: `done-gen-${i}`,
    finishedAt: new Date(T0 - 20 * 24 * 3600 * 1000 + i * 500_000).toISOString(),
    ...(packs[i % 4] ? { packId: packs[i % 4] } : {}),
  }));
  return JSON.stringify({ records });
}

/** The time one call takes, in milliseconds. */
async function timed(call: () => Promise<unknown>): Promise<number> {
  const t0 = performance.now();
  await call();
  return performance.now() - t0;
}

beforeEach(() => {
  fake = installFakeStorage();
  now = T0;
  ch = new MessageChannel();
});

afterEach(() => {
  app?.dispose();
  app = undefined;
  vi.useRealTimers();
});

describe('performance targets (NFR1.1, NFR2.1)', () => {
  it('start, control, get and record stay under 20 ms with a full history of 3000 records', async () => {
    fake.data.set(HKEY, fullHistory());
    app = registerTimerAndHistory(ch, () => now);
    await ch.request('insights/request', {}); // load once, as the app does when it opens
    const slowest = {
      start: await timed(() => ch.request('timer/start', { actionId: 'a1', seconds: 300 })),
      control: await timed(() => ch.request('timer/control', { command: 'pause' })),
      get: await timed(() => ch.request('timer/get', {})),
      record: await timed(() =>
        ch.request('history/record', {
          finishedAt: new Date(now).toISOString(),
          packId: 'calm-pack',
        }),
      ),
    };
    for (const [name, ms] of Object.entries(slowest)) expect(ms, name).toBeLessThan(20);
  });

  it('insights over 3000 records stay under 50 ms', async () => {
    fake.data.set(HKEY, fullHistory());
    app = registerTimerAndHistory(ch, () => now);
    await ch.request('insights/request', {});
    const ms = await timed(() => ch.request('insights/request', {}));
    expect(ms).toBeLessThan(50);
  });

  it('loading 3000 records takes under 20 ms', () => {
    fake.data.set(HKEY, fullHistory());
    const history = new CompletionHistory(new MessageChannel(), () => now);
    const t0 = performance.now();
    const reply = history.insights();
    const elapsed = performance.now() - t0;
    expect(reply.hasData).toBe(true);
    expect(elapsed).toBeLessThan(20);
  });
});

describe('safety checks (NFR1.2, NFR1.3, NFR6.1)', () => {
  it('a tick makes no storage read and no storage write', async () => {
    vi.useFakeTimers();
    app = registerTimerAndHistory(ch, () => now);
    await ch.request('timer/start', { actionId: 'a1', seconds: 60 });
    const writes = vi.spyOn(fake, 'setItem');
    const reads = fake.reads;
    let ticks = 0;
    ch.subscribe('timer/tick', () => (ticks += 1));
    for (let i = 0; i < 5; i++) {
      now += 1000;
      vi.advanceTimersByTime(1000);
    }
    expect(ticks).toBe(5);
    expect(fake.reads).toBe(reads);
    expect(writes).not.toHaveBeenCalled();
  });

  it('keeps the numbers within a second of the clock after an hour jump', async () => {
    app = registerTimerAndHistory(ch, () => now);
    await ch.request('timer/start', { actionId: 'a1', seconds: 7200 });
    now += 3600 * 1000 + 400; // the device slept for an hour
    const reply = await ch.request('timer/get', {});
    expect(Math.abs((reply.secondsLeft as number) - (3600 - 0.4))).toBeLessThan(1);
    await ch.request('timer/start', { actionId: 'a1', seconds: 0 });
    now += 3600 * 1000;
    expect((await ch.request('timer/get', {})).elapsedSeconds).toBe(3600);
  });

  it('no source file of the Unit uses a network call', () => {
    const banned = /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/;
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name.endsWith('.ts')) files.push(full);
      }
    };
    for (const dir of ['src/timer', 'src/history']) walk(join(process.cwd(), dir));
    files.push(join(process.cwd(), 'src/timer-and-history.ts'));
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(banned);
  });
});
