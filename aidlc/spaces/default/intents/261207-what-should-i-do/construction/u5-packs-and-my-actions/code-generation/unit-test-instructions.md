# Unit Test Instructions: u5-packs-and-my-actions

## Framework setup

- Vitest (unit and component) with the v8 coverage provider and the jsdom environment, already set up by u1-foundation in `vitest.config.ts`. This Unit adds `src/packs/**`, `src/my-actions/**` and `src/views.ts` to the coverage `include` (plan Step 5); the 80 percent line threshold stays as it is.
- Playwright (end to end), already set up by u1-foundation (`playwright.config.ts`, which builds and previews the app on port 4173 and stops it after the run).
- No new tool and no new dependency. Install once from the workspace root if needed: `npm install`.

## Commands (run from the workspace root)

Component and unit tests of this Unit only:

```
npx vitest run tests/unit/packs-view.test.ts tests/unit/my-actions-view.test.ts tests/unit/action-form.test.ts tests/unit/views-limits.test.ts
```

End-to-end checks of this Unit only:

```
npx playwright test tests/e2e/views.spec.ts
```

Lint for this Unit's files:

```
npx eslint src/packs src/my-actions src/views.ts src/main.ts tests/unit tests/e2e
```

Type check of the whole project:

```
npx tsc --noEmit
```

## Expected tests

- Starter packs (about 9), My actions and the form (about 14), limits and source checks (about 6): about 29 Vitest tests; about 5 Playwright checks.

## Coverage targets

- The project line-coverage floor is 80 percent, enforced by the threshold in `vitest.config.ts`. This Unit aims for at least 85 percent lines on its files, and Build and Test checks the floor on the full suite. A coverage run of this Unit's files, as its own command so a threshold exit stops nothing after it:

```
npx vitest run --coverage --coverage.include=src/packs/** --coverage.include=src/my-actions/** --coverage.include=src/views.ts tests/unit/packs-view.test.ts tests/unit/my-actions-view.test.ts tests/unit/action-form.test.ts
```

## Mocking and test data

- Component tests use the real message channel and the real u2-core-logic over the in-memory storage fake of `tests/unit/helpers/fake-storage.ts`, with a fixed random source, and mount the views through the frame with u4-main-flow's test harness `tests/unit/helpers/app-harness.ts` where it fits. A fake whose write throws simulates a full or blocked store.
- The timed checks (200 milliseconds to open with 500 generated actions, 100 milliseconds for a press) are targets and are not changed to make a run pass.
- Test data is created inside each test; nothing is shared between tests and no file is written outside the temp folder.
