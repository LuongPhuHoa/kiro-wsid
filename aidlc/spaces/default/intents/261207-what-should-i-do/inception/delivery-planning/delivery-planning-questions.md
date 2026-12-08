# Delivery Planning Questions

Context: six Units are approved (u1-foundation, u2-core-logic, u3-timer-and-history, u4-main-flow, u5-packs-and-my-actions, u6-insights). A Bolt is one build pass over a piece of the work, ending in something that runs. You are building solo with AI agents, no skeleton ceremony, tests written after each part, and no deployment for now.

## Q1. [Delivery] What should be built first?

- A. The value path first: the pieces the main screen needs (foundation, core logic, timer, then the main flow), so the core loop runs early; side views come last
- B. The riskiest parts first: the matching rule and the timer reload, before the screens
- C. A thin end-to-end slice first, then fill in
- X. Other (please specify)

[Answer]: A

## Q2. [Delivery] How big should one Bolt be?

- A. One Bolt per Unit, six Bolts
- B. Bundle related Units: foundation with core logic, timer with history, the main flow, then packs and insights together
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q3. [Delivery] Can Bolts run at the same time?

- A. No: one Bolt at a time, so each can be checked before the next starts
- B. Yes, where Units have no dependency between them
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q4. [Delivery] Is anything outside this build likely to hold it up?

- A. No: no outside API, data, approval or team is involved
- B. Yes (please describe under Other)
- X. Other (please specify)

[Answer]: A

## Q5. [Delivery] What worries you most about this build?

- A. The matching rule and the timer surviving a reload being wrong in corner cases
- B. The calm, interactive look and motion not feeling right
- C. Both of these
- D. Nothing in particular
- X. Other (please specify)

[Answer]: C

## Q6. [Delivery] Which check should verify each finished Unit?

There is no code and no chosen project tooling yet, so there is no real check to name.

- A. Defer: the first checkpoint will ask once the project has its test command
- B. Use a command I give you (please write it under Other)
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
