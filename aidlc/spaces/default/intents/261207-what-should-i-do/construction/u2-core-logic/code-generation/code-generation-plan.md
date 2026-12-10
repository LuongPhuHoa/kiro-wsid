# Code Generation Plan: u2-core-logic

## Summary

- Builds: the rules and data behind the suggestions: Preferences, ActionLibrary (with the starter catalogue) and Recommender, wired to the shared message channel.
- Touches: new `src/preferences/`, `src/library/`, `src/recommender/`, `src/core-logic.ts`; small additions to `src/contracts/messages.ts` and `src/contracts/errors.ts`; a safety change in `src/contracts/channel.ts`; `vitest.config.ts` (coverage include); new tests under `tests/unit/`.
- Adds: no new saved field beyond the two records `preferences` and `personal-actions` already named in contract C1. Channel additions: topics `preferences/set`, `library/packs/list`, `library/personal-action/list`, `update`, `delete`, `changed`; fields `unreadable` and the NoFitError `reason`; an optional `kind` on the personal action save payload. No new dependency.
- Tests: about 45 Vitest unit tests across the three components, the catalogue and the channel wiring, plus a timed check for the 50 and 20 millisecond targets.

## Scope and sources

Unit U2 `u2-core-logic` (library). Stories: US1.3, US2.1 to US2.5, US3.1 to US3.3, US7.1 (the logic half; screens come from U4 and U5). Design: `functional-design/` (entities, rules BR1.1 to BR7.6, functional spec W1 to W5), `nfr-requirements/` (NFR1.1 to NFR9.1) and `nfr-design/` (security design, logical components). Test strategy: standard, test-after, 80% line floor. Build order: Preferences, then ActionLibrary, then Recommender, then the wiring.

Two design follow-ups from the NFR Design review are built here: the coverage `include` in `vitest.config.ts` must also measure the new folders so the 80% line floor applies to this Unit (the floor value is not lowered), and the channel's `publish` must not let a throwing listener turn a saved write into a reported failure.

## Steps

- [x] Step 1: Contract additions. In `src/contracts/messages.ts` add the topics and fields of the functional spec: `preferences/set` (request: one change, reply: record plus `unreadable`), `library/packs/list`, `library/personal-action/list`, `library/personal-action/update`, `library/personal-action/delete`, notice `library/personal-action/changed` (`{ id, change }`), `unreadable` on the `preferences/get` and personal-action list replies, and an optional `kind` on the personal action save payload. In `src/contracts/errors.ts` give `NoFitError` a `reason` (`no-match`, `all-packs-off`, `time-missing`). Traces: contract C2 additions, BR2.3, BR2.4, BR3.6, BR7.6.
- [x] Step 2: Channel safety. In `src/contracts/channel.ts`, make `publish` catch an error thrown by one listener so the others still run and the publisher is not failed; the error is reported with `console.error`. Add a test for it. Traces: NFR6.5.
- [x] Step 3: Preferences (implement). `src/preferences/`: the record shape from `entities.md` (ContextChoice, PackSwitch list, KindFilter, ThemeSetting), defaults (BR7.1), field-by-field validation on read (BR7.3), load once and keep in memory, change functions with write-then-update-memory (BR7.2), the pending unreadable flag cleared on the next reply (BR7.6), `preferences/changed` notices after a successful save, handlers for `preferences/get` and `preferences/set`. Names: `ContextChoice` (time, energy, mode), `PackSwitch` (packId, on), `KindFilter` (kind), `ThemeSetting` (themeOverride, stillMotion). Traces: US1.3 (AC1.3.1 to AC1.3.3), US3.2 (AC3.2.2), BR7.1 to BR7.5.
- [x] Step 4: Preferences tests (write and run). `tests/unit/preferences.test.ts` (about 10 tests): defaults on first visit, round trip of each choice, a bad field takes its default, an unknown pack id is ignored, unreadable record gives defaults and names `preferences` once, a failed write throws `StorageFullError` and leaves memory unchanged, a changed notice is sent, all packs off is saved.
- [x] Step 5: ActionLibrary (implement). `src/library/catalogue.ts`: five packs and at least 50 starter actions (Action: id, name, durationMinutes, energy, modes, kind, reason, packId) written to meet BR5.1 to BR5.4, including at least 2 low-energy actions of 5 minutes or less for every mode. `src/library/`: personal actions with validation (BR6.1: name trimmed 1 to 60, duration whole number 1 to 240, energy, modes, kind), generated `my-` ids, save, update, delete and list, write-then-update-memory (BR6.3), the `library/personal-action/changed` notice, `library/packs/list` (id, name, action count; no switch state), unreadable handling (BR6.4, BR7.6). Traces: US3.1 (AC3.1.1 to AC3.1.3), US7.1 (AC7.1.1, AC7.1.2), BR5.1 to BR5.4, BR6.1 to BR6.4.
- [x] Step 6: ActionLibrary tests (write and run). `tests/unit/library.test.ts` and `tests/unit/catalogue.test.ts` (about 17 tests): the 60-combination coverage test with at least 2 matches each, five packs of at least 10 actions, at least 3 actions per kind, every starter action within the BR5.3 limits, personal action validation errors naming each field, duplicates allowed, update and delete of an unknown id, a failed write leaves the list as it was, an unreadable record gives starter actions only, a change notice on add, update and delete.
- [x] Step 7: Recommender (implement). `src/recommender/`: pure functions for candidates (BR1.4), matching (BR1.1 to BR1.5), relaxation (BR2.1 to BR2.4, with `relaxed` computed for the picked action), the fit label (BR3.2) and the ordered pick (BR3.1, BR3.3, BR4.1), and a SuggestionCycle (contextKey, shownIds, lastId) with resets (BR3.4); a random source passed in (default `Math.random`); handlers for `suggestion/request` and `suggestion/next`; subscriptions to `preferences/changed` and `library/personal-action/changed` (BR3.4, BR3.7). The Recommender reads Preferences and ActionLibrary through their in-process functions and never clears their unreadable flags. Traces: US2.1 to US2.5, US3.2, US3.3 (AC2.1.1, AC2.2.1 to AC2.2.3, AC2.3.1 to AC2.3.3, AC2.4.3, AC2.5.1, AC2.5.2, AC3.2.1, AC3.2.3, AC3.3.1 to AC3.3.3, AC7.1.3), BR1.1 to BR4.2.
- [x] Step 8: Recommender tests (write and run). `tests/unit/recommender.test.ts` (about 14 tests, with a fixed random source): match rules for time, energy and mode, open-ended time, personal action with no mode, closest fit relaxing mode then energy then time with the right `relaxed` list, NoFitError reasons (`no-match`, `all-packs-off`, `time-missing`), no repeat of the last action, only-fit on a single match, restart after every match is shown, narrowing for too-tired and its order, fit label from the unnarrowed pool, shown list cleared on a context, pack or kind change, delete removes the id from the cycle, a request `kind` is ignored.
- [x] Step 9: Wiring and channel tests (write and run). `src/core-logic.ts` registers every provider on the shared channel; `tests/unit/core-logic.test.ts` (about 4 tests) checks the topics through the channel: a reply for each request topic, `unreadable` reaches the caller once, a throwing listener on `changed` does not fail a delete.
- [x] Step 10: Performance and safety checks (write and run). `tests/unit/core-logic-limits.test.ts`: a pick with the catalogue plus 500 generated personal actions stays under 50 milliseconds over 100 picks, loading a 500-action record stays under 20 milliseconds, a counting fake storage proves a pick makes no storage read, and a source test fails when a file under `src/preferences/`, `src/library/` or `src/recommender/` uses `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`. Traces: NFR1.1, NFR1.2, NFR2.1, NFR6.1.
- [x] Step 11: Coverage configuration. In `vitest.config.ts` add `src/preferences/**`, `src/library/**` and `src/recommender/**` to the coverage `include`; the 80 percent line threshold stays as it is. Traces: NFR8.1.
- [x] Step 12: Wire into the app start. `src/main.ts` calls the registration from `src/core-logic.ts`, with no screen change. Traces: contract C2.
- [x] Step 13: Documentation and traceability. Inline comments on the pick order and the relaxation steps; build and run notes and the list of channel additions for the ui Units in `code-summary.md`; `source-manifest.json` and `traceability.json`.

## Assumptions

- The starter actions are written by this Unit, in plain English with short reasons, to meet the catalogue rules; the person can edit them later. They are fixed data, not saved.
- Personal action ids use a `my-` prefix with a timestamp and a counter from the saved record, so they are unique and never reused.
- The build does not change `AGENTS.md`, `IDEA.md`, `.gitignore` or `skills-lock.json`.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "We implement each part first, then write and run that part's tests before moving on.",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "We treat tests as part of every piece of work. We build a part, then write and run that part's tests.\n\n- **Methodology**: test-after\n- **Ordering**: We implement each part first, then write and run that part's tests before moving on.\n- **Methodology evidence**: The person chose test-after in the interview (Q3). The project is greenfield, so there is no code or history to inspect.\n- Coverage: 80 percent line-coverage floor, from the org default for feature scope."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:b933d547c0852fc7008e301227a3db7cc3d078746a877ba3120c0a9e01f4b5d6",
  "contract_sha256": "sha256:c7e3ca2a28518d7f93eb96f2c29d4d47fb2bb44d81930de7c7e928996b9feab9"
}
```
