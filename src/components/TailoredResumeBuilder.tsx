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
} from 'lucide-react';
import bulletTemplates from '@/data/bulletTemplates.json';
import { analyzeGap, type KeywordResult } from '@/lib/nlpEngine';

interface TailoredResumeBuilderProps {
  resumeText: string;
  jdText: string;
  results: KeywordResult[];
}

type TemplatePack = keyof typeof bulletTemplates;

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
  results,
}: TailoredResumeBuilderProps) {
  const [targetRole, setTargetRole] = useState('Senior Backend Engineer');
  const [draftText, setDraftText] = useState('');
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [draftScore, setDraftScore] = useState<number | null>(null);
  const [remainingGaps, setRemainingGaps] = useState<number | null>(null);

  const priorityGaps = useMemo(() => {
    return results
      .filter((r) => r.status === 'missing' || r.status === 'skills_only')
      .slice(0, 5);
  }, [results]);

  const suggestedBullets = useMemo(() => {
    return priorityGaps.map((item, idx) => {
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
        status: item.status,
        bullet,
      };
    });
  }, [priorityGaps]);

  const buildInitialDraft = (roleTitle: string) => {
    const headerNote = `TARGET ROLE ALIGNMENT: ${roleTitle}\n----------------------------------------\n\n`;
    return `${headerNote}${resumeText.trim()}`;
  };

  useEffect(() => {
    const inferredRole = inferRoleTitleFromJd(jdText);
    setTargetRole(inferredRole);
    setDraftText(buildInitialDraft(inferredRole));
    setCopiedDraft(false);
    setDraftScore(null);
    setRemainingGaps(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeText, jdText]);

  const handleAppendBullet = (bullet: string) => {
    setDraftText((prev) => {
      const additionsHeader =
        '\n\nTAILORED BULLET SUGGESTIONS (REVIEW & EDIT BEFORE USE):';
      if (!prev.includes(additionsHeader)) {
        return `${prev.trimEnd()}${additionsHeader}\n- ${bullet}`;
      }
      return `${prev.trimEnd()}\n- ${bullet}`;
    });
    setDraftScore(null);
  };

  const handleResetDraft = () => {
    setDraftText(buildInitialDraft(targetRole));
    setCopiedDraft(false);
    setDraftScore(null);
    setRemainingGaps(null);
  };

  const handleRecheckDraft = () => {
    const res = analyzeGap(draftText, jdText);
    setDraftScore(res.overallScore);
    setRemainingGaps(res.summaryCounts.missing);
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
      targetRole
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'tailored-resume';
    const blob = new Blob([draftText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeSlug}-resume.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-up rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs transition-shadow duration-300 hover:shadow-md">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
            <Wand2 className="h-3.5 w-3.5" />
            Tailored Resume Draft
          </div>
          <h3 className="mt-1.5 text-sm font-semibold text-[#0F172A]">
            Customize &amp; Download Role-Aligned Resume
          </h3>
          <p className="text-xs text-[#475569]">
            Add suggested bullets for missing/skills-only items, edit metrics to match your real work, re-check alignment, and download.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRecheckDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#047857] transition hover:bg-[#D1FAE5]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-Score Draft
          </button>

          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Draft
          </button>

          <button
            type="button"
            onClick={() => void handleCopyDraft()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] transition hover:bg-[#F1F5F9]"
          >
            {copiedDraft ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#475569]" />
                Copy Draft
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('txt')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
          >
            <Download className="h-3.5 w-3.5" />
            Download .TXT
          </button>

          <button
            type="button"
            onClick={() => handleDownloadFile('md')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] transition hover:bg-[#DBEAFE]"
          >
            <Download className="h-3.5 w-3.5" />
            Download .MD
          </button>
        </div>
      </div>

      {/* Re-Score Feedback Banner */}
      {draftScore !== null && remainingGaps !== null && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs text-[#065F46]">
          <span>
            Updated draft match score:{' '}
            <strong className="font-mono text-sm font-bold">{draftScore}%</strong> •{' '}
            <strong className="font-mono">{remainingGaps}</strong> missing terms remaining
          </span>
          <span className="text-[11px] text-[#047857]">
            Make sure every metric and bullet reflects your real experience
          </span>
        </div>
      )}

      {/* Target Role Input */}
      <div className="mb-4 max-w-md">
        <label className="mb-1 block text-xs font-medium text-[#475569]">
          Target Role Title
        </label>
        <input
          type="text"
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
        />
      </div>

      {/* Suggested Bullets for Gaps / Skills-Only */}
      {suggestedBullets.length > 0 && (
        <div className="no-print mb-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="mb-2 text-xs font-semibold text-[#0F172A]">
            Suggested Bullet Upgrades (Click to Append to Draft)
          </div>
          <div className="space-y-2">
            {suggestedBullets.map((item) => (
              <div
                key={`${item.term}-${item.bullet}`}
                className="flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {item.term}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.status === 'missing'
                          ? 'bg-[#FFF1F2] text-[#BE123C]'
                          : 'bg-[#FFFBEB] text-[#B45309]'
                      }`}
                    >
                      {item.status === 'missing' ? 'Missing' : 'Skills-Only'}
                    </span>
                  </div>
                  <p className="text-[#475569]">{item.bullet}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleAppendBullet(item.bullet)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#EFF6FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#2563EB] transition hover:bg-[#DBEAFE]"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Editable Tailored Resume Draft */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#475569]">
          Editable Tailored Resume Draft
        </label>
        <textarea
          value={draftText}
          onChange={(e) => {
            setDraftText(e.target.value);
            setDraftScore(null);
          }}
          rows={12}
          className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-3.5 font-mono text-xs leading-relaxed text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
        />
      </div>
    </div>
  );
}