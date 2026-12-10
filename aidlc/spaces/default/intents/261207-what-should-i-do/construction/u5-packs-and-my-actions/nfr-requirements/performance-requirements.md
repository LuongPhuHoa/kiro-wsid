# Performance Requirements: u5-packs-and-my-actions

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This Unit adds two views to the screen layer. No questions were needed: the stack, the bundle budget and the browsers are fixed by u1-foundation and u4-main-flow, and every figure below follows from them or is marked as an assumption.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR1.1 | The views are never on the path to a first suggestion: the main screen needs no visit to Starter packs or My actions, so the 3-tap target of the main screen is unchanged. | [requirements: NFR1] [functional-spec: Scope] |
| NFR2.1 | Opening either view shows its heading and its content (or its empty state) within 200 milliseconds of the link press on an ordinary laptop or phone, with up to 500 personal actions in the list. The time ends when the content is in the page and focus is on the h1. | [requirements: NFR2] [assumption: 500 actions, same bound as u2-core-logic] |
| NFR2.2 | A switch, a filter chip, a Save or a Delete shows its result within 100 milliseconds of the press, not counting the switch knob's 180 millisecond slide. | [requirements: NFR2] [assumption] |
| NFR2.3 | This Unit adds at most 10 KB (gzip) of code and styles to the bundle, and the whole bundle stays within the 200 KB check of u1-foundation. | [requirements: NFR2] [u1-foundation decisions] [assumption: 10 KB] |

## How each is checked

- NFR1.1: the tap-count end-to-end check of u4-main-flow keeps passing with this Unit's views mounted.
- NFR2.1 and NFR2.2: timed component tests with the real channel and the real logic Units over the storage fake; the 500-action list is generated in the test.
- NFR2.3: the foundation bundle check runs in the build, and the size is read before and after this Unit.

## Assumptions & Open Questions

- The figures are targets for the logic and drawing alone on an ordinary device, checked with simple timed tests; they are not user-facing promises. [assumption]
- Scalability, reliability and observability documents are not produced for a screen Unit: the app keeps no server and no logs. [assumption]
