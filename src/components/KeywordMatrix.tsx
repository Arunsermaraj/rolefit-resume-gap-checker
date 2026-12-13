'use client';

import { useMemo, useState } from 'react';
import { Check, AlertTriangle, XCircle, Plus, Search } from 'lucide-react';
import type { KeywordResult } from '@/lib/nlpEngine';

interface KeywordMatrixProps {
  results: KeywordResult[];
  onSelectMissingTerm: (item: KeywordResult) => void;
}

type StatusFilter = 'all' | 'missing' | 'skills_only' | 'proven';

export function KeywordMatrix({
  results,
  onSelectMissingTerm,
}: KeywordMatrixProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return results.filter((item) => {
      if (q && !item.term.toLowerCase().includes(q)) return false;
      if (filter === 'all') return true;
      if (filter === 'missing') return item.status === 'missing';
      if (filter === 'skills_only') return item.status === 'skills_only';
      return item.status !== 'missing' && item.status !== 'skills_only';
    });
  }, [results, filter, query]);

  const counts = useMemo(() => {
    let missing = 0;
    let skillsOnly = 0;
    let proven = 0;
    for (const r of results) {
      if (r.status === 'missing') missing += 1;
      else if (r.status === 'skills_only') skillsOnly += 1;
      else proven += 1;
    }
    return { all: results.length, missing, skillsOnly, proven };
  }, [results]);

  return (
    <div className="space-y-5 p-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#263345] pb-4">
        <div>
          <h2 className="font-editorial text-2xl font-normal text-[#F3F4F6]">
            Keyword evidence audit
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Click any missing term to inspect ready-to-adapt experience bullet templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter keywords..."
              aria-label="Filter keywords"
              className="border border-[#263345] bg-[#0B1117] py-1.5 pr-3 pl-8 text-xs text-[#F3F4F6] placeholder-[#475569] focus:border-[#E2A84B] focus:outline-none"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex border border-[#263345] bg-[#0F1722] p-0.5 text-xs">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'missing', label: `Missing (${counts.missing})` },
                { id: 'skills_only', label: `Skills only (${counts.skillsOnly})` },
                { id: 'proven', label: `Proven (${counts.proven})` },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 transition-colors duration-[var(--duration-fast)] ${
                    active
                      ? 'bg-[#E2A84B] font-semibold text-[#0B1117]'
                      : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Keyword Cards Grid */}
      {filtered.length === 0 ? (
        <div className="border border-[#263345] bg-[#0F1722] p-6 text-center text-xs text-[#94A3B8]">
          No keywords match your current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isMissing = item.status === 'missing';
            const isSkillsOnly = item.status === 'skills_only';

            if (isMissing) {
              return (
                <button
                  key={item.term}
                  type="button"
                  onClick={() => onSelectMissingTerm(item)}
                  className="group flex items-center justify-between gap-3 border border-[#FB7185]/35 bg-[#0F1722] p-3 text-left transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#1A2533] active:scale-[0.985]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-[#FB7185]" />
                      <span className="truncate text-xs font-semibold text-[#F3F4F6]">
                        {item.term}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#94A3B8]">
                      Missing • Click for bullet ideas
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 border border-[#E2A84B]/40 bg-[#E2A84B]/10 px-2 py-1 text-[11px] font-semibold text-[#E2A84B] transition-colors group-hover:bg-[#E2A84B] group-hover:text-[#0B1117]">
                    <Plus className="h-3 w-3" />
                    <span>Draft</span>
                  </span>
                </button>
              );
            }

            if (isSkillsOnly) {
              return (
                <div
                  key={item.term}
                  className="flex items-center justify-between gap-3 border border-[#FBBF24]/30 bg-[#0F1722] p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FBBF24]" />
                      <span className="truncate font-semibold text-[#F3F4F6]">
                        {item.term}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#FBBF24]">
                      Found in skills section only
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.term}
                className="flex items-center justify-between gap-3 border border-[#34D399]/30 bg-[#0F1722] p-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                    <span className="truncate font-semibold text-[#F3F4F6]">
                      {item.term}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#34D399]">
                    Proven in experience bullets
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}