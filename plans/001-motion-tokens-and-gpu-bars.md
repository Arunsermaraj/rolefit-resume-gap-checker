\# Plan 001: Motion Tokens \& GPU-Composited Score Bars



\- \*\*Severity:\*\* HIGH

\- \*\*Category:\*\* Performance \& Cohesion Tokens

\- \*\*Files in Scope:\*\* `src/app/globals.css`, `src/components/AtsScoreBanner.tsx`, `src/components/LiveLoadingScreen.tsx`

\- \*\*Out of Scope:\*\* `src/app/page.tsx`, `src/components/LandingHero.tsx`, `src/components/TailoredResumeBuilder.tsx`



\## Problem

1\. `src/app/globals.css` defines color tokens but zero easing or duration tokens, leading to ad-hoc `duration-150` / `duration-200` transitions with default browser `ease`.

2\. `src/components/AtsScoreBanner.tsx` and `src/components/LiveLoadingScreen.tsx` animate `width` via `transition-all`, forcing main-thread layout recalculations on every animation frame.



\## Target Values

\- `--ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1)`

\- `--ease-out-quart: cubic-bezier(0.25, 1, 0.5, 1)`

\- `--duration-fast: 140ms`

\- `--duration-base: 220ms`

\- GPU-only bar fill: `transform: scaleX(value / 100)` with `transform-origin: left center` and `transition: transform var(--duration-base) var(--ease-out-quint)`.



\## Ordered Steps

1\. Add `--ease-out-quint`, `--ease-out-quart`, `--duration-fast`, and `--duration-base` to `:root` in `src/app/globals.css`.

2\. In `src/components/AtsScoreBanner.tsx`, replace `transition-all duration-200` and `style={{ width: `${pillar.score}%` }}` with `origin-left transition-transform duration-\[var(--duration-base)] ease-\[var(--ease-out-quint)]` and `style={{ transform: `scaleX(${pillar.score / 100})` }}`.

3\. In `src/components/LiveLoadingScreen.tsx`, replace `transition-all duration-150 ease-out` and `style={{ width: `${progress}%` }}` with `origin-left transition-transform duration-\[var(--duration-fast)] ease-\[var(--ease-out-quint)]` and `style={{ transform: `scaleX(${progress / 100})` }}`.



\## Verification (Feel-Check)

\- Open Chrome/Edge DevTools -> \*\*Animations\*\* drawer, set playback speed to \*\*25%\*\*, and trigger an analysis. Confirm the 3 category bars in \*\*ATS compatibility audit\*\* expand smoothly from left to right without layout thrashing.

\- Toggle \*\*Emulate CSS media feature `prefers-reduced-motion: reduce`\*\* in DevTools \*\*Rendering\*\* tab and confirm bars snap immediately.

