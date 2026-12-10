// Preferences: owns the saved record named `preferences` (contract C1).
// It loads once on first use and keeps the record in memory (NFR1.2). A change is written
// first and memory is updated only after the write succeeds (BR7.2, NFR6.5).

import {
  UnreadableDataError,
  channel as sharedChannel,
  type MessageChannel,
  type PreferenceChange,
  type PreferencesReply,
} from '../contracts';
import { readRecord, writeRecord } from '../storage';
import {
  applyChange,
  cloneRecord,
  defaultPreferences,
  readPreferences,
  type PreferencesRecord,
} from './record';

export class Preferences {
  private record: PreferencesRecord | null = null;
  /** Set when the saved record could not be read; named once in the next reply (BR7.6). */
  private pendingUnreadable = false;

  constructor(private readonly channel: MessageChannel = sharedChannel) {}

  private load(): PreferencesRecord {
    if (this.record) return this.record;
    try {
      const { value, found } = readRecord('preferences');
      this.record = found ? readPreferences(value) : defaultPreferences();
    } catch (error) {
      if (!(error instanceof UnreadableDataError)) throw error;
      this.pendingUnreadable = true;
      this.record = defaultPreferences();
    }
    return this.record;
  }

  /** The current record, for in-process readers (the Recommender). Never clears the unreadable flag. */
  peek(): PreferencesRecord {
    return this.load();
  }

  private reply(): PreferencesReply {
    const r = cloneRecord(this.load());
    const unreadable: PreferencesReply['unreadable'] = this.pendingUnreadable
      ? ['preferences']
      : [];
    this.pendingUnreadable = false;
    return { ...r, unreadable };
  }

  /** `preferences/get`: the full record plus the unreadable list, which is emptied by this reply. */
  get(): PreferencesReply {
    return this.reply();
  }

  /** `preferences/set`: apply one change, save it, then tell the others. */
  set(change: PreferenceChange): PreferencesReply {
    const next = applyChange(this.load(), change);
    writeRecord('preferences', next); // throws StorageFullError; memory stays as it was
    this.record = next;
    this.channel.publish('preferences/changed', { key: change.key });
    return this.reply();
  }

  /** Answer the preferences topics on the channel. Returns the function that stops answering. */
  register(): () => void {
    const offs = [
      this.channel.respond('preferences/get', () => this.get()),
      this.channel.respond('preferences/set', (change) => this.set(change)),
    ];
    return () => offs.forEach((off) => off());
  }
}
