# RoleFit — Executive Resume Alignment & Typesetting Studio

**Live Demo:** [rolefit-resume-gap-checker.vercel.app](https://rolefit-resume-gap-checker.vercel.app)

RoleFit is a 100% browser-local ATS keyword gap auditor and one-page A4 resume typesetter. Upload a PDF or plain-text resume alongside a target job description to verify which required skills are backed by experience bullets, close high-priority keyword gaps, and export a formatted one-page PDF—without sending any personal data to external servers.

---

## Key Features

- **Evidence-Weighted ATS Scoring:** Evaluates role alignment across **Hard Skills (60%)**, **Domain Terms (25%)**, and **Action Verbs (15%)**, distinguishing skills *proven in experience bullets* from keywords listed only in a standalone skills section.
- **Zero-False-Positive Word-Boundary Matching:** Separates overlapping technologies (such as `Java` vs. `JavaScript`) and highlights matched terms directly inside an annotated archival proofing sheet.
- **100% Client-Side PDF Parsing:** Extracts text from `.pdf`, `.txt`, and `.md` resumes directly in the browser using `pdfjs-dist` with zero backend uploads or API keys.
- **Interactive Gap-Closing Bullet Builder:** Generates domain-specific, metric-driven bullet starters for missing requirements and recalculates your live ATS fit score as you insert them.
- **Four Print-Ready A4 Resume Templates:** Switch live between **Executive Classic**, **Atelier Gold Header**, **Editorial Split Column**, and **Modern Swiss Grid**, and export directly to a single-page A4 PDF, `.txt`, or `.md`.
- **Local Snapshot History:** Automatically saves recent audit runs in `localStorage` so you can compare and restore tailored versions across target roles.

---

## Tech Stack

- **Framework:** Next.js (App Router) & React
- **Language:** TypeScript
- **Styling & Typography:** Tailwind CSS, `Fraunces` (editorial display serif), and `Plus Jakarta Sans` (tabular UI sans-serif)
- **Client-Side Parsing & Icons:** `pdfjs-dist` and `lucide-react`
- **Deployment:** Vercel

---

## Project Structure

```text
src/
├── app/
│   ├── globals.css                 # Nocturnal Atelier & Champagne Gold theme tokens and GPU keyframes
│   ├── layout.tsx                  # Google Fonts setup (Fraunces & Plus Jakarta Sans) and metadata
│   └── page.tsx                    # Main studio state, history drawer, and loading transitions
├── components/
│   ├── LandingHero.tsx             # Editorial split landing page with interactive proofing specimen
│   ├── Sidebar.tsx                 # Workflow navigation, active file indicator, and quick actions
│   ├── InputWorkspace.tsx          # Drag-and-drop PDF/text uploader and role preset selector
│   ├── AtsScoreBanner.tsx          # Scroll-triggered ATS fit score and weighted category bars
│   ├── KeywordMatrix.tsx           # Filterable keyword audit cards (Missing, Skills only, Proven)
│   ├── AnnotatedPreview.tsx        # Inline color-coded resume text highlighting
│   ├── BulletHelperModal.tsx       # Domain-aware evidence bullet starter modal
│   ├── TailoredResumeBuilder.tsx   # Live A4 sheet previewer, 4 templates, and PDF exporter
│   └── LiveLoadingScreen.tsx       # Document-scanner transition overlay
├── data/
│   └── bulletTemplates.json        # Reusable bullet templates for engineering, data/AI, and security
└── lib/
    ├── nlpEngine.ts                # Word-boundary tokenizer and evidence-weighted scoring engine
    └── sampleData.ts               # Built-in sample resume and target role job description presets