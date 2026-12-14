'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { GapAnalysisResult } from '@/lib/nlpEngine';

interface AtsScoreBannerProps {
  analysis: GapAnalysisResult;
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  if (typeof window === 'undefined') return () => {};
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getReducedMotionSnapshot() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
}

export function AtsScoreBanner({ analysis }: AtsScoreBannerProps) {
  const { overallScore, breakdown, summaryCounts } = analysis;
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [progress, setProgress] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  // Trigger the count-up when the audit scrolls into view.
  useEffect(() => {
    if (reducedMotion) return;
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [analysis, reducedMotion]);

  // Smooth 1600ms cubic ease-out number count-up. State is only written from
  // the animation frame callback, never synchronously during the effect.
  useEffect(() => {
    if (!inView || reducedMotion) return;

    const durationMs = 1600;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      setProgress(1 - Math.pow(1 - t, 3));
      if (t < 1) frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [inView, analysis, reducedMotion]);

  const effectiveProgress = reducedMotion ? 1 : progress;

  const verdictText =
    overallScore >= 80
      ? 'Strong evidence alignment across the primary requirements of this role.'
      : overallScore >= 55
        ? 'Moderate alignment. Weaving the missing terms into experience bullets will lift your fit.'
        : 'Low alignment. Core technical skills and domain terms from the posting are missing.';

  const scoreColor =
    overallScore >= 75
      ? 'text-[#34D399]'
      : overallScore >= 45
        ? 'text-[#E2A84B]'
        : 'text-[#FB7185]';

  // Nominal weights are redistributed across the categories actually present
  // in this JD, so show the effective weight instead of a misleading 60/25/15.
  const hasHardSkills = analysis.results.some((r) => r.category === 'hard_skill');
  const hasDomainTerms = analysis.results.some((r) => r.category === 'domain_term');
  const hasActionVerbs = analysis.results.some((r) => r.category === 'action_verb');
  const activeWeight =
    (hasHardSkills ? 0.6 : 0) +
    (hasDomainTerms ? 0.25 : 0) +
    (hasActionVerbs ? 0.15 : 0);
  const weightLabel = (nominal: number, present: boolean) =>
    present && activeWeight > 0
      ? `${Math.round((nominal / activeWeight) * 100)}% weight`
      : 'Not scored';
  const isRedistributed = activeWeight > 0 && activeWeight < 1;

  const pillars = [
    {
      label: 'Hard skills',
      weight: weightLabel(0.6, hasHardSkills),
      score: breakdown.hardSkillScore,
    },
    {
      label: 'Domain terms',
      weight: weightLabel(0.25, hasDomainTerms),
      score: breakdown.domainScore,
    },
    {
      label: 'Action verbs',
      weight: weightLabel(0.15, hasActionVerbs),
      score: breakdown.verbScore,
    },
  ];

  const counters = [
    {
      label: 'Proven in experience',
      value: summaryCounts.strongMatch,
      tone: 'text-[#34D399]',
    },
    {
      label: 'Skills list only',
      value: summaryCounts.skillsOnly,
      tone: 'text-[#FBBF24]',
    },
    {
      label: 'Missing from resume',
      value: summaryCounts.missing,
      tone: 'text-[#FB7185]',
    },
    {
      label: 'High-priority gaps',
      value: summaryCounts.highPriorityMissing,
      tone: 'text-[#E2A84B]',
    },
  ];

  const displayedOverallScore = Math.round(overallScore * effectiveProgress);

  return (
    <section
      ref={sectionRef}
      id="ats-score"
      aria-labelledby="ats-score-heading"
      className="border border-[#263345] bg-[#131C26]"
    >
      {/* Top Score & Category Bars */}
      <div className="grid grid-cols-1 divide-y divide-[#263345] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Overall Score Cell */}
        <div className="flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2
              id="ats-score-heading"
              className="font-editorial text-2xl font-normal text-[#F3F4F6]"
            >
              ATS compatibility audit
            </h2>
            <p className="mt-1.5 max-w-[44ch] text-xs leading-relaxed text-[#94A3B8]">
              {verdictText}
            </p>
          </div>

          <div className="mt-6 flex items-baseline gap-3">
            <span className={`tabular-metrics text-5xl font-bold tracking-tight ${scoreColor}`}>
              {displayedOverallScore}%
            </span>
            <span className="text-xs text-[#94A3B8]">overall role fit</span>
          </div>
        </div>

        {/* GPU-Composited Pillar Breakdown */}
        <div className="space-y-4 p-6 lg:col-span-7">
          <div>
            <div className="text-xs font-medium text-[#94A3B8]">
              Score breakdown by evidence category
            </div>
            {isRedistributed && (
              <div className="mt-1 text-[11px] text-[#94A3B8]">
                Weights redistributed across the categories present in this job description.
              </div>
            )}
          </div>

          <div className="space-y-3.5">
            {pillars.map((pillar, idx) => {
              const targetScale = Math.max(0, Math.min(1, pillar.score / 100));
              const displayedPillarScore = Math.round(pillar.score * effectiveProgress);
              const barScale = reducedMotion ? targetScale : inView ? targetScale : 0;

              return (
                <div key={pillar.label}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#F3F4F6]">
                        {pillar.label}
                      </span>
                      <span className="text-[#94A3B8]">{pillar.weight}</span>
                    </div>
                    <span className="tabular-metrics font-semibold text-[#E2A84B]">
                      {displayedPillarScore}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden bg-[#0B1117]">
                    <div
                      className="h-full w-full origin-left bg-[#E2A84B] transition-transform duration-[1600ms] ease-[cubic-bezier(0.33,1,0.68,1)]"
                      style={{
                        transform: `scaleX(${barScale})`,
                        transitionDelay: `${idx * 180}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom 4-Column Evidence Strip */}
      <dl className="grid grid-cols-2 divide-x divide-y divide-[#263345] border-t border-[#263345] bg-[#0F1722] sm:grid-cols-4 sm:divide-y-0">
        {counters.map((item) => (
          <div key={item.label} className="px-5 py-3.5">
            <dt className="text-xs text-[#94A3B8]">{item.label}</dt>
            <dd className={`tabular-metrics mt-1 text-xl font-bold ${item.tone}`}>
              {Math.round(item.value * effectiveProgress)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
