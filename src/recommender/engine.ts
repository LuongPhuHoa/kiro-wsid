// The Recommender's pure functions. No storage, no channel, no clock: the random source is passed in.
// Energy order is low, then medium, then high.

import type {
  ActionItem,
  EnergyChoice,
  FitKind,
  KindChoice,
  ModeChoice,
  ReasonChip,
  RelaxedAxis,
  TimeChoice,
} from '../contracts';

export interface Context {
  time: TimeChoice;
  energy: EnergyChoice;
  mode: ModeChoice;
}

export type Random = () => number;

export const ENERGY_RANK: Record<EnergyChoice, number> = { low: 0, medium: 1, high: 2 };

/** Closest fit may allow a duration up to this many minutes longer than the chosen time (BR2.1 step 3). */
const TIME_SLACK_MINUTES = 5;

/** BR1.1: the action fits when its duration is at or below the chosen time; open fits any. */
const fitsTime = (a: ActionItem, time: TimeChoice, slack = 0): boolean =>
  time === 'open' || a.durationMinutes <= Number(time) + slack;

/** BR1.2: the action's energy equals the chosen energy or is lower (`extra` allows one level more). */
const fitsEnergy = (a: ActionItem, energy: EnergyChoice, extra = 0): boolean =>
  ENERGY_RANK[a.energy] <= ENERGY_RANK[energy] + extra;

/** BR1.3: a personal action with no mode tag fits every mode. */
const fitsMode = (a: ActionItem, mode: ModeChoice): boolean =>
  a.modes.length === 0 || a.modes.includes(mode);

/**
 * BR1.4: candidates are the actions of packs that are on, plus every personal action,
 * narrowed to one kind when the filter is not `all`. A personal action of kind `none`
 * never matches a filter other than `all`.
 */
export function candidates(
  actions: ActionItem[],
  packsOn: ReadonlySet<string>,
  kind: KindChoice,
): ActionItem[] {
  return actions.filter(
    (a) => (a.packId === undefined || packsOn.has(a.packId)) && (kind === 'all' || a.kind === kind),
  );
}

export interface Pool {
  actions: ActionItem[];
  /** 0 is an exact match pool; 1 to 3 are the closest-fit relaxation steps. */
  step: 0 | 1 | 2 | 3;
}

/**
 * BR1.5 and BR2.1: the pool for a context. Try the exact match first. If nothing matches,
 * relax in a fixed order and stop at the first step that yields a match:
 *   step 1 ignores the mode,
 *   step 2 also allows one energy level higher,
 *   step 3 also allows a duration up to 5 minutes longer than the chosen time.
 * The kind filter and the pack switches are never relaxed (they are applied before this).
 */
export function buildPool(cands: ActionItem[], ctx: Context): Pool {
  const tries: { step: Pool['step']; test: (a: ActionItem) => boolean }[] = [
    {
      step: 0,
      test: (a) => fitsTime(a, ctx.time) && fitsEnergy(a, ctx.energy) && fitsMode(a, ctx.mode),
    },
    { step: 1, test: (a) => fitsTime(a, ctx.time) && fitsEnergy(a, ctx.energy) },
    { step: 2, test: (a) => fitsTime(a, ctx.time) && fitsEnergy(a, ctx.energy, 1) },
    {
      step: 3,
      test: (a) => fitsTime(a, ctx.time, TIME_SLACK_MINUTES) && fitsEnergy(a, ctx.energy, 1),
    },
  ];
  for (const { step, test } of tries) {
    const actions = cands.filter(test);
    if (actions.length > 0) return { actions, step };
  }
  return { actions: [], step: 3 };
}

/** BR3.2: the fit label comes from the pool before any narrowing. */
export function fitOf(pool: Pool): FitKind {
  if (pool.step > 0) return 'closest-fit';
  return pool.actions.length === 1 ? 'only-fit' : 'exact';
}

/** BR2.2: only the axes on which the picked action fails the original rule, in the order mode, energy, time. */
export function relaxedAxes(a: ActionItem, ctx: Context): RelaxedAxis[] {
  const axes: RelaxedAxis[] = [];
  if (!fitsMode(a, ctx.mode)) axes.push('mode');
  if (!fitsEnergy(a, ctx.energy)) axes.push('energy');
  if (!fitsTime(a, ctx.time)) axes.push('time');
  return axes;
}

export interface Cycle {
  contextKey: string;
  shownIds: string[];
  lastId?: string;
}

/**
 * BR3.1 pick order, after the pool is built:
 *   (2) too-tired narrows the pool to lower energy than the last action, when that leaves something,
 *   (3) prefer actions not shown yet; if all were shown, clear the shown list and use the whole pool,
 *   (4) if more than one is left, drop the action shown last,
 *   (5) pick one at random.
 * The cycle is updated in place. `lastAction` is the action shown last, if still known.
 */
export function pick(
  pool: ActionItem[],
  cycle: Cycle,
  reason: ReasonChip | undefined,
  lastAction: ActionItem | undefined,
  random: Random,
): ActionItem {
  let narrowed = pool;
  if (reason === 'too-tired' && lastAction) {
    const lower = pool.filter((a) => ENERGY_RANK[a.energy] < ENERGY_RANK[lastAction.energy]);
    if (lower.length > 0) narrowed = lower;
  }

  let left = narrowed.filter((a) => !cycle.shownIds.includes(a.id));
  if (left.length === 0) {
    cycle.shownIds = [];
    left = narrowed;
  }
  if (left.length > 1 && cycle.lastId !== undefined) {
    left = left.filter((a) => a.id !== cycle.lastId);
  }

  const index = Math.min(left.length - 1, Math.floor(random() * left.length));
  const chosen = left[index];
  cycle.shownIds.push(chosen.id);
  cycle.lastId = chosen.id;
  return chosen;
}

/** BR3.4: the context of a cycle: the request plus the kind filter and the packs that are on. */
export function contextKey(ctx: Context, kind: KindChoice, packsOn: ReadonlySet<string>): string {
  return [ctx.time, ctx.energy, ctx.mode, kind, [...packsOn].sort().join(',')].join('|');
}
