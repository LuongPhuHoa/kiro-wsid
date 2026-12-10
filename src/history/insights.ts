// The two gentle insights (BR6.1 to BR6.5). Pure functions over a list of records and a
// function that gives the local hour, so tests need no channel and no time zone (NFR8.3).
// Nothing here counts out loud: the result holds a flag and at most two plain values (BR6.5).

import type { TimeOfDay } from '../contracts';
import type { CompletionRecord } from './records';

/** The fixed group id for the person's own actions (BR6.4). */
export const MY_ACTIONS = 'my-actions';

/** The fixed order used as the last tie-break of BR6.3. */
const PARTS: readonly TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

export type HourOf = (finishedAt: string) => number;

/** The local hour of an instant, from the browser's own date functions. */
export const localHour: HourOf = (finishedAt) => new Date(finishedAt).getHours();

/** BR6.2: morning 05:00 to 11:59, afternoon 12:00 to 16:59, evening 17:00 to 21:59, else night. */
export function partOfDay(hour: number): TimeOfDay {
  if (hour >= 5 && hour <= 11) return 'morning';
  if (hour >= 12 && hour <= 16) return 'afternoon';
  if (hour >= 17 && hour <= 21) return 'evening';
  return 'night';
}

export interface Insights {
  hasData: boolean;
  mostFinishedTimeOfDay?: TimeOfDay;
  mostFinishedPackId?: string;
}

interface Group {
  count: number;
  latest: number;
}

function bump(map: Map<string, Group>, key: string, ms: number): void {
  const g = map.get(key);
  if (g) {
    g.count += 1;
    if (ms > g.latest) g.latest = ms;
  } else {
    map.set(key, { count: 1, latest: ms });
  }
}

/**
 * The largest group wins. A tie goes to the group with the most recent finish; a tie that is
 * still equal goes to `order` (BR6.3 fixed order, BR6.4 lower id in alphabetical order).
 */
function winner(map: Map<string, Group>, order: (a: string, b: string) => number): string {
  let best = '';
  let bestGroup: Group | undefined;
  for (const [key, g] of map) {
    if (
      !bestGroup ||
      g.count > bestGroup.count ||
      (g.count === bestGroup.count &&
        (g.latest > bestGroup.latest || (g.latest === bestGroup.latest && order(key, best) < 0)))
    ) {
      best = key;
      bestGroup = g;
    }
  }
  return best;
}

/** BR6.1, BR6.3, BR6.4: one pass over the records with two small maps. */
export function computeInsights(
  records: readonly CompletionRecord[],
  hourOf: HourOf = localHour,
): Insights {
  if (records.length === 0) return { hasData: false };
  const parts = new Map<string, Group>();
  const packs = new Map<string, Group>();
  for (const r of records) {
    const ms = Date.parse(r.finishedAt);
    bump(parts, partOfDay(hourOf(r.finishedAt)), ms);
    bump(packs, r.packId ? r.packId : MY_ACTIONS, ms);
  }
  return {
    hasData: true,
    mostFinishedTimeOfDay: winner(
      parts,
      (a, b) => PARTS.indexOf(a as TimeOfDay) - PARTS.indexOf(b as TimeOfDay),
    ) as TimeOfDay,
    mostFinishedPackId: winner(packs, (a, b) => (a < b ? -1 : a > b ? 1 : 0)),
  };
}
