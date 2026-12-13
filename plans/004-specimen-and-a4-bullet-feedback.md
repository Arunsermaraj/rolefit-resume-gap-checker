\# Plan 004: Specimen Entrance \& A4 Bullet Proof Highlight



\- \*\*Severity:\*\* LOW

\- \*\*Category:\*\* Easing, Duration \& Missed Opportunities

\- \*\*Files in Scope:\*\* `src/app/globals.css`, `src/components/LandingHero.tsx`, `src/components/TailoredResumeBuilder.tsx`

\- \*\*Out of Scope:\*\* `src/app/page.tsx`, `src/components/Sidebar.tsx`, `src/components/AtsScoreBanner.tsx`



\## Problem

1\. In `src/components/LandingHero.tsx`, clicking \*\*Insert evidence bullet\*\* mounts a new `<li>` with `transition-colors`, which produces zero entrance motion and snaps abruptly.

2\. In `src/components/TailoredResumeBuilder.tsx`, clicking \*\*Add bullet\*\* appends a line at the bottom of the scrollable A4 preview (`h-\[430px]`) without scrolling it into view, and clears the cobalt highlight (`bg-\[#1D4ED8]/10`) with a hard cut after `1800ms`.

3\. Print layout cards and primary action buttons lack tactile press confirmation (`active:scale-\[0.985]`).



\## Target Values

\- `@keyframes proof-bullet-enter`: `opacity: 0; transform: translateY(6px)` → `opacity: 1; transform: translateY(0)` over `var(--duration-base)` (`220ms`) `var(--ease-out-quint)`.

\- `@keyframes proof-highlight-fade`: `background-color: rgba(29, 78, 216, 0.16)` → `transparent` over `1100ms` `var(--ease-out-quint)`.

\- Tactile press: `transition-\[transform,border-color,background-color] duration-\[var(--duration-fast)] ease-\[var(--ease-out-quart)] active:scale-\[0.985]`.



\## Ordered Steps

1\. Add `proof-bullet-enter` and `proof-highlight-fade` keyframes and utility classes to `src/app/globals.css`.

2\. Apply `.animate-proof-bullet` and tactile button transitions in `src/components/LandingHero.tsx`.

3\. Add `previewScrollRef` auto-scroll on bullet insertion, `.animate-proof-highlight` on newly added A4 lines, and tactile press feedback on the 4 layout cards in `src/components/TailoredResumeBuilder.tsx`.



\## Verification (Feel-Check)

\- On the landing page, click \*\*Insert evidence bullet\*\* and confirm the new bullet settles upward smoothly over `220ms`.

\- Inside the studio, click \*\*Add bullet\*\* on a missing skill and confirm the live A4 preview scrolls smoothly to the added line while its cobalt tint dissolves cleanly.

