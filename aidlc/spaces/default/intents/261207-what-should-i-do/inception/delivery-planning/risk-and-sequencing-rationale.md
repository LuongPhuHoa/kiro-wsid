# Risk and Sequencing Rationale: What Should I Do

Inputs: requirements, stories, mockups, components, unit-of-work, unit-of-work-dependency, unit-of-work-story-map, contract-summary and team-practices. A Bolt is one build pass over a piece of the work, ending in something that runs.

## Heuristic

- Value-first: build the pieces the main screen needs so the core loop runs early, and leave the side views last. [Q1]
- Walking skeleton (the smallest end-to-end slice, built first) is not used, because the team does not run that ceremony. [team-practices: Walking Skeleton]
- No scoring model such as WSJF was chosen, so no scores are given. [Q1]

## Why This Order

- B1 first: nothing else can be built without the foundation, and the matching rule in core logic is the first worry. [Q5] [unit-of-work-dependency]
- B2 next: the timer is the second worry (reload corner cases) and is needed by the main screen. [Q5]
- B3 third: it needs B1 and B2, and it is the home of the calm, interactive feel, the other worry. [Q5] [unit-of-work-dependency]
- B4 last: the packs, My actions and Insights views are Should or Could items that depend on B3. [scope-document] [unit-of-work-dependency]

## Follows the Dependency Graph

- B1 holds U1 and U2; U2 depends on U1. B2 holds U3, which depends on U1. B3 holds U4, which depends on U1, U2 and U3. B4 holds U5 and U6, which depend on U4. No Bolt order breaks an edge, so there is no deviation from topological order. [unit-of-work-dependency]

## Risks

| Risk | Where | Mitigation |
|------|-------|------------|
| The matching rule is wrong in corner cases | B1 | Test the rule after each part, with the cases in the stories [team-practices: Testing Posture] |
| The timer loses time on a reload | B2 | Test the reload cases, including a time that ended while closed [stories: US4.5] |
| The look and motion do not feel calm | B3 | Use the design skill's checks and review each screen with you before approving [project rule] |
| Contracts are incomplete (review findings R-01 to R-04 of Contract Design) | B1 to B4 | Settle the missing messages and the error route in Functional Design before building [contract-summary: Open Questions] |
| No git yet, so feature branches cannot be used | all | Run `git init` and commit before B1 [team-practices: Way of Working] |

## Assumptions & Open Questions

- The parallel intent of Q3 means B2 starts after only U1 of B1 is done; this needs the parallel execution setting. [assumption]
