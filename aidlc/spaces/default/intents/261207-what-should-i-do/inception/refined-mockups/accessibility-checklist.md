# Accessibility Checklist: What Should I Do

Upstream inputs: wireframes and user-flow (`../../ideation/rough-mockups/`), stories (`../user-stories/stories.md`), requirements (`../requirements-analysis/requirements.md`) and team-practices (`../practices-discovery/team-practices.md`). Target: WCAG 2.1 level AA, keyboard-only use and reduced motion respected. [NFR3] [NFR4] [NFR5]

## Perceivable

- [ ] Text contrast is 4.5:1 or better; body text in the ink colour on the ground is about 8:1 in light mode and the same pair in dark mode. [US6.1 AC6.1.3]
- [ ] Muted labels (#7a6551 on #fffdf0, #d4ccbd on #5c4534) are at least 4.5:1.
- [ ] Selected state shows a check mark as well as fill, never colour alone.
- [ ] No images carry words; every icon-only control has a name (still control, theme switch, back).
- [ ] Nothing flashes more than 3 times a second.

## Operable

- [ ] Every function works by keyboard: Tab through rows, arrow keys within a chip row, Enter or Space on buttons. [US1.2 AC1.2.3]
- [ ] Visible focus ring: 2 px in the action colour, 2 px off the control, never removed.
- [ ] A skip link is the first focusable element and jumps to the main content.
- [ ] Focus order follows the visual order; after Try another focus stays on the new card; after Done focus lands on Another one. [US2.5 AC2.5.3] [US5.2 AC5.2.3]
- [ ] Tap targets are at least 44 by 44 pixels, with 8 px between neighbours. [Q6]
- [ ] No time limit is imposed on the person; the timer is their own and can be paused.
- [ ] Anything moving longer than 5 seconds has the round still control. [Q4]

## Understandable

- [ ] The page language is set; the h1 is the one question or the action name; headings go in order.
- [ ] Every chip row has a visible label; the main button explains why it is not ready ("Choose a time first"). [US1.1 AC1.1.3]
- [ ] Errors name the field and the fix and keep what was typed (personal actions). [US7.1 AC7.1.2]
- [ ] No guilt wording after Try another or Stop; the reasons row can be ignored. [US2.4 AC2.4.3]

## Robust

- [ ] Native buttons and inputs first; ARIA only where needed: radiogroup for chips, switch for packs, timer for the ring.
- [ ] The timer announces only on pause, resume and end, never every second. [US4.1 AC4.1.3]
- [ ] A new suggestion is announced politely.

## Motion and reduced motion

- [ ] When the device asks for reduced motion: the ring, ambient movement, transitions and entrance are still, and nothing stays hidden. [US6.3 AC6.3.2]
- [ ] Everything still works with reduced motion on. [US6.3 AC6.3.3]
- [ ] The still control's choice is remembered on the device. [Q4]

## Screen-reader notes per screen

| Screen | Heading | Landmarks | Keyboard entry |
|--------|---------|-----------|----------------|
| Context | h1 "How much time and energy do you have right now?" | header, main | First time chip |
| Suggestion | h1 the action name | header, main | Start button |
| Timer | h1 the action name | header, main | Pause button |
| Done | h1 "Nicely done." | main | Another one |
| Starter packs | h1 "Starter packs" | header, main | Back link |
| Insights, My actions | h1 the screen name | header, main | Back link |

## Responsive checks

- [ ] No sideways scroll at 320, 390, 640, 768, 1024 and 1440 wide. [Q6]
- [ ] Phone layout is one column with full-width buttons.
- [ ] Zoom to 200 percent keeps every function reachable.

## Assumptions & Open Questions

- Real contrast ratios are verified with the design skill's checks in Code Generation; the values above are estimates from the token pairs. [assumption]
