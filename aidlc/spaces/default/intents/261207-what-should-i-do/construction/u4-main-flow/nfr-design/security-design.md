# Security Design: u4-main-flow

Upstream inputs: security-requirements, performance-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions: the requirements already fix the stack and targets. This Unit is a screen layer. The speed designs are in `performance-design.md`; scalability, reliability and observability designs are not produced for a screen Unit.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR3.1 | The tokens of u1-foundation are used for every colour; no colour is written in the Unit's own styles. A unit test computes the contrast ratio of every text and ground pair of the tokens for the light and the dark look, and of the Unit's own composite pairs (text over the ring, text over the ambient background, the focus ring over the card and the ground), and fails below 4.5 to 1 for body text and 3 to 1 for large text, control edges and the ring. A chosen chip also carries a check mark, so state is not shown by colour. A manual pass of the screens in both looks is a named step of the design skill's finish gate (NFR8.3) |
| NFR3.2 | One visually hidden polite live region lives in the frame and is the only place the screen announces from. The text comes from the table of the functional spec (new suggestion, paused, resumed, time is up). The ring has role timer and no live updates from the tick. Header and main landmarks are in the frame, each step sets one h1, and every chip group, switch and button has a name |
| NFR4.1 | Chip groups are radio groups with a roving tab index (one tab stop per row, arrow keys inside it); every other control is a button or a switch in the natural order. The focus table of the functional spec is implemented in one place (the focus manager of the frame) so each step only names its target. The focus ring is a 2 pixel outline offset 2 pixels, never removed. A keyboard end-to-end check completes the main flow without a pointer |
| NFR5.1 | One `prefers-reduced-motion` media rule and one `data-still` attribute on the root turn off the ring breathing, the entrance, the step transitions and the ambient movement; the still control sets the attribute and saves `stillMotion`. No function waits on an animation ending, so nothing depends on motion. An end-to-end check runs the flow with reduced motion on |
| NFR6.1 | The screens import only the channel and the contract types, never the logic Units or the storage helper. An end-to-end check fails on any request to another origin, as the foundation check does. The only memory the screens keep is the step, the action on screen and the last reply |
| NFR6.2 | A single helper creates every element and sets text with `textContent`; no code path in the Unit uses `innerHTML`, `outerHTML` or `insertAdjacentHTML`. A source test fails on those names, and a component test renders an action named with angle brackets and checks the page holds it as text |
| NFR6.3 | Notes come from one list of fixed sentences chosen by the kind of event, never built from an error message or a record name. Nothing is written to the console from the screens |
| NFR7.1 | One stylesheet with three width ranges (320 to 639, 640 to 1023, 1024 and wider with content up to 1200); chips and buttons have a minimum height and width of 44 pixels; rows wrap on a phone. An end-to-end check at 320 pixels fails on sideways scrolling. The latest two versions of Chrome, Edge, Firefox and Safari are the support line; the Unit uses only features those versions have |
| NFR8.1 | Component tests render each step with the real channel and the real logic Units over the storage fake and cover the cases of the requirement. The 80 percent line floor is measured by the foundation threshold on the project's coverage `include`, which this Unit extends with `src/app/**` and `src/main-flow/**`; Build and Test checks it on the full suite |
| NFR8.2 | Playwright, as set up by u1-foundation, runs the main flow in a real browser. Every interactive element carries a `data-testid` named in `frontend-components.md` |
| NFR8.3 | The design skill's checker and finish gate are run when the screens are built; the command and its result are written in the code summary. If the checker needs a tool that is not installed, Code Generation names the gap and asks the person before installing anything |
| NFR9.1 | No dependency is added. A test is not needed; the lock file is checked in review |

## Security Controls

- **No outside requests:** the app makes none. [NFR6.1]
- **Text, never markup:** every value from another Unit is set as text. [NFR6.2]
- **Fixed notes:** the sentences shown for an error are fixed and carry no technical words. [NFR6.3]
- **Only chosen values are sent:** the screens send values from fixed sets (time, energy, mode, reason, kind, theme, still) and the timer and finish payloads; the logic Units check them again. [contract-summary: C2, C3]
- **A finish that cannot be saved:** the Done step is shown with a plain note, as the functional spec says. Because u3-timer-and-history closes a timer only after the finish is saved, the screen then sends `timer/control` with `stop` so a timer is not left running behind the Done step; the action is not counted as done. [functional-spec: Error Handling] [AC5.1.3]
- **Another tab:** each load reads the saved data afresh on page open; the screen does not follow the other tab. [assumption]

## Assumptions & Open Questions

- The contrast test reads the tokens of u1-foundation; the composite pairs are listed in the test, and the manual pass of the design skill's finish gate covers what a test cannot. [assumption]
- The coverage `include` of `vitest.config.ts` is extended in Code Generation; the floor value is not lowered. [assumption]
