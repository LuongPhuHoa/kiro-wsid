# Unit Dependencies: What Should I Do

Upstream inputs: components and decisions (`../domain-design/`), requirements, stories, mockups and interaction-spec. This document describes topology only. It does not choose a build order or a critical path.

## Dependency Graph

- u2-core-logic depends on u1-foundation, because it uses the storage helper. [Q2]
- u3-timer-and-history depends on u1-foundation, because it uses the storage helper. [Q2]
- u4-main-flow depends on u1-foundation (tokens and styles), u2-core-logic (suggestions, choices) and u3-timer-and-history (timer and completion). [Q2]
- u5-packs-and-my-actions depends on u4-main-flow (the app frame, top bar and shared controls). [Q2]
- u6-insights depends on u4-main-flow. [Q2]

```yaml
units:
  - name: u1-foundation
    kind: packaging
    depends_on: []
  - name: u2-core-logic
    kind: library
    depends_on: [u1-foundation]
  - name: u3-timer-and-history
    kind: library
    depends_on: [u1-foundation]
  - name: u4-main-flow
    kind: ui
    depends_on: [u1-foundation, u2-core-logic, u3-timer-and-history]
  - name: u5-packs-and-my-actions
    kind: ui
    depends_on: [u4-main-flow]
  - name: u6-insights
    kind: ui
    depends_on: [u4-main-flow]
```

## Integration Points

| From | To | What crosses | Source |
|------|----|--------------|--------|
| u4-main-flow | u2-core-logic | Asks for a suggestion and for another; reads and updates choices and settings | [domain-design ADR-003] |
| u4-main-flow | u3-timer-and-history | Starts, pauses and stops the timer; records a finish | [domain-design ADR-003] |
| u2-core-logic | u1-foundation | Saves and reads its own data through the storage helper | [domain-design ADR-005] |
| u3-timer-and-history | u1-foundation | Saves and reads its own data through the storage helper | [domain-design ADR-005] |
| u5-packs-and-my-actions | u2-core-logic | Reads and changes pack switches and personal actions | [domain-design ADR-003] |
| u6-insights | u3-timer-and-history | Reads the two insights | [domain-design ADR-003] |

## Parallel Development Opportunities

- u2-core-logic and u3-timer-and-history have no edge between them. [Q2]
- u5-packs-and-my-actions and u6-insights have no edge between them. [Q2]

## Assumptions & Open Questions

None.
