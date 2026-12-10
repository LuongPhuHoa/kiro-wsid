import { vi } from 'vitest';

/** A small in-memory stand-in for localStorage. Counts reads; can refuse writes. */
export class FakeStorage {
  data = new Map<string, string>();
  failWrites = false;
  reads = 0;
  getItem(k: string) {
    this.reads += 1;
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

/** Install a fresh fake as window.localStorage and return it. Call inside beforeEach. */
export function installFakeStorage(): FakeStorage {
  const fake = new FakeStorage();
  vi.stubGlobal('localStorage', fake);
  Object.defineProperty(window, 'localStorage', { value: fake, configurable: true });
  return fake;
}

export const PREFS_KEY = 'wsid:v1:preferences';
export const PERSONAL_KEY = 'wsid:v1:personal-actions';
