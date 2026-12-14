# Project memory — RoleFit (resume gap checker)

> **What this file is:** durable, repo-local memory for any agent working in this repository.
> **Last verified:** 2026-12-13 (UTC), branch `arena/dfad9362-rolefit-resume-gap-checker`, base commit `fcadcaf`.
> **Maintenance rule:** code is the source of truth; append or correct facts here with a date and a file path when behavior changes. `README.md` was refreshed on 2026-12-13 and is now accurate; `plans/` and `design-plans/` still describe an older visual identity — do not treat them as current spec.

---

## 1. Product in one paragraph

RoleFit is a **100% browser-local** ATS keyword-gap auditor + one-page A4 resume typesetter. The user uploads/pastes a resume and a target job description (JD), gets an evidence-weighted fit score and a keyword gap matrix, inserts suggested evidence bullets, and exports a formatted one-page resume. There is **no backend, no API keys, no server routes, no database, and no third-party network requests**; everything is client-side React state plus `localStorage`. Live demo per README: `rolefit-resume-gap-checker.vercel.app` (Vercel).

Stack (from `package.json`): Next.js **16.5.1** App Router (Turbopack), React **19.3.1**, TypeScript 5 (strict), Tailwind CSS **4.3.3**, `pdfjs-dist` 6.5.438, `mammoth` 1.13.1, `lucide-react`, ESLint 10, `tsx` (dev). Sandbox Node v22.22.3.

---

## 2. Runtime architecture / data flow

```
LandingHero ──> HomePage (src/app/page.tsx, 'use client', owns ALL app state)
                  │
                  ├─ InputWorkspace  : upload/paste resume + JD, 29 role presets, Analyze button
                  │                    (requires >= 20 chars in each input; canAnalyze)
                  │                    └─ src/lib/documentParser.ts (single parser for all formats)
                  ├─ analyzeGap(resumeText, jdText)  ──> GapAnalysisResult  [synchronous]
                  │
                  └─ when analysis !== null:
                       AtsScoreBanner     (#ats-score, scroll-triggered count-up + effective-weight bars)
                       KeywordMatrix      (#matrix, filterable Missing / Skills only / Proven)
                       AnnotatedPreview   (alias-aware inline highlighting)
                       TailoredResumeBuilder (#builder, live A4 draft + 4 templates + exports)
                       BulletHelperModal  (bullet drafts for a selected missing term)
                       history drawer (slide-over)
```

- `src/app/page.tsx` is the single orchestrator: `resumeText`, `jdText`, `analysis`, `activeSection`, `selectedGapItem`, `history`, `showLanding`, `statusMessage`, `resumePdfExporter`.
- Section ids used by `Sidebar` / sticky header / smooth scrolling: `workspace`, `ats-score`, `matrix`, `builder`.
- `src/app/loading.tsx` renders `LiveLoadingScreen` as the route-level loading fallback only; the studio no longer shows fake analysis overlays.
- **Deleted on 2026-12-13** (were dead code): `Navbar.tsx`, `ScoreOverview.tsx`, `src/lib/parser.ts`, `src/lib/fileParser.ts`. `src/lib/documentParser.ts` replaces all three old parsers.
- Data assets: `src/data/` — `synonyms.json` (36 canonical keys), `skillsTaxonomy.json` (4 domains / 95 skills), `actionVerbs.json` (100), `stopwords.json` (240), `bulletTemplates.json` (3 packs × 3 templates), `allRolePresets.ts` (26 extended presets). `src/lib/sampleData.ts` holds 3 "Featured Roles" + `SAMPLE_RESUME` (Alex Mercer). `InputWorkspace` merges both lists, de-duped by id, into a searchable role menu.

---

## 3. Scoring engine — the core domain logic (`src/lib/nlpEngine.ts`)

Deterministic, dependency-free, synchronous (<5 ms). Changes here affect both the audit and the live "fit %" in the resume builder (it calls `analyzeGap(nextDraft, jdText)` on every edit).

1. **Normalization** (`normalizeText`): lowercase; rewrite `c++`→`cplusplus`, `c#`→`csharp`, `.net`→`dotnet`, `node.js`→`nodejs`, `next.js`→`nextjs`, `react.js`→`reactjs`; strip non `[a-z0-9\s/-]`; collapse whitespace. `synonyms.json` now maps those rewrites back to the canonical taxonomy spellings.
2. **Extraction** (`extractNGrams`): 1-grams (length > 1 **or** a known hard skill, so the `C` language survives; stopwords removed) plus 2-grams only when the bigram is a known synonym alias or hard skill. `ALIAS_MAP` (alias → canonical), `CANONICAL_VARIANTS` (inverse), `HARD_SKILL_DOMAIN_MAP` (canonical skill → 4 domains) + a 20-item `CORE_CLOUD_AND_DEVOPS_SKILLS` fallback list.
3. **`getTermVariants(term)`** (exported) returns every spelling scored as that term, longest first; `AnnotatedPreview` uses it to highlight `AWS`, `K8s`, `Postgres`, `C++`, etc.
4. **Section splitting** (`src/lib/sectionDetector.ts`): `splitResumeSections` buckets line-broken resumes into skills / experience+projects / other using **case-insensitive** header regexes (Title Case works). The ALL-CAPS inline repair now runs **only** on a single-line dump containing ≥2 distinct headers, so prose containing "PROJECTS"/"EDUCATION" is never chopped. `splitJdSections` starts in `standard` mode, so company intros before "About Us"/"Requirements" never get the 1.5× boost; with no explicit priority header the whole JD is standard.
5. **Classification**: hard skill (taxonomy) → domain term (JD count ≥ 2 and length > 3) → action verb; anything else dropped.
6. **Evidence status**: `strong_match` only if the term appears in `experienceText` (or, for a sectionless resume, in bullet lines / lines beginning with a known action verb); `skills_only` if it appears only in `skillsText` or in unclassified sectionless prose; else `missing`. Summary/education text no longer counts as proven.
7. **Weight**: `1.5` priority section × `1.15` repetition, computed on an integer basis (`150*115/10000`) → exactly **1.73**, not the old float-artifact `1.72`.
8. **Credit**: strong `1.0 × weight`, skills-only `0.65 × weight`, missing `0`. Overall = hard `0.60` / domain `0.25` / verb `0.15`, **renormalized across categories present in the JD** (the ATS banner now displays the effective weights).
9. `summaryCounts.highPriorityMissing` = missing AND (priority JD count > 0 OR JD count ≥ 2). Results sorted missing → skills-only → strong match, then weight, then JD count.
10. `scripts/verify-nlp.ts` has **12** checks (run with `npm run verify:nlp`): the original 4 calibration tests plus regressions for C-family skills, summary-only evidence, Title Case headers, JD intro weighting, prose integrity, alias variants, the 1.73 weight, and the conservative sectionless-evidence fallback.

---

## 4. Design system & UI contracts (`src/app/globals.css`, `src/app/layout.tsx`)

- **"Nocturnal Atelier & Champagne Gold"**: obsidian `#0B1117`, slate `#131C26` / `#1A2533`, border `#263345`, text `#F3F4F6` / `#94A3B8`, gold `#E2A84B` (hover `#F0B95E`), emerald `#34D399`, amber `#FBBF24`, rose `#FB7185`, sheet ivory `#FDFCF9`.
- Fonts are **self-hosted variable woff2 files** in `src/app/fonts/` loaded via `next/font/local`: Fraunces → `--font-display` (`.font-editorial`), Plus Jakarta Sans → `--font-sans`. No `fonts.googleapis.com` request at build or runtime; offline builds work.
- Motion tokens: `--ease-out-quint`, `--ease-out-expo`, `--duration-fast: 150ms`, `--duration-base: 260ms`, `--duration-slow: 420ms`; keyframes `atelier-reveal` (+ 4 stagger classes), `proof-bullet-enter`, `proof-highlight-fade`, `scan-beam`; GPU-only `transform: scaleX()` bars; `prefers-reduced-motion` support (now via `useSyncExternalStore` in `AtsScoreBanner`); `@media print` hides `.no-print`.
- A4 constants in `TailoredResumeBuilder.tsx`: `A4_WIDTH_PX = 794`, `A4_HEIGHT_PX = 1123`; full-preview modal uses `ResizeObserver` scaling.
- **Templates** `RESUME_TEMPLATES`: `executive_classic`, `atelier_gold`, `editorial_split`, `swiss_grid`. Live preview and PDF-export HTML must stay in parity.
- Bullet drafts use `bulletTemplates.json` packs (`default` / `cybersecurity` / `data`) with `{SKILL}` filled in and `{PROCESS}`/`{N}`/`{X}` replaced by **visible bracketed placeholders** (`[process / system]`, `[N]`, `[X]`) — no fabricated metrics. Pack selection is implemented twice (`resolvePack` in `BulletHelperModal.tsx`, `inferPackForTerm` in `TailoredResumeBuilder.tsx`).

---

## 5. File ingestion & export

- **One parser**: `src/lib/documentParser.ts` (`parseResumeFile`), supporting `.pdf`, `.docx`, `.tex`/`.latex`, `.rtf`, `.html`/`.htm`, `.json`, `.txt`, `.md`. It validates the extension, wraps failures in user-facing errors, and normalizes whitespace.
- PDF uses `pdfjs-dist` with **line reconstruction** from `transform[5]` Y coordinates + `hasEOL` (fixes the old one-giant-line extraction) and the **self-hosted** `/pdf.worker.min.mjs` (version-matched 6.5.438). DOCX uses `mammoth` (handles ZIP data descriptors/ZIP64). LaTeX/RTF/HTML/JSON use hand-written strippers; `DOMParser` is guarded for non-browser contexts.
- `InputWorkspace.handleFile` resets `input.value` (same-file re-upload works) and uses `try/catch/finally` so `isParsingFile` can never get stuck.
- **Exports** (`TailoredResumeBuilder.tsx`): PDF via `window.open` + `document.write` of `buildFormattedDocumentHtml()` with `@page { size: A4 portrait }` and auto-print; if popups are blocked, a **hidden iframe** prints only the A4 document (no longer `window.print()` of the whole studio). Blob downloads for `.tex`, `.doc`, `.html`, `.md`, `.txt`, `.json`; `escapeHtml`/`escapeLatex` guard generated documents.

---

## 6. State, persistence & privacy

- Snapshot history key **`rolefit_analysis_history_v1`** in `localStorage`, capped at 8 entries; each stores `resumeText`, `jdText`, and the full `analysis`. Reads are **validated** (`readStoredHistory`) so corrupt/old data cannot crash the UI; IDs use `crypto.randomUUID()` with a fallback; writes retry with 3 entries on quota errors and surface a status message instead of failing silently.
- `handleAnalyze` and `handleEnterWorkspace` are **synchronous** — the old 420/380 ms `LiveLoadingScreen` fake latency was removed. Escape closes only the topmost overlay (`selectedGapItem` guard on the history drawer), and the bullet modal has focus management + a Tab trap.
- `activeSection` drives sidebar nav and sticky header pills.
- No telemetry and **no external network calls** at build or runtime.

---

## 7. Documentation drift — trust the code

| Doc | Status (verified 2026-12-13) |
| --- | --- |
| `README.md` | **Refreshed**: accurate structure, formats, exports, self-hosted fonts, scripts, brand assets. |
| `design-plans/*.md` | Still obsolete: plum/crimson `#E53935`, `Oswald`, template ids `clean_professional` / `sidebar_accent`. None of those exist in `src/`. |
| `plans/README.md` | Still claims all 4 motion plans "Done". Plan 002 (remove artificial overlay) is now effectively done by the 2026-12-13 fix; 001/004 token values (150/260/420 ms, `--ease-out-expo`, gold 1200 ms) still differ from the planned 140/220 ms, `--ease-out-quart`, cobalt 1100 ms. |
| `AGENTS.md` | Managed by `next dev` via `node_modules/next/dist/server/lib/generate-agent-files.js`; it upserts only its marker blocks, so the added "Project memory" pointer survives. Before writing Next.js code, read `node_modules/next/dist/docs/`. |

---

## 8. Verification baseline (commands run 2026-12-13 after the fixes)

| Command | Result |
| --- | --- |
| `npm ci --no-audit --no-fund` | ✅ one known peer warning (`eslint-plugin-react` wants ESLint ≤ 9.7, project uses 10) |
| `npm run typecheck` | ✅ clean |
| `npm run lint` | ✅ clean (was 12 errors / 1569 warnings; `public/**` now ignored for the minified worker, and all 7 React-hooks errors fixed) |
| `npm run verify:nlp` | ✅ 12/12 pass (original 4 + 8 new regressions) |
| `npm run build` | ✅ succeeds offline (was failing on Google Fonts); 4 static pages generated |
| `npm run dev` + `GET /` | ✅ 200, both logo images, self-hosted woff2 preloads, 0 `fonts.googleapis` refs, `/icon.png` link, absolute `og:image`, **no warnings** |

Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `verify:nlp`. Still no `.github/` workflows or `*.test.*` files. `next.config.ts` enables `cacheComponents: true` and `partialPrefetching: true` with a Turbopack CSS rule.

---

## 9. Remaining opportunities (not bugs)

1. Add CI (`.github/workflows`) running `lint`, `typecheck`, `verify:nlp`, `build`.
2. Archive or delete obsolete `design-plans/` and correct `plans/README.md` statuses.
3. Deduplicate bullet-pack selection (`resolvePack` vs `inferPackForTerm`) into one helper.
4. Score-model limits still by design: only known 2-grams; JD priority depends on exact header regexes; a genuinely single-line paste with **Title Case** inline headers cannot be repaired (PDF uploads are no longer affected, and sectionless prose now earns only conservative partial credit).
5. Consider capping the length of `resumeText`/`jdText` stored per snapshot to reduce localStorage pressure.

**Completed on 2026-12-13:** parser consolidation + dead-code deletion, local pdf worker, ESLint ignores, all React-hooks lint errors, artificial delays, self-hosted fonts, npm verification scripts, history hardening, README refresh, 14 zero-byte stray files removed.

---

## 10. Bug register — FIXED 2026-12-13

All nine bugs below were reproduced with `npx tsx` harnesses / code review, then fixed and covered by regression tests where applicable.

| # | Severity | Bug | Fix |
| --- | --- | --- | --- |
| B1 | Critical | `C++`, `C#`, `.NET`, `C` silently dropped (normalization rewrites had no matching taxonomy/synonym keys; `c` filtered by length) | Added canonical synonyms + `.net` taxonomy entry; single-letter known skills allowed in `extractNGrams`. Test 5. |
| B2 | Critical | PDF flattened to one line; Title Case headers left all text in `other`, inflating scores (83% vs 66%) | Line reconstruction in `documentParser.ts`; case-insensitive header regexes; safe flattened-text repair. Test 7. |
| B3 | Critical | Summary/education text counted as "proven in experience" (91% fit with summary-only keywords) | `expSource` = `experienceText` when sections exist; sectionless prose/keyword dumps are split conservatively (bullet/action-verb lines only count as experience; the rest earns skills-only credit). Tests 6, 12. |
| B4 | High | Auto-inserted bullets fabricated metrics (`25%`, `3 services`) and were labelled "Verified" | Bracketed placeholders in builder + modal, explicit "Drafts only / what-if score" warning, "Draft added" label. |
| B5 | High | Annotated preview never highlighted aliases (`AWS`, `K8s`, `Postgres`, `C++`) | `getTermVariants()` + custom boundary regex in `AnnotatedPreview`. Test 10. |
| B6 | Medium | JD intro before "About Us" got 1.5× priority; ALL-CAPS words in prose created fake sections | `splitJdSections` starts in standard mode; inline repair limited to single-line dumps with ≥2 headers. Tests 8, 9. |
| B7 | Medium | Same-file re-upload no-op, binary garbage accepted, stuck parsing state, DOCX ZIP data descriptors, failed uploads wiping an existing resume | New validated `parseResumeFile` with `mammoth`, input `value` reset, `try/catch/finally`, non-destructive error handling, and a latest-upload-wins guard against overlapping parses. |
| B8 | Medium | unpkg CDN worker, offline build failure, 7 React-hooks lint errors, fake 420/380 ms overlay | Self-hosted worker + fonts, ESLint ignore for `public/**`, effect rewrites (`useSyncExternalStore`, deferred resets, `key` remounts), synchronous analysis. |
| B9 | Low | Weight `1.72` float artifact, misleading 60/25/15 labels, `window.print()` printing the studio, no modal focus trap, Escape closing two overlays, `Date.now()` IDs / unvalidated history | Integer-basis weight `1.73` (test 11), effective-weight labels + redistribution note, hidden-iframe print fallback, focus trap + topmost-overlay Escape guard, `crypto.randomUUID` + validated reads + quota retry. |

---

## 11. Brand assets (added 2026-12-13)

The user supplied a 670×825 dark/gold "ROLEFIT · ATELIER STUDIO · RESUME ALIGNMENT STUDIO" poster:

- `public/brand/rolefit-logo.png` — full original poster (670×825).
- `public/brand/rolefit-mark.png` — 256×256 square crop of the RF document emblem.
- `public/brand/rolefit-wordmark.png` — 590×230 crop of the wordmark/tagline (available, not yet used in UI).
- `src/app/icon.png` — favicon (old `src/app/favicon.ico` removed).

Wired in with `next/image`: landing header mark (40px), landing brand footer (full logo), sidebar brand mark (32px); `src/app/layout.tsx` adds `metadataBase` (overridable via `NEXT_PUBLIC_SITE_URL`) and `openGraph.images`. "Atelier Edition" → "Atelier Studio" for consistency.

---

## 12. Conventions & gotchas for future changes

- All interactive components are `'use client'`; path alias `@/*` → `src/*`. Tailwind v4 with many arbitrary values.
- Changing any keyword category, synonym, taxonomy skill, action verb, or stopword changes scoring globally — run `npm run verify:nlp`.
- Any change to the A4 live preview must be mirrored in `buildFormattedDocumentHtml()` / `renderSectionBodyHtml()` so PDF export matches.
- HTML written into the print window/iframe must be escaped (`escapeHtml`); LaTeX export uses `escapeLatex`.
- Keep the hidden-iframe print fallback when `window.open` is blocked; never fall back to `window.print()` on the studio page.
- Do not commit `node_modules/`, `.next/`, or `next-env.d.ts`; generated artifacts stay out of Git.
- Don't switch/rename the Arena working branch; work stays on the current branch.

---

## 13. Memory change log

- **2026-12-13** — Initial memory written from a full repo read + toolchain run. No application code modified.
- **2026-12-13 (later)** — Added verified bug register (B1–B9) and brand assets. Only the supplied RoleFit logo was added; bugs were reported, not fixed.
- **2026-12-13 (final)** — Fixed all B1–B9 plus repo hygiene: consolidated parsers, self-hosted fonts/worker, removed fake latency, fixed all lint errors, hardened history, refreshed README, deleted dead modules and 14 stray files, extended the NLP suite from 4 to 12 regression checks. Verified `typecheck`, `lint`, `verify:nlp`, `build`, and a clean dev-server request. `AGENTS.md` points here.
