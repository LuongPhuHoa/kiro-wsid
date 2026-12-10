# Code Generation Plan: u5-packs-and-my-actions

## Summary

- Builds: the Starter packs view (pack switches, the eat, watch and play filter, the all-packs-off note) and the My actions view (the list, the add and edit form with More options, the inline delete confirmation, the empty state), mounted through the app frame.
- Touches: new `src/packs/`, `src/my-actions/`, `src/views.ts`, `src/styles/views.css`; `src/main.ts` (one call after the frame starts) and `vitest.config.ts` (coverage include); new tests under `tests/unit/` and `tests/e2e/`.
- Tests: about 30 Vitest component tests across the two views, the form check and the source and contrast checks, plus about 5 Playwright checks of both views in a real browser.

## Scope and sources

Unit U5 `u5-packs-and-my-actions` (ui). Stories: US3.2, US3.3 and US7.1 (the screen half; the data and rules come from u2-core-logic, the frame and shared controls from u4-main-flow). Design: `functional-design/` (functional spec W1 to W7, frontend components, Q1 A and Q2 A), `nfr-requirements/` (NFR1.1 to NFR9.1) and `nfr-design/` (performance design, security design, logical components), plus the refined mockups (Screen B and Screen C). Test strategy: standard, test-after, 80% line floor. Build order: Starter packs view, My actions view, registration and wiring, checks.

Project rule: the views are designed and built with the design-taste-frontend skill (`.agents/skills/design-taste-frontend/SKILL.md`), using the foundation tokens and u4-main-flow's shared controls and container. Its finish gate reads the page as it loads (the main screen), which this Unit does not change; the code summary names what the skill's tools could check on the two views. If a check needs a tool that is not installed, the developer stops and reports the gap instead of installing anything.

Points from the design reviews that are built here:

- This Unit's contrast pairs go in a new test file, `tests/unit/views-limits.test.ts`, that reuses the existing contrast function; u4-main-flow's `tests/unit/main-flow-limits.test.ts` is not edited.
- The end-to-end check that shows an added action being suggested switches every pack off and sets the kind filter back to All first, so the person's own action is the only candidate.
- The source checks (no `innerHTML`, `outerHTML` or `insertAdjacentHTML`; no imports of the logic Units or the storage helper) cover `src/packs/`, `src/my-actions/` and `src/views.ts`. Allowed imports are the channel and contract types (`src/contracts`) and u4-main-flow's shared controls (`src/main-flow/controls`).
- Energy is preselected as Medium in the form, so the "Choose an energy" error is only a backstop for an InvalidActionError from u2.

## Steps

- [x] Step 1: Starter packs view (implement). `src/packs/`: render the five packs from `library/packs/list` with the saved switches from `preferences/get`, each a shared SwitchControl saved with `preferences/set` (`{ key: 'pack', packId, on }`) and put back with a plain note when the save fails; the kind filter as a shared ChoiceChipGroup with All, Eat, Watch, Play saved with `preferences/set` (`{ key: 'kind', value }`) and put back on failure; the all-packs-off kind note in place of the filter; the unreadable note once; the fixed sentences in `src/packs/notes.ts`. Traces: US3.2 (AC3.2.1 to AC3.2.3), US3.3 (AC3.3.1, AC3.3.2).
- [x] Step 2: Starter packs tests (write and run). `tests/unit/packs-view.test.ts` (about 9 tests, with the real channel and u2-core-logic over the storage fake): five packs shown all on for a first visit, a switch saved and shown again on reopen, a switched-off pack is left out of suggestions, a failed save puts the switch back with the note, all packs off shows the note instead of the filter and turning one on brings the filter back, the filter is saved and restored, Eat keeps only eat actions, a failed filter save puts it back, the switches work with Space and Enter, and the view opens within 200 milliseconds.
- [x] Step 3: My actions view (implement). `src/my-actions/`: the list in the order added (name, duration, energy, Edit, Delete) with the Add button, the empty state, the unreadable note; the form (Name, Duration in minutes, Energy with Medium preselected, and Moods and Kind under a More options disclosure closed by default, open when an edited action has them); `checkAction` (trim, name 1 to 60, whole duration 1 to 240, energy) placing errors by field and tied with `aria-describedby`; save and update with the shared buttons' `busy`, keeping what was typed on refusal or failure; the inline confirmation "Delete <name>?" with Delete and Keep (focus on Keep); delete with row-level updates; Saved and Deleted announced through the frame; the focus table of the functional spec; the `library/personal-action/changed` subscription while open; the fixed sentences in `src/my-actions/notes.ts`. Traces: US7.1 (AC7.1.1 to AC7.1.3), Q1 A, Q2 A.
- [x] Step 4: My actions tests (write and run). `tests/unit/my-actions-view.test.ts` and `tests/unit/action-form.test.ts` (about 14 tests): the empty state with Add, add an action and see it in the list and announced, the action can be suggested at once, edit keeps its id and opens More options when it has moods or a kind, an empty name and a zero duration show their errors and keep what was typed with focus on the first, a name of 61 characters and a duration of 241 are refused, an InvalidActionError from u2 places its fields, a failed save keeps the form, Cancel returns focus, Delete shows the inline confirmation with focus on Keep, Keep restores the row, Delete removes it and moves focus, a double press saves once and deletes once, an unreadable list shows its note once, a name with angle brackets is shown as text, and Save and Delete respond within 100 milliseconds.
- [x] Step 5: Registration, styles and wiring (implement). `src/views.ts` with `registerViews(frame, channel)` mounting both views (`packs`, `my-actions`) and setting both top bar links; `src/main.ts` calls it with the frame `startApp` returns; `src/styles/views.css` (three width ranges, switches stacked in one column below 640 pixels, full-width fields on a phone, 44 pixel minimum, the knob slide by transform under the reduced-motion and still rules), imported in `src/main.ts`; `vitest.config.ts` coverage `include` adds `src/packs/**`, `src/my-actions/**` and `src/views.ts` (the 80 percent threshold stays). Traces: contract C4, NFR5.1, NFR7.1, NFR8.1.
- [ ] Step 6: Source, contrast and end-to-end checks (write and run). `tests/unit/views-limits.test.ts`: the contrast of this Unit's pairs (field error text, input borders, the switch track on and off) in both looks with the existing contrast function, and the source checks of the scope points above. `tests/e2e/views.spec.ts` (about 5 checks): reach both views from the top bar and come back with Back, switch a pack off and on and see it remembered after a reload, add, edit and delete an action with the keyboard only, see an added action suggested with every pack off and the filter on All, and no sideways scrolling at 320 pixels in both views. The u4-main-flow end-to-end checks keep passing. Traces: NFR1.1, NFR3.1, NFR4.1, NFR6.1, NFR6.2, NFR7.1, NFR8.2.
- [ ] Step 7: Design skill checks, documentation and traceability. Run the design skill's tools as far as they reach the two views and fix what they name in this Unit's own files; build and run notes, what the skill could and could not check, and the size of this Unit's addition (against 10 KB gzip) in `code-summary.md`; `source-manifest.json` and `traceability.json`. Traces: NFR2.3, NFR8.3.

## Assumptions

- Leaving a view with the form open drops what was typed, with no warning (functional spec).
- The design skill's finish gate already passed for the main screen in u4-main-flow; this Unit does not change the page at load, so the gate is not run again for a new round unless the developer finds it reads the views. Its four link waivers for `#/packs` and `#/my-actions` become unnecessary once these views exist and can be removed if the skill allows it.
- The build does not change `AGENTS.md`, `IDEA.md`, `.gitignore` or `skills-lock.json`, nor u4-main-flow's frame files.
- No new dependency is installed.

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
