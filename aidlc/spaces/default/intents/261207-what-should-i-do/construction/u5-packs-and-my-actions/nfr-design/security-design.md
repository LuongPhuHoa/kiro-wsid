# Security Design: u5-packs-and-my-actions

Upstream inputs: security-requirements, performance-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions: the requirements already fix the stack and targets. The speed designs are in `performance-design.md`; scalability, reliability and observability designs are not produced for a screen Unit.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR3.1 | Every colour comes from the foundation tokens; no colour is written in this Unit's styles. The switch shows its state with the knob position and the visible word On or Off, a chosen chip shows the check mark of the shared ChoiceChipGroup, and a field error is a sentence of text. This Unit's own pairs (field error text on the ground, input borders, the switch track on and off) are added to u4-main-flow's contrast test list in `tests/unit/views-limits.test.ts`, which fails below 4.5 to 1 for body text and 3 to 1 for large text and control edges, in both looks |
| NFR3.2 | Each view renders one h1 that the frame focuses. Pack switches use the shared SwitchControl (role switch, name from the pack). The filter uses the shared ChoiceChipGroup (radio group with a label). Every input has a `<label>`; a field error has an id and its input names it in `aria-describedby` and is set `aria-invalid`. Saved and Deleted go through the frame's `announce`, so the app keeps one live region |
| NFR4.1 | Native buttons, inputs and the shared controls give keyboard use without custom handlers. The disclosure is a button with `aria-expanded`. One small focus helper per view implements the functional spec's focus table (Name on open, the first invalid field on refusal, the saved row, Keep on Delete, the next row's Delete after a delete). The frame's focus ring is used. An end-to-end check completes add, edit and delete with the keyboard only |
| NFR5.1 | The switch knob slide and any entrance use only transform and opacity and sit under the same reduced-motion rule and `data-still` attribute u4-main-flow set up; no function waits for an animation |
| NFR6.1 | The views import only the channel, the contract types and the shared controls of u4-main-flow; a source test fails on an import of `src/preferences`, `src/library`, `src/recommender`, `src/timer`, `src/history` or `src/storage` from `src/packs` or `src/my-actions` |
| NFR6.2 | Every element is built with u4-main-flow's element helper, which sets text with `textContent`. A source test fails on `innerHTML`, `outerHTML` or `insertAdjacentHTML` in the two folders, and a component test saves an action named with angle brackets and checks the list row and the confirmation hold it as text |
| NFR6.3 | One `checkAction` function in `src/my-actions/` trims the name and checks the limits before sending (name 1 to 60 characters, duration a whole number from 1 to 240, energy one of three); a refusal lists the fields in the same shape as InvalidActionError's `fields`, so both paths place errors the same way. The error and note sentences come from one fixed list |
| NFR7.1 | `src/styles/views.css` uses the frame's container and three width ranges; pack switches stack in one column below 640 pixels, two columns above; form fields are full width on a phone; every control has a minimum of 44 by 44 pixels. An end-to-end check at 320 pixels fails on sideways scrolling in both views |
| NFR8.1 | Component tests render each view with the real channel and the real u2-core-logic over the storage fake. Save and Delete set the shared button's `busy` while the reply is pending; a test presses twice and checks one action is saved and one delete sent. The coverage `include` of `vitest.config.ts` is extended with `src/packs/**` and `src/my-actions/**` under the unchanged 80 percent threshold |
| NFR8.2 | `tests/e2e/views.spec.ts` runs both views in a real browser. To show an added action can be suggested without depending on chance, the check switches every pack off first, so the person's own action is the only candidate, then asks for a suggestion and expects it |
| NFR8.3 | The design skill's checker runs on the views as far as it reaches them (its finish gate reads the page at load). The command and result are written in the code summary; a part it cannot check is named there |
| NFR9.1 | No dependency is added; the lock file is checked in review |

## Security Controls

- **No outside requests:** the views make none. [NFR6.1]
- **Text, never markup:** every name is set as text. [NFR6.2]
- **Validate at the boundary:** the form checks before sending and u2-core-logic checks again. [NFR6.3]
- **Fixed sentences:** notes and errors are fixed and carry no technical words. [NFR6.3]
- **Another tab:** each opening of a view reads fresh data; the views do not follow the other tab while open. [assumption]

## Assumptions & Open Questions

- The contrast test file of u4-main-flow is not edited; this Unit adds its own test that reuses the same contrast function. [assumption]
- The All-packs-off trick in the end-to-end check relies on u2-core-logic BR2.4, which keeps personal actions as candidates when every pack is off. [assumption]
