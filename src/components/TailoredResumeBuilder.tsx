'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Copy,
  Check,
  Plus,
  RotateCcw,
  RefreshCw,
  LayoutTemplate,
  FileDown,
  ListPlus,
  Eye,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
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
  | 'swiss_grid'
  | 'harvard_academic'
  | 'emerald_ledger'
  | 'technical_blueprint'
  | 'executive_right_rail';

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

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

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
  {
    id: 'harvard_academic',
    name: 'Harvard Academic',
    badge: 'Classic rules',
  },
  {
    id: 'emerald_ledger',
    name: 'Emerald Ledger',
    badge: 'Forest & ivory',
  },
  {
    id: 'technical_blueprint',
    name: 'Technical Blueprint',
    badge: 'Mono & slate',
  },
  {
    id: 'executive_right_rail',
    name: 'Executive Right Rail',
    badge: '68/32 warm rail',
  },
];

const KNOWN_SECTION_HEADINGS = [
  'LABORATORY & PRACTICAL WORK',
  'PROFESSIONAL EXPERIENCE',
  'ADDITIONAL INFORMATION',
  'PROFESSIONAL SUMMARY',
  'PROJECTS & RESEARCH',
  'EXPERIENCE & PROJECTS',
  'TECHNICAL SKILLS',
  'WORK EXPERIENCE',
  'PROFILE SUMMARY',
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

const TITLE_CASE_HEADINGS = [
  'Laboratory & Practical Work',
  'Professional Experience',
  'Additional Information',
  'Professional Summary',
  'Projects & Research',
  'Experience & Projects',
  'Technical Skills',
  'Work Experience',
  'Profile Summary',
  'Certifications',
  'Achievements',
  'Internships',
  'Experience',
  'Education',
  'About Me',
  'Projects',
  'Summary',
  'Profile',
  'Objective',
  'Skills',
];

const ALL_HEADING_VARIANTS = [...KNOWN_SECTION_HEADINGS, ...TITLE_CASE_HEADINGS];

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
  return null;
}

function normalizeInlineSectionHeadings(rawText: string): string {
  const escapedHeadings = ALL_HEADING_VARIANTS.map((h) =>
    h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  ).join('|');

  const inlineHeadingRegex = new RegExp(
    `(?:^|\\n|\\s+)(${escapedHeadings})(?=\\s|\\n|:|$)`,
    'g'
  );

  return rawText
    .replace(inlineHeadingRegex, (_, heading: string) => `\n${heading.toUpperCase()}\n`)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function insertBulletIntoProperSection(
  currentText: string,
  term: string,
  bullet: string
): string {
  const preparedText = normalizeInlineSectionHeadings(currentText);
  const cleanBullet = bullet.trim().replace(/^[•\-*]\s*/, '');
  const bulletLine = `• ${cleanBullet}`;

  const lines = preparedText.split(/\r?\n/);

  const getHeadings = (arr: string[]) => {
    const list: { idx: number; heading: string }[] = [];
    arr.forEach((line, idx) => {
      const normalized = normalizeSectionHeading(line);
      if (normalized) {
        list.push({ idx, heading: normalized });
      }
    });
    return list;
  };

  const skillRegex = new RegExp(
    `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`,
    'i'
  );
  let headings = getHeadings(lines);
  const skillsSection = headings.find((h) =>
    ['TECHNICAL SKILLS', 'SKILLS'].includes(h.heading)
  );

  if (skillsSection) {
    const sPos = headings.indexOf(skillsSection);
    const nextSec = headings[sPos + 1];
    let lastSkillLineIdx = nextSec ? nextSec.idx - 1 : lines.length - 1;
    while (
      lastSkillLineIdx > skillsSection.idx &&
      lines[lastSkillLineIdx].trim() === ''
    ) {
      lastSkillLineIdx -= 1;
    }

    const skillsBlock = lines
      .slice(skillsSection.idx + 1, lastSkillLineIdx + 1)
      .join(' ');
    if (!skillRegex.test(skillsBlock)) {
      if (lastSkillLineIdx > skillsSection.idx) {
        lines[lastSkillLineIdx] = `${lines[lastSkillLineIdx].trimEnd()}, ${term}`;
      } else {
        lines.splice(skillsSection.idx + 1, 0, term);
      }
    }
  } else {
    const eduSection = headings.find((h) => h.heading === 'EDUCATION');
    if (eduSection) {
      lines.splice(eduSection.idx, 0, '', 'TECHNICAL SKILLS', term, '');
    } else {
      lines.push('', 'TECHNICAL SKILLS', term);
    }
  }

  headings = getHeadings(lines);
  const summarySection = headings.find((h) =>
    ['PROFESSIONAL SUMMARY', 'PROFILE SUMMARY', 'SUMMARY', 'PROFILE', 'OBJECTIVE'].includes(
      h.heading
    )
  );
  if (summarySection) {
    const sumPos = headings.indexOf(summarySection);
    const nextSec = headings[sumPos + 1];
    let lastSumLineIdx = nextSec ? nextSec.idx - 1 : lines.length - 1;
    while (
      lastSumLineIdx > summarySection.idx &&
      lines[lastSumLineIdx].trim() === ''
    ) {
      lastSumLineIdx -= 1;
    }
    const sumBlock = lines
      .slice(summarySection.idx + 1, lastSumLineIdx + 1)
      .join(' ');
    if (lastSumLineIdx > summarySection.idx && !skillRegex.test(sumBlock)) {
      const existing = lines[lastSumLineIdx].trimEnd().replace(/\.$/, '');
      lines[lastSumLineIdx] = `${existing}, with hands-on ${term} execution.`;
    }
  }

  if (!preparedText.toLowerCase().includes(cleanBullet.toLowerCase())) {
    headings = getHeadings(lines);
    const workOrProjectSection =
      headings.find((h) =>
        [
          'PROFESSIONAL EXPERIENCE',
          'WORK EXPERIENCE',
          'EXPERIENCE',
          'INTERNSHIPS',
          'EXPERIENCE & PROJECTS',
        ].includes(h.heading)
      ) ||
      headings.find((h) =>
        [
          'PROJECTS & RESEARCH',
          'PROJECTS',
          'LABORATORY & PRACTICAL WORK',
        ].includes(h.heading)
      );

    if (workOrProjectSection) {
      const secPos = headings.indexOf(workOrProjectSection);
      const nextHeading = headings[secPos + 1];
      const sectionEnd = nextHeading ? nextHeading.idx : lines.length;

      let insertAt = -1;
      let sawBullet = false;

      for (let i = workOrProjectSection.idx + 1; i < sectionEnd; i += 1) {
        const trimmed = lines[i].trim();
        if (!trimmed) continue;

        if (/^[•\-*]\s+/.test(trimmed)) {
          sawBullet = true;
          insertAt = i + 1;
        } else if (sawBullet) {
          insertAt = i;
          break;
        }
      }

      if (insertAt === -1) {
        insertAt = sectionEnd;
        while (
          insertAt > workOrProjectSection.idx + 1 &&
          lines[insertAt - 1].trim() === ''
        ) {
          insertAt -= 1;
        }
      }

      lines.splice(insertAt, 0, bulletLine);
    } else {
      const anchor = headings.find((h) =>
        ['TECHNICAL SKILLS', 'SKILLS', 'EDUCATION'].includes(h.heading)
      );
      if (anchor) {
        lines.splice(anchor.idx, 0, '', 'EXPERIENCE & PROJECTS', bulletLine, '');
      } else {
        lines.push('', 'EXPERIENCE & PROJECTS', bulletLine);
      }
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function splitParagraphIntoCleanLines(sectionTitle: string, rawBlock: string): string[] {
  const text = rawBlock
    .replace(/Arun Sermaraj B\s*[—-]?\s*Resume/gi, '')
    .replace(/Page \d+ of \d+/gi, '')
    .trim();

  if (!text) return [];

  if (sectionTitle.includes('SKILL')) {
    const withCategoryNewlines = text.replace(
      /\s+([A-Z][A-Za-z0-9/()&+\s-]{1,30}:)/g,
      '\n$1'
    );
    const categoryLines = withCategoryNewlines
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (categoryLines.some((l) => l.includes(':'))) {
      return categoryLines;
    }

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
      .filter((s) => s.length > 1 && s.length < 48);
  }

  if (sectionTitle.includes('EDUCATION')) {
    const edu = text
      .replace(/(VIT Bhopal University|Vellore Institute of Technology)/gi, '\n$1')
      .replace(/(Bhopal, Madhya Pradesh)/gi, ' — $1')
      .replace(/\s+(Integrated M\.?\s*Tech[^•\n]*|B\.?\s*Tech[^•\n]*)/gi, '\n$1')
      .replace(/\s+(CGPA:\s*[\d./]+|GPA:\s*[\d./]+)/gi, '\n$1')
      .replace(/(Relevant Coursework:)/gi, '\n• $1');
    return edu
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }

  const structuredBody = text
    .replace(/\s*•\s*/g, '\n• ')
    .replace(
      /\s+(ReaperSeal FraudNet|RoleFit\s*[—-]|EPICS Project\s*[—-]|VITKULT Club[^\n]*|Trilo Automation[^\n]*|Edge AI Voice Assistant[^\n]*|Skin Disease Prediction[^\n]*|AI-Powered Adaptive[^\n]*)/g,
      '\n$1'
    )
    .replace(
      /\.\s+(Architected|Benchmarked|Built|Implemented|Led|Executed|Designed|Streamlined|Coordinated|Provided|Developed|Engineered|Partnered)\b/g,
      '.\n• $1'
    );

  return structuredBody
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

function parseResumeIntoSections(
  draftText: string,
  targetRoleHeadline: string
): ParsedResumeStructure {
  const withoutBanner = draftText
    .replace(/^TARGET ROLE:[^\n]*\n*/i, '')
    .replace(/Arun Sermaraj B\s*[—-]?\s*Resume/gi, '')
    .replace(/Page \d+ of \d+/gi, '')
    .trim();

  const normalizedText = normalizeInlineSectionHeadings(withoutBanner);
  const escapedHeadings = KNOWN_SECTION_HEADINGS.map((h) =>
    h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  ).join('|');

  const sectionSplitRegex = new RegExp(
    `(?:^|\\n)(${escapedHeadings})(?=\\n|$)`,
    'g'
  );
  const markedText = normalizedText.replace(sectionSplitRegex, '\n###SEC###$1\n');

  const parts = markedText.split('###SEC###');
  const headerRaw = (parts[0] || '').trim();

  const headerLines = headerRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let name = headerLines[0] || 'CANDIDATE NAME';
  let remainingHeaderLines = headerLines.slice(1);

  if (headerLines.length === 1) {
    const upperNameMatch = headerLines[0].match(
      /^([A-Z][A-Z.'-]+(?:\s+[A-Z][A-Z.'-]+){1,3})(?=\s+[A-Z][a-z]|\s+[+|•—-]|\s*$)/
    );
    if (upperNameMatch) {
      name = upperNameMatch[1].trim();
      const rest = headerLines[0].slice(upperNameMatch[0].length).trim();
      remainingHeaderLines = rest ? [rest] : [];
    } else if (name.length > 45) {
      name = name.slice(0, 45).trim();
    }
  } else if (name.length > 45) {
    name = name.slice(0, 45).trim();
  }

  const remainingHeader = remainingHeaderLines.join(' | ');
  const contactItems: string[] = [];

  const cityMatch = remainingHeader.match(
    /([A-Z][a-zA-Z\s]+,\s*[A-Z][a-zA-Z\s]+(?:,\s*[A-Z][a-zA-Z\s]+)?)/
  );
  if (cityMatch) {
    contactItems.push(cityMatch[1].replace(/Reg\.?\s*No\.?:.*$/i, '').trim());
  }

  const emailMatch = remainingHeader.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (emailMatch) contactItems.push(emailMatch[0]);

  const phoneMatch = remainingHeader.match(/\+?\d[\d\s-]{8,14}\d/);
  if (phoneMatch) contactItems.push(phoneMatch[0].trim());

  const githubMatch = remainingHeader.match(/github\.com\/[A-Za-z0-9_-]+/i);
  if (githubMatch) {
    contactItems.push(githubMatch[0]);
  } else if (/\bGitHub\b/i.test(remainingHeader)) {
    contactItems.push('GitHub');
  }

  if (/\bLinkedIn\b/i.test(remainingHeader) && contactItems.length < 4) {
    contactItems.push('LinkedIn');
  }

  const regMatch = remainingHeader.match(/Reg\.?\s*No\.?:\s*[A-Z0-9]+/i);
  if (regMatch && contactItems.length < 4) contactItems.push(regMatch[0].trim());

  if (contactItems.length === 0 && remainingHeader) {
    remainingHeader
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('['))
      .slice(0, 4)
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
    if (items.length > 0) {
      sections.push({ title, items });
    }
  }

  return {
    name,
    headline: targetRoleHeadline || 'Professional Resume',
    contactItems: contactItems.slice(0, 4),
    sections,
  };
}

function isProjectOrRoleHeader(line: string): boolean {
  if (/^[•\-*]\s+/.test(line)) return false;
  if (line.includes(':') && line.length > 45) return false;
  return (
    /\s+—\s+/.test(line) ||
    /\((Hackathon|Team Project)\)/i.test(line) ||
    /(Private Limited|University|Institute of Technology|Club)/i.test(line) ||
    /^(ReaperSeal FraudNet|RoleFit|EPICS Project|Edge AI Voice Assistant|Skin Disease Prediction|AI-Powered Adaptive)/i.test(
      line
    )
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeLatex(value: string): string {
  return value
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

function buildLatexSource(structured: ParsedResumeStructure): string {
  const contactLine = structured.contactItems
    .map((item) => escapeLatex(item))
    .join(' $\\cdot$ ');

  const sectionBlocks = structured.sections
    .map((sec) => {
      if (sec.title.includes('SKILL')) {
        const skillsList = sec.items.map((s) => escapeLatex(s)).join('\n\n');
        return `\\section*{${escapeLatex(sec.title)}}\n${skillsList}\n`;
      }

      const bodyLines: string[] = [];
      let inItemize = false;

      for (const rawLine of sec.items) {
        const trimmed = rawLine.trim();
        if (/^[•\-*]\s+/.test(trimmed)) {
          if (!inItemize) {
            bodyLines.push('\\begin{itemize}[leftmargin=1.2em, itemsep=2pt, topsep=2pt]');
            inItemize = true;
          }
          const content = trimmed.replace(/^[•\-*]\s+/, '');
          bodyLines.push(`  \\item ${escapeLatex(content)}`);
        } else {
          if (inItemize) {
            bodyLines.push('\\end{itemize}');
            inItemize = false;
          }
          if (isProjectOrRoleHeader(trimmed)) {
            bodyLines.push(`\\textbf{${escapeLatex(trimmed)}} \\\\`);
          } else {
            bodyLines.push(`${escapeLatex(trimmed)} \\\\`);
          }
        }
      }

      if (inItemize) {
        bodyLines.push('\\end{itemize}');
      }

      return `\\section*{${escapeLatex(sec.title)}}\n${bodyLines.join('\n')}\n`;
    })
    .join('\n');

  return `% Generated by RoleFit — Executive Resume Alignment & Typesetting Studio
\\documentclass[10pt,a4paper]{article}
\\usepackage[margin=0.55in]{geometry}
\\usepackage[T1]{fontenc}
\\usepackage[utf8]{inputenc}
\\usepackage{lmodern}
\\usepackage{enumitem}
\\usepackage{titlesec}
\\usepackage[hidelinks]{hyperref}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}
\\titleformat{\\section}{\\large\\bfseries\\uppercase}{}{0em}{}[\\titlerule]
\\titlespacing*{\\section}{0pt}{8pt}{4pt}

\\begin{document}

\\begin{center}
  {\\LARGE \\textbf{${escapeLatex(structured.name)}}} \\\\[3pt]
  {\\small \\textbf{${escapeLatex(structured.headline)}}} \\\\[3pt]
  {\\footnotesize ${contactLine}}
\\end{center}

${sectionBlocks}
\\end{document}
`;
}

function renderSectionBodyHtml(sec: StructuredSection): string {
  if (sec.title.includes('SKILL')) {
    const hasCategories = sec.items.some((s) => s.includes(':'));
    if (hasCategories) {
      return sec.items
        .map((line) => {
          const colonIdx = line.indexOf(':');
          if (colonIdx !== -1) {
            const cat = line.slice(0, colonIdx).trim();
            const rest = line.slice(colonIdx + 1).trim();
            return `<div style="font-size:9.8px;line-height:1.42;color:#1e293b;margin:2px 0;"><strong>${escapeHtml(
              cat
            )}:</strong> ${escapeHtml(rest)}</div>`;
          }
          return `<div style="font-size:9.8px;line-height:1.42;color:#1e293b;margin:2px 0;">${escapeHtml(
            line
          )}</div>`;
        })
        .join('');
    }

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
  const fullStageRef = useRef<HTMLDivElement | null>(null);
  const fullSheetMeasureRef = useRef<HTMLDivElement | null>(null);

  const [targetRole, setTargetRole] = useState('Target Role');
  const [selectedTemplate, setSelectedTemplate] =
    useState<ResumeTemplateId>('executive_classic');
  const [templateOffset, setTemplateOffset] = useState<number>(0);
  const [draftText, setDraftText] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [addedTerms, setAddedTerms] = useState<string[]>([]);
  const [highlightedBullets, setHighlightedBullets] = useState<string[]>([]);
  const [highlightedSkills, setHighlightedSkills] = useState<string[]>([]);
  const [updatedScore, setUpdatedScore] = useState<number>(initialScore);
  const [remainingMissing, setRemainingMissing] = useState<number>(
    results.filter((r) => r.status === 'missing').length
  );

  const [isFullPreviewOpen, setIsFullPreviewOpen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(100);
  const [stageWidth, setStageWidth] = useState<number>(1024);
  const [unscaledSheetHeight, setUnscaledSheetHeight] = useState<number>(A4_HEIGHT_PX);

  const visibleTemplates = useMemo(() => {
    const visibleCount = 4;
    const slice: typeof RESUME_TEMPLATES = [];
    for (let i = 0; i < visibleCount; i += 1) {
      slice.push(RESUME_TEMPLATES[(templateOffset + i) % RESUME_TEMPLATES.length]);
    }
    return slice;
  }, [templateOffset]);

  const handleNextTemplate = () => {
    setTemplateOffset((prev) => (prev + 1) % RESUME_TEMPLATES.length);
  };

  const handlePrevTemplate = () => {
    setTemplateOffset(
      (prev) => (prev - 1 + RESUME_TEMPLATES.length) % RESUME_TEMPLATES.length
    );
  };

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
    setAddedTerms([]);
    setHighlightedBullets([]);
    setHighlightedSkills([]);
  }, [resumeText, jdText, initialScore, results]);

  useEffect(() => {
    if (!isFullPreviewOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const measureDimensions = () => {
      if (fullStageRef.current) {
        setStageWidth(fullStageRef.current.clientWidth);
      } else if (typeof window !== 'undefined') {
        setStageWidth(window.innerWidth);
      }
      if (fullSheetMeasureRef.current) {
        setUnscaledSheetHeight(
          Math.max(A4_HEIGHT_PX, fullSheetMeasureRef.current.offsetHeight)
        );
      }
    };

    measureDimensions();
    const rafId = window.requestAnimationFrame(measureDimensions);

    const stageEl = fullStageRef.current;
    const sheetEl = fullSheetMeasureRef.current;
    let observer: ResizeObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measureDimensions);
      if (stageEl) observer.observe(stageEl);
      if (sheetEl) observer.observe(sheetEl);
    }

    window.addEventListener('resize', measureDimensions);

    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (event.key === 'Escape') {
        setIsFullPreviewOpen(false);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setPreviewZoom((z) => Math.min(130, z + 15));
      } else if (event.key === '-') {
        event.preventDefault();
        setPreviewZoom((z) => Math.max(70, z - 15));
      } else if (event.key === '0') {
        event.preventDefault();
        setPreviewZoom(100);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      observer?.disconnect();
      window.removeEventListener('resize', measureDimensions);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullPreviewOpen, selectedTemplate, draftText, targetRole]);

  const activeTemplate =
    RESUME_TEMPLATES.find((t) => t.id === selectedTemplate) ||
    RESUME_TEMPLATES[0];

  const structured = useMemo(
    () => parseResumeIntoSections(draftText, targetRole),
    [draftText, targetRole]
  );

  const buildFormattedDocumentHtml = () => {
    const isExecClassic = selectedTemplate === 'executive_classic';
    const isAtelierGold = selectedTemplate === 'atelier_gold';
    const isSplit = selectedTemplate === 'editorial_split';
    const isSwiss = selectedTemplate === 'swiss_grid';
    const isHarvard = selectedTemplate === 'harvard_academic';
    const isEmerald = selectedTemplate === 'emerald_ledger';
    const isBlueprint = selectedTemplate === 'technical_blueprint';
    const isRightRail = selectedTemplate === 'executive_right_rail';

    const renderSectionHeaderHtml = (title: string, idx: number) => {
      if (isSwiss) {
        return `<div style="background:#F4F1EA;border-left:3px solid #B45309;padding:3px 8px;font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#0f172a;margin-bottom:4px;">${escapeHtml(
          title
        )}</div>`;
      }
      if (isHarvard) {
        return `<div style="border-bottom:1px solid #0F172A;padding-bottom:2px;font-family:Georgia,serif;font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0F172A;margin-bottom:3px;">${escapeHtml(
          title
        )}</div>`;
      }
      if (isEmerald) {
        return `<div style="background:#ECFDF5;border-bottom:1.5px solid #065F46;padding:2px 6px;font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#064E3B;margin-bottom:4px;">${escapeHtml(
          title
        )}</div>`;
      }
      if (isBlueprint) {
        return `<div style="border-bottom:1px solid #CBD5E1;padding-bottom:2px;font-family:Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#1E293B;margin-bottom:3px;"><span style="color:#64748B;">0${
          idx + 1
        } / </span>${escapeHtml(title)}</div>`;
      }
      return `<div style="border-bottom:1px solid #E2DDD2;padding-bottom:2px;font-size:10.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#0f172a;margin-bottom:3px;">${escapeHtml(
        title
      )}</div>`;
    };

    const sectionsHtml = structured.sections
      .map(
        (sec, idx) => `
        <section style="margin-top:9px;">
          ${renderSectionHeaderHtml(sec.title, idx)}
          ${renderSectionBodyHtml(sec)}
        </section>
      `
      )
      .join('');

    const contactRowHtml =
      structured.contactItems.length > 0
        ? `<div style="display:flex;flex-wrap:wrap;justify-content:${
            isExecClassic ? 'center' : 'flex-start'
          };gap:16px;font-size:9.5px;font-family:${
            isBlueprint ? 'Consolas,monospace' : 'inherit'
          };color:${
            isAtelierGold ? '#E2E8F0' : '#334155'
          };margin-top:6px;">${structured.contactItems
            .map((item) => `<span>${escapeHtml(item)}</span>`)
            .join('')}</div>`
        : '';

    const skillItems =
      structured.sections.find((s) => s.title.includes('SKILL'))?.items.slice(0, 14) || [];

    if (isRightRail) {
      const sideSections = structured.sections.filter(
        (s) => s.title.includes('SKILL') || s.title === 'EDUCATION'
      );
      const mainSections = structured.sections.filter(
        (s) => !s.title.includes('SKILL') && s.title !== 'EDUCATION'
      );

      const pageHtml = `
        <div style="display:grid;grid-template-columns:68% 32%;min-height:100vh;">
          <div style="padding:22px 24px;background:#FDFCF9;">
            <header style="padding-bottom:8px;margin-bottom:8px;border-bottom:2px solid #0F172A;">
              <div style="font-family:Georgia,serif;font-size:21px;font-weight:800;letter-spacing:0.02em;text-transform:uppercase;color:#0F172A;line-height:1.15;">
                ${escapeHtml(structured.name)}
              </div>
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#B45309;margin-top:3px;">
                ${escapeHtml(structured.headline)}
              </div>
            </header>
            ${mainSections
              .map(
                (sec, idx) => `
              <section style="margin-top:9px;">
                ${renderSectionHeaderHtml(sec.title, idx)}
                ${renderSectionBodyHtml(sec)}
              </section>
            `
              )
              .join('')}
          </div>
          <div style="background:#F4F1EA;border-left:1px solid #E2DDD2;padding:22px 16px;">
            <div style="font-size:9.5px;font-weight:800;letter-spacing:0.1em;color:#0F172A;text-transform:uppercase;border-bottom:1px solid #CBD5E1;padding-bottom:2px;margin-bottom:6px;">
              Contact
            </div>
            ${structured.contactItems
              .map(
                (m) =>
                  `<div style="font-size:9.2px;color:#334155;margin-bottom:4px;line-height:1.35;word-break:break-word;">${escapeHtml(
                    m
                  )}</div>`
              )
              .join('')}
            ${sideSections
              .map(
                (sec) => `
              <div style="margin-top:14px;">
                <div style="font-size:9.5px;font-weight:800;letter-spacing:0.1em;color:#0F172A;text-transform:uppercase;border-bottom:1px solid #CBD5E1;padding-bottom:2px;margin-bottom:5px;">
                  ${escapeHtml(sec.title)}
                </div>
                ${sec.items
                  .map(
                    (line) =>
                      `<div style="font-size:9.2px;color:#1E293B;margin-bottom:3.5px;line-height:1.38;">${escapeHtml(
                        line
                      )}</div>`
                  )
                  .join('')}
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;

      return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(structured.name)} — Resume</title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      *, *::before, *::after { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      html, body { margin: 0; padding: 0; background: #FDFCF9; font-family: 'Segoe UI', Inter, Arial, sans-serif; color: #0F172A; }
    </style>
  </head>
  <body>${pageHtml}</body>
</html>`;
    }

    const headerStyle = isAtelierGold
      ? 'background:#0F1722;color:#FFFFFF;padding:16px 20px;margin-bottom:10px;border-bottom:3px solid #E2A84B;'
      : isExecClassic
        ? 'text-align:center;padding-bottom:10px;margin-bottom:8px;border-bottom:2px solid #0F172A;'
        : isHarvard
          ? 'padding-bottom:8px;margin-bottom:8px;border-bottom:1.5px solid #0F172A;'
          : isEmerald
            ? 'border-top:4px solid #0D2622;padding-top:10px;padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid #A7F3D0;'
            : isBlueprint
              ? 'background:#F8FAFC;border:1px solid #CBD5E1;padding:12px 14px;margin-bottom:8px;'
              : 'padding-bottom:8px;margin-bottom:8px;border-left:4px solid #B45309;padding-left:12px;';

    const nameFont =
      isExecClassic || isHarvard
        ? 'Georgia, serif'
        : "'Segoe UI', Inter, Arial, sans-serif";

    const headlineColor = isAtelierGold
      ? '#E2A84B'
      : isEmerald
        ? '#065F46'
        : isBlueprint
          ? '#334155'
          : '#B45309';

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
          <header style="${headerStyle}">
            <div style="font-family:${nameFont};font-size:22px;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;color:${
              isAtelierGold ? '#FFFFFF' : '#0F172A'
            };line-height:1.15;">
              ${escapeHtml(structured.name)}
            </div>
            <div style="font-size:11px;font-weight:700;font-family:${
              isBlueprint ? 'Consolas,monospace' : 'inherit'
            };letter-spacing:0.06em;text-transform:uppercase;color:${headlineColor};margin-top:3px;">
              ${escapeHtml(structured.headline)}
            </div>
            ${contactRowHtml}
          </header>
          ${sectionsHtml}
        </div>
      `;

    return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(structured.name)} — Resume</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 0;
      }
      *, *::before, *::after {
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
  </body>
</html>`;
  };

  const handleDownloadResumePdf = () => {
    const printWindow = window.open('', '_blank', 'width=850,height=1100');
    if (!printWindow) {
      window.print();
      return;
    }

    const htmlWithAutoPrint = buildFormattedDocumentHtml().replace(
      '</body>',
      `<script>
        window.onload = function () {
          setTimeout(function () {
            window.print();
          }, 150);
        };
      </script>
      </body>`
    );

    printWindow.document.write(htmlWithAutoPrint);
    printWindow.document.close();
  };

  useEffect(() => {
    if (!onRegisterPdfExporter) return;
    onRegisterPdfExporter(() => handleDownloadResumePdf);
    return () => onRegisterPdfExporter(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structured, selectedTemplate]);

  const scrollPreviewToNewBullet = () => {
    window.requestAnimationFrame(() => {
      const container = previewScrollRef.current;
      if (!container) return;
      const target = container.querySelector('[data-newly-added="true"]');
      if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const handleAddMissingSkill = (term: string, bullet: string) => {
    if (addedTerms.includes(term)) return;

    setDraftText((prev) => {
      const next = insertBulletIntoProperSection(prev, term, bullet);
      recalculateDraftFit(next);
      return next;
    });

    setAddedTerms((prev) => (prev.includes(term) ? prev : [...prev, term]));
    const normalizedBullet = bullet.trim().replace(/^[•\-*]\s*/, '').toLowerCase();
    setHighlightedBullets([normalizedBullet]);
    setHighlightedSkills([term.toLowerCase()]);
    scrollPreviewToNewBullet();

    window.setTimeout(() => {
      setHighlightedBullets([]);
      setHighlightedSkills([]);
    }, 1800);
  };

  const handleAddAllMissingSkills = () => {
    const pending = suggestedBullets.filter((item) => !addedTerms.includes(item.term));
    if (pending.length === 0) return;

    setDraftText((prev) => {
      let next = prev;
      for (const item of pending) {
        next = insertBulletIntoProperSection(next, item.term, item.bullet);
      }
      recalculateDraftFit(next);
      return next;
    });

    setAddedTerms((prev) => [
      ...prev,
      ...pending.map((p) => p.term).filter((t) => !prev.includes(t)),
    ]);
    setHighlightedBullets(
      pending.map((p) => p.bullet.trim().replace(/^[•\-*]\s*/, '').toLowerCase())
    );
    setHighlightedSkills(pending.map((p) => p.term.toLowerCase()));
    scrollPreviewToNewBullet();

    window.setTimeout(() => {
      setHighlightedBullets([]);
      setHighlightedSkills([]);
    }, 1800);
  };

  const handleResetDraft = () => {
    const reset = resumeText.trim();
    setDraftText(reset);
    setCopiedDraft(false);
    setAddedTerms([]);
    setHighlightedBullets([]);
    setHighlightedSkills([]);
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

  const handleDownloadFile = (
    extension: 'tex' | 'doc' | 'html' | 'md' | 'txt' | 'json'
  ) => {
    const safeSlug =
      structured.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'tailored-resume';

    let content = draftText;
    let mimeType = 'text/plain;charset=utf-8';

    if (extension === 'tex') {
      content = buildLatexSource(structured);
      mimeType = 'application/x-tex;charset=utf-8';
    } else if (extension === 'doc') {
      content = buildFormattedDocumentHtml();
      mimeType = 'application/msword;charset=utf-8';
    } else if (extension === 'html') {
      content = buildFormattedDocumentHtml();
      mimeType = 'text/html;charset=utf-8';
    } else if (extension === 'json') {
      content = JSON.stringify(
        {
          name: structured.name,
          headline: structured.headline,
          contact: structured.contactItems,
          template: selectedTemplate,
          fitScore: updatedScore,
          sections: structured.sections,
        },
        null,
        2
      );
      mimeType = 'application/json;charset=utf-8';
    } else if (extension === 'md') {
      const mdSections = structured.sections
        .map((s) => `## ${s.title}\n${s.items.join('\n')}`)
        .join('\n\n');
      content = `# ${structured.name}\n**${structured.headline}**\n${structured.contactItems.join(' | ')}\n\n${mdSections}`;
      mimeType = 'text/markdown;charset=utf-8';
    }

    const blob = new Blob([content], { type: mimeType });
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
  const allSuggestedAdded =
    suggestedBullets.length > 0 &&
    suggestedBullets.every((item) => addedTerms.includes(item.term));

  const isLineHighlighted = (line: string) => {
    if (highlightedBullets.length === 0) return false;
    const normalizedLine = line.trim().replace(/^[•\-*]\s*/, '').toLowerCase();
    return highlightedBullets.some((b) => normalizedLine.includes(b.slice(0, 40)));
  };

  const isSkillHighlighted = (skill: string) => {
    if (highlightedSkills.length === 0) return false;
    return highlightedSkills.includes(skill.trim().toLowerCase());
  };

  const renderSkillBlock = (items: string[], isFullModal: boolean) => {
    const hasCategories = items.some((s) => s.includes(':'));
    if (hasCategories) {
      return (
        <div
          className={`mt-1.5 space-y-1 text-slate-800 ${
            isFullModal ? 'text-[11px]' : 'text-[10px]'
          }`}
        >
          {items.map((line, idx) => {
            const colonIdx = line.indexOf(':');
            const skillHit = !isFullModal && isSkillHighlighted(line);
            if (colonIdx !== -1) {
              const cat = line.slice(0, colonIdx).trim();
              const rest = line.slice(colonIdx + 1).trim();
              return (
                <div
                  key={idx}
                  className={
                    skillHit
                      ? 'animate-proof-bullet animate-proof-highlight px-1 font-semibold text-amber-950'
                      : ''
                  }
                >
                  <strong className="font-semibold text-slate-900">{cat}:</strong>{' '}
                  {rest}
                </div>
              );
            }
            return <div key={idx}>{line}</div>;
          })}
        </div>
      );
    }

    return (
      <div
        className={`mt-1.5 grid gap-x-4 gap-y-1 text-slate-800 ${
          isFullModal
            ? 'grid-cols-3 text-[11px]'
            : 'grid-cols-2 text-[10px] sm:grid-cols-3'
        }`}
      >
        {items.map((skill, idx) => {
          const skillHit = !isFullModal && isSkillHighlighted(skill);
          return (
            <div
              key={idx}
              className={
                skillHit
                  ? 'animate-proof-bullet animate-proof-highlight px-1 font-semibold text-amber-950'
                  : ''
              }
            >
              • {skill}
            </div>
          );
        })}
      </div>
    );
  };

  const renderSectionHeadingBadge = (title: string, idx: number, isFullModal: boolean) => {
    if (selectedTemplate === 'swiss_grid') {
      return (
        <div
          className={`border-l-2 border-amber-700 bg-[#F4F1EA] px-2.5 py-1 font-extrabold tracking-widest text-slate-900 uppercase ${
            isFullModal ? 'text-[11px]' : 'text-[10px]'
          }`}
        >
          {title}
        </div>
      );
    }
    if (selectedTemplate === 'harvard_academic') {
      return (
        <div
          className={`font-editorial border-b border-slate-900 pb-0.5 font-bold tracking-wider text-slate-900 uppercase ${
            isFullModal ? 'text-[11.5px]' : 'text-[10.5px]'
          }`}
        >
          {title}
        </div>
      );
    }
    if (selectedTemplate === 'emerald_ledger') {
      return (
        <div
          className={`border-b border-emerald-800/40 bg-emerald-50/80 px-2 py-0.5 font-extrabold tracking-widest text-emerald-950 uppercase ${
            isFullModal ? 'text-[11px]' : 'text-[10px]'
          }`}
        >
          {title}
        </div>
      );
    }
    if (selectedTemplate === 'technical_blueprint') {
      return (
        <div
          className={`border-b border-slate-300 pb-0.5 font-mono font-bold tracking-wider text-slate-900 uppercase ${
            isFullModal ? 'text-[11px]' : 'text-[10px]'
          }`}
        >
          <span className="text-slate-400">0{idx + 1} / </span>
          {title}
        </div>
      );
    }
    return (
      <div
        className={`border-b border-[#E2DDD2] pb-0.5 font-extrabold tracking-widest text-slate-900 uppercase ${
          isFullModal ? 'text-[11.5px]' : 'text-[10.5px]'
        }`}
      >
        {title}
      </div>
    );
  };

  const renderA4SheetContent = (isFullModal: boolean) => {
    const skillItems =
      structured.sections.find((s) => s.title.includes('SKILL'))?.items.slice(0, 14) || [];

    if (selectedTemplate === 'editorial_split') {
      return (
        <div
          className={`grid grid-cols-12 ${
            isFullModal ? 'min-h-[1123px]' : 'min-h-full'
          }`}
        >
          <div
            className={`col-span-4 border-r-2 border-[#E2A84B] bg-[#0F1722] text-white ${
              isFullModal ? 'p-7' : 'p-3 sm:p-4'
            }`}
          >
            <div
              className={`font-editorial font-bold tracking-wide text-white ${
                isFullModal ? 'text-xl leading-snug' : 'text-xs sm:text-sm'
              }`}
            >
              {structured.name}
            </div>
            <div
              className={`mt-1.5 font-bold tracking-wider text-[#E2A84B] uppercase ${
                isFullModal ? 'text-[11px]' : 'text-[9px] sm:text-[10px]'
              }`}
            >
              {structured.headline}
            </div>
            <div
              className={`mt-3.5 space-y-1.5 border-t border-[#263345] pt-3 break-words text-slate-300 ${
                isFullModal ? 'text-[11px]' : 'text-[9px] sm:text-[10px]'
              }`}
            >
              {structured.contactItems.map((m, idx) => (
                <div key={idx}>{m}</div>
              ))}
            </div>
            {isFullModal && skillItems.length > 0 && (
              <div className="mt-5 border-t border-[#263345] pt-4">
                <div className="mb-2 text-[10px] font-extrabold tracking-widest text-[#E2A84B] uppercase">
                  Core Stack
                </div>
                <div className="space-y-1 text-[11px] text-slate-200">
                  {skillItems.map((s, idx) => (
                    <div key={idx}>• {s}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div
            className={`col-span-8 space-y-3 ${
              isFullModal ? 'p-8' : 'p-3 sm:p-4'
            }`}
          >
            {structured.sections.map((sec, idx) => (
              <div key={sec.title}>
                {renderSectionHeadingBadge(sec.title, idx, isFullModal)}
                {sec.title.includes('SKILL') ? (
                  renderSkillBlock(sec.items, isFullModal)
                ) : (
                  <div
                    className={`mt-1.5 space-y-1.5 text-slate-800 ${
                      isFullModal ? 'text-[11.5px] leading-relaxed' : 'text-[10.5px] leading-snug'
                    }`}
                  >
                    {sec.items.map((line, i) => {
                      const isBoldHead = isProjectOrRoleHeader(line);
                      const isHighlighted = !isFullModal && isLineHighlighted(line);
                      return (
                        <p
                          key={i}
                          data-newly-added={isHighlighted ? 'true' : undefined}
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
      );
    }

    if (selectedTemplate === 'executive_right_rail') {
      const sideSections = structured.sections.filter(
        (s) => s.title.includes('SKILL') || s.title === 'EDUCATION'
      );
      const mainSections = structured.sections.filter(
        (s) => !s.title.includes('SKILL') && s.title !== 'EDUCATION'
      );

      return (
        <div
          className={`grid grid-cols-12 ${
            isFullModal ? 'min-h-[1123px]' : 'min-h-full'
          }`}
        >
          <div
            className={`col-span-8 space-y-3 ${
              isFullModal ? 'p-8' : 'p-3.5 sm:p-5'
            }`}
          >
            <div className="border-b-2 border-slate-900 pb-2.5">
              <div
                className={`font-editorial font-extrabold tracking-wide text-slate-900 uppercase ${
                  isFullModal ? 'text-2xl' : 'text-base sm:text-lg'
                }`}
              >
                {structured.name}
              </div>
              <div className="mt-1 text-xs font-bold tracking-wider text-amber-800 uppercase">
                {structured.headline}
              </div>
            </div>

            {mainSections.map((sec, idx) => (
              <div key={sec.title}>
                {renderSectionHeadingBadge(sec.title, idx, isFullModal)}
                <div
                  className={`mt-1.5 space-y-1.5 text-slate-800 ${
                    isFullModal ? 'text-[11.5px] leading-relaxed' : 'text-[10.5px] leading-snug'
                  }`}
                >
                  {sec.items.map((line, i) => {
                    const isBoldHead = isProjectOrRoleHeader(line);
                    const isHighlighted = !isFullModal && isLineHighlighted(line);
                    return (
                      <p
                        key={i}
                        data-newly-added={isHighlighted ? 'true' : undefined}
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
              </div>
            ))}
          </div>

          <div
            className={`col-span-4 space-y-4 border-l border-[#E2DDD2] bg-[#F4F1EA] text-slate-800 ${
              isFullModal ? 'p-6' : 'p-3 sm:p-4'
            }`}
          >
            <div>
              <div className="border-b border-slate-300 pb-0.5 text-[10px] font-extrabold tracking-widest text-slate-900 uppercase">
                Contact
              </div>
              <div
                className={`mt-1.5 space-y-1 break-words text-slate-700 ${
                  isFullModal ? 'text-[11px]' : 'text-[9.5px]'
                }`}
              >
                {structured.contactItems.map((m, idx) => (
                  <div key={idx}>{m}</div>
                ))}
              </div>
            </div>

            {sideSections.map((sec) => (
              <div key={sec.title}>
                <div className="border-b border-slate-300 pb-0.5 text-[10px] font-extrabold tracking-widest text-slate-900 uppercase">
                  {sec.title}
                </div>
                <div
                  className={`mt-1.5 space-y-1.5 text-slate-800 ${
                    isFullModal ? 'text-[11px] leading-snug' : 'text-[9.5px] leading-snug'
                  }`}
                >
                  {sec.items.map((line, i) => {
                    const skillHit = !isFullModal && isSkillHighlighted(line);
                    return (
                      <div
                        key={i}
                        className={
                          skillHit
                            ? 'animate-proof-bullet animate-proof-highlight px-1 font-semibold text-amber-950'
                            : ''
                        }
                      >
                        {line}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    const headerWrapperClass =
      selectedTemplate === 'atelier_gold'
        ? 'mb-4 border-b-2 border-[#E2A84B] bg-[#0F1722] p-5 text-white'
        : selectedTemplate === 'executive_classic'
          ? 'mb-4 border-b-2 border-slate-900 pb-3.5 text-center'
          : selectedTemplate === 'harvard_academic'
            ? 'mb-4 border-b border-slate-900 pb-3 text-left'
            : selectedTemplate === 'emerald_ledger'
              ? 'mb-4 border-t-4 border-[#0D2622] border-b border-emerald-200 pt-3 pb-3'
              : selectedTemplate === 'technical_blueprint'
                ? 'mb-4 border border-slate-300 bg-slate-50/90 p-4'
                : 'mb-4 border-l-4 border-amber-700 pl-3.5';

    const nameClass =
      selectedTemplate === 'executive_classic' || selectedTemplate === 'harvard_academic'
        ? 'font-editorial'
        : '';

    const headlineColorClass =
      selectedTemplate === 'atelier_gold'
        ? 'text-[#E2A84B]'
        : selectedTemplate === 'emerald_ledger'
          ? 'text-emerald-800'
          : selectedTemplate === 'technical_blueprint'
            ? 'font-mono text-slate-700'
            : 'text-amber-800';

    return (
      <div className={isFullModal ? 'p-10' : 'p-4 sm:p-6'}>
        <div className={headerWrapperClass}>
          <div
            className={`font-extrabold tracking-wide uppercase ${
              isFullModal ? 'text-2xl' : 'text-lg sm:text-xl'
            } ${nameClass}`}
          >
            {structured.name}
          </div>
          <div
            className={`mt-1 text-xs font-bold tracking-wider uppercase ${headlineColorClass}`}
          >
            {structured.headline}
          </div>
          <div
            className={`mt-2 flex flex-wrap gap-4 ${
              isFullModal ? 'text-[11px]' : 'text-[10px]'
            } ${
              selectedTemplate === 'executive_classic' ? 'justify-center' : ''
            } ${
              selectedTemplate === 'atelier_gold'
                ? 'text-slate-300'
                : selectedTemplate === 'technical_blueprint'
                  ? 'font-mono text-slate-600'
                  : 'text-slate-700'
            }`}
          >
            {structured.contactItems.map((m, idx) => (
              <span key={idx}>{m}</span>
            ))}
          </div>
        </div>

        <div className={isFullModal ? 'space-y-4' : 'space-y-3'}>
          {structured.sections.map((sec, idx) => (
            <div key={sec.title}>
              {renderSectionHeadingBadge(sec.title, idx, isFullModal)}
              {sec.title.includes('SKILL') ? (
                renderSkillBlock(sec.items, isFullModal)
              ) : (
                <div
                  className={`mt-1.5 space-y-1.5 text-slate-800 ${
                    isFullModal ? 'text-[11.5px] leading-relaxed' : 'text-[10.5px] leading-snug'
                  }`}
                >
                  {sec.items.map((line, i) => {
                    const isBoldHead = isProjectOrRoleHeader(line);
                    const isHighlighted = !isFullModal && isLineHighlighted(line);
                    return (
                      <p
                        key={i}
                        data-newly-added={isHighlighted ? 'true' : undefined}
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
    );
  };

  const horizontalStagePadding = stageWidth < 640 ? 32 : 96;
  const fitToViewportScale = Math.min(
    1,
    Math.max(0.32, (stageWidth - horizontalStagePadding) / A4_WIDTH_PX)
  );
  const effectiveScale = Number((fitToViewportScale * (previewZoom / 100)).toFixed(4));
  const scaledOuterWidth = Math.round(A4_WIDTH_PX * effectiveScale);
  const scaledOuterHeight = Math.round(unscaledSheetHeight * effectiveScale);
  const pageFillPercent = Math.round((unscaledSheetHeight / A4_HEIGHT_PX) * 100);
  const fitsSingleA4Page = unscaledSheetHeight <= A4_HEIGHT_PX + 12;

  return (
    <section
      aria-labelledby="builder-heading"
      className="space-y-6 border border-[#263345] bg-[#131C26] p-4 sm:p-6"
    >
      {/* Header & Live Score Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#263345] pb-5 lg:flex-row lg:items-start">
        <div>
          <h2
            id="builder-heading"
            className="font-editorial text-2xl font-normal text-[#F3F4F6]"
          >
            Typeset and export one-page resume
          </h2>
          <p className="mt-1 max-w-[56ch] text-xs leading-relaxed text-[#94A3B8]">
            Insert missing requirement bullets into your experience &amp; projects, switch between eight executive templates, and export in PDF, LaTeX, Word, or plain text.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {(
            [
              { ext: 'tex', label: '.tex (LaTeX)' },
              { ext: 'doc', label: '.doc' },
              { ext: 'html', label: '.html' },
              { ext: 'md', label: '.md' },
              { ext: 'txt', label: '.txt' },
              { ext: 'json', label: '.json' },
            ] as const
          ).map((fmt) => (
            <button
              key={fmt.ext}
              type="button"
              onClick={() => handleDownloadFile(fmt.ext)}
              className="inline-flex items-center gap-1 border border-[#263345] bg-[#0F1722] px-2.5 py-2 text-xs font-medium text-[#94A3B8] transition-[transform,border-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:text-[#F3F4F6] active:scale-[0.985]"
            >
              <Download className="h-3 w-3" />
              {fmt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Single-Row Carousel of 8 Executive Templates with Arrow Controls */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#F3F4F6]">
              <LayoutTemplate className="h-4 w-4 text-[#E2A84B]" />
              Select resume template (8 styles)
            </span>
            <span className="tabular-metrics border border-[#263345] bg-[#0F1722] px-2 py-0.5 text-[11px] text-[#94A3B8]">
              {templateOffset + 1} of {RESUME_TEMPLATES.length}
            </span>
          </div>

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

        <div className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={handlePrevTemplate}
            aria-label="Previous resume template"
            title="Previous template"
            className="flex shrink-0 items-center justify-center border border-[#263345] bg-[#0F1722] px-2 text-[#94A3B8] transition-[transform,border-color,color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#1A2533] hover:text-[#E2A84B] active:scale-[0.97]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {visibleTemplates.map((tpl) => {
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
                    ) : tpl.id === 'harvard_academic' ? (
                      <div className="space-y-1.5 p-2">
                        <div className="border-b border-slate-900 pb-1">
                          <div className="font-editorial text-[10px] font-bold text-slate-900">
                            {tpl.name}
                          </div>
                        </div>
                        <div className="border-b border-slate-400 pb-0.5">
                          <div className="h-1 w-14 bg-slate-800" />
                        </div>
                        <div className="h-1.5 w-full bg-slate-300" />
                        <div className="h-1.5 w-5/6 bg-slate-300" />
                      </div>
                    ) : tpl.id === 'emerald_ledger' ? (
                      <div className="border-t-4 border-[#0D2622] p-2">
                        <div className="text-[10px] font-bold text-[#0D2622]">{tpl.name}</div>
                        <div className="mt-1 bg-emerald-50 px-1.5 py-0.5">
                          <div className="h-1 w-12 bg-emerald-800" />
                        </div>
                        <div className="mt-1.5 space-y-1">
                          <div className="h-1.5 w-full bg-slate-300" />
                          <div className="h-1.5 w-4/5 bg-slate-300" />
                        </div>
                      </div>
                    ) : tpl.id === 'technical_blueprint' ? (
                      <div className="space-y-1.5 p-2">
                        <div className="border border-slate-300 bg-slate-100 px-1.5 py-1">
                          <div className="font-mono text-[9.5px] font-bold text-slate-900">
                            {tpl.name}
                          </div>
                        </div>
                        <div className="font-mono text-[8px] font-bold text-slate-500">
                          01 / STACK
                        </div>
                        <div className="h-1.5 w-full bg-slate-300" />
                        <div className="h-1.5 w-5/6 bg-slate-300" />
                      </div>
                    ) : tpl.id === 'executive_right_rail' ? (
                      <div className="grid grid-cols-3">
                        <div className="col-span-2 space-y-1.5 p-2">
                          <div className="h-2 w-12 bg-slate-900" />
                          <div className="h-1.5 w-full bg-slate-300" />
                          <div className="h-1.5 w-5/6 bg-slate-300" />
                          <div className="h-1.5 w-full bg-slate-300" />
                        </div>
                        <div className="col-span-1 space-y-1.5 border-l border-[#E2DDD2] bg-[#F4F1EA] p-2">
                          <div className="h-1.5 w-8 bg-slate-800" />
                          <div className="h-1 w-9 bg-slate-400" />
                          <div className="h-1 w-7 bg-slate-400" />
                          <div className="h-1 w-8 bg-slate-400" />
                        </div>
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

          <button
            type="button"
            onClick={handleNextTemplate}
            aria-label="Next resume template"
            title="Next template"
            className="flex shrink-0 items-center justify-center border border-[#263345] bg-[#0F1722] px-2.5 text-[#E2A84B] transition-[transform,border-color,color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#1A2533] active:scale-[0.97]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Suggested Evidence Bullets for Missing Keywords */}
      {suggestedBullets.length > 0 && (
        <div className="border border-[#263345] bg-[#0F1722] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[#F3F4F6]">
                Suggested evidence bullets for missing requirements
              </span>
              <span className="ml-2 hidden text-xs text-[#94A3B8] sm:inline">
                • Places skills in Technical Skills &amp; bullets inside Experience / Projects
              </span>
            </div>

            <button
              type="button"
              disabled={allSuggestedAdded}
              onClick={handleAddAllMissingSkills}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] ${
                allSuggestedAdded
                  ? 'cursor-default bg-[#34D399] text-[#0B1117]'
                  : 'bg-[#E2A84B] text-[#0B1117] hover:bg-[#F0B95E] active:scale-[0.985]'
              }`}
            >
              {allSuggestedAdded ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>All bullets added</span>
                </>
              ) : (
                <>
                  <ListPlus className="h-3.5 w-3.5" />
                  <span>Add all bullets</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {suggestedBullets.map((item) => {
              const isAdded = addedTerms.includes(item.term);
              return (
                <div
                  key={item.term}
                  className="flex items-start justify-between gap-3 border border-[#263345] bg-[#131C26] p-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <span
                      className={`inline-block border px-2 py-0.5 font-medium ${
                        isAdded
                          ? 'border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]'
                          : 'border-[#FB7185]/35 bg-[#FB7185]/10 text-[#FB7185]'
                      }`}
                    >
                      {isAdded ? `Verified: ${item.term}` : `Missing: ${item.term}`}
                    </span>
                    <p className="leading-relaxed text-[#94A3B8]">{item.bullet}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isAdded}
                    onClick={() => handleAddMissingSkill(item.term, item.bullet)}
                    className={`inline-flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-xs font-semibold transition-[transform,background-color,border-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] ${
                      isAdded
                        ? 'cursor-default bg-[#34D399] text-[#0B1117]'
                        : 'bg-[#E2A84B] text-[#0B1117] hover:bg-[#F0B95E] active:scale-[0.985]'
                    }`}
                  >
                    {isAdded ? (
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
        <div className="min-w-0 space-y-3 lg:col-span-5">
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
              className="w-full border border-[#263345] bg-[#0B1117] px-3 py-2 text-base font-medium text-[#F3F4F6] focus:border-[#E2A84B] focus:outline-none sm:text-xs"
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
              className="w-full border border-[#263345] bg-[#0B1117] p-3.5 text-base leading-relaxed text-[#F3F4F6] focus:border-[#E2A84B] focus:outline-none sm:text-xs"
            />
          </div>
        </div>

        {/* Live Formatted Archival Ivory Print Sheet */}
        <div className="flex min-w-0 flex-col justify-between space-y-3 lg:col-span-7">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
              <span>Live sheet preview ({activeTemplate.name})</span>
              <div className="flex items-center gap-2.5">
                <span className="tabular-metrics font-semibold text-[#E2A84B]">
                  A4 portrait • Fit {updatedScore}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewZoom(100);
                    setIsFullPreviewOpen(true);
                  }}
                  className="inline-flex items-center gap-1 border border-[#E2A84B]/50 bg-[#1A2533] px-2.5 py-1 text-[11px] font-semibold text-[#E2A84B] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#E2A84B] hover:text-[#0B1117] active:scale-[0.985]"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>Full preview</span>
                </button>
              </div>
            </div>

            <div
              ref={previewScrollRef}
              onClick={() => {
                setPreviewZoom(100);
                setIsFullPreviewOpen(true);
              }}
              title="Click to inspect full A4 page preview"
              className="group relative h-[380px] cursor-zoom-in overflow-y-auto border border-[#E2DDD2] bg-[#FDFCF9] text-slate-900 shadow-2xl sm:h-[440px]"
            >
              {renderA4SheetContent(false)}
            </div>
          </div>

          {/* Dedicated PDF & All-Format Export Footer Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border border-[#263345] bg-[#0F1722] px-4 py-2.5">
            <span className="text-xs text-[#94A3B8]">
              Export{' '}
              <strong className="font-semibold text-[#F3F4F6]">
                {activeTemplate.name}
              </strong>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPreviewZoom(100);
                  setIsFullPreviewOpen(true);
                }}
                className="inline-flex items-center gap-1 border border-[#263345] bg-[#131C26] px-2.5 py-1.5 text-xs font-medium text-[#F3F4F6] transition-colors hover:border-[#E2A84B]"
              >
                <Eye className="h-3 w-3 text-[#E2A84B]" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile('tex')}
                className="inline-flex items-center gap-1 border border-[#263345] bg-[#131C26] px-2.5 py-1.5 text-xs font-medium text-[#F3F4F6] transition-colors hover:border-[#E2A84B]"
              >
                <Download className="h-3 w-3 text-[#E2A84B]" />
                LaTeX (.tex)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile('doc')}
                className="inline-flex items-center gap-1 border border-[#263345] bg-[#131C26] px-2.5 py-1.5 text-xs font-medium text-[#F3F4F6] transition-colors hover:border-[#E2A84B]"
              >
                <Download className="h-3 w-3 text-[#E2A84B]" />
                Word (.doc)
              </button>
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
      </div>

      {/* Full-Screen Centered A4 Sheet Inspector Modal via Portal */}
      {isFullPreviewOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full A4 resume preview"
            onClick={() => setIsFullPreviewOpen(false)}
            className="fixed inset-0 z-[9999] flex flex-col bg-[#0B1117]/95 backdrop-blur-xs"
          >
            {/* Pinned Top Toolbar with Prominent Close Button */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="shrink-0 border-b border-[#263345] bg-[#0F1722] px-3 py-2.5 sm:px-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-editorial text-base font-normal text-[#F3F4F6] sm:text-lg">
                    A4 sheet preview
                  </span>

                  <span className="tabular-metrics border border-[#E2A84B]/40 bg-[#E2A84B]/10 px-2 py-0.5 text-[11px] font-semibold text-[#E2A84B]">
                    Fit {updatedScore}%
                  </span>

                  {fitsSingleA4Page ? (
                    <span className="tabular-metrics hidden items-center gap-1 border border-[#34D399]/35 bg-[#34D399]/10 px-2 py-0.5 text-[11px] font-medium text-[#34D399] sm:inline-flex">
                      <CheckCircle2 className="h-3 w-3" />
                      Fits 1 A4 page ({Math.min(100, pageFillPercent)}%)
                    </span>
                  ) : (
                    <span className="tabular-metrics hidden items-center gap-1 border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-2 py-0.5 text-[11px] font-medium text-[#FBBF24] sm:inline-flex">
                      <AlertTriangle className="h-3 w-3" />
                      Overflow ({pageFillPercent}% of 1 page)
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <div className="hidden items-center border border-[#263345] bg-[#131C26] sm:flex">
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.max(70, z - 15))}
                      aria-label="Zoom out"
                      title="Zoom out (-)"
                      className="p-1.5 text-[#94A3B8] transition-colors hover:text-[#F3F4F6]"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(100)}
                      title="Reset zoom to fit (0)"
                      className="tabular-metrics px-2 text-xs font-medium text-[#F3F4F6] hover:text-[#E2A84B]"
                    >
                      {previewZoom === 100 ? 'Fit' : `${previewZoom}%`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.min(130, z + 15))}
                      aria-label="Zoom in"
                      title="Zoom in (+)"
                      className="p-1.5 text-[#94A3B8] transition-colors hover:text-[#F3F4F6]"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadResumePdf}
                    className="inline-flex items-center gap-1.5 bg-[#E2A84B] px-3 py-1.5 text-xs font-semibold text-[#0B1117] transition-colors hover:bg-[#F0B95E]"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsFullPreviewOpen(false)}
                    aria-label="Close full preview"
                    className="inline-flex items-center gap-1.5 border border-[#FB7185]/60 bg-[#FB7185]/15 px-3 py-1.5 text-xs font-semibold text-[#FDA4AF] transition-colors hover:bg-[#FB7185] hover:text-[#0B1117]"
                  >
                    <X className="h-4 w-4" />
                    <span>Close</span>
                  </button>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#263345]/70 pt-2">
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {RESUME_TEMPLATES.map((tpl) => {
                    const isSelected = tpl.id === selectedTemplate;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setSelectedTemplate(tpl.id)}
                        className={`shrink-0 px-2.5 py-1 text-[11px] transition-colors ${
                          isSelected
                            ? 'bg-[#E2A84B] font-semibold text-[#0B1117]'
                            : 'border border-[#263345] bg-[#131C26] text-[#94A3B8] hover:text-[#F3F4F6]'
                        }`}
                      >
                        {tpl.name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center border border-[#263345] bg-[#131C26] sm:hidden">
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.max(70, z - 15))}
                      aria-label="Zoom out"
                      className="p-1 text-[#94A3B8]"
                    >
                      <ZoomOut className="h-3 w-3" />
                    </button>
                    <span className="tabular-metrics px-1.5 text-[11px] text-[#F3F4F6]">
                      {previewZoom === 100 ? 'Fit' : `${previewZoom}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom((z) => Math.min(130, z + 15))}
                      aria-label="Zoom in"
                      className="p-1 text-[#94A3B8]"
                    >
                      <ZoomIn className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="hidden text-[11px] text-[#94A3B8] lg:inline">
                    Esc to close • + / - to zoom
                  </span>
                </div>
              </div>
            </div>

            <div
              ref={fullStageRef}
              onClick={() => setIsFullPreviewOpen(false)}
              className="flex-1 overflow-auto p-4 sm:p-8"
            >
              <div className="flex min-h-full min-w-full items-start justify-center">
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: `${scaledOuterWidth}px`,
                    height: `${scaledOuterHeight}px`,
                  }}
                  className="animate-atelier-in relative shrink-0 shadow-2xl"
                >
                  <div
                    ref={fullSheetMeasureRef}
                    style={{
                      width: `${A4_WIDTH_PX}px`,
                      minHeight: `${A4_HEIGHT_PX}px`,
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: 'top left',
                    }}
                    className="relative border border-[#E2DDD2] bg-[#FDFCF9] text-slate-900"
                  >
                    {renderA4SheetContent(true)}

                    {!fitsSingleA4Page && (
                      <div
                        style={{ top: `${A4_HEIGHT_PX}px` }}
                        className="pointer-events-none absolute right-0 left-0 flex items-center justify-center border-t-2 border-dashed border-amber-600/80"
                      >
                        <span className="-mt-2.5 bg-amber-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-900 uppercase">
                          Page 1 A4 boundary (210 × 297 mm)
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}