# Entities: u2-core-logic

Upstream inputs: components (`../../../inception/domain-design/components.md`), contracts (`../../../inception/contract-design/contract-summary.md`), requirements and stories. Choices come from `functional-design-questions.md` (Q1 to Q3). Storage record names come from contract C1 (`preferences`, `personal-actions`).

```yaml
entities:
  - name: Pack
    owner: ActionLibrary
    description: A named group of starter actions. The five packs ship with the app and cannot be edited or deleted.
    attributes:
      - { name: id, type: text, required: true, unique: true, allowed: [deep-work-warmup, quick-reset, tiny-tidy, creative-spark, weekend-leisure] }
      - { name: name, type: text, required: true, unique: true, allowed: [Deep Work Warmup, Quick Reset, Tiny Tidy, Creative Spark, Weekend Leisure] }
    constraints:
      - exactly five packs exist
      - each pack holds at least 10 actions
    relationships:
      - { to: Action, cardinality: one-to-many, direction: Pack holds Action }
  - name: Action
    owner: ActionLibrary
    description: One thing the person can do. A starter action belongs to a Pack. A personal action belongs to none.
    attributes:
      - { name: id, type: text, required: true, unique: true, constraints: "starter actions use the pack id and a number (for example quick-reset-03); personal actions use a generated id starting with my-" }
      - { name: name, type: text, required: true, min: 1, max: 60, constraints: "trimmed, not empty after trimming" }
      - { name: durationMinutes, type: whole number, required: true, min: 1, max: 240 }
      - { name: energy, type: choice, required: true, allowed: [low, medium, high], constraints: "order is low, then medium, then high" }
      - { name: modes, type: list of choice, required: "starter: yes, at least one; personal: no", allowed: [focus, unwind, bored, change-of-pace], constraints: "every item must be an allowed value" }
      - { name: kind, type: choice, required: false, allowed: [eat, watch, play, none], default: none }
      - { name: reason, type: text, required: "starter: yes; personal: no", max: 140, constraints: "short sentence shown on the card; a personal action without a reason gets the line 'One of your own actions.'" }
      - { name: packId, type: text, required: false, references: Pack, constraints: "set on starter actions, empty on personal actions" }
    relationships:
      - { to: Pack, cardinality: many-to-one-optional, direction: Action belongs to Pack }
  - name: ContextChoice
    owner: Preferences
    description: The latest time, energy and mode the person chose.
    attributes:
      - { name: time, type: choice, required: false, allowed: ['5', '15', '30', '60', open], default: unset }
      - { name: energy, type: choice, required: true, allowed: [low, medium, high], default: medium }
      - { name: mode, type: choice, required: true, allowed: [focus, unwind, bored, change-of-pace], default: change-of-pace }
  - name: PackSwitch
    owner: Preferences
    description: Whether one pack is on. One row per pack.
    attributes:
      - { name: packId, type: text, required: true, unique: true, references: Pack }
      - { name: on, type: yes or no, required: true, default: "yes" }
    relationships:
      - { to: Pack, cardinality: one-to-one, direction: PackSwitch turns one Pack on or off }
  - name: KindFilter
    owner: Preferences
    description: The eat, watch or play filter from the Starter packs view.
    attributes:
      - { name: kind, type: choice, required: true, allowed: [all, eat, watch, play], default: all }
  - name: ThemeSetting
    owner: Preferences
    description: The look and motion choices.
    attributes:
      - { name: themeOverride, type: choice, required: true, allowed: [device, light, dark], default: device }
      - { name: stillMotion, type: yes or no, required: true, default: "no" }
  - name: PreferencesRecord
    owner: Preferences
    description: The one saved record named preferences. It holds ContextChoice, every PackSwitch, KindFilter and ThemeSetting together.
    attributes:
      - { name: context, type: ContextChoice, required: true }
      - { name: packs, type: list of PackSwitch, required: true }
      - { name: kind, type: KindFilter, required: true }
      - { name: theme, type: ThemeSetting, required: true }
    constraints:
      - a missing field takes its default, so an older or partial record still reads
      - an unknown pack id is ignored
  - name: PersonalActionsRecord
    owner: ActionLibrary
    description: The one saved record named personal-actions. It holds the person's own actions in the order they were added.
    attributes:
      - { name: actions, type: list of Action, required: true }
    constraints:
      - every item passes the personal action rules before it is used; an item that does not is dropped
  - name: SuggestionCycle
    owner: Recommender
    description: Kept in memory only for the current visit, never saved. It remembers which actions were shown for the current context so a reroll does not repeat.
    attributes:
      - { name: contextKey, type: text, required: true, constraints: "time, energy and mode of the request, joined with the kind filter and pack switches in force at pick time" }
      - { name: shownIds, type: list of text, required: true, default: empty }
      - { name: lastId, type: text, required: false }
    relationships:
      - { to: Action, cardinality: many-to-many, direction: SuggestionCycle refers to shown Actions by id }
```

## Summary

- Two entities are data the person can see: Action and Pack. Five Packs ship fixed; Actions come from the packs or from the person.
- Preferences keeps one saved record that bundles the context choice, the pack switches, the kind filter and the theme.
- ActionLibrary keeps one saved record of personal actions. Starter actions are fixed in the app and are never saved.
- SuggestionCycle lives only in memory for the visit. Reloading the page starts a new cycle, which is fine because nothing about it is promised across reloads.
