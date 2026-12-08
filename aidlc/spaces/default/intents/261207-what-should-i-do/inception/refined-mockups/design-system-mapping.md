# Design System Mapping: What Should I Do

Upstream inputs: wireframes and user-flow (`../../ideation/rough-mockups/`), stories (`../user-stories/stories.md`), requirements (`../requirements-analysis/requirements.md`) and team-practices (`../practices-discovery/team-practices.md`).

The design system is the design-taste-frontend skill (project rule), with colours taken from the Susurrus reference and the tokens dealt by the skill's `start.mjs brand` command on 2026-12-07. [Q2] [Q3] [Q6 of rough-mockups]

## Tokens (light, from the skill's output)

| Token | Value | Use |
|-------|-------|-----|
| --p-bg | #fffdf0 | Page ground (warm cream) |
| --p-surface | #f6f1e0 | Cards, chips at rest |
| --p-ink | #5c4534 | Text, lines, icons |
| --p-muted | #7a6551 | Labels and small meta only |
| --p-accent, --p-action | #5c4534 | The one accent: filled main button, focus ring, links |
| --p-action-ink | #fffdf0 | Text on the filled button |

## Tokens (dark, the skill's inverse grade)

| Token | Value | Use |
|-------|-------|-----|
| --p-inv-bg | #5c4534 | Page ground in the evening grade |
| --p-inv-surface | #675040 | Cards and chips |
| --p-inv-ink | #fffdf0 | Text |
| --p-inv-muted | #d4ccbd | Labels and small meta |
| --p-inv-action | #fffdf0 | Filled main button; label colour #5c4534 |

- One accent only, the brown ink; the interface stays neutral otherwise. [Q2]
- Colour is never the only signal: selected chips also show a check mark. [accessibility-checklist.md]
- No violet or lavender anywhere. [skill rule]

## Type

| Item | Value |
|------|-------|
| Pairing | Instrument Sans with DM Mono, dealt by the skill (a calm, friendly, precise neo-grotesk) [Q3] |
| Display weight | 500, tracking -0.028em, stretch 96 percent |
| Body | 16 px or more, line height 1.5 to 1.8, in the ink colour |
| Labels | 13 px at 500, sentence case |
| Mono | Timer digits |

Note: the Susurrus reference uses a serif. You left the pairing to the skill, so the serif look is not used; this is recorded so it can be changed. [Q3]

## Shape and spacing

- Radius "soft": 8 px controls, 12 px panels, 20 px cards. [skill default]
- Spacing scale 4, 8, 12, 16, 24, 32, 48, 64, 96, 128; cards 24 px apart (12 on a phone). [skill system]
- Content width up to 1200 on desktop; breakpoints 640 and 1024. [Q6]

## Components mapped to the skill's classes

| Component | Skill element | Note |
|-----------|---------------|------|
| MainButton, Start | `.btn.btn--primary` | The one filled button per view |
| Try another, Done, Pause, Stop | `.btn.btn--secondary` | One secondary style |
| ChoiceChipGroup | radio chips on the skill's chip look | One shape and one height |
| ActionCard | `.card` without a link, `.m-nolift` | No lift because it is not a link |
| TimerRing | page CSS inside a visual, `--p-h` | Only allowed page CSS place |
| Top bar | `header.nav`, fixed, 1 px hairline | Name left, switch and Starter packs right |
| Text links | `.link` | One link look |

## Motion mapping

| Motion | Skill rule | Source |
|--------|------------|--------|
| Hero entrance on load | Heading line by line, then the rest, about 1.1 s, once | [US6.3] |
| Hover and press | Button steps 14 percent and up 1 px; press sinks and scales .985; chips and links as the skill's hover layer | [Q4] |
| Breathing ring | One timed loop; needs the round pause control | [Q4] |
| Card change | Soft fade and a 12 px rise, 150 to 200 ms, ease-out | [US2.4 AC2.4.1] |
| Scroll | Nothing animates on scroll | skill rule |
| Reduced motion | Everything rests, nothing is hidden | [US6.3 AC6.3.2] |

## Required checks (for Code Generation)

- The skill's `gate.mjs` must end in `GATE: PASS` or `GATE: OPEN`, with copy, consistency, layout and perf checks, for the finished frontend. [project rule]
- The skill's own rules on no captions under visuals and real photographs apply to marketing pages; this is an app with no photographs. [assumption]

## Assumptions & Open Questions

- The skill's "software" kind covers the app; its shader effects and scenes are not used because the idea is calm and the person chose quiet motion with a breathing ring only. [Q4] [assumption]
- The skill is built for websites, so its one-section-per-screen and hero rules are applied to the single main screen and its steps. [assumption]
