'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Plus,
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
  | 'executive_classic'
  | 'atelier_gold'
  | 'editorial_split'
  | 'swiss_grid';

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
}[] = [
  {
    id: 'executive_classic',
    name: 'Executive Classic',
    badge: 'Centered serif',
  },
  {
    id: 'atelier_gold',
    name: 'Atelier Gold Header',
    badge: 'Obsidian & gold',
  },
  {
    id: 'editorial_split',
    name: 'Editorial Split Column',
    badge: '32/68 rail',
  },
  {
    id: 'swiss_grid',
    name: 'Modern Swiss Grid',
    badge: 'Section bands',
  },
];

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
  if (!firstLine) return 'Target Role Candidate';
  return (
    firstLine.split('—')[0].split('-')[0].trim().slice(0, 60) ||
    'Target Role Candidate'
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

  const headingPattern = new RegExp(
    `(?:^|\\n|\\s+)(${KNOWN_SECTION_HEADINGS.map((h) =>
      h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    ).join('|')})(?=\\s|\\n|:|$)`,
    'g'
  );
  prepared = prepared.replace(headingPattern, '\n###SEC###$1\n');

  const parts = prepared.split('###SEC###');
  const headerRaw = (parts[0] || '').trim();

  const headerLines = headerRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let name = 'CANDIDATE NAME';
  let remainingHeader = headerLines.join(' ');

  const upperNameMatch = remainingHeader.match(/^([A-Z]{2,}(?:\s+[A-Z]{1,}){1,3})\b/);
  if (upperNameMatch) {
    name = upperNameMatch[1].trim();
    remainingHeader = remainingHeader.slice(upperNameMatch[0].length).trim();
  } else if (headerLines[0]) {
    name = headerLines[0].slice(0, 40);
    remainingHeader = headerLines.slice(1).join(' ');
  }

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
    headline: targetRoleHeadline || 'Professional Resume',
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
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 18px;font-size:9.8px;color:#1e293b;margin-top:4px;">
        ${sec.items
          .map((skill) => `<div style="line-height:1.4;">• ${escapeHtml(skill)}</div>`)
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
            <span style="color:#b45309;font-weight:700;">•</span>
            <span>${escapeHtml(content)}</span>
          </div>
        `;
      }

      if (isProjectOrRoleHeader(trimmed)) {
        return `<div style="font-weight:700;font-size:10.4px;color:#0f172a;margin-top:5px;margin-bottom:1px;">${escapeHtml(
          trimmed
        )}</div>`;
      }

      if (/^Integrated M\.?\s*Tech/i.test(trimmed)) {
        return `<div style="font-size:9.8px;color:#475569;margin-bottom:2px;">${escapeHtml(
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
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const [targetRole, setTargetRole] = useState('Target Role');
  const [selectedTemplate, setSelectedTemplate] =
    useState<ResumeTemplateId>('executive_classic');
  const [draftText, setDraftText] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [recentlyAddedTerm, setRecentlyAddedTerm] = useState<string | null>(null);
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
    setRecentlyAddedTerm(null);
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

    const isExecClassic = selectedTemplate === 'executive_classic';
    const isAtelierGold = selectedTemplate === 'atelier_gold';
    const isSplit = selectedTemplate === 'editorial_split';
    const isSwiss = selectedTemplate === 'swiss_grid';

    const sectionsHtml = structured.sections
      .map(
        (sec) => `
        <section style="margin-top:9px;">
          <div style="${
            isSwiss
              ? 'background:#F4F1EA;border-left:3px solid #B45309;padding:3px 8px;font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#0f172a;margin-bottom:4px;'
              : 'border-bottom:1px solid #E2DDD2;padding-bottom:2px;font-size:10.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#0f172a;margin-bottom:3px;'
          }">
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
            isExecClassic ? 'center' : 'flex-start'
          };gap:16px;font-size:9.5px;color:${
            isAtelierGold ? '#E2E8F0' : '#334155'
          };margin-top:6px;">${structured.contactItems
            .map((item) => `<span>${escapeHtml(item)}</span>`)
            .join('')}</div>`
        : '';

    const skillItems =
      structured.sections.find((s) => s.title.includes('SKILL'))?.items.slice(0, 14) || [];

    const pageHtml = isSplit
      ? `
        <div style="display:grid;grid-template-columns:32% 68%;min-height:100vh;">
          <div style="background:#0F1722;color:#F8FAFC;padding:22px 16px;border-right:3px solid #E2A84B;">
            <div style="font-family:Georgia,serif;font-size:19px;font-weight:700;letter-spacing:0.02em;line-height:1.15;color:#FFFFFF;">${escapeHtml(
              structured.name
            )}</div>
            <div style="font-size:10px;font-weight:700;color:#E2A84B;margin-top:5px;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(
              structured.headline
            )}</div>
            <div style="margin-top:12px;padding-top:10px;border-top:1px solid #263345;">
              ${structured.contactItems
                .map(
                  (m) =>
                    `<div style="font-size:9.2px;color:#CBD5E1;margin-bottom:4px;line-height:1.35;">${escapeHtml(
                      m
                    )}</div>`
                )
                .join('')}
            </div>
            ${
              skillItems.length > 0
                ? `<div style="margin-top:14px;padding-top:10px;border-top:1px solid #263345;">
                    <div style="font-size:9.5px;font-weight:800;letter-spacing:0.1em;color:#E2A84B;text-transform:uppercase;margin-bottom:5px;">Core Stack</div>
                    ${skillItems
                      .map(
                        (s) =>
                          `<div style="font-size:9px;color:#E2E8F0;margin-bottom:3px;">• ${escapeHtml(
                            s
                          )}</div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </div>
          <div style="padding:18px 24px;background:#FDFCF9;">
            ${sectionsHtml}
          </div>
        </div>
      `
      : `
        <div style="padding:22px 30px;background:#FDFCF9;min-height:100vh;">
          <header style="${
            isAtelierGold
              ? 'background:#0F1722;color:#FFFFFF;padding:16px 20px;margin-bottom:10px;border-bottom:3px solid #E2A84B;'
              : isExecClassic
                ? 'text-align:center;padding-bottom:10px;margin-bottom:8px;border-bottom:2px solid #0F172A;'
                : 'padding-bottom:8px;margin-bottom:8px;border-left:4px solid #B45309;padding-left:12px;'
          }">
            <div style="font-family:${
              isExecClassic ? 'Georgia, serif' : "'Segoe UI', Inter, Arial, sans-serif"
            };font-size:22px;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;color:${
              isAtelierGold ? '#FFFFFF' : '#0F172A'
            };line-height:1.15;">
              ${escapeHtml(structured.name)}
            </div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${
              isAtelierGold ? '#E2A84B' : '#B45309'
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
              background: #FDFCF9;
              font-family: 'Segoe UI', Inter, Arial, sans-serif;
              color: #0F172A;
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
    setRecentlyAddedTerm(term);

    window.requestAnimationFrame(() => {
      const sheet = previewScrollRef.current;
      if (sheet) {
        sheet.scrollTo({ top: sheet.scrollHeight, behavior: 'smooth' });
      }
    });

    window.setTimeout(() => {
      setRecentlyAddedTerm((curr) => (curr === term ? null : curr));
    }, 1250);
  };

  const handleResetDraft = () => {
    const reset = resumeText.trim();
    setDraftText(reset);
    setCopiedDraft(false);
    setRecentlyAddedTerm(null);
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
    <section
      aria-labelledby="builder-heading"
      className="space-y-6 border border-[#263345] bg-[#131C26] p-6"
    >
      {/* Header & Live Score Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#263345] pb-5">
        <div>
          <h2
            id="builder-heading"
            className="font-editorial text-2xl font-normal text-[#F3F4F6]"
          >
            Typeset and export one-page resume
          </h2>
          <p className="mt-1 max-w-[56ch] text-xs leading-relaxed text-[#94A3B8]">
            Insert missing requirement bullets, switch between four executive templates, and export an A4 PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="border border-[#263345] bg-[#0F1722] px-3.5 py-2 text-right">
            <div className="text-[11px] text-[#94A3B8]">Updated role fit</div>
            <div className="flex items-center justify-end gap-2">
              <span className="tabular-metrics text-lg font-bold text-[#E2A84B]">
                {updatedScore}%
              </span>
              <span
                className={`tabular-metrics px-1.5 py-0.5 text-[11px] font-semibold ${
                  scoreDelta >= 0
                    ? 'bg-[#34D399]/15 text-[#34D399]'
                    : 'bg-[#FB7185]/15 text-[#FB7185]'
                }`}
              >
                {scoreDelta >= 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}
              </span>
            </div>
            <div className="tabular-metrics text-[11px] text-[#94A3B8]">
              {remainingMissing} missing remaining
            </div>
          </div>

          <button
            type="button"
            onClick={() => recalculateDraftFit(draftText)}
            className="inline-flex items-center gap-1.5 border border-[#263345] bg-[#0F1722] px-3 py-2 text-xs font-medium text-[#F3F4F6] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#1A2533] active:scale-[0.985]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#E2A84B]" />
            Recalculate score
          </button>

          <button
            type="button"
            onClick={handleDownloadResumePdf}
            className="inline-flex items-center gap-1.5 bg-[#E2A84B] px-4 py-2 text-xs font-semibold text-[#0B1117] transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:bg-[#F0B95E] active:scale-[0.985]"
          >
            <FileDown className="h-3.5 w-3.5" />
            Download one-page PDF
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('txt')}
            className="inline-flex items-center gap-1.5 border border-[#263345] bg-[#0F1722] px-2.5 py-2 text-xs font-medium text-[#94A3B8] transition-[transform,border-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:text-[#F3F4F6] active:scale-[0.985]"
          >
            <Download className="h-3.5 w-3.5" />
            .txt
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('md')}
            className="inline-flex items-center gap-1.5 border border-[#263345] bg-[#0F1722] px-2.5 py-2 text-xs font-medium text-[#94A3B8] transition-[transform,border-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:text-[#F3F4F6] active:scale-[0.985]"
          >
            <Download className="h-3.5 w-3.5" />
            .md
          </button>
        </div>
      </div>

      {/* 4 Redesigned Template Selector Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#F3F4F6]">
            <LayoutTemplate className="h-4 w-4 text-[#E2A84B]" />
            Select resume template
          </span>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => void handleCopyDraft()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] transition-colors duration-[var(--duration-fast)] hover:text-[#F3F4F6]"
            >
              {copiedDraft ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#34D399]" />
                  <span className="text-[#34D399]">Copied draft</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy plain text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#94A3B8] transition-colors duration-[var(--duration-fast)] hover:text-[#F3F4F6]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset draft</span>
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
                className={`border p-3 text-left transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] active:scale-[0.985] ${
                  active
                    ? 'border-[#E2A84B] bg-[#1A2533] ring-1 ring-[#E2A84B]'
                    : 'border-[#263345] bg-[#0F1722] hover:border-[#E2A84B]/60'
                }`}
              >
                {/* Visual Miniature Wireframe of Each Template */}
                <div className="mb-2.5 overflow-hidden border border-[#263345] bg-[#FDFCF9] text-slate-900">
                  {tpl.id === 'editorial_split' ? (
                    <div className="grid grid-cols-3">
                      <div className="col-span-1 space-y-1.5 border-r-2 border-[#E2A84B] bg-[#0F1722] p-2">
                        <div className="h-2 w-10 bg-white" />
                        <div className="h-1.5 w-8 bg-[#E2A84B]" />
                        <div className="mt-2 h-1 w-7 bg-slate-500" />
                        <div className="h-1 w-9 bg-slate-500" />
                      </div>
                      <div className="col-span-2 space-y-1.5 p-2">
                        <div className="h-1.5 w-14 bg-slate-900" />
                        <div className="h-1.5 w-full bg-slate-300" />
                        <div className="h-1.5 w-5/6 bg-slate-300" />
                        <div className="pt-1">
                          <div className="h-1.5 w-12 bg-slate-900" />
                        </div>
                        <div className="h-1.5 w-full bg-slate-300" />
                      </div>
                    </div>
                  ) : tpl.id === 'atelier_gold' ? (
                    <>
                      <div className="border-b-2 border-[#E2A84B] bg-[#0F1722] px-2.5 py-1.5 text-left">
                        <div className="text-[10px] font-bold text-white">{tpl.name}</div>
                        <div className="mt-0.5 h-1 w-12 bg-[#E2A84B]" />
                      </div>
                      <div className="space-y-1.5 p-2">
                        <div className="h-1.5 w-16 bg-slate-800" />
                        <div className="h-1.5 w-full bg-slate-300" />
                        <div className="h-1.5 w-5/6 bg-slate-300" />
                      </div>
                    </>
                  ) : tpl.id === 'swiss_grid' ? (
                    <div className="space-y-1.5 p-2">
                      <div className="border-l-2 border-amber-700 pl-1.5">
                        <div className="text-[10px] font-bold text-slate-900">{tpl.name}</div>
                      </div>
                      <div className="bg-[#F4F1EA] px-1.5 py-0.5">
                        <div className="h-1 w-12 bg-slate-800" />
                      </div>
                      <div className="h-1.5 w-full bg-slate-300" />
                      <div className="h-1.5 w-4/5 bg-slate-300" />
                    </div>
                  ) : (
                    <>
                      <div className="border-b border-slate-900 px-2.5 py-1.5 text-center">
                        <div className="font-editorial text-[10px] font-bold text-slate-900">
                          {tpl.name}
                        </div>
                      </div>
                      <div className="space-y-1.5 p-2">
                        <div className="h-1.5 w-16 bg-slate-800" />
                        <div className="h-1.5 w-full bg-slate-300" />
                        <div className="h-1.5 w-5/6 bg-slate-300" />
                        <div className="grid grid-cols-3 gap-1 pt-0.5">
                          <div className="h-1.5 bg-slate-300" />
                          <div className="h-1.5 bg-slate-300" />
                          <div className="h-1.5 bg-slate-300" />
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-[#F3F4F6]">
                    {tpl.name}
                  </span>
                  <span className="shrink-0 border border-[#263345] bg-[#131C26] px-1.5 py-0.5 text-[11px] text-[#E2A84B]">
                    {tpl.badge}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Suggested Evidence Bullets for Missing Keywords */}
      {suggestedBullets.length > 0 && (
        <div className="border border-[#263345] bg-[#0F1722] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F3F4F6]">
              Suggested evidence bullets for missing requirements
            </span>
            <span className="text-xs text-[#94A3B8]">
              Insert a bullet to verify the keyword in experience
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {suggestedBullets.map((item) => {
              const justAdded = recentlyAddedTerm === item.term;
              return (
                <div
                  key={item.term}
                  className="flex items-start justify-between gap-3 border border-[#263345] bg-[#131C26] p-3 text-xs"
                >
                  <div className="space-y-1">
                    <span className="inline-block border border-[#FB7185]/35 bg-[#FB7185]/10 px-2 py-0.5 font-medium text-[#FB7185]">
                      Missing: {item.term}
                    </span>
                    <p className="leading-relaxed text-[#94A3B8]">{item.bullet}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddMissingSkill(item.term, item.bullet)}
                    className={`inline-flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-xs font-semibold transition-[transform,background-color,border-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] active:scale-[0.985] ${
                      justAdded
                        ? 'bg-[#34D399] text-[#0B1117]'
                        : 'bg-[#E2A84B] text-[#0B1117] hover:bg-[#F0B95E]'
                    }`}
                  >
                    {justAdded ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add bullet</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Split Editor & Illuminated Ivory A4 Sheet Preview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <div>
            <label
              htmlFor="target-role-input"
              className="mb-1 block text-xs font-medium text-[#F3F4F6]"
            >
              Target role subtitle
            </label>
            <input
              id="target-role-input"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full border border-[#263345] bg-[#0B1117] px-3 py-2 text-xs font-medium text-[#F3F4F6] focus:border-[#E2A84B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="resume-draft-editor"
              className="mb-1 block text-xs font-medium text-[#F3F4F6]"
            >
              Edit resume content
            </label>
            <textarea
              id="resume-draft-editor"
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                recalculateDraftFit(e.target.value);
              }}
              rows={16}
              className="w-full border border-[#263345] bg-[#0B1117] p-3.5 text-xs leading-relaxed text-[#F3F4F6] focus:border-[#E2A84B] focus:outline-none"
            />
          </div>
        </div>

        {/* Live Formatted Archival Ivory Print Sheet */}
        <div className="flex flex-col justify-between space-y-3 lg:col-span-7">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-[#94A3B8]">
              <span>Live sheet preview ({activeTemplate.name})</span>
              <span className="tabular-metrics font-semibold text-[#E2A84B]">
                A4 portrait • Fit {updatedScore}%
              </span>
            </div>

            <div
              ref={previewScrollRef}
              className="h-[440px] overflow-y-auto border border-[#E2DDD2] bg-[#FDFCF9] text-slate-900 shadow-2xl"
            >
              {selectedTemplate === 'editorial_split' ? (
                <div className="grid min-h-full grid-cols-12">
                  <div className="col-span-4 border-r-2 border-[#E2A84B] bg-[#0F1722] p-4 text-white">
                    <div className="font-editorial text-sm font-bold tracking-wide text-white">
                      {structured.name}
                    </div>
                    <div className="mt-1 text-[10px] font-bold tracking-wider text-[#E2A84B] uppercase">
                      {structured.headline}
                    </div>
                    <div className="mt-3 space-y-1 border-t border-[#263345] pt-2.5 text-[10px] text-slate-300">
                      {structured.contactItems.map((m, idx) => (
                        <div key={idx}>{m}</div>
                      ))}
                    </div>
                  </div>
                  <div className="col-span-8 space-y-2.5 p-4">
                    {structured.sections.map((sec) => (
                      <div key={sec.title}>
                        <div className="border-b border-[#E2DDD2] pb-0.5 text-[10.5px] font-extrabold tracking-widest text-slate-900 uppercase">
                          {sec.title}
                        </div>
                        {sec.title.includes('SKILL') ? (
                          <div className="mt-1 grid grid-cols-3 gap-x-4 gap-y-1 text-[10px] text-slate-800">
                            {sec.items.map((skill, idx) => (
                              <div key={idx}>• {skill}</div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-1 space-y-1 text-[10.5px] leading-snug text-slate-800">
                            {sec.items.map((line, i) => {
                              const isBoldHead = isProjectOrRoleHeader(line);
                              const isHighlighted =
                                recentlyAddedTerm &&
                                line
                                  .toLowerCase()
                                  .includes(`[${recentlyAddedTerm.toLowerCase()}]`);
                              return (
                                <p
                                  key={i}
                                  className={`${
                                    isBoldHead ? 'pt-1 font-bold text-slate-900' : ''
                                  } ${
                                    isHighlighted
                                      ? 'animate-proof-bullet animate-proof-highlight px-1 py-0.5'
                                      : ''
                                  }`}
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
              ) : (
                <div className="p-6">
                  <div
                    className={
                      selectedTemplate === 'atelier_gold'
                        ? 'mb-3.5 border-b-2 border-[#E2A84B] bg-[#0F1722] p-4 text-white'
                        : selectedTemplate === 'executive_classic'
                          ? 'mb-3.5 border-b-2 border-slate-900 pb-3 text-center'
                          : 'mb-3.5 border-l-4 border-amber-700 pl-3'
                    }
                  >
                    <div
                      className={`text-xl font-extrabold tracking-wide uppercase ${
                        selectedTemplate === 'executive_classic' ? 'font-editorial' : ''
                      }`}
                    >
                      {structured.name}
                    </div>
                    <div
                      className={`mt-0.5 text-xs font-bold tracking-wider uppercase ${
                        selectedTemplate === 'atelier_gold'
                          ? 'text-[#E2A84B]'
                          : 'text-amber-800'
                      }`}
                    >
                      {structured.headline}
                    </div>
                    <div
                      className={`mt-1.5 flex flex-wrap gap-4 text-[10px] ${
                        selectedTemplate === 'executive_classic' ? 'justify-center' : ''
                      } ${
                        selectedTemplate === 'atelier_gold'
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
                        <div
                          className={
                            selectedTemplate === 'swiss_grid'
                              ? 'border-l-2 border-amber-700 bg-[#F4F1EA] px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-slate-900 uppercase'
                              : 'border-b border-[#E2DDD2] pb-0.5 text-[10.5px] font-extrabold tracking-widest text-slate-900 uppercase'
                          }
                        >
                          {sec.title}
                        </div>
                        {sec.title.includes('SKILL') ? (
                          <div className="mt-1 grid grid-cols-3 gap-x-4 gap-y-1 text-[10px] text-slate-800">
                            {sec.items.map((skill, idx) => (
                              <div key={idx}>• {skill}</div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-1 space-y-1 text-[10.5px] leading-snug text-slate-800">
                            {sec.items.map((line, i) => {
                              const isBoldHead = isProjectOrRoleHeader(line);
                              const isHighlighted =
                                recentlyAddedTerm &&
                                line
                                  .toLowerCase()
                                  .includes(`[${recentlyAddedTerm.toLowerCase()}]`);
                              return (
                                <p
                                  key={i}
                                  className={`${
                                    isBoldHead ? 'pt-1 font-bold text-slate-900' : ''
                                  } ${
                                    isHighlighted
                                      ? 'animate-proof-bullet animate-proof-highlight px-1 py-0.5'
                                      : ''
                                  }`}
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

          {/* Dedicated PDF Export Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#263345] bg-[#0F1722] px-4 py-2.5">
            <span className="text-xs text-[#94A3B8]">
              Ready to export as{' '}
              <strong className="font-semibold text-[#F3F4F6]">
                {activeTemplate.name}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleDownloadResumePdf}
              className="inline-flex items-center gap-1.5 bg-[#E2A84B] px-4 py-1.5 text-xs font-semibold text-[#0B1117] transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:bg-[#F0B95E] active:scale-[0.985]"
            >
              <FileDown className="h-3.5 w-3.5" />
              Download one-page PDF
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}