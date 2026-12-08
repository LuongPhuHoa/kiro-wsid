# External Dependency Map: What Should I Do

Inputs: requirements, components, unit-of-work, contract-summary and team-practices. A Bolt is one build pass over a piece of the work, ending in something that runs.

No outside API, data, approval or team holds up this build. [Q4]

| Item | Bolt that uses it | Owner | Lead time | If it slips |
|------|-------------------|-------|-----------|-------------|
| Open-source libraries for generic parts such as timers and UI primitives | B1, B3 | the library maintainers | none (installed when needed) | choose another library or write a small one [market-research: build-vs-buy] |
| Web fonts for the design (Instrument Sans and DM Mono) | B1, B3 | the font provider | none | the design skill's tokens name Google Fonts; to keep data on the device the fonts should be saved with the app rather than loaded from a service [assumption] |
| Git repository for feature branches | all | the idea owner | minutes | work on one line until git is set up [team-practices: Way of Working] |

## Assumptions & Open Questions

- Whether fonts are stored with the app or loaded from a font service is open; it affects the privacy-first rule and the no hosted service rule. [assumption]
