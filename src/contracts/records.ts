// C1: names of the saved records. Each Unit reads and writes only the names it owns.

export const RECORD_NAMES = [
  'preferences',
  'personal-actions',
  'active-session',
  'completion-records',
] as const;

export type RecordName = (typeof RECORD_NAMES)[number];

export interface ReadResult<T extends object = object> {
  value: T;
  found: boolean;
}

export interface WriteResult {
  saved: boolean;
}

export interface RemoveResult {
  removed: boolean;
}
