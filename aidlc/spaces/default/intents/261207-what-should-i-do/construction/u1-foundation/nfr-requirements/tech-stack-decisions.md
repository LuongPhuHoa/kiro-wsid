# Tech Stack Decisions: u1-foundation

Upstream inputs: requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). Choices come from `nfr-requirements-questions.md`.

| Area | Choice | Why | Source |
|------|--------|-----|--------|
| Language | TypeScript | Typed interfaces for the contracts between Units; the team practice names Prettier and ESLint for JS and TS | [team-practices: Code Style] |
| Build and dev server | Vite, producing a static bundle | Smallest bundle, no server, one static web app | [Q1] [unit-of-work-dependency: Q3] |
| UI | No UI framework; plain components on the design skill's own CSS kit and tokens | Keeps one design system, as the skill and the project rule require | [Q1] [project rule] |
| Design tokens | Dealt by the design-taste-frontend skill: cream and brown palette, Instrument Sans with DM Mono, soft radius | The person asked for the Susurrus mood and left the pairing to the skill | [refined-mockups: Q3 Q6] |
| Fonts | Font files saved with the app; no font service | A font service adds a connection that costs time and can shift text, and the person chose the saved-fonts option | [Q3] |
| Saved data | The browser's local storage through one small helper, one record per name | Data stays on the device, with no server | [requirements: NFR6] [contract-summary: C1] |
| Unit tests | Vitest with its coverage report | Fast, TypeScript-friendly, built-in coverage | [Q2] |
| End-to-end checks | Playwright, a few checks of the main flow | Covers the screens and the timer reload | [Q2] |
| Formatter and linter | Prettier and ESLint with standard settings | Team practice | [team-practices: Code Style] |
| Coverage floor | 80 percent line coverage, failing the check below it | Team practice | [team-practices: Testing Posture] |
| Browsers | Latest two versions of Chrome, Edge, Firefox and Safari | Person's answer | [Q5] |
| Hosting | None for now | No deployment decided | [team-practices: Deployment] |

## Alternatives Considered

- Next.js static export: supported by the skill but brings React and a heavier bundle than the static page needs. [Q1]
- Plain HTML and JavaScript with no build: smallest, but no types and harder to test the contracts. [Q1]
- Vitest only: less to install, but no end-to-end check of the timer reload. [Q2]
- Google Fonts: easier, but it adds an outside connection that affects speed and layout shift. [Q3]

## Decision Notes

- The person first chose Google Fonts, then asked for the fonts to be saved with the app if loading from a service affects performance; it does, so the fonts are saved with the app. [Q3]
- The design skill's token output links Google Fonts; the saved-font setup replaces those links with the local font files. [Q3] [assumption]

## Assumptions & Open Questions

- Exact versions are chosen when the project is set up, then pinned. [assumption]
