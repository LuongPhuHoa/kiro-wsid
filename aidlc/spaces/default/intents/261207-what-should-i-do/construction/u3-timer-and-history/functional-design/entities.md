# Entities: u3-timer-and-history

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), components (`../../../inception/domain-design/components.md`), contracts (`../../../inception/contract-design/contract-summary.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and stories (`../../../inception/user-stories/stories.md`). Choices come from `functional-design-questions.md` (Q1 to Q3). Storage record names come from contract C1 (`active-session`, `completion-records`).

```yaml
entities:
  - name: ActiveSession
    owner: TimerSession
    description: The one timer that is running, paused or waiting at its end. It is saved so a reload keeps it. At most one exists at a time.
    attributes:
      - { name: id, type: text, required: true, unique: true, constraints: "generated when the timer starts, for example timer-<time>-<counter>" }
      - { name: actionId, type: text, required: true, references: Action, constraints: "opaque text, 1 to 64 characters; the action itself is owned by u2-core-logic" }
      - { name: actionName, type: text, required: false, max: 60, constraints: "copy of the action name so the timer can be shown after a reload without a lookup" }
      - { name: packId, type: text, required: false, constraints: "copy of the pack id of a starter action; empty for the person's own action; used when the finish is recorded after a reload" }
      - { name: openEnded, type: yes or no, required: true, constraints: "yes when the timer was started with 0 seconds and counts up" }
      - { name: state, type: choice, required: true, allowed: [running, paused, ended], constraints: "ended is used only by a countdown; a running open-ended timer is shown to callers as open-ended" }
      - { name: totalSeconds, type: whole number, required: true, min: 0, constraints: "countdown length including every added 5 minutes; 0 for an open-ended timer; the start request itself is limited to 14400 seconds (240 minutes), the added 5 minutes have no cap" }
      - { name: endsAt, type: instant, required: "countdown in state running", constraints: "the moment the countdown reaches zero; absent in other states" }
      - { name: secondsLeft, type: whole number, required: "countdown in state paused", min: 0, constraints: "time left at the moment of the pause" }
      - { name: elapsedSeconds, type: whole number, required: "open-ended timer", min: 0, default: 0, constraints: "time counted before the current run segment started" }
      - { name: runStartedAt, type: instant, required: "open-ended timer in state running", constraints: "start of the current run segment" }
      - { name: updatedAt, type: instant, required: true, constraints: "the last time the timer was started, paused, resumed, extended, or seen open (refreshed every 5 minutes while the page is open); used for the 12 hour wait" }
    constraints:
      - one saved record named active-session holds at most one ActiveSession
      - a countdown in state running has endsAt and no secondsLeft; a countdown in state paused has secondsLeft and no endsAt; a countdown in state ended has neither
      - an open-ended timer is never in state ended
    relationships:
      - { to: Action, cardinality: many-to-one-optional, direction: ActiveSession refers to an Action by id; the Action may be deleted while the timer runs and the timer keeps working }
  - name: CompletionRecord
    owner: CompletionHistory
    description: One finished action. Only the time and the pack are kept, nothing about how long it took and nothing that counts a streak.
    attributes:
      - { name: id, type: text, required: true, unique: true, constraints: "generated when the finish is saved, for example done-<time>-<counter>" }
      - { name: finishedAt, type: instant, required: true, constraints: "an ISO 8601 instant; the moment the person pressed Done" }
      - { name: packId, type: text, required: false, max: 64, constraints: "lowercase letters, digits and hyphens; empty or absent for the person's own action" }
    relationships:
      - { to: Pack, cardinality: many-to-one-optional, direction: CompletionRecord refers to a starter Pack by id; the Pack is owned by u2-core-logic and is not looked up here }
  - name: CompletionRecordsRecord
    owner: CompletionHistory
    description: The one saved record named completion-records. It holds the finishes of the last 30 days, oldest first.
    attributes:
      - { name: records, type: list of CompletionRecord, required: true }
    constraints:
      - every item passes the record rules before it is used; an item that does not is dropped and the rest are kept
      - records older than 30 days are removed and never returned
      - at most 3000 records are kept; the oldest are dropped first
  - name: InsightsSummary
    owner: CompletionHistory
    description: Derived from the records at the moment it is asked for. It is never saved.
    attributes:
      - { name: hasData, type: yes or no, required: true }
      - { name: mostFinishedTimeOfDay, type: choice, required: false, allowed: [morning, afternoon, evening, night], constraints: "present only when hasData is yes" }
      - { name: mostFinishedPackId, type: text, required: false, constraints: "a pack id, or the fixed value my-actions for the group of the person's own actions; present only when hasData is yes" }
    constraints:
      - no count, streak, score or comparison is part of the summary
```

## Summary

- ActiveSession is the saved timer. It stores a moment (`endsAt`) rather than a counter, so the time left is always computed from the clock and a reload loses nothing.
- CompletionRecord is the only saved fact about a finish: when, and from which pack. Own actions have no pack and are grouped as "My actions" when insights are computed.
- InsightsSummary is derived and never saved. Two facts and a flag, nothing else.
- Two records are saved, each owned by one component: `active-session` by TimerSession and `completion-records` by CompletionHistory (contract C1).
