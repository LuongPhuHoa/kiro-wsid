# Interaction Specification: What Should I Do

Upstream inputs: wireframes and user-flow (`../../ideation/rough-mockups/`), stories (`../user-stories/stories.md`), requirements (`../requirements-analysis/requirements.md`) and team-practices (`../practices-discovery/team-practices.md`). Format follows the component specification template. Mockups are in `mockups.md`.

Motion tokens come from the design skill: hover in 150 ms, hover out 120 ms, press 90 ms, ease-out only, no bounce, only transform, scale and opacity move. [Q4] [US6.3]

## ChoiceChipGroup (time, energy, mode)

| Field | Value |
|---|---|
| Component | ChoiceChipGroup |
| Description | One row of single-choice chips for time, energy or mode |
| Category | input |
| Stories | US1.1, US1.2, US1.3 |

States:

| State | Description | Trigger |
|---|---|---|
| default | No chip, or the preselected chip, is marked | load |
| hover | Chip steps toward the ink and lifts 1 px | pointer |
| focus | 2 px ring in the action colour, 2 px off the chip | keyboard |
| selected | Filled chip with the label in the ground colour | click or key |
| disabled | not used | |
| error | Not used: the main button explains a missing time | |

Props:

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | - | Row label (Time, Energy, Mode) |
| options | list | yes | - | The choices; time has 5 minutes, 15 minutes, 30 minutes, 1 hour and Open |
| value | option | no | none for time, Medium for energy, Change of pace for mode | The chosen option |

Responsive: desktop one line; phone wraps to several lines with 44 pixel chips. [Q6]

Accessibility: role radiogroup with labelled radios; arrow keys move within the row, Tab moves to the next row; the selected state is also shown by a check mark, not by colour alone. [US1.2 AC1.2.3]

## MainButton ("Show me one thing")

| Field | Value |
|---|---|
| Component | MainButton |
| Description | The one filled button of the context step |
| Category | action |
| Stories | US1.1, US2.1 |

States: default (filled, brown on cream), hover (fill steps 14 percent toward the ink and lifts 1 px), press (sinks 1 px and scales .985), focus (ring), disabled-until-time (looks quiet, still focusable; on press shows "Choose a time first" and keeps all choices). [US1.1 AC1.1.3]

Accessibility: a button; the disabled-until-time state uses `aria-disabled` and a visible reason, never a hidden one.

## ActionCard

| Field | Value |
|---|---|
| Component | ActionCard |
| Description | The single recommendation with reason, duration and three buttons |
| Category | display |
| Stories | US2.1 to US2.5, US5.1 |

States:

| State | Description | Trigger |
|---|---|---|
| default | Name, reason, duration, Start, Try another, Done | a suggestion is chosen |
| entering | Soft entrance on first load; a quick fade and 12 px rise on a new card | load or Try another |
| closest-fit | A quiet line says what was relaxed, with Change context | no exact match |
| only-fit | A quiet line says this is the only fit | one match |
| empty | A kind message replaces the card with Change context | no match after relaxing |
| error | A plain note above the card when saved data is unreadable | unreadable data |

Behaviour:

- Try another replaces the card with a soft transition; focus moves to the new card's Start button; no count is shown. [US2.4 AC2.4.1] [US2.5 AC2.5.3]
- The optional reasons row appears under the new card, speaks about the card just replaced, can be ignored, and never blocks anything. [US2.4 AC2.4.2, AC2.4.3]
- Hover on the card lifts it 2 px only if it is a link; the card itself is not a link, so it does not lift. [skill motion rules]

Accessibility: the action name is the h1; the card is a region labelled by it; changes are announced politely ("New suggestion: ...").

## TimerRing

| Field | Value |
|---|---|
| Component | TimerRing |
| Description | Countdown or count-up inside a slowly breathing ring |
| Category | feedback |
| Stories | US4.1 to US4.5, US6.3 |

States:

| State | Description | Trigger |
|---|---|---|
| running | Time left shown; ring breathes slowly | Start |
| paused | The word paused under the time; ring still | Pause |
| ended | 00:00 and "Time is up." with Done and 5 more minutes; no sound | countdown reaches zero |
| open-ended | Elapsed time counts up; ring still | open-ended time |
| resumed | After a reload, resumes with the time left | page opened |
| frozen | Breathing and ambient movement stopped by the still control | still control, or reduced motion |

Behaviour:

- The round "still" control sits in the corner of the timer card, is always shown, and freezes the breathing and the ambient movement; the choice is remembered on the device. [Q4]
- When the device asks for reduced motion, the ring and ambient movement start frozen and everything still works. [US6.3 AC6.3.2, AC6.3.3]
- Done while running stops the timer and shows the completion. [US5.1 AC5.1.3]
- Stop returns to the action card and does not count the action. [US4.2 AC4.2.3]

Accessibility: role timer; announces only on pause, resume and end, never every second [US4.1 AC4.1.3]; the still control has a clear name ("Stop the gentle movement").

## StepNavigation (Completion and Rest)

| Field | Value |
|---|---|
| Component | CompletionMoment |
| Description | A quiet message with Another one and Rest |
| Category | feedback |
| Stories | US5.1, US5.2 |

States: default only. Another one gives a new action for the same context; Rest returns to the Context step with the remembered choices. Focus lands on Another one. [US5.2 AC5.2.1 to AC5.2.3]

## PackSwitch and KindFilter

| Field | Value |
|---|---|
| Component | PackSwitch, KindFilter |
| Description | On or off switch per starter pack, and a row of kind chips |
| Category | input |
| Stories | US3.1 to US3.3 |

States: on, off, focus, hover (the switch knob slides over 180 ms by transform). All packs off shows a kind note instead of the filter. [US3.2 AC3.2.3] Kind chips are a radio group with All first. [US3.3 AC3.3.1, AC3.3.2]

Accessibility: each switch is a labelled switch role; the filter is a radiogroup.

## ThemeSwitch

| Field | Value |
|---|---|
| Component | ThemeSwitch |
| Description | One small switch in the top bar that overrides the device's light or dark setting |
| Category | input |
| Stories | US6.1 |

States: follows device (default), light, dark. A change takes effect at once, is remembered on the device, and is never driven by scrolling. [Q5] [US6.1 AC6.1.1, AC6.1.2]

Accessibility: a labelled toggle button announcing its state; contrast meets WCAG 2.1 AA in both modes. [US6.1 AC6.1.3]

## Load and entrance

- One entrance on load: the heading arrives line by line over about 1.1 seconds, then the choice rows and button fade up 12 px. [skill hero entrance] [US6.3]
- Nothing else animates on scroll; the page is a single screen. [skill scroll rule]
- Perceived load target: main screen usable within 2 seconds. [NFR2]

## Assumptions & Open Questions

- Which one moment the skill's "dealt moment" becomes for this app is decided in Code Generation; the completion moment (US5.1) is the natural candidate. [assumption]
