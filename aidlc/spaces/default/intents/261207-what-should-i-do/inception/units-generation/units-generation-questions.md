# Units Generation Questions

Context: six components are approved (Recommender, ActionLibrary, TimerSession, CompletionHistory, Preferences, AppShell). A Unit is a piece of work built, tested and approved on its own. Each screen in the mockups must belong to a Unit that builds it. Units with no edge between them can be built at the same time.

## Q1. [Architecture] How should the components be grouped into Units?

Option A, six Units (recommended):
- u1-foundation (packaging): project setup, design tokens from the design skill, storage helper, formatter, linter and test setup
- u2-core-logic (library): ActionLibrary with the starter packs, Preferences, and Recommender
- u3-timer-and-history (library): TimerSession and CompletionHistory
- u4-main-flow (ui): AppShell with the top bar and the four main-screen steps (Context, Suggestion, Timer, Done), theme switch, motion and focus rules
- u5-packs-and-my-actions (ui): the Starter packs view and the My actions view
- u6-insights (ui): the Insights view

Option B, nine Units: one Unit per component, plus foundation and one for each of the three side views. Pros: smallest steps. Cons: more approvals and more wiring.

- A. Option A (recommended): six Units
- B. Option B: nine Units
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Architecture] How should dependencies between Units work?

Under Option A the edges are: u2 and u3 depend on u1; u4 depends on u1, u2 and u3; u5 and u6 depend on u4. So u2 and u3 may be built at the same time, and u5 and u6 may be built at the same time.

- A. Allow parallel building where there is no edge, as above
- B. Build strictly one Unit at a time in a fixed order
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Architecture] What is the deployment model?

- A. One static web app: every Unit is embedded in the one bundle, with no separate deployment per Unit
- B. Each Unit deployed independently
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Design] Which Units build screens, and with which skill?

- A. u4, u5 and u6 are `ui` Units, designed and built with the design-taste-frontend skill and its checks; u1, u2 and u3 have no screens
- B. Only u4 uses the skill
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
