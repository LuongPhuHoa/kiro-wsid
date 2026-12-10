# Rules: u2-core-logic

Upstream inputs: requirements (`../../../inception/requirements-analysis/requirements.md`), stories (`../../../inception/user-stories/stories.md`) and components. Choices come from `functional-design-questions.md` (Q1 to Q3). Energy order is low, then medium, then high.

```yaml
rules:
  # Group 1: matching
  - id: BR1.1
    statement: A time fits an action when the action's duration is at or below the chosen time. Open-ended time fits any duration.
    category: calculation
    applies_to: Recommender
    trigger: a suggestion is requested
    logic: IF time is open THEN every duration fits ELSE the action fits when durationMinutes is at most the chosen minutes
    violation: the action is not a match
    source: FR1.1, FR2.2
  - id: BR1.2
    statement: An energy fits an action when the action's energy equals the chosen energy or is lower.
    category: calculation
    applies_to: Recommender
    trigger: a suggestion is requested
    logic: IF action energy rank is at most the chosen energy rank THEN it fits
    violation: the action is not a match
    source: FR1.2, FR2.2
  - id: BR1.3
    statement: A mode fits an action when the action carries the chosen mode tag. A personal action with no mode tag fits every mode.
    category: calculation
    applies_to: Recommender
    trigger: a suggestion is requested
    logic: IF the action has no mode tags (personal action) THEN it fits ELSE it fits only when its modes include the chosen mode
    violation: the action is not a match
    source: FR1.3, FR2.2
  - id: BR1.4
    statement: Only actions from packs that are switched on, plus every personal action, are candidates. When the kind filter is not all, only actions of that kind are candidates; a personal action with no kind never matches a filter other than all. The kind filter and the pack switches always come from Preferences, read at pick time; a kind carried on a suggestion request is ignored.
    category: policy
    applies_to: Recommender
    trigger: a suggestion is requested
    logic: IF pack is off THEN skip its actions; IF the kind filter in Preferences is eat, watch or play THEN keep only actions whose kind equals it
    violation: the action is not a candidate
    source: FR3.2, FR3.4
  - id: BR1.5
    statement: An action is a match when it is a candidate and its time, energy and mode all fit. The reply is exact when more than one action matches, and only-fit when exactly one matches.
    category: calculation
    applies_to: Recommender
    trigger: a suggestion is requested
    logic: matches = candidates where BR1.1, BR1.2 and BR1.3 all hold; IF count is 1 THEN fit is only-fit ELSE exact
    violation: none
    source: FR2.1, FR2.2

  # Group 2: closest fit
  - id: BR2.1
    statement: When nothing matches, the Recommender relaxes the context in a fixed order and stops at the first step that yields a match. Step 1 ignores the mode. Step 2 also allows one energy level higher than chosen. Step 3 also allows a duration up to 5 minutes longer than the chosen time. The kind filter and the pack switches are never relaxed.
    category: policy
    applies_to: Recommender
    trigger: no match under BR1.5
    logic: try step 1, then step 2 (which keeps step 1), then step 3 (which keeps steps 1 and 2); the first non-empty set is the pool
    violation: none
    source: FR2.3
  - id: BR2.2
    statement: A reply picked from a relaxed pool has fit closest-fit. Its `relaxed` list names only the axes on which the picked action fails the original rule (mode, energy, time, in that order), so the note never overstates what was relaxed. The fit and the relaxed list come from the pool before any narrowing and are never replaced by BR3.2 or BR4.1.
    category: policy
    applies_to: Recommender
    trigger: a pick from a pool of step 1, 2 or 3
    logic: relaxed = the axes among mode, energy and time where the picked action fails BR1.1, BR1.2 or BR1.3 for the chosen context
    violation: none
    source: FR2.3
  - id: BR2.3
    statement: When nothing is found even after step 3, the Recommender throws NoFitError with the reason no-match and keeps the saved choices untouched. NoFitError always carries a `reason`: no-match, all-packs-off or time-missing.
    category: validation
    applies_to: Recommender
    trigger: no pool after BR2.1
    logic: IF all three steps are empty THEN throw NoFitError(reason no-match), unless BR2.4 applies
    violation: NoFitError reaches the caller, which shows the kind message
    source: FR2.3
  - id: BR2.4
    statement: Whenever every pack is switched off and no pool is found (no candidates, or none that match even after relaxing), the Recommender throws NoFitError with the reason all-packs-off, so the caller can offer to turn a pack on. Personal actions still count as candidates when every pack is off; showing one that fits is an intended difference from AC3.2.3, which assumes nothing else is left.
    category: validation
    applies_to: Recommender
    trigger: no pool after BR2.1 while every PackSwitch is off
    logic: IF every PackSwitch is off AND all steps of BR2.1 are empty THEN throw NoFitError(reason all-packs-off) instead of no-match
    violation: NoFitError with reason all-packs-off
    source: FR3.2, assumption on all packs off

  # Group 3: picking, repeats and rerolls
  - id: BR3.1
    statement: The Recommender picks with one fixed algorithm, in this order. (1) Build the pool from BR1.5, or from the first non-empty relaxed step of BR2.1; set fit and relaxed from this pool as BR1.5 and BR2.2 say. (2) If the reason is too-tired and the previous action is known, narrow the pool as BR4.1 says. (3) Take the actions not in the shown list; if there are none, clear the shown list and use the whole narrowed pool. (4) If more than one action is left, remove the action shown last. (5) Pick one at random and add it to the shown list.
    category: policy
    applies_to: Recommender
    trigger: a suggestion or a reroll is requested
    logic: pool, then narrow, then drop shown, then drop last when more than one is left, then pick uniformly at random
    violation: none
    source: FR2.2, FR2.5
  - id: BR3.2
    statement: The fit label comes from the pool before narrowing and never from the narrowed pool. It is only-fit when the exact-match pool (BR1.5) holds exactly one action, closest-fit when the pool came from a relaxed step (even if it holds one action), and exact otherwise. So a reroll of the only match returns the same action with only-fit, and a reroll in a closest-fit cycle stays closest-fit.
    category: policy
    applies_to: Recommender
    trigger: every reply
    logic: fit = closest-fit if relaxed step used, else only-fit if exact pool size is 1, else exact
    violation: none
    source: FR2.2, FR2.3
  - id: BR3.3
    statement: Within one context, a reroll prefers actions not yet shown. When every action of the narrowed pool has been shown, the shown list is cleared and the cycle starts again, still avoiding the action shown last. No count of rerolls is kept or returned, and rerolls never run out.
    category: policy
    applies_to: Recommender
    trigger: a reroll
    logic: see steps 3 to 5 of BR3.1
    violation: none
    source: FR2.4, FR2.5
  - id: BR3.4
    statement: The cycle context is the time, energy and mode of the request together with the kind filter and pack switches in force at pick time. A request with a different context, or a preferences/changed notice for a pack switch or the kind filter, clears the shown list and the last action. A request with the same context continues the cycle.
    category: policy
    applies_to: Recommender
    trigger: suggestion/request, preferences/changed
    logic: compute contextKey at every pick; IF it differs from the cycle's contextKey THEN start a new SuggestionCycle
    violation: none
    source: FR2.2, FR2.5
  - id: BR3.5
    statement: A reroll uses the context of the last suggestion request. When no request was made in this visit, it uses the saved choices; when the saved time is unset, it throws NoFitError with the reason time-missing.
    category: constraint
    applies_to: Recommender
    trigger: suggestion/next
    logic: context = cycle context if present, else saved ContextChoice; IF time is unset THEN throw NoFitError(reason time-missing)
    violation: NoFitError with reason time-missing
    source: FR2.4
  - id: BR3.6
    statement: The Recommender needs a time. A request without one is refused with NoFitError and the reason time-missing, the saved choices stay as they are, and nothing is shown. The screen's own guard, the main button that stays disabled until a time is chosen, is the first defence; this rule is the backstop and lets the screen tell a missing time from nothing fitting.
    category: validation
    applies_to: Recommender
    trigger: suggestion/request with no time
    logic: IF time is missing THEN throw NoFitError(reason time-missing)
    violation: NoFitError with reason time-missing
    source: FR1.1, AC1.1.3
  - id: BR3.7
    statement: ActionLibrary publishes a library/personal-action/changed notice (id and change: added, updated or deleted) after every successful change. The Recommender subscribes to it. On deleted, it removes the id from the shown list and clears the last action if it was that id, so the action cannot be shown again. The screen that owns the card (AppShell, in u4-main-flow) subscribes to the same notice and, when the deleted id is the action on screen, asks for suggestion/next for the same context, so the card is replaced with a new suggestion (AC7.1.3). u5-packs-and-my-actions only deletes; it does not ask for the replacement.
    category: policy
    applies_to: Recommender, ActionLibrary
    trigger: a personal action is added, edited or deleted
    logic: ActionLibrary publishes after the record is written; Recommender removes the id on deleted; AppShell replaces the card when the id equals the one shown
    violation: none
    source: FR6.1, AC7.1.3

  # Group 4: the optional reason
  - id: BR4.1
    statement: A reroll may carry a reason. The reason too-tired narrows the pool for that one pick to the actions with an energy below that of the action shown last, when the last action is known and at least one such action is in the pool; otherwise the pool is not narrowed. The reasons not-in-the-mood and not-possible-now change nothing. The narrowing never changes fit or relaxed (BR3.2), lasts for that one pick, is held only in memory and is never saved. When the last action is unknown (for example just after a delete) the reason has no effect.
    category: policy
    applies_to: Recommender
    trigger: suggestion/next with a reasonChip
    logic: IF chip is too-tired AND lastId is known AND the pool holds actions with energy below the last action's energy THEN the pool for this pick is those actions
    violation: none
    source: FR2.4
  - id: BR4.2
    statement: Leaving the reason out never blocks or changes anything, and no message about it is returned.
    category: policy
    applies_to: Recommender
    trigger: suggestion/next without a reasonChip
    logic: IF reasonChip is missing THEN apply BR3.1 to BR3.3 only
    violation: none
    source: FR2.4

  # Group 5: starter catalogue
  - id: BR5.1
    statement: The app ships exactly five packs: Deep Work Warmup, Quick Reset, Tiny Tidy, Creative Spark and Weekend Leisure. Each holds at least 10 starter actions, and starter actions are fixed data that is never saved or edited.
    category: constraint
    applies_to: ActionLibrary
    trigger: the app starts
    logic: the catalogue is built from fixed data; a test fails when a pack has fewer than 10 actions
    violation: the build's tests fail
    source: FR3.1
  - id: BR5.2
    statement: For every combination of time (5, 15, 30, 60, open), energy (low, medium, high) and mode (focus, unwind, bored, change-of-pace), at least 2 starter actions across all packs match under BR1.1 to BR1.3. Because time and energy fit upward, this holds for all combinations when each mode has at least 2 starter actions of low energy and 5 minutes or less.
    category: constraint
    applies_to: ActionLibrary
    trigger: the app starts
    logic: a test counts matches for each of the 60 combinations and fails below 2
    violation: the build's tests fail
    source: FR3.1, AC3.1.3
  - id: BR5.3
    statement: Every starter action has a name (up to 60 characters), a duration from 1 to 240 minutes, an energy, at least one mode, a kind (eat, watch, play or none) and a short reason of up to 140 characters. Starter ids are unique.
    category: validation
    applies_to: ActionLibrary
    trigger: the app starts
    logic: a test checks every starter action against these limits
    violation: the build's tests fail
    source: FR2.1, FR3.1
  - id: BR5.4
    statement: Each of the eat, watch and play kinds has at least 3 starter actions, so the kind filter always has something to find in a normal cycle. Actions of no kind are allowed.
    category: constraint
    applies_to: ActionLibrary
    trigger: the app starts
    logic: a test counts starter actions per kind and fails below 3
    violation: the build's tests fail
    source: FR3.4

  # Group 6: personal actions
  - id: BR6.1
    statement: A personal action needs a name that is not empty after trimming spaces, at most 60 characters; a duration that is a whole number from 1 to 240; and an energy of low, medium or high. Modes, when given, must each be one of focus, unwind, bored or change-of-pace; kind, when given, must be eat, watch, play or none. Update validates the whole action after the change is merged in.
    category: validation
    applies_to: ActionLibrary
    trigger: library/personal-action/save and library/personal-action/update
    logic: IF the trimmed name is empty or longer than 60, or the duration is not a whole number from 1 to 240, or the energy, a mode or the kind is not an allowed value THEN throw InvalidActionError naming each field to fix
    violation: InvalidActionError with the list of fields; nothing is saved and the caller keeps what the person typed
    source: FR6.1, AC7.1.2
  - id: BR6.2
    statement: Two personal actions may share a name. Each has its own generated id.
    category: policy
    applies_to: ActionLibrary
    trigger: library/personal-action/save
    logic: ids are generated and never reused; names are not compared
    violation: none
    source: FR6.1
  - id: BR6.3
    statement: A saved personal action is a candidate in suggestions at once and keeps its place in the list in the order added. Editing keeps its id; an update for an id that does not exist throws InvalidActionError naming the id. Deleting removes it for good; a delete for an id that does not exist returns removed false and changes nothing. Every successful change publishes the notice of BR3.7.
    category: policy
    applies_to: ActionLibrary
    trigger: add, edit or delete
    logic: write the whole personal-actions record after each change; on failure throw StorageFullError and keep the list as it was
    violation: StorageFullError; the in-memory list is not changed
    source: FR6.1, AC7.1.1
  - id: BR6.4
    statement: When the saved personal-actions record cannot be read, the library reports the unreadable record through BR7.6, continues with an empty personal list and the starter packs, and does not overwrite the unreadable record until the person saves a new action. An item inside a readable record that fails BR6.1 is dropped and the rest are kept.
    category: policy
    applies_to: ActionLibrary
    trigger: the record is read
    logic: catch UnreadableDataError; return starter actions only; filter items by BR6.1
    violation: the caller shows the plain message
    source: assumption on unreadable data

  # Group 7: preferences
  - id: BR7.1
    statement: On a first visit, or when browser data was cleared, Preferences returns these defaults: time unset, energy medium, mode change-of-pace, every pack on, kind all, theme device, stillMotion no.
    category: policy
    applies_to: Preferences
    trigger: the record is not found
    logic: IF readRecord finds nothing THEN return the defaults
    violation: none
    source: FR1.4, FR3.3, FR8.1
  - id: BR7.2
    statement: Preferences remembers the latest time, energy and mode, the pack switches, the kind filter, the theme override and still motion, and sends a preferences/changed notice with the changed key after each save.
    category: policy
    applies_to: Preferences
    trigger: a choice changes
    logic: merge the change into the record, write it, then publish the notice
    violation: StorageFullError; the previous values stay in memory and no notice is sent
    source: FR1.4, FR3.2
  - id: BR7.3
    statement: When the saved preferences record cannot be read, Preferences reports the unreadable record through BR7.6, returns the defaults of BR7.1 and carries on. A field that is missing or not an allowed value is replaced by its default alone, and the other fields are kept. An unknown pack id is ignored; a pack with no switch is on.
    category: policy
    applies_to: Preferences
    trigger: the record is read
    logic: catch UnreadableDataError; validate each field against its allowed values
    violation: the caller shows the plain message
    source: FR3.3, assumption on unreadable data
  - id: BR7.4
    statement: Switching every pack off is allowed and remembered. It does not erase the kind filter or the context.
    category: constraint
    applies_to: Preferences
    trigger: the last pack is switched off
    logic: save as asked; BR2.4 handles the empty candidate case
    violation: none
    source: FR3.2
  - id: BR7.5
    statement: Preferences answers preferences/get with the full current record, so a caller never reads storage itself.
    category: policy
    applies_to: Preferences
    trigger: preferences/get
    logic: return the in-memory record, loading it once on first use
    violation: none
    source: FR1.4
  - id: BR7.6
    statement: Unreadable saved data reaches the caller as a field, not a thrown error. The reply to preferences/get and to library/personal-action/list carries `unreadable`, a list of the record names that could not be read when they were loaded (empty when all were fine). Each provider includes a record name in `unreadable` once per visit, in the first reply after the failed load, and then clears it, so the caller shows the plain message once. The caller (AppShell) combines the lists from both providers into one message. The defaults of BR7.1 and the starter-only list of BR6.4 are used meanwhile. A failed write still throws StorageFullError.
    category: policy
    applies_to: Preferences, ActionLibrary
    trigger: a record cannot be read
    logic: on UnreadableDataError set pendingUnreadable to the record name; the next reply carries it and clears it
    violation: none
    source: FR1.4, AC1.3.3
```

## Summary

| Group | Rules | What they decide |
|-------|-------|------------------|
| 1 Matching | BR1.1 to BR1.5 | Time, energy, mode, packs and kind decide the matches |
| 2 Closest fit | BR2.1 to BR2.4 | Relax mode, then energy, then time; kind and packs never relax; none left is NoFitError |
| 3 Picking | BR3.1 to BR3.7 | One ordered pick algorithm, fit from the unnarrowed pool, cycles restart, a reroll keeps the context, deletes reach the Recommender and the card |
| 4 Reason | BR4.1, BR4.2 | Too tired narrows one pick; fit never changes |
| 5 Catalogue | BR5.1 to BR5.4 | Five packs, 10 or more actions each, every combination covered twice |
| 6 Personal actions | BR6.1 to BR6.4 | Name, duration, mode and kind checks, duplicates allowed, safe on bad data |
| 7 Preferences | BR7.1 to BR7.6 | Defaults, remembering, unreadable data reported as a field, one record |
