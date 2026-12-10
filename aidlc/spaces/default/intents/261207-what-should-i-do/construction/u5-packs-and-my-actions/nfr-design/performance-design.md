# Performance Design: u5-packs-and-my-actions

Upstream inputs: performance-requirements, security-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR1.1 | The views are mounted at start-up but render nothing until their route opens, and the main screen never waits on them; u4-main-flow's tap-count end-to-end check runs with the views mounted and must keep passing |
| NFR2.1 | Opening a view makes its two requests at once (Starter packs: `library/packs/list` and `preferences/get`; My actions: `library/personal-action/list`), builds the content in one pass into a fragment and puts it in the page, then the frame focuses the h1. A timed component test with 500 generated personal actions fails at 200 milliseconds or more from the open to the focused h1 |
| NFR2.2 | A switch and a chip change on screen before the save is sent (and change back on failure); Save and Delete update only the affected row. A timed component test of each fails at 100 milliseconds or more, not counting the 180 millisecond knob slide |
| NFR2.3 | No library; the views reuse u4-main-flow's controls and element helper; `views.css` holds only this Unit's rules. The size is read from the foundation bundle check before and after the Unit and must stay under 10 KB gzip, with the total under 200 KB |

## Performance Controls

- **One render per open:** a view builds its content once per opening.
- **Row-level updates:** a save or a delete touches one row, never the whole list.
- **Notices only while open:** the `library/personal-action/changed` subscription is made when My actions opens and released when it closes.
- **No timers:** the views set no interval.

## Assumptions & Open Questions

- The budgets are targets for an ordinary device and are not user-facing promises. [assumption]
- Scalability, reliability and observability designs are not produced for a screen Unit. [assumption]
