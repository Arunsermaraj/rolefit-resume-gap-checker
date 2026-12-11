# RoleFit — Local-First Resume & Job-Description Keyword Gap Checker

**RoleFit** is a privacy-first web application built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS** that compares a candidate's resume against a target job description completely in the browser—with zero external server uploads.

## Key Features

- **100% Client-Side Parsing:** Extracts text locally from `.pdf`, `.docx`, and `.txt` resumes or pasted text.
- **Section-Aware NLP & Synonym Engine:** Separates resume `Skills` from `Experience/Projects` and weights job-description `Requirements` / `Qualifications` (`1.5x`) plus repeated terms (`1.15x`), while resolving aliases (e.g., `k8s` → `kubernetes`, `ci/cd` → `continuous integration`, `appsec` → `application security`).
- **Weighted Match Scoring:**
  - **Hard & Technical Skills:** 60%
  - **Domain & Role Concepts:** 25%
  - **Action Verbs:** 15%
  - Distinguishes **Proven Matches** (100% credit in Experience/Projects) from **Skills-Only Matches** (65% credit) and **Missing Terms**.
- **Interactive Gap Matrix & Bullet Helper:** Filter missing terms by priority or category and generate customizable, impact-oriented bullet templates.
- **Annotated Resume Preview:** Highlights proven, skills-only, and missing keywords inline.
- **Tailored Resume Builder & Re-Scoring:** Append tailored bullets, edit your draft for a target role, re-score alignment in real time, and download as `.txt` or `.md` (or print to PDF).
- **Local History:** Saves recent analyses in `localStorage` for quick comparison across roles.

## Getting Started

```bash
npm install
npm run dev