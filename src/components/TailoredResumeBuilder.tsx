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
} from 'lucide-react';
import bulletTemplates from '@/data/bulletTemplates.json';
import { analyzeGap, type KeywordResult } from '@/lib/nlpEngine';

interface TailoredResumeBuilderProps {
  resumeText: string;
  jdText: string;
  initialScore: number;
  results: KeywordResult[];
}

type TemplatePack = keyof typeof bulletTemplates;
type ResumeTemplateId =
  | 'white_minimalist'
  | 'modern_minimalist'
  | 'sidebar_accent'
  | 'clean_professional';

const RESUME_TEMPLATES: {
  id: ResumeTemplateId;
  name: string;
  badge: string;
  headerBg: string;
  accentBorder: string;
  sidebarBg?: string;
}[] = [
  {
    id: 'white_minimalist',
    name: 'White Minimalist',
    badge: 'Clean Grid',
    headerBg: 'bg-stone-100 text-stone-900',
    accentBorder: 'border-stone-300',
  },
  {
    id: 'modern_minimalist',
    name: 'Modern Minimalist CV',
    badge: 'Navy Accent',
    headerBg: 'bg-slate-900 text-white',
    accentBorder: 'border-sky-500',
  },
  {
    id: 'sidebar_accent',
    name: 'Two-Tone Profile CV',
    badge: 'Split Layout',
    headerBg: 'bg-teal-900 text-white',
    accentBorder: 'border-teal-500',
    sidebarBg: 'bg-teal-50 text-slate-900',
  },
  {
    id: 'clean_professional',
    name: 'Clean Executive CV',
    badge: 'Classic ATS',
    headerBg: 'bg-white text-slate-900 border-b-2 border-slate-900',
    accentBorder: 'border-slate-300',
  },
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

export function TailoredResumeBuilder({
  resumeText,
  jdText,
  initialScore,
  results,
}: TailoredResumeBuilderProps) {
  const [targetRole, setTargetRole] = useState('Target Role');
  const [selectedTemplate, setSelectedTemplate] =
    useState<ResumeTemplateId>('white_minimalist');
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

  const recalculateDraftFit = (nextDraft: string, role: string, tplId: ResumeTemplateId) => {
    const res = analyzeGap(nextDraft, jdText);
    setUpdatedScore(res.overallScore);
    setRemainingMissing(res.summaryCounts.missing);
    void role;
    void tplId;
  };

  useEffect(() => {
    const inferredRole = inferRoleTitleFromJd(jdText);
    setTargetRole(inferredRole);
    const initialDraft = `TARGET ROLE: ${inferredRole}\n\n${resumeText.trim()}`;
    setDraftText(initialDraft);
    setUpdatedScore(initialScore);
    setRemainingMissing(results.filter((r) => r.status === 'missing').length);
    setCopiedDraft(false);
  }, [resumeText, jdText, initialScore, results]);

  const handleAddMissingSkill = (term: string, bullet: string) => {
    setDraftText((prev) => {
      const sectionHeader = '\n\nADDED FOR TARGET ROLE (REVIEW & EDIT):';
      const line = `- [${term}] ${bullet}`;
      const next = prev.includes(sectionHeader)
        ? `${prev.trimEnd()}\n${line}`
        : `${prev.trimEnd()}${sectionHeader}\n${line}`;
      recalculateDraftFit(next, targetRole, selectedTemplate);
      return next;
    });
  };

  const handleResetDraft = () => {
    const reset = `TARGET ROLE: ${targetRole}\n\n${resumeText.trim()}`;
    setDraftText(reset);
    setCopiedDraft(false);
    recalculateDraftFit(reset, targetRole, selectedTemplate);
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
    const tplObj = RESUME_TEMPLATES.find((t) => t.id === selectedTemplate);
    const formattedContent = [
      `TEMPLATE: ${tplObj?.name || 'White Minimalist'}`,
      `TARGET ROLE: ${targetRole}`,
      `UPDATED ROLE FIT SCORE: ${updatedScore}%`,
      '========================================',
      '',
      draftText,
    ].join('\n');

    const safeSlug =
      targetRole
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'tailored-resume';

    const blob = new Blob([formattedContent], {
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

  const activeTemplate =
    RESUME_TEMPLATES.find((t) => t.id === selectedTemplate) ||
    RESUME_TEMPLATES[0];

  const scoreDelta = updatedScore - initialScore;

  return (
    <div className="animate-fade-up space-y-5 rounded-2xl border border-[#1E293B] bg-[#111827] p-5 shadow-lg">
      {/* Top Bar: Updated Fit Score & Download Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E293B] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
            <Wand2 className="h-3.5 w-3.5" />
            Step 3 &amp; 4: Add Missing Items, Update Fit % &amp; Choose Template
          </div>
          <h3 className="mt-1.5 text-base font-semibold text-white">
            Tailored Resume &amp; Template Customizer
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#1E293B] bg-[#0B101D] px-3.5 py-2 text-right">
            <div className="text-[10px] tracking-wider text-slate-400 uppercase">
              Updated Role Fit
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
            onClick={() => recalculateDraftFit(draftText, targetRole, selectedTemplate)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recalculate %
          </button>

          <button
            type="button"
            onClick={() => void handleCopyDraft()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#0E1424] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40"
          >
            {copiedDraft ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
                Copy
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('txt')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            Download .TXT
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('md')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
          >
            <Download className="h-3.5 w-3.5" />
            Download .MD
          </button>
        </div>
      </div>

      {/* Resume Template Selector (Canva-inspired layouts) */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <LayoutTemplate className="h-4 w-4 text-cyan-400" />
            Choose Resume Template Layout
          </span>
          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Draft
          </button>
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
                {/* Mini Visual Layout Thumbnail */}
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
                      <div className="h-1.5 w-14 rounded bg-slate-700" />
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

      {/* Missing Items to Add (One-click adds to draft & updates fit score) */}
      {suggestedBullets.length > 0 && (
        <div className="rounded-xl border border-[#1E293B] bg-[#0E1424] p-4">
          <div className="mb-2.5 text-xs font-semibold text-white">
            What Needs to Be Added for This Job Role (Click &ldquo;Add to Resume&rdquo; to boost Fit %)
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

      {/* Customizable Resume Preview + Editable Text */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Target Role + Editable Resume Text */}
        <div className="space-y-3 lg:col-span-6">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Target Job Role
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
                recalculateDraftFit(e.target.value, targetRole, selectedTemplate);
              }}
              rows={13}
              className="w-full rounded-xl border border-[#1E293B] bg-[#0B101D] p-3.5 font-mono text-xs leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Styled Resume Template Sheet Preview */}
        <div className="lg:col-span-6">
          <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
            <span>Live Template Preview ({activeTemplate.name})</span>
            <span className="font-mono text-[11px] text-cyan-300">Fit: {updatedScore}%</span>
          </div>

          <div
            className={`h-[345px] overflow-y-auto rounded-xl border-2 bg-white text-slate-900 shadow-xl ${activeTemplate.accentBorder}`}
          >
            <div className={`px-5 py-4 ${activeTemplate.headerBg}`}>
              <div className="text-sm font-bold tracking-wide uppercase">
                {targetRole}
              </div>
              <div className="mt-0.5 text-[11px] opacity-80">
                Template: {activeTemplate.name} • Tailored Candidate Draft
              </div>
            </div>

            <div className="p-5">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800">
                {draftText}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}