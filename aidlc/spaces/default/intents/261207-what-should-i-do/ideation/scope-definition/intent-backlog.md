# Intent Backlog: What Should I Do

Upstream inputs: intent-statement, feasibility-assessment and constraint-register (see `scope-document.md`). Items are proto-Units, ordered dependency first. [Q4]

## Backlog (MoSCoW)

| # | Proto-Unit | Priority | Depends on | Source |
|---|------------|----------|------------|--------|
| 1 | Action library: curated starter packs of ready-made actions, tagged by time and energy | Must | none | [Q1] |
| 2 | Quick context selector (time, energy, mood or mode) | Must | none | [Q1] |
| 3 | One-action recommendation card with reason and duration, plus Reroll and Done | Must | 1, 2 | [Q1] |
| 4 | Mini action timer for the current suggestion (Start) | Must | 3 | [Q1] |
| 5 | Calm, relaxed, interactive experience across all screens | Must (cross-cutting) | applies to 2, 3, 4 | [Q5] |
| 6 | Personal action bank (add, edit, delete own actions) | Could | 1 | [Q2] |
| 7 | Dedicated "what to eat / watch / play" modes | Should | 1, 2 | [Q3] [assumption] |
| 8 | Insights from past completions | Should | 3 | [Q3] [assumption] |

## Won't Have in This Version

- AI or rule-based personalization, micro-step breakdown, and widgets, shortcuts and cloud sync (Intent Capture Q6).

## Value Stream

- Value stream: a person picks time, energy and mood, gets one fitting action, starts it with a timer, and marks it done. [Q1]

## Assumptions & Open Questions

- Items 7 and 8 are marked Should because the answers brought them into scope but did not rank them. [assumption]
