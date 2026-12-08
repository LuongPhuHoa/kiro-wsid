# Rough Mockups Questions

Context: the first version is a web app for phones and desktops with a calm, relaxed, interactive feel, built with the design-taste-frontend skill (project rule). Must-haves: context selector, one-action card with Start, Reroll and Done, starter packs, and a mini timer.

## Q1. [Design] How should the screens be organised?

IDEA.md says the main screen should stay focused on "how much time and energy do you have right now?" and a single recommendation card.

- A. One main screen that moves from "pick your time, energy and mood" to the one recommended card and its timer, with starter packs reachable from a small menu
- B. Separate screens: Context, then Suggestion, then Timer, then Done
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Design] What should happen when the person presses Reroll or Done?

The idea says no guilt trips or punitive UI when someone rerolls or skips.

- A. Reroll swaps the card with a soft transition and offers an optional, skippable "why?" chip row; Done shows a quiet, warm completion moment with no streaks
- B. Reroll swaps the card silently with no "why?" prompt; Done shows a quiet completion moment
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Design] What mood should the look and feel have?

The design-taste-frontend skill deals a palette and typeface pairing for the trade, so this sets the direction, not the exact colours.

- A. Soft and light: warm off-white ground, gentle natural colours, generous space
- B. Soft and dark: dim, low-contrast evening feel with warm accents
- C. Both: light by day, dark by evening, following the device setting
- D. Not yet defined
- X. Other (please specify)

[Answer]: C

## Q4. [Design] How much motion and interaction should there be?

Motion must stay calm and respect people who turn animation off.

- A. Quiet micro-interactions only: gentle hover and press feedback, one soft entrance on load, one calm moment when an action is completed
- B. Richer: add a slowly breathing timer ring and light ambient movement in the background
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q5. [Design] Which devices and accessibility level must be supported?

- A. Phone first, then desktop; WCAG 2.1 AA, keyboard-only use, and reduced-motion respected
- B. Desktop first, then phone; WCAG 2.1 AA, keyboard-only use, and reduced-motion respected
- C. Not yet defined
- X. Other (please specify)

[Answer]: B

## Q6. [Design] Are there existing brand guidelines or a design system to follow?

- A. None: the design skill's own dealt palette, type and components are the system
- B. Yes (please describe under Other)
- X. Other (please specify)

[Answer]: B. Follow the web style: https://susurrus.vercel.app/

## Q7. [Design] Follow-up: how should the Susurrus style combine with light and dark modes?

I read the public page and its stylesheet at that address. It uses a warm cream ground (#fffdf0), a brown ink colour (#5c4534), a serif typeface (Crimson Text) and a script typeface (Alex Brush), and it is a single full-screen interactive experience. That is a light-only look, while Q3 asked for light by day and dark by evening. I will take the mood, palette and type direction only, never its code, copy or pictures.

- A. Light mode uses the Susurrus cream, brown and serif look; dark mode is a warm evening version of the same palette and type
- B. Light mode only, using the Susurrus look
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
