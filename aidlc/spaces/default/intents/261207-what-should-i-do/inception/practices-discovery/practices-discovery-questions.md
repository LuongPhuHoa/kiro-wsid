# Practices Discovery Questions

Context: there is no code yet, so these answers set how this project is built. The suggestions come from the framework defaults, fitted to a solo builder with no paid services.

## Q1. [Delivery] How should work be saved and merged?

There is no git in this project yet.

- A. Work directly on one main branch; if git is added later, keep one branch called main and merge small changes into it
- B. Use short-lived feature branches merged into main
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q2. [Delivery] Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in.

- A. Yes: first slice is pick a context, get one action, press Start, Reroll or Done, with data saved on the device
- B. No: build the features one by one
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q3. [Quality] When should tests be written?

- A. After each part is built: build a part, then write and run its tests (the framework default)
- B. Before each part (test-driven): write a failing test first, then the code
- C. Mixed (please describe under Other)
- X. Other (please specify)

[Answer]: A

## Q4. [Delivery] How should releases to a live site work?

- A. Deploy to a free static host whenever work is merged; no separate production approval since I am the only person
- B. Deploy to a free static host on merge, with a manual production step I trigger
- C. No deployment for now
- X. Other (please specify)

[Answer]: C

## Q5. [Engineering] What code style rules apply?

The design-taste-frontend skill already governs frontend design and implementation.

- A. Use Prettier and ESLint with their standard settings, and the language's usual naming (camelCase)
- B. No automatic formatter; keep it simple
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
