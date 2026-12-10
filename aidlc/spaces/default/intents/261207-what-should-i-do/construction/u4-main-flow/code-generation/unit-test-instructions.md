# Unit Test Instructions: u4-main-flow

## Framework setup

- Vitest (unit and component) with the v8 coverage provider and the jsdom environment, already set up by u1-foundation in `vitest.config.ts`. This Unit adds `src/app/**` and `src/main-flow/**` to the coverage `include` (plan Step 15); the 80 percent line threshold stays as it is.
- Playwright (end to end), already set up by u1-foundation (`playwright.config.ts`, which builds and previews the app on port 4173).
- No new tool and no new dependency. Install once from the workspace root if needed: `npm install`.

## Commands (run from the workspace root)

Component and unit tests of this Unit only:

```
npx vitest run tests/unit/controls.test.ts tests/unit/app-frame.test.ts tests/unit/context-step.test.ts tests/unit/suggestion-step.test.ts tests/unit/timer-step.test.ts tests/unit/done-step.test.ts tests/unit/main-flow-limits.test.ts
```

End-to-end checks of this Unit only:

```
npx playwright test tests/e2e/main-flow.spec.ts
```

Lint for this Unit's files:

```
npx eslint src/app src/main-flow src/main.ts tests/unit tests/e2e
```

Type check of the whole project:

```
npx tsc --noEmit
```

## Expected tests

- controls (about 8), frame (about 8), Context step (about 7), Suggestion step (about 9), Timer step (about 9), Done step (about 6), limits and source checks (about 6): about 53 Vitest tests; about 8 Playwright checks.

## Coverage targets

- The project line-coverage floor is 80 percent, enforced by the threshold in `vitest.config.ts`. This Unit aims for at least 85 percent lines on its two folders, and Build and Test checks the floor on the full suite. A coverage run of this Unit's files, as its own command so a threshold exit stops nothing after it:

```
npx vitest run --coverage --coverage.include=src/app/** --coverage.include=src/main-flow/** tests/unit/controls.test.ts tests/unit/app-frame.test.ts tests/unit/context-step.test.ts tests/unit/suggestion-step.test.ts tests/unit/timer-step.test.ts tests/unit/done-step.test.ts
```

## Mocking and test data

- Component tests use the real message channel and the real logic Units (u2-core-logic and u3-timer-and-history) over the in-memory storage fake of `tests/unit/helpers/fake-storage.ts`, with a fixed random source and a clock the test moves. A fake whose write throws simulates a full or blocked store.
- The 150 millisecond check runs the real logic; the limits (150 milliseconds, 2 seconds, 25 KB, 0.1 layout shift) are targets and are not changed to make a run pass.
- The end-to-end throttled check uses the built preview with a profile of about 1.6 Mbps and 150 milliseconds of delay.
- Test data is created inside each test; nothing is shared between tests and no file is written outside the temp folder.
