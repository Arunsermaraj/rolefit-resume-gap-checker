'use client';

import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { getTermVariants, type KeywordResult } from '@/lib/nlpEngine';

interface AnnotatedPreviewProps {
  resumeText: string;
  results: KeywordResult[];
  onSelectMissingTerm: (item: KeywordResult) => void;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function AnnotatedPreview({
  resumeText,
  results,
  onSelectMissingTerm,
}: AnnotatedPreviewProps) {
  const missingTerms = useMemo(
    () => results.filter((r) => r.status === 'missing').slice(0, 10),
    [results]
  );

  // The scoring engine reports canonical terms ("amazon web services"), but the
  // resume may contain an alias ("AWS"), a rewritten spelling ("C++" -> c++), or
  // a synonym ("K8s"). Build one alternation of every spelling so highlights
  // line up with what was actually scored.
  const { statusByVariant, pattern } = useMemo(() => {
    const statusByVariant = new Map<string, 'proven' | 'skills_only'>();
    const variants: string[] = [];

    for (const item of results) {
      if (item.status === 'missing') continue;
      const status = item.status === 'skills_only' ? 'skills_only' : 'proven';
      for (const variant of getTermVariants(item.term)) {
        statusByVariant.set(variant, status);
        variants.push(variant);
      }
    }

    const unique = [...new Set(variants)].sort((a, b) => b.length - a.length);
    if (unique.length === 0) {
      return { statusByVariant, pattern: null as RegExp | null };
    }

    // Custom boundaries instead of \b: terms like ".net", "c++" and "ci/cd"
    // start or end with non-word characters, where \b never matches.
    const alternation = unique
      .map((variant) => `(?<![a-z0-9])${escapeRegExp(variant)}(?![a-z0-9])`)
      .join('|');

    return {
      statusByVariant,
      pattern: new RegExp(`(${alternation})`, 'gi'),
    };
  }, [results]);

  const highlightedNodes = useMemo(() => {
    if (!pattern) return resumeText;

    const parts = resumeText.split(pattern);
    return parts.map((part, idx) => {
      const status = statusByVariant.get(part.toLowerCase());
      if (!status) return <span key={idx}>{part}</span>;
      if (status === 'skills_only') {
        return (
          <mark
            key={idx}
            className="bg-amber-200/80 px-1 py-0.2 font-semibold text-amber-950"
          >
            {part}
          </mark>
        );
      }
      return (
        <mark
          key={idx}
          className="bg-emerald-200/80 px-1 py-0.2 font-semibold text-emerald-950"
        >
          {part}
        </mark>
      );
    });
  }, [resumeText, pattern, statusByVariant]);

  return (
    <div className="space-y-4 p-6">
      {/* Header & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#263345] pb-4">
        <div>
          <h2 className="font-editorial text-2xl font-normal text-[#F3F4F6]">
            Annotated proofing sheet
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Inline highlight of matched job terminology across your raw resume text.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#34D399]">
            <span className="h-2.5 w-2.5 bg-[#34D399]" />
            Proven in bullets
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#FBBF24]">
            <span className="h-2.5 w-2.5 bg-[#FBBF24]" />
            Skills list only
          </span>
        </div>
      </div>

      {/* Quick-Click Missing Terms Bar */}
      {missingTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border border-[#263345] bg-[#0F1722] p-3 text-xs">
          <span className="font-medium text-[#94A3B8]">Missing gaps:</span>
          {missingTerms.map((item) => (
            <button
              key={item.term}
              type="button"
              onClick={() => onSelectMissingTerm(item)}
              className="inline-flex items-center gap-1 border border-[#FB7185]/40 bg-[#FB7185]/10 px-2 py-0.5 font-medium text-[#FB7185] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#E2A84B] hover:text-[#0B1117] active:scale-[0.985]"
            >
              <Plus className="h-3 w-3" />
              <span>{item.term}</span>
            </button>
          ))}
        </div>
      )}

      {/* Illuminated Archival Ivory Proofing Sheet */}
      <div className="max-h-[360px] overflow-y-auto border border-[#E2DDD2] bg-[#FDFCF9] p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-900">
        {highlightedNodes}
      </div>
    </div>
  );
}
