import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { MessageChannel } from '../../src/contracts';
import { registerCoreLogic } from '../../src/core-logic';
import { ActionLibrary } from '../../src/library';
import { FakeStorage, PERSONAL_KEY, installFakeStorage } from './helpers/fake-storage';

let fake: FakeStorage;

function personalRecord(count: number): string {
  const energies = ['low', 'medium', 'high'];
  const modes = ['focus', 'unwind', 'bored', 'change-of-pace'];
  const actions = Array.from({ length: count }, (_, i) => ({
    id: `my-gen-${i}`,
    name: `Generated action ${i}`,
    durationMinutes: 1 + (i % 120),
    energy: energies[i % 3],
    modes: [modes[i % 4]],
    kind: 'none',
    reason: 'One of your own actions.',
  }));
  return JSON.stringify({ actions });
}

beforeEach(() => {
  fake = installFakeStorage();
});

describe('performance targets (NFR1.1, NFR2.1)', () => {
  it('a pick over the catalogue plus 500 personal actions stays under 50 ms over 100 picks', async () => {
    fake.data.set(PERSONAL_KEY, personalRecord(500));
    const ch = new MessageChannel();
    registerCoreLogic(ch);
    await ch.request('library/personal-action/list', {}); // load once, as the app does at start
    await ch.request('preferences/get', {});
    let slowest = 0;
    for (let i = 0; i < 100; i++) {
      const t0 = performance.now();
      if (i === 0)
        await ch.request('suggestion/request', { time: '60', energy: 'high', mode: 'focus' });
      else await ch.request('suggestion/next', i % 2 ? { reasonChip: 'too-tired' } : {});
      slowest = Math.max(slowest, performance.now() - t0);
    }
    expect(slowest).toBeLessThan(50);
  });

  it('loading a 500-action personal record takes under 20 ms', () => {
    fake.data.set(PERSONAL_KEY, personalRecord(500));
    const lib = new ActionLibrary(new MessageChannel());
    const t0 = performance.now();
    const { actions } = lib.list();
    const elapsed = performance.now() - t0;
    expect(actions).toHaveLength(500);
    expect(elapsed).toBeLessThan(20);
  });
});

describe('safety checks (NFR1.2, NFR6.1)', () => {
  it('a pick makes no storage read once the records are loaded', async () => {
    const ch = new MessageChannel();
    registerCoreLogic(ch);
    await ch.request('preferences/get', {});
    await ch.request('library/personal-action/list', {});
    const before = fake.reads;
    expect(before).toBeGreaterThan(0);
    await ch.request('suggestion/request', { time: '30', energy: 'medium', mode: 'unwind' });
    await ch.request('suggestion/next', {});
    await ch.request('suggestion/next', { reasonChip: 'too-tired' });
    expect(fake.reads).toBe(before);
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
    for (const dir of ['src/preferences', 'src/library', 'src/recommender'])
      walk(join(process.cwd(), dir));
    walk(join(process.cwd(), 'src/storage'));
    expect(files.length).toBeGreaterThan(8);
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(banned);
  });
});
