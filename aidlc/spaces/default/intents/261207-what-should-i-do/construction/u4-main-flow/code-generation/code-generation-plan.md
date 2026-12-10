# Code Generation Plan: u4-main-flow

## Summary

- Builds: the app frame (top bar, theme switch, announcer, focus moves, view mounting) and the four steps of the main screen (Context, Suggestion, Timer, Done), with the calm look, motion and layouts of the mockups.
- Touches: new `src/app/`, `src/main-flow/`, `src/styles/main-flow.css`; `src/main.ts`, `index.html` (only if the frame needs a hook) and `vitest.config.ts` (coverage include); new tests under `tests/unit/` and `tests/e2e/`.
- Tests: about 50 Vitest component tests across the controls, the frame and the four steps, plus about 8 Playwright checks of the main flow, a reload, reduced motion, the keyboard, a 320 pixel width and the timing budgets.

## Scope and sources

Unit U4 `u4-main-flow` (ui). Stories: US1.1 to US1.3, US2.1 to US2.5, US3.1, US4.1 to US4.5, US5.1, US5.2 and US6.1 to US6.3 (the screen half; the logic comes from u2-core-logic and u3-timer-and-history, the tokens from u1-foundation). Design: `functional-design/` (functional spec W1 to W11 and the state machine, frontend components), `nfr-requirements/` (NFR1.1 to NFR9.1) and `nfr-design/` (performance design, security design, logical components), plus the refined mockups and interaction spec. Test strategy: standard, test-after, 80% line floor. Build order: shared controls, frame, Context step, Suggestion step, Timer step, Done step, styles, wiring and end-to-end checks.

Project rule: the frontend is designed and built with the design-taste-frontend skill (`.agents/skills/design-taste-frontend/SKILL.md`), using the tokens u1-foundation dealt with it, and passes the skill's own checker and finish gate. The developer reads the skill before Step 2 and names the checker command and its result in the code summary. If the checker needs a tool that is not installed, the developer stops and reports the gap instead of installing anything.

Points from the design reviews that are built here as the designs say:

- When `history/record` fails, the Done step is shown with a plain note and the screen then sends `timer/control` with `stop`, so a timer is not left running behind it; the action is not counted as done (security design, functional spec Error Handling).
- A reason chip replaces the card at once and the reasons row returns only after the next Try another (Q1 A).
- The 150 millisecond budget of NFR1.2 ends when the new card is in the page and focus has moved.
- The contrast test also covers the Unit's composite pairs (text over the ring, text over the ambient background, the focus ring over the card and the ground).
- After a reload, Stop returns to the Context step because only the action name and pack id are saved with the timer.

## Steps

- [x] Step 1: Frame contract check. Read `src/contracts/app-frame.ts` and confirm `mountView`, `setTopBarLink`, `moveFocus` and `announce` are enough; add to that file only what the frame needs, with a note in the code summary. Traces: contract C4.
- [x] Step 2: Design skill and tokens. Read the design-taste-frontend skill and the foundation tokens (`src/styles/tokens.css`, `base.css`), decide the dealt moment (the completion moment of US5.1), and write the layout rules of `src/styles/main-flow.css` for the three width ranges (320 to 639, 640 to 1023, 1024 and wider up to 1200), 44 pixel targets, the light and dark looks, the focus ring (2 pixels, offset 2), the ring and the entrance (transform and opacity only), and the reduced-motion and still rules (`data-still` on the root). Traces: US6.1, US6.2, US6.3 (AC6.1.1 to AC6.3.3), NFR2.3, NFR5.1, NFR7.1.
- [x] Step 3: Shared controls (implement). `src/main-flow/controls/`: an element helper that sets text only, ChoiceChipGroup (radio group, roving tab index, check mark), SwitchControl, PrimaryButton and SecondaryButton (with `busy` and `quiet`), KindNote and StatusNote. Traces: US1.2 (AC1.2.3), NFR3.1, NFR4.1, NFR6.2.
- [x] Step 4: Shared controls tests (write and run). `tests/unit/controls.test.ts` (about 8 tests): arrow keys move inside a row and Tab leaves it, the chosen chip shows a mark, a quiet button stays focusable and keeps its reason, a busy button ignores a second press, a switch toggles with the keyboard, and a name with angle brackets is shown as text.
- [x] Step 5: Frame (implement). `src/app/`: AppShell (the step, the saved choices, the action on screen, the latest-reply rule), TopBar with the app name and links set through `setTopBarLink`, ThemeSwitch (device, light, dark, saved with `preferences/set`), LiveAnnouncer (one polite region), FocusManager (the focus table of W11), hash routing for `#/packs`, `#/insights` and `#/my-actions`, view mounting for the other Units, the load entrance, and the fixed notes list (`src/main-flow/notes.ts`). Traces: US6.1, US6.2, contract C4, NFR3.2, NFR4.1, NFR6.3.
- [x] Step 6: Frame tests (write and run). `tests/unit/app-frame.test.ts` (about 8 tests): a mounted view sets its heading and gets focus, a top bar link appears and routes, Back returns to the main screen with the step kept, the theme switch overrides the device and is saved, an announcement reaches the polite region once, an older reply is dropped, the unreadable note shows once, and nothing is written to the console.
- [x] Step 7: Context step (implement). `src/main-flow/context.ts`: the three rows, the saved choices selected (a first visit has no time, Energy Medium, Mode Change of pace), each choice sent with `preferences/set`, the main button with its quiet "Choose a time first" state and kind note, a failed save shown as a plain note. Traces: US1.1 (AC1.1.1 to AC1.1.3), US1.2 (AC1.2.1 to AC1.2.3), US1.3 (AC1.3.1 to AC1.3.3), NFR1.1.
- [x] Step 8: Context step tests (write and run). `tests/unit/context-step.test.ts` (about 7 tests): a first visit selects nothing for time, a returning visit selects the saved choices, a missing time shows the note and keeps the other choices, a choice is saved, a failed save shows the note and keeps the choice, an unreadable record shows its note once, and the keyboard path reaches the main button.
- [x] Step 9: Suggestion step (implement). `src/main-flow/suggestion.ts`: the card (name as h1, reason, duration, Start, Try another, Done), the quiet lines for only-fit and closest-fit with Change context, the kind messages for each NoFitError reason, the reasons row after Try another (a reason chip replaces the card, Q1 A), the context summary with Change, focus on Start and the polite "New suggestion" announcement. Traces: US2.1 to US2.5 (AC2.1.1 to AC2.5.3), US3.1 (AC3.1.1), US1.1 (AC1.1.2), NFR1.2.
- [x] Step 10: Suggestion step tests (write and run). `tests/unit/suggestion-step.test.ts` (about 9 tests, with the real channel and logic Units over the storage fake): one card with reason and duration, a closest-fit note naming what was loosened, an only-fit note, each NoFitError reason shows its message and keeps the choices, Try another replaces the card and moves focus to Start, no count is shown, the reasons row appears after Try another and is ignorable, a reason chip replaces the card and the row does not return until the next Try another, an older reply is dropped, and the 150 millisecond timing.
- [x] Step 11: Timer step (implement). `src/main-flow/timer.ts` and `src/main-flow/timer-ring.ts`: Start sends `timer/start` (seconds 0 for Open), the ring and time driven by `timer/tick` and `timer/state`, Pause and Resume, Stop (back to the card, or to Context after a reload), the end message with Done and "5 more minutes", the open-ended count up, the still control saved as the still setting, announcements only on pause, resume and end, and the restore at start-up through `timer/get`. Traces: US4.1 to US4.5 (AC4.1.1 to AC4.5.3), US6.3 (AC6.3.1 to AC6.3.3), NFR2.3, NFR3.2, NFR5.1.
- [x] Step 12: Timer step tests (write and run). `tests/unit/timer-step.test.ts` (about 9 tests, with a clock the test moves): Start shows the ring and time, Pause shows Resume and "paused", Resume continues, Stop returns to the card, the end shows "Time is up." with Done and "5 more minutes" and no sound, "5 more minutes" works twice, an open-ended timer counts up and can be paused, a restored running, paused and ended timer, the still control freezes the ring and is saved, and reduced motion starts frozen.
- [x] Step 13: Done step (implement). `src/main-flow/done.ts`: Done from the card, a running or paused timer or the end message sends `history/record` with the time and the pack id, the quiet message with no counter, focus on Another one, Another one (new suggestion for the same context) and Rest (Context step); a finish that cannot be saved shows the Done step with a plain note and stops the timer. Traces: US5.1 (AC5.1.1 to AC5.1.3), US5.2 (AC5.2.1 to AC5.2.3), US7.1 (AC7.1.3 handled with u5).
- [x] Step 14: Done step tests (write and run). `tests/unit/done-step.test.ts` (about 6 tests): Done from the card saves a finish, Done while a timer runs stops it, the message shows no counter, focus is on Another one, Another one shows a new card for the same context, Rest returns to Context with the saved choices, and a failed save shows the note and stops the timer.
- [x] Step 15: Wiring, styles and checks (write and run). `src/main.ts` starts the frame after the logic Units are registered and no longer only sets `data-ready`; the stylesheet is imported; `vitest.config.ts` coverage `include` adds `src/app/**` and `src/main-flow/**` (the 80 percent threshold stays); tests: `tests/unit/main-flow-limits.test.ts` (contrast of every token and composite pair in both looks, a source test that bans `innerHTML`, `outerHTML` and `insertAdjacentHTML` and imports of the logic Units from `src/app` and `src/main-flow`, and no console output) and `tests/e2e/main-flow.spec.ts` (about 8 checks: first visit tap count and returning visit tap count, the main flow with Start, Pause, Resume, Stop, Done, Another one and Rest, a reload during a timer, a countdown that ended while closed, reduced motion, the keyboard-only path, no sideways scroll at 320 pixels, and the main button usable within 2 seconds on a throttled profile). Traces: NFR1.1, NFR2.1, NFR3.1, NFR4.1, NFR5.1, NFR6.1, NFR6.2, NFR7.1, NFR8.1, NFR8.2.
- [x] Step 16: Design skill checks, documentation and traceability. Run the design skill's checker and finish gate and fix what it names in this Unit's own files; inline comments on the focus table, the latest-reply rule and the ring; build and run notes, the result of the skill's checks and the size of this Unit's addition (against 25 KB gzip) in `code-summary.md`; `source-manifest.json` and `traceability.json`. Traces: AC6.2.3, NFR2.2, NFR8.3.

## Assumptions

- The Starter packs, My actions and Insights views are mounted later by u5-packs-and-my-actions and u6-insights; this Unit only provides the top bar links and the mounting. Until they exist, a link to a view that is not mounted shows a short kind note.
- The build does not change `AGENTS.md`, `IDEA.md`, `.gitignore` or `skills-lock.json`.
- No new dependency is installed; any helper the tests need is part of the tools already installed.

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
