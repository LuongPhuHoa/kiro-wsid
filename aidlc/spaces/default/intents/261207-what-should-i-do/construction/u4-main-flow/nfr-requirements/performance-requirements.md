# Performance Requirements: u4-main-flow

Upstream inputs: functional spec (`../functional-design/functional-spec.md`), requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). This Unit is the screen layer. No questions were needed: the stack, the bundle budget and the browsers are fixed by u1-foundation, and every figure below follows from them or is marked as an assumption.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR1.1 | A returning person gets a suggestion in one tap (the main button) and a first-time person in two (a time chip, then the main button), because Energy and Mode are preselected; never more than 3 taps from opening the app. | [requirements: NFR1] [stories: AC2.1.2] [functional-spec: W2, W3] |
| NFR1.2 | From the press of the main button, Try another or a reason chip to the new card on screen takes at most 150 milliseconds on an ordinary laptop or phone, of which the logic of u2-core-logic uses at most 50. | [requirements: NFR1] [assumption] |
| NFR2.1 | The main screen is usable within 2 seconds on an ordinary connection: the Context step can be operated (rows shown, main button focusable) within 2 seconds of the page request, with the saved choices already selected. An ordinary connection is taken as a throttled test profile of about 1.6 Mbps and 150 milliseconds of delay. | [requirements: NFR2] [assumption: profile] |
| NFR2.2 | This Unit adds at most 25 KB (gzip) of code and styles to the bundle, and the whole bundle stays within the 200 KB check of u1-foundation. Fonts are the saved files of u1-foundation and no outside request is made. | [requirements: NFR2] [u1-foundation decisions] [assumption: 25 KB] |
| NFR2.3 | Showing the entrance, a new card, a step change or a ring update moves only transform and opacity, causes no layout shift of content already on screen (layout shift score under 0.1), and the ring redraw at one update a second takes under 4 milliseconds. | [requirements: NFR2] [interaction-spec: Motion tokens] [assumption] |

## How each is checked

- NFR1.1: an end-to-end check taps through the flow and counts the taps for a first visit and a returning visit.
- NFR1.2 and NFR2.3: a timed component test with the real channel and the real logic Units measures the press to the new card; a layout-shift check runs in the end-to-end test.
- NFR2.1: the end-to-end check measures the time until the main button can be focused in a throttled profile on the built preview.
- NFR2.2: the foundation Unit's bundle check (`scripts/check-bundle-size.mjs`) runs in the build; the size before and after this Unit is read from its output.

## Assumptions & Open Questions

- The throttle profile, 25 KB and 150 milliseconds are targets for this app on an ordinary device, checked with simple measurements; they are not user-facing promises. [assumption]
- Scalability, reliability and observability documents are not produced for a screen Unit: the app keeps no server and no logs. [assumption]
