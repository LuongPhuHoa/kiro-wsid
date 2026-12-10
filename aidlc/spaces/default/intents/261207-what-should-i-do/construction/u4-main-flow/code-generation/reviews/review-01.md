## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-09T03:57:14Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u4-main-flow/code-generation/traceability.json > NFR2.2 | The OK target is scripts/check-bundle-size.mjs, which checks a 200 KB gzip limit on the whole app. The 25 KB budget for this Unit is not checked by any script or test. It is only a one-off sum in code-summary.md (16,717 B JS + 3,245 B CSS, which counts the whole app, not just this Unit's addition). | Add a check that fails when this Unit's gzip addition passes 25 KB, or record in the summary that the 25 KB figure was measured once by hand. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u4-main-flow/code-generation/source-manifest.json > writes | The manifest lists no scripts/ folder, package.json or vite.config.ts. The working tree has an untracked scripts/check-bundle-size.mjs and changes to package.json (build script runs the size check, adds an audit script) and vite.config.ts (CSP plugin). traceability.json names scripts/check-bundle-size.mjs and package.json as this Unit's targets (NFR2.2, NFR9.1). I did not read other units' folders, so I cannot tell which Unit made them. | Either list these files in this Unit's manifest or change the NFR2.2 and NFR9.1 targets to files this Unit owns. | New |
| R-03 | Minor | .taste-skill/waivers.json and src/app/shell.ts line 89 (data-moment cursor-spotlight) | The 4 waivers are all on the links check, each with a reason (routes mounted later by u5 and u6, or the brand link to the route #/). They match the person's choice to fix what fits an app screen and waive the rest. The two reasons that say the view is mounted later cannot be checked until u5 and u6 exist. The moment sits on the screen container, not only on the Done step, as the plan said. code-summary.md records this under Deviations. | Re-check that the Starter packs, Insights and My actions links resolve once u5 and u6 are built. This is an integration point to confirm there, and it does not block this Unit. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| npx vitest run (7 unit files) | PASS: 7 files, 64 tests | Covers controls (9), app frame (9), Context (7), Suggestion (10), Timer (11), Done (8) and limits (10). More than the plan's counts. Tests assert real behaviour. For example done-step.test.ts sets failWrites and checks the note and the timer stop. |
| npx eslint (src/app, src/main-flow, src/main.ts, tests) | PASS, no output | Clean. |
| npx tsc --noEmit | PASS, no output | Clean. |
| npx playwright test tests/e2e/main-flow.spec.ts | PASS: 9 of 9 | Covers tap counts, the full flow, reload with a running or paused timer, a countdown that ended while closed, reduced motion, keyboard only, 320 px, the throttled 2 s budget (below 2000) and layout shift (below 0.1). |

### Checks

- All 16 plan steps are ticked, and the files each step names exist (src/app has 5 files, src/main-flow has 11, controls has 3, and the tests are present).
- W7 and the Done step stopping the timer: src/main-flow/finish.ts records the finish, shows Done with a note if the save fails, then sends timer/control stop when a timer was behind the press. A test covers it.
- Import and DOM rules: a search of src/app, src/main-flow and src/main.ts found no innerHTML, outerHTML or insertAdjacentHTML, and no import of the logic Units. A test in main-flow-limits.test.ts also enforces this.
- data-testid: the createElement calls for buttons and links found by search (back link, theme button, skip link, brand link) all carry a testid. This is a spot check, not an exhaustive one.
- Budgets and floor: vitest.config.ts keeps thresholds lines 80 and adds src/app and src/main-flow to the coverage include. The 150 ms, 2000 ms and 0.1 limits are in the tests unchanged.
- Spot-checked traceability targets (finish.ts, controls/dom.ts, notes.ts, announcer.ts, focus.ts, top-bar.ts, main-flow.css, scripts/check-bundle-size.mjs) exist. The upstream ACs owned by u2-core-logic are marked N/A with that Unit named.
- The skip link moved from index.html into the top bar and kept data-testid skip-link. It is a recorded deviation with no loss of function.

### Summary

The Unit is implemented and verified. Lint, types, 64 unit tests and 9 browser tests all pass, and the budgets and the coverage floor are not weakened. The remaining points are minor: the 25 KB per-Unit budget has no automatic check, the manifest does not list some shared files, and the waived links must be re-checked when u5 and u6 land.
