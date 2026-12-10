// CompletionHistory: owns the saved record named `completion-records` (contract C1) and
// answers `history/record` and `insights/request` on the shared channel (contract C3).
// It keeps the list in memory after the first load. A finish is written first and memory is
// changed only after the write succeeded (BR4.6, BR3.3). The only thing it asks of the timer
// is a function handed in by the wiring, so it never imports TimerSession's code.

import {
  StorageFullError,
  UnreadableDataError,
  channel as sharedChannel,
  type MessageChannel,
  type UnreadableRecord,
} from '../contracts';
import { readRecord, writeRecord } from '../storage';
import { computeInsights, localHour, type HourOf } from './insights';
import {
  DOUBLE_PRESS_MS,
  MAX_RECORDS,
  RETENTION_MS,
  checkFinish,
  readItem,
  type CompletionRecord,
} from './records';

/** The clock as a small function, so tests can move time (NFR8.2). */
export type Clock = () => number;

export class CompletionHistory {
  private list: CompletionRecord[] | null = null;
  /** Set when the saved record could not be read; named once in the next insights reply. */
  private pendingUnreadable = false;
  /** True while the saved record is unreadable: it is left alone until a finish is saved (BR5.6). */
  private diskUnreadable = false;
  /** True when the in-memory list is cleaner than the saved one and the clean-up write failed. */
  private dirty = false;
  private failureReported = false;
  private counter = 0;

  constructor(
    private readonly channel: MessageChannel = sharedChannel,
    private readonly clock: Clock = Date.now,
    /** BR3.3: closes the saved timer after a finish was saved. */
    private readonly closeTimer: () => void = () => undefined,
    private readonly hourOf: HourOf = localHour,
  ) {}

  /** Load once per visit, item by item (BR5.6). */
  private load(now: number): CompletionRecord[] {
    if (this.list) return this.list;
    let items: CompletionRecord[] = [];
    let dropped = 0;
    try {
      const { value, found } = readRecord('completion-records');
      if (found) {
        const raw = (value as { records?: unknown }).records;
        if (!Array.isArray(raw)) throw new UnreadableDataError('records is not a list');
        for (const item of raw) {
          const ok = readItem(item, now);
          if (ok) items.push(ok);
        }
        dropped = raw.length - items.length;
      }
    } catch (error) {
      if (!(error instanceof UnreadableDataError)) throw error;
      this.pendingUnreadable = true;
      this.diskUnreadable = true;
      items = [];
      dropped = 0;
    }
    this.list = items;
    if (dropped > 0) this.dirty = true; // old or bad items were removed from memory
    this.flush();
    return items;
  }

  /** BR5.4: remove records older than 30 days. A record exactly 30 days old is kept. */
  private purge(now: number): void {
    const list = this.list as CompletionRecord[];
    const kept = list.filter((r) => now - Date.parse(r.finishedAt) <= RETENTION_MS);
    if (kept.length !== list.length) {
      this.list = kept;
      this.dirty = true;
    }
    this.flush();
  }

  /** The clean-up write nobody asked for: skipped while unreadable; a failure is reported once. */
  private flush(): void {
    if (!this.dirty || this.diskUnreadable || !this.list) return;
    try {
      writeRecord('completion-records', { records: this.list });
      this.dirty = false;
      this.failureReported = false;
    } catch (error) {
      if (!this.failureReported) {
        this.failureReported = true;
        console.error('The saved history could not be cleaned up; it will be tried again', error);
      }
    }
  }

  private newId(now: number): string {
    this.counter += 1;
    const random = Math.random().toString(36).slice(2, 6);
    return `done-${now.toString(36)}-${this.counter.toString(36)}-${random}`;
  }

  /** `history/record` (W3). The reply says it is saved and carries the id, and no count (BR5.7). */
  record(request: unknown): { saved: boolean; id: string } {
    const now = this.clock();
    const finish = checkFinish(request, now); // RangeError first; nothing changes
    this.load(now);
    this.purge(now);
    const list = this.list as CompletionRecord[];

    // BR5.3: the same pack within 2 seconds is the same finish pressed twice.
    const same = list.find(
      (r) =>
        (r.packId ?? '') === (finish.packId ?? '') &&
        Math.abs(Date.parse(r.finishedAt) - finish.ms) <= DOUBLE_PRESS_MS,
    );
    if (same) return { saved: true, id: same.id };

    const created: CompletionRecord = { id: this.newId(now), finishedAt: finish.finishedAt };
    if (finish.packId !== undefined) created.packId = finish.packId;
    let next = [...list, created];
    const last = list[list.length - 1];
    if (last && Date.parse(last.finishedAt) > finish.ms) {
      // keep the list oldest first, so the cap below drops the oldest (BR5.5)
      next.sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt));
    }
    if (next.length > MAX_RECORDS) next = next.slice(next.length - MAX_RECORDS);

    try {
      writeRecord('completion-records', { records: next });
    } catch (error) {
      throw error instanceof StorageFullError ? error : new StorageFullError();
    }
    this.list = next;
    this.diskUnreadable = false; // a saved finish replaces the unreadable record
    this.dirty = false;
    this.failureReported = false;

    // BR3.3: the finish stands even if closing the timer fails.
    try {
      this.closeTimer();
    } catch (error) {
      console.error('The timer could not be closed after the finish', error);
    }
    return { saved: true, id: created.id };
  }

  private takeUnreadable(): UnreadableRecord[] {
    const out: UnreadableRecord[] = this.pendingUnreadable ? ['completion-records'] : [];
    this.pendingUnreadable = false;
    return out;
  }

  /** `insights/request` (W5): computed from the last 30 days at the moment of asking. */
  insights(): ReturnType<typeof computeInsights> & { unreadable: UnreadableRecord[] } {
    const now = this.clock();
    this.load(now);
    this.purge(now);
    const unreadable = this.takeUnreadable();
    return { ...computeInsights(this.list as CompletionRecord[], this.hourOf), unreadable };
  }

  /** Answer the history topics on the channel. Returns the function that stops answering. */
  register(): () => void {
    const offs = [
      this.channel.respond('history/record', (request) => this.record(request)),
      this.channel.respond('insights/request', () => this.insights()),
    ];
    return () => offs.forEach((off) => off());
  }
}
