# Performance Design: u4-main-flow

Upstream inputs: performance-requirements, security-requirements and tech-stack-decisions (`../nfr-requirements/`), functional spec (`../functional-design/functional-spec.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This design stage asked no questions: the requirements already fix the stack and the budgets.

## Design by Requirement

| Requirement | Design solution |
|-------------|-----------------|
| NFR1.1 | Energy and Mode come preselected from `preferences/get` (Medium and Change of pace on a first visit), so a first visit needs a time chip and the main button, and a returning visit needs the main button. An end-to-end check counts the taps in both cases |
| NFR1.2 | A press builds the card in one synchronous pass after the reply: create the elements, put them in place, move focus to Start. The 150 millisecond budget ends when the card is in the page and focus has moved; the fade and rise that follow are not counted. A timed component test with the real channel and the real logic Units measures from the press to that point and fails at 150 milliseconds or more |
| NFR2.1 | Start-up does three things only: apply the saved theme and still setting, show the Context step, and ask `preferences/get` and `timer/get`. Fonts are local files already in the bundle, and the heading entrance starts at once and does not delay the rows being usable. An end-to-end check on the built preview, with a throttled profile of about 1.6 Mbps and 150 milliseconds of delay, fails if the main button cannot be focused within 2 seconds |
| NFR2.2 | No framework and no library. The frame, the steps and the controls are small functions; the stylesheet reuses the foundation tokens and adds only this Unit's rules. The size is read from the foundation bundle check before and after the Unit, and the Unit's addition must stay under 25 KB (gzip) with the total under 200 KB |
| NFR2.3 | Only `transform` and `opacity` are animated, the ring is one SVG circle that is never resized, and the layout of rows already on screen never changes when a card, a note or the ring text arrives (space for the note is reserved or the note is inserted below). The ring updates the time text once a second from `timer/tick` and nothing else. A layout-shift check in the end-to-end test fails at 0.1 or more, and a timed test of one ring update fails at 4 milliseconds or more |

## Performance Controls

- **One reply, one render:** a newer request drops an older reply, so the screen never draws twice for one press.
- **No timers of the screen's own:** the ring reads `timer/tick`; the screen sets no interval.
- **Notices are released:** subscriptions to notices are removed when the main view is removed, so views do not pile up listeners.
- **Text only:** the time text is set with one text update, not by rebuilding the ring.
- **Entrance once:** the load entrance runs once per page load and not on step changes; step changes use the quick fade and 12 pixel rise only.

## Assumptions & Open Questions

- The throttle profile and the budgets are targets for an ordinary device and are not user-facing promises. [assumption]
- Scalability, reliability and observability designs are not produced for a screen Unit. [assumption]
