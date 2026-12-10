// Recommender: answers `suggestion/request` and `suggestion/next` from memory only (NFR1.2).
// It reads Preferences and ActionLibrary through their in-process functions, never touches
// storage, and never clears their unreadable flags. The cycle lives in memory for the visit.

import {
  NoFitError,
  channel as sharedChannel,
  type ActionItem,
  type EnergyChoice,
  type MessageChannel,
  type ModeChoice,
  type ReasonChip,
  type SuggestedAction,
  type TimeChoice,
  type Topics,
} from '../contracts';
import type { ActionLibrary } from '../library';
import type { Preferences } from '../preferences';
import {
  buildPool,
  candidates,
  contextKey,
  fitOf,
  pick,
  relaxedAxes,
  type Context,
  type Cycle,
  type Random,
} from './engine';

type Reply = Topics['suggestion/request']['reply'];

const TIMES: readonly string[] = ['5', '15', '30', '60', 'open'];
const ENERGIES: readonly string[] = ['low', 'medium', 'high'];
const MODES: readonly string[] = ['focus', 'unwind', 'bored', 'change-of-pace'];

export class Recommender {
  private cycle: Cycle | null = null;
  /** The context of the last request, used by a reroll (BR3.5). */
  private lastContext: Context | null = null;

  constructor(
    private readonly preferences: Preferences,
    private readonly library: ActionLibrary,
    private readonly channel: MessageChannel = sharedChannel,
    private readonly random: Random = Math.random,
  ) {}

  /** `suggestion/request`. A `kind` on the request is ignored: the kind filter comes from Preferences (BR1.4). */
  request(req: Topics['suggestion/request']['request']): Reply {
    // BR3.6: a request with no time is refused, and nothing else changes.
    if (req?.time === undefined || req.time === null) throw new NoFitError('time-missing');
    if (!TIMES.includes(req.time) || !ENERGIES.includes(req.energy) || !MODES.includes(req.mode)) {
      throw new RangeError('Time, energy or mode is not an allowed value');
    }
    const ctx: Context = { time: req.time, energy: req.energy, mode: req.mode };
    this.lastContext = ctx;
    return this.suggest(ctx, undefined);
  }

  /** `suggestion/next`. Uses the last request's context, else the saved choices (BR3.5). */
  next(req: Topics['suggestion/next']['request']): Reply {
    let ctx = this.lastContext;
    if (!ctx) {
      const saved = this.preferences.peek().context;
      if (!saved.time) throw new NoFitError('time-missing');
      ctx = {
        time: saved.time as TimeChoice,
        energy: saved.energy as EnergyChoice,
        mode: saved.mode as ModeChoice,
      };
      this.lastContext = ctx;
    }
    return this.suggest(ctx, req?.reasonChip);
  }

  private suggest(ctx: Context, reason: ReasonChip | undefined): Reply {
    const prefs = this.preferences.peek();
    const packsOn = new Set(prefs.packs.filter((p) => p.on).map((p) => p.packId));
    const all = this.library.peekAll();
    const cands = candidates(all, packsOn, prefs.kind.kind);

    // BR3.4: a different context (including a pack or kind change) starts a new cycle.
    const key = contextKey(ctx, prefs.kind.kind, packsOn);
    if (!this.cycle || this.cycle.contextKey !== key)
      this.cycle = { contextKey: key, shownIds: [] };
    const cycle = this.cycle;

    const pool = buildPool(cands, ctx);
    if (pool.actions.length === 0) {
      // BR2.3 and BR2.4: nothing found, even after relaxing.
      throw new NoFitError(packsOn.size === 0 ? 'all-packs-off' : 'no-match');
    }

    const lastAction = cycle.lastId ? all.find((a) => a.id === cycle.lastId) : undefined;
    const chosen = pick(pool.actions, cycle, reason, lastAction, this.random);
    const fit = fitOf(pool);
    return fit === 'closest-fit'
      ? { action: toSuggested(chosen), fit, relaxed: relaxedAxes(chosen, ctx) }
      : { action: toSuggested(chosen), fit };
  }

  /** Answer the suggestion topics and listen for the notices that change a cycle. */
  register(): () => void {
    const offs = [
      this.channel.respond('suggestion/request', (p) => this.request(p)),
      this.channel.respond('suggestion/next', (p) => this.next(p)),
      // BR3.4: a pack switch or the kind filter starts the cycle again.
      this.channel.subscribe('preferences/changed', ({ key }) => {
        if ((key === 'pack' || key === 'kind') && this.cycle) {
          this.cycle.shownIds = [];
          this.cycle.lastId = undefined;
        }
      }),
      // BR3.7: a deleted action can never be shown again.
      this.channel.subscribe('library/personal-action/changed', ({ id, change }) => {
        if (change !== 'deleted' || !this.cycle) return;
        this.cycle.shownIds = this.cycle.shownIds.filter((s) => s !== id);
        if (this.cycle.lastId === id) this.cycle.lastId = undefined;
      }),
    ];
    return () => offs.forEach((off) => off());
  }
}

function toSuggested(a: ActionItem): SuggestedAction {
  return {
    id: a.id,
    name: a.name,
    durationMinutes: a.durationMinutes,
    reason: a.reason,
    packId: a.packId ?? '',
  };
}
