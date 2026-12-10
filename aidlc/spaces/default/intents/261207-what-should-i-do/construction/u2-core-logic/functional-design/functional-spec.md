# Functional Spec: u2-core-logic

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), story map, stories, requirements, components and contract summary. Choices come from `functional-design-questions.md` (Q1 to Q3). Data shape is in `entities.md`; decision logic is in `rules.md`. This file is the source of truth for the ordered workflows and the state of a suggestion cycle.

Stories this Unit implements (the other half of each is built by the Unit named on its row in the story map): US1.3, US2.1, US2.2, US2.3, US2.4, US2.5, US3.1, US3.2, US3.3 and US7.1.

## Scope

u2-core-logic has no screens. It answers requests that arrive on the message channel (contract C2) and reads or writes its own saved records through the storage helper (contract C1). Build order inside the Unit: Preferences, then ActionLibrary, then Recommender.

## Message Handling

| Topic | Provider | Reply | Failure |
|-------|----------|-------|---------|
| `preferences/get` | Preferences | the full record plus `unreadable` (BR7.5, BR7.6) | none; unreadable data returns defaults and is named in `unreadable` |
| `preferences/changed` | Preferences (notice) | none | none |
| `library/personal-action/save` | ActionLibrary | `{ id }` | InvalidActionError, StorageFullError |
| `suggestion/request` | Recommender | action, fit, relaxed | NoFitError with a reason |
| `suggestion/next` | Recommender | action, fit, relaxed | NoFitError with a reason |

## Additions to the channel

Contract C2 lists reading preferences and saving a personal action, and leaves out the calls the screens need. These are added; contract C2 allows added topics and fields because consumers ignore what they do not know. The build of this Unit adds them to the shared contracts folder owned by u1-foundation, and the code summary names each one for the consuming Units.

| Addition | Provider | Request | Reply or payload |
|----------|----------|---------|------------------|
| `preferences/set` | Preferences | one change: a context field, a pack switch, the kind filter, the theme or still motion | the full record plus `unreadable` |
| `library/packs/list` | ActionLibrary | none | the five packs with id, name and action count; the on or off state is not included, because Preferences owns it and the caller reads it from `preferences/get` |
| `library/personal-action/list` | ActionLibrary | none | the personal actions in the order added, plus `unreadable` |
| `library/personal-action/update` | ActionLibrary | id and the fields to change | `{ id }` |
| `library/personal-action/delete` | ActionLibrary | id | `{ removed }` |
| `library/personal-action/changed` | ActionLibrary (notice) | none | `{ id, change: added, updated or deleted }` |
| `library/personal-action/save` payload | ActionLibrary | adds an optional `kind` beside name, duration, energy and modes | `{ id }` |
| `unreadable` field | Preferences, ActionLibrary | none | a list of record names (`preferences`, `personal-actions`), empty when all were fine |
| NoFitError `reason` field | Recommender | none | one of `no-match`, `all-packs-off`, `time-missing` |

## Workflows

### W1 Start up and load (Preferences, ActionLibrary)

1. The app asks for `preferences/get` and for `library/personal-action/list`.
2. Preferences reads the `preferences` record. If nothing is found, it returns the defaults (BR7.1).
3. If the record cannot be read, Preferences sets a pending flag, returns the defaults (BR7.3) and puts `preferences` in `unreadable` on its next reply, then clears the flag (BR7.6). It throws nothing.
4. Otherwise each field is checked; a bad or missing field takes its default (BR7.3).
5. ActionLibrary reads `personal-actions` the same way. An unreadable record gives starter packs only and `personal-actions` in `unreadable` (BR6.4, BR7.6).
6. The app combines both `unreadable` lists into one plain message and shows it once.

### W2 Ask for an action (Recommender)

1. A `suggestion/request` arrives with time, energy and mode. A missing time is refused with NoFitError, reason `time-missing` (BR3.6). A `kind` on the request is ignored; the kind filter comes from Preferences (BR1.4).
2. The Recommender reads the pack switches and the kind filter from Preferences and the actions from ActionLibrary, and computes the cycle context (BR3.4). A different context starts a fresh cycle.
3. It builds the candidates (BR1.4), then the matches (BR1.5). If there are matches, the pool is the matches, and the fit is exact, or only-fit when exactly one matches.
4. If there are no matches, it relaxes in order (BR2.1): step 1 mode, step 2 energy by one level, step 3 time by up to 5 minutes. The first non-empty set is the pool and the fit is closest-fit, with `relaxed` computed for the picked action (BR2.2, BR3.2).
5. If all three steps are empty, it throws NoFitError: reason `all-packs-off` when every pack is off (BR2.4), otherwise `no-match` (BR2.3).
6. It picks with the ordered algorithm of BR3.1 and replies with the action, the fit and `relaxed`.

### W3 Ask for another (Recommender)

1. A `suggestion/next` arrives, with or without a reason.
2. The context is the last request's context, or the saved choices if there was no request in this visit; an unset time throws NoFitError with reason `time-missing` (BR3.5).
3. Steps 2 to 5 of W2 are repeated, so a changed pack switch or kind filter takes effect at once and clears the shown list (BR3.4).
4. The pick follows BR3.1: pool, narrowing for `too-tired` (BR4.1), unshown actions first, remove the last action, pick at random. When every action of the narrowed pool has been shown, the shown list is cleared and the cycle starts again (BR3.3).
5. `fit` and `relaxed` come from the pool before narrowing (BR3.2).

### W4 Save, edit and delete a personal action (ActionLibrary)

1. A `library/personal-action/save` arrives with name, duration, energy and optional modes and kind. `update` carries an id and the fields to change; the merged action is checked. `delete` carries an id.
2. For save and update, the name is trimmed and the action is checked against BR6.1. If anything is wrong, InvalidActionError names each field and nothing is saved. An update for an unknown id throws InvalidActionError naming the id. A delete for an unknown id returns `removed: false` and changes nothing (BR6.3).
3. A new id is generated on save and never reused (BR6.2).
4. The whole `personal-actions` record is written. If the write fails, StorageFullError is thrown and the list is left as it was.
5. After a successful change, ActionLibrary publishes `library/personal-action/changed` (BR3.7).
6. The Recommender hears it and, on `deleted`, drops the id from its shown list and last action. AppShell hears it too and, if the deleted id is the action on screen, asks for `suggestion/next` for the same context, which replaces the card (AC7.1.3). From the next suggestion, a saved or edited action is a candidate.

### W5 Change a preference (Preferences)

1. A caller sends `preferences/set` with one change.
2. Preferences merges it into the record and writes it (BR7.2).
3. On success it publishes `preferences/changed` with the key that changed, and replies with the full record. On a failed write it throws StorageFullError, keeps the previous values and sends no notice.
4. The Recommender hears a change to a pack switch or the kind filter and clears its shown list (BR3.4).

## State Machine: SuggestionCycle

The cycle lives in memory only.

| State | Meaning | Event | Next state |
|-------|---------|-------|-----------|
| none | No suggestion yet this visit | suggestion/request with a time | active |
| active | A context is set and some actions have been shown | suggestion/request, same context | active (shown list kept) |
| active | same | suggestion/request, different context | active (shown list and last action cleared, new context) |
| active | same | preferences/changed for a pack switch or the kind filter | active (shown list and last action cleared) |
| active | same | suggestion/next, an unshown action remains | active (pick added to shown list) |
| active | same | suggestion/next, every action in the narrowed pool shown | active (shown list cleared, pick avoids the last action) |
| active | same | a personal action is deleted | active (its id removed from the shown list; last action cleared if it was that id) |
| any | page reload | none | none |

```mermaid
stateDiagram-v2
  [*] --> none
  none --> active: request with a time
  active --> active: request (same or new context)
  active --> active: next (restarts when all shown)
  active --> active: pack switch, kind filter or delete
  active --> none: page reload
```
<!-- Text fallback: the cycle starts as none, becomes active on the first request with a time, stays active on every request, next, pack or kind change and delete, and returns to none when the page is reloaded. -->

## Derived View: Entity Relationships

Derived from `entities.md`, which is the source of truth.

```mermaid
erDiagram
  Pack ||--o{ Action : holds
  Pack ||--|| PackSwitch : "turned on or off by"
  PreferencesRecord ||--|| ContextChoice : holds
  PreferencesRecord ||--o{ PackSwitch : holds
  PreferencesRecord ||--|| KindFilter : holds
  PreferencesRecord ||--|| ThemeSetting : holds
  PersonalActionsRecord ||--o{ Action : holds
  SuggestionCycle }o--o{ Action : "refers to shown"
```
<!-- Text fallback: a Pack holds many Actions and has one PackSwitch. The preferences record holds one ContextChoice, many PackSwitches, one KindFilter and one ThemeSetting. The personal actions record holds many Actions. A SuggestionCycle refers to shown Actions by id. -->

## Derived View: Rules Summary

Derived from `rules.md`, which is the source of truth: BR1 matching, BR2 closest fit, BR3 picking and rerolls, BR4 the optional reason, BR5 the starter catalogue, BR6 personal actions, BR7 preferences.

## Error Handling

- NoFitError is the only failure a suggestion raises. It always carries a reason: `no-match`, `all-packs-off` or `time-missing`. The screen's disabled main button is the first guard against `time-missing`; the reason lets the screen tell it apart from nothing fitting.
- InvalidActionError names every field to fix, so the form can keep what was typed and show all fixes at once.
- StorageFullError crosses the channel as a thrown error on a failed write, and the caller catches it.
- Unreadable saved data is not thrown; it arrives in the `unreadable` field (BR7.6).
- Nothing retries by itself.

## Corner Conditions

| Condition | Treatment | Rule |
|-----------|-----------|------|
| No action fits | Closest fit with a note, or NoFitError no-match | BR2.1 to BR2.3 |
| One action matches and the person asks for another | Same action, fit only-fit | BR3.2 |
| Every match shown | Cycle restarts, avoiding the last | BR3.3 |
| Every pack off, nothing fits | NoFitError all-packs-off | BR2.4 |
| Every pack off, a personal action fits | The personal action is shown (intended difference from AC3.2.3) | BR2.4 |
| Kind filter leaves nothing that fits | Closest-fit relaxation, kind kept | BR2.1 |
| Request with a kind that differs from the saved kind filter | Request kind ignored, Preferences wins | BR1.4 |
| Pack switch or kind filter changed mid-cycle | Shown list cleared | BR3.4 |
| Personal action with an empty name or zero duration | InvalidActionError | BR6.1 |
| Personal action with an unknown mode or kind | InvalidActionError | BR6.1 |
| Personal action name with only spaces | Treated as empty | BR6.1 |
| Two personal actions with one name | Allowed | BR6.2 |
| Update of an unknown id | InvalidActionError | BR6.3 |
| Delete of an unknown id | removed false | BR6.3 |
| Deleting the action on screen | Removed from the cycle; AppShell asks for a replacement | BR3.7 |
| Too tired with no known last action | No effect | BR4.1 |
| Too tired and no lower-energy action in the pool | Pool not narrowed | BR4.1 |
| Browser data cleared | Defaults | BR7.1 |
| Saved data unreadable | Defaults, named once in `unreadable` | BR6.4, BR7.3, BR7.6 |
| Saved value not an allowed value | That field takes its default | BR7.3 |
| Pack in saved data that no longer exists | Ignored | BR7.3 |
| Storage blocked or full on a save | StorageFullError, state kept | BR6.3, BR7.2 |
| Reload during a visit | Cycle lost, nothing else | State machine |
| Reroll with no request this visit | Uses saved choices, NoFitError time-missing if time unset | BR3.5 |

## Assumptions & Open Questions

- Preferences starts a first visit with energy medium and mode change-of-pace, as `components.md`, the approved refined mockups (`../../../inception/refined-mockups/mockups.md`) and the refined-mockups answer Q1 say. Story criteria AC1.3.2 and AC1.3.3 say "nothing is selected", which differs for energy and mode. The mockups come later and are approved, so they win here; the time stays unselected. Traceability records both criteria as deviations. [assumption]
- A closest-fit step keeps the kind filter and the pack switches, so a narrow filter can end in NoFitError rather than a wider pick. This follows AC3.3.3, which applies the closest-fit behaviour of US2.3, and US2.3 relaxes only mode, energy and time. [assumption]
- "Energy by one level" in the closest-fit step means allowing the next higher energy level; a lower level already fits. [assumption]
- The reason `too-tired` narrows one pick only. If no lower-energy action is in the pool, or the last action is unknown, the pick is normal. [Q3]
- The contract C2 question "in-page event bus or a request and reply helper" is settled: the shared `MessageChannel` built in u1-foundation is used. [assumption]
- The new channel topics and fields listed under "Additions to the channel" are an addition to contract C2, agreed in this design and recorded in u1-foundation's contracts folder when this Unit is built. [assumption]
- AC7.1.3 is split across Units. u2-core-logic keeps the cycle correct and publishes the change notice (BR3.7). The replacement of the card on screen belongs to AppShell in u4-main-flow, which owns the card. The story map lists only U2 and U5 on the US7.1 row, so u4-main-flow must pick this up in its own design; it is flagged here for that Unit. [assumption]
