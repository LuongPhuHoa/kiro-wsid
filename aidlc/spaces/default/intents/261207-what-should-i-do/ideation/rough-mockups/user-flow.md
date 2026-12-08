# User Flow: What Should I Do

Upstream inputs: intent-statement, scope-document and intent-backlog (see `wireframes.md`).

## Flow: Get one action and do it

Persona: an everyday decider, the main audience. [Q9 of intent-capture]
Trigger: the person has a short gap or feels low on energy and opens the app. [Q1 of intent-capture]

```
[Open app]
    |
    v
[Context: time, energy, mode] --> [ Show me one thing ]
    |
    v
[Suggestion card]
    |-- Start ------> [Timer] --> Done --> [Done moment] --> Another one / Rest
    |-- Try another -> [New card, optional "why?" row] --> back to [Suggestion card]
    |-- Done --------> [Done moment]
```
<!-- Text fallback: Open the app, choose time, energy and mode, see one card. From the card the person can start a timer, ask for another action, or mark it done. Done leads to a quiet message with Another one and Rest. -->

Steps:

1. Context screen -> person picks time, energy and mode and presses "Show me one thing" -> the system shows one action with a short reason and an estimated time. [Q1]
2. Suggestion card -> person presses Start -> a timer with a slowly breathing ring appears. [Q1] [Q4]
3. Suggestion card -> person presses Try another -> a new card appears with a soft transition and an optional, skippable row of reasons. [Q2]
4. Timer or card -> person presses Done -> a quiet completion message appears with no streaks. [Q2]

Success outcome: the person starts and finishes one action and sees a calm, warm completion moment. [Q3 of intent-capture]

Error paths:

- Nothing fits the chosen context -> a kind message offers the closest fit -> person picks it or changes the context. [hypothesis]
- Saved data cannot be read -> a plain message -> person continues with the starter packs. [hypothesis]

## Flow: Choose starter packs

Trigger: the person opens Starter packs from the top bar. [Q1]

1. Main screen -> opens Starter packs -> sees five packs and an eat, watch and play filter. [Q1 of scope-definition]
2. Starter packs -> switches packs or a filter on or off -> returns with Back, and suggestions follow the choice. [Q3 of scope-definition]

## Information Architecture

- One main screen with four steps (Context, Suggestion, Timer, Done), and one side screen (Starter packs). Everything is reachable in one tap from the main screen. [Q1]
- Later additions (personal action bank, insights) would sit under the same top bar. [Q2 of scope-definition]

## Assumptions & Open Questions

None.
