# Security Requirements: u2-core-logic

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), rules (`../functional-design/rules.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This Unit is a library with no screens, so the performance and quality targets that apply to it are listed here with the security ones, as the foundation Unit did. No questions were needed: the stack and targets are already fixed by the foundation Unit, and every figure below follows from them or is marked as an assumption.

Scope of this Unit: Preferences, ActionLibrary and Recommender. They run in the person's browser, read and write two saved records (`preferences`, `personal-actions`), and talk to the screens over the message channel. There is no sign-in, no server and no money.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR1.1 | A suggestion or reroll reply is produced within 50 milliseconds for the shipped catalogue plus up to 500 personal actions, so the first suggestion is not slowed by logic. | [requirements: NFR1] [assumption: 500 actions is far above normal use] |
| NFR1.2 | Matching uses only the actions and switches already in memory after the first load; a pick makes no storage read. | [requirements: NFR1, NFR2] [functional-spec: W2] |
| NFR2.1 | Loading the preferences and the personal actions at start-up takes under 20 milliseconds and adds under 10 KB (compressed) of code and data beyond the starter catalogue. | [requirements: NFR2] [assumption] |
| NFR2.2 | The starter catalogue (five packs, at least 50 actions) is fixed data in the bundle, never fetched. | [requirements: NFR6, NFR9] [rules: BR5.1] |
| NFR3.1 | Error reasons and the `relaxed` list are plain values (`no-match`, `all-packs-off`, `time-missing`, `mode`, `energy`, `time`), so the screens can write kind, readable messages for every person; this Unit never produces display text beyond the action's own name and reason. | [requirements: NFR3] [rules: BR2.2, BR2.3] |
| NFR5.1 | Preferences stores the still-motion setting and the theme override and announces changes with `preferences/changed`, so the screens can honour reduced motion at once. | [requirements: NFR5] [rules: BR7.2] |
| NFR6.1 | This Unit saves data only on the device, only under the two record names it owns (`preferences` and `personal-actions`), and makes no network request. A test fails if any source file of the Unit uses `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon`. | [requirements: NFR6] [contract-summary: C1] |
| NFR6.2 | Saved data that cannot be read is never used: the Unit falls back to defaults or starter actions, names the record in `unreadable` once, and leaves the unreadable record alone until the person saves something new. | [rules: BR6.4, BR7.3, BR7.6] [contract-summary: C1] |
| NFR6.3 | Every value read from storage is checked against its allowed values or limits before use; a bad field takes its default, a bad personal action is dropped, and an unknown pack id is ignored. Saved data is treated as plain data and never executed. | [rules: BR6.1, BR6.4, BR7.3] [construction phase rule: validate inputs at boundaries] |
| NFR6.4 | Text the person types (a personal action's name) is kept as plain text, trimmed and limited to 60 characters; this Unit never builds markup from it, and the screens must show it as text, not as markup. | [rules: BR6.1] [construction phase rule: Security] |
| NFR6.5 | A failed write (storage full or blocked) is reported as a thrown StorageFullError, the in-memory state is left as it was, and nothing is half saved. | [rules: BR6.3, BR7.2] |
| NFR8.1 | The Unit's tests run with the unit test tool, cover the happy path and at least two error or edge cases per component, and the Unit's code keeps at least 80 percent line coverage. | [requirements: NFR8] [team-practices: Testing Posture] |
| NFR8.2 | A test counts matching starter actions for every time, energy and mode combination (60) and fails below 2, checks five packs with at least 10 actions each, and checks at least 3 actions for each of eat, watch and play. | [rules: BR5.1, BR5.2, BR5.4] [requirements: FR3.1] |
| NFR8.3 | A test with a fixed random source proves a pick never repeats the last action when more than one fits, that a cycle restarts after every match is shown, and that the pick order of BR3.1 holds for the too-tired reason. | [rules: BR3.1, BR3.3, BR4.1] |
| NFR9.1 | This Unit adds no runtime library and no paid or hosted service. It uses only the language and tools the foundation Unit set up. | [requirements: NFR9] |

## Security Considerations

- Authentication and authorization: none, because there are no accounts and no server. [requirements: NFR6]
- Data protection: the saved data is the person's choices and their own actions, kept on the device only. Nothing about it is sent anywhere. [NFR6.1]
- Secrets: none exist; none are written in code. [construction phase rule: Security]
- Input handling: personal action fields are validated at the channel boundary before they are saved (name, duration, energy, modes, kind). The record read from storage is validated again, because storage can be edited by the person or by another tab. [NFR6.3]
- Another tab: two tabs of the app share one local storage. Last write wins for each record; the app does not merge. This is acceptable for one person on one device. [assumption]
- Randomness: picks use the browser's ordinary random source; nothing here is secret or security-relevant, so no secure random source is needed. [assumption]
- Supply chain: no new dependency is added. [NFR9.1]
- Compliance: none known. [feasibility Q5]

## Not Applicable To This Unit

- NFR4 (keyboard use) and NFR7 (layouts and browsers): screen behaviours built in the ui Units; this Unit has no screen. Browser support follows the foundation Unit's choice.
- Scalability, reliability and observability documents: not produced for a library Unit; the targets above cover its performance and data safety, and the app keeps no logs because nothing leaves the device.

## Assumptions & Open Questions

- 500 personal actions is used as a generous upper bound for the speed target; the real limit is storage size. [assumption]
- The 50 millisecond and 20 millisecond figures are targets for the logic alone on an ordinary laptop or phone, checked with a simple timed test; they are not user-facing promises. [assumption]
