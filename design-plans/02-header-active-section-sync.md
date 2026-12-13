\# Plan 02: Sync Sticky Header Section Pills with `activeSection` State



\- \*\*Finding:\*\* #1

\- \*\*Target File:\*\* `src/app/page.tsx`

\- \*\*Status:\*\* Ready for execution



\## 1. Context \& Design Contract

\- \*\*Design Tokens (`src/app/globals.css`, `src/components/Sidebar.tsx`, `src/app/page.tsx`):\*\*

&#x20; - Display font: `.font-display` (`Oswald`, uppercase, `tracking-wider`).

&#x20; - Active pill/nav surface: `bg-\[#E53935]/20 text-\[#F5937E]` (hover `hover:bg-\[#E53935]/30`).

&#x20; - Inactive pill/nav surface: `text-stone-300` (hover `hover:bg-\[#2A1125] hover:text-\[#F5937E]`).

\- \*\*Contract Violation:\*\* `src/app/page.tsx` maintains `activeSection` (`'workspace' | 'ats-score' | 'matrix' | 'builder'`) and passes it to `Sidebar`, but the sticky `<header>` pill group (`ATS Score`, `What to Add`, `Tailored Resume \& Templates`) hardcodes active crimson styling onto `Tailored Resume \& Templates` regardless of `activeSection`.



\## 2. Reusable Primitives \& Exemplars

\- \*\*State \& Handler (`src/app/page.tsx`):\*\* `activeSection` state, `handleNavigate(sectionId: string)`, and `setActiveSection('matrix')` inside `handleAnalyze`.

\- \*\*Sibling Consumer (`src/components/Sidebar.tsx`):\*\* `const isActive = activeSection === item.id;` pattern driving active vs. inactive styling.



\## 3. Exact Changes Required

1\. Open `src/app/page.tsx`.

2\. Locate the sticky `<header className="no-print sticky top-0 z-20 ...">` and the `{analysis \&\& (<div className="hidden items-center gap-1 border border-\[#38182C] bg-\[#1A0B17] p-1 md:flex">` quick-jump pill group.

3\. Update the three buttons (`ats-score` -> `"ATS Score"`, `matrix` -> `"What to Add"`, `builder` -> `"Tailored Resume \& Templates"`) so each evaluates `activeSection === id`:

&#x20;  - Base classes on all three: `font-display px-2.5 py-1 text-xs font-semibold tracking-wider uppercase transition`

&#x20;  - When `activeSection === id` is true: append `bg-\[#E53935]/20 text-\[#F5937E] hover:bg-\[#E53935]/30`

&#x20;  - When `activeSection === id` is false: append `text-stone-300 hover:bg-\[#2A1125] hover:text-\[#F5937E]`



\## 4. Verification

\- Run \*\*Analyze Keyword Gap\*\* and confirm \*\*What to Add\*\* (`matrix`) is highlighted in the sticky header.

\- Click \*\*ATS Score\*\* and \*\*Tailored Resume \& Templates\*\* in the sticky header and confirm the highlight moves exclusively to the clicked section pill.

