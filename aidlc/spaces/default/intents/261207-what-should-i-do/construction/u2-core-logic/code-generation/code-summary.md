# Code Summary: u2-core-logic

## Files created

- `src/preferences/record.ts`, `preferences.ts`, `index.ts`: record shape, defaults, field-by-field read check, write-then-update-memory, unreadable flag, `preferences/get` and `preferences/set` handlers, `preferences/changed` notices.
- `src/library/catalogue.ts`: five packs, 55 starter actions (11 per pack).
- `src/library/personal.ts`, `library.ts`, `index.ts`: personal action validation (BR6.1), save, update, delete, list, `my-` ids, `library/packs/list`, change notices, unreadable handling.
- `src/recommender/engine.ts`, `recommender.ts`, `index.ts`: pure candidate, match, relaxation, fit and ordered pick functions; `Recommender` with `suggestion/request` and `suggestion/next`, subscribed to the two `changed` notices. Comments on the pick order and relaxation steps are inline.
- `src/core-logic.ts`: `registerCoreLogic(channel?, random?)` registers every provider and returns `dispose`.
- Tests: `tests/unit/preferences.test.ts` (10), `library.test.ts` (11), `catalogue.test.ts` (4), `recommender.test.ts` (19), `core-logic.test.ts` (4), `core-logic-limits.test.ts` (4), and the helper `tests/unit/helpers/fake-storage.ts` (not named in the plan; a shared in-memory storage fake).

## Files modified

- `src/contracts/messages.ts`: new topics and types (see Channel additions).
- `src/contracts/errors.ts`: `NoFitError` has a `reason`; `InvalidActionError` has `fields`.
- `src/contracts/channel.ts`: `publish` catches a throwing listener, reports it with `console.error`, and keeps delivering.
- `src/main.ts`: calls `registerCoreLogic()`; no screen change.
- `vitest.config.ts`: coverage `include` adds the three new folders; the 80 percent threshold is unchanged.
- `tests/unit/contracts.test.ts`: channel safety test and error field tests.

## Channel additions for the UI Units

- `preferences/set` takes one `PreferenceChange` (key `time`, `energy`, `mode`, `pack`, `kind`, `themeOverride` or `stillMotion`). A disallowed value or unknown pack id throws `RangeError`.
- `library/packs/list`, `library/personal-action/list`, `update`, `delete`, and the notice `library/personal-action/changed` (`{ id, change }`).
- `unreadable` on the `preferences/get`, `preferences/set` and personal-action list replies. The `preferences/get` reply is typed `PreferencesReply`.
- Optional `kind` on the personal action save payload.
- `NoFitError.reason`: `no-match`, `all-packs-off`, `time-missing`.
- The `kind` filter and pack switches are read from Preferences at pick time; a `kind` in `suggestion/request` is ignored.

## Key implementation decisions

- Personal actions go out with `packId` set to an empty string, as the entities say.
- Personal action ids are `my-<base36 timestamp>-<counter>`; the counter is in memory, so no saved field was added.
- A personal action's reason is always "One of your own actions."
- `peek()` and `peekAll()` let the Recommender read Preferences and ActionLibrary without clearing their unreadable flags.
- `relaxed` is returned only for a closest-fit pick.
- Prettier was run on the files touched.

## Test coverage summary

- Unit-scoped run (7 files): 59 passed, 0 failed.
- Full unit suite with coverage: 71 passed; project line coverage 99.4 percent, threshold met.
- Lines covered in this Unit's folders: `src/preferences` 100 percent, `src/library` 100 percent, `src/recommender` 100 percent.
- `npx eslint` on the Unit paths: 0 problems. `npx tsc --noEmit`: 0 errors.
- The 50 ms pick check (catalogue plus 500 personal actions, 100 picks) and the 20 ms load check pass at their original limits.

## Tests written but not executed in this stage

- Playwright end-to-end tests: not run here; they belong to Build and Test.
- `npm run build` and the bundle-size check: not run here; the 10 KB compressed-addition review from the NFR design is still open for Build and Test.

## Deviations from the plan

- Added the helper `tests/unit/helpers/fake-storage.ts` (shared test fake instead of a copy in each file).
- Added `fields` to `InvalidActionError` so a form can mark every field to fix.
- The Unit's changed files `.taste-skill/build.json`, `scripts/check-bundle-size.mjs`, `test-results/.last-run.json`, `src/storage/records.ts`, `package.json` and `vite.config.ts` were changed before approval and were not touched by this build.
