\# Plan 03: Match Template Selector Card Wireframes to Each Template's Actual Layout



\- \*\*Finding:\*\* #3

\- \*\*Target File:\*\* `src/components/TailoredResumeBuilder.tsx`

\- \*\*Status:\*\* Ready for execution



\## 1. Context \& Design Contract

\- \*\*Template Registry (`RESUME\_TEMPLATES` in `src/components/TailoredResumeBuilder.tsx`):\*\*

&#x20; - `clean\_professional` ("Centered Classic CV"): 1-column body with centered header (`text-center border-b border-slate-400`).

&#x20; - `white\_minimalist` ("White Minimalist"): 1-column body with left-aligned stone header (`bg-stone-100 text-stone-900 border-b border-stone-300`).

&#x20; - `modern\_minimalist` ("Modern Crimson Header"): 1-column body with left-aligned dark burgundy header and crimson rule (`bg-\[#250B1E] text-white border-b-4 border-\[#E53935]`).

&#x20; - `sidebar\_accent` ("Two-Tone Profile CV"): 2-column split (`grid-cols-12`, `col-span-4 bg-\[#3D1026]` left sidebar + `col-span-8` white main column).

\- \*\*Contract Violation:\*\* Inside `RESUME\_TEMPLATES.map((tpl) => ...)`, all four cards render an identical `grid-cols-3` sidebar wireframe, misrepresenting the three single-column templates.



\## 2. Reusable Primitives \& Exemplars

\- \*\*Token Owner (`RESUME\_TEMPLATES` in `src/components/TailoredResumeBuilder.tsx`):\*\* `tpl.id`, `tpl.name`, `tpl.badge`, `tpl.headerBg`.

\- \*\*Active Card Border Contract:\*\* `active ? 'border-\[#E53935] bg-\[#281022] ring-1 ring-\[#F5937E]/60' : 'border-\[#38182C] bg-\[#140812] hover:border-\[#6e2d55]'`.



\## 3. Exact Changes Required

1\. Open `src/components/TailoredResumeBuilder.tsx`.

2\. Locate the miniature wireframe inside `RESUME\_TEMPLATES.map((tpl) => ...)` (`<div className="mb-2.5 overflow-hidden border border-stone-700/70 bg-white text-slate-900">`).

3\. Replace the single hardcoded `grid-cols-3` wireframe with three layout-accurate branches keyed on `tpl.id`:

&#x20;  - \*\*`tpl.id === 'sidebar\_accent'`:\*\* Render a 2-column split (`grid grid-cols-3`) with a dark burgundy left column (`col-span-1 bg-\[#3D1026] p-2`) containing a white name bar and `#F5937E` accent bar, and a right column (`col-span-2 space-y-1 p-2`) with section title and body bars.

&#x20;  - \*\*`tpl.id === 'clean\_professional'`:\*\* Render a 1-column miniature with a centered header bar (`px-2.5 py-1.5 text-center text-\[10px] font-bold ${tpl.headerBg}`) and a full-width 1-column body (`space-y-1 p-2`).

&#x20;  - \*\*`tpl.id === 'white\_minimalist'` and `tpl.id === 'modern\_minimalist'`:\*\* Render a 1-column miniature with a left-aligned header bar (`px-2.5 py-1.5 text-left text-\[10px] font-bold ${tpl.headerBg}`) and a full-width 1-column body (`space-y-1 p-2`).



\## 4. Verification

\- Open the \*\*Tailored Resume Draft \& Template Customizer\*\* section and inspect all 4 template cards.

\- Confirm only \*\*Two-Tone Profile CV\*\* displays a two-column sidebar wireframe, \*\*Centered Classic CV\*\* shows a centered single-column wireframe, and \*\*White Minimalist\*\* / \*\*Modern Crimson Header\*\* show left-aligned single-column wireframes.

