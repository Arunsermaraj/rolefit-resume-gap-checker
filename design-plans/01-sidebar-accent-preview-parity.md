\# Plan 01: Align `sidebar\_accent` Live Preview with PDF Export \& Sibling Templates



\- \*\*Finding:\*\* #2

\- \*\*Target File:\*\* `src/components/TailoredResumeBuilder.tsx`

\- \*\*Status:\*\* Ready for execution



\## 1. Context \& Design Contract

\- \*\*Product Identity:\*\* RoleFit (`ROLEFIT.`) — deep plum-burgundy (`#120710` canvas, `#1A0B17` cards, `#38182C` borders) and crimson/coral (`#E53935` / `#F5937E`) studio UI with `Oswald` (`.font-display`), `Inter`, and `JetBrains\_Mono` (`.font-mono`).

\- \*\*Print/Preview Surface Contract:\*\* Inside `src/components/TailoredResumeBuilder.tsx`, the 1-page A4 live resume preview sheet and `handleDownloadResumePdf` render on a `#FFFFFF` paper background with dark slate ink (`#0F172A` / `#1E293B`) and `#3D1026` burgundy sidebar accents for `sidebar\_accent` ("Two-Tone Profile CV").

\- \*\*Contract Violation:\*\* `handleDownloadResumePdf` formats every template—including `sidebar\_accent`—through `renderSectionBodyHtml`, which renders `SKILL` sections as a 3-column grid and bolds lines matching `isProjectOrRoleHeader`. The single-column live preview branch mirrors both rules, whereas the `selectedTemplate === 'sidebar\_accent'` live preview branch maps every line to an unstyled `<p>`.



\## 2. Reusable Primitives \& Exemplars

\- \*\*Helper Function (`src/components/TailoredResumeBuilder.tsx`):\*\* `isProjectOrRoleHeader(line: string): boolean`

\- \*\*Exemplar (Single-Column Live Preview Branch in `src/components/TailoredResumeBuilder.tsx`):\*\*

&#x20; - Skill grid check: `sec.title.includes('SKILL')` -> `<div className="mt-1 grid grid-cols-3 gap-x-4 gap-y-1 text-\[10px] text-slate-800">`

&#x20; - Bold header check: `const isBoldHead = isProjectOrRoleHeader(line);` -> `<p key={i} className={isBoldHead ? 'pt-1 font-bold text-slate-900' : ''}>{line}</p>`



\## 3. Exact Changes Required

1\. Open `src/components/TailoredResumeBuilder.tsx`.

2\. Locate the `selectedTemplate === 'sidebar\_accent'` live preview branch inside the `h-\[410px] overflow-y-auto border border-stone-300 bg-white` container (`<div className="grid min-h-full grid-cols-12">`).

3\. Keep the left column (`col-span-4 bg-\[#3D1026] p-4 text-white`) and the right-column section title (`<div className="text-\[10.5px] font-extrabold tracking-widest text-\[#7A1624] uppercase">{sec.title}</div>`) intact.

4\. Replace the unconditional `<div className="mt-1 space-y-1 text-\[10.5px] leading-snug text-slate-800">` body inside `structured.sections.map((sec) => ...)` with:

&#x20;  - If `sec.title.includes('SKILL')`: render `<div className="mt-1 grid grid-cols-3 gap-x-4 gap-y-1 text-\[10px] text-slate-800">` mapping `sec.items` to `<div key={idx}>{skill}</div>`.

&#x20;  - Otherwise: render `<div className="mt-1 space-y-1 text-\[10.5px] leading-snug text-slate-800">` mapping `sec.items` with `const isBoldHead = isProjectOrRoleHeader(line);` and `<p key={i} className={isBoldHead ? 'pt-1 font-bold text-slate-900' : ''}>{line}</p>`.



\## 4. Verification

\- Load sample data, run \*\*Analyze Keyword Gap\*\*, and select \*\*Two-Tone Profile CV\*\* (`sidebar\_accent`) in `TailoredResumeBuilder`.

\- Confirm `TECHNICAL SKILLS` renders in 3 columns and project/education headers render bold in the live preview, matching the output of \*\*Download as PDF\*\*.

