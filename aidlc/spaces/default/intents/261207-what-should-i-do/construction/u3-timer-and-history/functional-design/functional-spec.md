# Functional Spec: u3-timer-and-history

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), story map (`../../../inception/units-generation/unit-of-work-story-map.md`), stories (`../../../inception/user-stories/stories.md`), requirements (`../../../inception/requirements-analysis/requirements.md`), components (`../../../inception/domain-design/components.md`) and contract summary (`../../../inception/contract-design/contract-summary.md`). Choices come from `functional-design-questions.md` (Q1 to Q3). Data shape is in `entities.md`; decision logic is in `rules.md`. This file is the source of truth for the ordered workflows and for the state of the timer.

Stories this Unit implements (the other half of each is built by the Unit named on its row in the story map): US4.1, US4.2, US4.3, US4.4, US4.5, US5.1 and US7.2.

## Scope

u3-timer-and-history has no screens. It answers requests that arrive on the message channel (contract C3) and reads or writes its own two saved records through the storage helper (contract C1): `active-session` and `completion-records`. Build order inside the Unit: TimerSession, then CompletionHistory.

## Message Handling

| Topic | Provider | Reply | Failure |
|-------|----------|-------|---------|
| `timer/get` | TimerSession | `active` and, when yes, the timer | none thrown; an unreadable, invalid or stale record gives `active: false`; a write that fails on this read path is reported with console.error and ignored (BR4.6) |
| `timer/start` | TimerSession | `{ state }` | RangeError (BR1.1), StorageFullError |
| `timer/control` | TimerSession | `{ state }` | NoActiveSessionError (BR2.5), StorageFullError |
| `timer/state` | TimerSession (notice) | none | none |
| `history/record` | CompletionHistory | `{ saved }` | RangeError (BR5.1, BR5.2), StorageFullError |
| `insights/request` | CompletionHistory | `hasData` and, when yes, the two facts | none; an unreadable record gives hasData no and is named in `unreadable`; a failed clean-up write is ignored (BR4.6) |

## Additions to the channel

Contract C3 covers starting, controlling and noticing the timer, saving a finish and asking for insights. The screens also need to know the timer after a reload and the seconds as they pass, and the Done after a reload needs the pack. These additions are made; contract C3 allows added topics and fields because consumers ignore what they do not know. The build adds them to the shared contracts folder owned by u1-foundation, and the code summary names each one for u4-main-flow and u6-insights.

Two points of contract C3 are settled here. First, C3 lists `UnreadableDataError` for a saved session or record that cannot be read, with the caller starting clean. This Unit does not throw it across the channel: as in u2-core-logic, it starts clean and names the record in the `unreadable` field of the reply, so the caller needs no catch for it. Second, C3's open question about notice order after a reload is answered by `timer/get`: the restored timer is in the reply to the first `timer/get`, and one `timer/state` notice follows that reply, so the screen never sees the notice before it asked.

| Addition | Provider | Request | Reply or payload |
|----------|----------|---------|------------------|
| `timer/get` | TimerSession | none | `{ active, state?, openEnded?, actionId?, actionName?, packId?, secondsLeft?, elapsedSeconds?, unreadable }`; the first call of a visit restores the saved timer (W4) |
| `timer/tick` | TimerSession (notice) | none | `{ state, openEnded, secondsLeft?, elapsedSeconds? }` once a second while running; numbers only |
| `timer/start` payload | TimerSession | adds optional `actionName` and `packId` beside `actionId` and `seconds` | `{ state }` |
| `timer/state` payload | TimerSession (notice) | none | adds `openEnded`, `actionId`, `actionName` and `packId` to `state`, `secondsLeft` and `elapsedSeconds` |
| `history/record` reply | CompletionHistory | none | adds `id` beside `saved` |
| `insights/request` reply | CompletionHistory | none | `mostFinishedTimeOfDay` is `morning`, `afternoon`, `evening` or `night`; `mostFinishedPackId` is a pack id or the fixed value `my-actions`; adds `unreadable` |
| `unreadable` field | TimerSession, CompletionHistory | none | a list of record names (`active-session`, `completion-records`), empty when all were fine |

## Workflows

### W1 Start a timer (TimerSession)

1. The screen sends `timer/start` with the action id, the seconds (0 for open-ended time), and optionally the action name and pack id.
2. The seconds, the action id, the action name and the pack id are checked (BR1.1). A bad value is refused with a RangeError and nothing changes.
3. The new ActiveSession is built: a countdown gets `endsAt = now + seconds` (BR1.3); an open-ended timer gets `runStartedAt = now` and `elapsedSeconds = 0`. It replaces any timer already saved (BR1.2).
4. The record `active-session` is written (BR4.6). If the write is refused, StorageFullError is thrown and no timer starts.
5. A `timer/state` notice and the reply say `running` for a countdown and `open-ended` for an open-ended timer. From now on a `timer/tick` goes out every second (BR3.2), and every 5 minutes `updatedAt` is refreshed while the page stays open (BR4.4).

### W2 Control the timer (TimerSession)

1. The screen sends `timer/control` with `pause`, `resume`, `stop` or `extend`.
2. With no saved timer the reply is NoActiveSessionError (BR2.5).
3. Pause (BR2.1), resume (BR2.2) and extend (BR2.4) change the timer and write `active-session` first (BR4.6), then send a `timer/state` notice. Commands that do not apply in the current state change nothing and return the current state. A pause on a countdown whose time has just run out lets it end first and returns `ended` (BR2.1).
4. Stop (BR2.3) removes the saved timer, sends a `stopped` notice and writes nothing to the history. The screen returns to the action card.
5. When a running countdown reaches zero the timer moves itself to `ended` (BR3.1); the notice is sent once and the screen shows the soft message with Done and "5 more minutes".

### W3 Finish an action (CompletionHistory, TimerSession)

1. The screen sends `history/record` with the time of the finish and the pack id (none for the person's own action).
2. The time and pack id are checked (BR5.1, BR5.2). A bad value is refused with a RangeError and nothing changes.
3. A second press within 2 seconds of the same finish returns the existing id and saves nothing new; it also leaves any timer started in between alone (BR5.3).
4. Records older than 30 days are removed and the list is cut to 3000 if needed (BR5.4, BR5.5). The record `completion-records` is written. A refused write throws StorageFullError and leaves the history and the timer as they were (BR3.3).
5. If a timer is saved (running, paused or ended), it is removed and a `stopped` notice is sent (BR3.3). The reply carries `saved` and the record id and no count (BR5.7).
6. The screen shows the quiet completion message. This Unit offers no number for it.

### W4 Restore after a reload (TimerSession)

1. The first `timer/get` of a visit reads `active-session` (BR4.1). Each saved instant is checked by what it is for (BR4.5): `updatedAt` and `runStartedAt` may not lie in the future, while `endsAt` of a running countdown lies ahead by design and is accepted up to the countdown length plus 5 minutes. An unreadable or invalid record gives `active: false` and names `active-session` once in `unreadable`.
2. A timer that has waited more than 12 hours is removed and the reply is `active: false` (BR4.4).
3. A running countdown whose end has passed is restored as `ended` and the soft end message follows (BR4.2); one whose end has not passed is restored as `running` with the time left.
4. A paused timer is restored as `paused` (BR4.3). A running open-ended timer is restored as `open-ended` with the time counted so far, including the time the page was closed (BR4.3).
5. Later calls of `timer/get` in the same visit return the current timer without reading again. One `timer/state` notice follows the reply of the first call (see Additions to the channel).

### W5 Ask for insights (CompletionHistory)

1. The screen sends `insights/request` when the Insights view opens.
2. The list is loaded item by item; bad items are dropped, records older than 30 days are removed (BR5.4, BR5.6).
3. With no records the reply is `hasData: false` (BR6.1).
4. Otherwise each record gets its part of the day (BR6.2) and its group (a pack id or `my-actions`). The largest group of each kind wins, with the tie rules of BR6.3 and BR6.4. The reply carries the two facts and nothing else (BR6.5).

## State Machine: TimerSession

```mermaid
stateDiagram-v2
    [*] --> none
    none --> running: start with seconds above 0
    none --> open_ended: start with 0 seconds
    running --> paused: pause
    paused --> running: resume
    running --> ended: time reaches zero
    ended --> running: extend (5 more minutes)
    open_ended --> paused: pause
    paused --> open_ended: resume
    running --> none: stop, finish or replaced
    ended --> none: stop or finish
    paused --> none: stop, finish or replaced
    open_ended --> none: stop, finish or replaced
    none --> none: stale after 12 hours (restore only)
```

<!-- Text fallback: A timer starts as running (countdown) or open-ended (counts up). Running and open-ended can be paused and resumed. A running countdown becomes ended at zero; ended returns to running on 5 more minutes. Any state returns to none on stop, finish or when replaced by a new start; a saved timer that waited more than 12 hours is dropped on restore. -->

| State | Saved fields | Leaves by |
|-------|--------------|-----------|
| running (countdown) | `endsAt`, `totalSeconds` | pause, time reaches zero, stop, finish, replace |
| open-ended | `runStartedAt`, `elapsedSeconds` | pause, stop, finish, replace |
| paused | `secondsLeft` or `elapsedSeconds` | resume, stop, finish, replace |
| ended | none besides the common fields | extend, stop, finish, replace |
| none | no record | start |

## Derived View: Entity Relationships

```mermaid
erDiagram
    ActiveSession }o--o| Action : "refers to by id"
    CompletionRecordsRecord ||--o{ CompletionRecord : holds
    CompletionRecord }o--o| Pack : "refers to by id"
    CompletionRecordsRecord ||--|| InsightsSummary : "derives"
```

<!-- Text fallback: One ActiveSession may refer to an Action by id. One CompletionRecordsRecord holds many CompletionRecords, each of which may refer to a Pack by id. An InsightsSummary is derived from the CompletionRecordsRecord and is never saved. -->

## Derived View: Rules Summary

| Group | Rules | Summary |
|-------|-------|---------|
| Starting | BR1.1 to BR1.3 | whole seconds 0 to 14400, one timer at a time, time left from an end moment |
| Controls | BR2.1 to BR2.5 | pause, resume, stop without counting, 5 more minutes after the end, refuse a command with no timer |
| Ending and finishing | BR3.1 to BR3.3 | one soft end notice, one tick a second, a finish clears the timer |
| Reload | BR4.1 to BR4.6 | check the record, restore, 12 hour wait, clock moves, write on change |
| History | BR5.1 to BR5.7 | check and save, no double press, 30 days, 3000 records, no counters |
| Insights | BR6.1 to BR6.5 | four parts of the day, most finished time and pack, "My actions" as a group |

## Error Handling

| Condition | What the caller sees | What is left behind |
|-----------|----------------------|---------------------|
| Seconds not a whole number from 0 to 14400, or a bad action id, action name or pack id on start | RangeError naming the field | nothing changed |
| Control command with no timer | NoActiveSessionError | nothing changed |
| Storage full or blocked on a change the caller asked for | StorageFullError | the timer as it was, notice not sent |
| Storage full or blocked on a write nobody asked for (end by the clock, restore, stale removal, refresh, clean-up) | none; reported once with console.error | the in-memory result is used; the step is tried again at the next change or load (BR4.6) |
| Storage full or blocked on a finish | StorageFullError | history and timer as they were |
| Bad finish time or pack id | RangeError naming the field | nothing changed |
| Saved timer unreadable or invalid | `active: false` and `active-session` in `unreadable` once | the bad record is left alone until the next start |
| Saved history unreadable | empty history and `completion-records` in `unreadable` once | the bad record is left alone until the next finish is saved |
| A single bad history item | none | the item is dropped, the rest kept |

## Corner Conditions

Swept against the corner checklist for a single-user, local-only tool (identity, network and tenant rows do not apply).

- Time: the time left is computed from an end moment, not counted down, so a sleeping laptop or a background tab stays right (BR1.3). A clock moved back never makes a negative number or adds time (BR4.5). A saved start or update moment in the future is not readable, while the end moment of a running countdown is allowed to be ahead (BR4.5). A finish more than 5 minutes in the future is refused (BR5.1). Day parts use the device's own clock, so a person who travels sees the parts of the day where they are (BR6.2). Daylight saving changes shift a record by an hour in its part of the day only; that is accepted.
- Numbers: an open-ended timer is 0 seconds, kept distinct from a countdown that has run out (`openEnded` is saved). Exactly 30 days and exactly 12 hours are kept; one second more is dropped (BR5.4, BR4.4).
- Collections: an empty history is "no data", not an error (BR6.1). One record still gives both facts. Very many finishes are capped at 3000 (BR5.5). Ties have a fixed rule (BR6.3, BR6.4).
- Identity: the same pack pressed twice within 2 seconds is one finish (BR5.3). An action deleted while its timer runs does not stop the timer, because the timer keeps its own copy of the name and pack (entities).
- Storage and state: a failed write changes nothing in memory (BR4.6, BR3.3). A bad history item does not hide the good ones (BR5.6). Two browser tabs share the same saved timer; the last write wins and a tab does not follow the other's changes until it restores again. This is accepted for a one-person tool (assumption below).
- Double submit: extend when the countdown is not ended, pause when paused and resume when running change nothing (BR2.1, BR2.2, BR2.4).
- Screens and accessibility: the ticks carry numbers only. Telling a screen reader the time, the soft message without sound and the focus move are the work of u4-main-flow (AC4.1.3, AC4.3.1). The Insights wording is the work of u6-insights.

## Assumptions & Open Questions

- A start while another timer is saved replaces it and the old timer is not counted as done (BR1.2). The main flow stops or finishes before it starts another one, so the case is a safety net. [assumption]
- The time the page was closed counts as time spent for an open-ended timer that was running (BR4.3). [assumption]
- A timer dropped after 12 hours shows no message; the app opens on the main screen as on a first visit (Q2). [Q2]
- The pack named `my-actions` is a fixed value of this Unit; u6-insights shows it as "My actions" (Q3). [Q3]
- Two browser tabs are not kept in step. [assumption]
- The longest start request is 240 minutes, equal to the longest personal action of u2-core-logic. [assumption]

| Question | Answer | Where it is used |
|----------|--------|------------------|
| Q1 Time of day grouping | four parts of the day | BR6.2, BR6.3 |
| Q2 How long a saved timer waits | 12 hours | BR4.4 |
| Q3 Own actions in the pack fact | their own group "My actions" | BR6.4 |
