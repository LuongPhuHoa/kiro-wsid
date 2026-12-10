import { describe, expect, it } from 'vitest';
import { computeInsights, localHour, partOfDay, type CompletionRecord } from '../../src/history';

/** Records at a chosen hour of one fixed day. The hour source reads the tag, not the time zone. */
const at = (hour: number, minute = 0) =>
  `2025-06-01T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`;
const hourOf = (iso: string) => Number(iso.slice(11, 13));
const rec = (id: string, finishedAt: string, packId?: string): CompletionRecord => ({
  id,
  finishedAt,
  ...(packId === undefined ? {} : { packId }),
});

describe('parts of the day (BR6.2)', () => {
  it('puts each boundary in the right part', () => {
    const cases: [number, string][] = [
      [4, 'night'],
      [5, 'morning'],
      [11, 'morning'],
      [12, 'afternoon'],
      [16, 'afternoon'],
      [17, 'evening'],
      [21, 'evening'],
      [22, 'night'],
      [0, 'night'],
    ];
    for (const [hour, part] of cases) expect(partOfDay(hour)).toBe(part);
  });

  it('reads the local hour of an instant from the date functions', () => {
    const local = new Date(2025, 5, 1, 16, 59).toISOString();
    expect(localHour(local)).toBe(16);
  });
});

describe('the most finished time of day and pack (BR6.3, BR6.4)', () => {
  it('gives one record both facts', () => {
    expect(computeInsights([rec('a', at(5), 'calm-pack')], hourOf)).toEqual({
      hasData: true,
      mostFinishedTimeOfDay: 'morning',
      mostFinishedPackId: 'calm-pack',
    });
  });

  it('picks the largest group', () => {
    const records = [
      rec('a', at(8), 'calm-pack'),
      rec('b', at(20), 'move-pack'),
      rec('c', at(21), 'move-pack'),
      rec('d', at(9), 'calm-pack'),
      rec('e', at(21, 30), 'move-pack'),
    ];
    expect(computeInsights(records, hourOf)).toMatchObject({
      mostFinishedTimeOfDay: 'evening',
      mostFinishedPackId: 'move-pack',
    });
  });

  it('breaks a tie by the most recent finish', () => {
    const records = [
      rec('a', at(8), 'calm-pack'),
      rec('b', at(13), 'move-pack'),
      rec('c', at(9), 'calm-pack'),
      rec('d', at(14), 'move-pack'),
    ];
    // afternoon and morning both 2; afternoon finished last. move-pack and calm-pack both 2.
    expect(computeInsights(records, hourOf)).toEqual({
      hasData: true,
      mostFinishedTimeOfDay: 'afternoon',
      mostFinishedPackId: 'move-pack',
    });
  });

  it('breaks a tie that is still equal by the fixed order and the lower id', () => {
    const same = at(8);
    const dayParts = [rec('a', same, 'zeta-pack'), rec('b', at(12), 'alpha-pack')];
    // different latest instants: the later one (afternoon, alpha) wins both
    expect(computeInsights(dayParts, hourOf)).toMatchObject({
      mostFinishedTimeOfDay: 'afternoon',
      mostFinishedPackId: 'alpha-pack',
    });
    // equal latest instants force the fixed order and the alphabetical id
    const equal = [rec('a', at(8), 'zeta-pack'), rec('b', at(8), 'alpha-pack')];
    expect(computeInsights(equal, hourOf).mostFinishedPackId).toBe('alpha-pack');
    const parts = [rec('a', at(8), 'p'), rec('b', at(8), 'p')];
    let n = 0;
    const alternating = () => (n++ % 2 === 0 ? 23 : 6); // night and morning, same count and instant
    expect(computeInsights(parts, alternating).mostFinishedTimeOfDay).toBe('morning');
  });

  it('lets my-actions win like any pack', () => {
    const records = [rec('a', at(8)), rec('b', at(9), ''), rec('c', at(10), 'calm-pack')];
    expect(computeInsights(records, hourOf).mostFinishedPackId).toBe('my-actions');
  });
});

describe('no data and no counts (BR6.1, BR6.5, BR5.7)', () => {
  it('gives hasData no and nothing else for an empty history', () => {
    expect(computeInsights([], hourOf)).toEqual({ hasData: false });
  });

  it('holds no count, percentage or date in the result', () => {
    const result = computeInsights([rec('a', at(8), 'calm-pack'), rec('b', at(9))], hourOf);
    expect(Object.keys(result).sort()).toEqual([
      'hasData',
      'mostFinishedPackId',
      'mostFinishedTimeOfDay',
    ]);
    expect(JSON.stringify(result)).not.toMatch(/\d/);
  });
});
