## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-08T14:36:52Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR4.5 (with BR4.1, BR4.2, entities.md ActiveSession.endsAt) | BR4.5 says any saved instant that lies more than 5 minutes after now is treated as not readable, and BR4.1 then drops the timer. A running countdown's endsAt is by design in the future: a 15 minute countdown has endsAt 15 minutes ahead. Followed literally, every reload of a running countdown longer than 5 minutes reports active-session as unreadable and starts clean, which breaks AC4.5.1 and contradicts BR4.2. | Limit the "more than 5 minutes after now" check to instants that must lie in the past (runStartedAt, updatedAt). Say that endsAt is checked only for being readable and not later than now plus totalSeconds plus a small allowance. Update W4 and the Corner Conditions line to match. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR1.1 and entities.md > ActiveSession (actionId, actionName, packId) | entities.md limits actionId to 1 to 64 characters, actionName to 60 and packId to lowercase letters, digits and hyphens. No rule checks these on timer/start; BR1.1 checks only seconds, and the failure column lists only the seconds RangeError. A bad packId saved with the timer would later make history/record fail with RangeError (BR5.2) after a reload, when the person presses Done. | Add a start rule that validates actionId, actionName (trim or cut at 60) and packId with the same shape as BR5.2, with a RangeError naming the field and nothing saved. Add it to the Message Handling and Error Handling tables. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR4.4 and BR4.6 | For a running open-ended timer the 12 hour wait counts from updatedAt, which is written only on start, pause or resume. An open-ended timer the person has kept running and in view for more than 12 hours is dropped on the next reload, though nobody was away. That contradicts BR4.3 (time spent keeps counting) and AC4.5.1. Only the first 12 hours count if the person reloads once. | Count the wait for a running open-ended timer from a moment that moves (for example the last time the page was seen, or never drop a running open-ended timer by age). Record the decision and the saved field it needs in entities.md. | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR3.1, BR4.2, BR4.4, BR5.4, BR4.6 | Several writes happen with no caller to receive an error, and BR4.6 only says "a refused write throws StorageFullError, the change is not applied". Cases left open: (a) a countdown reaches zero on its own and the write of the ended state fails (applying nothing would leave a running timer at 0 forever); (b) timer/get restores ended and must save it (BR4.2); (c) timer/get removes a stale timer (BR4.4); (d) insights/request prunes records older than 30 days (BR5.4) while the Message Handling table says insights has no failure. | Say for each case what is kept in memory, whether the notice is sent, and what the caller sees. For example the end notice is sent from memory and the save is retried on the next change, and a failed save on a read path is ignored and not thrown. Add timer/get to the Message Handling failure column. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/functional-spec.md > Additions to the channel (unreadable field) vs contract-summary.md C3 errors | C3 and C1 say an unreadable record is raised as UnreadableDataError and the caller starts clean. This Unit instead catches it and returns an `unreadable` list in the reply. The addition is listed, but the spec does not say UnreadableDataError is no longer thrown across the C3 boundary, so a consumer built from C3 may wait for an error that never comes. | State in the additions table that u3 catches UnreadableDataError itself and reports it only through `unreadable`, and name u4-main-flow and u6-insights as consumers who must read that field. Also say that timer/get settles the C3 open question about notice order after a reload. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR5.3 and BR3.3 | A repeated finish within 2 seconds returns the existing id, but BR3.3 clears the timer only when a history/record "is accepted". It is not stated whether the repeat also clears a timer started in between, or sends a second stopped notice. | State that a repeated finish changes nothing, including the timer, or that it clears the timer. Pick one and say so in W3. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR2.1 and BR3.1 | Pause pressed in the second in which a countdown reaches zero stores secondsLeft 0 in the paused state. A later resume gives endsAt equal to now and ends at once. The state machine has no rule for pause with zero seconds left. | Say that a pause when the time left is 0 moves the timer to ended instead of paused. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u3-timer-and-history/functional-design/rules.md > BR4.5 with BR5.6 | A device clock corrected backward by more than 5 minutes makes saved updatedAt, runStartedAt and finishedAt values lie more than 5 minutes ahead. The timer then reads as unreadable, and history items are dropped and removed on the next finish write. The spec does not say this is accepted. | Add one line to the assumptions saying a large backward clock correction can cost the saved timer or recent records, and that this is accepted for a one-person local tool. | New |

> R-01 Reviewer note: BR4.5 now checks endsAt against the countdown length plus 5 minutes, and updatedAt, runStartedAt and finishedAt against 5 minutes after now. A running 240 minute countdown is accepted on reload. entities.md totalSeconds (extend adds 300 with no cap) agrees with the limit because it is measured against the saved totalSeconds.

> R-02 Reviewer note: BR1.1 now checks seconds, actionId (1 to 64), actionName (1 to 60 after trimming) and packId (shape of BR5.2). These limits match entities.md ActiveSession, and W1 step 2 and the Error Handling table repeat them.

> R-03 Reviewer note: BR4.4 counts the wait from the later of updatedAt and a running countdown's endsAt, and refreshes updatedAt every 5 minutes while the page is open. entities.md updatedAt, W1 step 5 and BR4.6 all state the refresh, and the refresh stays within the BR4.5 future limit.

> R-04 Reviewer note: BR4.6 separates writes the caller asked for (throw StorageFullError, change nothing) from clock-driven writes (end by clock, restore, stale removal, refresh, 30 day clean-up). For the second kind it keeps the in-memory result, reports with console.error and retries later. It explains why nothing is lost. The Message Handling and Error Handling tables agree.

> R-05 Reviewer note: functional-spec.md "Additions to the channel" now says UnreadableDataError is replaced by the `unreadable` field and answers the C3 notice-order question. One `timer/state` notice follows the first `timer/get` reply.

> R-06 Reviewer note: BR5.3, the BR5.3 logic line and W3 step 3 say a repeated finish within 2 seconds returns the existing id and leaves any timer started in between alone. BR3.3 describes the accepted-finish case.

> R-07 Reviewer note: BR2.1 lets a pause on an expired countdown end it (BR3.1) and return `ended`, so a paused timer never stores 0 seconds. This agrees with BR3.1, the state machine and W2 step 3.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability cross-check (manual) | PASS | Every BR1.1 to BR6.5 is a coverage target or listed under reverse in traceability.json. All 21 upstream ACs have a row. |
| contradiction sweep (manual) | PASS | The BR4.4 refresh, BR4.6, BR1.1 against entities.md, BR2.1 against BR3.1, and the Message Handling and Error Handling tables all agree. |

### Summary

All seven prior findings are fixed, and the revisions introduced no contradiction. The one remaining concern is a Minor edge case on a large backward clock correction. A developer could build this Unit without architectural guidance.
