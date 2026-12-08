# Security Design: u1-foundation

Upstream inputs: security-requirements and tech-stack-decisions (`../nfr-requirements/`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions: the requirements already fix the stack and targets. This Unit has no screens and no business logic; Functional Design did not run for it. Only the design applicable to a packaging Unit is written; performance, scalability, reliability and observability designs belong to service Units, so they are not produced here.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR2.1 | Vite builds one static bundle with code splitting off for the main flow and tree shaking on; a build check fails the build if the compressed bundle (without fonts) exceeds 200 KB; no runtime libraries beyond those the Units need |
| NFR2.2 | Font files (Instrument Sans, DM Mono) are saved in the project and loaded with `font-display: swap` plus size-matched fallback metrics, so text does not shift; no font service is called |
| NFR3.1 | The design skill's tokens are the only colour source; a token test checks the contrast of every text and ground pair in light and dark against 4.5:1 |
| NFR5.1 | One base rule turns off animation, transition and ambient loops under the device's reduced motion setting; the rule is in the base layer so no Unit can skip it |
| NFR6.1 | The storage helper is the only code that touches local storage; it makes no network request, and a test fails if the helper imports a network call |
| NFR6.2 | A read that fails to parse or fails its shape check raises an unreadable-data error and returns nothing; callers fall back to defaults |
| NFR6.3 | Values are stored as plain data and parsed as data only; the helper checks each value's shape on read and never evaluates code |
| NFR7.1 | Base styles define breakpoints at 640 and 1024, content width up to 1200, and a 44 pixel minimum for every tap target |
| NFR7.2 | The build targets the latest two versions of Chrome, Edge, Firefox and Safari; no feature outside that set is used without a check |
| NFR8.1 | Vitest runs unit tests with a coverage report that fails below 80 percent line coverage; Playwright is installed with its config and one placeholder check that the page loads; the main-flow checks arrive with u4-main-flow |
| NFR9.1 | Only free tools: Vite, TypeScript, Vitest, Playwright, Prettier, ESLint; no hosted service |

## Security Controls

- **Content policy:** the page sets a strict content policy: scripts and styles from the same origin only, no inline scripts, no outside origins (fonts are saved with the app). [NFR6.1] [NFR2.2]
- **Storage:** four record names only (preferences, personal-actions, active-session, completion-records), each owned by one Unit, as the contract says. [contract-summary: C1]
- **Write failure:** if the browser refuses a write (storage full or blocked), the helper raises a storage-full error and keeps the previous good value; callers show a kind message. [contract-summary: C1] [review follow-up]
- **No secrets:** none exist, and none are written in code or config. [security phase rule]
- **Dependencies:** versions are pinned in the lock file, and the build fails on a known high-severity advisory from the package audit. [assumption]

## Assumptions & Open Questions

- Pinning and the advisory check are chosen when the project is set up. [assumption]
- The first-screen 2-second target is measured with the build's own preview on a throttled 4G profile when the main flow exists, not in this Unit. [NFR2.1] [assumption]
