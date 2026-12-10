// TimerSession: owns the saved record named `active-session` (contract C1) and answers
// `timer/start`, `timer/control` and `timer/get` on the shared channel (contract C3).
//
// End-moment design (BR1.3): a running countdown is kept as the moment it ends (`endsAt`),
// never as a counter that is ticked down. Every number this class sends is computed from the
// clock at that moment, so a sleeping device or a slow background tab cannot make it drift,
// and a reload loses nothing. The one-second tick only reads the clock and memory (NFR1.2).
//
// Writes (BR4.6): a change the caller asked for writes first and changes memory only after the
// write succeeded. A write nobody asked for (the end by the clock, restore, stale removal, the
// 5 minute refresh) changes memory first, reports a failure once with console.error and is
// tried again at the next change or load.

import {
  NoActiveSessionError,
  StorageFullError,
  UnreadableDataError,
  channel as sharedChannel,
  type MessageChannel,
  type TimerGetReply,
  type TimerState,
  type TimerStateNotice,
  type UnreadableRecord,
} from '../contracts';
import { readRecord, removeRecord, writeRecord } from '../storage';
import {
  EXTEND_SECONDS,
  STALE_AFTER_MS,
  checkStart,
  elapsedSecondsOf,
  publicState,
  readSession,
  secondsLeftOf,
  type ActiveSession,
  type SessionState,
} from './session';

/** The clock as a small function, so tests can move time (NFR8.2). */
export type Clock = () => number;

const TICK_MS = 1000;
const REFRESH_MS = 5 * 60 * 1000; // BR4.4
const COMMANDS = ['pause', 'resume', 'stop', 'extend'] as const;
export type TimerCommand = (typeof COMMANDS)[number];

interface Change {
  state: SessionState;
  totalSeconds?: number;
  endsAt?: string;
  secondsLeft?: number;
  elapsedSeconds?: number;
  runStartedAt?: string;
}

const iso = (ms: number): string => new Date(ms).toISOString();

/** A new session built from the old one's identity fields and only the fields the state needs. */
function changed(s: ActiveSession, change: Change, now: number): ActiveSession {
  const out: ActiveSession = {
    id: s.id,
    actionId: s.actionId,
    openEnded: s.openEnded,
    state: change.state,
    totalSeconds: change.totalSeconds ?? s.totalSeconds,
    updatedAt: iso(now),
  };
  if (s.actionName !== undefined) out.actionName = s.actionName;
  if (s.packId !== undefined) out.packId = s.packId;
  if (change.endsAt !== undefined) out.endsAt = change.endsAt;
  if (change.secondsLeft !== undefined) out.secondsLeft = change.secondsLeft;
  if (change.elapsedSeconds !== undefined) out.elapsedSeconds = change.elapsedSeconds;
  if (change.runStartedAt !== undefined) out.runStartedAt = change.runStartedAt;
  return out;
}

export class TimerSession {
  private session: ActiveSession | null = null;
  private loaded = false;
  /** Set when the saved record could not be read; named once in the next `timer/get` (BR4.1). */
  private pendingUnreadable = false;
  /** Set when a saved timer could not be removed; the removal is tried again later. */
  private pendingRemoval = false;
  private failureReported = false;
  private counter = 0;
  private tickHandle: ReturnType<typeof setInterval> | undefined;
  private refreshHandle: ReturnType<typeof setInterval> | undefined;
  private noticeHandle: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly channel: MessageChannel = sharedChannel,
    private readonly clock: Clock = Date.now,
  ) {}

  // ---- reading and restoring -------------------------------------------------------------

  /** Restore the saved timer once per visit (W4). Returns true when this call did the load. */
  private load(): boolean {
    if (this.loaded) return false;
    this.loaded = true;
    const now = this.clock();
    let raw: unknown;
    try {
      const result = readRecord('active-session');
      if (!result.found) return true;
      raw = result.value;
    } catch (error) {
      if (!(error instanceof UnreadableDataError)) throw error;
      this.pendingUnreadable = true;
      return true;
    }
    const saved = readSession(raw, now);
    if (!saved) {
      this.pendingUnreadable = true; // the bad record is left alone until the next start
      return true;
    }
    // BR4.4: the wait counts from the later of updatedAt and the end of a running countdown.
    const endsAt =
      saved.state === 'running' && saved.endsAt !== undefined
        ? Date.parse(saved.endsAt)
        : -Infinity;
    const waitingSince = Math.max(Date.parse(saved.updatedAt), endsAt);
    if (now - waitingSince > STALE_AFTER_MS) {
      this.removeQuietly();
      return true;
    }
    this.session = saved;
    this.settle(now, false); // BR4.2: an end that passed while the page was closed
    this.syncIntervals();
    return true;
  }

  private takeUnreadable(): UnreadableRecord[] {
    const out: UnreadableRecord[] = this.pendingUnreadable ? ['active-session'] : [];
    this.pendingUnreadable = false;
    return out;
  }

  /** What the screens are told about a session: plain values and numbers only (NFR3.1). */
  private describe(s: ActiveSession, now: number): TimerStateNotice {
    const out: TimerStateNotice = {
      state: publicState(s),
      openEnded: s.openEnded,
      actionId: s.actionId,
    };
    if (s.actionName !== undefined) out.actionName = s.actionName;
    if (s.packId !== undefined) out.packId = s.packId;
    if (s.openEnded) out.elapsedSeconds = elapsedSecondsOf(s, now);
    else out.secondsLeft = secondsLeftOf(s, now);
    return out;
  }

  /** `timer/get`: the timer as it is now. The first call of a visit restores it (W4). */
  get(): TimerGetReply {
    const first = this.load();
    if (!first) this.retryRemoval();
    const now = this.clock();
    this.settle(now, true);
    const unreadable = this.takeUnreadable();
    const s = this.session;
    if (!s) return { active: false, unreadable };
    if (first) this.noticeAfterReply();
    return { active: true, ...this.describe(s, now), unreadable };
  }

  /** One `timer/state` notice follows the reply of the first `timer/get`, never before it. */
  private noticeAfterReply(): void {
    this.noticeHandle = setTimeout(() => {
      this.noticeHandle = undefined;
      const s = this.session;
      if (s) this.channel.publish('timer/state', this.describe(s, this.clock()));
    }, 0);
  }

  // ---- starting and controlling ----------------------------------------------------------

  private newId(now: number): string {
    this.counter += 1;
    const random = Math.random().toString(36).slice(2, 6);
    return `timer-${now.toString(36)}-${this.counter.toString(36)}-${random}`;
  }

  /** A write the caller asked for. A refused write throws and nothing else changes (BR4.6). */
  private save(next: ActiveSession): void {
    try {
      writeRecord('active-session', next);
    } catch (error) {
      throw error instanceof StorageFullError ? error : new StorageFullError();
    }
    this.failureReported = false;
    this.pendingRemoval = false;
  }

  /** `timer/start` (W1). */
  start(request: unknown): { state: TimerState } {
    const c = checkStart(request); // RangeError first; nothing changes
    const now = this.clock();
    const s: ActiveSession = {
      id: this.newId(now),
      actionId: c.actionId,
      openEnded: c.seconds === 0,
      state: 'running',
      totalSeconds: c.seconds,
      updatedAt: iso(now),
    };
    if (c.actionName !== undefined) s.actionName = c.actionName;
    if (c.packId !== undefined) s.packId = c.packId;
    if (c.seconds === 0) {
      s.elapsedSeconds = 0;
      s.runStartedAt = iso(now);
    } else {
      s.endsAt = iso(now + c.seconds * 1000);
    }
    this.save(s); // BR1.2: one write replaces any saved timer
    this.loaded = true;
    this.session = s;
    this.syncIntervals();
    this.channel.publish('timer/state', this.describe(s, now));
    return { state: publicState(s) };
  }

  /** `timer/control` (W2). */
  control(request: unknown): { state: TimerState } {
    const command = (request as { command?: unknown } | null)?.command;
    if (!COMMANDS.includes(command as TimerCommand)) {
      throw new RangeError('command must be pause, resume, stop or extend');
    }
    this.load();
    const now = this.clock();
    if (!this.session) throw new NoActiveSessionError(); // BR2.5
    this.settle(now, true); // a countdown past its end ends first (BR2.1, BR3.1)
    const s = this.session;
    if (!s) throw new NoActiveSessionError();

    switch (command as TimerCommand) {
      case 'stop':
        return this.stop();
      case 'pause':
        if (s.state === 'running') {
          this.commit(
            s.openEnded
              ? changed(s, { state: 'paused', elapsedSeconds: elapsedSecondsOf(s, now) }, now)
              : changed(s, { state: 'paused', secondsLeft: secondsLeftOf(s, now) }, now),
          );
        }
        break;
      case 'resume':
        if (s.state === 'paused') {
          this.commit(
            s.openEnded
              ? changed(
                  s,
                  {
                    state: 'running',
                    elapsedSeconds: s.elapsedSeconds ?? 0,
                    runStartedAt: iso(now),
                  },
                  now,
                )
              : changed(
                  s,
                  { state: 'running', endsAt: iso(now + (s.secondsLeft ?? 0) * 1000) },
                  now,
                ),
          );
        }
        break;
      case 'extend':
        if (s.state === 'ended') {
          this.commit(
            changed(
              s,
              {
                state: 'running',
                totalSeconds: s.totalSeconds + EXTEND_SECONDS,
                endsAt: iso(now + EXTEND_SECONDS * 1000),
              },
              now,
            ),
          );
        }
        break;
    }
    return { state: publicState(this.session as ActiveSession) };
  }

  /** Write first, then change memory and tell the others (BR4.6). */
  private commit(next: ActiveSession): void {
    this.save(next);
    this.session = next;
    this.syncIntervals();
    this.channel.publish('timer/state', this.describe(next, this.clock()));
  }

  /** BR2.3: remove the timer; nothing goes to the history. */
  private stop(): { state: TimerState } {
    try {
      removeRecord('active-session');
    } catch {
      throw new StorageFullError('Record active-session cannot be removed');
    }
    this.failureReported = false;
    this.pendingRemoval = false;
    this.session = null;
    this.syncIntervals();
    this.channel.publish('timer/state', { state: 'stopped' });
    return { state: 'stopped' };
  }

  /**
   * BR3.3: close the timer after a finish was saved. Handed to CompletionHistory by the wiring.
   * It never throws: the finish stands. If the saved timer cannot be removed it is cleared in
   * memory, the failure is reported once and the removal is tried again later.
   */
  close(): void {
    this.load();
    if (!this.session) return;
    this.session = null;
    this.syncIntervals();
    this.removeQuietly();
    this.channel.publish('timer/state', { state: 'stopped' });
  }

  // ---- clock-driven steps ----------------------------------------------------------------

  /** BR3.1: a running countdown at or past its end becomes `ended`. */
  private settle(now: number, notify: boolean): void {
    const s = this.session;
    if (!s || s.openEnded || s.state !== 'running' || s.endsAt === undefined) return;
    if (Date.parse(s.endsAt) > now) return;
    const ended = changed(s, { state: 'ended' }, now);
    this.session = ended;
    this.saveQuietly(ended);
    this.syncIntervals();
    if (notify) this.channel.publish('timer/state', this.describe(ended, now));
  }

  /** The one-second tick: reads the clock and memory only (NFR1.2, BR3.2). */
  private tick(): void {
    const s = this.session;
    if (!s || s.state !== 'running') {
      this.syncIntervals();
      return;
    }
    const now = this.clock();
    this.settle(now, true);
    if (this.session !== s) return; // it ended; the state notice said so
    const d = this.describe(s, now);
    this.channel.publish('timer/tick', {
      state: d.state,
      openEnded: s.openEnded,
      ...(d.secondsLeft !== undefined ? { secondsLeft: d.secondsLeft } : {}),
      ...(d.elapsedSeconds !== undefined ? { elapsedSeconds: d.elapsedSeconds } : {}),
    });
  }

  /** BR4.4: while a timer is saved, `updatedAt` is refreshed every 5 minutes. */
  private refresh(): void {
    const s = this.session;
    if (!s) {
      this.syncIntervals();
      return;
    }
    const now = this.clock();
    this.settle(now, true);
    if (this.session !== s) return; // ending wrote the record already
    const next: ActiveSession = { ...s, updatedAt: iso(now) };
    this.session = next;
    this.saveQuietly(next);
  }

  private saveQuietly(next: ActiveSession): void {
    try {
      writeRecord('active-session', next);
      this.failureReported = false;
    } catch (error) {
      this.report(error);
    }
  }

  private removeQuietly(): void {
    try {
      removeRecord('active-session');
      this.pendingRemoval = false;
      this.failureReported = false;
    } catch (error) {
      this.pendingRemoval = true;
      this.report(error);
    }
  }

  private retryRemoval(): void {
    if (this.pendingRemoval && !this.session) this.removeQuietly();
  }

  /** A failure nobody asked about is reported once, until a write succeeds again (BR4.6). */
  private report(error: unknown): void {
    if (this.failureReported) return;
    this.failureReported = true;
    console.error('The saved timer could not be updated; it will be tried again', error);
  }

  private syncIntervals(): void {
    const s = this.session;
    if (s && s.state === 'running') {
      this.tickHandle ??= setInterval(() => this.tick(), TICK_MS);
    } else if (this.tickHandle !== undefined) {
      clearInterval(this.tickHandle);
      this.tickHandle = undefined;
    }
    if (s) {
      this.refreshHandle ??= setInterval(() => this.refresh(), REFRESH_MS);
    } else if (this.refreshHandle !== undefined) {
      clearInterval(this.refreshHandle);
      this.refreshHandle = undefined;
    }
  }

  /** Stop the one-second and 5 minute intervals and any waiting notice. Used by tests. */
  dispose(): void {
    this.session = null;
    this.syncIntervals();
    if (this.noticeHandle !== undefined) clearTimeout(this.noticeHandle);
    this.noticeHandle = undefined;
  }

  /** Answer the timer topics on the channel. Returns the function that stops answering. */
  register(): () => void {
    const offs = [
      this.channel.respond('timer/start', (request) => this.start(request)),
      this.channel.respond('timer/control', (request) => this.control(request)),
      this.channel.respond('timer/get', () => this.get()),
    ];
    return () => offs.forEach((off) => off());
  }
}
