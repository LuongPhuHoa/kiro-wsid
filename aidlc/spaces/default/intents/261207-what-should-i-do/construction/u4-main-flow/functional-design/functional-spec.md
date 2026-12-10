# Functional Spec: u4-main-flow

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), story map (`../../../inception/units-generation/unit-of-work-story-map.md`), stories (`../../../inception/user-stories/stories.md`), requirements (`../../../inception/requirements-analysis/requirements.md`), components (`../../../inception/domain-design/components.md`) and contract summary (`../../../inception/contract-design/contract-summary.md`). Screens and interaction details come from the refined mockups (`../../../inception/refined-mockups/mockups.md` and `interaction-spec.md`). Choices come from `functional-design-questions.md` (Q1). This is a `ui` Unit with no entities or rules of its own: it keeps no saved data (the logic Units u2-core-logic and u3-timer-and-history keep it), so this file is the source of truth for the screens, the steps, the ordered behaviour and the focus rules. The components that build the screens are in `frontend-components.md`.

Stories this Unit implements (the other half of each shared story is built by the Unit named on its row in the story map): US1.1, US1.2, US1.3, US2.1, US2.2, US2.3, US2.4, US2.5, US3.1, US4.1, US4.2, US4.3, US4.4, US4.5, US5.1, US5.2, US6.1, US6.2 and US6.3.

## Scope

u4-main-flow builds the app frame (AppShell, top bar, theme switch, the polite announcer, focus moves, view mounting for the other Units) and the four steps of the main screen: Context, Suggestion, Timer and Done. It never keeps data of its own across a reload: choices come from `preferences/get`, the timer from `timer/get`, and finishes go to `history/record`. It does not build the Starter packs, My actions or Insights views (u5-packs-and-my-actions and u6-insights mount them through the frame). Build order inside the Unit: the Context step, then the Suggestion step, then the Timer step, then the Done step, then the top bar and theme. [story map: Implementation Order]

## Channel use

Every call goes over the shared message channel (contracts C2 and C3, owned by u1-foundation). Failures arrive as thrown errors the screen catches (contract summary: Error and Retry Behaviour).

| Topic | Used for | Failure the screen handles |
|-------|----------|----------------------------|
| `preferences/get` | the last choices, pack switches, theme and still setting at start-up | none thrown; `unreadable` lists a record that could not be read |
| `preferences/set` | each choice of time, energy or mode, the theme override and the still setting | StorageFullError: a plain note, the choice stays shown for this visit; RangeError is a bug and shows the same note |
| `suggestion/request` | the first suggestion for the chosen context | NoFitError with `reason` `time-missing`, `all-packs-off` or `no-match` |
| `suggestion/next` | Try another, with or without a reason chip | NoFitError as above |
| `timer/get` | once at start-up, to restore a saved timer and start the ticks | none thrown; `unreadable` may name `active-session` |
| `timer/start`, `timer/control` | Start, Pause, Resume, Stop and 5 more minutes | StorageFullError: a plain note, the screen stays where it was; NoActiveSessionError: the screen returns to the Context step |
| `timer/state`, `timer/tick` (notices) | redraw the ring and the buttons; announce pause, resume and end | none |
| `history/record` | Done | StorageFullError: a plain note, the Done step is still shown (the finish was not saved) |
| `library/personal-action/changed` (notice) | the action on screen was deleted (AC7.1.3) | none |

## State Machine: main screen steps

```mermaid
stateDiagram-v2
    [*] --> Context
    Context --> Suggestion: Show me one thing (a time is chosen)
    Suggestion --> Suggestion: Try another, a reason chip, or the action was deleted
    Suggestion --> Timer: Start
    Suggestion --> Done: Done
    Suggestion --> Context: Change context, or no action fits
    Timer --> Suggestion: Stop (the same action)
    Timer --> Context: Stop after a reload (the card is not kept)
    Timer --> Done: Done
    Done --> Suggestion: Another one
    Done --> Context: Rest
    [*] --> Timer: a saved timer is restored
```

<!-- Text fallback: The main screen starts at Context, or at Timer when a saved timer is restored after a reload. Context goes to Suggestion. Suggestion repeats on Try another and reaches Timer on Start, Done on Done, and Context on Change context. Timer goes back to Suggestion on Stop (to Context after a reload), and to Done on Done. Done goes to Suggestion on Another one and to Context on Rest. -->

| Step | Heading (h1) | What it shows | Moves on when |
|------|--------------|---------------|---------------|
| Context | the question "How much time and energy do you have right now?" | three rows of choice chips (Time, Energy, Mode) and the main button | the main button is pressed with a time chosen |
| Suggestion | the action name | the action card, the optional reasons row, the chosen context with Change | Start, Done, Change context, Try another |
| Timer | the action name | the ring with the time, the still control, Pause or Resume, Done and Stop; at the end Done and 5 more minutes | Stop, Done |
| Done | "Nicely done." | one quiet line, Another one and Rest | Another one, Rest |

The step is kept in memory only. The top bar views (Starter packs, My actions, Insights) leave the step as it is: the person returns to the same step, and a timer keeps running meanwhile because it belongs to u3-timer-and-history.

## Workflows

### W1 Open the app

1. The frame mounts and moves focus to the heading of the first view.
2. The screen asks `preferences/get` and `timer/get`. The theme override and the still setting are applied at once (W9, W10).
3. When `timer/get` says `active`, the Timer step is shown for it (W6, step 5); otherwise the Context step is shown with the saved choices: a first visit has no time chosen, Energy Medium and Mode Change of pace preselected, and no sign-up is asked for. [AC1.3.1, AC1.3.2]
4. When either reply names an unreadable record, one plain note above the rows says that saved data could not be read and that starter packs are used and nothing is selected. It is shown once and the visit goes on. [AC1.3.3]
5. The heading arrives line by line over about 1.1 seconds, then the rows and the button fade up 12 pixels; nothing else animates on load (still when motion is reduced). [interaction-spec: Load and entrance]

### W2 Choose the context

1. Each row is one radio group with labelled chips. The arrow keys move within a row and Tab moves to the next row; the chosen chip also shows a check mark. [AC1.2.3]
2. A choice is shown at once and sent with `preferences/set`. A failure leaves the choice shown and adds the plain note of W11.
3. The Time row offers 5 minutes, 15 minutes, 30 minutes, 1 hour and Open. The Energy row offers Low, Medium and High. The Mode row offers Focus, Unwind, Bored and Change of pace (labels follow the mockups). [AC1.1.1, AC1.2.1, AC1.2.2]
4. The main button reads "Show me one thing". With no time chosen it is quiet but still focusable and reads "Choose a time first" to assistive technology; pressing it shows a kind note under the button and keeps every choice. [AC1.1.3]

### W3 Ask for a suggestion

1. With a time chosen the main button sends `suggestion/request` with the time, energy and mode, exactly as chosen, so the action that comes back has a duration that fits the chosen time (a 15 minute choice gets an action of 15 minutes or less; the matching is done by u2-core-logic and this Unit never changes the time). [AC1.1.2] The kind filter and the pack switches are not sent; u2-core-logic reads them itself.
2. A reply shows the Suggestion step with exactly one card: the action name as the heading, the reason, and the duration ("About 15 min"), with Start, Try another and Done. [AC2.1.1] With the choices remembered, a visit needs one tap on the main button. [AC2.1.2]
3. The reply's `fit` decides the quiet line under the reason: `exact` shows none; `only-fit` shows "This is the only fit right now."; `closest-fit` shows what was loosened from `relaxed` (for example "Nothing fit exactly, so mode was loosened.") with Change context. [AC2.2.3, AC2.3.1, AC2.3.2]
4. A NoFitError replaces the card with a kind message that matches its `reason` and keeps every choice: `no-match` offers Change context; `all-packs-off` offers a link to turn a pack on in Starter packs; `time-missing` returns to the Context step with the note of W2 step 4. [AC2.3.3, AC3.1.1]
5. Which action is picked, the random choice, the closest-fit order, the first-visit starter packs and the catalogue sizes belong to u2-core-logic; this Unit shows the reply as it comes. [AC2.2.1, AC3.1.2, AC3.1.3]
6. The new card enters with a quick fade and a 12 pixel rise (still when motion is reduced), focus moves to its Start button, and one polite announcement says "New suggestion: <name>". [AC2.1.3]

### W4 Try another and the reasons row (Q1)

1. Try another sends `suggestion/next` with no reason. The card is replaced with a soft transition, focus moves to the new card's Start button, and no count is shown at any time. [AC2.4.1, AC2.5.1, AC2.5.3]
2. After a Try another press the new card shows an optional row of reasons about the card that was just replaced: too tired, not in the mood, not possible now, and Skip. [AC2.4.2]
3. A reason chip sends `suggestion/next` with that reason at once and replaces the card again with a suggestion that takes the reason into account. The row is not shown again after a reason press, only after the next Try another press. [Q1 A]
4. Skip, or doing nothing, closes nothing that blocks anything: no message is shown, and Start, Try another and Done stay available. [AC2.4.3]
5. When every matching action has been shown, the next Try another simply shows a new one; the cycle restarts silently in u2-core-logic. [AC2.5.2]

### W5 Start, pause, resume and stop

1. Start sends `timer/start` with the action id, the action name, the pack id and the seconds: the action's minutes times 60 for a time of 5 minutes to 1 hour, and 0 when the chosen time is Open, so the timer counts up. [AC4.1.1, AC4.4.1]
2. The Timer step shows the action name, the ring and the time left (or the time counted up), driven by `timer/tick` and `timer/state`. [AC4.1.2]
3. Pause sends `timer/control` with `pause`; the button reads Resume, the word "paused" sits under the time and the ring is still. Resume continues from the time left. An open-ended timer can be paused and resumed in the same way. [AC4.2.1, AC4.2.2, AC4.4.3]
4. Stop sends `stop` and returns to the Suggestion step for the same action; the action is not counted as done. [AC4.2.3]
5. The timer announces only when it is paused, resumed or ended, never every second. [AC4.1.3]

### W6 The end, 5 more minutes and a reload

1. When a countdown reaches zero the ring shows 00:00 with "Time is up.", and Done and "5 more minutes" are offered. No sound plays and the message is soft. [AC4.3.1]
2. "5 more minutes" sends `extend` and a new 5 minutes start; it can be pressed as often as the person likes. [AC4.3.2]
3. Done on the end message goes to the Done step (W7). [AC4.3.3]
4. An open-ended timer has no end; Done is available at any time and goes to the Done step. [AC4.4.2]
5. After a reload the first `timer/get` decides: running continues with the time left, paused stays paused with the time left, and a countdown whose end passed while the page was closed is shown as ended with the end message of step 1. [AC4.5.1, AC4.5.2, AC4.5.3] The card of the Suggestion step is not kept across a reload, so a Stop after a reload returns to the Context step with the saved choices.

### W7 Done

1. Done (from the Suggestion card, a running or paused timer, or the end message) sends `history/record` with the time of the press and the pack id of the action (none for the person's own action). The record also closes any timer, so a timer running at that moment stops. [AC5.1.1, AC5.1.3]
2. The Done step appears with a short warm heading and one quiet line, no streak, score or counter, and focus on Another one. [AC5.1.2, AC5.2.3]
3. A second press within a moment is the same finish; the Done step is simply shown (the history rule of u3-timer-and-history).
4. Another one asks for a new suggestion for the same context (W3). Rest returns to the Context step with the saved choices. [AC5.2.1, AC5.2.2]

### W8 Top bar and views

1. The top bar shows the app name, the theme switch, and links to Starter packs, Insights and My actions. Each other Unit sets its link and mounts its view through the frame, and every view sets its h1 and moves focus on arrival (contract C4). [story map: US6.1, US6.2]
2. The links use a path in the address (`#/packs`, `#/insights`, `#/my-actions`); the browser's Back returns to the main screen. [assumption]
3. When the action on the card is deleted in My actions and the person returns, the card is replaced with a new suggestion for the same context. [AC7.1.3, shared with u5-packs-and-my-actions]

### W9 Light and dark

1. The look follows the device's light or dark setting. [AC6.1.1, AC6.1.2]
2. The theme switch in the top bar overrides it (device, light, dark), takes effect at once and is saved with `preferences/set`. It is never driven by scrolling. [interaction-spec: ThemeSwitch]
3. Contrast meets WCAG 2.1 AA in both looks; a state is never shown by colour alone. [AC6.1.3]
4. The palette, type and tokens are the ones u1-foundation dealt with the design-taste-frontend skill; the frontend of this Unit is designed and built with that skill and passes its checks. [AC6.2.1, AC6.2.2, AC6.2.3]

### W10 Calm motion

1. While the timer runs, the ring breathes slowly and light ambient movement is in the background. [AC6.3.1]
2. When the device asks for reduced motion, the ring, transitions and ambient movement are still, and every function still works. [AC6.3.2, AC6.3.3]
3. The round still control freezes the breathing and the ambient movement, is always shown in the corner of the timer card, is saved with `preferences/set` as the still setting, and is named "Stop the gentle movement".

### W11 Focus, announcements and notes

| Moment | Focus lands on | Polite announcement |
|--------|----------------|---------------------|
| open the app | the first time chip, or the chosen chip of the Time row when there is one | none |
| a suggestion appears or is replaced | the card's Start button | "New suggestion: <name>" |
| Start | the Pause button | none |
| Pause, Resume | the same button, now relabelled | "Paused", "Resumed" |
| the time ends | Done | "Time is up" |
| Stop | the Start button of the card (the first time chip after a reload) | none |
| Done | Another one | none |
| Rest, Change context | the first time chip | none |

Plain notes (saved data unreadable, a choice that could not be saved, a timer that could not start, a finish that could not be saved) are one short sentence above the affected rows, are read once by assistive technology, and never block the next action. The wording is written in Code Generation in the calm voice of the mockups.

## Derived View: Rules Summary

This Unit owns no business rules of its own. The rules it relies on are those of u2-core-logic (matching, closest fit, no repeat, rerolls, packs) and u3-timer-and-history (timer, reload, finish, history); the table lists where each shared story is decided.

| Story | Decided by this Unit | Decided by another Unit |
|-------|----------------------|-------------------------|
| US1.3, US2.x, US3.1 | what is shown and in what order | the pick and the saved choices: u2-core-logic |
| US4.x, US5.1 | the ring, buttons and messages | the timer and the saved finish: u3-timer-and-history |
| US6.1, US6.2 | the switch, the layout, the use of the tokens | the tokens: u1-foundation |

## Error Handling

| Condition | What the person sees | What is left behind |
|-----------|----------------------|---------------------|
| Saved choices unreadable | one plain note above the rows; starter packs; nothing selected | the app keeps working |
| A choice cannot be saved | the choice stays selected with a plain note | the choice is not remembered next visit |
| No action fits | a kind message with Change context (or a link to turn a pack on) | every choice kept |
| The timer cannot start or change | a plain note on the step the person was on | the timer as it was |
| A finish cannot be saved | the Done step is shown with a plain note | no record is kept |
| A control arrives with no timer | the Context step | nothing |

## Corner Conditions

Swept against the corner checklist for a single-user, local-only screen set (identity, network and tenant rows do not apply).

- Empty and first run: a first visit has no time chosen and starts on the Context step. An empty state of every screen has its own kind message.
- Double submit: Start, Done and Try another pressed twice do not create a second timer or finish; the lower Units ignore the repeat (BR1.2 of u3, BR5.3 of u3), and the screen disables the pressed button for the moment its reply takes.
- Late replies: only the reply to the latest request is shown; an older reply that arrives last is dropped.
- Text: action names and reasons are shown as text, never as markup. Long names wrap and never break the layout.
- Screens and accessibility: loading, empty and error are three different views. Every function works with the keyboard alone; status is never shown by colour alone; targets are 44 pixels on a phone; layouts for 320 to 639, 640 to 1023 and 1024 and wider.
- Time: the screen shows the numbers it is sent; it does not keep its own clock for the ring.
- Another tab: two tabs share the saved data; the screen does not follow changes made in the other tab until it is opened again. [assumption]

## Assumptions & Open Questions

- The Back button and the top bar links use a path in the address (`#/packs`, `#/insights`, `#/my-actions`). [assumption]
- The suggestion card is kept in memory only. After a reload, Stop returns to the Context step instead of the card, because only the action name and pack id are saved with the timer. [assumption]
- Which one moment the design skill's "dealt moment" becomes is decided in Code Generation; the completion moment (US5.1) is the natural candidate. [assumption: refined mockups]
- On a phone the three links in the top bar stay visible as small links that wrap onto a second line. [assumption]
- The exact words of every note and message are written in Code Generation in the voice of the mockups. [assumption]
- Q1 (what a reason chip does): replace the card at once with a suggestion that takes the reason into account. [Q1]
