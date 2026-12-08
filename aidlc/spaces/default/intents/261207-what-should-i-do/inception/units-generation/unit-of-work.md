# Units of Work: What Should I Do

Upstream inputs: components and decisions (`../domain-design/`), requirements (`../requirements-analysis/requirements.md`), stories (`../user-stories/stories.md`), mockups and interaction-spec (`../refined-mockups/`). Choices come from `units-generation-questions.md`.

## Unit Table

| Unit ID | Directory | Kind | Complexity |
|---------|-----------|------|------------|
| U1 | u1-foundation | packaging | M |
| U2 | u2-core-logic | library | L |
| U3 | u3-timer-and-history | library | M |
| U4 | u4-main-flow | ui | L |
| U5 | u5-packs-and-my-actions | ui | M |
| U6 | u6-insights | ui | S |

## U1 u1-foundation (packaging)

- Description: the project base every other Unit stands on. [Q1]
- Responsibilities: project setup as one static web app, the design tokens and base styles dealt by the design-taste-frontend skill (cream and brown palette, Instrument Sans with DM Mono, soft radius, light and dark grades), the small storage helper that each component uses to save its own data and to report unreadable data, and the formatter (Prettier), linter (ESLint) and test setup. [Q1] [Q3] [team-practices: Code Style]
- Deployment model: embedded in the one static web app. [Q3]
- Constraints: no hosted or paid service; data only on the device. [requirements: NFR6, NFR9]

## U2 u2-core-logic (library)

- Description: the rules and data behind the suggestions. [Q1]
- Responsibilities: ActionLibrary (the five starter packs with at least 10 actions each, every time, energy and mode combination covered by at least 2 actions, personal actions with validation), Preferences (latest choices, pack switches, kind filter, theme and motion settings, defaults fallback), and Recommender (matching rule, closest fit, no repeat, unlimited rerolls). [domain-design: components.md]
- Deployment model: embedded. [Q3]
- Implementation notes: no screens; calls come from AppShell. [domain-design ADR-003]

## U3 u3-timer-and-history (library)

- Description: the timer that survives a reload, and finished-action records. [Q1]
- Responsibilities: TimerSession (start, pause, resume, stop, count down or up, end with 5 more minutes, restore after a reload) and CompletionHistory (save a finish with its time and pack, keep 30 days, compute the two insights). [domain-design: components.md]
- Deployment model: embedded. [Q3]

## U4 u4-main-flow (ui)

- Description: the main screen and the app frame. [Q1] [Q4]
- Responsibilities: AppShell with the top bar (name, theme switch, links to Starter packs, Insights and My actions); the four main-screen steps (Context, Suggestion, Timer, Done) with every state in the mockups; the focus and announcement rules; light and dark following the device with a manual override; the breathing ring with its round still control; reduced motion; phone, tablet and desktop layouts. [mockups: Screen A] [interaction-spec] [Q5 of refined-mockups]
- Built with the design-taste-frontend skill and its checks. [Q4]
- Deployment model: embedded. [Q3]

## U5 u5-packs-and-my-actions (ui)

- Description: the Starter packs view and the My actions view. [Q1] [Q4]
- Responsibilities: pack switches and the eat, watch and play kind filter; the all-packs-off state; the personal action list, add and edit form, delete confirmation and empty state. [mockups: Screen B, Screen C]
- Built with the design-taste-frontend skill and its checks. [Q4]
- Deployment model: embedded. [Q3]

## U6 u6-insights (ui)

- Description: the Insights view. [Q1] [Q4]
- Responsibilities: the two gentle sentences, the empty state, and the reach from the top bar. [mockups: Screen C] [Q7 of user-stories]
- Built with the design-taste-frontend skill and its checks. [Q4]
- Deployment model: embedded. [Q3]

## Assumptions & Open Questions

- The review findings open on the mockups (a way to reach Insights and My actions, add and edit form mockups) are covered by U4, U5 and U6 responsibilities and are settled in their Functional Design. [assumption]
