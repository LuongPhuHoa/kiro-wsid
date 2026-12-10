# Frontend Components: u4-main-flow

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), story map (`../../../inception/units-generation/unit-of-work-story-map.md`), stories (`../../../inception/user-stories/stories.md`), requirements (`../../../inception/requirements-analysis/requirements.md`), components (`../../../inception/domain-design/components.md`) and contract summary (`../../../inception/contract-design/contract-summary.md`, contracts C2, C3 and C4). The screens, states and motion rules come from the refined mockups (`../../../inception/refined-mockups/mockups.md`, `interaction-spec.md` and `design-system-mapping.md`). The ordered behaviour is in `functional-spec.md`. This file names the components, what each holds and which message it uses. It is technology-agnostic in its shape: names and responsibilities, not code.

## Component hierarchy

```mermaid
graph TD
  AppShell --> TopBar
  AppShell --> LiveAnnouncer
  AppShell --> FocusManager
  AppShell --> MainView
  TopBar --> ThemeSwitch
  TopBar --> TopBarLink
  MainView --> ContextStep
  MainView --> SuggestionStep
  MainView --> TimerStep
  MainView --> DoneStep
  ContextStep --> ChoiceChipGroup
  ContextStep --> PrimaryButton
  ContextStep --> StatusNote
  SuggestionStep --> ActionCard
  SuggestionStep --> ReasonsRow
  SuggestionStep --> ContextSummary
  ActionCard --> PrimaryButton
  ActionCard --> SecondaryButton
  ActionCard --> KindNote
  TimerStep --> TimerRing
  TimerStep --> StillControl
  TimerStep --> PrimaryButton
  TimerStep --> SecondaryButton
  DoneStep --> PrimaryButton
  DoneStep --> SecondaryButton
```

<!-- Text fallback: AppShell holds the top bar (theme switch and links), the polite announcer, the focus manager and the main view. The main view shows one of four steps. Context uses choice chips, the main button and a status note. Suggestion uses the action card (with buttons and a kind note), the reasons row and the context summary. Timer uses the ring, the still control and buttons. Done uses two buttons. -->

## Components

| Component | Kind | What it holds (props and state) | Sends or reads |
|-----------|------|--------------------------------|----------------|
| AppShell | frame | the current step; the saved choices; the action on screen (memory only); the last reply; the unreadable note shown flag | all topics in `functional-spec.md`; provides mountView, setTopBarLink, moveFocus and announce (contract C4) |
| TopBar | frame | the app name, the links registered through `setTopBarLink` | none |
| ThemeSwitch | input | `themeOverride` (device, light, dark) | `preferences/set` with key `themeOverride` |
| LiveAnnouncer | frame | one polite live region; the text to announce | none |
| FocusManager | frame | the target to focus after a step or view changes | none |
| ChoiceChipGroup | shared control | `label`, `options`, `value`; a radio group with arrow-key movement and a check mark | the parent sends `preferences/set` |
| PrimaryButton, SecondaryButton | shared controls | `label`, `onPress`, `busy` (disabled for the moment a reply takes), `quiet` (the disabled-until-time look that stays focusable) | none |
| KindNote | shared control | one short sentence and an optional action | none |
| SwitchControl | shared control (used by u5-packs-and-my-actions) | `label`, `on`, `onChange`; a switch role | none |
| ContextStep | step | the three rows and the main button; the kind note for a missing time | `preferences/set`, `suggestion/request` |
| ActionCard | display | `name`, `reason`, `durationMinutes`, `fit`, `relaxed`; Start, Try another, Done | `timer/start`, `suggestion/next`, `history/record` |
| ReasonsRow | input | three reason chips and Skip; shown only after a Try another press | `suggestion/next` with the reason |
| ContextSummary | display | the chosen time, energy and mode, with Change | none |
| StatusNote | feedback | a plain note above the rows (unreadable data, a choice that was not saved) | none |
| TimerStep | step | the action name; the timer state from `timer/state` and `timer/tick` | `timer/control`, `history/record` |
| TimerRing | feedback | `state` (running, paused, ended, open-ended), `secondsLeft` or `elapsedSeconds`, `frozen`; role timer | none |
| StillControl | input | `stillMotion`; named "Stop the gentle movement" | `preferences/set` with key `stillMotion` |
| DoneStep | step | the warm heading and one quiet line; Another one and Rest | `suggestion/request`, none for Rest |

## State and data flow

- One owner: AppShell holds the step and the action on screen. Steps receive what to show and report what the person pressed; they never call one another.
- Saved choices are read once at start-up (`preferences/get`) and written one change at a time (`preferences/set`). The screen shows a choice at once and does not wait for the reply.
- The ring shows the numbers of the last `timer/tick` or `timer/state`. The screen keeps no clock of its own.
- A request that is answered after a newer one is dropped; only the newest reply changes the card.
- Notices (`timer/state`, `timer/tick`, `library/personal-action/changed`) are subscribed to when the main view mounts and released when it is removed.

## Interaction flows

| Flow | Steps |
|------|-------|
| First suggestion | choose a time (energy and mode already set) → main button → card with Start focused |
| Another | Try another → new card, Start focused → optional reasons row → a reason chip replaces the card again (Q1) or the row is ignored |
| Run a timer | Start → ring, Pause focused → Pause or Resume → Stop (back to the card) or Done (to the Done step) |
| End | ring at 00:00 and "Time is up." → Done or 5 more minutes (as often as wanted) |
| Reload | open the app → saved timer shown running, paused or ended; no saved timer shows the Context step |
| Finish | Done → quiet message, Another one focused → Another one (new card, same context) or Rest (Context step) |

## Form validation

The screen has no free-text form. The only rule is the main button: with no time chosen it is quiet but focusable, reads "Choose a time first", and on press shows a kind note and keeps every choice (AC1.1.3). Validation of personal action fields belongs to u5-packs-and-my-actions.

## Integration points

| With | Through | What this Unit relies on |
|------|---------|--------------------------|
| u1-foundation | the shared contracts folder, the design tokens and base styles, the storage helper's `unreadable` names | tokens for colour, type, radius and motion; the message channel |
| u2-core-logic | contract C2 plus its additions | `suggestion/request`, `suggestion/next`, `preferences/get`, `preferences/set`, `library/personal-action/changed` |
| u3-timer-and-history | contract C3 plus its additions | `timer/get`, `timer/start`, `timer/control`, `timer/state`, `timer/tick`, `history/record` |
| u5-packs-and-my-actions, u6-insights | contract C4 | mountView, setTopBarLink, moveFocus, announce, and the shared controls ChoiceChipGroup, SwitchControl, PrimaryButton, SecondaryButton and KindNote |

## Test hooks and accessibility

- Every interactive element carries a `data-testid` (for example `time-chip-15`, `main-button`, `start-button`, `try-another-button`, `done-button`, `pause-button`, `stop-button`, `extend-button`, `still-control`, `another-one-button`, `rest-button`, `theme-switch`) so component and end-to-end tests can reach it.
- Landmarks are header and main; each step has one h1; the card is a region labelled by its heading; the timer has role timer and announces only on pause, resume and end.
- Contrast meets WCAG 2.1 AA in light and dark; the chosen chip and every state also use a mark, not colour alone; tap targets are 44 pixels on a phone; reduced motion stops the ring, the transitions and the ambient movement without removing any function.

## Assumptions & Open Questions

- Component names follow the interaction spec and the contract; the folder layout is decided in Code Generation. [assumption]
- The ring is drawn with an element the design skill allows and moves only by transform and opacity; the exact drawing is decided in Code Generation. [assumption]
