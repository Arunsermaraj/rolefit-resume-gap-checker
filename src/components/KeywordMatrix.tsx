'use client';

import { useState } from 'react';
import { Plus, Check, AlertCircle, Sparkles } from 'lucide-react';
import type { KeywordResult } from '@/lib/nlpEngine';

interface KeywordMatrixProps {
  results: KeywordResult[];
  onSelectMissingTerm?: (item: KeywordResult) => void;
}

type FilterTab =
  | 'all_gaps'
  | 'high_priority'
  | 'skills_only'
  | 'hard_skills'
  | 'action_verbs'
  | 'matched';

export function KeywordMatrix({ results, onSelectMissingTerm }: KeywordMatrixProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all_gaps');

  const gaps = results.filter((r) => r.status === 'missing');
  const highPriorityGaps = results.filter(
    (r) => r.status === 'missing' && (r.priorityJdCount > 0 || r.jdCount >= 3)
  );
  const skillsOnlyItems = results.filter((r) => r.status === 'skills_only');
  const missingHardSkills = gaps.filter((r) => r.category === 'hard_skill');
  const missingActionVerbs = gaps.filter((r) => r.category === 'action_verb');
  const matchedItems = results.filter((r) => r.status === 'strong_match');

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all_gaps', label: 'All Gaps', count: gaps.length },
    { id: 'high_priority', label: 'High Priority', count: highPriorityGaps.length },
    { id: 'skills_only', label: 'Skills-Only', count: skillsOnlyItems.length },
    { id: 'hard_skills', label: 'Hard Skills', count: missingHardSkills.length },
    { id: 'action_verbs', label: 'Action Verbs', count: missingActionVerbs.length },
    { id: 'matched', label: 'Proven Match', count: matchedItems.length },
  ];

  const getFilteredItems = (): KeywordResult[] => {
    switch (activeTab) {
      case 'high_priority':
        return highPriorityGaps;
      case 'skills_only':
        return skillsOnlyItems;
      case 'hard_skills':
        return missingHardSkills;
      case 'action_verbs':
        return missingActionVerbs;
      case 'matched':
        return matchedItems;
      case 'all_gaps':
      default:
        return gaps;
    }
  };

  const filteredItems = getFilteredItems();

  const renderChip = (item: KeywordResult) => {
    const isMissing = item.status === 'missing';
    const isSkillsOnly = item.status === 'skills_only';

    const chipStyle = isMissing
      ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C] hover:border-[#E11D48] cursor-pointer'
      : isSkillsOnly
        ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
        : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]';

    return (
      <button
        key={`${item.category}-${item.term}`}
        type="button"
        disabled={!isMissing || !onSelectMissingTerm}
        onClick={() => {
          if (isMissing && onSelectMissingTerm) {
            onSelectMissingTerm(item);
          }
        }}
        title={
          isMissing
            ? `Missing in resume (JD count: ${item.jdCount}). Click for bullet templates.`
            : isSkillsOnly
              ? `Found in Skills section only (JD count: ${item.jdCount}).`
              : `Matched in Experience/Projects (JD count: ${item.jdCount}).`
        }
        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:cursor-default ${chipStyle}`}
      >
        {isMissing ? (
          <Plus className="h-3.5 w-3.5 shrink-0" />
        ) : isSkillsOnly ? (
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Check className="h-3.5 w-3.5 shrink-0" />
        )}

        <span className="font-mono font-semibold">{item.term}</span>

        <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0F172A]">
          ×{item.jdCount}
        </span>

        {item.priorityJdCount > 0 && (
          <span className="rounded bg-[#2563EB]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#2563EB]">
            Req
          </span>
        )}
      </button>
    );
  };

  const displayHardSkills = filteredItems.filter((i) => i.category === 'hard_skill');
  const displayDomainTerms = filteredItems.filter((i) => i.category === 'domain_term');
  const displayVerbs = filteredItems.filter((i) => i.category === 'action_verb');

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">Keyword &amp; Gap Matrix</h3>
          <p className="text-xs text-[#475569]">
            <span className="font-mono font-semibold text-[#2563EB]">Req</span> marks terms found in JD Requirements / Qualifications.
          </p>
        </div>

        {gaps.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-[#475569]">
            <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
            Click any rose gap chip for bullet templates
          </span>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="mb-5 flex flex-wrap gap-1.5 border-b border-[#F1F5F9] pb-3.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-white text-[#0F172A]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#475569]">
          No items in this filter view for the current resume and job description.
        </div>
      ) : (
        <div className="space-y-5">
          {displayHardSkills.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wide text-[#475569] uppercase">
                Hard &amp; Technical Skills ({displayHardSkills.length})
              </h4>
              <div className="flex flex-wrap gap-2">{displayHardSkills.map(renderChip)}</div>
            </div>
          )}

          {displayDomainTerms.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wide text-[#475569] uppercase">
                Domain &amp; Role Concepts ({displayDomainTerms.length})
              </h4>
              <div className="flex flex-wrap gap-2">{displayDomainTerms.map(renderChip)}</div>
            </div>
          )}

          {displayVerbs.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wide text-[#475569] uppercase">
                Action Verbs ({displayVerbs.length})
              </h4>
              <div className="flex flex-wrap gap-2">{displayVerbs.map(renderChip)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}