# Build vs Buy: What Should I Do

Upstream input: intent-statement (`../intent-capture/intent-statement.md`).

## Decision

- Build the core experience ourselves and reuse open-source libraries for generic parts such as timers and UI primitives. [Q3]

## Reasoning

| Part | Approach | Source |
|------|----------|--------|
| Core experience (one-action recommendation, calm feel) | Build | [Q2] [Q3] |
| Generic parts (timers, UI primitives) | Reuse open-source libraries | [Q3] |
| Hosted services | Not chosen | [Q3] |

- Keeping personal data on the user's own device fits building the core ourselves and avoiding hosted services. [Q3] [Q5]

## Assumptions & Open Questions

None.
