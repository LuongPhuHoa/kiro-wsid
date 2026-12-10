# Tech Stack Decisions: u2-core-logic

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), rules (`../functional-design/rules.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and the foundation Unit's decisions (`../../u1-foundation/nfr-requirements/tech-stack-decisions.md`). No new questions were needed: this Unit uses the stack the foundation Unit set up.

| Area | Choice | Why | Source |
|------|--------|-----|--------|
| Language | TypeScript, strict, as set up by u1-foundation | Typed message payloads from the shared contracts folder | [u1-foundation decisions] |
| Structure | One folder per component (Preferences, ActionLibrary, Recommender) under `src/` with plain functions and small classes, no UI framework | A library Unit with no screens; the build order in the functional spec is Preferences, then ActionLibrary, then Recommender | [functional-spec: Scope] |
| Messages | The shared `MessageChannel` in `src/contracts/channel.ts`, with new topics and fields added to `src/contracts/messages.ts` | Contract C2 says calls go over the channel; the foundation Unit already built it | [contract-summary: C2] |
| Saved data | The storage helper from u1-foundation (`readRecord`, `writeRecord`), two records: `preferences` and `personal-actions` | Data stays on the device; each Unit uses only its own record names | [contract-summary: C1] |
| Starter catalogue | A typed data file of five packs and their actions, with no fetch | Fixed data in the bundle; keeps first load fast and offline-safe | [requirements: NFR2, NFR6] |
| Random source | `Math.random` by default, passed in as a small function so tests can fix it | Tests of the pick must be repeatable | [NFR8.3] |
| Ids | Starter ids from the pack id and a number; personal ids from a counter kept in the saved record plus a timestamp, starting with `my-` | Unique, never reused, no extra library | [entities: Action] |
| Unit tests | Vitest with its coverage report, jsdom for the storage helper | Already set up; 80 percent line floor | [u1-foundation decisions] |
| Formatter and linter | Prettier and ESLint with the foundation Unit's settings | Team practice | [team-practices: Code Style] |
| New dependencies | None | Keeps the bundle small and the supply chain short | [NFR9.1] |

## Alternatives Considered

- A state library for the cycle and preferences: more code and weight than a few plain objects need. Rejected.
- A random-id library: not needed; a counter and a timestamp are unique on one device. Rejected.
- Fetching the catalogue as a JSON file: adds a request and a failure case with no benefit for 50 fixed actions. Rejected.

## Decision Notes

- The message channel in the foundation Unit settles the open question in contract C2 (event bus or request and reply helper): the channel has both request and reply, and notices to many listeners.

## Assumptions & Open Questions

- The id format for personal actions is detailed in Code Generation. [assumption]
