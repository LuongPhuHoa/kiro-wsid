# Tech Stack Decisions: u4-main-flow

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and the foundation Unit's decisions (`../../u1-foundation/nfr-requirements/tech-stack-decisions.md`). No new questions were needed: this Unit uses the stack the foundation Unit set up.

| Area | Choice | Why | Source |
|------|--------|-----|--------|
| Language | TypeScript, strict, as set up by u1-foundation | Typed message payloads from the shared contracts folder | [u1-foundation decisions] |
| UI | No UI framework: small plain functions that build elements and keep their own state, on the design skill's CSS kit and the tokens of u1-foundation | One design system, smallest bundle, as the foundation Unit and the project rule require | [u1-foundation decisions] [project rule] |
| Structure | A folder `src/app/` for the frame (AppShell, top bar, announcer, focus) and `src/main-flow/` for the four steps and the shared controls; the frame contract is the one in `src/contracts/app-frame.ts` | Matches contract C4 and the component list of `frontend-components.md` | [contract-summary: C4] |
| Messages | The shared `MessageChannel`; the screens call topics and subscribe to notices, never import the logic Units | Contract C2 and C3 | [contract-summary: C2, C3] |
| Routing | The address hash (`#/packs`, `#/insights`, `#/my-actions`) read by the frame; no router library | A few views, Back works, nothing to install | [functional-spec: W8] |
| The ring | One SVG circle drawn by the Unit; the breathing is a slow transform and opacity animation in CSS, stopped by a class when still or reduced | Only transform and opacity move, as the interaction spec says | [interaction-spec: Motion tokens] |
| Announcements | One visually hidden polite live region owned by the frame | A single place for what a screen reader hears | [NFR3.2] |
| Theme | A `data-theme` attribute on the root set from `themeOverride`, with the device's setting as the default through the media query | Follows the device and can be overridden | [functional-spec: W9] |
| Unit tests | Vitest with jsdom and its coverage report, using the real channel and the real logic Units | Already set up; 80 percent line floor | [u1-foundation decisions] |
| End-to-end checks | Playwright, as set up by u1-foundation: the main flow, a reload during a timer, reduced motion and the keyboard path | Covers what jsdom cannot | [u1-foundation decisions] |
| Design checks | The design-taste-frontend skill's own checker and finish gate | The project rule says the frontend passes its checks | [project rule] |
| Formatter and linter | Prettier and ESLint with the foundation Unit's settings | Team practice | [team-practices: Code Style] |
| New dependencies | None | Keeps the bundle small and the supply chain short | [NFR9.1] |

## Alternatives Considered

- A UI framework (React or similar): more code and weight than four small steps need, and the foundation Unit chose none. Rejected.
- A router library: three hash paths do not need one. Rejected.
- An animation library for the ring: the breathing is two CSS properties. Rejected.
- A dedicated accessibility checker: a new dependency (NFR9.1); the contrast test, the keyboard path and the design skill's finish gate cover the targets. Rejected for now.

## Assumptions & Open Questions

- Folder and file names are fixed when the code is written. [assumption]
- If the design skill's checker needs a tool that is not installed, Code Generation names the gap and asks the person before installing it. [assumption]
