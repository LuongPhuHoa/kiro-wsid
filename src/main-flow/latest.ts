import type { Latest } from './flow';

/**
 * The latest-reply rule (functional spec, late replies): only the reply to the newest request
 * changes the screen. Any step change makes every request still in flight stale.
 */
export function createLatest(): Latest {
  let newest = 0;
  return {
    begin() {
      newest += 1;
      const mine = newest;
      return () => mine === newest;
    },
    invalidate() {
      newest += 1;
    },
  };
}
