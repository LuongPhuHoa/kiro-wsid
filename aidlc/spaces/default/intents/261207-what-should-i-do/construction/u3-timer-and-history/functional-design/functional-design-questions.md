# Functional Design Questions: u3-timer-and-history

Context: u3-timer-and-history holds the timer that survives a reload (TimerSession) and the record of finished actions with the two insights (CompletionHistory). Start, pause, resume, stop, the soft ending, "5 more minutes", counting up for open-ended time, resuming after a reload, saving a finish, keeping 30 days and the two insights are already settled in the requirements and the stories. These three questions are what is still open for the rules.

## Q1. [Insights] How should the "time of day when I finished most" be grouped?

Insights name the time of day when the person finished most actions. Each finish is saved with its time on the person's own device clock.

- A. Four parts of the day: morning (05:00 to 11:59), afternoon (12:00 to 16:59), evening (17:00 to 21:59), night (22:00 to 04:59) (recommended: reads naturally in one gentle sentence)
- B. Three parts of the day: morning (05:00 to 11:59), afternoon (12:00 to 17:59), evening and night (18:00 to 04:59)
- C. The exact hour, for example "around 3 pm"
- X. Other (please specify)

[Answer]: A

## Q2. [Timer] How long should a saved timer wait for the person to come back?

A timer is saved so a reload keeps it. If the page is closed and reopened much later, the saved timer may be very old. A countdown whose time ran out while the page was closed shows the soft end message (AC4.5.3); this question is about how old a saved timer may be before it is dropped instead of restored.

- A. Keep a saved timer for 12 hours; an older one is dropped and the app starts clean on the main screen (recommended: covers a long break or a night, never shows a stale timer the next day)
- B. Keep it for 24 hours
- C. Keep it until the person stops it or finishes it, however long that takes
- X. Other (please specify)

[Answer]: A

## Q3. [Insights] How should finished personal actions count in "the pack I finished most often"?

A finish from the starter packs is saved with its pack. A finish of one of the person's own actions has no pack.

- A. Count own actions as their own group called "My actions", so it can be the one finished most often (recommended: every finish counts and the sentence stays truthful)
- B. Leave own actions out of the pack sentence, and only name a starter pack; they still count for the time of day
- C. Do not save own actions in the history at all
- X. Other (please specify)

[Answer]: A
