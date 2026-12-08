# Components: What Should I Do

Upstream inputs: requirements (`../requirements-analysis/requirements.md`), stories (`../user-stories/stories.md`) and team-practices (`../practices-discovery/team-practices.md`). Decisions are in `decisions.md`. Choices come from `domain-design-questions.md` (Q1 to Q5).

## Component Catalogue

```yaml
components:
  - name: Recommender
    summary: Chooses one action that fits the person's time, energy and mode
    behaviour: >
      Time fits when the action's duration is at or below the chosen time, and open-ended matches any
      duration. Energy fits when the action's energy tag equals the chosen energy or is lower. Mode fits
      when the action carries the chosen mode tag; a personal action with no mode tag fits any mode.
      Picks randomly among fits and avoids the action just shown when more than one fits. When nothing
      fits it relaxes mode first, then energy by one level, then time up to 5 minutes longer, and reports
      what was relaxed. Rerolls never run out; when every match has been shown the cycle restarts.
    responsibilities:
      - Apply the matching rule and the closest-fit rule
      - Pick without repeating the last action
      - Report only-fit, closest-fit and no-fit results
    depends_on:
      - component: ActionLibrary
        interaction: Reads the enabled actions to match against
        style: sync
      - component: Preferences
        interaction: Reads which packs are on and the kind filter
        style: sync
    dependents:
      - component: AppShell
        interaction: Asks for a suggestion and for another
    external_dependencies: []
    entities: []
  - name: ActionLibrary
    summary: Holds the starter packs and the person's own actions
    behaviour: >
      Provides five starter packs (Deep Work Warmup, Quick Reset, Tiny Tidy, Creative Spark, Weekend
      Leisure). Each pack has at least 10 actions, and every time, energy and mode combination has at
      least 2 matching actions across all packs. Each action has a name, a duration, an energy tag, one
      or more mode tags, a kind (eat, watch, play or none) and a short reason. Personal actions can be
      added, edited and deleted; their mode tag and kind are optional.
    responsibilities:
      - Own the action and pack data
      - Validate personal actions (name, duration)
      - Save personal actions on the device
    depends_on: []
    dependents:
      - component: Recommender
        interaction: Reads actions to match
      - component: AppShell
        interaction: Shows packs and manages personal actions
    external_dependencies:
      - name: Device storage
        kind: other
        purpose: Saves personal actions on the device
    entities:
      - name: Action
        identifier: id
        attributes: [id, name, durationMinutes, energy, modes, kind, reason, packId]
        references:
          - entity: Pack
            owned_by: ActionLibrary
            relationship: each starter action belongs to one Pack; a personal action belongs to none
      - name: Pack
        identifier: id
        attributes: [id, name]
  - name: TimerSession
    summary: Runs the timer for the chosen action and survives a reload
    behaviour: >
      Start, pause, resume and stop. Counts down for a set time or counts up for open-ended time. When
      the time ends it offers Done or 5 more minutes with no sound, and can be extended repeatedly. After a
      reload it resumes running with the time left, stays paused if paused, or shows the ended state if the
      time would have ended. Announces only on pause, resume and end.
    responsibilities:
      - Own the active session and its time
      - Restore a session after a reload
    depends_on: []
    dependents:
      - component: AppShell
        interaction: Starts, controls and shows the timer
    external_dependencies:
      - name: Device storage
        kind: other
        purpose: Saves the running session so a reload resumes it
    entities:
      - name: ActiveSession
        identifier: id
        attributes: [id, actionId, startedAt, state, secondsLeft, openEnded]
        references:
          - entity: Action
            owned_by: ActionLibrary
            relationship: each ActiveSession runs one Action
  - name: CompletionHistory
    summary: Records finished actions and produces two gentle insights
    behaviour: >
      Saves a record when an action is finished, with its time and pack, and keeps records for 30 days.
      Insights are the time of day when most were finished and the pack finished most often, with no
      streaks, scores or comparisons.
    responsibilities:
      - Own the completion records
      - Remove records older than 30 days
      - Compute the two insights
    depends_on: []
    dependents:
      - component: AppShell
        interaction: Records a finish and shows insights
    external_dependencies:
      - name: Device storage
        kind: other
        purpose: Saves completion records for 30 days
    entities:
      - name: CompletionRecord
        identifier: id
        attributes: [id, finishedAt, packId]
        references:
          - entity: Pack
            owned_by: ActionLibrary
            relationship: each CompletionRecord names the Pack its action came from, or none for a personal action
  - name: Preferences
    summary: Remembers the person's latest choices and settings
    behaviour: >
      Remembers the latest time, energy and mode (energy starts at medium and mode at change of pace on a
      first visit, time starts unset), which packs are on (all start on), the kind filter, the theme
      override (follow the device, light or dark) and whether the gentle movement is stilled. If saved
      data cannot be read it reports that and falls back to the defaults.
    responsibilities:
      - Own the person's choices and settings
      - Fall back to defaults when data is unreadable
    depends_on: []
    dependents:
      - component: Recommender
        interaction: Reads pack switches and kind filter
      - component: AppShell
        interaction: Reads and updates choices and settings
    external_dependencies:
      - name: Device storage
        kind: other
        purpose: Saves choices and settings on the device
    entities:
      - name: ContextChoice
        identifier: id
        attributes: [id, time, energy, mode]
      - name: PackSwitch
        identifier: packId
        attributes: [packId, on]
        references:
          - entity: Pack
            owned_by: ActionLibrary
            relationship: each PackSwitch turns one Pack on or off
      - name: ThemeSetting
        identifier: id
        attributes: [id, themeOverride, stillMotion]
  - name: AppShell
    summary: Screens, steps, focus and the top bar
    behaviour: >
      Holds the top bar (name, theme switch, links) and one step view at a time: Context, Suggestion,
      Timer and Done. Starter packs, Insights and My actions are separate views reached from the top bar.
      Moves focus on each step change, announces new suggestions politely, follows the device's light or
      dark and reduced-motion settings, and applies the design system. Nothing calls AppShell.
    responsibilities:
      - Present every screen and state
      - Manage focus, announcements and the theme
      - Call the other components in response to the person
    depends_on:
      - component: Recommender
        interaction: Asks for a suggestion and for another
        style: sync
      - component: ActionLibrary
        interaction: Shows packs and manages personal actions
        style: sync
      - component: TimerSession
        interaction: Starts and controls the timer
        style: sync
      - component: CompletionHistory
        interaction: Records a finish and shows insights
        style: sync
      - component: Preferences
        interaction: Reads and updates choices and settings
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
```

## Component Diagram

```mermaid
graph TD
  AppShell -->|asks for suggestions| Recommender
  AppShell -->|packs and my actions| ActionLibrary
  AppShell -->|start, pause, stop| TimerSession
  AppShell -->|record a finish, insights| CompletionHistory
  AppShell -->|choices and settings| Preferences
  Recommender -->|reads actions| ActionLibrary
  Recommender -->|reads pack switches| Preferences
```
<!-- Text fallback: AppShell calls Recommender, ActionLibrary, TimerSession, CompletionHistory and Preferences. Recommender reads from ActionLibrary and Preferences. TimerSession and CompletionHistory depend on nothing else. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|-----------|---------|------------|------------|----------------|
| Recommender | Chooses one fitting action | ActionLibrary, Preferences | AppShell | none |
| ActionLibrary | Starter packs and personal actions | none | Recommender, AppShell | Action, Pack |
| TimerSession | Runs the timer, survives a reload | none | AppShell | ActiveSession |
| CompletionHistory | Finished actions and insights | none | AppShell | CompletionRecord |
| Preferences | Latest choices and settings | none | Recommender, AppShell | ContextChoice, PackSwitch, ThemeSetting |
| AppShell | Screens, steps, focus, top bar | Recommender, ActionLibrary, TimerSession, CompletionHistory, Preferences | none | none |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|--------|------------------|------------|------------|------------|
| Action | ActionLibrary | id | id, name, durationMinutes, energy, modes, kind, reason, packId | Pack |
| Pack | ActionLibrary | id | id, name | none |
| ActiveSession | TimerSession | id | id, actionId, startedAt, state, secondsLeft, openEnded | Action |
| CompletionRecord | CompletionHistory | id | id, finishedAt, packId | Pack |
| ContextChoice | Preferences | id | id, time, energy, mode | none |
| PackSwitch | Preferences | packId | packId, on | Pack |
| ThemeSetting | Preferences | id | id, themeOverride, stillMotion | none |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|-----------|------------|------|---------|
| ActionLibrary | Device storage | other | Saves personal actions |
| TimerSession | Device storage | other | Saves the running session |
| CompletionHistory | Device storage | other | Saves completion records for 30 days |
| Preferences | Device storage | other | Saves choices and settings |

Each component saves its own data under its own name through one small storage helper that reports unreadable data back to the component. [Q5]

## Rationale

| Component | Why it is separate |
|-----------|--------------------|
| Recommender | Distinct concern and change rate: the matching rule has many corner cases and must be testable alone [Q1] |
| ActionLibrary | Distinct data ownership: starter and personal actions with their own validation [Q1] [Q2] |
| TimerSession | Distinct lifecycle: it runs over time and survives a reload [Q1] [Q2] |
| CompletionHistory | Distinct lifecycle and retention: 30 days of records, read only for insights [Q1] [Q2] |
| Preferences | Distinct data ownership: latest choices and settings, with a defaults fallback [Q1] [Q2] |
| AppShell | Distinct concern: presentation, focus and announcements, kept apart from the rules so they can be tested alone [Q1] [Q4] |

Alternatives rejected: three components (Core, Session, AppShell), because it mixes the matching rule with data; one shared store, because components would share written data; an event channel, because the call graph is small and has no cycle. See `decisions.md`.

No dependency cycle exists.

## Assumptions & Open Questions

- Which component computes "avoid the action just shown" across a page reload (Recommender keeps it only in memory) is open; a reload starts a new cycle. [assumption]
- The exact storage mechanism is chosen in a later stage. [assumption]
