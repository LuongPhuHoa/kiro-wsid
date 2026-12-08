# Code Generation Plan: u1-foundation

## Summary

- Builds: the project base: Vite + TypeScript static app shell, design tokens with saved fonts, storage helper, shared contracts folder, tooling.
- Touches: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/styles/`, `src/storage/`, `src/contracts/`, `public/assets/`, `public/fonts/`, `tests/`, lint and format configs.
- Tests: about 14 Vitest unit tests (storage helper, contracts, token/base-style checks) and 2 Playwright smoke tests (page loads, no layout shift, reduced motion).

## Scope and sources

Unit U1 `u1-foundation` (packaging). It owns: project setup, design tokens and base styles dealt by the design-taste-frontend skill, the storage helper (contract C1), the shared contracts folder (C1 to C4 owner), and the formatter, linter and test setup. Story: US6.2 (reduced motion and calm base, shared with U4). Requirements: NFR1 to NFR9 as they apply to the base (storage errors, performance targets, no external services, browsers). Test strategy: standard, test-after, 80% line floor measured by Build and Test on the full suite.

Skill rule (project Mandated): the frontend base uses the design-taste-frontend skill. Its kit is copied into `public/assets`, tokens come from `start.mjs brand` (already dealt: bg #fffdf0, ink #5c4534, surface #f6f1e0, muted #7a6551, soft radius, Instrument Sans + DM Mono). Font files are saved with the app in `public/fonts/`; no font service is called.

## Steps

- [x] Step 1: Project structure and production configuration. Create `package.json` (scripts: dev, build, preview, lint, format, test:unit, test:e2e), `vite.config.ts`, `tsconfig.json` (strict), `index.html` shell with `lang`, page metas and a `<main>` mount point, folders `src/`, `src/styles/`, `src/storage/`, `src/contracts/`, `tests/unit/`, `tests/e2e/`. Traces: NFR (no external services, static output). Files added to the workspace root only; existing `AGENTS.md`, `IDEA.md`, `.gitignore`, `skills-lock.json` stay untouched.
- [x] Step 2: Tooling and test runner readiness. Add Prettier, ESLint (typescript-eslint), Vitest with v8 coverage (no threshold lowered; 80% line floor named and checked by Build and Test on the full suite), and Playwright config. Record the exact unit-scoped command. Traces: team practice Code Style; Testing Contract.
- [x] Step 3: Design kit and tokens. Copy the design-taste-frontend `assets` into `public/assets`; write `src/styles/tokens.css` with the dealt `:root` tokens (--p-bg, --p-surface, --p-ink, --p-muted, --p-action and the inverse set for the dark grade); light and dark follow the device (`prefers-color-scheme`) with a `data-theme` override hook; soft radius scale; spacing scale; breakpoints 640 and 1024; content max 1200; 44 px minimum target size. Traces: US6.2, design tokens responsibility.
- [x] Step 4: Saved fonts and base styles. Save Instrument Sans and DM Mono as local font files in `public/fonts/` with `@font-face` (font-display: swap, size-adjusted fallback to avoid layout shift) in `src/styles/fonts.css`; write `src/styles/base.css` (reset, type scale, focus ring, skip link, visually-hidden helper, calm base transitions) with a `prefers-reduced-motion: reduce` rule that stops all motion. Traces: US6.2, NFR (no layout shift, performance, reduced motion).
- [x] Step 5: Shared contracts folder. Create `src/contracts/` with TypeScript types and a tiny typed message channel for C2 and C3 (publish, subscribe, request and reply), the error classes (`UnreadableDataError`, `StorageFullError`, `NoFitError`, `InvalidActionError`) and the record-name type (`preferences`, `personal-actions`, `active-session`, `completion-records`) and the C4 view-mounting type. Errors are thrown and caught by the caller. Traces: contract summary C1 to C4.
- [x] Step 6: Storage helper (implement). `src/storage/records.ts` with `readRecord`, `writeRecord`, `removeRecord` over `localStorage`, keyed by record name with an app prefix; a value that cannot be parsed throws `UnreadableDataError` and is never returned; a refused write (quota or blocked storage) throws `StorageFullError`; unknown record names are rejected at the type level. Traces: C1, NFR (data only on the device, graceful failure).
- [x] Step 7: Storage helper tests (write and run). `tests/unit/storage.test.ts` (7 tests): round trip, not found returns `found: false`, corrupt JSON throws `UnreadableDataError`, quota refusal throws `StorageFullError`, remove, name isolation by prefix, blocked storage.
- [x] Step 8: Message channel and contracts tests (write and run). `tests/unit/contracts.test.ts` (5 tests): request gets its reply, notice reaches all subscribers, unsubscribe stops delivery, a thrown error in a handler reaches the requester, error classes keep their names.
- [x] Step 9: Base-style tests (write and run). `tests/unit/styles.test.ts` (3 tests): tokens file defines every dealt token, the reduced-motion rule is present, font files named in `fonts.css` exist in `public/fonts/` and no `http` font link is in `index.html`.
- [x] Step 10: App entry and smoke page. `src/main.ts` loads the styles and mounts an empty shell (`data-testid="app-root"`); runs the design skill gate on `index.html` (`node .agents/skills/design-taste-frontend/scripts/gate.mjs index.html`) and records its last line; the base page is intentionally a shell, the screens come from U4 to U6. Traces: US6.2.
- [x] Step 11: End-to-end smoke tests (write and run). `tests/e2e/shell.spec.ts` (2 Playwright tests): the shell loads with no console errors and no outside network request; under reduced motion no animation runs.
- [x] Step 12: Build configuration check. `npm run build` produces a static `dist/`; check the compressed size without fonts is under 200 KB and record it. Traces: NFR performance targets.
- [x] Step 13: Documentation and traceability. Inline comments for the storage helper and contracts; `README` is not created (the existing project files are the person's); build and run notes go in `code-summary.md`; `source-manifest.json` and `traceability.json`.

## Assumptions

- Instrument Sans and DM Mono font files are open-licence (SIL OFL) and are downloaded once at build time of this Unit with the project's package manager (a `@fontsource` package copied into `public/fonts/`); no font service is called at run time. If the download cannot run here, the Unit stops and the gap is reported.
- Node 22 and a Chromium-based browser are on this machine (the design skill needs them).
- No data-model element beyond the four record names in contract C1 is added.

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
