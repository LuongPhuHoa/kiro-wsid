# Tech Stack Decisions: u5-packs-and-my-actions

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and the foundation Unit's decisions (`../../u1-foundation/nfr-requirements/tech-stack-decisions.md`). No new questions were needed: this Unit uses the stack u1-foundation set up and the frame and shared controls u4-main-flow built.

| Area | Choice | Why | Source |
|------|--------|-----|--------|
| Language | TypeScript, strict | Typed message payloads from the shared contracts folder | [u1-foundation decisions] |
| UI | No UI framework: small plain functions that build elements, as in u4-main-flow, using its shared controls (SwitchControl, ChoiceChipGroup, buttons, notes) and its element helper that sets text only | One design system and the same patterns as the main screen | [contract-summary: C4] [project rule] |
| Structure | A folder `src/packs/` for the Starter packs view and `src/my-actions/` for the My actions view, each mounted through the frame with `mountView` and `setTopBarLink` | Matches contract C4 and the two views of the functional spec | [contract-summary: C4] |
| Messages | The shared `MessageChannel`; the views call topics and subscribe to the `library/personal-action/changed` notice, never import the logic Units | Contract C2 | [contract-summary: C2] |
| Form | One native form with native inputs (text, number, radio, checkbox, a disclosure button); errors tied with `aria-describedby` | Keyboard and screen-reader support without a library | [NFR4.1] |
| Styles | The foundation tokens and `src/styles/main-flow.css` of u4-main-flow, plus `src/styles/views.css` for this Unit's rules | No colour outside the tokens | [u4-main-flow design] |
| Unit tests | Vitest with jsdom and its coverage report, using the real channel and the real logic Units | Already set up; 80 percent line floor | [u1-foundation decisions] |
| End-to-end checks | Playwright, as set up by u1-foundation | Covers the views in a real browser | [u1-foundation decisions] |
| Design checks | The design-taste-frontend skill's checker on the two views | The project rule says the frontend passes its checks | [project rule] |
| Formatter and linter | Prettier and ESLint with the foundation Unit's settings | Team practice | [team-practices: Code Style] |
| New dependencies | None | Keeps the bundle small and the supply chain short | [NFR9.1] |

## Alternatives Considered

- A form library: one short form with five fields does not need one. Rejected.
- A dialog for the delete confirmation: the person chose an inline confirmation (functional design Q2). Rejected.
- Virtualized list for many actions: 500 rows render well within the budget. Rejected for now.

## Assumptions & Open Questions

- Folder and file names are fixed when the code is written. [assumption]
- The design skill's finish gate reads the page as it loads (the main screen); whether it can also check the two views is settled in Code Generation, and any gap is named there. [assumption]
