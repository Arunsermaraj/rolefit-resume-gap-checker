'use client';

import { useEffect, useRef, useState } from 'react';
import type { GapAnalysisResult } from '@/lib/nlpEngine';

interface AtsScoreBannerProps {
  analysis: GapAnalysisResult;
}

export function AtsScoreBanner({ analysis }: AtsScoreBannerProps) {
  const { overallScore, breakdown, summaryCounts } = analysis;
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [progress, setProgress] = useState(0);

  // Trigger scoring animation when scrolling down into the ATS audit section
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setInView(true);
      setProgress(1);
      return;
    }

    setInView(false);
    setProgress(0);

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
  }, [analysis]);

  // Smooth 1600ms cubic ease-out number count-up once visible
  useEffect(() => {
    if (!inView) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(1);
      return;
    }

    const durationMs = 1600;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);

      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setProgress(1);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [inView, analysis]);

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

  const pillars = [
    {
      label: 'Hard skills',
      weight: '60% weight',
      score: breakdown.hardSkillScore,
    },
    {
      label: 'Domain terms',
      weight: '25% weight',
      score: breakdown.domainScore,
    },
    {
      label: 'Action verbs',
      weight: '15% weight',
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

  const displayedOverallScore = Math.round(overallScore * progress);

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
          <div className="text-xs font-medium text-[#94A3B8]">
            Score breakdown by evidence category
          </div>

          <div className="space-y-3.5">
            {pillars.map((pillar, idx) => {
              const targetScale = Math.max(0, Math.min(1, pillar.score / 100));
              const displayedPillarScore = Math.round(pillar.score * progress);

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
                        transform: `scaleX(${inView ? targetScale : 0})`,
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
              {Math.round(item.value * progress)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}