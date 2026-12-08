# Scope Document: What Should I Do

Upstream inputs: intent-statement (`../intent-capture/intent-statement.md`), feasibility-assessment and constraint-register (`../feasibility/`).

## In Scope: Must Have

| Capability | Source |
|------------|--------|
| Quick context selector (available time, energy level, mood or mode) | [Q1] |
| One-action recommendation with a short reason and estimated duration, plus Start, Reroll and Done | [Q1] |
| Curated starter packs of ready-made actions | [Q1] |
| Mini action timer tied to the current suggestion | [Q1] |
| A calm, relaxed, interactive experience across the whole first version, built with the design-taste-frontend skill | [Q5], and the project rule in `aidlc/spaces/default/memory/project.md` |

## In Scope: Later in the First Version, If Time Allows

| Capability | Source |
|------------|--------|
| Personal action bank (add, edit, delete your own actions with time and energy tags) | [Q2] |
| Insights from past completions | [Q3] |
| Dedicated "what to eat / watch / play" modes | [Q3] |

- The exact priority of insights and the eat/watch/play modes relative to the personal action bank was not chosen. [assumption]

## Out of Scope

| Item | Source |
|------|--------|
| AI or rule-based personalization from history | Intent Capture Q6 |
| Micro-step breakdown of big tasks | Intent Capture Q6 |
| Widgets, shortcuts and cloud sync across devices | Intent Capture Q6 |

## Constraints That Shape Scope

- A web app that works well on phones and desktops, stored on the device, with no outside systems. (constraint-register C-01, C-02)
- No budget for paid services. (constraint-register C-04)

## Sequencing

- Dependency first: build whatever the other capabilities rely on before the capabilities that use it. [Q4]

## Assumptions & Open Questions

- The priority of insights and the eat/watch/play modes relative to the personal action bank is open. [assumption]
- How much completion history is kept for insights is open. [assumption]
