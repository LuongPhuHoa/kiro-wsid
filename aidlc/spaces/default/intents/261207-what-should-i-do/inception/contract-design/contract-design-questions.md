# Contract Design Questions

Context: there is no server and no outside consumer. The boundaries are between Units inside one web app: u1 gives u2 and u3 a storage helper; u2 and u3 give u4, u5 and u6 their logic; u4 gives u5 and u6 the app frame and shared controls. The team practice is to write each part's tests after building it.

## Q1. [Architecture] Does any Unit expose an API to the outside?

- A. No: everything runs in the person's browser; there is no public or partner API
- B. Yes (please describe under Other)
- X. Other (please specify)

[Answer]: A

## Q2. [Architecture] How should Units call each other across a boundary?

- A. Plain in-code calls through typed interfaces that each providing Unit publishes; no network, no events
- B. A message channel between Units
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q3. [Architecture] Who owns each contract, and how do changes work?

- A. The providing Unit owns its contract; a change that breaks a consumer is agreed with the consumer's Unit first and made in the same piece of work; added fields are safe because consumers ignore fields they do not know
- B. A shared contracts folder owned by u1-foundation
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q4. [Architecture] How should failures cross a boundary?

Unreadable saved data, a missing action, or no match must not stop the app.

- A. Every call returns a result that says success or names a plain failure (unreadable data, not found, nothing fits); nothing is thrown across a boundary; the caller shows the kind message from the mockups
- B. Calls throw errors that the caller catches
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q5. [Architecture] Follow-up: how should the Q2 answer be settled against Domain Design's ADR-003?

ADR-003 chose direct in-process calls between components and rejected a message channel. A message channel would reverse that decision.

- A. Keep ADR-003: use direct in-process calls between Units, and treat Q2 as answered "plain in-code calls"
- B. Switch to a message channel between Units, and record in the contracts that it replaces ADR-003 (the component catalogue stays as it is, and the Units are unchanged)
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
