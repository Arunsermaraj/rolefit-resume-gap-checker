# RoleFit — Executive Resume Alignment & Typesetting Studio

**Live Demo:** [rolefit-resume-gap-checker.vercel.app](https://rolefit-resume-gap-checker.vercel.app)

RoleFit is a 100% browser-local ATS keyword gap auditor and one-page A4 resume typesetter. Upload a resume alongside a target job description to verify which required skills are backed by experience bullets, close high-priority keyword gaps, and export a formatted one-page PDF—without sending any personal data to external servers.

---

## Key Features

- **Evidence-Weighted ATS Scoring:** Evaluates role alignment across **Hard Skills (60%)**, **Domain Terms (25%)**, and **Action Verbs (15%)** (weights are redistributed when a category is absent from the JD). Only experience/project bullets count as *proven*; a standalone skills section earns partial credit, and summary/education text earns none.
- **Word-Boundary & Alias-Aware Matching:** Separates overlapping technologies (`Java` vs. `JavaScript`), normalizes `C++` / `C#` / `.NET` / `C`, and canonicalizes synonyms (`AWS`, `K8s`, `Postgres`). All of those spellings are highlighted in the annotated proofing sheet.
- **Fully Client-Side Parsing:** `.pdf` (line-preserving `pdfjs-dist` extraction with a self-hosted worker), `.docx` (`mammoth`), `.txt`, `.md`, `.tex`, `.rtf`, `.html`, and `.json`. No backend, no API keys, no CDN requests.
- **Interactive Gap-Closing Bullet Builder:** Generates domain-specific bullet *drafts* with bracketed placeholders for real metrics (no invented numbers), and recalculates a clearly-labelled what-if fit score as you insert them.
- **Four Print-Ready A4 Resume Templates:** **Executive Classic**, **Atelier Gold Header**, **Editorial Split Column**, and **Modern Swiss Grid**. Export to a one-page A4 PDF, `.txt`, `.md`, `.tex`, `.doc`, `.html`, or `.json`.
- **Local Snapshot History:** Saves up to 8 validated audit runs in `localStorage` for comparison and restore, with graceful handling when browser storage is full.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) & React 19
- **Language:** TypeScript (strict)
- **Styling & Typography:** Tailwind CSS 4; self-hosted variable **Fraunces** (editorial display serif) and **Plus Jakarta Sans** (UI sans-serif) via `next/font/local` — builds work offline
- **Client-Side Parsing & Icons:** `pdfjs-dist`, `mammoth`, `lucide-react`
- **Deployment:** Vercel

---

## Project Structure

```text
src/
├── app/
│   ├── globals.css                 # Nocturnal Atelier & Champagne Gold theme tokens, motion tokens, print rules
│   ├── layout.tsx                  # Self-hosted font setup, metadata, Open Graph image
│   ├── icon.png                    # Favicon derived from the RoleFit mark
│   ├── loading.tsx                 # Route-level loading fallback
│   ├── page.tsx                    # Main studio state, history drawer, section navigation
│   └── fonts/                      # Fraunces & Plus Jakarta Sans variable woff2 files
├── components/
│   ├── LandingHero.tsx             # Editorial split landing page with interactive proofing specimen + brand footer
│   ├── Sidebar.tsx                 # Workflow navigation, active file indicator, and quick actions
│   ├── InputWorkspace.tsx          # Drag-and-drop uploader, text editors, and role preset selector
│   ├── AtsScoreBanner.tsx          # Scroll-triggered ATS fit score and effective-weight category bars
│   ├── KeywordMatrix.tsx           # Filterable keyword audit cards (Missing, Skills only, Proven)
│   ├── AnnotatedPreview.tsx        # Alias-aware inline resume text highlighting
│   ├── BulletHelperModal.tsx       # Domain-aware evidence bullet starter modal
│   ├── TailoredResumeBuilder.tsx   # Live A4 sheet previewer, 4 templates, and exporters
│   └── LiveLoadingScreen.tsx       # Route-loading overlay
├── data/
│   ├── allRolePresets.ts           # 26 extended target-role job descriptions
│   ├── bulletTemplates.json        # Bullet drafts for engineering, data/AI, and security
│   ├── skillsTaxonomy.json         # Hard skills grouped into 4 domains
│   ├── synonyms.json               # Canonical term -> alias map (incl. normalization rewrites)
│   ├── actionVerbs.json            # Action verb lexicon
│   └── stopwords.json              # Stopword list
└── lib/
    ├── nlpEngine.ts                # Tokenizer, canonicalization, and evidence-weighted scoring
    ├── sectionDetector.ts          # Resume / JD section splitting
    ├── documentParser.ts           # Single browser-side file parser for all supported formats
    └── sampleData.ts               # Built-in sample resume and featured role presets
```

Brand assets live in `public/brand/` (`rolefit-logo.png`, `rolefit-mark.png`, `rolefit-wordmark.png`). The pdf.js worker is served locally from `public/pdf.worker.min.mjs`.

---

## Development

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run verify:nlp   # 12 scoring / false-positive / regression checks
npm run build        # production build (works offline)
```

`scripts/verify-nlp.ts` is the regression suite for the scoring engine — run it after changing anything in `src/lib/` or `src/data/`.
