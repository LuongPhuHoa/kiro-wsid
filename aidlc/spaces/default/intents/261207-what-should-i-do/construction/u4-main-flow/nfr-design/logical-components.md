# Logical Components: u4-main-flow

Upstream inputs: security-requirements, performance-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`), frontend components (`../functional-design/frontend-components.md`) and the component catalogue (`../../../inception/domain-design/components.md`). This is the code layout the build follows. It adds no new deployed part: everything runs inside the one static web app.

## Layout

| Logical component | Folder | Owns | Talks to |
|-------------------|--------|------|----------|
| Frame (AppShell, TopBar, ThemeSwitch, LiveAnnouncer, FocusManager) | `src/app/` | the current step, the saved choices in memory, hash routing, the view registry of contract C4, the announcer, focus moves | channel; the views mounted by other Units |
| Shared controls | `src/main-flow/controls/` | ChoiceChipGroup, SwitchControl, PrimaryButton, SecondaryButton, KindNote, StatusNote (plain functions that return elements) | none |
| Steps | `src/main-flow/` (one file each: context, suggestion, timer, done) | what each step shows and sends | channel, through the frame |
| Ring | `src/main-flow/timer-ring.ts` | the SVG circle, its breathing class, the time text | none |
| Notes | `src/main-flow/notes.ts` | the fixed sentences for notes and messages | none |
| Styles | `src/styles/` (existing tokens and base) plus `src/styles/main-flow.css` | this Unit's rules, using only tokens | none |
| Wiring | `src/main.ts` | starts the frame after the logic Units are registered | frame |

## Dependencies

```mermaid
graph TD
  Main[main.ts] --> Frame
  Frame --> Steps
  Frame --> Controls[Shared controls]
  Steps --> Controls
  Steps --> Ring
  Steps --> Notes
  Frame --> Channel[message channel]
  Steps --> Channel
```
<!-- Text fallback: main.ts starts the frame. The frame uses the steps and the shared controls. The steps use the shared controls, the ring and the notes. The frame and the steps talk over the message channel. -->

## Design Rules

- Build order inside the Unit: the Context step, then the Suggestion step, then the Timer step, then the Done step, then the top bar and theme. [story map: Implementation Order]
- Steps never call one another; the frame owns which step is shown and passes it what to show. [frontend-components: State and data flow]
- Only the frame holds the focus rules; a step names its focus target and the frame moves focus. [NFR4.1]
- Only `src/contracts` types are imported from other Units; no step imports `src/preferences`, `src/library`, `src/recommender`, `src/timer` or `src/history`. A source test checks it. [NFR6.1]
- The frame provides the view-mounting functions of contract C4 (`mountView`, `setTopBarLink`, `moveFocus`, `announce`) through `src/contracts/app-frame.ts`; the controls are the shared controls listed in C4. [contract-summary: C4]
- `src/main.ts` registers the logic Units first (already done by earlier Units) and starts the frame after, so the first `preferences/get` and `timer/get` find their providers.
- Every interactive element gets a `data-testid` from the table in `frontend-components.md`. [NFR8.2]

## Assumptions & Open Questions

- Folder and file names follow the foundation Unit's `src/<area>/` layout; the final names are fixed when the code is written. [assumption]
- `src/contracts/app-frame.ts` already holds the frame types from u1-foundation; if a function needed here is missing, Code Generation adds it there as a contract addition and names it in the code summary. [assumption]
