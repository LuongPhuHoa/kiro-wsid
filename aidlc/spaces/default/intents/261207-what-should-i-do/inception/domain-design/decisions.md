# Architecture Decisions: What Should I Do

Upstream inputs: requirements, stories and team-practices (see `components.md`).

## ADR-001: Split the app into six components

- **Context:** The app has a matching rule with many corner cases (open-ended time, closest fit, no repeat), a timer that survives a reload, a small action library, 30 days of completion records, remembered settings, and several screens. The person wants calm, testable behaviour, and tests are written after each part. [requirements: FR2, FR4] [Q1]
- **Decision:** Six components: Recommender, ActionLibrary, TimerSession, CompletionHistory, Preferences and AppShell. [Q1]
- **Consequences:**
  - Positive: the matching rule is testable alone; each part has one change reason; parts can be built one by one, which suits the team practice.
  - Negative: more parts for a small app, and more wiring in AppShell.
- **Alternatives Rejected:** Three components (Core, Session, AppShell). It has fewer parts, but the matching rule is mixed with data, which makes the rule's many cases harder to test and change.

## ADR-002: One owner for each entity

- **Context:** Several pieces of data are saved on the device, and ambiguous ownership would let two parts change the same data. [Q2]
- **Decision:** ActionLibrary owns Action and Pack; Preferences owns ContextChoice, PackSwitch and ThemeSetting; TimerSession owns ActiveSession; CompletionHistory owns CompletionRecord. [Q2]
- **Consequences:**
  - Positive: every entity has exactly one owner; reading another owner's data goes through its component.
  - Negative: TimerSession must refer to an Action by id and cannot read its details itself.
- **Alternatives Rejected:** Recommender owning the current suggestion. The suggestion is short-lived and tied to the timer, so a second owner would duplicate the session state.

## ADR-003: Direct in-process calls between components

- **Context:** There is no server, and the call graph is a shallow tree with no cycle. [Q3]
- **Decision:** AppShell calls the other components; Recommender reads from ActionLibrary and Preferences; no component calls AppShell. [Q3]
- **Consequences:**
  - Positive: simple to follow and to test; no hidden listeners.
  - Negative: AppShell knows every other component.
- **Alternatives Rejected:** A shared event channel. It decouples more but hides who reacts to what, which is not needed for six components.

## ADR-004: AppShell with separate views

- **Context:** The mockups have one main screen with four steps, and three side screens reached from the top bar. [Q4]
- **Decision:** AppShell holds the top bar and one step view at a time; Starter packs, Insights and My actions are separate views. [Q4]
- **Consequences:**
  - Positive: each view can be designed, built and tested alone, and focus rules are per view.
  - Negative: an extra layer of navigation to manage.
- **Alternatives Rejected:** One large AppShell with no separate views, because it would mix all screens and states in one piece.

## ADR-005: Each component saves its own data

- **Context:** Data is saved on the device with no sign-up, and unreadable data must not stop the app. [Q5] [requirements: NFR6]
- **Decision:** Each component saves its own data under its own name through one small storage helper that reports unreadable data back to the component. [Q5]
- **Consequences:**
  - Positive: one component's corrupt data does not break the others; clean fallback to defaults per component.
  - Negative: the storage helper must keep names from clashing.
- **Alternatives Rejected:** One shared store for everything, because a single unreadable value could affect every component.
