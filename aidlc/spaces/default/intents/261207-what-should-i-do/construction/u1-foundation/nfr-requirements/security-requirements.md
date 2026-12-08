# Security Requirements: u1-foundation

Upstream inputs: requirements (`../../../inception/requirements-analysis/requirements.md`) and contract-summary (`../../../inception/contract-design/contract-summary.md`). Questions and answers: `nfr-requirements-questions.md`. Functional Design did not run for this Unit, which is a packaging Unit with no business rules.

Scope of this Unit: the project base, design tokens and base styles, the storage helper, and the formatter, linter and test setup. It has no screens and no business logic. There is no sign-in, no server and no money, so the security surface is small: data saved on the device and what the page loads.

## Detailed Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| NFR2.1 | The built page weighs under 200 KB compressed, not counting the font files, and loads its first screen within 2 seconds on a fast mobile (4G) connection. | [Q4] [requirements: NFR2] |
| NFR2.2 | The base styles and fonts cause no layout shift on load: font files are saved with the app and sized so text does not jump. | [Q3] [Q4] |
| NFR3.1 | The base tokens meet WCAG 2.1 AA contrast in light and dark: text at 4.5:1 or better, with the cream and brown pairs from the design tokens. | [requirements: NFR3] [mockups: design-system-mapping] |
| NFR5.1 | The base styles honour the device's reduced motion setting: every animation, transition and loop in the base layer stops or becomes still. | [requirements: NFR5] |
| NFR6.1 | The storage helper saves records only on the device, under the four record names in the contract, and makes no network request. Nothing personal leaves the device. | [requirements: NFR6] [contract-summary: C1] |
| NFR6.2 | The storage helper reports data it cannot read as an unreadable-data error and never returns a half-read value. | [contract-summary: C1] [Q4 of contract-design] |
| NFR6.3 | Saved values are read back as plain data only: the helper never runs code from a saved value and checks the shape of what it reads. | [security phase rule: validate inputs at boundaries] |
| NFR7.1 | The base styles provide the three layout breakpoints (phone to 639 wide, tablet 640 to 1023, desktop 1024 and wider, content up to 1200 wide) and 44 pixel tap targets. | [requirements: NFR7] [mockups: Q6] |
| NFR8.1 | The test setup runs unit tests and a coverage report, fails below an 80 percent line-coverage floor, and runs a few end-to-end checks of the main flow. | [requirements: NFR8] [Q2] [team-practices: Testing Posture] |
| NFR9.1 | The build needs no paid or hosted service; every tool used is free and runs on the idea owner's machine. | [requirements: NFR9] |
| NFR7.2 | Browser support: the latest two versions of Chrome, Edge, Firefox and Safari, on desktop and phone. | [Q5] [requirements: NFR7] |

## Security Considerations

- Authentication and authorization: none, because there are no accounts and no server. [requirements: NFR6]
- Data protection: saved data is the person's own choices and finished actions, kept on the device only. The page sets a strict content policy (no inline scripts, same-origin only, plus the font service if one were used); here fonts are saved with the app, so no outside origin is needed. [Q3]
- Secrets: none exist; none are written in code. [construction phase rule: Security]
- Input handling: the personal action form (a later Unit) validates every field at the boundary; the storage helper validates what it reads. [NFR6.3]
- Supply chain: dependencies are pinned and few (build tool, test tools, formatter, linter); no runtime library is added without a reason. [assumption]
- Compliance: none known. [feasibility Q5]

## Assumptions & Open Questions

- The exact content policy text is chosen when the build is set up. [assumption]
