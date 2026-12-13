\# Plan 002: Remove Artificial Analysis Overlay \& Smooth Scroll



\- \*\*Severity:\*\* HIGH

\- \*\*Category:\*\* Purpose \& Frequency

\- \*\*Files in Scope:\*\* `src/app/page.tsx`

\- \*\*Out of Scope:\*\* `src/lib/nlpEngine.ts`, `src/components/InputWorkspace.tsx`



\## Problem

`analyzeGap()` executes locally in `< 5 ms`, yet `handleAnalyze` blocks the UI for `650 ms` and `handleEnterWorkspace` blocks for `850 ms` using `LiveLoadingScreen`. Artificial latency on high-frequency actions degrades perceived responsiveness.



\## Target Behavior

\- Clicking \*\*Open your resume\*\* or \*\*Try sample resume\*\* transitions immediately into the studio without a full-screen blocker.

\- Clicking \*\*Analyze keyword gap\*\* computes results synchronously, updates `analysis` in the same frame, and smoothly scrolls to `#ats-score` via `requestAnimationFrame`.



\## Ordered Steps

1\. Remove `isBooting` and `isAnalyzing` state timers and the `LiveLoadingScreen` overlay from `src/app/page.tsx`.

2\. In `handleAnalyze`, set `activeSection` to `'ats-score'` and schedule `document.getElementById('ats-score')?.scrollIntoView({ behavior: 'smooth', block: 'start' })` inside `window.requestAnimationFrame`.



\## Verification (Feel-Check)

\- Click \*\*Try sample resume\*\* on the landing page and confirm immediate entry into the workspace.

\- Click \*\*Analyze keyword gap\*\* and confirm the \*\*ATS compatibility audit\*\* card renders instantaneously and scrolls cleanly into view.

