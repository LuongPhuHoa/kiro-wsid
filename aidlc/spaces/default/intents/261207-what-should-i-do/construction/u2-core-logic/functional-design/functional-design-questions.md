# Functional Design Questions: u2-core-logic

Context: u2-core-logic holds the rules and data behind the suggestions: Preferences, ActionLibrary and Recommender. The matching rule, the closest-fit order, the no-repeat rule, unlimited rerolls, the five starter packs and the fallbacks for unreadable data are already settled in the requirements and the stories. These three questions are what is still open for the rules.

## Q1. [Rules] What limits should a personal action have?

The stories require a name and a duration above zero. A limit on size keeps the list and the screen tidy.

- A. Name up to 60 characters, duration from 1 to 240 minutes (recommended: fits every time choice, keeps cards readable)
- B. Name up to 100 characters, duration from 1 to 480 minutes
- C. No upper limits, only a name and a duration above zero
- X. Other (please specify)

[Answer]: A

## Q2. [Rules] What should happen when someone adds a personal action with the same name as one they already have?

- A. Allow it: two actions can share a name, each has its own id (recommended: simplest, nothing is blocked)
- B. Allow it but show a gentle note that the name already exists
- C. Do not allow it and ask for a different name
- X. Other (please specify)

[Answer]: A

## Q3. [Behaviour] Should the optional reason on Try another (too tired, not in the mood, not possible now) change the next suggestion?

- A. No. The reason is accepted and ignored, so nothing is stored and nothing changes (recommended: matches the scope, which leaves personalization out)
- B. Yes, for the current visit only: "too tired" prefers lower energy, the others have no effect, and nothing is saved
- X. Other (please specify)

[Answer]: B
