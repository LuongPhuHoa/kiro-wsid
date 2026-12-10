# Rules: u3-timer-and-history

Upstream inputs: requirements (`../../../inception/requirements-analysis/requirements.md`), stories (`../../../inception/user-stories/stories.md`), unit-of-work (`../../../inception/units-generation/unit-of-work.md`) and components (`../../../inception/domain-design/components.md`). Choices come from `functional-design-questions.md` (Q1 to Q3). Times are read from the device clock; an instant is an ISO 8601 date and time.

```yaml
rules:
  # Group 1: starting
  - id: BR1.1
    statement: A timer starts with an action id and a number of seconds, and may carry the action name and the pack id. A number above 0 starts a countdown of that length. A number of 0 starts an open-ended timer that counts up with no end. The number must be a whole number from 0 to 14400 (240 minutes, the longest action). The action id must be 1 to 64 characters; the action name, when present, must be 1 to 60 characters after trimming; the pack id, when present, follows the shape of BR5.2. Anything else is refused and nothing is saved.
    category: validation
    applies_to: TimerSession
    trigger: timer/start arrives
    logic: IF seconds is not a whole number, is below 0 or is above 14400, or actionId, actionName or packId break their limits THEN refuse with a RangeError ELSE IF seconds is 0 THEN open-ended ELSE countdown
    violation: RangeError names the first field that broke its limit; no session is created and any session already there is untouched
    source: FR4.1, FR4.5
  - id: BR1.2
    statement: Only one timer exists at a time. A start while another timer is saved replaces it; the replaced timer is dropped and is not counted as done.
    category: constraint
    applies_to: TimerSession
    trigger: timer/start arrives while an ActiveSession exists
    logic: IF an ActiveSession is saved THEN overwrite it with the new one in one write
    violation: none
    source: FR4.1
  - id: BR1.3
    statement: A running countdown is kept as the moment it ends (endsAt = now + seconds), never as a counter that is ticked down. The time left at any moment is endsAt minus now, rounded up to whole seconds, and never below 0 or above the countdown length.
    category: calculation
    applies_to: TimerSession
    trigger: any read of the time left
    logic: secondsLeft = clamp(ceil((endsAt - now) / 1 second), 0, totalSeconds)
    violation: none
    source: FR4.1, FR4.6

  # Group 2: controls
  - id: BR2.1
    statement: Pause stops a running timer. A countdown keeps the seconds left; an open-ended timer keeps the seconds counted so far. A pause on a countdown whose time has already run out first lets the countdown end (BR3.1) and returns `ended`, so a paused timer never holds 0 seconds. Pause on a timer that is already paused or has ended changes nothing and returns the current state.
    category: policy
    applies_to: TimerSession
    trigger: timer/control with command pause
    logic: IF a running countdown has endsAt at or before now THEN apply BR3.1 and return ended; ELSE IF state is running THEN for a countdown store secondsLeft and clear endsAt, for an open-ended timer add (now - runStartedAt) to elapsedSeconds and clear runStartedAt; set state paused
    violation: none
    source: FR4.2, FR4.5
  - id: BR2.2
    statement: Resume continues a paused timer from where it stopped. A countdown gets a new endsAt of now plus the seconds left; an open-ended timer gets a new run segment. Resume on a timer that is not paused changes nothing and returns the current state.
    category: policy
    applies_to: TimerSession
    trigger: timer/control with command resume
    logic: IF state is paused THEN countdown endsAt = now + secondsLeft, open-ended runStartedAt = now; set state running
    violation: none
    source: FR4.2
  - id: BR2.3
    statement: Stop ends the timer and removes it. The action is not counted as done and nothing is added to the history.
    category: policy
    applies_to: TimerSession
    trigger: timer/control with command stop
    logic: remove the saved session; send the stopped notice; write nothing to the history
    violation: none
    source: FR4.3
  - id: BR2.4
    statement: Extend adds 5 more minutes to a countdown that has ended. It starts a new countdown of 300 seconds from now and adds 300 to the countdown length. It can be used again each time the countdown ends. Extend in any other state changes nothing and returns the current state, so a double press adds nothing extra.
    category: policy
    applies_to: TimerSession
    trigger: timer/control with command extend
    logic: IF state is ended THEN endsAt = now + 300 seconds, totalSeconds = totalSeconds + 300, state running
    violation: none
    source: FR4.4
  - id: BR2.5
    statement: A control command with no saved timer is refused with NoActiveSessionError and nothing is changed.
    category: validation
    applies_to: TimerSession
    trigger: timer/control arrives and no ActiveSession exists
    logic: IF there is no ActiveSession THEN throw NoActiveSessionError
    violation: NoActiveSessionError
    source: FR4.2, FR4.3

  # Group 3: ending and finishing
  - id: BR3.1
    statement: When a running countdown reaches zero the timer is in state ended and one `timer/state` notice says so. The ended timer stays saved, quietly, until the person finishes it, adds 5 more minutes or stops it. This Unit never makes a sound and never ends a timer by itself.
    category: policy
    applies_to: TimerSession
    trigger: now reaches endsAt of a running countdown
    logic: set state ended, clear endsAt, store updatedAt, send one notice with secondsLeft 0
    violation: none
    source: FR4.4
  - id: BR3.2
    statement: While a timer is running the Unit sends a `timer/tick` notice once a second with the time left (countdown) or the time counted (open-ended). Ticks are not saved. The ticks carry numbers only and make no announcement; how and when a screen reader is told is the screen's decision.
    category: policy
    applies_to: TimerSession
    trigger: every second while state is running
    logic: send secondsLeft or elapsedSeconds computed from the clock (BR1.3)
    violation: none
    source: FR4.1
  - id: BR3.3
    statement: Recording a finish (BR5.1) also clears the saved timer and sends a stopped notice, so a Done pressed while a timer runs, has ended or is paused stops it. The finish is saved first; if saving fails the timer is left as it was and the error is thrown.
    category: policy
    applies_to: TimerSession, CompletionHistory
    trigger: history/record is accepted
    logic: save the record; then remove the ActiveSession if there is one and send the stopped notice
    violation: StorageFullError leaves both the history and the timer unchanged
    source: FR5.1, FR4.4, FR4.5

  # Group 4: reload
  - id: BR4.1
    statement: At start-up the saved timer is read and checked field by field: state must be one of the allowed values, the numbers must be whole and not below 0, the instants must be readable, and the fields required for its state must be present. A record that cannot be read or does not pass is not used. The timer starts clean and `active-session` is named once in `unreadable` on the reply.
    category: validation
    applies_to: TimerSession
    trigger: timer/get arrives for the first time in a visit
    logic: IF the read fails or any check fails THEN set a pending unreadable flag, return no timer, and clear the flag after naming it once
    violation: none thrown; the reply names the record
    source: FR4.6
  - id: BR4.2
    statement: A running countdown that is restored after a reload resumes with the time left computed from endsAt. When endsAt has already passed while the page was closed, the timer is restored in state ended, so the soft end message is shown.
    category: calculation
    applies_to: TimerSession
    trigger: timer/get restores a countdown in state running
    logic: IF endsAt is after now THEN running with secondsLeft = ceil(endsAt - now) ELSE state ended with secondsLeft 0 (and the ended state is saved)
    violation: none
    source: FR4.6, FR4.4
  - id: BR4.3
    statement: A paused timer is restored as paused with the same time left or time counted. A running open-ended timer is restored running; the time while the page was closed counts as time spent, so the count continues from the moment it started.
    category: calculation
    applies_to: TimerSession
    trigger: timer/get restores a paused timer or a running open-ended timer
    logic: paused: keep secondsLeft or elapsedSeconds; running open-ended: elapsedSeconds + (now - runStartedAt)
    violation: none
    source: FR4.6, FR4.5
  - id: BR4.4
    statement: A saved timer that has waited more than 12 hours is dropped and the app starts clean. The wait is counted from the later of two moments: `updatedAt`, and for a countdown that was running, the moment it ended (`endsAt`). `updatedAt` is the last time the timer was changed or seen open: while the page is open and a timer is saved, in any state, `updatedAt` is refreshed every 5 minutes (a background write, BR4.6). A timer left in view for days is therefore not dropped by a reload; one that nobody has seen for more than 12 hours is. Exactly 12 hours is still kept.
    category: policy
    applies_to: TimerSession
    trigger: timer/get restores a saved timer; every 5 minutes while the page is open with a saved timer
    logic: waitingSince = latest of updatedAt and (endsAt of a running countdown); IF now - waitingSince is more than 12 hours THEN remove the saved timer and return no timer ELSE restore it
    violation: none
    source: FR4.6
  - id: BR4.5
    statement: The clock can move. A time left is never below 0 or above the countdown length, a time counted never goes down, and a saved instant is checked by what it is for. `updatedAt`, `runStartedAt` and a record's `finishedAt` must be readable and no more than 5 minutes after now. `endsAt` must be readable and no more than the countdown length plus 5 minutes after now, so a running countdown of any length is accepted on reload. An instant that fails its check is treated as not readable (BR4.1). A clock moved back adds no time to an open-ended timer.
    category: constraint
    applies_to: TimerSession
    trigger: any calculation from a saved instant
    logic: clamp every computed number to its allowed range; a negative difference counts as 0; check each instant against its own limit above
    violation: an unreadable instant leads to BR4.1
    source: FR4.6
  - id: BR4.6
    statement: The saved timer is written on start, pause, resume and extend, and not on every tick, because a running countdown is fully described by endsAt. A write the caller asked for (start, pause, resume, extend, stop, a finish) that is refused throws StorageFullError, the change is not applied and the timer stays as it was. A write that nobody asked for has no caller to receive an error: the end of a countdown by the clock (BR3.1), the ended state set while restoring (BR4.2), the removal of a stale timer (BR4.4), the 5 minute refresh of `updatedAt` and the 30 day clean-up while insights are computed (BR5.4). For these the in-memory result is used anyway, the failure is reported once with `console.error`, and the same step is tried again at the next change or load. Nothing is lost by that: an ended countdown that was not saved still has its `endsAt` in the past and is restored as ended, and a stale timer that was not removed is judged stale again.
    category: constraint
    applies_to: TimerSession, CompletionHistory
    trigger: any write
    logic: caller-asked write: write first, then update memory and send the notice, and on a failed write do neither and throw; clock-driven write: update memory, try the write, on failure report with console.error and carry on
    violation: StorageFullError only for a write the caller asked for
    source: FR4.6

  # Group 5: history
  - id: BR5.1
    statement: A finish is saved with the time it happened and the pack it came from. The time must be a readable instant that is no more than 30 days before now and no more than 5 minutes after now; anything else is refused with a RangeError and nothing is saved. The reply says it is saved and carries the id of the record.
    category: validation
    applies_to: CompletionHistory
    trigger: history/record arrives
    logic: IF finishedAt is unreadable, older than 30 days or more than 5 minutes after now THEN RangeError ELSE add a CompletionRecord and write the list
    violation: RangeError names the field `finishedAt`
    source: FR5.1, FR7.1
  - id: BR5.2
    statement: The pack id is optional and opaque. A value is accepted when it is 1 to 64 characters of lowercase letters, digits and hyphens; an empty or missing value means the person's own action. Any other value is refused with a RangeError. This Unit does not look up the pack, because it depends on no other Unit.
    category: validation
    applies_to: CompletionHistory
    trigger: history/record arrives
    logic: IF packId is present and does not match the allowed shape THEN RangeError
    violation: RangeError names the field `packId`
    source: FR7.1
  - id: BR5.3
    statement: A second finish for the same pack within 2 seconds of one already saved is the same finish pressed twice. It is not saved again; the reply says it is saved and carries the id of the existing record. It changes nothing else: a timer that was started after the first press is left alone.
    category: constraint
    applies_to: CompletionHistory
    trigger: history/record arrives
    logic: IF a record has the same packId (both empty counts as the same) and its finishedAt is within 2 seconds of the new one THEN return its id without a new record and without clearing any timer
    violation: none
    source: FR5.1
  - id: BR5.4
    statement: The history keeps 30 days. A record whose finishedAt is more than 30 days before now is removed whenever the list is loaded and whenever a finish is saved, and is never returned or counted. A record exactly 30 days old is kept.
    category: policy
    applies_to: CompletionHistory
    trigger: the list is loaded; a finish is saved
    logic: keep records where now - finishedAt is at most 30 days
    violation: none
    source: FR7.1, FR7.2
  - id: BR5.5
    statement: At most 3000 records are kept. When a save would take the list past 3000, the oldest records are dropped first.
    category: constraint
    applies_to: CompletionHistory
    trigger: a finish is saved
    logic: IF the list is longer than 3000 THEN drop from the oldest end
    violation: none
    source: FR7.1
  - id: BR5.6
    statement: The saved list is read item by item. An item that does not pass the record rules (BR5.1, BR5.2) is dropped and the others are kept. A record that cannot be read as a list is not used: the history starts empty and `completion-records` is named once in `unreadable`. The unreadable record is left alone until a new finish is saved.
    category: validation
    applies_to: CompletionHistory
    trigger: the list is loaded
    logic: IF the read fails THEN pending unreadable flag and an empty list ELSE keep every item that passes the checks
    violation: none thrown; the reply names the record
    source: FR7.1
  - id: BR5.7
    statement: Nothing this Unit returns counts, ranks or compares: no streak, no total, no score, no comparison with another day or person. A finish reply carries only that it is saved and the id.
    category: policy
    applies_to: CompletionHistory
    trigger: any reply of this Unit about history or insights
    logic: replies carry the fields of the contract and no number of finishes
    violation: none
    source: FR5.1, FR7.1

  # Group 6: insights
  - id: BR6.1
    statement: Insights are computed from the records of the last 30 days (BR5.4) at the moment they are asked for. With no records the reply has hasData no and no other field, so the screen can show its kind empty message. An unreadable history also gives hasData no and names `completion-records` once.
    category: calculation
    applies_to: CompletionHistory
    trigger: insights/request arrives
    logic: IF the list of kept records is empty THEN hasData no ELSE hasData yes and compute BR6.3 and BR6.4
    violation: none
    source: FR7.1
  - id: BR6.2
    statement: The time of day of a finish is one of four parts of the person's own day, read on the device clock where the person is when asking: morning 05:00 to 11:59, afternoon 12:00 to 16:59, evening 17:00 to 21:59, night 22:00 to 04:59.
    category: calculation
    applies_to: CompletionHistory
    trigger: insights are computed
    logic: hour = the local hour of finishedAt; 5 to 11 morning, 12 to 16 afternoon, 17 to 21 evening, otherwise night
    violation: none
    source: FR7.1
  - id: BR6.3
    statement: The time of day when the person finished most is the part of the day with the most records. When two or more parts have the same number, the one with the most recent finish wins; if still equal the order is morning, afternoon, evening, night.
    category: calculation
    applies_to: CompletionHistory
    trigger: insights are computed
    logic: group by BR6.2, take the largest group, break ties by latest finishedAt then by fixed order
    violation: none
    source: FR7.1
  - id: BR6.4
    statement: The pack the person finished most often is the pack with the most records. Records with no pack form one group with the fixed id `my-actions`, which can win like any pack. Ties are broken by the most recent finish, then by the lower id in alphabetical order.
    category: calculation
    applies_to: CompletionHistory
    trigger: insights are computed
    logic: group by packId (empty becomes my-actions), take the largest group, break ties by latest finishedAt then alphabetical id
    violation: none
    source: FR7.1
  - id: BR6.5
    statement: The insights reply holds hasData, and only when hasData is yes, the time of day and the pack. It holds no counts, percentages or dates.
    category: policy
    applies_to: CompletionHistory
    trigger: insights/request arrives
    logic: reply fields are limited to hasData, mostFinishedTimeOfDay, mostFinishedPackId and unreadable
    violation: none
    source: FR7.1
```

## Rules summary

| Group | Rules | What they decide |
|-------|-------|------------------|
| 1 Starting | BR1.1 to BR1.3 | seconds checked, one timer at a time, time left from an end moment |
| 2 Controls | BR2.1 to BR2.5 | pause, resume, stop (not counted), 5 more minutes, no timer |
| 3 Ending and finishing | BR3.1 to BR3.3 | soft end, ticks, a finish clears the timer |
| 4 Reload | BR4.1 to BR4.6 | read and check, restore running and paused, 12 hour wait, clock moves, when saved |
| 5 History | BR5.1 to BR5.7 | check and save a finish, double press, 30 days, 3000 records, read item by item, no counters |
| 6 Insights | BR6.1 to BR6.5 | window, four parts of the day, most finished time and pack, nothing more |
