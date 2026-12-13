'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Wand2,
  PlusCircle,
  RotateCcw,
  RefreshCw,
  LayoutTemplate,
  FileDown,
} from 'lucide-react';
import bulletTemplates from '@/data/bulletTemplates.json';
import { analyzeGap, type KeywordResult } from '@/lib/nlpEngine';

interface TailoredResumeBuilderProps {
  resumeText: string;
  jdText: string;
  initialScore: number;
  results: KeywordResult[];
  onRegisterPdfExporter?: (exporter: (() => void) | null) => void;
}

type TemplatePack = keyof typeof bulletTemplates;
export type ResumeTemplateId =
  | 'clean_professional'
  | 'white_minimalist'
  | 'modern_minimalist'
  | 'sidebar_accent';

interface StructuredSection {
  title: string;
  items: string[];
}

interface ParsedResumeStructure {
  name: string;
  headline: string;
  contactItems: string[];
  sections: StructuredSection[];
}

export const RESUME_TEMPLATES: {
  id: ResumeTemplateId;
  name: string;
  badge: string;
  accentHex: string;
  headerBg: string;
  accentBorder: string;
  sidebarBg?: string;
}[] = [
  {
    id: 'clean_professional',
    name: 'Centered Classic CV',
    badge: 'Clean 1-Page',
    accentHex: '#0F172A',
    headerBg: 'bg-white text-slate-900 border-b border-slate-400',
    accentBorder: 'border-slate-400',
  },
  {
    id: 'white_minimalist',
    name: 'White Minimalist',
    badge: 'Clean Grid',
    accentHex: '#1E293B',
    headerBg: 'bg-stone-100 text-stone-900 border-b border-stone-300',
    accentBorder: 'border-stone-300',
  },
  {
    id: 'modern_minimalist',
    name: 'Modern Navy Header',
    badge: 'Bold Top',
    accentHex: '#0F172A',
    headerBg: 'bg-slate-900 text-white border-b-4 border-sky-500',
    accentBorder: 'border-sky-500',
  },
  {
    id: 'sidebar_accent',
    name: 'Two-Tone Profile CV',
    badge: 'Split Layout',
    accentHex: '#0F766E',
    headerBg: 'bg-teal-900 text-white',
    accentBorder: 'border-teal-600',
    sidebarBg: 'bg-teal-50 text-slate-900 border-r border-teal-200',
  },
];

// Sorted longest-first so "TECHNICAL SKILLS" is never split into "TECHNICAL" + "SKILLS"
const KNOWN_SECTION_HEADINGS = [
  'LABORATORY & PRACTICAL WORK',
  'PROFESSIONAL EXPERIENCE',
  'ADDITIONAL INFORMATION',
  'PROFESSIONAL SUMMARY',
  'PROJECTS & RESEARCH',
  'TECHNICAL SKILLS',
  'WORK EXPERIENCE',
  'CERTIFICATIONS',
  'ACHIEVEMENTS',
  'INTERNSHIPS',
  'EXPERIENCE',
  'EDUCATION',
  'ABOUT ME',
  'PROJECTS',
  'SUMMARY',
  'PROFILE',
  'OBJECTIVE',
  'SKILLS',
];

function inferPackForTerm(item: KeywordResult): TemplatePack {
  const lower = item.term.toLowerCase();
  if (
    item.domain === 'cybersecurity' ||
    [
      'incident response',
      'threat modeling',
      'vulnerability management',
      'appsec',
      'cloud security',
      'iam',
      'waf',
      'ids/ips',
    ].some((k) => lower.includes(k))
  ) {
    return 'cybersecurity';
  }
  if (
    item.domain === 'data_and_ai' ||
    ['etl', 'sql', 'postgresql', 'redis', 'data modeling', 'pipeline'].some((k) =>
      lower.includes(k)
    )
  ) {
    return 'data';
  }
  return 'default';
}

function inferRoleTitleFromJd(jdText: string): string {
  const firstLine = jdText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(Boolean);
  if (!firstLine) return 'TARGET ROLE CANDIDATE';
  return (
    firstLine.split('—')[0].split('-')[0].trim().slice(0, 60) ||
    'TARGET ROLE CANDIDATE'
  );
}

function normalizeSectionHeading(line: string): string | null {
  const cleaned = line.replace(/[:#*-]/g, '').trim().toUpperCase();
  if (!cleaned || cleaned.length > 42) return null;
  if (KNOWN_SECTION_HEADINGS.includes(cleaned)) return cleaned;
  if (cleaned.startsWith('ADDED FOR TARGET ROLE')) return 'ROLE-TAILORED HIGHLIGHTS';
  return null;
}

function splitParagraphIntoCleanLines(sectionTitle: string, rawBlock: string): string[] {
  const text = rawBlock
    .replace(/Arun Sermaraj B\s*[—-]?\s*Resume/gi, '')
    .replace(/Page \d+ of \d+/gi, '')
    .trim();

  if (!text) return [];

  // If the text already has multiple clean lines, keep and refine them
  const existingLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (sectionTitle.includes('SKILL')) {
    const cleaned = text
      .replace(/Domain\s*\|\s*Technologies\s*&\s*Methods/gi, '')
      .replace(/Domain Technologies & Methods/gi, '')
      .replace(
        /(Languages & Web|Data, ML & Graphs|Security & Networks|Developer Tools)\s*\|?\s*/gi,
        '\n'
      );
    return cleaned
      .split(/[\n,|•]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1 && s.length < 36);
  }

  if (sectionTitle.includes('EDUCATION')) {
    let edu = existingLines.join(' ');
    edu = edu
      .replace(/(VIT Bhopal University)/gi, '\n$1')
      .replace(/(Bhopal, Madhya Pradesh)/gi, ' — $1')
      .replace(/(Integrated M\.?\s*Tech[^•\n]*)/gi, '\n$1')
      .replace(/(Relevant Coursework:)/gi, '\n• $1');
    return edu
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  }

  if (
    sectionTitle.includes('PROJECT') ||
    sectionTitle.includes('EXPERIENCE') ||
    sectionTitle.includes('LABORATORY')
  ) {
    let proj = existingLines.join('\n');
    // Split known project headers and action verbs onto clean lines if flattened
    proj = proj
      .replace(
        /\s+(ReaperSeal FraudNet|RoleFit\s*[—-]|EPICS Project\s*[—-])/g,
        '\n$1'
      )
      .replace(
        /\.\s+(Architected|Benchmarked|Built|Implemented|Led|Executed|Designed|Streamlined|Coordinated|Provided|Developed)\b/g,
        '.\n• $1'
      );
    return proj
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  }

  return existingLines;
}

function parseResumeIntoSections(
  draftText: string,
  targetRoleHeadline: string
): ParsedResumeStructure {
  let prepared = draftText
    .replace(/^TARGET ROLE:[^\n]*\n*/i, '')
    .replace(/Arun Sermaraj B\s*[—-]?\s*Resume/gi, '')
    .replace(/Page \d+ of \d+/gi, '')
    .trim();

  // Single-pass regex using longest headings first so headings are never split in half
  const headingPattern = new RegExp(
    `(?:^|\\n|\\s+)(${KNOWN_SECTION_HEADINGS.map((h) =>
      h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    ).join('|')})(?=\\s|\\n|:|$)`,
    'g'
  );
  prepared = prepared.replace(headingPattern, '\n###SEC###$1\n');

  const parts = prepared.split('###SEC###');
  const headerRaw = (parts[0] || '').trim();

  // Extract clean name, headline, and contact items from the top block
  const headerLines = headerRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let name = 'CANDIDATE NAME';
  let remainingHeader = headerLines.join(' ');

  // Match uppercase name at the start (e.g., "ARUN SERMARAJ B" or "DANIEL GALLEGO")
  const upperNameMatch = remainingHeader.match(/^([A-Z]{2,}(?:\s+[A-Z]{1,}){1,3})\b/);
  if (upperNameMatch) {
    name = upperNameMatch[1].trim();
    remainingHeader = remainingHeader.slice(upperNameMatch[0].length).trim();
  } else if (headerLines[0]) {
    name = headerLines[0].slice(0, 40);
    remainingHeader = headerLines.slice(1).join(' ');
  }

  // Extract contact pieces (location, phone, email, github, linkedin, reg no)
  const contactItems: string[] = [];
  const githubMatch = remainingHeader.match(/github\.com\/[A-Za-z0-9_-]+/i);
  if (githubMatch) contactItems.push(githubMatch[0]);

  const emailMatch = remainingHeader.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailMatch) contactItems.push(emailMatch[0]);

  const phoneMatch = remainingHeader.match(/\+?\d[\d\s-]{8,14}\d/);
  if (phoneMatch) contactItems.push(phoneMatch[0].trim());

  const locationMatch = remainingHeader.match(
    /(Tuticorin[^|•\n]*|Bhopal[^|•\n]*|123 Anywhere[^|•\n]*)/i
  );
  if (locationMatch) {
    contactItems.unshift(locationMatch[1].replace(/Reg\.?\s*No\.?:.*$/i, '').trim());
  }

  const regMatch = remainingHeader.match(/Reg\.?\s*No\.?:\s*[A-Z0-9]+/i);
  if (regMatch) contactItems.push(regMatch[0].trim());

  if (contactItems.length === 0 && remainingHeader) {
    remainingHeader
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('['))
      .slice(0, 3)
      .forEach((s) => contactItems.push(s));
  }

  const sections: StructuredSection[] = [];
  for (let i = 1; i < parts.length; i += 1) {
    const chunk = parts[i];
    const firstNewline = chunk.indexOf('\n');
    if (firstNewline === -1) continue;
    const rawTitle = chunk.slice(0, firstNewline).trim();
    const body = chunk.slice(firstNewline + 1).trim();
    const title = normalizeSectionHeading(rawTitle) || rawTitle.toUpperCase();
    const items = splitParagraphIntoCleanLines(title, body);
    sections.push({ title, items });
  }

  return {
    name,
    headline: targetRoleHeadline || 'PROFESSIONAL RESUME',
    contactItems: contactItems.slice(0, 4),
    sections,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isProjectOrRoleHeader(line: string): boolean {
  return (
    /^(ReaperSeal FraudNet|RoleFit|EPICS Project|VIT Bhopal University)/i.test(line) ||
    (/\s+—\s+/.test(line) && !line.startsWith('•'))
  );
}

function renderSectionBodyHtml(sec: StructuredSection): string {
  if (sec.title.includes('SKILL')) {
    return `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 18px;font-size:9.8px;color:#1e293b;margin-top:3px;">
        ${sec.items
          .map((skill) => `<div style="line-height:1.4;">${escapeHtml(skill)}</div>`)
          .join('')}
      </div>
    `;
  }

  return sec.items
    .map((line) => {
      const trimmed = line.trim();
      if (/^[•\-*]\s+/.test(trimmed)) {
        const content = trimmed.replace(/^[•\-*]\s+/, '');
        return `
          <div style="display:flex;gap:7px;font-size:9.8px;line-height:1.42;color:#1e293b;margin:2px 0;">
            <span style="color:#0f172a;font-weight:700;">•</span>
            <span>${escapeHtml(content)}</span>
          </div>
        `;
      }

      if (isProjectOrRoleHeader(trimmed)) {
        return `<div style="font-weight:700;font-size:10.3px;color:#0f172a;margin-top:5px;margin-bottom:1px;">${escapeHtml(
          trimmed
        )}</div>`;
      }

      if (/^Integrated M\.?\s*Tech/i.test(trimmed)) {
        return `<div style="font-size:9.8px;color:#334155;margin-bottom:2px;">${escapeHtml(
          trimmed
        )}</div>`;
      }

      return `<p style="font-size:9.8px;line-height:1.44;color:#1e293b;margin:2px 0;">${escapeHtml(
        trimmed
      )}</p>`;
    })
    .join('');
}

export function TailoredResumeBuilder({
  resumeText,
  jdText,
  initialScore,
  results,
  onRegisterPdfExporter,
}: TailoredResumeBuilderProps) {
  const [targetRole, setTargetRole] = useState('Target Role');
  const [selectedTemplate, setSelectedTemplate] =
    useState<ResumeTemplateId>('clean_professional');
  const [draftText, setDraftText] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [updatedScore, setUpdatedScore] = useState<number>(initialScore);
  const [remainingMissing, setRemainingMissing] = useState<number>(
    results.filter((r) => r.status === 'missing').length
  );

  const missingItems = useMemo(() => {
    return results.filter((r) => r.status === 'missing').slice(0, 6);
  }, [results]);

  const suggestedBullets = useMemo(() => {
    return missingItems.map((item, idx) => {
      const pack = inferPackForTerm(item);
      const list = bulletTemplates[pack] || bulletTemplates.default;
      const tpl = list[idx % list.length] || list[0];
      const bullet = tpl
        .replace(/\{SKILL\}/g, item.term)
        .replace(/\{PROCESS\}/g, 'core production workflows')
        .replace(/\{N\}/g, '3')
        .replace(/\{X\}/g, '25');
      return {
        term: item.term,
        bullet,
      };
    });
  }, [missingItems]);

  const recalculateDraftFit = (nextDraft: string) => {
    const res = analyzeGap(nextDraft, jdText);
    setUpdatedScore(res.overallScore);
    setRemainingMissing(res.summaryCounts.missing);
  };

  useEffect(() => {
    const inferredRole = inferRoleTitleFromJd(jdText);
    setTargetRole(inferredRole);
    setDraftText(resumeText.trim());
    setUpdatedScore(initialScore);
    setRemainingMissing(results.filter((r) => r.status === 'missing').length);
    setCopiedDraft(false);
  }, [resumeText, jdText, initialScore, results]);

  const activeTemplate =
    RESUME_TEMPLATES.find((t) => t.id === selectedTemplate) ||
    RESUME_TEMPLATES[0];

  const structured = useMemo(
    () => parseResumeIntoSections(draftText, targetRole),
    [draftText, targetRole]
  );

  const handleDownloadResumePdf = () => {
    const printWindow = window.open('', '_blank', 'width=850,height=1100');
    if (!printWindow) {
      window.print();
      return;
    }

    const isCenteredClassic = selectedTemplate === 'clean_professional';
    const isDarkHeader = selectedTemplate === 'modern_minimalist';
    const isSidebar = selectedTemplate === 'sidebar_accent';

    const sectionsHtml = structured.sections
      .map(
        (sec) => `
        <section style="margin-top:9px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#0f172a;margin-bottom:3px;">
            ${escapeHtml(sec.title)}
          </div>
          ${renderSectionBodyHtml(sec)}
        </section>
      `
      )
      .join('');

    const contactRowHtml =
      structured.contactItems.length > 0
        ? `<div style="display:flex;flex-wrap:wrap;justify-content:${
            isCenteredClassic ? 'center' : 'flex-start'
          };gap:18px;font-size:9.5px;color:${
            isDarkHeader ? '#cbd5e1' : '#1e293b'
          };margin-top:6px;">${structured.contactItems
            .map((item) => `<span>${escapeHtml(item)}</span>`)
            .join('')}</div>`
        : '';

    const pageHtml = isSidebar
      ? `
        <div style="display:grid;grid-template-columns:30% 70%;min-height:100vh;">
          <div style="background:#134e4a;color:#ffffff;padding:22px 16px;">
            <div style="font-size:18px;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;line-height:1.15;">${escapeHtml(
              structured.name
            )}</div>
            <div style="font-size:10px;font-weight:700;color:#5eead4;margin-top:5px;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(
              structured.headline
            )}</div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid #115e59;">
              ${structured.contactItems
                .map(
                  (m) =>
                    `<div style="font-size:9.5px;color:#ccfbf1;margin-bottom:4px;line-height:1.35;">${escapeHtml(
                      m
                    )}</div>`
                )
                .join('')}
            </div>
          </div>
          <div style="padding:18px 24px;background:#ffffff;">
            ${sectionsHtml}
          </div>
        </div>
      `
      : `
        <div style="padding:22px 30px;background:#ffffff;">
          <header style="${
            isDarkHeader
              ? 'background:#0f172a;color:#ffffff;padding:14px 18px;border-radius:6px;margin-bottom:8px;border-bottom:3px solid #0284c7;'
              : isCenteredClassic
                ? 'text-align:center;padding-bottom:10px;margin-bottom:6px;border-bottom:1px solid #94a3b8;'
                : 'padding-bottom:8px;margin-bottom:6px;border-bottom:1px solid #cbd5e1;'
          }">
            <div style="font-size:21px;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;color:${
              isDarkHeader ? '#ffffff' : '#0f172a'
            };line-height:1.15;">
              ${escapeHtml(structured.name)}
            </div>
            <div style="font-size:11.5px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:${
              isDarkHeader ? '#38bdf8' : '#0f172a'
            };margin-top:3px;">
              ${escapeHtml(structured.headline)}
            </div>
            ${contactRowHtml}
          </header>
          ${sectionsHtml}
        </div>
      `;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(structured.name)} — Resume</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 0;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            html, body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              font-family: 'Segoe UI', Inter, Arial, sans-serif;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          ${pageHtml}
          <script>
            window.onload = function () {
              setTimeout(function () {
                window.print();
              }, 150);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  useEffect(() => {
    if (!onRegisterPdfExporter) return;
    onRegisterPdfExporter(() => handleDownloadResumePdf);
    return () => onRegisterPdfExporter(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structured, selectedTemplate]);

  const handleAddMissingSkill = (term: string, bullet: string) => {
    setDraftText((prev) => {
      const sectionHeader = '\n\nADDED FOR TARGET ROLE';
      const line = `• [${term}] ${bullet}`;
      const next = prev.includes(sectionHeader)
        ? `${prev.trimEnd()}\n${line}`
        : `${prev.trimEnd()}${sectionHeader}\n${line}`;
      recalculateDraftFit(next);
      return next;
    });
  };

  const handleResetDraft = () => {
    const reset = resumeText.trim();
    setDraftText(reset);
    setCopiedDraft(false);
    recalculateDraftFit(reset);
  };

  const handleCopyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draftText);
      setCopiedDraft(true);
      setTimeout(() => setCopiedDraft(false), 1800);
    } catch {
      setCopiedDraft(false);
    }
  };

  const handleDownloadFile = (extension: 'txt' | 'md') => {
    const safeSlug =
      structured.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'tailored-resume';

    const blob = new Blob([draftText], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeSlug}-${selectedTemplate}.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const scoreDelta = updatedScore - initialScore;

  return (
    <div className="animate-fade-up space-y-5 rounded-2xl border border-[#1E293B] bg-[#111827] p-5 shadow-lg">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E293B] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            <Wand2 className="h-3.5 w-3.5" />
            Tailored Resume Draft &amp; Template Customizer
          </div>
          <h3 className="mt-1.5 text-base font-semibold text-white">
            Customize Resume, Pick Template &amp; Download 1-Page PDF
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-xl border border-[#1E293B] bg-[#0B101D] px-3.5 py-2 text-right">
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              Role Fit Score
            </div>
            <div className="flex items-center justify-end gap-2">
              <span className="font-mono text-lg font-bold text-emerald-400">
                {updatedScore}%
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  scoreDelta >= 0
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-rose-500/15 text-rose-300'
                }`}
              >
                {scoreDelta >= 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}
              </span>
            </div>
            <div className="font-mono text-[10px] text-slate-400">
              {remainingMissing} missing left
            </div>
          </div>

          <button
            type="button"
            onClick={() => recalculateDraftFit(draftText)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recalculate %
          </button>

          <button
            type="button"
            onClick={handleDownloadResumePdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
          >
            <FileDown className="h-3.5 w-3.5" />
            Download as PDF
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('txt')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#0E1424] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" />
            .TXT
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('md')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#0E1424] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" />
            .MD
          </button>
        </div>
      </div>

      {/* Resume Template Selector */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <LayoutTemplate className="h-4 w-4 text-cyan-400" />
            Select Resume Template
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyDraft()}
              className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-cyan-300"
            >
              {copiedDraft ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  Copy Draft
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Draft
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {RESUME_TEMPLATES.map((tpl) => {
            const active = tpl.id === selectedTemplate;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedTemplate(tpl.id)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active
                    ? 'border-cyan-400 bg-[#162138] ring-1 ring-cyan-400/50'
                    : 'border-[#1E293B] bg-[#0E1424] hover:border-slate-600'
                }`}
              >
                <div className="mb-2.5 overflow-hidden rounded-lg border border-slate-700/70 bg-white text-slate-900">
                  <div className={`px-2.5 py-1.5 text-[10px] font-bold ${tpl.headerBg}`}>
                    {tpl.name}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 p-2">
                    <div
                      className={`col-span-1 space-y-1 rounded p-1 ${
                        tpl.sidebarBg || 'bg-slate-100'
                      }`}
                    >
                      <div className="h-1.5 w-8 rounded bg-slate-400/70" />
                      <div className="h-1.5 w-6 rounded bg-slate-300" />
                      <div className="h-1.5 w-7 rounded bg-slate-300" />
                    </div>
                    <div className="col-span-2 space-y-1 p-1">
                      <div className="h-1.5 w-14 rounded bg-slate-800" />
                      <div className="h-1.5 w-full rounded bg-slate-200" />
                      <div className="h-1.5 w-5/6 rounded bg-slate-200" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{tpl.name}</span>
                  <span className="rounded bg-[#1E293B] px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                    {tpl.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Missing Items to Add */}
      {suggestedBullets.length > 0 && (
        <div className="rounded-xl border border-[#1E293B] bg-[#0E1424] p-4">
          <div className="mb-2.5 text-xs font-semibold text-white">
            What Needs to Be Added for This Job Role (Click &ldquo;Add&rdquo; to boost Fit %)
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {suggestedBullets.map((item) => (
              <div
                key={item.term}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#1E293B] bg-[#111827] p-3 text-xs"
              >
                <div className="space-y-1">
                  <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-300">
                    + {item.term}
                  </span>
                  <p className="text-slate-300">{item.bullet}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddMissingSkill(item.term, item.bullet)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:brightness-110"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customizable Resume Editor + Live Formatted Template Sheet */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Target Role Subtitle
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-xl border border-[#1E293B] bg-[#0B101D] px-3 py-2 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Customize Your Resume Content
            </label>
            <textarea
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                recalculateDraftFit(e.target.value);
              }}
              rows={15}
              className="w-full rounded-xl border border-[#1E293B] bg-[#0B101D] p-3.5 font-mono text-xs leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Live Formatted Template Preview (Identical to Download PDF) */}
        <div className="flex flex-col justify-between space-y-3 lg:col-span-7">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
              <span>Live Formatted Template Preview ({activeTemplate.name})</span>
              <span className="font-mono text-[11px] text-cyan-300">
                1-Page Layout • Fit: {updatedScore}%
              </span>
            </div>

            <div className="h-[410px] overflow-y-auto rounded-xl border border-slate-300 bg-white text-slate-900 shadow-2xl">
              {selectedTemplate === 'sidebar_accent' ? (
                <div className="grid min-h-full grid-cols-12">
                  <div className="col-span-4 bg-teal-900 p-4 text-white">
                    <div className="text-sm font-extrabold tracking-wide uppercase">
                      {structured.name}
                    </div>
                    <div className="mt-1 text-[10px] font-bold tracking-wider text-teal-300 uppercase">
                      {structured.headline}
                    </div>
                    <div className="mt-3 space-y-1 border-t border-teal-700 pt-2.5 text-[10px] text-teal-100">
                      {structured.contactItems.map((m, idx) => (
                        <div key={idx}>{m}</div>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-8 space-y-2.5 p-4">
                    {structured.sections.map((sec) => (
                      <div key={sec.title}>
                        <div className="text-[10.5px] font-extrabold tracking-widest text-teal-900 uppercase">
                          {sec.title}
                        </div>
                        <div className="mt-1 space-y-1 text-[10.5px] leading-snug text-slate-800">
                          {sec.items.map((line, i) => (
                            <p key={i}>{line}</p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6">
                  <div
                    className={
                      selectedTemplate === 'modern_minimalist'
                        ? 'mb-3 rounded-lg border-b-4 border-sky-500 bg-slate-900 p-4 text-white'
                        : selectedTemplate === 'clean_professional'
                          ? 'mb-3 border-b border-slate-400 pb-3 text-center'
                          : 'mb-3 border-b border-slate-300 pb-2.5'
                    }
                  >
                    <div className="text-xl font-extrabold tracking-wide uppercase">
                      {structured.name}
                    </div>
                    <div
                      className={`mt-0.5 text-xs font-bold tracking-wider uppercase ${
                        selectedTemplate === 'modern_minimalist'
                          ? 'text-sky-400'
                          : 'text-slate-800'
                      }`}
                    >
                      {structured.headline}
                    </div>
                    <div
                      className={`mt-1.5 flex flex-wrap gap-4 text-[10px] ${
                        selectedTemplate === 'clean_professional' ? 'justify-center' : ''
                      } ${
                        selectedTemplate === 'modern_minimalist'
                          ? 'text-slate-300'
                          : 'text-slate-700'
                      }`}
                    >
                      {structured.contactItems.map((m, idx) => (
                        <span key={idx}>{m}</span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {structured.sections.map((sec) => (
                      <div key={sec.title}>
                        <div className="text-[10.5px] font-extrabold tracking-widest text-slate-900 uppercase">
                          {sec.title}
                        </div>
                        {sec.title.includes('SKILL') ? (
                          <div className="mt-1 grid grid-cols-3 gap-x-4 gap-y-1 text-[10px] text-slate-800">
                            {sec.items.map((skill, idx) => (
                              <div key={idx}>{skill}</div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-1 space-y-1 text-[10.5px] leading-snug text-slate-800">
                            {sec.items.map((line, i) => {
                              const isBoldHead = isProjectOrRoleHeader(line);
                              return (
                                <p
                                  key={i}
                                  className={isBoldHead ? 'pt-1 font-bold text-slate-900' : ''}
                                >
                                  {line}
                                </p>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Dedicated Download as PDF Button Below Live Template Preview */}
          <div className="flex items-center justify-between rounded-xl border border-[#1E293B] bg-[#0E1424] px-4 py-2.5">
            <span className="text-xs text-slate-300">
              Download formatted 1-page <strong className="text-white">{activeTemplate.name}</strong> resume
            </span>
            <button
              type="button"
              onClick={handleDownloadResumePdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
            >
              <FileDown className="h-3.5 w-3.5" />
              Download as PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}