'use client';

import { useRef, useState } from 'react';
import { Upload, FileText, Trash2, AlertCircle, CheckCircle2, Zap } from 'lucide-react';
import { parseResumeFile, countWords } from '@/lib/parser';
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
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const resumeWords = countWords(resumeText);
  const jdWords = countWords(jdText);
  const canAnalyze = resumeWords > 0 && jdWords > 0 && !isParsing;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setParseError(null);
    setIsParsing(true);

    try {
      const parsed = await parseResumeFile(file);
      onResumeChange(parsed.text, parsed.fileName, parsed.warning);
      if (parsed.text) {
        setInputMode('paste');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse file.';
      setParseError(message);
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left Pane: Resume */}
        <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">1. Your Resume</h2>
              <p className="text-xs text-[#475569]">
                PDF, DOCX, or TXT parsed locally in your browser
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  inputMode === 'upload'
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  inputMode === 'paste'
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Paste Text
              </button>
            </div>
          </div>

          {inputMode === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex min-h-[240px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                isDragging
                  ? 'border-[#2563EB] bg-[#2563EB]/5'
                  : 'border-[#CBD5E1] bg-[#F8FAFC]/70 hover:border-[#2563EB]/60 hover:bg-[#F8FAFC]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#2563EB] shadow-2xs">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-[#0F172A]">
                {isParsing
                  ? 'Extracting text locally...'
                  : 'Drop resume.pdf, .docx, or .txt here, or click to browse'}
              </p>
              <p className="mt-1 text-xs text-[#475569]">
                Zero server uploads • Instant text extraction
              </p>
            </div>
          ) : (
            <textarea
              value={resumeText}
              onChange={(e) => onResumeChange(e.target.value, resumeFileName, undefined)}
              placeholder="Paste your resume text here..."
              className="min-h-[240px] w-full flex-1 resize-y rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 p-3.5 font-mono text-xs leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          )}

          {parseError && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-2.5 text-xs text-[#E11D48]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {resumeWarning && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-xs text-[#B45309]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{resumeWarning}</span>
            </div>
          )}

          <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-3 text-xs text-[#475569]">
            <div className="flex items-center gap-2 truncate">
              {resumeWords > 0 ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#059669]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {resumeFileName ? `${resumeFileName} • ` : ''}
                  <span className="font-mono">{resumeWords}</span> words
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" />
                  No resume text loaded yet
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-[#64748B]">
              {resumeText.length} chars
            </span>
          </div>
        </div>

        {/* Right Pane: Job Description */}
        <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">2. Target Job Description</h2>
              <p className="text-xs text-[#475569]">
                Paste the role requirements or start from a preset
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Job description role preset"
                value={selectedPresetId}
                onChange={(e) => onSelectPreset(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="custom">Custom JD</option>
                {ROLE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>

              {jdText && (
                <button
                  type="button"
                  onClick={() => onJdChange('')}
                  title="Clear job description"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#E11D48]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            value={jdText}
            onChange={(e) => onJdChange(e.target.value)}
            placeholder="Paste the full job description here (responsibilities, required skills, qualifications)..."
            className="min-h-[240px] w-full flex-1 resize-y rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 p-3.5 text-xs leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />

          <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-3 text-xs text-[#475569]">
            <span>
              {jdWords > 0 ? (
                <>
                  <span className="font-mono font-medium text-[#0F172A]">{jdWords}</span> words
                  in job description
                </>
              ) : (
                'Paste a job description to compare'
              )}
            </span>
            <span className="font-mono text-[11px] text-[#64748B]">
              {jdText.length} chars
            </span>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-2xs">
        <div className="text-xs text-[#475569]">
          {canAnalyze ? (
            <span>
              Ready to compare <strong className="font-mono text-[#0F172A]">{resumeWords}</strong>{' '}
              resume words against{' '}
              <strong className="font-mono text-[#0F172A]">{jdWords}</strong> JD words.
            </span>
          ) : (
            <span>Add both a resume and a job description—or click <strong>Load Sample Data</strong>—to run analysis.</span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {(resumeText || jdText) && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC]"
            >
              Reset All
            </button>
          )}
          <button
            type="button"
            disabled={!canAnalyze}
            onClick={onAnalyze}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Zap className="h-3.5 w-3.5" />
            Analyze Keyword Gap
          </button>
        </div>
      </div>
    </section>
  );
}