# Security Design: u3-timer-and-history

Upstream inputs: security-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec and rules (`../functional-design/`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions: the requirements already fix the stack and targets. This Unit is a library with no screens. Only the design applicable to a library Unit is written: performance, scalability, reliability and observability designs belong to service and ui Units, so they are not produced here, and the targets that apply are designed below.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR1.1 | Every request is one read of memory plus at most one write. Insights make one pass over at most 3000 records, grouping with two small maps (part of the day, pack), so no sorting beyond finding the largest group is needed. Timed tests with a full history of 3000 records fail at 20 milliseconds for start, control, get and record, and at 50 milliseconds for insights |
| NFR1.2 | A tick only reads the clock and the in-memory session and sends a notice; it calls neither `readRecord` nor `writeRecord`. A counting fake storage proves it. The only writes are the changes of BR4.6 and the 5 minute refresh of `updatedAt` |
| NFR1.3 | The session stores `endsAt` (countdown) or `runStartedAt` and `elapsedSeconds` (open-ended), and every number the Unit sends is computed from the clock at that moment (BR1.3, BR4.2, BR4.3). A browser that slows a background tab delays a tick, never the number. A test moves the passed-in clock by an hour between two reads and checks the numbers to the second. The ended notice goes out on the first tick at or after `endsAt`, so within 1 second of the end |
| NFR2.1 | Loading is one `readRecord` per record plus field checks and one pass to drop old records. A timed test loads a history of 3000 records and fails at 20 milliseconds or more. The Unit's own addition is checked against 5 KB compressed by reading the built bundle size before and after the Unit when the code is built, since the foundation bundle check only fails at 200 KB |
| NFR3.1 | Replies, notices and errors carry plain values only: the states, the field name in a RangeError, `morning`, `afternoon`, `evening`, `night`, and `my-actions`. No display sentence is built here, so the wording and its accessibility belong to the screens |
| NFR5.1 | Ticks carry numbers only; the Unit makes no announcement and no sound and never moves focus. A separate `timer/state` notice exists for the moments a screen might announce (start, pause, resume, end, stop), so a screen can speak rarely while it redraws every second |
| NFR6.1 | Only TimerSession and CompletionHistory touch storage, each only under its own record name, through the foundation helper. No source file of the Unit may use `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`; a test reads the Unit's source files and fails on those names, as u2-core-logic does |
| NFR6.2 | A failed read sets a pending flag, the Unit starts clean, names the record in `unreadable` on the next reply and clears the flag (BR4.1, BR5.6). The unreadable record is not overwritten until the person starts a timer or saves a finish. A single bad history item is dropped on its own |
| NFR6.3 | Each field is checked on read: type, allowed value, whole numbers, instants by what they are for, pack id shape (BR4.1, BR4.5, BR5.2, BR5.6). A value that fails is not used. Values are parsed as data and never evaluated |
| NFR6.4 | The history record holds only `id`, `finishedAt` and `packId`, for at most 30 days and 3000 records (BR5.4, BR5.5). The saved timer holds the action name and pack id only while the timer is saved: it keeps them while it runs, is paused or has ended, because the finish needs them, and removes the whole record when the timer is stopped or finished (BR2.3, BR3.3) or dropped as stale (BR4.4). Here "ends" in NFR6.4 means the timer is closed by stop, finish or stale removal; an ended countdown that still waits for Done is not yet closed |
| NFR6.5 | A change the caller asked for goes through `writeRecord` first and the in-memory session or list is changed only after the write succeeds, so a StorageFullError leaves memory and storage as they were (BR4.6, BR3.3). A write nobody asked for (end by the clock, restore, stale removal, refresh, clean-up) changes memory first, reports a failure once with `console.error`, and is tried again at the next change or load |
| NFR8.1 | Vitest runs the Unit's tests with coverage; the Unit's folders keep 80 percent line coverage, enforced by the foundation Unit's threshold |
| NFR8.2 | Both components take the clock as a function and use the storage fake of u2-core-logic's tests. Tests step the clock through every timing rule without waiting: end, pause, resume, two uses of 5 more minutes, counting up, reload while running, paused and ended, 12 hours and 12 hours plus one second, 30 days and 30 days plus one second, the 3000 cap, the 2 second double press and the 5 minute refresh |
| NFR8.3 | Insight tests use fixed records and a fixed time zone offset set in the test, so the part-of-day boundaries do not depend on where the test runs: 04:59, 05:00, 11:59, 12:00, 16:59, 17:00, 21:59 and 22:00. They also check ties in both facts, `my-actions` winning, an empty history and an unreadable history |
| NFR9.1 | No dependency is added. A test is not needed; the lock file is checked in review |

## Security Controls

- **Storage:** two record names only (`active-session` and `completion-records`), each owned by this Unit, as the contract says. [contract-summary: C1]
- **Validation at the boundary:** every start, control command and finish is validated before anything is stored, and every stored value is validated again when read. [NFR6.3]
- **Write failure:** a change the caller asked for changes memory only after a successful write. [NFR6.5]
- **No secrets:** none exist, and none are written in code or config. [security phase rule]
- **Ids:** a timer or finish id is a prefix, the time, a counter and a short random part, so two tabs of the app do not make the same id. A repeated id read from storage is not a security matter; the history rule of BR5.3 and the one-record limit of the timer cover the results. [assumption]
- **Another tab:** each load reads the record afresh on page open; within a visit, the Unit's in-memory copy is the source, and last write wins across tabs. [assumption]
- **Intervals:** one interval of 1 second runs only while a timer is running and is cleared when the timer stops, pauses, ends or is finished. A second interval of 5 minutes runs only while a timer is saved and refreshes `updatedAt` (BR4.4); it is cleared when no timer is saved.
- **Device clock:** a changed clock changes what this Unit shows and nothing else; saved instants that cannot be right are not trusted (BR4.5). [assumption]

## Assumptions & Open Questions

- The timed tests use generous fixed limits on a developer machine and may be loosened if they prove flaky on a slow build machine; the limit is a target, not a user promise. [assumption]
- The 5 KB compressed addition is checked by reading the built bundle size before and after the Unit. [assumption]
- The wording of NFR6.4 about the timer "ending" is read as closed, as the NFR6.4 row above says; the requirement file was already reviewed and is left as it is. [assumption]
