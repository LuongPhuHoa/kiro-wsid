// ActionLibrary: the starter catalogue plus the person's own actions.
// It owns the saved record `personal-actions` (contract C1). The record loads once and stays
// in memory; a change writes first and updates memory only after the write succeeds (BR6.3, NFR6.5).

import {
  InvalidActionError,
  UnreadableDataError,
  channel as sharedChannel,
  type ActionItem,
  type MessageChannel,
  type PackSummary,
  type PersonalActionFields,
  type Topics,
  type UnreadableRecord,
} from '../contracts';
import { readRecord, writeRecord } from '../storage';
import { STARTER_ACTIONS, packSummaries } from './catalogue';
import { checkPersonal, readPersonalList } from './personal';

type UpdateRequest = Topics['library/personal-action/update']['request'];

export class ActionLibrary {
  private personal: ActionItem[] | null = null;
  /** Set when the saved record could not be read; named once in the next list reply (BR7.6). */
  private pendingUnreadable = false;
  private counter = 0;

  constructor(
    private readonly channel: MessageChannel = sharedChannel,
    private readonly now: () => number = Date.now,
  ) {}

  private load(): ActionItem[] {
    if (this.personal) return this.personal;
    try {
      const { value, found } = readRecord('personal-actions');
      this.personal = found ? readPersonalList(value) : [];
    } catch (error) {
      if (!(error instanceof UnreadableDataError)) throw error;
      this.pendingUnreadable = true; // starter actions only until the person saves a new one (BR6.4)
      this.personal = [];
    }
    return this.personal;
  }

  /** Every action a suggestion can use: starter first, then personal in the order added. No flag is cleared. */
  peekAll(): ActionItem[] {
    return [...STARTER_ACTIONS, ...this.load()];
  }

  packs(): PackSummary[] {
    return packSummaries();
  }

  /** `library/personal-action/list`: the personal actions plus the unreadable list, emptied by this reply. */
  list(): { actions: ActionItem[]; unreadable: UnreadableRecord[] } {
    const actions = this.load().map((a) => ({ ...a, modes: [...a.modes] }));
    const unreadable: UnreadableRecord[] = this.pendingUnreadable ? ['personal-actions'] : [];
    this.pendingUnreadable = false;
    return { actions, unreadable };
  }

  private newId(existing: ActionItem[]): string {
    // Timestamp plus a counter: unique, and an id is never handed out twice in a visit.
    for (;;) {
      this.counter += 1;
      const id = `my-${this.now().toString(36)}-${this.counter}`;
      if (!existing.some((a) => a.id === id)) return id;
    }
  }

  private commit(next: ActionItem[]): void {
    writeRecord('personal-actions', { actions: next }); // throws StorageFullError; the list stays as it was
    this.personal = next;
  }

  save(input: PersonalActionFields): { id: string } {
    const checked = checkPersonal(input);
    if (!checked.ok) throw invalid(checked.fields);
    const current = this.load();
    const item: ActionItem = { id: this.newId(current), ...checked.value };
    this.commit([...current, item]);
    this.channel.publish('library/personal-action/changed', { id: item.id, change: 'added' });
    return { id: item.id };
  }

  update(req: UpdateRequest): { id: string } {
    const current = this.load();
    const index = current.findIndex((a) => a.id === req?.id);
    if (index < 0)
      throw new InvalidActionError(`No personal action with id ${String(req?.id)}`, ['id']);
    const { id, ...changes } = req;
    const old = current[index];
    // The merged action is checked as a whole (BR6.1).
    const checked = checkPersonal({
      name: old.name,
      durationMinutes: old.durationMinutes,
      energy: old.energy,
      modes: old.modes,
      kind: old.kind,
      ...definedOnly(changes),
    });
    if (!checked.ok) throw invalid(checked.fields);
    const next = [...current];
    next[index] = { id, ...checked.value };
    this.commit(next);
    this.channel.publish('library/personal-action/changed', { id, change: 'updated' });
    return { id };
  }

  remove(id: string): { removed: boolean } {
    const current = this.load();
    if (!current.some((a) => a.id === id)) return { removed: false };
    this.commit(current.filter((a) => a.id !== id));
    this.channel.publish('library/personal-action/changed', { id, change: 'deleted' });
    return { removed: true };
  }

  /** Answer the library topics on the channel. Returns the function that stops answering. */
  register(): () => void {
    const offs = [
      this.channel.respond('library/packs/list', () => ({ packs: this.packs() })),
      this.channel.respond('library/personal-action/list', () => this.list()),
      this.channel.respond('library/personal-action/save', (p) => this.save(p)),
      this.channel.respond('library/personal-action/update', (p) => this.update(p)),
      this.channel.respond('library/personal-action/delete', (p) => this.remove(p.id)),
    ];
    return () => offs.forEach((off) => off());
  }
}

function invalid(fields: string[]): InvalidActionError {
  return new InvalidActionError(`Fix these fields: ${fields.join(', ')}`, fields);
}

function definedOnly(o: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
}
