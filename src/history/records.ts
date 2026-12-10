// The saved history: the CompletionRecord shape, the finish check (BR5.1, BR5.2) and the
// item-by-item read check (BR5.6). Values are parsed as data and never evaluated (NFR6.3).

/** One finished action: only when, and from which pack. No name, no duration, no count. */
export interface CompletionRecord {
  id: string;
  /** ISO 8601 instant. */
  finishedAt: string;
  /** Absent for the person's own action. */
  packId?: string;
}

export const DAY_MS = 24 * 60 * 60 * 1000;
export const RETENTION_MS = 30 * DAY_MS; // BR5.4
export const MAX_RECORDS = 3000; // BR5.5
export const DOUBLE_PRESS_MS = 2000; // BR5.3
export const FUTURE_TOLERANCE_MS = 5 * 60 * 1000; // BR5.1
export const PACK_ID_SHAPE = /^[a-z0-9-]{1,64}$/; // BR5.2

export interface CheckedFinish {
  /** Normalised ISO 8601 text and its time in milliseconds. */
  finishedAt: string;
  ms: number;
  packId?: string;
}

/** BR5.1 and BR5.2. Throws a RangeError naming the field that broke its limit. */
export function checkFinish(raw: unknown, now: number): CheckedFinish {
  const r = (raw !== null && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ms = typeof r.finishedAt === 'string' ? Date.parse(r.finishedAt) : Number.NaN;
  if (Number.isNaN(ms)) throw new RangeError('finishedAt must be a readable time');
  if (now - ms > RETENTION_MS || ms - now > FUTURE_TOLERANCE_MS) {
    throw new RangeError('finishedAt must be within the last 30 days and not in the future');
  }
  const out: CheckedFinish = { finishedAt: new Date(ms).toISOString(), ms };
  const packId = r.packId;
  if (packId !== undefined && packId !== '') {
    if (typeof packId !== 'string' || !PACK_ID_SHAPE.test(packId)) {
      throw new RangeError('packId must be 1 to 64 lowercase letters, digits and hyphens');
    }
    out.packId = packId;
  }
  return out;
}

/** BR5.6: one saved item passes or is dropped. Returns a clean record or undefined. */
export function readItem(item: unknown, now: number): CompletionRecord | undefined {
  if (item === null || typeof item !== 'object' || Array.isArray(item)) return undefined;
  const { id, finishedAt, packId } = item as Record<string, unknown>;
  if (typeof id !== 'string' || id.length < 1 || id.length > 100) return undefined;
  if (typeof finishedAt !== 'string') return undefined;
  const ms = Date.parse(finishedAt);
  if (Number.isNaN(ms) || now - ms > RETENTION_MS || ms - now > FUTURE_TOLERANCE_MS) {
    return undefined;
  }
  if (packId === undefined || packId === '') return { id, finishedAt };
  if (typeof packId !== 'string' || !PACK_ID_SHAPE.test(packId)) return undefined;
  return { id, finishedAt, packId };
}
