'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Briefcase,
  Sparkles,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Search,
  ChevronDown,
  Check,
  X,
} from 'lucide-react';
import { ROLE_PRESETS } from '@/lib/sampleData';
import { ALL_ROLE_PRESETS, type ExtendedRolePreset } from '@/data/allRolePresets';

interface InputWorkspaceProps {
  resumeText: string;
  resumeFileName?: string;
  resumeWarning?: string;
  jdText: string;
  selectedPresetId: string;
  onResumeChange: (text: string, fileName?: string, warning?: string) => void;
  onJdChange: (text: string) => void;
  onSelectPreset: (presetId: string) => void;
  onClearAll: () => void;
  onAnalyze: () => void;
}

function parseLatexToPlainText(rawTex: string): string {
  let tex = rawTex
    .replace(/%.*$/gm, '')
    .replace(/\\documentclass(\[[^\]]*\])?\{[^}]*\}/g, '')
    .replace(/\\usepackage(\[[^\]]*\])?\{[^}]*\}/g, '')
    .replace(/\\begin\{document\}/g, '')
    .replace(/\\end\{document\}/g, '')
    .replace(/\\section\*?\{([^}]*)\}/g, '\n\n$1\n')
    .replace(/\\subsection\*?\{([^}]*)\}/g, '\n$1\n')
    .replace(/\\href\{[^}]*\}\{([^}]*)\}/g, '$1')
    .replace(/\\url\{([^}]*)\}/g, '$1')
    .replace(/\\(?:textbf|textit|emph|underline|textsc|large|Large|LARGE|huge|Huge)\{([^}]*)\}/g, '$1')
    .replace(/\\item\b/g, '\n• ')
    .replace(/\\\\/g, '\n')
    .replace(/\\begin\{[^}]*\}(\[[^\]]*\])?/g, '\n')
    .replace(/\\end\{[^}]*\}/g, '\n')
    .replace(/\\([&%$#_{}])/g, '$1')
    .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?(\{[^}]*\})?/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!tex) {
    tex = rawTex.trim();
  }
  return tex;
}

function parseRtfToPlainText(rawRtf: string): string {
  return rawRtf
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|header|footer)[\s\S]*?\}/g, ' ')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\line/g, '\n')
    .replace(/\\tab/g, ' ')
    .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseHtmlToPlainText(rawHtml: string): string {
  if (typeof window === 'undefined') return rawHtml;
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  doc.querySelectorAll('script, style').forEach((el) => el.remove());
  return (doc.body?.innerText || doc.body?.textContent || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseJsonToPlainText(rawJson: string): string {
  try {
    const data = JSON.parse(rawJson) as Record<string, unknown>;
    const lines: string[] = [];

    const visit = (node: unknown, depth = 0) => {
      if (node === null || node === undefined) return;
      if (typeof node === 'string' || typeof node === 'number' || typeof node === 'boolean') {
        lines.push(String(node));
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((item) => visit(item, depth + 1));
        return;
      }
      if (typeof node === 'object') {
        for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
          if (depth === 0) {
            lines.push(`\n${key.toUpperCase()}`);
          }
          visit(val, depth + 1);
        }
      }
    };

    visit(data);
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return rawJson.trim();
  }
}

async function extractTextFromDocx(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let offset = 0;

  while (offset + 30 < bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const compression = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const fileNameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameBytes = bytes.slice(offset + 30, offset + 30 + fileNameLen);
    const entryName = new TextDecoder().decode(nameBytes);
    const dataStart = offset + 30 + fileNameLen + extraLen;
    const dataEnd = dataStart + compressedSize;

    if (entryName === 'word/document.xml' && dataEnd <= bytes.length) {
      const slice = bytes.slice(dataStart, dataEnd);
      let xmlText = '';
      if (compression === 0) {
        xmlText = new TextDecoder().decode(slice);
      } else if (compression === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        void writer.write(slice);
        void writer.close();
        const decompressedBuffer = await new Response(ds.readable).arrayBuffer();
        xmlText = new TextDecoder().decode(decompressedBuffer);
      }

      if (xmlText) {
        const xmlDoc = new DOMParser().parseFromString(xmlText, 'application/xml');
        const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
        const textLines = paragraphs
          .map((p) =>
            Array.from(p.getElementsByTagName('w:t'))
              .map((t) => t.textContent || '')
              .join('')
              .trim()
          )
          .filter(Boolean);
        return textLines.join('\n');
      }
    }

    if (compressedSize === 0) break;
    offset = dataEnd;
  }

  return '';
}

async function extractTextFromUploadedFile(
  file: File
): Promise<{ text: string; warning?: string }> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.pdf')) {
    try {
      const pdfjs = await import('pdfjs-dist');
      if (pdfjs.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
      }
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buffer }).promise;
      const pages: string[] = [];
      for (let i = 1; i <= pdf.numPages; i += 1) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const strings = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .filter(Boolean);
        pages.push(strings.join(' '));
      }
      const extracted = pages.join('\n\n').trim();
      if (!extracted) {
        return {
          text: '',
          warning:
            'No selectable text was found in this PDF (it may be scanned). Paste your resume text directly below.',
        };
      }
      return { text: extracted };
    } catch {
      return {
        text: '',
        warning:
          'Could not parse PDF automatically in browser. Paste your resume text directly below or upload a .tex, .docx, .txt, or .md file.',
      };
    }
  }

  if (lower.endsWith('.docx')) {
    try {
      const buffer = await file.arrayBuffer();
      const extracted = await extractTextFromDocx(buffer);
      if (!extracted) {
        return {
          text: '',
          warning:
            'Could not extract text from this .docx file. Save as .pdf, .tex, or .txt, or paste your resume text below.',
        };
      }
      return { text: extracted };
    } catch {
      return {
        text: '',
        warning:
          'Could not read .docx archive in browser. Paste your resume text directly below.',
      };
    }
  }

  if (lower.endsWith('.tex') || lower.endsWith('.latex')) {
    const raw = await file.text();
    return { text: parseLatexToPlainText(raw) };
  }

  if (lower.endsWith('.rtf')) {
    const raw = await file.text();
    return { text: parseRtfToPlainText(raw) };
  }

  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    const raw = await file.text();
    return { text: parseHtmlToPlainText(raw) };
  }

  if (lower.endsWith('.json')) {
    const raw = await file.text();
    return { text: parseJsonToPlainText(raw) };
  }

  const plain = await file.text();
  return { text: plain };
}

export function InputWorkspace({
  resumeText,
  resumeFileName,
  resumeWarning,
  jdText,
  selectedPresetId,
  onResumeChange,
  onJdChange,
  onSelectPreset,
  onClearAll,
  onAnalyze,
}: InputWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const roleDropdownRef = useRef<HTMLDivElement | null>(null);
  const roleSearchInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [roleSearchQuery, setRoleSearchQuery] = useState('');

  const combinedRoles = useMemo<ExtendedRolePreset[]>(() => {
    const seen = new Set<string>();
    const list: ExtendedRolePreset[] = [];

    for (const p of ROLE_PRESETS) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        list.push({
          id: p.id,
          label: p.label,
          category: 'Featured Roles',
          jdSample: p.jdSample,
        });
      }
    }

    for (const ext of ALL_ROLE_PRESETS) {
      if (!seen.has(ext.id)) {
        seen.add(ext.id);
        list.push(ext);
      }
    }

    return list;
  }, []);

  const filteredRoles = useMemo(() => {
    const q = roleSearchQuery.trim().toLowerCase();
    if (!q) return combinedRoles;
    return combinedRoles.filter(
      (role) =>
        role.label.toLowerCase().includes(q) ||
        role.category.toLowerCase().includes(q) ||
        role.jdSample.toLowerCase().includes(q)
    );
  }, [combinedRoles, roleSearchQuery]);

  const activeRoleLabel = useMemo(() => {
    if (selectedPresetId === 'custom') return 'Custom job description';
    const found = combinedRoles.find((r) => r.id === selectedPresetId);
    return found ? found.label : 'Custom job description';
  }, [selectedPresetId, combinedRoles]);

  useEffect(() => {
    if (!isRoleMenuOpen) return;

    window.requestAnimationFrame(() => {
      roleSearchInputRef.current?.focus();
    });

    const handleClickOutside = (event: MouseEvent) => {
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(event.target as Node)
      ) {
        setIsRoleMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsRoleMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isRoleMenuOpen]);

  const handleFile = async (file: File) => {
    setIsParsingFile(true);
    const { text, warning } = await extractTextFromUploadedFile(file);
    setIsParsingFile(false);
    onResumeChange(text, file.name, warning);
  };

  const resumeWords = resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0;
  const jdWords = jdText.trim() ? jdText.trim().split(/\s+/).length : 0;
  const canAnalyze = resumeText.trim().length >= 20 && jdText.trim().length >= 20;

  return (
    <div className="space-y-5 p-4 sm:p-6">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#263345] pb-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div>
          <h2 className="font-editorial text-xl font-normal text-[#F3F4F6]">
            Source documents
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Upload or paste your resume alongside any target job description.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          {/* Searchable Role Selector Dropdown */}
          <div ref={roleDropdownRef} className="relative flex-1 sm:w-72 sm:flex-initial">
            <button
              type="button"
              aria-expanded={isRoleMenuOpen}
              aria-haspopup="listbox"
              onClick={() => setIsRoleMenuOpen((prev) => !prev)}
              className="flex w-full items-center justify-between gap-2 border border-[#263345] bg-[#0F1722] px-3 py-2 text-left text-xs font-medium text-[#F3F4F6] transition-colors duration-[var(--duration-fast)] hover:border-[#E2A84B]/60 focus:border-[#E2A84B] focus:outline-none"
            >
              <span className="truncate">{activeRoleLabel}</span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="tabular-metrics bg-[#1A2533] px-1.5 py-0.5 text-[10px] text-[#E2A84B]">
                  {combinedRoles.length} roles
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#94A3B8] transition-transform duration-[var(--duration-fast)] ${
                    isRoleMenuOpen ? 'rotate-180 text-[#E2A84B]' : ''
                  }`}
                />
              </span>
            </button>

            {isRoleMenuOpen && (
              <div className="animate-atelier-in absolute right-0 z-30 mt-1.5 w-[min(23rem,calc(100vw-2rem))] border border-[#263345] bg-[#0F1722] shadow-2xl">
                {/* Search Bar Inside Role Selector */}
                <div className="border-b border-[#263345] p-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#E2A84B]" />
                    <input
                      ref={roleSearchInputRef}
                      type="text"
                      value={roleSearchQuery}
                      onChange={(e) => setRoleSearchQuery(e.target.value)}
                      placeholder="Search all roles, skills, or domains..."
                      aria-label="Search job roles"
                      className="w-full border border-[#263345] bg-[#0B1117] py-1.5 pr-7 pl-8 text-base text-[#F3F4F6] placeholder-[#475569] focus:border-[#E2A84B] focus:outline-none sm:text-xs"
                    />
                    {roleSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setRoleSearchQuery('')}
                        aria-label="Clear role search"
                        className="absolute top-2 right-2 text-[#94A3B8] hover:text-[#F3F4F6]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Role List */}
                <div
                  role="listbox"
                  className="max-h-72 divide-y divide-[#263345]/60 overflow-y-auto"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedPresetId === 'custom'}
                    onClick={() => {
                      onSelectPreset('custom');
                      setIsRoleMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition-colors ${
                      selectedPresetId === 'custom'
                        ? 'bg-[#1A2533] font-semibold text-[#E2A84B]'
                        : 'text-[#F3F4F6] hover:bg-[#131C26]'
                    }`}
                  >
                    <span>Custom job description (paste your own)</span>
                    {selectedPresetId === 'custom' && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#E2A84B]" />
                    )}
                  </button>

                  {filteredRoles.length === 0 ? (
                    <div className="px-3 py-5 text-center text-xs text-[#94A3B8]">
                      No preset roles match &ldquo;{roleSearchQuery}&rdquo;. You can
                      paste any job posting directly on the right.
                    </div>
                  ) : (
                    filteredRoles.map((role) => {
                      const isSelected = role.id === selectedPresetId;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onSelectPreset(role.id);
                            setIsRoleMenuOpen(false);
                            setRoleSearchQuery('');
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-[#1A2533] text-[#F3C669]'
                              : 'text-[#F3F4F6] hover:bg-[#131C26]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium">
                              {role.label}
                            </div>
                            <div className="mt-0.5 text-[10px] text-[#94A3B8]">
                              {role.category}
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#E2A84B]" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {(resumeText || jdText) && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex shrink-0 items-center gap-1.5 border border-[#263345] bg-[#0F1722] px-3 py-2 text-xs font-medium text-[#94A3B8] transition-[transform,border-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#FB7185]/60 hover:text-[#FB7185] active:scale-[0.985]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Dual Input Columns */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Resume Upload & Editor */}
        <div className="flex min-w-0 flex-col space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="resume-input-textarea"
              className="flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]"
            >
              <FileText className="h-4 w-4 text-[#E2A84B]" />
              <span>Your resume</span>
            </label>
            <span className="tabular-metrics text-[11px] text-[#94A3B8]">
              {resumeWords} words
            </span>
          </div>

          {/* Drag-and-Drop Multi-Format File Strip */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className={`flex items-center justify-between gap-3 border border-dashed px-3.5 py-2.5 text-xs transition-colors duration-[var(--duration-fast)] ${
              isDragging
                ? 'border-[#E2A84B] bg-[#E2A84B]/10'
                : 'border-[#263345] bg-[#0F1722]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2 text-[#94A3B8]">
              {resumeFileName ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                  <span className="truncate font-medium text-[#F3F4F6]">
                    {resumeFileName}
                  </span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 shrink-0 text-[#E2A84B]" />
                  <span className="truncate">
                    {isParsingFile
                      ? 'Extracting document text...'
                      : 'Drop .pdf, .tex (LaTeX), .docx, .rtf, .html, .json, .md, or .txt'}
                  </span>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.tex,.latex,.docx,.rtf,.html,.htm,.json,.txt,.md,text/plain,application/pdf,application/x-tex"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 border border-[#263345] bg-[#1A2533] px-2.5 py-1 text-[11px] font-medium text-[#F3F4F6] transition-[transform,border-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] active:scale-[0.985]"
            >
              Browse file
            </button>
          </div>

          {resumeWarning && (
            <div className="flex items-start gap-2 border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-2.5 text-xs text-[#FBBF24]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{resumeWarning}</span>
            </div>
          )}

          <textarea
            id="resume-input-textarea"
            value={resumeText}
            onChange={(e) => onResumeChange(e.target.value, resumeFileName, undefined)}
            placeholder="Paste your full resume text or upload .pdf, .tex (LaTeX), .docx, .md, or .txt..."
            rows={12}
            className="w-full flex-1 border border-[#263345] bg-[#0B1117] p-3.5 text-base leading-relaxed text-[#F3F4F6] placeholder-[#475569] transition-colors duration-[var(--duration-fast)] focus:border-[#E2A84B] focus:outline-none sm:text-xs"
          />
        </div>

        {/* Right: Target Job Description */}
        <div className="flex min-w-0 flex-col space-y-3">
          <div className="flex items-center justify-between">
            <label
              htmlFor="jd-input-textarea"
              className="flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]"
            >
              <Briefcase className="h-4 w-4 text-[#E2A84B]" />
              <span>Target job description</span>
            </label>
            <span className="tabular-metrics text-[11px] text-[#94A3B8]">
              {jdWords} words
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 border border-[#263345] bg-[#0F1722] px-3.5 py-2.5 text-xs text-[#94A3B8]">
            <span className="truncate">
              Extracts hard skills, domain terminology, and action verbs
            </span>
            <span className="shrink-0 font-medium text-[#E2A84B]">Weighted NLP</span>
          </div>

          <textarea
            id="jd-input-textarea"
            value={jdText}
            onChange={(e) => onJdChange(e.target.value)}
            placeholder="Paste the complete job posting including responsibilities, required qualifications, and preferred stack..."
            rows={12}
            className="w-full flex-1 border border-[#263345] bg-[#0B1117] p-3.5 text-base leading-relaxed text-[#F3F4F6] placeholder-[#475569] transition-colors duration-[var(--duration-fast)] focus:border-[#E2A84B] focus:outline-none sm:text-xs"
          />
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#263345] pt-4">
        <span className="text-xs text-[#94A3B8]">
          {canAnalyze
            ? 'Ready to audit keyword evidence and build your one-page resume.'
            : 'Provide both a resume and a job description to run the audit.'}
        </span>

        <button
          type="button"
          disabled={!canAnalyze}
          onClick={onAnalyze}
          className={`inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold transition-[transform,background-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] active:scale-[0.985] sm:w-auto ${
            canAnalyze
              ? 'bg-[#E2A84B] text-[#0B1117] hover:bg-[#F0B95E]'
              : 'cursor-not-allowed bg-[#1A2533] text-[#475569]'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Analyze keyword gap</span>
        </button>
      </div>
    </div>
  );
}