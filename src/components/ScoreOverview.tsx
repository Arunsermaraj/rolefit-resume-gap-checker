'use client';

import { TrendingUp, AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import type { GapAnalysisResult } from '@/lib/nlpEngine';

interface ScoreOverviewProps {
  analysis: GapAnalysisResult;
}

function getScoreTheme(score: number) {
  if (score >= 75) {
    return {
      stroke: '#059669',
      text: 'text-[#059669]',
      badgeBg: 'bg-[#ECFDF5]',
      verdict: 'Strong Fit',
    };
  }
  if (score >= 50) {
    return {
      stroke: '#D97706',
      text: 'text-[#D97706]',
      badgeBg: 'bg-[#FFFBEB]',
      verdict: 'Moderate Fit',
    };
  }
  return {
    stroke: '#E11D48',
    text: 'text-[#E11D48]',
    badgeBg: 'bg-[#FFF1F2]',
    verdict: 'Needs Tailoring',
  };
}

function getBarColor(pct: number): string {
  if (pct >= 75) return 'bg-[#059669]';
  if (pct >= 50) return 'bg-[#D97706]';
  return 'bg-[#E11D48]';
}

export function ScoreOverview({ analysis }: ScoreOverviewProps) {
  const { overallScore, breakdown, summaryCounts, results } = analysis;
  const theme = getScoreTheme(overallScore);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, overallScore));
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  const missingHardSkills = results.filter(
    (r) => r.category === 'hard_skill' && r.status === 'missing'
  );
  const topMissingTerms = missingHardSkills.slice(0, 4).map((r) => r.term);

  const hardSkillItemsCount = Math.max(
    1,
    results.filter((r) => r.category === 'hard_skill').length
  );
  const estimatedLift = Math.min(
    35,
    Math.max(
      0,
      Math.round((Math.min(4, missingHardSkills.length) / hardSkillItemsCount) * 60)
    )
  );

  const bars = [
    {
      label: 'Hard Skills (60% weight)',
      value: breakdown.hardSkillScore,
    },
    {
      label: 'Domain Terms (25% weight)',
      value: breakdown.domainScore,
    },
    {
      label: 'Action Verbs (15% weight)',
      value: breakdown.verbScore,
    },
  ];

  return (
    <div className="animate-fade-up space-y-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Match Score Ring */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md lg:col-span-4">
          <span className="mb-3 text-xs font-semibold tracking-wider text-[#475569] uppercase">
            Overall Keyword Match
          </span>

          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="9"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={theme.stroke}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 0.75s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-mono text-3xl font-bold transition-colors duration-300 ${theme.text}`}>
                {overallScore}%
              </span>
            </div>
          </div>

          <span
            className={`mt-3 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${theme.badgeBg} ${theme.text}`}
          >
            {theme.verdict}
          </span>

          <p className="mt-2.5 text-xs text-[#475569]">
            <strong className="font-mono text-[#0F172A]">{summaryCounts.missing}</strong> missing
            •{' '}
            <strong className="font-mono text-[#0F172A]">{summaryCounts.skillsOnly}</strong>{' '}
            skills-only •{' '}
            <strong className="font-mono text-[#0F172A]">{summaryCounts.strongMatch}</strong> in
            experience
          </p>
        </div>

        {/* Category Breakdown & Quick Stats */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs transition-all duration-300 hover:shadow-md lg:col-span-8">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0F172A]">Category Breakdown</h3>
              <span className="font-mono text-xs text-[#64748B]">
                {results.length} JD terms evaluated
              </span>
            </div>

            <div className="space-y-4">
              {bars.map((bar) => (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">{bar.label}</span>
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {bar.value}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className={`h-full rounded-full ${getBarColor(bar.value)}`}
                      style={{
                        width: `${Math.max(0, Math.min(100, bar.value))}%`,
                        transition: 'width 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#F1F5F9] pt-4 text-center">
            <div className="rounded-xl bg-[#FFF1F2] p-2.5 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-center gap-1 text-xs font-medium text-[#E11D48]">
                <AlertTriangle className="h-3.5 w-3.5" />
                High Priority
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#E11D48]">
                {summaryCounts.highPriorityMissing}
              </div>
            </div>

            <div className="rounded-xl bg-[#FFFBEB] p-2.5 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-center gap-1 text-xs font-medium text-[#D97706]">
                <Layers className="h-3.5 w-3.5" />
                Skills Only
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#D97706]">
                {summaryCounts.skillsOnly}
              </div>
            </div>

            <div className="rounded-xl bg-[#ECFDF5] p-2.5 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center justify-center gap-1 text-xs font-medium text-[#059669]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Proven Match
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#059669]">
                {summaryCounts.strongMatch}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Priority Alert Banner */}
      {topMissingTerms.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EFF6FF] to-[#F8FAFC] px-4 py-3 text-xs text-[#1E3A8A]">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="h-4 w-4 shrink-0 text-[#2563EB]" />
            <span>
              Adding top missing hard skills (
              <strong className="font-mono">{topMissingTerms.join(', ')}</strong>) with evidence
              could lift your match score by up to{' '}
              <strong className="font-mono">+{estimatedLift}%</strong>.
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#2563EB]">
            Click any missing chip below for bullet templates
          </span>
        </div>
      )}
    </div>
  );
}