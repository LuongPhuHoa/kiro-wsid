import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { readRecord } from '../../src/storage';
import { UnreadableDataError } from '../../src/contracts';

describe('storage hardening', () => {
  beforeEach(() => localStorage.clear());

  it('rejects an array as unreadable data', () => {
    localStorage.setItem('wsid:v1:settings', '[1,2]');
    expect(() => readRecord('settings' as never)).toThrow(UnreadableDataError);
  });

  it('uses no network call in the storage helper', () => {
    const dir = 'src/storage';
    for (const f of readdirSync(dir)) {
      const text = readFileSync(join(dir, f), 'utf8');
      expect(text).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/);
    }
  });
});
