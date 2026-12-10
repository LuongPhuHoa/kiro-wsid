# Security Requirements: u5-packs-and-my-actions

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This Unit adds two views to the screen layer, so the accessibility, layout and quality targets that apply to it are listed here with the security ones, as the earlier Units did. Speed targets are in `performance-requirements.md`. No questions were needed: the stack and targets are fixed by u1-foundation and u4-main-flow.

Scope of this Unit: the Starter packs view and the My actions view. They run in the person's browser and talk to u2-core-logic over the message channel. There is no sign-in, no server and no money.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR3.1 | Text and controls meet WCAG 2.1 level AA in the light and the dark look (4.5 to 1 for body text, 3 to 1 for large text and for the edges of switches, chips, inputs and focus rings); a state is never shown by colour alone (a switch shows On or Off in text or shape, a chosen chip has a check mark, a field error has text). The contrast test of u4-main-flow covers the tokens; this Unit's own pairs (field error text, input borders, the switch track in both states) are added to it. | [requirements: NFR3] |
| NFR3.2 | Each view has one h1; every switch has role switch and the pack name; the filter is a labelled radio group; every input has a visible label; each field error is tied to its input and announced when it appears; Saved and Deleted are announced politely through the frame's live region. | [requirements: NFR3] [functional-spec: Focus and announcements] |
| NFR4.1 | Every function works with the keyboard alone: switches toggle with Space and Enter, arrow keys move inside the filter and the energy and kind choices, the More options disclosure opens with Enter or Space, focus moves as the functional spec's focus table says, there is no keyboard trap, and the focus ring of u4-main-flow is used. | [requirements: NFR4] |
| NFR5.1 | Under reduced motion or the still setting, the switch knob and any entrance of the form or the confirmation are still, and every function still works. | [requirements: NFR5] |
| NFR6.1 | The Unit makes no network request and keeps no data of its own beyond what a view shows while open; switches and the filter go through `preferences/set`, personal actions through the library topics. | [requirements: NFR6] [contract-summary: C2] |
| NFR6.2 | Names of actions are put on the page as text, never as markup: no `innerHTML`, `outerHTML` or `insertAdjacentHTML` is used in this Unit. A source test fails on those names, and a component test saves an action named with angle brackets and checks it appears as text in the list and the confirmation. | [requirements: NFR6] [construction phase rule: Security] |
| NFR6.3 | The form validates at the boundary before sending, with the same limits as u2-core-logic (name 1 to 60 characters after trimming, duration a whole number from 1 to 240, energy one of three), and trims the name; u2-core-logic checks again. Notes and errors are fixed sentences with no technical words. | [requirements: NFR6] [construction phase rule: validate inputs at boundaries] |
| NFR7.1 | Both views work at 320 to 639 pixels (phone), 640 to 1023 (tablet) and 1024 and wider (desktop, the frame's container), with tap targets of at least 44 pixels and no sideways scrolling at 320; on a phone the pack switches stack in one column and the form fields are full width. | [requirements: NFR7] |
| NFR8.1 | Each view has component tests that cover the happy path and at least two error or edge cases (jsdom with the real channel and logic Units): Starter packs (switch saved and restored, all packs off, a save that fails, the filter), My actions (add, edit, field errors keep what was typed, More options, delete with Keep and Delete, an empty and an unreadable list, a save that fails). The Unit's code keeps at least 80 percent line coverage. | [requirements: NFR8] [team-practices: Testing Posture] |
| NFR8.2 | An end-to-end check runs both views in a real browser: reach each from the top bar, switch a pack off and back on, choose a kind, add, edit and delete an action with the keyboard, and see an added action suggested on the main screen. Interactive elements carry the `data-testid` names of `frontend-components.md`. | [requirements: NFR8] [construction: stage file rule] |
| NFR8.3 | The views are designed and built with the design-taste-frontend skill and checked with its tools as far as they reach the views; the run and its result are named in the code summary. | [project rule: Mandated] |
| NFR9.1 | This Unit adds no runtime library and no paid or hosted service. | [requirements: NFR9] |

## Security Considerations

- Authentication and authorization: none, because there are no accounts and no server. [requirements: NFR6]
- Data protection: the person's own actions are saved on the device by u2-core-logic; this Unit only shows and sends them. Nothing is sent anywhere. [NFR6.1]
- Secrets: none exist; none are written in code. [construction phase rule: Security]
- Input handling: the only free text is the action name, trimmed and limited to 60 characters before sending and shown as text. Duration is a whole number in a fixed range; every other field is a fixed choice. [NFR6.2, NFR6.3]
- Another tab: each opening of a view reads fresh data; the views do not follow the other tab while open. [assumption]
- Supply chain: no new dependency is added. [NFR9.1]
- Compliance: none known. [feasibility Q5]

## Not Applicable To This Unit

- Scalability, reliability and observability documents: not produced for a screen Unit; the app keeps no server and no logs.

## Assumptions & Open Questions

- The design skill's finish gate checks the page as it loads; how far it reaches the two views is settled in Code Generation. [assumption]
- Test counts are guidelines of the standard strategy, not hard caps. [assumption]
