# User Stories: What Should I Do

Upstream inputs: requirements (`../requirements-analysis/requirements.md`) and team-practices (`../practices-discovery/team-practices.md`). Persona: Everyday Decider (`personas.md`). Stories follow the user journey and use MoSCoW priority. [Q1] [Q2] [Q4]

Matching rule used by the acceptance criteria [Q5]:

- Time fits when the action's duration is at or below the chosen time; "open-ended" matches any duration.
- Energy fits when the action's energy tag equals the chosen energy or is lower (low is below medium, medium is below high).
- Mode fits when the action carries the chosen mode tag; a personal action with no mode tag fits any mode.
- Closest fit: relax mode first, then energy by one level, then time up to 5 minutes longer.

Action catalog rule used by the criteria [Q6]: each action has a name, a duration, an energy tag, one or more mode tags and a short reason; each starter pack has at least 10 actions; every time, energy and mode combination has at least 2 matching actions across all packs.

## Group 1: Choose the context

### US1.1 Pick the time available (Must)

As an Everyday Decider, I want to say how much time I have, so that I only see actions that fit. Source: FR1.1.

- AC1.1.1 Given the app is open, When I look at the time row, Then I can choose 5 minutes, 15 minutes, 30 minutes, 1 hour or open-ended.
- AC1.1.2 Given I chose 15 minutes, When a suggestion appears, Then its duration is 15 minutes or less.
- AC1.1.3 Given I have chosen no time yet, When I try to ask for an action, Then the app asks me to choose a time and keeps my other choices.

### US1.2 Pick energy and mode (Must)

As an Everyday Decider, I want to say my energy and mood, so that the action suits how I feel. Source: FR1.2, FR1.3.

- AC1.2.1 Given the app is open, When I look at the energy row, Then I can choose low, medium or high.
- AC1.2.2 Given the app is open, When I look at the mode row, Then I can choose need focus, need to unwind, bored or stuck, or want a change of pace.
- AC1.2.3 Given I use only the keyboard, When I move through the rows, Then each row is one group I can choose from with the arrow keys.

### US1.3 Remember my latest choices (Must)

As an Everyday Decider, I want the app to remember my last choices, so that I do not repeat myself. Source: FR1.4, NFR6.

- AC1.3.1 Given I chose a time, energy and mode, When I reopen the app, Then my last choices are selected.
- AC1.3.2 Given this is my first visit, When the app opens, Then nothing is selected and no sign-up is asked for.
- AC1.3.3 Given my saved data is unreadable, When the app opens, Then it shows a plain message and starts with the starter packs and nothing selected.

## Group 2: Get one action

### US2.1 See one action with a reason (Must)

As an Everyday Decider, I want one action with a short reason and a duration, so that I can start without choosing. Source: FR2.1, NFR1.

- AC2.1.1 Given I chose a time, energy and mode, When I press the main button, Then exactly one action appears with a short reason and its duration.
- AC2.1.2 Given my last choices are remembered, When I open the app and press the main button, Then a suggestion appears after that one tap.
- AC2.1.3 Given a suggestion is on screen, When I use only the keyboard, Then I can reach Start, Try another and Done.

### US2.2 Pick fairly among matches (Must)

As an Everyday Decider, I want a varied pick, so that I am not shown the same action again and again. Source: FR2.2.

- AC2.2.1 Given several actions match my context, When I ask for an action, Then one of the matching actions is chosen at random.
- AC2.2.2 Given an action was just shown, When I ask for another with the same context and more than one action matches, Then a different action is shown.
- AC2.2.3 Given exactly one action matches, When I ask for another, Then the same action is shown with a kind note that it is the only fit.

### US2.3 Get the closest fit (Must)

As an Everyday Decider, I want something close when nothing fits exactly, so that I never reach a dead end. Source: FR2.3.

- AC2.3.1 Given no action matches my context, When I ask for an action, Then the app relaxes mode first, then energy by one level, then time up to 5 minutes longer, and shows the first action found with a kind note.
- AC2.3.2 Given the closest fit is shown, When I read the note, Then it says which choice was relaxed and offers to change my context.
- AC2.3.3 Given no action fits even after relaxing, When I ask for an action, Then the app shows a kind message and keeps my choices.

### US2.4 Ask for another with an optional reason (Must)

As an Everyday Decider, I want to ask for another action without being judged, so that I stay relaxed. Source: FR2.4.

- AC2.4.1 Given a suggestion is shown, When I press Try another, Then a different action replaces it with a soft transition.
- AC2.4.2 Given I pressed Try another, When the new card appears, Then an optional row offers reasons (too tired, not in the mood, not possible now) that I can ignore.
- AC2.4.3 Given I ignore the reasons row, When I continue, Then nothing is blocked and no message about it is shown.

### US2.5 Reroll without limits (Must)

As an Everyday Decider, I want unlimited rerolls with no counter, so that I never feel punished. Source: FR2.5.

- AC2.5.1 Given I have pressed Try another many times, When I press it again, Then a new action appears and no count is shown.
- AC2.5.2 Given every matching action has been shown, When I press Try another, Then the cycle starts again.
- AC2.5.3 Given I only use the keyboard, When I press Try another repeatedly, Then focus stays on a control of the new card.

## Group 3: Starter packs

### US3.1 Start with five packs (Must)

As an Everyday Decider, I want ready-made actions, so that I get value with no setup. Source: FR3.1, FR3.3.

- AC3.1.1 Given this is my first visit, When I ask for an action, Then it comes from the starter packs (Deep Work Warmup, Quick Reset, Tiny Tidy, Creative Spark, Weekend Leisure), which are on by default.
- AC3.1.2 Given any starter pack, When I count its actions, Then it holds at least 10 actions.
- AC3.1.3 Given any time, energy and mode combination, When I count the matching actions across all packs, Then there are at least 2.

### US3.2 Switch packs on or off (Must)

As an Everyday Decider, I want to choose which packs I use, so that suggestions suit me. Source: FR3.2.

- AC3.2.1 Given the Starter packs screen, When I switch a pack off, Then its actions no longer appear in suggestions.
- AC3.2.2 Given I switched packs, When I reopen the app, Then my choice is remembered.
- AC3.2.3 Given I switched every pack off, When I ask for an action, Then a kind note offers to turn one on.

### US3.3 Filter by eat, watch or play (Should)

As an Everyday Decider, I want to narrow actions to eating, watching or playing, so that I find what fits my mood. Source: FR3.4.

- AC3.3.1 Given the Starter packs screen, When I choose Eat, Watch or Play, Then only actions in that category appear in suggestions.
- AC3.3.2 Given I chose All, When I ask for an action, Then the filter is not applied.
- AC3.3.3 Given a filter leaves no action that fits, When I ask for an action, Then the closest-fit behaviour of US2.3 applies.

## Group 4: Run the timer

### US4.1 Start the timer (Must)

As an Everyday Decider, I want a timer for the action, so that I keep momentum. Source: FR4.1.

- AC4.1.1 Given a suggestion with a duration, When I press Start, Then a countdown for that duration begins.
- AC4.1.2 Given the timer is running, When I look at it, Then I see the time left inside a ring.
- AC4.1.3 Given I use a screen reader, When the timer runs, Then it does not announce every second.

### US4.2 Pause, resume and stop (Must)

As an Everyday Decider, I want to pause and stop, so that life can interrupt me. Source: FR4.2, FR4.3.

- AC4.2.1 Given the timer is running, When I press Pause, Then it stops and shows Resume.
- AC4.2.2 Given the timer is paused, When I press Resume, Then it continues from the time left.
- AC4.2.3 Given the timer is running or paused, When I press Stop, Then I return to the action card and the action is not counted as done.

### US4.3 Time ends gently (Must)

As an Everyday Decider, I want a soft ending, so that I am not startled. Source: FR4.4.

- AC4.3.1 Given the countdown reaches zero, When it ends, Then a soft message appears with no sound and offers Done or "5 more minutes".
- AC4.3.2 Given I choose "5 more minutes", When I do it again later, Then another 5 minutes start each time.
- AC4.3.3 Given I press Done on the end message, When it is accepted, Then the completion moment of US5.1 appears.

### US4.4 Open-ended time counts up (Must)

As an Everyday Decider, I want an open-ended timer to count up, so that I am not rushed. Source: FR4.5.

- AC4.4.1 Given I chose open-ended time, When I press Start, Then the timer counts up with no end.
- AC4.4.2 Given an open-ended timer is running, When I press Done, Then the completion moment appears.
- AC4.4.3 Given an open-ended timer is running, When I press Pause, Then it stops counting and can resume.

### US4.5 Reload keeps my timer (Must)

As an Everyday Decider, I want a reload not to lose my timer, so that I am not frustrated. Source: FR4.6.

- AC4.5.1 Given a timer is running, When I reload the page, Then the timer resumes with the time left.
- AC4.5.2 Given a timer was paused, When I reload, Then it stays paused with the time left.
- AC4.5.3 Given the time would have ended while the page was closed, When I reopen the app, Then the end message of US4.3 appears.

## Group 5: Finish

### US5.1 Mark it done calmly (Must)

As an Everyday Decider, I want a quiet completion, so that I feel progress without pressure. Source: FR2.6, FR5.1.

- AC5.1.1 Given an action is shown or running, When I press Done, Then a quiet, warm message appears.
- AC5.1.2 Given the completion message, When I read it, Then it shows no streak, score or counter.
- AC5.1.3 Given I press Done while the timer is running, When it is accepted, Then the timer stops.

### US5.2 Go again or rest (Must)

As an Everyday Decider, I want to pick another or stop, so that I stay in control. Source: FR5.2.

- AC5.2.1 Given the completion message, When I press Another one, Then a new action appears for the same context.
- AC5.2.2 Given the completion message, When I press Rest, Then I return to the Context step.
- AC5.2.3 Given I use only the keyboard, When the completion message appears, Then focus is on Another one.

## Group 6: Look and feel

### US6.1 Light and dark modes (Must)

As an Everyday Decider, I want the app to follow my device's light or dark setting, so that it is comfortable to look at. Source: FR8.1.

- AC6.1.1 Given my device is set to light, When I open the app, Then the light look appears.
- AC6.1.2 Given my device is set to dark, When I open the app, Then the dark look appears.
- AC6.1.3 Given either mode, When I read the text, Then contrast meets WCAG 2.1 AA.

### US6.2 A calm, warm style (Must)

As an Everyday Decider, I want a calm warm style, so that the app feels relaxing. Source: FR8.2, FR8.4.

- AC6.2.1 Given light mode, When the app opens, Then it uses a warm cream ground, brown text and a serif type, in the direction of the Susurrus reference.
- AC6.2.2 Given dark mode, When the app opens, Then it uses a warm evening version of the same palette and type.
- AC6.2.3 Given the frontend is built, When it is reviewed, Then it was designed and built with the design-taste-frontend skill and passes its checks.

### US6.3 Calm motion (Must)

As an Everyday Decider, I want gentle motion that can be turned off, so that the app stays calm. Source: FR8.3, NFR5.

- AC6.3.1 Given the timer runs, When I look at the ring, Then it breathes slowly and light ambient movement is in the background.
- AC6.3.2 Given my device asks for reduced motion, When the app opens, Then the ring, transitions and ambient movement are still.
- AC6.3.3 Given reduced motion is on, When I use any control, Then every function still works.

## Group 7: Later in the first version

### US7.1 My own actions (Could)

As an Everyday Decider, I want to add my own actions, so that suggestions include what I care about. Source: FR6.1.

- AC7.1.1 Given the personal action bank, When I add an action with a name, duration and energy tag, Then it can appear in suggestions.
- AC7.1.2 Given I leave the name empty or the duration at zero, When I save, Then the app tells me what to fix and keeps what I typed.
- AC7.1.3 Given I delete the action that is on screen, When I confirm, Then the card is replaced with a new suggestion.

### US7.2 Gentle insights (Should)

As an Everyday Decider, I want two gentle facts about my habits, so that I learn what works. Source: FR7.1, FR7.2.

- AC7.2.1 Given I have finished actions in the last 30 days, When I open insights, Then I see the time of day when I finished most and the pack I finished most often.
- AC7.2.2 Given insights are shown, When I read them, Then no streak, score or comparison appears.
- AC7.2.3 Given I have no finished actions in the last 30 days, When I open insights, Then a kind message says there is nothing to show yet.

## Assumptions & Open Questions

- Mode tags for personal actions are optional, as chosen in the matching rule. [Q5]
- NFR1 asks for a first suggestion in 3 taps or fewer, but a first visit needs a time, an energy, a mode and the main button (4 taps). One of the three choices needs a default or to be optional to meet it; this is open for design. [assumption]
- Whether secondary audiences need their own personas later is open. [assumption]
