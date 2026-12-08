# Mockups: What Should I Do

Upstream inputs: wireframes and user-flow (`../../ideation/rough-mockups/`), stories (`../user-stories/stories.md`), requirements (`../requirements-analysis/requirements.md`) and team-practices (`../practices-discovery/team-practices.md`).

Design system: the design-taste-frontend skill (project rule). Palette from the Susurrus reference, dealt into the skill's tokens by its brand command; type pairing dealt by the skill (Instrument Sans with DM Mono); soft radius. Details in `design-system-mapping.md`. [Q2] [Q3] [Q6 of rough-mockups]

Screen widths: desktop 1024 and wider with content up to 1200 wide, tablet 640 to 1023, phone 320 to 639; tap targets 44 pixels. [Q6]

All diagrams use basic ASCII only. Each mockup names the stories it covers.

## Screen A: Main screen, step 1 "Context" (stories US1.1, US1.2, US1.3, US2.1)

Desktop, light. Time starts unselected; energy and mode start preselected as Medium and Change of pace, so one tap on a time and the main button gives a suggestion. [Q1]

```
+------------------------------------------------------------------------+
| What Should I Do                          ( Light/Dark ) [Starter packs]|
+------------------------------------------------------------------------+
|                                                                        |
|            How much time and energy do you have right now?             |
|                                                                        |
|    Time     [ 5 min ] [ 15 min ] [ 30 min ] [ 1 hour ] [ Open ]         |
|                                                                        |
|    Energy   [ Low ]  [*Medium*]  [ High ]                              |
|                                                                        |
|    Mode     [ Focus ] [ Unwind ] [ Bored ] [*Change of pace*]           |
|                                                                        |
|                       [ Show me one thing ]                            |
|                  (disabled until a time is chosen)                      |
|                                                                        |
+------------------------------------------------------------------------+
```
<!-- Text fallback: Top bar with the name on the left and, on the right, a light and dark switch and a Starter packs button. One question as the page heading, three rows of choice chips with Medium and Change of pace preselected, and one filled button that stays disabled until a time is chosen. -->

- Heading is an h1; landmarks are header and main; keyboard entry is the first time chip. [US1.2 AC1.2.3]
- Disabled button: reads "Choose a time first" to assistive technology and shows a kind note on press. [US1.1 AC1.1.3]
- Remembered choices: when the person returns, last choices are selected and the button is ready (one tap). [US1.3 AC1.3.1] [US2.1 AC2.1.2]
- First visit: nothing is selected for time, no sign-up. [US1.3 AC1.3.2]
- Error: if saved data cannot be read, a plain note appears above the rows and the starter packs are used. [US1.3 AC1.3.3]

## Screen A: step 2 "Suggestion" (stories US2.1 to US2.5, US3.1)

```
+------------------------------------------------------------------------+
| What Should I Do                          ( Light/Dark ) [Starter packs]|
+------------------------------------------------------------------------+
|                                                                        |
|        +--------------------------------------------------+            |
|        |   Take a 15 minute walk                          |            |
|        |   You have a little time and medium energy, and  |            |
|        |   a change of pace helps.                        |            |
|        |   About 15 min                                   |            |
|        |                                                  |            |
|        |   [ Start ]     [ Try another ]     [ Done ]     |            |
|        +--------------------------------------------------+            |
|                                                                        |
|   About the last one (optional):  too tired | not in the mood |         |
|                                    not possible now | skip              |
|                                                                        |
|             Time 15 min | Medium | Change of pace   [ Change ]           |
+------------------------------------------------------------------------+
```
<!-- Text fallback: A single card with the action name in large type, a short reason, the duration and three buttons: Start, Try another and Done. Under it an optional row of reasons about the previous card. At the bottom, the chosen context with a Change button. -->

- The action name is the h1. Start is the one filled button; Try another and Done are the secondary style. [US2.1 AC2.1.1, AC2.1.3]
- The reasons row appears only after Try another has replaced a card, and it speaks about the card just replaced; it never appears on the first card, can be ignored, and shows no confirmation. [US2.4 AC2.4.2, AC2.4.3]
- Rerolls have no count or limit; when every match has been shown the cycle restarts silently. [US2.5 AC2.5.1, AC2.5.2]
- Closest fit: a quiet line under the reason says which choice was relaxed, with Change context; for example "Nothing fit exactly, so mode was loosened." [US2.3 AC2.3.1, AC2.3.2]
- Only one match: a quiet line says "This is the only fit right now." [US2.2 AC2.2.3]
- No match even after relaxing: the card is replaced by a kind message and a Change context button. [US2.3 AC2.3.3]
- Focus: after Try another, focus stays on the new card's Start button. [US2.5 AC2.5.3]

## Screen A: step 3 "Timer" (stories US4.1 to US4.5)

Running:

```
+------------------------------------------------------------------------+
| What Should I Do                          ( Light/Dark ) [Starter packs]|
+------------------------------------------------------------------------+
|                                                                        |
|                       Take a 15 minute walk                            |
|                                                                        |
|                          .-------------.                              |
|                         /     14:32      \     ( o ) still             |
|                         \                /                            |
|                          '-------------'                              |
|                                                                        |
|                 [ Pause ]      [ Done ]      [ Stop ]                  |
+------------------------------------------------------------------------+
```
<!-- Text fallback: The action name above a countdown inside a ring that breathes slowly. A small round still control sits in the corner of the card. Buttons: Pause, Done and Stop. -->

- Pause switches the label to Resume and freezes the ring. [US4.2 AC4.2.1, AC4.2.2]
- Stop returns to step 2 for the same action and does not count it as done. [US4.2 AC4.2.3]
- Open-ended time counts up and has no end; the ring shows a still circle with the elapsed time. [US4.4 AC4.4.1, AC4.4.3]
- The round "still" control freezes the breathing and the ambient movement, is remembered on the device, and starts frozen when the device asks for reduced motion. [Q4] [US6.3 AC6.3.2]
- Reload keeps the timer: running resumes with the time left, paused stays paused. [US4.5 AC4.5.1, AC4.5.2]

Paused:

```
|                          .-------------.                              |
|                         /     14:32      \     ( o ) still             |
|                         \   (paused)     /                             |
|                          '-------------'                              |
|                 [ Resume ]     [ Done ]      [ Stop ]                  |
```
<!-- Text fallback: The same card with the word paused under the time and a Resume button in place of Pause. The ring is still. -->

Time ended:

```
|                          .-------------.                              |
|                         /     00:00      \                            |
|                         \  Time is up.   /                            |
|                          '-------------'                              |
|                 [ Done ]       [ 5 more minutes ]                      |
```
<!-- Text fallback: The ring at zero with the words Time is up and two buttons: Done and 5 more minutes. No sound plays. -->

- No sound plays. "5 more minutes" can be chosen as often as the person likes. [US4.3 AC4.3.1, AC4.3.2]
- A page opened after the time passed shows this state. [US4.5 AC4.5.3]

## Screen A: step 4 "Done" (stories US5.1, US5.2)

```
+------------------------------------------------------------------------+
|                                                                        |
|                              Nicely done.                              |
|                  A quiet moment. Nothing to count.                     |
|                                                                        |
|                   [ Another one ]       [ Rest ]                       |
|                                                                        |
+------------------------------------------------------------------------+
```
<!-- Text fallback: A short warm heading and one quiet line, with two buttons: Another one and Rest. -->

- No streak, score or counter. [US5.1 AC5.1.2]
- Another one gives a new action for the same context. Rest returns to step 1. [US5.2 AC5.2.1, AC5.2.2]
- Focus lands on Another one. [US5.2 AC5.2.3]
- Done while a timer runs stops the timer. [US5.1 AC5.1.3]
- The finish is saved on the device with its time and pack, kept for 30 days, so insights can read it. [US7.2] [assumption]

## Screen B: Starter packs (stories US3.1 to US3.3)

```
+------------------------------------------------------------------------+
| < Back                                  Starter packs                  |
+------------------------------------------------------------------------+
|   [on ] Deep Work Warmup      [on ] Quick Reset                        |
|   [on ] Tiny Tidy             [on ] Creative Spark                     |
|   [on ] Weekend Leisure                                                |
|                                                                        |
|   Kind:   [*All*] [ Eat ] [ Watch ] [ Play ]                           |
+------------------------------------------------------------------------+
```
<!-- Text fallback: A back link and a heading, five pack switches, and a row of kind chips: All, Eat, Watch and Play. -->

- Every pack starts on. [US3.1 AC3.1.1]
- All packs off: a kind note replaces the filter and offers to turn one on. [US3.2 AC3.2.3]
- The kind filter shows only actions of that kind; All removes it. [US3.3 AC3.3.1, AC3.3.2]

## Screen C: Insights and Personal actions (later items, US7.1, US7.2)

```
+------------------------------------------------------------------------+
| < Back                                   Gentle insights               |
+------------------------------------------------------------------------+
|   You finish most things in the mid-morning.                           |
|   Quick Reset is the pack you finish most often.                       |
|   (last 30 days, on this device)                                       |
|                                                                        |
|   (empty: "Nothing to show yet. Finish an action and it appears.")     |
+------------------------------------------------------------------------+
```
<!-- Text fallback: Two plain sentences about the person's own habits over the last 30 days, with a kind empty message when there is nothing yet. -->

```
+------------------------------------------------------------------------+
| < Back                                   My actions            [ Add ] |
+------------------------------------------------------------------------+
|   Read 10 pages              10 min   Low    [ Edit ] [ Delete ]       |
|   20 minute walk             20 min   Medium [ Edit ] [ Delete ]       |
+------------------------------------------------------------------------+
```
<!-- Text fallback: A list of the person's own actions with their duration and energy, each with Edit and Delete, and an Add button. -->

- Insights show two sentences only, no streak or comparison. [US7.2 AC7.2.1, AC7.2.2, AC7.2.3]
- Add or edit asks for a name, a duration and an energy level; an empty name or zero duration shows an error under the field and keeps what was typed. [US7.1 AC7.1.2]
- Deleting the action that is on screen replaces the card after confirmation. [US7.1 AC7.1.3]

## Dark mode (stories US6.1, US6.2)

The same layout in the evening grade: the brown becomes the ground and the cream becomes the ink. The preference follows the device and one switch in the top bar overrides it. [US6.1 AC6.1.1, AC6.1.2] [Q5]

```
+------------------------------------------------------------------------+
| [ground: brown]  What Should I Do            ( Light/Dark ) [Packs]    |
|                                                                        |
|     [text: cream]  How much time and energy do you have right now?     |
|     chips: surface step lighter than the ground, cream text            |
|     main button: cream fill with brown text                            |
+------------------------------------------------------------------------+
```
<!-- Text fallback: The dark version swaps the roles of the cream and brown, with the chips on a slightly lighter brown and the main button filled cream with brown text. -->

## Phone layout (320 to 639) and tablet (640 to 1023)

```
+------------------------+
| What Should I Do   (o) |
| [Packs]                |
+------------------------+
| How much time and      |
| energy do you have?    |
|                        |
| Time                   |
| [5][15][30][1h][Open]  |
| Energy                 |
| [Low][Medium][High]    |
| Mode                   |
| [Focus][Unwind]        |
| [Bored][Change pace]   |
|                        |
| [ Show me one thing ]  |
+------------------------+
```
<!-- Text fallback: On a phone the same step stacks into one column; the choice rows wrap, and the main button is full width. -->

- One column, full-width buttons, 44 pixel tap targets, nothing past the screen at 320 wide. [Q6] [NFR7]
- Tablet keeps the desktop structure with narrower side margins.

## Assumptions & Open Questions

- Saving a completion with its time and pack on Done (for insights, kept 30 days) is a design choice drawn from US7.2 and has no story of its own yet. [assumption]
- The wording of reasons, notes and the completion message is draft copy for the design skill's copy checks to refine in Code Generation. [assumption]
