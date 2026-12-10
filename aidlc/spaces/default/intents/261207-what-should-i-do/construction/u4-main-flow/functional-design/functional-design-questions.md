# Functional Design Questions: u4-main-flow

Context: u4-main-flow is the main screen and the app frame: the Context, Suggestion, Timer and Done steps, the top bar, the theme switch and the calm motion. The rows, the buttons, every state, the focus rules, the soft ending, reloads and the quiet completion are already settled in the stories and the mockups. This one question is what is still open for the behaviour.

## Q1. [Behaviour] What should choosing a reason (too tired, not in the mood, not possible now) do?

After Try another, the new card shows an optional row of reasons about the card that was just replaced. The person can ignore it. The Unit u2-core-logic already uses the reason: "too tired" prefers a lower-energy action for this visit, and the other two have no effect on the pick.

- A. It replaces the card at once with another suggestion that takes the reason into account, and the row does not appear again until the next Try another (recommended: the person says why and gets a better one straight away, with no extra press)
- B. It is remembered and applied the next time the person presses Try another; the card on screen stays
- C. It only closes the row; the reason is not used
- X. Other (please specify)

[Answer]: A
