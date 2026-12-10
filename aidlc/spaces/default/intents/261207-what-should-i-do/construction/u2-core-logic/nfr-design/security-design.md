# Security Design: u2-core-logic

Upstream inputs: security-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec and rules (`../functional-design/`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions: the requirements already fix the stack and targets. This Unit is a library with no screens. Only the design applicable to a library Unit is written: performance, scalability, reliability and observability designs belong to service and ui Units, so they are not produced here, and the targets that apply are designed below.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR1.1 | Matching is one pass over the candidate list with plain comparisons (BR1.1 to BR1.3); the pool is built once per pick and no sorting is needed. A timed test builds the shipped catalogue plus 500 generated personal actions, runs 100 picks, and fails if the slowest takes 50 milliseconds or more |
| NFR1.2 | Preferences and ActionLibrary load their record once on first use and keep the result in memory; the Recommender reads only memory through the two providers' in-process functions behind the channel topics. A test with a counting fake storage fails if a pick reads storage |
| NFR2.1 | Loading is one `readRecord` per record plus field checks. A timed test loads a 500-action personal record and fails at 20 milliseconds or more. A build check on the Unit's source size, using the foundation Unit's bundle check (200 KB total), keeps code and data small; the Unit's own addition is reviewed against 10 KB compressed when the code is built |
| NFR2.2 | The starter catalogue is a typed constant in the bundle, built from fixed data; nothing fetches it |
| NFR3.1 | Replies and errors carry plain codes only. NoFitError has a `reason` code; the reply has `fit` and `relaxed` codes. No display sentence is built here. The screens own the wording, so accessibility of the text belongs to them |
| NFR5.1 | Preferences stores `stillMotion` and `themeOverride` in its record and publishes `preferences/changed` with the key after each save (BR7.2), so any screen reacts at once |
| NFR6.1 | Only Preferences and ActionLibrary touch storage, each only under its own record name, through the foundation helper. No source file of the Unit may use `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`; a test reads the Unit's source files and fails on those names (the foundation test does the same for the storage folder) |
| NFR6.2 | A failed read sets a pending flag, the Unit continues with defaults or starter actions, names the record in `unreadable` on the next reply and clears the flag (BR7.6). The unreadable record is not overwritten until the person saves a new value |
| NFR6.3 | Each field of the record is checked on read: type, allowed value, limits (BR6.1, BR7.3). A bad field takes its default, a bad personal action is dropped, an unknown pack id is ignored. Values are parsed as data and never evaluated |
| NFR6.4 | The name is trimmed, must be 1 to 60 characters after trimming (BR6.1), and is stored and returned as a plain string. The code summary tells the ui Units to show it as text, never as markup; the ui Units' own tests check this |
| NFR6.5 | A write goes through `writeRecord`; the in-memory list is changed only after the write succeeds, so a StorageFullError leaves memory and storage as they were (BR6.3, BR7.2) |
| NFR8.1 | Vitest runs the Unit's tests with coverage; the Unit's folders keep 80 percent line coverage, enforced by the foundation Unit's threshold |
| NFR8.2 | A catalogue test counts matches for all 60 time, energy and mode combinations (at least 2 each), five packs of at least 10 actions, at least 3 actions each for eat, watch and play, and checks every starter action against BR5.3 limits |
| NFR8.3 | Tests inject a fixed random source into the Recommender to prove: no repeat of the last action when more than one fits (BR3.1), a cycle restart after every match is shown (BR3.3), the order of narrowing for too-tired (BR4.1), the fit label from the unnarrowed pool (BR3.2) and the removal of a deleted action from the cycle (BR3.7) |
| NFR9.1 | No dependency is added. A test is not needed; the lock file is checked in review |

## Security Controls

- **Storage:** two record names only (`preferences` and `personal-actions`), each owned by this Unit, as the contract says. [contract-summary: C1]
- **Validation at the boundary:** every save and update is validated before it is stored, and every stored value is validated again when read. [NFR6.3]
- **Write failure:** memory changes only after a successful write. [NFR6.5]
- **No secrets:** none exist, and none are written in code or config. [security phase rule]
- **Another tab:** each load reads the record afresh on page open; within a visit, the Unit's in-memory copy is the source, and last write wins across tabs. [assumption]
- **Randomness:** the picker takes a random source as a function; the default is `Math.random`, which is acceptable because nothing here is secret. [assumption]

## Assumptions & Open Questions

- The timed tests use generous fixed limits on a developer machine and may be loosened if they prove flaky on a slow build machine; the limit is a target, not a user promise. [assumption]
- The 10 KB compressed addition is checked by reading the built bundle size before and after the Unit, since the foundation bundle check only fails at 200 KB. [assumption]
