# Domain Design Questions

Context: the app is a stand-alone web app with data on the device (no server). A component here is code you write, not infrastructure. Device storage is a dependency of components, not a component. Deployment grouping is decided in the next stage.

## Q1. [Architecture] How should the app be split into building blocks?

Option A, six components: Recommender (the matching and picking rule), ActionLibrary (starter packs and personal actions), TimerSession (the running action and its timer), CompletionHistory (finished actions for insights), Preferences (latest context choices, pack switches, theme and motion settings) and AppShell (screens, steps and focus). Pros: each has its own change reason, and the matching rule can be tested alone. Cons: more parts for a small app. Reversible: yes, parts can be merged later.

Option B, three components: Core (matching and library), Session (timer and history), AppShell. Pros: fewer parts. Cons: the matching rule, which has many corner cases, is mixed with data. Reversible: yes.

- A. Option A (recommended): six components
- B. Option B: three components
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q2. [Architecture] Which component owns each piece of data?

- A. ActionLibrary owns Action and Pack; Preferences owns ContextChoice, PackSwitch and ThemeSetting; TimerSession owns ActiveSession (the current action and the timer state); CompletionHistory owns CompletionRecord (time and pack)
- B. Same as A, but Recommender owns the current suggestion instead of TimerSession
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Architecture] How should the components talk to each other?

- A. Direct in-process calls: AppShell calls Recommender, TimerSession, Preferences and CompletionHistory; Recommender reads from ActionLibrary and Preferences; no component calls AppShell
- B. A shared event channel: components publish and listen
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q4. [Design] How should the screens be structured?

The mockups have one main screen with four steps, plus Starter packs, Insights and My actions.

- A. AppShell holds the top bar (name, theme switch, links) and one step view at a time; Starter packs, Insights and My actions are separate views reached from the top bar; each view is its own part of AppShell
- B. One large AppShell with no separate views
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q5. [Architecture] How should data be saved on the device?

- A. Each component saves its own data under its own name, through one small storage helper that reports unreadable data back to the component
- B. One shared store holds everything
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
