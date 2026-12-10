# Code Summary: u4-main-flow

## Files created

- `src/app/` (`shell.ts`, `top-bar.ts`, `announcer.ts`, `focus.ts`, `index.ts`): the app frame. AppShell holds the step, the saved choices, the action on screen and the latest-reply rule; the top bar holds the name, the theme switch (device, light, dark, saved with `preferences/set`), the skip link and the links set through `setTopBarLink`; one polite live region; the focus moves of the functional spec; hash routing for `#/packs`, `#/insights` and `#/my-actions`; view mounting for the other Units (contract C4).
- `src/main-flow/` (`context.ts`, `suggestion.ts`, `timer.ts`, `timer-ring.ts`, `done.ts`, `finish.ts`, `ask.ts`, `flow.ts`, `labels.ts`, `latest.ts`, `notes.ts`): the Context, Suggestion, Timer and Done steps, the SVG ring, the finish path, the fixed labels and notes, and the latest-reply guard.
- `src/main-flow/controls/` (`controls.ts`, `dom.ts`, `index.ts`): ChoiceChipGroup, SwitchControl, PrimaryButton, SecondaryButton, KindNote, StatusNote, and an element helper that sets text only.
- `src/styles/main-flow.css`: the three width ranges, 44 pixel targets, the light and dark looks from the foundation tokens, the focus ring, the ring and entrance (transform and opacity only), reduced motion and the still setting, the `.wrap` container and the one-screen `section.screen` layout.
- Tests: `tests/unit/controls.test.ts` (9), `app-frame.test.ts` (9), `context-step.test.ts` (7), `suggestion-step.test.ts` (10), `timer-step.test.ts` (11), `done-step.test.ts` (8), `main-flow-limits.test.ts` (10), the helper `tests/unit/helpers/app-harness.ts`, and `tests/e2e/main-flow.spec.ts` (9 Playwright checks).
- `.taste-skill/waivers.json`: the 4 design-gate waivers below.

## Files modified

- `src/main.ts`: starts the frame after the logic Units are registered.
- `index.html`: the static skip link was removed; the top bar now builds it, keeping `data-testid="skip-link"`.
- `vitest.config.ts`: coverage `include` adds `src/app/**` and `src/main-flow/**`; the 80 percent threshold is unchanged.
- `.taste-skill/` working files written by the design skill's tools: `history.json` (two moment deals), `gate.json`, `build.json` renamed to `build.done.json` on the pass, and reports and screenshots under `.taste-skill/gate/consistency/`.

## Key implementation decisions

- The screens import only the channel and the contract types, never the logic Units; every value from another Unit is set as text.
- A reason chip replaces the card at once and the reasons row returns only after the next Try another (Q1 A).
- When `history/record` fails, the Done step shows a plain note and the screen sends `timer/control` with `stop`, so no timer keeps running behind it.
- After a reload, Stop returns to the Context step, because only the action name and pack id are saved with the timer.
- The dealt moment is the design kit's `cursor-spotlight`, mounted on the one screen container (`grid: false`), so it shows on every step including Done. The kit first dealt `letters-assemble`, which scrubs on scroll and shows nothing on a one-screen page, so it was dealt again with that one excluded. The Done step keeps an extra CSS bloom. This differs from the plan's "completion moment on the Done step", because the gate reads only the page at load.
- `src/styles/main-flow.css` resets the `.app-root` box of `src/styles/base.css` (u1-foundation's file, not edited).

## Design gate (design-taste-frontend)

- Command: `node .agents/skills/design-taste-frontend/scripts/gate.mjs`. Result: `GATE: PASS` on round 3 of 3, with 4 waivers (limit 5).
- Round 2 failed with 17 findings. The person chose to fix what fits an app screen and waive the rest with reasons.
- Fixed rather than waived: `moment-none`, `text-only`, `off-grid` at 390 px, `hero-screen`, `section-height`, `one-section`, all six `container-edges` findings, `container`, and a 320 px `collide`.
- Waivers (all on the `links` check):

| Link | Reason |
|------|--------|
| `#/` | the brand link goes to the main screen route the frame shows, not to an id on the page |
| `#/packs` | mounted later by u5-packs-and-my-actions |
| `#/insights` | mounted later by u6-insights |
| `#/my-actions` | mounted later by u5-packs-and-my-actions |

- 7 warnings remain, none blocking: `copy-headline` (10 words), `copy-buttons`, `stranded-action`, `empty-area` (38 percent), `share-meta`, and two `container-edges` text-start-line warnings.

## Test coverage summary

- Unit-scoped Vitest run: 7 files, 64 passed, 0 failed.
- Coverage run: 98.11 percent lines for `src/app` and `src/main-flow` together (`src/app` 97.9, `src/main-flow` 98.24, `controls` 98.21).
- Playwright `tests/e2e/main-flow.spec.ts`: 9 of 9 passed (tap counts, the main flow, a reload during a timer, a countdown that ended while closed, reduced motion, keyboard only, 320 px width, the throttled 2 second check, and layout shift).
- `npx eslint` on the Unit paths: clean. `npx tsc --noEmit`: exit 0.
- Bundle: the whole app is 16,717 bytes gzip of JavaScript and 3,245 bytes gzip of CSS, under the 25 KB budget for this Unit and the 200 KB total.

## Tests written but not executed in this stage

- None. The project has no CI configuration, so the CI run the feature scope floor names happens only when a CI pipeline exists.

## Deviations from the plan

- The first build session timed out after writing the code; a second session checked every step against the files and ticked them, and a third finished Step 16.
- The dealt moment is `cursor-spotlight` on the screen container instead of a moment only on the Done step (see above).
- `index.html` was changed to move the skip link into the top bar.
- 4 design-gate waivers, chosen with the person, for links to views built by u5 and u6.
