# Contract Summary: What Should I Do

Upstream inputs: unit-of-work and unit-of-work-dependency (`../units-generation/`), components (`../domain-design/components.md`) and requirements (`../requirements-analysis/requirements.md`). Choices come from `contract-design-questions.md`.

There is no public or outside API: everything runs in the person's browser. [Q1] All contracts are between Units inside the one web app. Units talk through a message channel, which replaces the direct in-process calls of Domain Design ADR-003 (this stage records that change; the component catalogue and the Units are unchanged). [Q2] [Q5] All contracts live in one shared contracts folder owned by u1-foundation. [Q3] Failures cross a boundary as thrown errors that the caller catches. [Q4]

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---------------|----------|-----------|-------|
| C1 | u1-foundation (storage helper) | u2-core-logic, u3-timer-and-history | shared schema (named records) | u1-foundation |
| C2 | u2-core-logic (Recommender, Preferences, ActionLibrary) | u4-main-flow, u5-packs-and-my-actions | message channel (request and reply) | u1-foundation |
| C3 | u3-timer-and-history (TimerSession, CompletionHistory) | u4-main-flow, u6-insights | message channel (request, reply and notice) | u1-foundation |
| C4 | u4-main-flow (app frame and shared controls) | u5-packs-and-my-actions, u6-insights | shared schema (view mounting) | u1-foundation |

## C1 Storage helper (shared schema)

```yaml shared-schema
contract: storage-records
owner: u1-foundation
operations:
  - name: readRecord
    input: { name: string }
    output: { value: object, found: boolean }
    failure: UnreadableDataError
  - name: writeRecord
    input: { name: string, value: object }
    output: { saved: boolean }
    failure: StorageFullError
  - name: removeRecord
    input: { name: string }
    output: { removed: boolean }
record_names:
  - preferences
  - personal-actions
  - active-session
  - completion-records
rules:
  - each Unit reads and writes only the record names it owns
  - a value that cannot be read is reported as UnreadableDataError and never returned
```

## C2 Core logic channel (message channel)

```yaml asyncapi
asyncapi: 2.6.0
info:
  title: Core logic channel
  version: 1.0.0
channels:
  suggestion/request:
    description: Ask for one action that fits the chosen context
    publish:
      message:
        payload:
          type: object
          required: [time, energy, mode]
          properties:
            time: { type: string, enum: [5, 15, 30, 60, open] }
            energy: { type: string, enum: [low, medium, high] }
            mode: { type: string, enum: [focus, unwind, bored, change-of-pace] }
            kind: { type: string, enum: [all, eat, watch, play] }
  suggestion/reply:
    subscribe:
      message:
        payload:
          type: object
          required: [action, fit]
          properties:
            action: { type: object, properties: { id: {type: string}, name: {type: string}, durationMinutes: {type: integer}, reason: {type: string}, packId: {type: string} } }
            fit: { type: string, enum: [exact, only-fit, closest-fit] }
            relaxed: { type: array, items: { type: string, enum: [mode, energy, time] } }
  suggestion/next:
    description: Ask for another action; rerolls never run out
    publish:
      message:
        payload: { type: object, properties: { reasonChip: { type: string, enum: [too-tired, not-in-the-mood, not-possible-now] } } }
  preferences/get:
    publish: { message: { payload: { type: object } } }
  preferences/changed:
    description: Notice sent when choices, pack switches, kind filter or theme change
    subscribe:
      message:
        payload: { type: object, properties: { key: { type: string } } }
  library/personal-action/save:
    publish:
      message:
        payload: { type: object, required: [name, durationMinutes, energy], properties: { name: {type: string, minLength: 1}, durationMinutes: {type: integer, minimum: 1}, energy: {type: string, enum: [low, medium, high]}, modes: {type: array, items: {type: string}} } }
errors:
  - NoFitError: no action fits even after relaxing mode, energy and time
  - UnreadableDataError: saved data cannot be read; the caller falls back to defaults
  - InvalidActionError: a personal action has no name or a duration of zero
```

Notes: closest fit is a normal reply (`fit: closest-fit`), not an error; `NoFitError` is raised only when nothing fits after relaxing. A reroll in the same cycle never repeats the last action when more than one fits. [US2.2] [US2.3]

## C3 Timer and history channel (message channel)

```yaml asyncapi
asyncapi: 2.6.0
info:
  title: Timer and history channel
  version: 1.0.0
channels:
  timer/start:
    publish:
      message:
        payload: { type: object, required: [actionId, seconds], properties: { actionId: {type: string}, seconds: {type: integer, description: "0 means open-ended"} } }
  timer/control:
    publish:
      message:
        payload: { type: object, required: [command], properties: { command: { type: string, enum: [pause, resume, stop, extend] } } }
  timer/state:
    description: Notice sent on start, pause, resume, stop, end and after a reload
    subscribe:
      message:
        payload: { type: object, properties: { state: { type: string, enum: [running, paused, ended, open-ended, stopped] }, secondsLeft: {type: integer}, elapsedSeconds: {type: integer} } }
  history/record:
    description: Save a finished action
    publish:
      message:
        payload: { type: object, required: [finishedAt], properties: { finishedAt: {type: string, format: date-time}, packId: {type: string} } }
  insights/request:
    publish: { message: { payload: { type: object } } }
  insights/reply:
    subscribe:
      message:
        payload: { type: object, properties: { mostFinishedTimeOfDay: {type: string}, mostFinishedPackId: {type: string}, hasData: {type: boolean} } }
errors:
  - UnreadableDataError: a saved session or record cannot be read; the caller starts clean
  - NoActiveSessionError: a control command arrives with no session
```

Notes: records older than 30 days are removed by u3 and never returned. [FR7.1]

## C4 App frame and shared controls (shared schema)

```yaml shared-schema
contract: app-frame
owner: u1-foundation
provided_by: u4-main-flow
view_mounting:
  - mountView: { id: string, title: string, render: function }
  - setTopBarLink: { id: string, label: string }
  - moveFocus: { target: heading | first-control | named }
  - announce: { text: string, politeness: polite }
shared_controls:
  - ChoiceChipGroup
  - SwitchControl
  - PrimaryButton
  - SecondaryButton
  - KindNote
rules:
  - views never call one another; they mount through the frame
  - every view sets its h1 and moves focus on arrival
```

## Contract Ownership Rules

- All four specs live in one shared contracts folder owned by u1-foundation. [Q3]
- A breaking change to a contract is agreed with every consuming Unit before it is made. [Q3] [assumption]
- Added fields and added message topics are safe because consumers ignore what they do not know. [assumption]
- A message channel replaces direct calls (ADR-003); the call graph in the components catalogue is unchanged. [Q5]
- No version number is exposed to the person; contracts carry a version only inside the shared folder. [Q1] [assumption]

## Error and Retry Behaviour

- Errors are thrown across a boundary and caught by the caller, which shows the kind message from the mockups. [Q4]
- Nothing retries automatically; the person is offered the next step (Change context, Turn on a pack). [mockups]
- No timeouts apply, because all calls are in the same browser. [assumption]

## Open Questions

| Contract | Question | Blocks |
|----------|----------|--------|
| C2 | Is the message channel an in-page event bus or a tiny request and reply helper? Chosen in Functional Design | u2-core-logic, u4-main-flow |
| C3 | Does the channel deliver notices in order after a reload? Needed for the timer's ended state | u3-timer-and-history, u4-main-flow |

## Assumptions & Open Questions

- Because the channel replaces ADR-003 and Domain Design is already approved, ADR-003 in `decisions.md` is not edited; this summary is the record of the change. [Q5] [assumption]
