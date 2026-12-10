# Security Requirements: u4-main-flow

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This Unit is the screen layer, so the accessibility, motion, layout and quality targets that apply to it are listed here with the security ones, as the earlier Units did. Speed targets are in `performance-requirements.md`. No questions were needed: the stack and targets are fixed by u1-foundation.

Scope of this Unit: the app frame and the four steps of the main screen. They run in the person's browser and talk to the logic Units over the message channel. There is no sign-in, no server and no money.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR3.1 | Text and controls meet WCAG 2.1 level AA in both the light and the dark look: 4.5 to 1 for body text, 3 to 1 for large text and for the edges of controls and focus rings; a state is never shown by colour alone (the chosen chip also has a check mark). A test computes the contrast of every text and ground pair of the tokens for both looks and fails below the ratio. | [requirements: NFR3] [stories: AC6.1.3] |
| NFR3.2 | One polite live region carries the announcements of the functional spec (new suggestion, paused, resumed, time is up); the timer never announces every second; the page has header and main landmarks, one h1 per step, and labelled groups and buttons. | [requirements: NFR3] [stories: AC4.1.3] [functional-spec: W11] |
| NFR4.1 | Every function works with the keyboard alone: the arrow keys move inside a chip row and Tab moves between rows and buttons, the focus moves as the functional spec's table says, there is no keyboard trap, and the focus ring is 2 pixels, 2 pixels off the control, and never hidden. | [requirements: NFR4] [stories: AC1.2.3, AC2.1.3, AC2.5.3, AC5.2.3] |
| NFR5.1 | When the device asks for reduced motion, the ring, the transitions, the entrance and the ambient movement are still from the first paint, and every function still works. The still control does the same for the person who wants it, and its choice is remembered with the saved still setting. | [requirements: NFR5] [stories: AC6.3.2, AC6.3.3] |
| NFR6.1 | The Unit makes no network request and keeps no data of its own beyond memory: choices, theme and still setting go through `preferences/set`, the timer through the timer topics, finishes through `history/record`. An end-to-end check fails on any request to another origin, as the foundation check does. | [requirements: NFR6] [contract-summary: C2, C3] |
| NFR6.2 | Action names, reasons and notes are put on the page as text, never as markup: no `innerHTML`, `outerHTML` or `insertAdjacentHTML` is used with data from the logic Units. A test reads the Unit's source and fails on those names, and a component test renders an action whose name holds angle brackets and checks it appears as text. | [requirements: NFR6] [construction phase rule: Security] |
| NFR6.3 | Plain notes name what happened and what the person can do, in one short sentence, and never show a technical word, a record name or an error message from the code; nothing about the person is written to the console. | [requirements: NFR6] [functional-spec: W11] |
| NFR7.1 | The layout works at 320 to 639 pixels (phone), 640 to 1023 (tablet) and 1024 and wider (desktop, content up to 1200 wide, first priority), with tap targets of at least 44 pixels and no sideways scrolling at 320. The app is checked in the latest two versions of Chrome, Edge, Firefox and Safari. | [requirements: NFR7] [u1-foundation decisions: Q5] |
| NFR8.1 | Each step has component tests that cover the happy path and at least two error or edge cases (jsdom with the real channel and logic Units): Context (missing time, unreadable note), Suggestion (closest fit, only fit, no fit, reason chip, a late reply dropped), Timer (pause and resume, end and 5 more minutes, restore after a reload), Done (focus, Rest, a finish that cannot be saved). The Unit's code keeps at least 80 percent line coverage. | [requirements: NFR8] [team-practices: Testing Posture] |
| NFR8.2 | An end-to-end check of the main flow runs in a real browser: first visit, choose a time, suggestion, Start, Pause, Resume, Stop, Done, Another one, Rest, a reload during a timer, reduced motion and the keyboard path. Interactive elements carry `data-testid` names. | [requirements: NFR8] [construction: stage file rule] |
| NFR8.3 | The frontend is designed and built with the design-taste-frontend skill and passes its own checks (its checker and finish gate) before the Unit is approved; the run and its result are named in the code summary. | [stories: AC6.2.3] [project rule: Mandated] |
| NFR9.1 | This Unit adds no runtime library and no paid or hosted service. It uses only the language and tools the foundation Unit set up; any test helper that is needed is part of the tools already installed. | [requirements: NFR9] |

## Security Considerations

- Authentication and authorization: none, because there are no accounts and no server. [requirements: NFR6]
- Data protection: the Unit holds the person's choices only in memory and the saved data lives in the logic Units on the device. Nothing is sent anywhere. [NFR6.1]
- Secrets: none exist; none are written in code. [construction phase rule: Security]
- Input handling: the screens send only values from fixed choices (time, energy, mode, reason, kind, theme); the free text the person types (personal action names) belongs to u5-packs-and-my-actions. Everything shown from another Unit is text. [NFR6.2]
- Another tab: two tabs share the same saved data; the screen does not follow the other tab until it is opened again. [assumption]
- Supply chain: no new dependency is added. [NFR9.1]
- Compliance: none known. [feasibility Q5]

## Not Applicable To This Unit

- Scalability, reliability and observability documents: not produced for a screen Unit; the app keeps no server and no logs because nothing leaves the device.

## Assumptions & Open Questions

- The contrast test reads the tokens of u1-foundation and does not replace a manual look; a manual pass of the screens in both looks is part of the design skill's finish gate. [assumption]
- The accessibility checks use the browser's own tools and tests already installed; a dedicated accessibility checker is not added because no new dependency is allowed (NFR9.1). [assumption]
- Test counts are guidelines of the standard strategy, not hard caps. [assumption]
