# Unit Test Instructions: u3-timer-and-history

## Framework setup

- Vitest (unit) with the v8 coverage provider and the jsdom environment, already set up by u1-foundation in `vitest.config.ts`. This Unit adds `src/timer/**` and `src/history/**` to the coverage `include` (plan Step 8); the 80 percent line threshold stays as it is.
- No new tool and no new dependency. Install once from the workspace root if needed: `npm install`.

## Commands (run from the workspace root)

Unit tests of this Unit only:

```
npx vitest run tests/unit/timer.test.ts tests/unit/history.test.ts tests/unit/insights.test.ts tests/unit/timer-and-history.test.ts tests/unit/timer-history-limits.test.ts tests/unit/contracts.test.ts
```

Lint for this Unit's files:

```
npx eslint src/timer src/history src/timer-and-history.ts src/contracts tests/unit
```

Type check of the whole project:

```
npx tsc --noEmit
```

## Expected tests

- timer (about 16), history (about 10), insights (about 8), wiring (about 4), limits (about 6), plus the contract type checks added to the contracts test: about 45 tests in all.

## Coverage targets

- The project line-coverage floor is 80 percent, enforced by the threshold in `vitest.config.ts`. This Unit aims for at least 90 percent lines on its two folders, and Build and Test checks the floor on the full suite. A coverage run of this Unit's files, as its own command so a threshold exit stops nothing after it:

```
npx vitest run --coverage --coverage.include=src/timer/** --coverage.include=src/history/** tests/unit/timer.test.ts tests/unit/history.test.ts tests/unit/insights.test.ts tests/unit/timer-and-history.test.ts
```

## Mocking and test data

- `localStorage` is replaced by the in-memory fake of `tests/unit/helpers/fake-storage.ts`, which can count reads and writes and can make a write fail.
- Both components take the clock as a function, so tests move time without waiting; a function that gives the local hour is passed to the insight functions, so the parts of the day do not depend on the machine's time zone.
- The timed checks use a history of 3000 generated records; the limits (20 and 50 milliseconds) are targets for the logic alone and are not changed to make a run pass.
- Test data is created inside each test; nothing is shared between tests and no file is written outside the temp folder.
