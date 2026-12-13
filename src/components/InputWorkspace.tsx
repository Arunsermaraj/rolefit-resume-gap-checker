'use client';

import { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Briefcase,
  Sparkles,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { ROLE_PRESETS } from '@/lib/sampleData';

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
          'Could not parse PDF automatically in browser. Paste your resume text directly below or upload a .txt / .md file.',
      };
    }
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
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingFile, setIsParsingFile] = useState(false);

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
    <div className="space-y-5 p-5 sm:p-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263345] pb-4">
        <div>
          <h2 className="font-editorial text-xl font-normal text-[#F3F4F6]">
            Source documents
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Upload or paste your resume alongside the target job description.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="role-preset-select" className="sr-only">
            Target role preset
          </label>
          <select
            id="role-preset-select"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="border border-[#263345] bg-[#0F1722] px-3 py-2 text-xs font-medium text-[#F3F4F6] transition-colors duration-[var(--duration-fast)] focus:border-[#E2A84B] focus:outline-none"
          >
            <option value="custom">Custom job description</option>
            {ROLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                Preset: {preset.label}
              </option>
            ))}
          </select>

          {(resumeText || jdText) && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 border border-[#263345] bg-[#0F1722] px-3 py-2 text-xs font-medium text-[#94A3B8] transition-[transform,border-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#FB7185]/60 hover:text-[#FB7185] active:scale-[0.985]"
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
        <div className="flex flex-col space-y-3">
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

          {/* Drag-and-Drop File Strip */}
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
                      : 'Drop .pdf, .txt, or .md resume here'}
                  </span>
                </>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,text/plain,application/pdf"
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
            placeholder="Paste your full resume text (Summary, Experience bullets, Projects, Skills, Education)..."
            rows={12}
            className="w-full flex-1 border border-[#263345] bg-[#0B1117] p-3.5 text-xs leading-relaxed text-[#F3F4F6] placeholder-[#475569] transition-colors duration-[var(--duration-fast)] focus:border-[#E2A84B] focus:outline-none"
          />
        </div>

        {/* Right: Target Job Description */}
        <div className="flex flex-col space-y-3">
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

          <div className="flex items-center justify-between border border-[#263345] bg-[#0F1722] px-3.5 py-2.5 text-xs text-[#94A3B8]">
            <span>Extracts hard skills, domain terminology, and action verbs</span>
            <span className="font-medium text-[#E2A84B]">Weighted NLP</span>
          </div>

          <textarea
            id="jd-input-textarea"
            value={jdText}
            onChange={(e) => onJdChange(e.target.value)}
            placeholder="Paste the complete job posting including responsibilities, required qualifications, and preferred stack..."
            rows={12}
            className="w-full flex-1 border border-[#263345] bg-[#0B1117] p-3.5 text-xs leading-relaxed text-[#F3F4F6] placeholder-[#475569] transition-colors duration-[var(--duration-fast)] focus:border-[#E2A84B] focus:outline-none"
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
          className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold transition-[transform,background-color,opacity] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] active:scale-[0.985] ${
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
