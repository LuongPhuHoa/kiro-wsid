# Functional Spec: u5-packs-and-my-actions

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), story map (`../../../inception/units-generation/unit-of-work-story-map.md`), stories (`../../../inception/user-stories/stories.md`), requirements (`../../../inception/requirements-analysis/requirements.md`), components (`../../../inception/domain-design/components.md`) and contract summary (`../../../inception/contract-design/contract-summary.md`). Screens come from the refined mockups (`../../../inception/refined-mockups/mockups.md`, Screen B and Screen C, and `interaction-spec.md`, PackSwitch and KindFilter). Choices come from `functional-design-questions.md` (Q1, Q2). This is a `ui` Unit with no entities or rules of its own: it keeps no saved data (u2-core-logic keeps the pack switches, the kind filter and the personal actions), so this file is the source of truth for the two views, their workflows, states and focus. The components are in `frontend-components.md`.

Stories this Unit implements (the other half of each is built by the Unit named on its row in the story map): US3.2, US3.3 and US7.1.

## Scope

u5-packs-and-my-actions builds two views and mounts them through the app frame of u4-main-flow (contract C4):

- **Starter packs** (route `#/packs`): five pack switches, the eat, watch and play filter, and the all-packs-off note.
- **My actions** (route `#/my-actions`): the list of the person's own actions, the add and edit form, the inline delete confirmation and the empty state.

It does not pick actions, keep data or change the main screen. Build order inside the Unit: the Starter packs view, then My actions. [story map: Implementation Order]

## Channel use

| Topic | Used for | Failure the view handles |
|-------|----------|--------------------------|
| `library/packs/list` | the five packs with their names | none expected; an empty reply shows the kind note of W5 |
| `preferences/get` | the pack switches and the kind filter in force | none thrown; `unreadable` names `preferences` once |
| `preferences/set` with key `pack` | one pack switched on or off | StorageFullError: a plain note, the switch goes back to its saved state |
| `preferences/set` with key `kind` | the kind filter | StorageFullError: a plain note, the filter goes back to its saved value |
| `library/personal-action/list` | the person's own actions in the order added | none thrown; `unreadable` names `personal-actions` once |
| `library/personal-action/save` | a new action | InvalidActionError with `fields`: errors under each field; StorageFullError: a plain note, what was typed is kept |
| `library/personal-action/update` | an edited action | as for save; an unknown id shows the plain note and reloads the list |
| `library/personal-action/delete` | a confirmed delete | StorageFullError: a plain note, the action stays; `removed: false` reloads the list |
| `library/personal-action/changed` (notice) | keep the list current when the change came from elsewhere | none |

## Workflows

### W1 Mount and reach the views

1. At start-up the Unit registers its two views with `mountView` (ids `packs` and `my-actions`, titles "Starter packs" and "My actions") and its two top bar links with `setTopBarLink` (labels "Starter packs" and "My actions"). The frame shows a view when its route is opened and the browser's Back, or the view's Back link, returns to the main screen with the step kept (u4-main-flow, W8).
2. Every view sets its own h1 and the frame moves focus to it on arrival (contract C4).
3. The views read fresh data every time they are opened, so a change made in the other view is shown.

### W2 Switch a pack on or off (US3.2)

1. The Starter packs view shows the five packs from `library/packs/list`, each with a switch that shows the saved on or off state from `preferences/get`. Every pack is on for a first visit. [AC3.1.1]
2. A switch changes at once and is saved with `preferences/set` (`{ key: 'pack', packId, on }`). A switched-off pack's actions no longer appear in suggestions, because u2-core-logic reads the switches at pick time. [AC3.2.1]
3. The choice is remembered: reopening the app shows the switch as it was left. [AC3.2.2]
4. A failed save puts the switch back to its saved state and shows one plain note; the other switches are untouched.
5. Each switch is a labelled switch role, keyboard operable with Space and Enter, with the pack name as its name; the knob slides by transform over 180 milliseconds, still under reduced motion. [interaction-spec: PackSwitch and KindFilter]

### W3 All packs off (US3.2)

1. When every pack is switched off, the kind filter is replaced by a kind note: "Every pack is off. Turn one on to get suggestions from it." The note names that the person's own actions can still be suggested when they have some. [interaction-spec: PackSwitch and KindFilter] [u2-core-logic BR2.4]
2. On the main screen, asking for an action with every pack off shows u4-main-flow's kind message with a link to this view. [AC3.2.3]
3. Turning one pack back on brings the filter back with its saved value.

### W4 Filter by kind (US3.3)

1. The kind filter is one radio group with All first, then Eat, Watch and Play, showing the saved value from `preferences/get` (All on a first visit). The arrow keys move within it and the chosen chip has a check mark. [AC3.3.1, AC3.3.2]
2. A choice is saved with `preferences/set` (`{ key: 'kind', value }`). Eat, Watch or Play keeps only actions of that kind in suggestions; All removes the filter. u2-core-logic applies it at pick time. [AC3.3.1, AC3.3.2]
3. When the filter leaves no action that fits, the closest-fit behaviour of u2-core-logic applies on the main screen. [AC3.3.3]
4. A failed save puts the filter back and shows the plain note.

### W5 See my own actions (US7.1)

1. The My actions view lists the person's own actions in the order added, each row with its name, duration ("10 min") and energy ("Low"), and Edit and Delete. An Add button sits by the heading. [mockups: Screen C]
2. With no actions the list is replaced by a kind empty state: "No actions of your own yet. Add one and it can be suggested." with the Add button.
3. When the saved list could not be read, one plain note says so; the list starts empty and the person can still add an action.
4. Names are shown as text, never as markup.

### W6 Add or edit an action (US7.1, Q1)

1. Add opens the form in place of the list's top; Edit opens the same form filled in for that row. Focus moves to the Name field.
2. The form shows Name, Duration in minutes and Energy (Low, Medium, High). Under a "More options" disclosure, closed by default, it also offers Moods (Focus, Unwind, Bored, Change of pace, any number, none meaning every mood) and Kind (None, Eat, Watch, Play, None meaning no kind). An edited action whose moods or kind are set opens with "More options" open. [Q1 A]
3. Save sends `library/personal-action/save` (or `update` with the id). On success the form closes, the list shows the action and focus moves to its row, and the polite announcement says "Saved <name>". The action can appear in suggestions at once. [AC7.1.1]
4. An empty name or a duration of zero (or outside 1 to 240 whole minutes, or a name longer than 60 characters) is refused: the form stays open, keeps everything typed, shows a short error under each field named in the error's `fields`, and focus moves to the first field to fix. The checks match u2-core-logic BR6.1, so the form also checks before sending, and the error from u2 is the backstop. [AC7.1.2]
5. Cancel closes the form without saving and returns focus to Add or to the Edit button of the row.
6. A failed save (storage full) keeps the form open with what was typed and shows the plain note.

### W7 Delete an action (US7.1, Q2)

1. Delete turns the row into an inline confirmation: "Delete <name>?" with Delete and Keep, focus on Keep. Nothing opens over the screen. [Q2 A]
2. Keep returns the row as it was and focus to its Delete button.
3. Delete sends `library/personal-action/delete`. The row is removed, focus moves to the next row's Delete button (or the previous one, or Add when the list is empty), and the polite announcement says "Deleted <name>".
4. If the deleted action is the one on the main screen's card, u4-main-flow replaces the card with a new suggestion when the person returns to it, through the `library/personal-action/changed` notice (u2-core-logic BR3.7). This view only deletes and confirms. [AC7.1.3]
5. A failed delete keeps the row and shows the plain note.

## View states

| View | State | Shown when |
|------|-------|------------|
| Starter packs | default | switches and the filter |
| Starter packs | all off | every pack off: the kind note replaces the filter |
| Starter packs | note | a switch or filter could not be saved, or the preferences were unreadable |
| My actions | list | one or more actions |
| My actions | empty | no actions |
| My actions | form | adding or editing |
| My actions | field errors | a save was refused for a field |
| My actions | confirm | a row asks to confirm a delete |
| My actions | note | a save or delete failed, or the list was unreadable |

## Focus and announcements

| Moment | Focus lands on | Polite announcement |
|--------|----------------|---------------------|
| a view opens | its h1 (the frame) | none |
| Add or Edit | the Name field | none |
| a save succeeds | the saved row | "Saved <name>" |
| a save is refused | the first field to fix | none (the errors are in the form) |
| Cancel | Add, or the row's Edit | none |
| Delete pressed | Keep | none |
| Keep | the row's Delete | none |
| a delete succeeds | the next row's Delete, or Add | "Deleted <name>" |

## Error Handling

| Condition | What the person sees | What is left behind |
|-----------|----------------------|---------------------|
| A switch or the filter cannot be saved | the control goes back with a plain note | the saved value |
| Preferences unreadable | one plain note; every pack on and All | defaults |
| Personal actions unreadable | one plain note; empty list | the unreadable record is left alone until a save |
| A field is invalid | an error under each field, everything typed kept | nothing saved |
| An action cannot be saved or deleted | a plain note, the form or row kept | the list as it was |
| An edit or delete for an id that is gone | a plain note; the list reloads | the current list |

## Corner Conditions

Swept against the corner checklist for a single-user, local-only screen set.

- Empty: an empty list says so and offers Add; all packs off says so and offers to turn one on.
- Text: names are trimmed and limited to 60 characters before sending; long names wrap; names are shown as text.
- Double submit: Save and Delete are busy while their reply is pending, so a second press does nothing.
- Duplicate names: allowed (u2-core-logic BR6.2); each row has its own id, so Edit and Delete act on the right one.
- Unsaved input on navigation: leaving the view with the form open drops what was typed. This is accepted for a short form. [assumption]
- Keyboard and screen readers: every control is reachable by keyboard, switches and chips have names, states are never shown by colour alone, and tap targets are 44 pixels on a phone.
- Another tab: each opening of a view reads fresh data. [assumption]

## Derived View: Rules Summary

This Unit owns no business rules. It relies on u2-core-logic for the pack switches and kind filter at pick time (BR1.4), all packs off (BR2.4), personal action limits (BR6.1), duplicate names (BR6.2), save, edit and delete (BR6.3) and the change notice (BR3.7), and on u4-main-flow for the frame, the Back link and the card replacement.

## Assumptions & Open Questions

- Leaving a view with the form open drops what was typed, with no warning. [assumption]
- The wording of notes and the empty state is draft copy for the design skill's copy checks in Code Generation. [assumption]
- Q1 (form fields): name, duration and energy, plus moods and kind under "More options", closed by default. [Q1]
- Q2 (delete): an inline confirmation in the row with Delete and Keep. [Q2]
