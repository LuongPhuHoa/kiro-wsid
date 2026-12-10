# Unit Test Instructions: u2-core-logic

## Framework setup

- Vitest (unit) with the v8 coverage provider and the jsdom environment, already set up by u1-foundation in `vitest.config.ts`. This Unit adds `src/preferences/**`, `src/library/**` and `src/recommender/**` to the coverage `include` (plan Step 11); the 80 percent line threshold stays as it is.
- No new tool and no new dependency. Install once from the workspace root if needed: `npm install`.

## Commands (run from the workspace root)

Unit tests of this Unit only:

```
npx vitest run tests/unit/preferences.test.ts tests/unit/library.test.ts tests/unit/catalogue.test.ts tests/unit/recommender.test.ts tests/unit/core-logic.test.ts tests/unit/core-logic-limits.test.ts tests/unit/contracts.test.ts
```

Lint for this Unit's files:

```
npx eslint src/preferences src/library src/recommender src/core-logic.ts src/contracts tests/unit
```

Type check of the whole project:

```
npx tsc --noEmit
```

## Expected tests

- preferences (about 10), library and catalogue (about 17), recommender (about 14), wiring (about 4), limits (about 4), plus the channel safety test added to contracts: about 50 tests in all.

## Coverage targets

- The project line-coverage floor is 80 percent, enforced by the threshold in `vitest.config.ts`. This Unit aims for at least 90 percent lines on its three folders. A coverage run of this Unit's files, as its own command so a threshold exit stops nothing after it:

```
npx vitest run --coverage --coverage.include=src/preferences/** --coverage.include=src/library/** --coverage.include=src/recommender/** tests/unit/preferences.test.ts tests/unit/library.test.ts tests/unit/catalogue.test.ts tests/unit/recommender.test.ts tests/unit/core-logic.test.ts
```

## Mocking and test data

- `localStorage` is replaced by a small in-memory fake in the tests, as in the foundation Unit. A fake whose `setItem` throws simulates a full or blocked store. A counting fake proves that a pick makes no storage read.
- The Recommender takes its random source as a function, so tests pass a fixed sequence and the picks are repeatable.
- The timed checks use the shipped catalogue plus 500 generated personal actions; the limits (50 and 20 milliseconds) are targets for the logic alone and are not changed to make a run pass.
- Test data is created inside each test; nothing is shared between tests and no file is written outside the temp folder.
