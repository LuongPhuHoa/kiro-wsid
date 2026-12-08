# Bolt Plan: What Should I Do

A Bolt is one build pass over a piece of the work, ending in something that runs. The engine builds Units from the dependency graph in `../units-generation/unit-of-work-dependency.md`; this plan records the grouping and the reasons. Inputs: requirements, stories, mockups, components, unit-of-work, unit-of-work-dependency, unit-of-work-story-map, contract-summary and team-practices.

Choices: value path first [Q1], related Units bundled into Bolts [Q2], Bolts may run at the same time where no dependency exists [Q3]. The team practices say no walking skeleton ceremony and tests after each part. [team-practices: Walking Skeleton, Testing Posture]

## Bolt Sequence

| Bolt | Units | Depends on | Skeleton |
|------|-------|------------|----------|
| B1 Foundation and core logic | U1 u1-foundation, U2 u2-core-logic | none | no |
| B2 Timer and history | U3 u3-timer-and-history | B1 (needs U1) | no |
| B3 Main flow | U4 u4-main-flow | B1, B2 | no |
| B4 Side views | U5 u5-packs-and-my-actions, U6 u6-insights | B3 | no |

No Bolt is marked as a walking skeleton, because the team does not run that ceremony. [team-practices: Walking Skeleton]

## B1 Foundation and core logic (U1, U2)

- Definition of Done: the project builds as one static web app; design tokens and base styles from the design-taste-frontend skill are in place; the storage helper, formatter, linter and test setup run; Preferences, ActionLibrary (with starter packs of at least 10 actions each) and Recommender pass their tests, including the matching rule, closest fit, no-repeat and cycle restart. [unit-of-work: U1, U2] [stories: US1.3, US2.1 to US2.5, US3.1 to US3.3, US7.1]
- Confidence hypothesis: shipping B1 proves that the matching rule gives a fitting action for every time, energy and mode combination, and that the shared contracts can be built. [Q5]
- Expected demo: call the Recommender from a test and see one fitting action with a reason for any context.

## B2 Timer and history (U3)

- Definition of Done: TimerSession starts, pauses, resumes, stops, counts down and up, ends with "5 more minutes", and restores after a reload; CompletionHistory saves a finish, removes records older than 30 days and computes the two insights; their tests pass. [unit-of-work: U3] [stories: US4.1 to US4.5, US5.1, US7.2]
- Confidence hypothesis: shipping B2 proves that the timer survives a reload, including a time that ended while the page was closed. [Q5]
- Expected demo: start a timer in a test, reload, and see the state restored.

## B3 Main flow (U4)

- Definition of Done: the main screen runs end to end (Context, Suggestion, Timer, Done), with the top bar, the light and dark theme, the breathing ring with its still control, reduced motion, focus rules and the phone, tablet and desktop layouts; the design skill's checks pass. [unit-of-work: U4] [stories: US1.1, US1.2, US2.x, US4.x, US5.2, US6.1 to US6.3]
- Confidence hypothesis: shipping B3 proves that the calm, interactive look and motion feel right, and that the core loop works for a person. [Q5]
- Expected demo: open the app, pick a time, get an action, start the timer and finish it in 2 taps for the first choice.

## B4 Side views (U5, U6)

- Definition of Done: the Starter packs view with the kind filter, the My actions view with add, edit and delete, and the Insights view are reachable from the top bar and pass their tests and the design skill's checks. [unit-of-work: U5, U6] [stories: US3.2, US3.3, US7.1, US7.2]
- Confidence hypothesis: shipping B4 proves that personal actions and gentle insights fit the calm frame. [Q5]
- Expected demo: switch a pack off, add a personal action, finish an action and read the insights.

## Walk Order and Verification

- New work uses unit-by-unit order, serial execution, and a human checkpoint after each Unit, by default. The choice that Bolts may run at the same time (Q3) is recorded here as the intent; running them at the same time needs the stage-by-stage order and parallel execution to be switched on, which is a separate choice. [Q3] [assumption]
- The Unit check command is deferred; the first checkpoint will ask once the project has a test command. [Q6]

## Assumptions & Open Questions

- The default unit-by-unit serial order is kept until the person asks to change it; the parallel intent in Q3 is not yet switched on. [assumption]
- B2 cannot start until U1 in B1 is done, because U3 depends on U1; only U2 and U3 are independent of each other. [assumption]
