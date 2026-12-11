'use client';

import { useMemo, useState } from 'react';
import { Eye, EyeOff, Plus } from 'lucide-react';
import type { KeywordResult } from '@/lib/nlpEngine';

interface AnnotatedPreviewProps {
  resumeText: string;
  results: KeywordResult[];
  onSelectMissingTerm?: (item: KeywordResult) => void;
}

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function AnnotatedPreview({
  resumeText,
  results,
  onSelectMissingTerm,
}: AnnotatedPreviewProps) {
  const [showHighlights, setShowHighlights] = useState(true);

  const termLookup = useMemo(() => {
    const map = new Map<string, KeywordResult>();
    for (const item of results) {
      map.set(item.term.toLowerCase(), item);
    }
    return map;
  }, [results]);

  const highlightedParts = useMemo(() => {
    if (!resumeText.trim()) return [];
    if (!showHighlights || results.length === 0) {
      return [{ type: 'text' as const, text: resumeText }];
    }

    const sortedTerms = [...results]
      .map((r) => r.term)
      .sort((a, b) => b.length - a.length);

    if (sortedTerms.length === 0) {
      return [{ type: 'text' as const, text: resumeText }];
    }

    const pattern = new RegExp(
      `\\b(${sortedTerms.map((t) => escapeRegExp(t)).join('|')})\\b`,
      'gi'
    );

    const parts: {
      type: 'text' | 'match';
      text: string;
      keyword?: KeywordResult;
    }[] = [];

    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(resumeText)) !== null) {
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          text: resumeText.slice(lastIndex, match.index),
        });
      }

      const matchedRaw = match[0];
      const item = termLookup.get(matchedRaw.toLowerCase());
      parts.push({
        type: 'match',
        text: matchedRaw,
        keyword: item,
      });

      lastIndex = match.index + matchedRaw.length;
    }

    if (lastIndex < resumeText.length) {
      parts.push({
        type: 'text',
        text: resumeText.slice(lastIndex),
      });
    }

    return parts;
  }, [resumeText, results, showHighlights, termLookup]);

  const missingChips = useMemo(
    () => results.filter((r) => r.status === 'missing').slice(0, 10),
    [results]
  );

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Resume Highlight &amp; Gap Preview
          </h3>
          <p className="text-xs text-[#475569]">
            See where JD terms appear in your resume alongside missing target terms.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHighlights((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] transition hover:bg-[#F1F5F9]"
        >
          {showHighlights ? (
            <>
              <EyeOff className="h-3.5 w-3.5 text-[#475569]" />
              Hide Highlights
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5 text-[#2563EB]" />
              Show Highlights
            </>
          )}
        </button>
      </div>

      {/* Legend */}
      <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-[#475569]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#A7F3D0]" />
          Proven Match (Experience/Projects)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#FDE68A]" />
          Skills-Only Match
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-[#FECDD3]" />
          Missing JD Term (Click chip to draft bullet)
        </span>
      </div>

      {/* Highlighted Resume Body */}
      <div className="max-h-72 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#0F172A]">
        {highlightedParts.map((part, idx) => {
          if (part.type === 'text' || !part.keyword) {
            return <span key={idx}>{part.text}</span>;
          }

          const badgeClass =
            part.keyword.status === 'strong_match'
              ? 'rounded-xs bg-[#ECFDF5] px-1 py-0.5 font-semibold text-[#047857] ring-1 ring-[#A7F3D0]'
              : part.keyword.status === 'skills_only'
                ? 'rounded-xs bg-[#FFFBEB] px-1 py-0.5 font-semibold text-[#B45309] ring-1 ring-[#FDE68A]'
                : 'rounded-xs bg-[#FFF1F2] px-1 py-0.5 font-semibold text-[#BE123C] ring-1 ring-[#FECDD3]';

          return (
            <span
              key={idx}
              title={`${part.keyword.term} — ${part.keyword.status.replace('_', ' ')}`}
              className={badgeClass}
            >
              {part.text}
            </span>
          );
        })}
      </div>

      {/* Missing JD Terms Strip */}
      {missingChips.length > 0 && (
        <div className="mt-4 border-t border-[#F1F5F9] pt-3.5">
          <div className="mb-2 text-[11px] font-semibold tracking-wide text-[#475569] uppercase">
            Missing From Resume ({missingChips.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {missingChips.map((item) => (
              <button
                key={`missing-strip-${item.term}`}
                type="button"
                onClick={() => onSelectMissingTerm?.(item)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 font-mono text-xs font-medium text-[#BE123C] transition hover:border-[#E11D48]"
              >
                <Plus className="h-3 w-3" />
                {item.term}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}