# Logical Components: u3-timer-and-history

Upstream inputs: security-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`) and the component catalogue (`../../../inception/domain-design/components.md`). This is the code layout the build follows. It adds no new deployed part: everything runs inside the one static web app.

## Layout

| Logical component | Folder | Owns | Talks to |
|-------------------|--------|------|----------|
| TimerSession | `src/timer/` | the `active-session` record, the in-memory session, the one-second tick, the 5 minute refresh, the unreadable flag | storage helper; clock; channel (`timer/start`, `timer/control`, `timer/get`, `timer/state`, `timer/tick`) |
| CompletionHistory | `src/history/` | the `completion-records` record, the finish checks, the 30 day clean-up, the insights, the unreadable flag | storage helper; clock; channel (`history/record`, `insights/request`); asks TimerSession to close its timer after a saved finish |
| Wiring | `src/timer-and-history.ts` | registers both providers on the shared channel when the app starts and returns a function that stops them | channel |

## Dependencies

```mermaid
graph TD
  Wiring --> TimerSession
  Wiring --> CompletionHistory
  CompletionHistory -->|close the timer after a saved finish| TimerSession
  TimerSession --> Storage[storage helper]
  CompletionHistory --> Storage
  TimerSession --> Clock
  CompletionHistory --> Clock
```
<!-- Text fallback: Wiring registers TimerSession and CompletionHistory. After a finish is saved, CompletionHistory asks TimerSession to close its timer. Both use the storage helper and the clock. -->

## Design Rules

- Build order inside the Unit: TimerSession, then CompletionHistory. [functional-spec: Scope]
- The one place the two components meet is BR3.3: a saved finish closes the timer. The wiring hands CompletionHistory a small function that closes the timer, so CompletionHistory does not import TimerSession's code; the dependency in the components catalogue (both depend on nothing else) is kept. [components: dependencies]
- The clock is a function passed to each component (default `Date.now`), so tests can move time. [NFR8.2]
- Insight calculations are pure functions over a list of records and a function that gives the local hour, so tests need no channel and no time zone. [NFR8.3]
- No component imports the screens or another Unit's code, only `src/contracts` and `src/storage`. [contract-summary: contract ownership rules]
- The typed topic table in `src/contracts/messages.ts` gets the additions of the functional spec (`timer/get`, `timer/tick`, the extra fields of `timer/start`, `timer/state`, `history/record` and `insights/request`, and the `unreadable` field). The record names type in `src/contracts/records.ts` already holds `active-session` and `completion-records`. The code summary names each addition for the consuming Units. [functional-spec: Additions to the channel]

## Assumptions & Open Questions

- Folder names follow the foundation Unit's `src/<area>/` layout; the final names are fixed when the code is written. [assumption]
- The closing of the timer by a finish is a function call inside the app and not a channel message, because both parts run in the same page and one Unit owns both. [assumption]
