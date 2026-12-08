# NFR Requirements Questions: u1-foundation

Context: u1-foundation sets up the project every other Unit stands on, so this is where the tech stack is chosen. The app is one static web app, data stays on the device, no paid services, desktop first then phone, tests after each part with an 80 percent line-coverage floor, and the frontend uses the design-taste-frontend skill (its own CSS kit and tokens, with no second grid, type or spacing system).

## Q1. [Architecture] Which build setup should the web app use?

- A. Vite with TypeScript and no UI framework, using the design skill's own CSS kit and plain components (recommended: smallest bundle, fits the skill's rule of one system, easy to test)
- B. Next.js as a static export with TypeScript (supported by the skill, adds React and a heavier bundle)
- C. Plain HTML and JavaScript with no build step
- X. Other (please specify)

[Answer]: A

## Q2. [Quality] Which test tools should be used?

- A. Vitest for unit tests with its built-in coverage report, plus Playwright for a few end-to-end checks of the main flow
- B. Vitest only
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q3. [Design] How should the fonts be delivered?

The design skill's tokens link Instrument Sans and DM Mono from Google Fonts, which would send a request outside the device.

- A. Save the font files with the app and never call a font service, to keep everything on the device
- B. Load them from Google Fonts
- C. Use system fonts only
- X. Other (please specify)

[Answer]: A. Changed from B: "if it's effect performance then Save the font files with the app and never call a font service, to keep everything on the device"

## Q4. [Quality] What speed and size targets should the app meet?

- A. First screen usable within 2 seconds on a fast mobile connection (4G), page weight under 200 KB compressed (without fonts), and no layout shift on load
- B. No fixed targets
- C. Not yet defined
- X. Other (please specify)

[Answer]: A

## Q5. [Quality] Which browsers must work?

- A. The latest two versions of Chrome, Edge, Firefox and Safari, on desktop and phone
- B. Chrome only
- C. Not yet defined
- X. Other (please specify)

[Answer]: A
