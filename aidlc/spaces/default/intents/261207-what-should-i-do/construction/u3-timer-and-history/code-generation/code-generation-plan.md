# Code Generation Plan: u3-timer-and-history

## Summary

- Builds: the timer that survives a reload (TimerSession) and the record of finished actions with the two gentle insights (CompletionHistory), wired to the shared message channel.
- Touches: new `src/timer/`, `src/history/`, `src/timer-and-history.ts`; additions to `src/contracts/messages.ts`; `src/main.ts` (one call at start); `vitest.config.ts` (coverage include); new tests under `tests/unit/`.
- Tests: about 45 Vitest unit tests across the two components, the insights, the wiring and the limits, plus timed checks for the 20 and 50 millisecond targets.

## Scope and sources

Unit U3 `u3-timer-and-history` (library). Stories: US4.1 to US4.5, US5.1 and US7.2 (the logic half; the screens come from U4 and U6). Design: `functional-design/` (entities, rules BR1.1 to BR6.5, functional spec W1 to W5 and the state machine), `nfr-requirements/` (NFR1.1 to NFR9.1) and `nfr-design/` (security design, logical components). Test strategy: standard, test-after, 80% line floor. Build order: TimerSession, then CompletionHistory, then the wiring.

Two points from the reviews are built here as the design says:

- The coverage `include` in `vitest.config.ts` must also measure `src/timer/**` and `src/history/**`, so the 80% floor applies to this Unit (the floor value is not lowered).
- After a finish is saved (BR3.3), the closing of the timer is a function handed to CompletionHistory by the wiring. If removing the saved timer fails after the finish was saved, the finish stands and the reply says it is saved, the timer is cleared in memory, the failure is reported once with `console.error`, and the removal is tried again at the next change or load. A Done pressed again after 2 seconds then adds nothing wrong, because the timer is already closed in memory. The 30 day clean-up is skipped while `completion-records` is unreadable, so the unreadable record is only replaced by a new finish (BR5.6).

## Steps

- [x] Step 1: Contract additions. In `src/contracts/messages.ts` add the topics and fields of the functional spec: `timer/get` (reply: `active`, `state`, `openEnded`, `actionId`, `actionName`, `packId`, `secondsLeft`, `elapsedSeconds`, `unreadable`), the notice `timer/tick`, optional `actionName` and `packId` on `timer/start`, `openEnded`, `actionId`, `actionName` and `packId` on the `timer/state` notice, `id` on the `history/record` reply, the insight values on the `insights/request` reply and `unreadable` on it, and the two record names in `UnreadableRecord`. Traces: contract C3 additions, BR1.1, BR4.1, BR5.7, BR6.5.
- [x] Step 2: TimerSession (implement). `src/timer/`: the ActiveSession record shape from `entities.md` with the field-by-field read check (BR4.1, BR4.5); start with its limits (BR1.1) and replacement (BR1.2); the time left from `endsAt` (BR1.3); pause, resume, stop, extend and the no-timer error (BR2.1 to BR2.5); the end by the clock (BR3.1); the one-second tick (BR3.2); restore on the first `timer/get` with the 12 hour wait (BR4.2 to BR4.4); caller-asked writes first and clock-driven writes reported once (BR4.6); the 5 minute refresh of `updatedAt`; `timer/start`, `timer/control` and `timer/get` handlers and the `timer/state` notice; a clock passed in as a function (default `Date.now`); a `close` function the wiring hands to CompletionHistory. Names: `ActiveSession` (id, actionId, actionName, packId, openEnded, state, totalSeconds, endsAt, secondsLeft, elapsedSeconds, runStartedAt, updatedAt). Traces: US4.1 (AC4.1.1, AC4.1.2), US4.2 (AC4.2.1 to AC4.2.3), US4.3 (AC4.3.1, AC4.3.2), US4.4 (AC4.4.1, AC4.4.3), US4.5 (AC4.5.1 to AC4.5.3), BR1.1 to BR4.6.
- [x] Step 3: TimerSession tests (write and run). `tests/unit/timer.test.ts` (about 16 tests, with a clock the test moves): start a countdown and an open-ended timer, bad seconds and bad ids refused, a start replaces a timer, pause and resume keep the time left, pause on a countdown at zero ends it, stop removes it, extend adds 5 minutes twice, extend and pause and resume that do not apply change nothing, control with no timer, a countdown ends once, ticks carry the numbers, restore while running, paused, ended and open-ended, a timer waiting 12 hours is kept and 12 hours plus one second is dropped, an unreadable or invalid record starts clean and is named once, a refused write leaves the timer as it was, and a clock-driven write that fails is reported and not thrown.
- [x] Step 4: CompletionHistory (implement). `src/history/`: the CompletionRecord shape and read check (BR5.6), the finish check (BR5.1, BR5.2), the double-press rule (BR5.3), 30 day retention (BR5.4), the 3000 cap (BR5.5), the unreadable handling with the skipped clean-up, the close function call after a saved finish (BR3.3), and pure insight functions: the four parts of the day from the local hour (BR6.2), the most finished time of day with its tie rule (BR6.3), the most finished pack with `my-actions` and its tie rule (BR6.4) and the reply fields (BR6.1, BR6.5); handlers for `history/record` and `insights/request`. Names: `CompletionRecord` (id, finishedAt, packId). Traces: US5.1 (AC5.1.1 to AC5.1.3), US7.2 (AC7.2.1 to AC7.2.3), BR3.3, BR5.1 to BR6.5.
- [x] Step 5: CompletionHistory tests (write and run). `tests/unit/history.test.ts` and `tests/unit/insights.test.ts` (about 18 tests): a finish saved with its pack, bad time and bad pack id refused, a finish for an own action, the double press within 2 seconds, 30 days kept and 30 days and one second removed, the 3000 cap dropping the oldest, one bad item dropped while the others stay, an unreadable record named once and left alone until a finish is saved, a refused write throws and changes nothing, a saved finish closes the timer and a failed removal still reports the finish as saved, each part-of-day boundary with a fixed hour source, the winner and the tie rules of both insights, `my-actions` winning, an empty history and an unreadable history giving hasData no, and no counts in any reply.
- [x] Step 6: Wiring and channel tests (write and run). `src/timer-and-history.ts` registers both providers on the shared channel and returns a function that stops them; `tests/unit/timer-and-history.test.ts` (about 4 tests) checks the topics through the channel: a reply for each request topic, `unreadable` reaches the caller once, a finish through `history/record` clears the timer and sends the stopped notice, and the first `timer/get` reply comes before its notice.
- [x] Step 7: Performance and safety checks (write and run). `tests/unit/timer-history-limits.test.ts`: start, control, get and record with a full history of 3000 records stay under 20 milliseconds, insights over 3000 records stay under 50 milliseconds, loading 3000 records stays under 20 milliseconds, a counting fake storage proves a tick makes no storage read or write, the passed-in clock proves the numbers stay within a second after an hour jump, and a source test fails when a file under `src/timer/` or `src/history/` uses `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`. Traces: NFR1.1, NFR1.2, NFR1.3, NFR2.1, NFR6.1.
- [x] Step 8: Coverage configuration. In `vitest.config.ts` add `src/timer/**` and `src/history/**` to the coverage `include`; the 80 percent line threshold stays as it is. Traces: NFR8.1.
- [x] Step 9: Wire into the app start. `src/main.ts` calls the registration from `src/timer-and-history.ts`, with no screen change. Traces: contract C3.
- [x] Step 10: Documentation and traceability. Inline comments on the end-moment design and the tie rules; build and run notes and the list of channel additions for u4-main-flow and u6-insights in `code-summary.md`; `source-manifest.json` and `traceability.json`.

## Assumptions

- Ids of a timer and of a finish are a prefix, the time, a counter and a short random part, so two tabs do not make the same id. Nothing is saved for them beyond the `id` field the entities already name.
- If a refused write leaves a finished timer on disk, a reload before the next successful write would show it again; this needs a full or blocked storage twice in a row and is accepted. [assumption]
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
