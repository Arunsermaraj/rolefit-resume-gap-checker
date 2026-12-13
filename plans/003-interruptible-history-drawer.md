\# Plan 003: Interruptible Slide-Over History Drawer



\- \*\*Severity:\*\* MEDIUM

\- \*\*Category:\*\* Physicality \& Interruptibility

\- \*\*Files in Scope:\*\* `src/app/page.tsx`

\- \*\*Out of Scope:\*\* `src/components/Sidebar.tsx`, `src/app/globals.css`



\## Problem

The \*\*Saved snapshots\*\* drawer uses conditional rendering (`{isHistoryOpen \&\& ...}`), causing an abrupt hard cut on open/close and lacking `Escape` key dismissal.



\## Target Values

\- Backdrop overlay: `transition-\[opacity,visibility] duration-\[var(--duration-fast)] ease-\[var(--ease-out-quart)]` (`opacity-0 invisible` → `opacity-100 visible`).

\- Drawer `<aside>`: `transition-\[transform,visibility] duration-\[var(--duration-base)] ease-\[var(--ease-out-quint)]` (`translate-x-full invisible` → `translate-x-0 visible`).

\- Keyboard dismissal: `window.addEventListener('keydown', ...)` closing on `Escape` when `isHistoryOpen` is `true`.



\## Ordered Steps

1\. Keep the backdrop and drawer `<aside>` mounted in `src/app/page.tsx` with `aria-hidden={!isHistoryOpen}` and `invisible` when closed so tab focus cannot enter while hidden.

2\. Add a `useEffect` hook binding `Escape` to `setIsHistoryOpen(false)` whenever `isHistoryOpen` is open.



\## Verification (Feel-Check)

\- Click \*\*History\*\* in the top header and immediately click the backdrop or press `Escape` mid-animation—confirm the drawer reverses smoothly from the right edge without jumping.

