# Requirements: What Should I Do

Upstream inputs: intent-statement (`../../ideation/intent-capture/intent-statement.md`), scope-document (`../../ideation/scope-definition/scope-document.md`) and team-practices (`../practices-discovery/team-practices.md`). Source tags: [RQ n] is a question in `requirements-analysis-questions.md`; other tags name the earlier stage and question.

## Intent Analysis

- Goal: give a person one best action to do right now, so decision fatigue stops them losing time and energy. [intent-statement: Problem Statement]
- Main audience: everyday deciders, with knowledge workers, freelancers, developers and students as secondary audiences. [intent-statement: Target Customer]
- Success: people start and finish the suggested action, with a calm, no-guilt completion. [intent-statement: Success Metrics]

## Functional Requirements

### FR1 Context selection

- FR1.1 The person can choose the time available: 5 minutes, 15 minutes, 30 minutes, 1 hour, or open-ended. [scope-document: Must Have, IDEA.md section 4.1]
- FR1.2 The person can choose an energy level: low, medium or high. [scope-document: Must Have]
- FR1.3 The person can choose a mood or mode: need focus, need to unwind, bored or stuck, or want a change of pace. [scope-document: Must Have]
- FR1.4 The app remembers the latest context choices on the device. [RQ3]

### FR2 One-action recommendation

- FR2.1 After the person asks, the app shows one action with a short reason it fits and an estimated duration. [scope-document: Must Have]
- FR2.2 The app picks randomly among the actions that fit the time (equal or shorter), energy and mode, and avoids the action just shown. [RQ4]
- FR2.3 When no action fits, the app shows the closest fit with a kind note and lets the person adjust the context. [RQ2]
- FR2.4 The person can ask for another action (Reroll); an optional, skippable row lets them say why (for example too tired, not in the mood, not possible now). [Rough Mockups Q2]
- FR2.5 Rerolls never run out and never show a count; after all matching actions have been shown, the cycle quietly starts again. [RQ6]
- FR2.6 The person can mark the action done at any time. [scope-document: Must Have]

### FR3 Starter packs

- FR3.1 The app includes five starter packs: Deep Work Warmup, Quick Reset, Tiny Tidy, Creative Spark and Weekend Leisure. [scope-document: Must Have, IDEA.md section 4.3]
- FR3.2 The person can switch each pack on or off, and the choice is remembered on the device. [RQ3] [Rough Mockups: wireframes]
- FR3.3 A first suggestion works with no setup, because starter packs are on by default. [scope-document: Must Have] [assumption]
- FR3.4 The person can filter actions by eat, watch or play. [scope-document: Later, Q3 of scope-definition]

### FR4 Mini timer

- FR4.1 Start begins a countdown for the current action's duration. [scope-document: Must Have]
- FR4.2 The person can pause and resume the timer. [RQ1]
- FR4.3 Stop returns to the action card and does not count the action as done. [RQ1]
- FR4.4 When the time ends, a soft message offers Done or "5 more minutes", with no sound. [RQ1]
- FR4.5 For "open-ended" time the timer counts up with no end. [RQ1]
- FR4.6 After a page reload during a timer, the timer resumes with the time left. [RQ3]

### FR5 Completion

- FR5.1 Done shows a quiet, warm message with no streaks, scores or counters. [Rough Mockups Q2, intent-statement: Success Metrics]
- FR5.2 After Done, the person can pick another action or choose Rest, and Rest returns to the Context step. [RQ6]

### FR6 Personal action bank (later in the first version)

- FR6.1 The person can add, edit and delete their own actions with a duration and an energy tag. [scope-document: Later]

### FR7 Insights (later in the first version)

- FR7.1 The app shows low-pressure patterns from past completions, with no streaks or leaderboards. [scope-document: Later, IDEA.md section 5]
- FR7.2 How much completion history is kept is open. [assumption]

### FR8 Look and feel

- FR8.1 The app has a light mode and a dark mode that follow the device setting. [Rough Mockups Q3]
- FR8.2 Light mode uses a warm cream, brown and serif look taken from the Susurrus reference (mood, palette and type direction only); dark mode is a warm evening version of it. [Rough Mockups Q6, Q7]
- FR8.3 Motion is calm: a slowly breathing timer ring and light ambient movement. [Rough Mockups Q4]
- FR8.4 The frontend is designed and built with the design-taste-frontend skill. [project rule]

## Non-Functional Requirements

- NFR1 The first suggestion appears in 3 taps or fewer from opening the app. [RQ5] [IDEA.md section 6]
- NFR2 The main screen is usable within 2 seconds on an ordinary connection. [RQ5]
- NFR3 The app meets WCAG 2.1 level AA. [RQ5] [Rough Mockups Q5]
- NFR4 Every function works with the keyboard alone. [RQ5]
- NFR5 When the person asks the device for reduced motion, the breathing ring, transitions and ambient movement stop or become still. [RQ5] [Rough Mockups Q4]
- NFR6 Personal data stays on the device, with no sign-up and no hosted services. [market-research Q5, feasibility Q2]
- NFR7 Desktop comes first and phones are supported. [Rough Mockups Q5]
- NFR8 Tests are written after each part is built, with an 80 percent line-coverage floor. [team-practices: Testing Posture]
- NFR9 No hosted service or paid service is needed. [feasibility Q4]

## Constraints

- A web app, standing alone, with data saved on the device. [feasibility Q1, Q2]
- No budget for paid services. [feasibility Q4]
- Code style: Prettier and ESLint with standard settings and camelCase naming. [team-practices: Code Style]
- Short-lived feature branches merged into main. [team-practices: Way of Working]

## Corner Conditions Settled

| Condition | Treatment | Source |
|-----------|-----------|--------|
| No action fits | Closest fit with a kind note (FR2.3) | [RQ2] |
| Same action shown twice in a row | Avoided (FR2.2) | [RQ4] |
| Reroll many times | No limit, no count, cycle restarts (FR2.5) | [RQ6] |
| Reload during a timer | Timer resumes (FR4.6) | [RQ3] |
| Open-ended time | Timer counts up (FR4.5) | [RQ1] |
| Browser data cleared | Saved choices and packs reset to defaults | [assumption] |
| Saved data cannot be read | Show a plain message and continue with starter packs | [assumption] |
| Every pack switched off | Show a kind note that offers to turn one on | [assumption] |

## Assumptions

- Starter packs are on by default, so a first suggestion needs no setup. [assumption]
- If saved data is cleared or unreadable, the app falls back to starter-pack defaults. [assumption]
- The app works without a network after it has loaded, because data is on the device; offline loading is not confirmed. [assumption]

## Out of Scope

- AI or rule-based personalization from history. [intent-statement: Initial Scope Signal]
- Micro-step breakdown of big tasks. [intent-statement: Initial Scope Signal]
- Widgets, shortcuts and cloud sync across devices. [intent-statement: Initial Scope Signal]
- Deployment and hosting for now. [team-practices: Deployment]

## Open Questions

- Numeric success targets (for example a completion rate). [intent-statement: Assumptions]
- How much completion history insights keep. [scope-document: Assumptions]
- Whether the app must load offline after the first visit. [assumption]
