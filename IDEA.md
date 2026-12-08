# IDEA.md — What Should I Do

## 1. Overview & Core Problem

### Problem
People make tens of thousands of decisions every day and often experience **decision fatigue** or **analysis paralysis**. When someone has 15 free minutes, feels low on energy, or is stuck between tasks, scrolling through a long to-do list or social media rarely helps—and often drains even more time and mental energy.

### Solution
**What Should I Do** is an app that recommends **one best action to take right now** instead of forcing users to choose from an overwhelming list. It combines real-time context (available time, energy level, mood, and mode) with personal actions or curated suggestions to deliver a clear, low-friction next step.

---

## 2. Target Audience

* **Knowledge Workers / Freelancers / Developers:** Frequently encounter short gaps (10–30 minutes between meetings or low-focus stretches) and need a quick, sensible micro-task or reset activity.
* **Students:** Prone to procrastination and distraction; benefit from low-friction study starters or intentional recovery breaks.
* **Everyday Deciders:** People who want fast, stress-free suggestions for daily life moments (what to eat, watch, tidy, or do when bored) without overthinking.

---

## 3. Value Proposition

* **Fewer Choices, Clearer Direction:** Surfaces **one primary recommendation** ("Do this now") with at most 1–2 backups if the user passes.
* **Context-Aware Beyond Deadlines:** Matches suggestions to *time* and *energy*, not just due dates or urgency.
* **Fast & Low Pressure:** Open the app, tap 2–3 quick context signals in seconds, get a suggestion, and start immediately.

---

## 4. Core Features (MVP)

### 4.1. Quick Context Selector
Users pick a few quick inputs before getting a suggestion:
* **Available Time:** 5 min, 15 min, 30 min, 1 hour, or open-ended.
* **Energy Level:** Low (tired/drained), Medium (steady), High (energized/focused).
* **Mood / Mode:** Need focus, Need to unwind, Bored/stuck, Want a change of pace.

### 4.2. "One Action Now" Decision Engine
* Returns **one specific action**, a short reason why it fits right now, and an estimated duration.
* Quick action controls:
  * **Start:** Launches a lightweight timer or mini checklist for the action.
  * **Reroll:** Switches to another fit for the same context (optionally capturing why, such as *"too tired"*, *"not in the mood"*, or *"not feasible right now"* to improve future picks).
  * **Done:** Marks completion for a calm sense of progress.

### 4.3. Action Pools
* **Personal Action Bank:** Users add their own tasks/activities (e.g., *read 10 pages*, *clear desk clutter*, *send a quick follow-up*, *20-minute walk*) tagged with duration and energy level.
* **Curated Starter Packs:** Ready-to-use packs (*Deep Work Warmup*, *Quick Reset*, *Tiny Tidy*, *Creative Spark*, *Weekend Leisure*) so new users get value right away without heavy setup.

### 4.4. Mini Action Timer
* A simple countdown timer tied directly to the active suggestion to help maintain momentum without turning the app into a complex project manager.

---

## 5. Potential Future Roadmap

* **Smart Context & Rule-Based / AI Suggestions:** Personalize picks using completion history, time of day, or environmental cues (e.g., rainy day, at home, after work).
* **Micro-Step Breakdown:** Turn a daunting, procrastinated task into a single sub-5-minute starting step.
* **Dedicated Modes ("What Should I Eat / Watch / Play"):** Specialized quick-filter modes for everyday lifestyle and leisure choices.
* **Gentle Insights:** Low-pressure patterns such as *"You complete most actions around mid-morning"* or *"Short walks tend to lift your energy"*—without guilt-inducing streaks or leaderboards.
* **Widgets & Shortcuts:** One-tap home screen widgets or quick shortcuts for instant access.

---

## 6. UX Principles

* **Zero Clutter:** Keep the main screen focused on *"How much time and energy do you have right now?"* and the single recommended card.
* **Low Friction:** Get to a first suggestion in 2–3 taps; avoid mandatory sign-up walls in v1.
* **Supportive, Not Judgmental:** Never use guilt trips or punitive UI when a user rerolls or skips a suggestion.

---

## 7. Suggested Tech Stack

* **Mobile / Cross-Platform (ideal for quick, on-the-go use):** Flutter or React Native (Expo).
* **Web (fast prototyping or landing page):** Next.js + Tailwind CSS.
* **Storage (MVP):** Local storage / SQLite for fast, offline-first performance and personal privacy.
* **Later Expansion:** Lightweight backend (such as Supabase or Firebase) if cross-device sync or smarter recommendations are needed.

---

## 8. Suggested Milestones

1. **Phase 1 — Core Loop & UI Prototype:** Build the quick context selector, single-action recommendation card, and starter action dataset.
2. **Phase 2 — Personal Action Bank & Timer:** Add create/edit/delete for personal actions with time/energy tags plus the built-in timer.
3. **Phase 3 — Smarter Reroll & Feedback:** Track skips and completions to refine suggestion ranking over time.
4. **Phase 4 — Polish & Release:** Optimize startup speed, add widgets/shortcuts, and test with a small group of real users.

---

## 9. Open Questions

* Which platform should come first: **Mobile app** or **Web app**?
* Should the initial focus lean toward **productivity & work/study**, **everyday life & leisure**, or **a mix of both**?
* Will users mostly bring their own actions, or rely more on **curated presets / AI suggestions**?