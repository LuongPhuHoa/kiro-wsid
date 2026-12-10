// The saved timer record: its shape (entities.md ActiveSession), the checks on a start
// request (BR1.1) and the field-by-field check done on every read (BR4.1, BR4.5).
// Values are parsed as data and never evaluated (NFR6.3).

import type { TimerState } from '../contracts';

export type SessionState = 'running' | 'paused' | 'ended';

/** The one saved timer. Instants are ISO 8601 text. */
export interface ActiveSession {
  id: string;
  actionId: string;
  actionName?: string;
  /** Absent for the person's own action. */
  packId?: string;
  openEnded: boolean;
  state: SessionState;
  /** Countdown length including every added 5 minutes; 0 for an open-ended timer. */
  totalSeconds: number;
  /** Countdown in state running only. */
  endsAt?: string;
  /** Countdown in state paused only. */
  secondsLeft?: number;
  /** Open-ended timer only: time counted before the current run segment. */
  elapsedSeconds?: number;
  /** Open-ended timer in state running only. */
  runStartedAt?: string;
  updatedAt: string;
}

export const MAX_START_SECONDS = 14400; // 240 minutes, the longest action (BR1.1)
export const EXTEND_SECONDS = 300; // BR2.4
export const FUTURE_TOLERANCE_MS = 5 * 60 * 1000; // BR4.5
export const STALE_AFTER_MS = 12 * 60 * 60 * 1000; // BR4.4
export const PACK_ID_SHAPE = /^[a-z0-9-]{1,64}$/; // BR5.2

export interface CheckedStart {
  actionId: string;
  seconds: number;
  actionName?: string;
  packId?: string;
}

/** BR1.1. Throws a RangeError naming the first field that broke its limit. */
export function checkStart(raw: unknown): CheckedStart {
  const r = (raw !== null && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const { actionId, seconds, actionName, packId } = r;
  if (typeof actionId !== 'string' || actionId.length < 1 || actionId.length > 64) {
    throw new RangeError('actionId must be 1 to 64 characters');
  }
  if (
    typeof seconds !== 'number' ||
    !Number.isInteger(seconds) ||
    seconds < 0 ||
    seconds > MAX_START_SECONDS
  ) {
    throw new RangeError(`seconds must be a whole number from 0 to ${MAX_START_SECONDS}`);
  }
  const out: CheckedStart = { actionId, seconds };
  if (actionName !== undefined) {
    const name = typeof actionName === 'string' ? actionName.trim() : '';
    if (name.length < 1 || name.length > 60) {
      throw new RangeError('actionName must be 1 to 60 characters');
    }
    out.actionName = name;
  }
  if (packId !== undefined && packId !== '') {
    if (typeof packId !== 'string' || !PACK_ID_SHAPE.test(packId)) {
      throw new RangeError('packId must be 1 to 64 lowercase letters, digits and hyphens');
    }
    out.packId = packId;
  }
  return out;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function wholeNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}

/** An instant that is readable; returns its time in milliseconds or undefined. */
function instant(v: unknown): number | undefined {
  if (typeof v !== 'string') return undefined;
  const ms = Date.parse(v);
  return Number.isNaN(ms) ? undefined : ms;
}

/**
 * Check a saved record field by field (BR4.1, BR4.5). Returns a clean session built only from
 * the fields the state needs, or undefined when anything fails. `now` is in milliseconds.
 */
export function readSession(raw: unknown, now: number): ActiveSession | undefined {
  if (!isObject(raw)) return undefined;
  const { id, actionId, actionName, packId, openEnded, state, totalSeconds } = raw;
  if (typeof id !== 'string' || id.length < 1 || id.length > 100) return undefined;
  if (typeof actionId !== 'string' || actionId.length < 1 || actionId.length > 64) return undefined;
  if (actionName !== undefined) {
    if (typeof actionName !== 'string' || actionName.length < 1 || actionName.length > 60) {
      return undefined;
    }
  }
  if (packId !== undefined && (typeof packId !== 'string' || !PACK_ID_SHAPE.test(packId))) {
    return undefined;
  }
  if (typeof openEnded !== 'boolean') return undefined;
  if (state !== 'running' && state !== 'paused' && state !== 'ended') return undefined;
  if (!wholeNumber(totalSeconds)) return undefined;
  const updated = instant(raw.updatedAt);
  if (updated === undefined || updated > now + FUTURE_TOLERANCE_MS) return undefined;

  const session: ActiveSession = {
    id,
    actionId,
    openEnded,
    state,
    totalSeconds,
    updatedAt: raw.updatedAt as string,
  };
  if (actionName !== undefined) session.actionName = actionName as string;
  if (packId !== undefined) session.packId = packId as string;

  if (openEnded) {
    if (state === 'ended' || totalSeconds !== 0) return undefined;
    if (!wholeNumber(raw.elapsedSeconds)) return undefined;
    session.elapsedSeconds = raw.elapsedSeconds;
    if (state === 'running') {
      const started = instant(raw.runStartedAt);
      if (started === undefined || started > now + FUTURE_TOLERANCE_MS) return undefined;
      session.runStartedAt = raw.runStartedAt as string;
    }
    return session;
  }

  if (totalSeconds < 1) return undefined;
  if (state === 'running') {
    const ends = instant(raw.endsAt);
    if (ends === undefined || ends > now + totalSeconds * 1000 + FUTURE_TOLERANCE_MS) {
      return undefined;
    }
    session.endsAt = raw.endsAt as string;
  } else if (state === 'paused') {
    if (!wholeNumber(raw.secondsLeft) || raw.secondsLeft > totalSeconds) return undefined;
    session.secondsLeft = raw.secondsLeft;
  }
  return session;
}

/** The state callers see: a running open-ended timer is `open-ended` (entities.md). */
export function publicState(session: ActiveSession): TimerState {
  return session.openEnded && session.state === 'running' ? 'open-ended' : session.state;
}

/** BR1.3: time left from the end moment, rounded up, kept from 0 to the countdown length. */
export function secondsLeftOf(session: ActiveSession, now: number): number {
  if (session.openEnded) return 0;
  if (session.state === 'paused') return session.secondsLeft ?? 0;
  if (session.state === 'ended' || session.endsAt === undefined) return 0;
  const left = Math.ceil((Date.parse(session.endsAt) - now) / 1000);
  return Math.min(Math.max(left, 0), session.totalSeconds);
}

/** BR4.3, BR4.5: time counted so far; a clock moved back adds nothing and never goes down. */
export function elapsedSecondsOf(session: ActiveSession, now: number): number {
  const base = session.elapsedSeconds ?? 0;
  if (session.state !== 'running' || session.runStartedAt === undefined) return base;
  const segment = Math.floor((now - Date.parse(session.runStartedAt)) / 1000);
  return base + Math.max(segment, 0);
}
