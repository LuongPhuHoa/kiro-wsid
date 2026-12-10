# Security Requirements: u3-timer-and-history

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), rules (`../functional-design/rules.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This Unit is a library with no screens, so the performance and quality targets that apply to it are listed here with the security ones, as u1-foundation and u2-core-logic did. No questions were needed: the stack and targets are already fixed by the foundation Unit, and every figure below follows from them or is marked as an assumption.

Scope of this Unit: TimerSession and CompletionHistory. They run in the person's browser, read and write two saved records (`active-session`, `completion-records`), and talk to the screens over the message channel. There is no sign-in, no server and no money.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR1.1 | A `timer/start`, a `timer/control` and a `timer/get` reply, and a `history/record` reply with a full history of 3000 records, are produced within 20 milliseconds; an `insights/request` over 3000 records within 50 milliseconds, so the screens never wait on this logic. | [requirements: NFR1, NFR2] [assumption: 3000 records is the cap of BR5.5] |
| NFR1.2 | A one-second tick makes no storage read and no storage write; only a change of the timer, a finish, a restore and the 5 minute refresh of `updatedAt` write. | [requirements: NFR2] [rules: BR3.2, BR4.6, BR4.4] |
| NFR1.3 | The time left or time counted that a tick or a reply carries is within 1 second of the device clock at the moment it is read, also after the page was in a background tab or the device slept, because it is computed from a moment and not counted down. | [requirements: NFR1] [rules: BR1.3, BR4.2, BR4.3] |
| NFR2.1 | Loading the two saved records at start-up takes under 20 milliseconds with a full history, and the Unit adds under 5 KB (compressed) of code beyond what u1-foundation provides. | [requirements: NFR2] [assumption] |
| NFR3.1 | States, error names, error fields and results are plain values (`running`, `paused`, `ended`, `open-ended`, `stopped`, `morning`, `afternoon`, `evening`, `night`, `my-actions`, the field name in a RangeError), so the screens can write kind, readable messages for every person; this Unit never produces display text. | [requirements: NFR3] [functional-spec: Additions to the channel] |
| NFR5.1 | Ticks carry numbers only and the Unit makes no announcement and no sound, so a screen can show the ring each second and tell a screen reader about the timer rarely, as AC4.1.3 and AC4.3.1 ask; the screens own that wording and focus. | [requirements: NFR3, NFR5] [rules: BR3.1, BR3.2] |
| NFR6.1 | This Unit saves data only on the device, only under the two record names it owns (`active-session` and `completion-records`), and makes no network request. A test fails if any source file of the Unit uses `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`. | [requirements: NFR6] [contract-summary: C1] |
| NFR6.2 | Saved data that cannot be read is never used: the Unit starts clean, names the record in `unreadable` once, and leaves the unreadable record alone until the person starts a timer or saves a finish. A single bad history item is dropped and the others are kept. | [rules: BR4.1, BR5.6] [contract-summary: C1] |
| NFR6.3 | Every value read from storage is checked against its allowed values, limits or time range before use (state, whole numbers, instants, pack id shape, the 30 day window); a value that fails is not used. Saved data is treated as plain data and never executed. | [rules: BR4.1, BR4.5, BR5.1, BR5.2, BR5.6] [construction phase rule: validate inputs at boundaries] |
| NFR6.4 | The history keeps only the time of a finish and the pack id, for at most 30 days and at most 3000 records; it keeps no action name, no duration and no count. The saved timer keeps the action name and pack id of the one timer that is running, and removes them when the timer ends, is stopped or is finished. Nothing is sent anywhere. | [requirements: NFR6] [rules: BR2.3, BR3.3, BR5.4, BR5.5, BR5.7] |
| NFR6.5 | A failed write (storage full or blocked) that a caller asked for is reported as a thrown StorageFullError and leaves the memory and the saved data as they were; a write nobody asked for is reported once with `console.error` and tried again at the next change or load. | [rules: BR4.6, BR3.3] |
| NFR8.1 | The Unit's tests run with the unit test tool, cover the happy path and at least two error or edge cases per component, and the Unit's code keeps at least 80 percent line coverage. | [requirements: NFR8] [team-practices: Testing Posture] |
| NFR8.2 | Tests use a clock passed in as a small function (and a storage fake, as u2-core-logic does), so every timing rule is tested without waiting: end of a countdown, pause and resume, 5 more minutes twice in a row, counting up, reload while running, paused and ended, a reload after 12 hours and after exactly 12 hours, a record of exactly 30 days and of 30 days and one second, the 3000 cap, and the 2 second double press. | [rules: BR1.1 to BR5.5] [requirements: FR4.6, FR7.1] |
| NFR8.3 | Tests prove the insight rules with fixed records: each part of the day boundary (04:59, 05:00, 11:59, 12:00, 16:59, 17:00, 21:59, 22:00), ties in the time of day and in the pack, the group `my-actions` winning, and an empty and an unreadable history. | [rules: BR6.1 to BR6.5] [questions: Q1, Q3] |
| NFR9.1 | This Unit adds no runtime library and no paid or hosted service. It uses only the language and tools the foundation Unit set up. | [requirements: NFR9] |

## Security Considerations

- Authentication and authorization: none, because there are no accounts and no server. [requirements: NFR6]
- Data protection: the saved data is the time of the person's finishes with the pack, and one running timer. It is kept on the device only and for at most 30 days (history). Nothing about it is sent anywhere. [NFR6.1, NFR6.4]
- Secrets: none exist; none are written in code. [construction phase rule: Security]
- Input handling: the start request, the control command and the finish are validated at the channel boundary before anything is saved (seconds, action id, action name, pack id, finish time). The records read from storage are validated again, because storage can be edited by the person or by another tab. [NFR6.3]
- Another tab: two tabs of the app share one local storage. Last write wins for each record; the app does not merge. This is acceptable for one person on one device. [assumption]
- Device clock: a clock that is changed by the person changes what this Unit shows; it cannot give another person anything. A saved instant that is later than it should be is not trusted (BR4.5). [assumption]
- Supply chain: no new dependency is added. [NFR9.1]
- Compliance: none known. [feasibility Q5]

## Not Applicable To This Unit

- NFR4 (keyboard use) and NFR7 (layouts and browsers): screen behaviours built in the ui Units; this Unit has no screen. Browser support follows the foundation Unit's choice.
- Scalability, reliability and observability documents: not produced for a library Unit; the targets above cover its speed and data safety, and the app keeps no logs because nothing leaves the device.

## Assumptions & Open Questions

- The 20 and 50 millisecond figures are targets for the logic alone on an ordinary laptop or phone, checked with a simple timed test; they are not user-facing promises. [assumption]
- The 1 second accuracy of NFR1.3 depends on the device clock, not on how often the browser lets the page run. [assumption]
- Reduced motion (NFR5) concerns what the screens draw; this Unit stores nothing for it. [assumption]
