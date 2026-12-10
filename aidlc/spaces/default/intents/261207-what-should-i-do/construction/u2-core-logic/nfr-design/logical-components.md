# Logical Components: u2-core-logic

Upstream inputs: security-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`) and the component catalogue (`../../../inception/domain-design/components.md`). This is the code layout the build follows. It adds no new deployed part: everything runs inside the one static web app.

## Layout

| Logical component | Folder | Owns | Talks to |
|-------------------|--------|------|----------|
| Preferences | `src/preferences/` | the `preferences` record, defaults, the in-memory copy, the unreadable flag | storage helper; channel (`preferences/get`, `preferences/set`, `preferences/changed`) |
| ActionLibrary | `src/library/` | the starter catalogue, the `personal-actions` record, validation, the unreadable flag | storage helper; channel (`library/*`, `library/personal-action/changed`) |
| Starter catalogue data | `src/library/catalogue.ts` | five packs and at least 50 fixed actions | read only by ActionLibrary |
| Recommender | `src/recommender/` | the SuggestionCycle (memory only), the matching and picking functions | reads actions through `library` and switches through `preferences`; subscribes to `preferences/changed` and `library/personal-action/changed` |
| Wiring | `src/core-logic.ts` | registers every provider on the shared channel when the app starts | channel |

## Dependencies

```mermaid
graph TD
  Wiring --> Preferences
  Wiring --> ActionLibrary
  Wiring --> Recommender
  Recommender -->|reads actions| ActionLibrary
  Recommender -->|reads switches and kind| Preferences
  Preferences --> Storage[storage helper]
  ActionLibrary --> Storage
```
<!-- Text fallback: Wiring registers Preferences, ActionLibrary and Recommender. The Recommender reads from ActionLibrary and Preferences. Preferences and ActionLibrary use the storage helper. -->

## Design Rules

- Build order inside the Unit: Preferences, then ActionLibrary, then Recommender. [functional-spec: Scope]
- Matching, narrowing and picking are pure functions that take the actions, the context, the cycle and a random source, and return the pick and the new cycle. The Recommender wraps them with state, so tests need no channel. [NFR8.3]
- Preferences and ActionLibrary expose plain functions as well as channel handlers; the Recommender calls the functions in memory and never goes through the channel for its own reads. The channel is for the screens. [NFR1.2]
- No component imports the screens or another Unit's code, only `src/contracts` and `src/storage`. [contract-summary: contract ownership rules]
- The typed topic table in `src/contracts/messages.ts` gets the additions of the functional spec (`preferences/set`, the library list, update, delete and changed topics, the `unreadable` field and the NoFitError `reason`). The code summary names each one for the consuming Units. [functional-spec: Additions to the channel]

## Assumptions & Open Questions

- Folder names follow the foundation Unit's `src/<area>/` layout; the final names are fixed when the code is written. [assumption]
- The Recommender reads the in-memory state of Preferences and ActionLibrary directly rather than through the channel, which keeps the 50 millisecond budget simple; the channel topics stay the only door for the screens. [assumption]
