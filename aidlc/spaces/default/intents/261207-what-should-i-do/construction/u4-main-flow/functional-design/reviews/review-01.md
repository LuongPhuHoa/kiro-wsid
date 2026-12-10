## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-08T15:26:37Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u4-main-flow/functional-design/functional-spec.md > W7 Done step 1 and Error Handling row "A finish cannot be saved" | When `history/record` fails with StorageFullError, the spec still shows the Done step. W7 says the record is what closes a running timer, so the timer may still be running behind the Done step. Nothing says whether the screen then sends `timer/control` with `stop`. The ring and the "Time is up" announcement could then continue, and a reload would restore the Timer step. This conflicts with AC5.1.3 (Done stops the timer). | State what the screen does with the timer when the finish cannot be saved. For example, send `stop` and show the Done step with the note, or stay on the Timer step with the note. Add the choice to the error table. | New |
| R-02 | Minor | functional-spec.md > W11 table (focus and announcements) | The table has no row for "5 more minutes". The pressed button disappears when the new countdown starts, so focus is lost, and nothing says what is announced. There is also no row for a NoFitError message that replaces the card, or for a return from a top bar view. AC2.5.3 and AC4.3.2 depend on focus staying on a control. | Add rows naming where focus lands and what is announced after "5 more minutes", after a NoFitError message (and its Change context action), and after a return from another view. | New |
| R-03 | Minor | functional-spec.md > State Machine and Channel use (`timer/state`, `timer/tick`) | The step machine shows only button-driven moves. It does not say how a `timer/state` notice changes the step. Examples are an `ended` notice while the person is in another view, a `stopped` notice after Done, and a change made in another tab. The Corner Conditions say the screen does not follow other-tab changes, but the notices are subscribed to. | Add a short rule for notice-driven moves. For example, `ended` shows the end message on the Timer step, and a notice that matches the current step is ignored. | New |
| R-04 | Minor | functional-spec.md > W1 step 3 against stories.md AC1.3.2 | AC1.3.2 says nothing is selected on a first visit. The spec preselects Energy Medium and Mode Change of pace. The mockups and `PreferencesReply` (energy and mode are not optional) support this, but the spec marks AC1.3.2 as OK with no note of the deviation. | Record the deviation as an assumption in Assumptions & Open Questions, citing the mockups decision. Keep time unselected. | New |
| R-05 | Minor | functional-spec.md > W3 step 1 against AC2.3.1 | The spec says a 15 minute choice returns an action of 15 minutes or less. Closest fit may add up to 5 minutes to the time (AC2.3.1), and the `closest-fit` reply with `relaxed` containing `time` covers that case. | Word step 1 as "15 minutes or less unless the reply is `closest-fit` with `time` relaxed". Show the longer duration on the card. | New |
| R-06 | Minor | functional-spec.md > W6 step 5 and State Machine (Timer to Context after a reload) against AC4.2.3 | AC4.2.3 says Stop returns to the action card. After a reload the spec returns to Context instead, because the card is not kept. This is flagged as an assumption, but the card could be rebuilt from `actionName` and `packId` in `timer/get`. Duration, reason and fit are not returned, so a real card cannot be rebuilt. | Keep the assumption. Tell the person at the gate that this is a deliberate departure from AC4.2.3, and note that u3 could return the reason later if wanted. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability check (manual) | Every AC of the Unit's 19 stories is in `upstream_ids` and `coverage`. The `N/A` rows (AC2.2.1, AC2.2.2, AC3.1.2, AC3.1.3) hand off to u2-core-logic, which is on the US2.2, US3.1 rows of the story map. | Valid. |
| channel check against src/contracts/messages.ts | `suggestion/request`, `suggestion/next` (`reasonChip`), `preferences/get` and `preferences/set` (keys `time`, `energy`, `mode`, `themeOverride`, `stillMotion`), `timer/get`, `timer/start` (`seconds` 0 for open-ended, `actionName`, `packId`), `timer/control`, `history/record` (`finishedAt`, `packId`) and the notices all exist with the named shapes. | Consistent. The `reason` values `time-missing`, `all-packs-off` and `no-match` of NoFitError are not in messages.ts. They come from the u2 error classes, so I could not check them. |

### Summary

Q1 is applied exactly. A reason chip sends `suggestion/next` with the reason and replaces the card at once, and the row returns only after the next Try another. The workflows, the step machine, the focus table and the mockups agree. One Major gap remains: what happens to a running timer when the finish cannot be saved. The other findings are Minor.
