# Code Summary: u3-timer-and-history

## Files created

- `src/timer/session.ts`, `timer.ts`, `index.ts`: the ActiveSession shape, the start check (BR1.1), the field-by-field read check (BR4.1, BR4.5), the time left and time counted from the clock (BR1.3, BR4.3), the `TimerSession` class with the start, control and get handlers, the one-second tick, the 5 minute refresh of `updatedAt`, the restore with the 12 hour wait, and a `close()` the wiring hands to CompletionHistory.
- `src/history/records.ts`, `insights.ts`, `history.ts`, `index.ts`: the CompletionRecord shape, the finish check (BR5.1, BR5.2), the item-by-item read check (BR5.6), the pure insight functions (`partOfDay`, `computeInsights`, `localHour`), and the `CompletionHistory` class with the double-press rule, 30 day retention, the 3000 cap, unreadable handling and the `history/record` and `insights/request` handlers.
- `src/timer-and-history.ts`: `registerTimerAndHistory(channel, clock)` registers both providers, hands CompletionHistory `timer.close()` and returns `{ timer, history, dispose }`.
- Tests: `tests/unit/timer.test.ts` (30), `history.test.ts` (14), `insights.test.ts` (9), `timer-and-history.test.ts` (5), `timer-history-limits.test.ts` (6).

## Files modified

- `src/contracts/messages.ts`: the channel additions below. Prettier reformatted the file, which had changes from earlier Units.
- `src/main.ts`: calls `registerTimerAndHistory()` after `registerCoreLogic()`; no screen change.
- `vitest.config.ts`: coverage `include` adds `src/timer/**` and `src/history/**`; the 80 percent threshold is unchanged.
- `tests/unit/contracts.test.ts`: one test for the C3 additions.

## Channel additions for u4-main-flow and u6-insights

- `timer/get` replies with `TimerGetReply`: `active`, `state`, `openEnded`, `actionId`, `actionName`, `packId`, `secondsLeft`, `elapsedSeconds`, `unreadable`. u4-main-flow must call it once at start-up: that restores the timer and starts the ticks.
- `timer/tick` notice: numbers only (`state`, `openEnded`, `secondsLeft` or `elapsedSeconds`), once a second while running. It never announces anything.
- `timer/start` takes optional `actionName` and `packId` beside `actionId` and `seconds` (0 seconds means open-ended). A bad value is a RangeError naming the field.
- `timer/state` notice now carries `openEnded`, `actionId`, `actionName` and `packId`; the stopped notice is `{ state: 'stopped' }`.
- `history/record` replies `{ saved, id }`. Pass the timer's `packId` (none for the person's own action). A saved finish closes the timer.
- `insights/request` replies with `hasData` and, when yes, `mostFinishedTimeOfDay` (`morning`, `afternoon`, `evening`, `night`; type `TimeOfDay`) and `mostFinishedPackId` (a pack id or `my-actions`, which u6-insights shows as "My actions"), plus `unreadable`.
- `UnreadableRecord` gains `active-session` and `completion-records`.
- New exported types: `TimeOfDay`, `TimerGetReply`, `TimerStateNotice`, `TimerTickNotice`.

## Key implementation decisions

- The first `timer/state` notice after a restore is sent after the reply, through a zero-delay timeout, because the channel awaits the handler; the notice is sent only when a timer was restored.
- A running countdown past its end is ended before `get`, any control command, the tick and the refresh, so a late tick in a background tab cannot make extend or pause do nothing.
- `close()` never throws. If removing the saved timer fails after a finish was saved, the timer is cleared in memory, the failure is reported once with `console.error`, and the removal is tried again at the next `get`.
- A failed clean-up write is reported once and retried at the next insights request or finish; the 30 day clean-up is skipped while `completion-records` is unreadable.
- Ids are `timer-<time>-<counter>-<random>` and `done-<time>-<counter>-<random>`.
- A finish that arrives out of order is sorted into place, so the 3000 cap drops the oldest.
- `finishedAt` is stored as normalised ISO text. The 12 hour wait, the 2 second double press and the 5 minute future tolerance are named constants.

## Test coverage summary

- Unit-scoped run (6 files): 72 passed, 0 failed. Full unit suite: 15 files, 136 passed.
- Unit coverage run: 58 passed. `src/timer` and `src/history` together: 99 percent lines, 93.33 percent branches. `src/history` 100 percent lines; `src/timer` 98.47 percent lines (uncovered: defensive branches at `timer.ts` 341-342 and 360-361).
- `npx eslint` on the Unit paths: 0 problems. `npx tsc --noEmit`: 0 errors.
- The 20 and 50 millisecond limits are asserted as written and pass with a history of 3000 records.

## Tests written but not executed in this stage

- Playwright end-to-end tests and `npm run build`: not run here; they belong to Build and Test and to the Unit checkpoint.
- The 5 KB compressed addition check (NFR2.1) needs a build before and after the Unit and is left to Build and Test.

## Deviations from the plan

- More tests than the plan's "about 45": 64 new tests, because the restore, invalid-field and write-failure branches needed their own cases. No target was lowered.
- Added exported types (`TimeOfDay`, `TimerGetReply`, `TimerStateNotice`, `TimerTickNotice`) in `src/contracts/messages.ts`.
- The timer's ticks and the 5 minute refresh start only after the first `timer/get` or `timer/start`.
- Files changed before approval (`.taste-skill/build.json`, `scripts/check-bundle-size.mjs`, `test-results/.last-run.json`, `src/contracts/channel.ts`, `src/contracts/errors.ts`, `src/storage/records.ts`, `package.json`, `vite.config.ts`, `tests/unit/hardening.test.ts`) were not touched by this build.
