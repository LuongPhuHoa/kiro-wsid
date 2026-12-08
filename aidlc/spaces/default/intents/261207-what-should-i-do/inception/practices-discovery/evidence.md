# Evidence

## Project type

Greenfield. There is no code, no git history, no CI configuration and no reverse-engineering artifacts, so nothing was inferred from a codebase.

## Inspected

- aidlc/spaces/default/memory/org.md: the five matching sections (Way of Working, Walking Skeleton, Testing Posture, Deployment, Code Style) were read as framework defaults, not team facts.
- aidlc/spaces/default/memory/team.md: no affirmed content before this stage.
- aidlc/spaces/default/memory/project.md: one existing rule, to use the design-taste-frontend skill for the frontend. It is mentioned in Code Style and is not repeated as a new rule.
- ideation/approval-handoff/initiative-brief.md and ideation/feasibility/constraint-register.md: solo builder, no paid services (C-04), web app (C-01), data on the device (C-02), scope feature.

## Inferred

- The 80 percent line-coverage floor comes from the org default for scope feature, not from the person.

## Interview decisions

- Q1 Way of Working: B, short-lived feature branches merged into main. Uncertainty: there is no git in the project yet, so the branching practice cannot take effect until a repository is created.
- Q2 Walking Skeleton: B, no walking skeleton; build features one by one. No uncertainty.
- Q3 Testing Posture: A, test-after (build a part, then write and run its tests). No uncertainty.
- Q4 Deployment: C, no deployment for now. Uncertainty: the release path and host are undefined and will need a decision later.
- Q5 Code Style: A, Prettier and ESLint with standard settings and camelCase naming. Uncertainty: the project has no code yet, so the tools are not installed or configured.
- Consolidated summary: the person confirmed "Looks correct".

## Unresolved

- No git repository exists, although Q1 chose feature branches.
- No hard constraints were stated, so Mandated and Forbidden hold none.
