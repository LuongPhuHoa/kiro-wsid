# Unit Test Instructions: u1-foundation

## Framework setup

- Vitest (unit) with the v8 coverage provider, jsdom environment; config in `vitest.config.ts` (created in plan Step 2).
- Playwright (end-to-end smoke) with Chromium; config in `playwright.config.ts`.
- Install once from the workspace root: `npm install`; then `npx playwright install chromium`.

## Commands (run from the workspace root)

Unit tests of this Unit only:

```
npx vitest run tests/unit/storage.test.ts tests/unit/contracts.test.ts tests/unit/styles.test.ts
```

End-to-end smoke tests of this Unit only (builds and serves the static page itself):

```
npx playwright test tests/e2e/shell.spec.ts
```

Lint and format check for this Unit's files:

```
npx eslint src/storage src/contracts tests/unit tests/e2e
```

## Expected tests

- storage (7), contracts (5), styles (3), shell end-to-end (2): 17 tests in all.

## Coverage targets

- The project line-coverage floor is 80%. Build and Test checks it on the full suite of the assembled project; this Unit's run is not judged on it and no threshold is changed to make a run pass. This Unit aims for at least 90% lines on `src/storage` and `src/contracts`.
- A coverage run of this Unit's files (own command so a threshold exit stops nothing after it):

```
npx vitest run --coverage --coverage.include=src/storage/** --coverage.include=src/contracts/** tests/unit/storage.test.ts tests/unit/contracts.test.ts
```

## Mocking and test data

- `localStorage` is replaced by a small in-memory fake in the tests; quota failure is simulated by a fake whose `setItem` throws `QuotaExceededError`.
- No network is mocked: the end-to-end test asserts no outside request is made.
- Test data is created inside each test; nothing is shared between tests and no file is written outside the temp folder.
