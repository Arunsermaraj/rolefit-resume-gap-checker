'use client';

import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import type { GapAnalysisResult } from '@/lib/nlpEngine';

interface ScoreOverviewProps {
  analysis: GapAnalysisResult;
}

interface RingCardProps {
  title: string;
  subtitle: string;
  centerValue: string;
  centerLabel: string;
  centerColor: string;
  segments: { label: string; value: number; color: string }[];
}

function MultiRingCard({
  title,
  subtitle,
  centerValue,
  centerLabel,
  centerColor,
  segments,
}: RingCardProps) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const total = Math.max(
    1,
    segments.reduce((acc, s) => acc + Math.max(0, s.value), 0)
  );

  let accumulated = 0;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#111827] p-5 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-500/40">
      <div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="text-[11px] text-slate-400">{subtitle}</p>
      </div>

      {/* Multi-color SVG Ring */}
      <div className="my-5 flex items-center justify-center">
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#1E293B"
              strokeWidth="7"
            />
            {segments.map((seg) => {
              const pct = Math.max(0, seg.value) / total;
              const dashLength = Math.max(0, pct * circumference - 3);
              const dashOffset = -(accumulated / total) * circumference;
              accumulated += Math.max(0, seg.value);

              if (seg.value <= 0) return null;

              return (
                <circle
                  key={seg.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  style={{ transition: 'all 0.7s cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className={`font-mono text-2xl font-bold ${centerColor}`}>
              {centerValue}
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">{centerLabel}</span>
          </div>
        </div>
      </div>

      {/* Legend Rows */}
      <div className="space-y-1.5 border-t border-[#1E293B] pt-3">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className="flex items-center justify-between rounded-lg bg-[#0E1424] px-2.5 py-1.5 text-xs"
          >
            <span className="flex items-center gap-2 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              {seg.label}
            </span>
            <span className="font-mono font-semibold text-slate-200">{seg.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScoreOverview({ analysis }: ScoreOverviewProps) {
  const { overallScore, breakdown, summaryCounts, results } = analysis;
  const [chartTab, setChartTab] = useState<'lift' | 'coverage' | 'priority'>('lift');

  const totalTerms = Math.max(1, results.length);
  const provenPct = Math.round((summaryCounts.strongMatch / totalTerms) * 100);
  const skillsOnlyPct = Math.round((summaryCounts.skillsOnly / totalTerms) * 100);
  const missingPct = Math.max(0, 100 - provenPct - skillsOnlyPct);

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
  const projectedScore = Math.min(100, overallScore + estimatedLift);

  const verdictLabel =
    overallScore >= 75 ? 'Strong Fit' : overallScore >= 50 ? 'Moderate Fit' : 'Needs Tailoring';
  const verdictColor =
    overallScore >= 75
      ? 'text-emerald-400'
      : overallScore >= 50
        ? 'text-amber-400'
        : 'text-rose-400';

  const summaryRows = [
    { label: 'JD Terms Evaluated', value: `${results.length}`, color: 'text-white' },
    { label: 'Overall Match', value: `${overallScore}%`, color: 'text-amber-400' },
    { label: 'Hard Skills', value: `${breakdown.hardSkillScore}%`, color: 'text-cyan-400' },
    { label: 'Domain Terms', value: `${breakdown.domainScore}%`, color: 'text-emerald-400' },
    { label: 'Action Verbs', value: `${breakdown.verbScore}%`, color: 'text-emerald-400' },
    { label: 'Proven Matches', value: `${summaryCounts.strongMatch}`, color: 'text-emerald-400' },
    { label: 'Skills-Only', value: `${summaryCounts.skillsOnly}`, color: 'text-amber-400' },
    { label: 'Missing Gaps', value: `${summaryCounts.missing}`, color: 'text-rose-400' },
    { label: 'Projected Lift', value: `+${estimatedLift}%`, color: 'text-emerald-400' },
  ];

  // Build dynamic SVG points from real analysis metrics so the glowing curve reflects current run
  const baseY = 140 - Math.round((overallScore / 100) * 90);
  const targetY = 140 - Math.round((projectedScore / 100) * 110);
  const midY = Math.round((baseY + targetY) / 2);

  const curvePath =
    chartTab === 'lift'
      ? `M 0 ${baseY + 12} L 90 ${baseY + 4} L 180 ${baseY + 10} L 270 ${baseY - 4} L 360 ${baseY + 2} L 450 ${midY + 6} L 540 ${midY - 12} L 630 ${targetY + 8} L 720 ${targetY - 6} L 810 ${targetY + 2} L 900 ${targetY - 10}`
      : chartTab === 'coverage'
        ? `M 0 128 L 120 112 L 240 96 L 360 ${140 - breakdown.verbScore} L 480 ${140 - breakdown.domainScore} L 600 ${140 - breakdown.hardSkillScore} L 750 ${140 - overallScore} L 900 ${140 - projectedScore}`
        : `M 0 132 L 150 120 L 300 105 L 450 88 L 600 66 L 750 48 L 900 32`;

  const areaPath = `${curvePath} L 900 160 L 0 160 Z`;

  return (
    <div id="overview" className="animate-fade-up space-y-5">
      {/* Top 4-Column Dashboard Row (Summary + 3 Multi-Ring Donut Cards) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Summary Table */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#1E293B] bg-[#111827] p-5 shadow-lg">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Summary</h3>
            <span className={`font-mono text-xs font-semibold ${verdictColor}`}>
              {verdictLabel}
            </span>
          </div>

          <div className="divide-y divide-[#1E293B]/80">
            {summaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between py-2 text-xs"
              >
                <span className="text-slate-400">{row.label}</span>
                <span className={`font-mono font-semibold ${row.color}`}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Category Score Allocation Ring */}
        <MultiRingCard
          title="Category Breakdown"
          subtitle="Weighted ATS score pillars"
          centerValue={`${overallScore}%`}
          centerLabel="Overall Fit"
          centerColor="text-emerald-400"
          segments={[
            { label: 'Hard Skills (60%)', value: breakdown.hardSkillScore, color: '#EC4899' },
            { label: 'Domain Terms (25%)', value: breakdown.domainScore, color: '#38BDF8' },
            { label: 'Action Verbs (15%)', value: breakdown.verbScore, color: '#FACC15' },
          ]}
        />

        {/* Card 3: Evidence Distribution Ring */}
        <MultiRingCard
          title="Keyword Evidence"
          subtitle="Where JD terms appear"
          centerValue={`${provenPct}%`}
          centerLabel="Proven"
          centerColor="text-cyan-400"
          segments={[
            { label: 'Proven Match', value: provenPct, color: '#38BDF8' },
            { label: 'Skills-Only', value: skillsOnlyPct, color: '#A855F7' },
            { label: 'Missing Gaps', value: missingPct, color: '#F43F5E' },
          ]}
        />

        {/* Card 4: Tailoring Uplift Potential Ring */}
        <MultiRingCard
          title="Alignment Potential"
          subtitle="After closing top gaps"
          centerValue={`${projectedScore}%`}
          centerLabel="Projected"
          centerColor="text-emerald-400"
          segments={[
            { label: 'Current Score', value: overallScore, color: '#4ADE80' },
            { label: 'Est. Uplift', value: estimatedLift, color: '#FDBA74' },
            {
              label: 'Remaining Headroom',
              value: Math.max(0, 100 - projectedScore),
              color: '#334155',
            },
          ]}
        />
      </div>

      {/* Bottom Full-Width Glowing Area Chart (mirrors BlockAI bottom ROI chart) */}
      <div className="rounded-2xl border border-[#1E293B] bg-[#111827] p-5 shadow-lg">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-[#0B101D] p-1">
            {(
              [
                { id: 'lift', label: 'Score Lift Trajectory' },
                { id: 'coverage', label: 'Category Coverage' },
                { id: 'priority', label: 'ATS Readiness Curve' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  chartTab === tab.id
                    ? 'bg-[#1E293B] text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {topMissingTerms.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              <span>
                Adding <strong className="font-mono text-cyan-300">{topMissingTerms.join(', ')}</strong>{' '}
                lifts match from <strong className="font-mono text-amber-400">{overallScore}%</strong> →{' '}
                <strong className="font-mono text-emerald-400">{projectedScore}%</strong>
              </span>
            </div>
          )}
        </div>

        <div className="relative h-44 w-full overflow-hidden rounded-xl border border-[#1E293B]/80 bg-[#0B101D]/80 p-2">
          <svg
            viewBox="0 0 900 160"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="strokeSplit" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F43F5E" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#22C55E" />
              </linearGradient>
              <linearGradient id="areaFill" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.22" />
                <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#22C55E" stopOpacity="0.28" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[32, 64, 96, 128].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="900"
                y2={y}
                stroke="#1E293B"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
            ))}

            <path d={areaPath} fill="url(#areaFill)" />
            <path
              d={curvePath}
              fill="none"
              stroke="url(#strokeSplit)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          {/* Floating Tooltip Card like screenshot */}
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-xl border border-[#1E293B] bg-[#111827]/95 px-3.5 py-2 text-[11px] shadow-xl">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Projected Match:
              </span>
              <span className="font-mono font-bold text-emerald-400">{projectedScore}%</span>
            </div>
            <div className="mt-1 flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                Current Baseline:
              </span>
              <span className="font-mono font-semibold text-rose-300">{overallScore}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}