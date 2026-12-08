# Wireframes: What Should I Do

Upstream inputs: intent-statement (`../intent-capture/intent-statement.md`), scope-document and intent-backlog (`../scope-definition/`).

Design direction (from your answers): one main screen, desktop first then phone, light by day and dark by evening, a warm cream, brown and serif look taken from the Susurrus reference (mood and palette only), calm motion with a breathing timer ring, WCAG 2.1 AA. [Q1] [Q3] [Q4] [Q5] [Q6] [Q7]

All wireframes are low fidelity. Colours, type and exact motion are decided later by the design skill's own deal and the refined mockups stage.

## Screen 1: Main screen, step "Context"

```
+--------------------------------------------------------------+
| What Should I Do                          [Starter packs]    |
+--------------------------------------------------------------+
|                                                              |
|        How much time and energy do you have right now?      |
|                                                              |
|   Time      ( 5 min ) ( 15 min ) ( 30 min ) ( 1 hour ) ( Open )|
|                                                              |
|   Energy    ( Low )    ( Medium )    ( High )                |
|                                                              |
|   Mode      ( Focus ) ( Unwind ) ( Bored ) ( Change pace )   |
|                                                              |
|                      [ Show me one thing ]                   |
|                                                              |
+--------------------------------------------------------------+
```
<!-- Text fallback: A top bar with the app name and a Starter packs button. Below it one question, three rows of choice chips for time, energy and mode, and one primary button. -->

- Source: [Q1] [Q1 of scope-definition]
- Accessibility note: h1 is the question; landmarks are header, main; keyboard entry is the first chip row, and each row is a radio group.

## Screen 1: Main screen, step "Suggestion"

```
+--------------------------------------------------------------+
| What Should I Do                          [Starter packs]    |
+--------------------------------------------------------------+
|                                                              |
|      +----------------------------------------------+        |
|      |  Take a 15 minute walk                        |        |
|      |  Fits: 15 min, medium energy, unwind          |        |
|      |  About 15 min                                 |        |
|      |                                              |        |
|      |  [ Start ]   [ Try another ]   [ Done ]       |        |
|      +----------------------------------------------+        |
|                                                              |
|      (soft, optional)  Not quite right? too tired | not in    |
|                        the mood | not possible now | skip     |
+--------------------------------------------------------------+
```
<!-- Text fallback: A single recommendation card with the action name, a short reason, the estimated time and three buttons: Start, Try another (Reroll) and Done. Under it an optional, skippable row of reasons for rerolling. -->

- Source: [Q1] [Q2]
- Accessibility note: h1 is the action name; landmarks are header, main; keyboard entry is the Start button; the reasons row is optional and can be skipped.

## Screen 1: Main screen, step "Timer"

```
+--------------------------------------------------------------+
| What Should I Do                          [Starter packs]    |
+--------------------------------------------------------------+
|                                                              |
|                       Take a 15 minute walk                  |
|                                                              |
|                         .-----------.                       |
|                        /   14:32     \   (ring breathes     |
|                        \             /    slowly)           |
|                         '-----------'                       |
|                                                              |
|                 [ Pause ]   [ Done ]   [ Stop ]              |
|                                                              |
+--------------------------------------------------------------+
```
<!-- Text fallback: The action name above a countdown inside a ring that breathes slowly, with Pause, Done and Stop buttons. -->

- Source: [Q1] [Q4]
- Accessibility note: h1 is the action name; the countdown is a timer region that announces only on pause, resume and finish; keyboard entry is the Pause button.

## Screen 1: Main screen, step "Done"

```
+--------------------------------------------------------------+
|                                                              |
|                      Nicely done.                            |
|              A quiet moment, no streaks, no score.           |
|                                                              |
|                  [ Another one ]   [ Rest ]                  |
|                                                              |
+--------------------------------------------------------------+
```
<!-- Text fallback: A short warm message with no counters, and two buttons: Another one and Rest. -->

- Source: [Q2]
- Accessibility note: h1 is the message; landmark is main; keyboard entry is Another one.

## Screen 2: Starter packs (opened from the menu)

```
+--------------------------------------------------------------+
| < Back                              Starter packs            |
+--------------------------------------------------------------+
|  ( ) Deep Work Warmup        ( ) Quick Reset                 |
|  ( ) Tiny Tidy               ( ) Creative Spark              |
|  ( ) Weekend Leisure                                          |
|                                                              |
|  Filter:  ( All ) ( Eat ) ( Watch ) ( Play )                 |
+--------------------------------------------------------------+
```
<!-- Text fallback: A back link, five starter packs as switches, and a filter for eat, watch and play. -->

- Source: [Q1 of scope-definition] [Q3 of scope-definition]
- Accessibility note: h1 is "Starter packs"; landmarks are header, main; keyboard entry is the Back link; each pack is a labelled switch.

## Phone layout (desktop first, then phone)

```
+------------------+
| What Should I Do |
| [Packs]          |
+------------------+
| How much time    |
| and energy?      |
| ( 5 )( 15 )( 30 )|
| ( 1h )( Open )   |
| ( Low )( Med )   |
| ( High )         |
| ( Focus )        |
| ( Unwind )...    |
| [ Show me one ]  |
+------------------+
```
<!-- Text fallback: On a phone the same step stacks into one column with chips wrapping and a full-width primary button. -->

- Source: [Q5]

## Screen States

| State | What the person sees | Source |
|-------|----------------------|--------|
| Empty | First visit: starter packs are already on, so a first suggestion appears without setup | [Q1 of scope-definition] [hypothesis] |
| Loading | Suggestions are on the device, so no spinner; the card appears with a soft entrance | [Q2 of feasibility] [hypothesis] |
| Populated | The card above with its action, reason, time and buttons | [Q1] |
| Error | If saved data cannot be read, a plain message and a button to continue with the starter packs | [hypothesis] |
| Partial | If no action fits the chosen time, energy and mode, a kind message and the closest fit offered | [hypothesis] |

## Assumptions & Open Questions

- The personal action bank, insights and eat/watch/play modes are in scope later, so only the filter for modes is shown here; their screens are not drawn yet. [assumption]
