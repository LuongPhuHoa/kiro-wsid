# Functional Design Questions: u5-packs-and-my-actions

Context: u5-packs-and-my-actions builds the Starter packs view (the pack switches, the eat, watch and play filter, the all-packs-off note) and the My actions view (the list, the add and edit form, the delete confirmation, the empty state). The stories and mockups settle the switches, the filter, the list and the error under a field. These two questions are what is still open.

## Q1. [Behaviour] Which fields should the add and edit form show for one of your own actions?

The stories ask for a name, a duration and an energy level. u2-core-logic can also store two optional fields: the moods (modes) the action suits, and a kind (eat, watch, play). An action with no mood fits every mood; an action with no kind is only left out when the kind filter is on.

- A. Name, duration and energy, plus the two optional fields under "More options", closed by default (recommended: the short form stays short, and the filter and moods can still use your own actions)
- B. Only name, duration and energy, as in the stories
- C. All five fields shown at once
- X. Other (please specify)

[Answer]: A

## Q2. [Behaviour] How should deleting one of your own actions be confirmed?

The mockups say a delete is confirmed, and that deleting the action on screen replaces the card after confirmation.

- A. A small inline confirmation in the row ("Delete Read 10 pages?" with Delete and Keep), so nothing pops up over the screen (recommended: calm, keyboard-friendly, no dialog)
- B. A dialog over the screen with Delete and Cancel
- C. No confirmation, with an Undo note for a few seconds instead
- X. Other (please specify)

[Answer]: A
