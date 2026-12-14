'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, Loader2, FileText } from 'lucide-react';

interface LiveLoadingScreenProps {
  visible: boolean;
  mode?: 'boot' | 'analyzing';
}

const BOOT_STEPS = [
  'Initializing local browser parser',
  'Loading weighted skill and verb taxonomy',
  'Preparing one-page ivory print typesetter',
];

const ANALYZE_STEPS = [
  'Scanning resume sections and job requirements',
  'Scoring hard skills, domain terms, and action verbs',
  'Assembling keyword gap audit and templates',
];

export function LiveLoadingScreen({
  visible,
  mode = 'boot',
}: LiveLoadingScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    // Reset from the previous run asynchronously, not during the effect body.
    queueMicrotask(() => {
      if (!cancelled) setProgress(18);
    });

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return Math.min(100, prev + 16);
      });
    }, 55);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [visible, mode]);

  if (!visible) return null;

  const steps = mode === 'boot' ? BOOT_STEPS : ANALYZE_STEPS;
  const activeStepIndex = progress < 42 ? 0 : progress < 78 ? 1 : 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1117]/90 p-4 backdrop-blur-sm">
      <div className="animate-atelier-in w-full max-w-md border border-[#263345] bg-[#131C26] p-7 shadow-2xl">
        {/* Animated Document Scanner Emblem */}
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden border border-[#E2A84B]/50 bg-[#0B1117]">
            <FileText className="h-6 w-6 text-[#94A3B8]" />
            <div className="animate-scan-beam absolute inset-x-0 top-1 h-0.5 bg-[#E2A84B] shadow-[0_0_8px_#E2A84B]" />
          </div>

          <div>
            <div className="text-xs font-medium text-[#E2A84B]">
              {mode === 'boot' ? 'Preparing atelier studio' : 'Running local NLP audit'}
            </div>
            <h2 className="font-editorial mt-0.5 text-2xl leading-tight text-[#F3F4F6]">
              {mode === 'boot'
                ? 'Opening workspace'
                : 'Auditing resume alignment'}
            </h2>
          </div>
        </div>

        {/* GPU-Composited Progress Bar */}
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-[#94A3B8]">Progress</span>
            <span className="tabular-metrics font-semibold text-[#E2A84B]">
              {progress}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden bg-[#0B1117]">
            <div
              className="h-full w-full origin-left bg-[#E2A84B] transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out-quint)]"
              style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress / 100))})` }}
            />
          </div>
        </div>

        {/* Step Checklist */}
        <div className="mt-5 space-y-2.5 border border-[#263345] bg-[#0F1722] p-3.5">
          {steps.map((label, idx) => {
            const done = idx < activeStepIndex || progress === 100;
            const current = idx === activeStepIndex && progress < 100;
            return (
              <div key={label} className="flex items-center gap-2.5 text-xs">
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                ) : current ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#E2A84B]" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border border-[#263345]" />
                )}
                <span
                  className={
                    done
                      ? 'text-[#F3F4F6]'
                      : current
                        ? 'font-medium text-[#F3C669]'
                        : 'text-[#94A3B8]'
                  }
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-[#94A3B8]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
          <span>Zero server uploads • Instant local execution</span>
        </div>
      </div>
    </div>
  );
}