# Tech Stack Decisions: u3-timer-and-history

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), rules (`../functional-design/rules.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and the foundation Unit's decisions (`../../u1-foundation/nfr-requirements/tech-stack-decisions.md`). No new questions were needed: this Unit uses the stack the foundation Unit set up.

| Area | Choice | Why | Source |
|------|--------|-----|--------|
| Language | TypeScript, strict, as set up by u1-foundation | Typed message payloads from the shared contracts folder | [u1-foundation decisions] |
| Structure | One folder per component (TimerSession, CompletionHistory) under `src/` with plain functions and small classes, no UI framework | A library Unit with no screens; the build order in the functional spec is TimerSession, then CompletionHistory | [functional-spec: Scope] |
| Messages | The shared `MessageChannel` in `src/contracts/channel.ts`, with new topics and fields added to `src/contracts/messages.ts` (`timer/get`, `timer/tick`, extra fields) | Contract C3 says calls go over the channel; the foundation Unit already built it | [contract-summary: C3] |
| Saved data | The storage helper from u1-foundation (`readRecord`, `writeRecord`, `removeRecord`), two records: `active-session` and `completion-records` | Data stays on the device; each Unit uses only its own record names | [contract-summary: C1] |
| Clock | `Date.now` by default, passed in as a small function so tests can move time | Timing rules must be tested without waiting | [NFR8.2] |
| Ticking | One `setInterval` of 1 second while a timer runs, started from the first start or restore and stopped when no timer is saved; each tick recomputes from the clock | A tick that only reads the clock cannot drift when the browser slows a background tab | [NFR1.3] |
| Time of day | The local hour from the browser's date functions | The person's own day parts, no time zone library | [rules: BR6.2] |
| Ids | `timer-` or `done-` plus the time and a counter in memory | Unique on one device, no extra library | [entities] |
| Unit tests | Vitest with its coverage report, jsdom for the storage helper, fake timers or the passed-in clock | Already set up; 80 percent line floor | [u1-foundation decisions] |
| Formatter and linter | Prettier and ESLint with the foundation Unit's settings | Team practice | [team-practices: Code Style] |
| New dependencies | None | Keeps the bundle small and the supply chain short | [NFR9.1] |

## Alternatives Considered

- Counting seconds down in memory: drifts when the page sleeps and cannot survive a reload. Rejected for the end-moment design of BR1.3.
- A Web Worker or a service worker for the timer: more code and a new failure case, and it cannot make a sound-free soft ending any better. Rejected.
- Browser notifications at the end: needs the person's permission and is outside the stories; the soft message is on screen only. Rejected.
- A date library for parts of the day: four fixed ranges need only the local hour. Rejected.

## Decision Notes

- The message channel settles the open question in contract C3 about notice order after a reload: the first `timer/get` carries the restored timer and one `timer/state` notice follows it (functional spec).

## Assumptions & Open Questions

- The exact id format is detailed in Code Generation. [assumption]
