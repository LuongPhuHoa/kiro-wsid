import { beforeEach, describe, expect, it, vi } from 'vitest';
import { KEY_PREFIX, readRecord, removeRecord, writeRecord } from '../../src/storage';
import { StorageFullError, UnreadableDataError } from '../../src/contracts';

class FakeStorage {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) {
    return this.data.has(k) ? (this.data.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new DOMException('full', 'QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

let fake: FakeStorage;

beforeEach(() => {
  fake = new FakeStorage();
  vi.stubGlobal('localStorage', fake);
  Object.defineProperty(window, 'localStorage', { value: fake, configurable: true });
});

describe('storage helper', () => {
  it('round trips a record', () => {
    expect(writeRecord('preferences', { theme: 'dark' })).toEqual({ saved: true });
    expect(readRecord('preferences')).toEqual({ value: { theme: 'dark' }, found: true });
  });

  it('reports a missing record as not found', () => {
    expect(readRecord('personal-actions')).toEqual({ value: {}, found: false });
  });

  it('throws UnreadableDataError for corrupt data and never returns it', () => {
    fake.data.set(`${KEY_PREFIX}active-session`, '{not json');
    expect(() => readRecord('active-session')).toThrow(UnreadableDataError);
    fake.data.set(`${KEY_PREFIX}active-session`, '42');
    expect(() => readRecord('active-session')).toThrow(UnreadableDataError);
  });

  it('throws StorageFullError when the write is refused', () => {
    fake.failWrites = true;
    expect(() => writeRecord('completion-records', { items: [] })).toThrow(StorageFullError);
  });

  it('removes a record and says whether it existed', () => {
    writeRecord('preferences', { a: 1 });
    expect(removeRecord('preferences')).toEqual({ removed: true });
    expect(removeRecord('preferences')).toEqual({ removed: false });
    expect(readRecord('preferences').found).toBe(false);
  });

  it('keeps records apart with the app prefix', () => {
    fake.data.set('preferences', '{"outside":true}');
    writeRecord('preferences', { inside: true });
    expect(fake.data.get('preferences')).toBe('{"outside":true}');
    expect(fake.data.has(`${KEY_PREFIX}preferences`)).toBe(true);
    expect(readRecord('personal-actions').found).toBe(false);
  });

  it('treats blocked storage as a failed write and an unreadable read', () => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
      configurable: true,
    });
    expect(() => writeRecord('preferences', {})).toThrow(StorageFullError);
    expect(() => readRecord('preferences')).toThrow(UnreadableDataError);
  });
});
