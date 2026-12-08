# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

We use short-lived feature branches and merge each one into `main` when the change is done. Branches stay small and are merged within a day or two.

- **Integration branch**: main

## Walking Skeleton

We do not run a walking skeleton ceremony. We build features one by one.

## Testing Posture

We treat tests as part of every piece of work. We build a part, then write and run that part's tests.

- **Methodology**: test-after
- **Ordering**: We implement each part first, then write and run that part's tests before moving on.
- **Methodology evidence**: The person chose test-after in the interview (Q3). The project is greenfield, so there is no code or history to inspect.
- Coverage: 80 percent line-coverage floor, from the org default for feature scope.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

We have no deployment for now. We will define one when the project needs it.

## Code Style

We use Prettier and ESLint with their standard settings, and the language's usual naming (camelCase). Frontend design and implementation follow the design-taste-frontend skill, as already recorded in project.md.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
