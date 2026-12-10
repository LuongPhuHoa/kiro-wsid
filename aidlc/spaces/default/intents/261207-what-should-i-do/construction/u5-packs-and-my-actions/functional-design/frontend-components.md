# Frontend Components: u5-packs-and-my-actions

Upstream inputs: unit-of-work (`../../../inception/units-generation/unit-of-work.md`), story map (`../../../inception/units-generation/unit-of-work-story-map.md`), stories (`../../../inception/user-stories/stories.md`), requirements (`../../../inception/requirements-analysis/requirements.md`), components (`../../../inception/domain-design/components.md`) and contract summary (`../../../inception/contract-design/contract-summary.md`, contracts C2 and C4). The screens and states come from the refined mockups (`../../../inception/refined-mockups/mockups.md` and `interaction-spec.md`). The ordered behaviour is in `functional-spec.md`. This file names the components, what each holds and which message it uses.

## Component hierarchy

```mermaid
graph TD
  PacksView --> PackSwitchList
  PackSwitchList --> SwitchControl
  PacksView --> KindFilter
  KindFilter --> ChoiceChipGroup
  PacksView --> KindNote
  PacksView --> StatusNote
  MyActionsView --> ActionList
  ActionList --> ActionRow
  ActionRow --> DeleteConfirm
  MyActionsView --> ActionForm
  ActionForm --> FieldError
  ActionForm --> MoreOptions
  MyActionsView --> EmptyState
  MyActionsView --> StatusNote
```

<!-- Text fallback: The Starter packs view holds the list of pack switches, the kind filter (a chip group), a kind note for all packs off and a status note. The My actions view holds the action list (rows with an inline delete confirmation), the add and edit form (with field errors and the More options disclosure), an empty state and a status note. -->

## Components

| Component | Kind | What it holds (props and state) | Sends or reads |
|-----------|------|--------------------------------|----------------|
| PacksView | view | the packs, the switches, the kind filter, the note | `library/packs/list`, `preferences/get`, `preferences/set` |
| PackSwitchList | display | one SwitchControl per pack | none |
| KindFilter | input | ChoiceChipGroup with All, Eat, Watch, Play | the parent sends `preferences/set` with key `kind` |
| MyActionsView | view | the list, the open form or confirmation, the note | `library/personal-action/list`, `save`, `update`, `delete`, the `changed` notice |
| ActionList, ActionRow | display | name, duration, energy; Edit and Delete | none |
| DeleteConfirm | input | "Delete <name>?" with Delete and Keep; focus on Keep | the parent sends `library/personal-action/delete` |
| ActionForm | input | name, duration, energy; moods and kind under MoreOptions; field errors; `busy` while saving | the parent sends `save` or `update` |
| MoreOptions | disclosure | open or closed; a button with `aria-expanded` | none |
| FieldError | feedback | one short sentence under a field, tied to it by `aria-describedby` | none |
| EmptyState | feedback | the empty message and Add | none |
| SwitchControl, ChoiceChipGroup, PrimaryButton, SecondaryButton, KindNote, StatusNote | shared controls of u4-main-flow (contract C4) | as in u4 | none |

## State and data flow

- Each view reads fresh data when it opens and keeps it only while it is shown.
- A switch or filter change is shown at once, sent with `preferences/set`, and put back if the save fails.
- The list changes only after `save`, `update` or `delete` succeeds; a `changed` notice for a change made elsewhere reloads the list.
- The form keeps what was typed until a save succeeds or the person presses Cancel.

## Form validation

| Field | Rule (matches u2-core-logic BR6.1) | Error under the field |
|-------|-------------------------------------|-----------------------|
| Name | not empty after trimming; at most 60 characters | "Give it a name." / "Keep the name to 60 characters." |
| Duration in minutes | a whole number from 1 to 240 | "Use a whole number of minutes from 1 to 240." |
| Energy | Low, Medium or High (Medium chosen by default) | "Choose an energy." |
| Moods | any of Focus, Unwind, Bored, Change of pace; none means every mood | none |
| Kind | None, Eat, Watch or Play | none |

The form checks before sending; an InvalidActionError from u2 is the backstop and its `fields` place the errors.

## Integration points

| With | Through | What this Unit relies on |
|------|---------|--------------------------|
| u4-main-flow | contract C4 | `mountView`, `setTopBarLink`, `moveFocus`, `announce`, the Back link and the shared controls; the card replacement after a delete |
| u2-core-logic | contract C2 plus its additions | `library/packs/list`, `preferences/get` and `set`, `library/personal-action/list`, `save`, `update`, `delete` and `changed` |

## Test hooks and accessibility

- Every interactive element carries a `data-testid`, for example `pack-switch-<packId>`, `kind-chip-<kind>`, `add-action`, `action-name`, `action-duration`, `energy-chip-<energy>`, `more-options`, `mood-<mode>`, `kind-option-<kind>`, `save-action`, `cancel-action`, `edit-<id>`, `delete-<id>`, `confirm-delete-<id>`, `keep-<id>`.
- Each view has one h1; switches have role switch and a name; the filter is a radio group; field errors are tied to their fields; the disclosure states whether it is open; nothing is shown by colour alone; tap targets are 44 pixels on a phone; reduced motion stops the knob's slide.

## Assumptions & Open Questions

- The views use the shared controls and the tokens of earlier Units; the layout follows the one-screen container of u4-main-flow. [assumption]
