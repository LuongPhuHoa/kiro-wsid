# Logical Components: u5-packs-and-my-actions

Upstream inputs: security-requirements, performance-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`), frontend components (`../functional-design/frontend-components.md`) and the component catalogue (`../../../inception/domain-design/components.md`). This is the code layout the build follows. It adds no new deployed part.

## Layout

| Logical component | Folder | Owns | Talks to |
|-------------------|--------|------|----------|
| Starter packs view | `src/packs/` | the pack switch list, the kind filter, the all-packs-off note | channel; the frame (mountView, setTopBarLink, announce, moveFocus) |
| My actions view | `src/my-actions/` | the list and rows, the inline delete confirmation, the form with More options, `checkAction`, the empty state | channel; the frame |
| Notes | `src/packs/notes.ts`, `src/my-actions/notes.ts` | the fixed sentences of each view | none |
| Styles | `src/styles/views.css` | this Unit's rules, using only tokens | none |
| Registration | `src/views.ts` | `registerViews(frame, channel)`: mounts both views and sets both top bar links | frame |
| Wiring | `src/main.ts` | calls `registerViews` with the frame `startApp` returns | registration |

## Dependencies

```mermaid
graph TD
  Main[main.ts] --> Registration[views.ts]
  Registration --> Packs[Starter packs view]
  Registration --> MyActions[My actions view]
  Packs --> Controls[shared controls of u4]
  MyActions --> Controls
  Packs --> Channel[message channel]
  MyActions --> Channel
  Registration --> Frame[app frame of u4]
```
<!-- Text fallback: main.ts calls the registration, which mounts the Starter packs and My actions views on the app frame. Both views use the shared controls of u4-main-flow and talk over the message channel. -->

## Design Rules

- Build order: the Starter packs view, then My actions, then the registration and wiring. [story map: Implementation Order]
- The views talk to the logic only over the channel and to the frame only through contract C4 (`AppFrame`). They import the shared controls from `src/main-flow/controls`, which contract C4 names as shared. [contract-summary: C4]
- No view imports the other; each reads fresh data when it opens.
- `src/main.ts` is the only existing file this Unit changes besides `vitest.config.ts`; the frame's files of u4-main-flow are not edited.
- Every interactive element gets a `data-testid` from the table in `frontend-components.md`. [NFR8.2]

## Assumptions & Open Questions

- If `startApp` does not return the frame in a form the registration can use, Code Generation adds the smallest change needed and names it in the code summary. [assumption]
