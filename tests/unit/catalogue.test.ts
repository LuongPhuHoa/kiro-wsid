import { describe, expect, it } from 'vitest';
import type { EnergyChoice, ModeChoice } from '../../src/contracts';
import { PACKS, STARTER_ACTIONS, packSummaries } from '../../src/library';

const TIMES = ['5', '15', '30', '60', 'open'] as const;
const ENERGIES: EnergyChoice[] = ['low', 'medium', 'high'];
const MODES: ModeChoice[] = ['focus', 'unwind', 'bored', 'change-of-pace'];
const RANK = { low: 0, medium: 1, high: 2 };

describe('starter catalogue', () => {
  it('has the five named packs with at least 10 actions each and at least 50 in all', () => {
    expect(PACKS.map((p) => p.name)).toEqual([
      'Deep Work Warmup',
      'Quick Reset',
      'Tiny Tidy',
      'Creative Spark',
      'Weekend Leisure',
    ]);
    for (const p of packSummaries()) expect(p.actionCount).toBeGreaterThanOrEqual(10);
    expect(STARTER_ACTIONS.length).toBeGreaterThanOrEqual(50);
  });

  it('matches at least 2 starter actions for each of the 60 time, energy and mode combinations', () => {
    let combos = 0;
    for (const time of TIMES) {
      for (const energy of ENERGIES) {
        for (const mode of MODES) {
          combos += 1;
          const n = STARTER_ACTIONS.filter(
            (a) =>
              (time === 'open' || a.durationMinutes <= Number(time)) &&
              RANK[a.energy] <= RANK[energy] &&
              a.modes.includes(mode),
          ).length;
          expect(n, `${time}/${energy}/${mode}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
    expect(combos).toBe(60);
  });

  it('has at least 3 actions each for eat, watch and play', () => {
    for (const kind of ['eat', 'watch', 'play'] as const) {
      expect(STARTER_ACTIONS.filter((a) => a.kind === kind).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps every starter action within the BR5.3 limits', () => {
    const ids = new Set<string>();
    for (const a of STARTER_ACTIONS) {
      expect(a.name.length).toBeGreaterThanOrEqual(1);
      expect(a.name.length).toBeLessThanOrEqual(60);
      expect(Number.isInteger(a.durationMinutes)).toBe(true);
      expect(a.durationMinutes).toBeGreaterThanOrEqual(1);
      expect(a.durationMinutes).toBeLessThanOrEqual(240);
      expect(ENERGIES).toContain(a.energy);
      expect(a.modes.length).toBeGreaterThanOrEqual(1);
      a.modes.forEach((m) => expect(MODES).toContain(m));
      expect(['eat', 'watch', 'play', 'none']).toContain(a.kind);
      expect(a.reason.length).toBeGreaterThanOrEqual(1);
      expect(a.reason.length).toBeLessThanOrEqual(140);
      expect(PACKS.map((p) => p.id)).toContain(a.packId);
      expect(ids.has(a.id)).toBe(false);
      ids.add(a.id);
    }
  });
});
