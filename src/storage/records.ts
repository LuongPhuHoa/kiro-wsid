// C1 storage helper over localStorage. Data stays on this device.
// Unreadable data throws UnreadableDataError and is never returned.
// A refused write (quota or blocked storage) throws StorageFullError.

import { StorageFullError, UnreadableDataError } from '../contracts/errors';
import type { ReadResult, RecordName, RemoveResult, WriteResult } from '../contracts/records';

export const KEY_PREFIX = 'wsid:v1:';

function keyOf(name: RecordName): string {
  return `${KEY_PREFIX}${name}`;
}

function store(): Storage {
  // Accessing localStorage itself can throw when storage is blocked.
  try {
    return window.localStorage;
  } catch {
    throw new UnreadableDataError('Storage is blocked');
  }
}

export function readRecord<T extends object = object>(name: RecordName): ReadResult<T> {
  const raw = store().getItem(keyOf(name));
  if (raw === null) return { value: {} as T, found: false };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return { value: parsed as T, found: true };
  } catch {
    throw new UnreadableDataError(`Record ${name} cannot be read`);
  }
}

export function writeRecord(name: RecordName, value: object): WriteResult {
  try {
    store().setItem(keyOf(name), JSON.stringify(value));
    return { saved: true };
  } catch {
    throw new StorageFullError(`Record ${name} cannot be saved`);
  }
}

export function removeRecord(name: RecordName): RemoveResult {
  const s = store();
  const key = keyOf(name);
  const existed = s.getItem(key) !== null;
  s.removeItem(key);
  return { removed: existed };
}

