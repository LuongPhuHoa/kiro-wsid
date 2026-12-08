# Unit and Story Map: What Should I Do

Upstream inputs: components and decisions (`../domain-design/`), requirements, stories (`../user-stories/stories.md`), mockups and interaction-spec. One row per story; Units are separated by `;`.

| Story | Unit | Directory | Reached through |
|-------|------|-----------|-----------------|
| US1.1 | U4 | u4-main-flow | main screen, Context step |
| US1.2 | U4 | u4-main-flow | main screen, Context step |
| US1.3 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Context step |
| US2.1 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Suggestion step |
| US2.2 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Suggestion step |
| US2.3 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Suggestion step |
| US2.4 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Suggestion step |
| US2.5 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Suggestion step |
| US3.1 | U2; U4 | u2-core-logic; u4-main-flow | main screen, Suggestion step |
| US3.2 | U2; U5 | u2-core-logic; u5-packs-and-my-actions | Starter packs view |
| US3.3 | U2; U5 | u2-core-logic; u5-packs-and-my-actions | Starter packs view |
| US4.1 | U3; U4 | u3-timer-and-history; u4-main-flow | main screen, Timer step |
| US4.2 | U3; U4 | u3-timer-and-history; u4-main-flow | main screen, Timer step |
| US4.3 | U3; U4 | u3-timer-and-history; u4-main-flow | main screen, Timer step |
| US4.4 | U3; U4 | u3-timer-and-history; u4-main-flow | main screen, Timer step |
| US4.5 | U3; U4 | u3-timer-and-history; u4-main-flow | main screen, Timer step |
| US5.1 | U3; U4 | u3-timer-and-history; u4-main-flow | main screen, Done step |
| US5.2 | U4 | u4-main-flow | main screen, Done step |
| US6.1 | U4 | u4-main-flow | top bar and every screen |
| US6.2 | U1; U4 | u1-foundation; u4-main-flow | every screen |
| US6.3 | U4 | u4-main-flow | every screen |
| US7.1 | U2; U5 | u2-core-logic; u5-packs-and-my-actions | My actions view |
| US7.2 | U3; U6 | u3-timer-and-history; u6-insights | Insights view |

## Implementation Order Within Each Unit

- U2: Preferences, then ActionLibrary, then Recommender (the matching rule needs both).
- U3: TimerSession, then CompletionHistory.
- U4: the Context step, then the Suggestion step, then the Timer step, then the Done step, then the top bar and theme.
- U5: the Starter packs view, then My actions.

## Cross-Cutting Rows

- Rows that name more than one Unit are US1.3, US2.1 to US2.5, US3.1 to US3.3, US4.1 to US4.5, US5.1, US6.2, US7.1 and US7.2: logic is in a library Unit and its screen is in a `ui` Unit.

## Screens and Controls Built

| Screen or control (mockups) | Unit |
|------------------------------|------|
| Context, Suggestion, Timer and Done steps, top bar, theme switch, still control | U4 u4-main-flow |
| Starter packs view with the kind filter | U5 u5-packs-and-my-actions |
| My actions view with add, edit, delete | U5 u5-packs-and-my-actions |
| Insights view | U6 u6-insights |
| Design tokens and base styles | U1 u1-foundation |

## Coverage Verification

- Every story from US1.1 to US7.2 has a row and a Unit.
- Every Unit has rows: U1 (US6.2), U2, U3, U4, U5 and U6.

## Assumptions & Open Questions

None.
