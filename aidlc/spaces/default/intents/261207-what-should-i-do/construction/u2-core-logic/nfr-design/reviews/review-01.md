## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-08T10:17:40Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u2-core-logic/nfr-design/security-design.md > Design by Requirement, NFR8.1 | The design says the Unit's folders keep 80 percent line coverage, "enforced by the foundation Unit's threshold". In the repo, vitest.config.ts sets coverage include to only src/storage and src/contracts, so src/preferences, src/library, src/recommender and src/core-logic.ts are not measured. The 80 percent threshold would pass with no coverage of this Unit's code. | Add a design step that widens the coverage include list in vitest.config.ts to the Unit's folders and file, and say the Unit's code build does this. Drop the claim that the foundation threshold already enforces it. | New |
| R-02 | Major | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u2-core-logic/nfr-design/security-design.md > NFR6.5 and Security Controls, Write failure; logical-components.md > Preferences and ActionLibrary rows | The design publishes `preferences/changed` and `library/personal-action/changed` after a successful write. The repo's MessageChannel.publish in src/contracts/channel.ts calls each listener synchronously with no try/catch. A throwing subscriber, such as AppShell replacing the card, makes the provider's request reject after the data is already saved, and it skips the later subscribers. The caller then sees a failed save, which contradicts NFR6.5. | Design how a notice failure is handled. For example, have each provider isolate a notice with try/catch so the reply still returns after a saved write, or make the shared channel's publish isolate listeners. Add a test for a throwing subscriber. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u2-core-logic/nfr-design/security-design.md > NFR2.1 and Assumptions & Open Questions | The 10 KB compressed addition has no automatic check. scripts/check-bundle-size.mjs only fails when the gzip total passes 200 KB and keeps no baseline. The design relies on "reviewed when the code is built" and a manual before-and-after read. This makes the target hard to test. | Name a repeatable check, such as a recorded baseline size in a test or script, or state plainly that 10 KB is a review-time estimate and not a build gate. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u2-core-logic/nfr-design/logical-components.md > Dependencies diagram and Layout | The Layout row says the Recommender subscribes to `preferences/changed` and `library/personal-action/changed`, but the diagram has no subscribe edge from the Recommender to the channel. In addition, `library/personal-action/changed` is not yet in src/contracts/messages.ts. The design lists it only in the functional spec additions. Because the Recommender also reads memory directly at pick time (BR3.4), the notices and the pick-time context key can disagree on who clears the shown list. | Add the subscribe edges to the diagram. State that the context key computed at pick time is the primary reset and the notice is the delete-cleanup path. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u2-core-logic/nfr-design/security-design.md > NFR6.2 and logical-components.md > Design Rules | The unreadable flag is cleared on the "next reply". The Recommender reads the providers through in-process functions. The design does not say these reads must not consume the pending flag. If they did, the person would never see the message. | State that the Recommender's in-process reads leave the pending flag alone and that only `preferences/get` and `library/personal-action/list` replies carry and clear it. Add a test for this. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261207-what-should-i-do/construction/u2-core-logic/nfr-design/security-design.md > NFR1.1, NFR1.2 | The pass criteria depend on timing and on a counting fake storage. The slowest of 100 picks under jsdom is prone to garbage-collection outliers. The storage helper is called as a module function and has no injection point, so the fake needs a spy on the helper or on localStorage, which the design does not name. | Name how storage is counted (for example a spy on `readRecord`) and use a median or a percentile for the timing. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability sensor (nfr-design, traceability.json) | passed | All 15 upstream NFR ids from security-requirements are covered, with targets. |
| repo check: package.json, vitest.config.ts, scripts/check-bundle-size.mjs | bundle check exists (200 KB gzip); coverage include covers only storage and contracts | The bundle claim holds, and the 10 KB part is not enforced. The coverage claim does not hold (see the first finding). |
| repo check: tests/unit/hardening.test.ts | contains a fetch, XMLHttpRequest, WebSocket and sendBeacon ban | The pattern for NFR6.1 exists. The design should say the Unit adds its own source scan. |

### Summary

Every NFR has a concrete, testable design, the BR ids and the in-memory-read versus channel statement are consistent with the functional design, and the component layout matches components.md (Recommender depends on ActionLibrary and Preferences). Two gaps would cause rework: the coverage threshold does not reach this Unit's code, and a throwing notice subscriber can turn a saved write into a reported failure. Both can be fixed in code generation, so the verdict is READY with two Major findings.
