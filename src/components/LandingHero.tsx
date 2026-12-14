'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Check, FileText, Plus, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';

interface LandingHeroProps {
  onStart: (targetSection?: string) => void;
  onLoadSampleAndStart: () => void;
}

export function LandingHero({
  onStart,
  onLoadSampleAndStart,
}: LandingHeroProps) {
  const [bulletInserted, setBulletInserted] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B1117] text-[#F3F4F6]">
      {/* Top Navigation Bar */}
      <header className="border-b border-[#263345] bg-[#0B1117]/90 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/rolefit-mark.png"
              alt=""
              width={40}
              height={40}
              priority
              className="h-10 w-10 shrink-0 border border-[#E2A84B]/40"
            />
            <div>
              <span className="text-base font-semibold tracking-tight text-[#F3F4F6]">
                RoleFit
              </span>
              <span className="ml-2 hidden text-xs text-[#94A3B8] sm:inline">
                Atelier Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 border border-[#263345] bg-[#131C26] px-3 py-1.5 text-xs text-[#94A3B8]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
            <span>100% browser-local privacy</span>
          </div>
        </div>
      </header>

      {/* Main Editorial Split Hero */}
      <main className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-6">
            <div className="animate-stagger-1 inline-flex items-center gap-2 border border-[#E2A84B]/30 bg-[#E2A84B]/10 px-3 py-1 text-xs font-medium text-[#F3C669]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Evidence-weighted ATS audit &amp; 1-page typesetter</span>
            </div>

            <h1 className="animate-stagger-2 font-editorial text-4xl leading-[1.12] font-normal tracking-tight text-[#F3F4F6] sm:text-5xl">
              Craft a resume tuned to the exact language of the role.
            </h1>

            <p className="animate-stagger-3 max-w-[56ch] text-base leading-relaxed text-[#94A3B8]">
              Measure how well your project bullets back up your skills, uncover
              high-priority keyword gaps, and export a print-ready one-page PDF
              without sending a single byte to external servers.
            </p>

            <div className="animate-stagger-4 flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => onStart('workspace')}
                className="inline-flex items-center gap-2 bg-[#E2A84B] px-5 py-3 text-sm font-semibold text-[#0B1117] transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:bg-[#F0B95E] active:scale-[0.985]"
              >
                <FileText className="h-4 w-4" />
                Open your resume
              </button>

              <button
                type="button"
                onClick={onLoadSampleAndStart}
                className="inline-flex items-center gap-2 border border-[#263345] bg-[#131C26] px-5 py-3 text-sm font-medium text-[#F3F4F6] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B]/60 hover:bg-[#1A2533] active:scale-[0.985]"
              >
                Try sample resume
              </button>
            </div>

            {/* 3 Feature Pillars */}
            <dl className="animate-stagger-4 grid grid-cols-1 gap-4 border-t border-[#263345] pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold text-[#F3F4F6]">
                  Proof-first scoring
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  Skills verified inside experience bullets outrank standalone lists.
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#F3F4F6]">
                  Zero false positives
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  Word-boundary matching separates Java from JavaScript cleanly.
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-[#F3F4F6]">
                  Four print layouts
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                  Preview live on archival ivory paper and export clean A4 PDFs.
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Column: Illuminated Proofing Specimen */}
          <div className="animate-stagger-3 lg:col-span-6">
            <div className="border border-[#263345] bg-[#131C26] p-1.5 shadow-2xl">
              {/* Specimen Top Bar */}
              <div className="flex items-center justify-between border-b border-[#263345] bg-[#0F1722] px-5 py-3.5">
                <div>
                  <div className="text-xs font-semibold text-[#F3F4F6]">
                    Live proofing specimen
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    Target role: Senior Backend Engineer
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#94A3B8]">ATS fit score</div>
                  <div className="tabular-metrics text-xl font-bold text-[#E2A84B]">
                    {bulletInserted ? '88%' : '64%'}
                  </div>
                </div>
              </div>

              {/* Specimen Body */}
              <div className="space-y-5 p-5">
                {/* Extracted Keywords */}
                <div>
                  <div className="mb-2 text-xs font-medium text-[#94A3B8]">
                    Extracted job requirements
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-1 font-medium text-[#34D399]">
                      <Check className="h-3.5 w-3.5" />
                      Python (proven)
                    </span>
                    <span className="inline-flex items-center gap-1.5 border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-1 font-medium text-[#34D399]">
                      <Check className="h-3.5 w-3.5" />
                      PostgreSQL (proven)
                    </span>
                    <span className="inline-flex items-center gap-1.5 border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-2.5 py-1 font-medium text-[#FBBF24]">
                      Docker (skills only)
                    </span>
                    {bulletInserted ? (
                      <span className="animate-proof-bullet inline-flex items-center gap-1.5 border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-1 font-medium text-[#34D399]">
                        <Check className="h-3.5 w-3.5" />
                        Kubernetes (proven)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 border border-[#FB7185]/35 bg-[#FB7185]/10 px-2.5 py-1 font-medium text-[#FB7185]">
                        Kubernetes (missing)
                      </span>
                    )}
                  </div>
                </div>

                {/* Illuminated Ivory Resume Sheet Excerpt */}
                <div className="border border-[#E2DDD2] bg-[#FDFCF9] p-4 text-[#0F172A]">
                  <div className="flex items-baseline justify-between border-b border-slate-300 pb-2">
                    <div className="font-editorial text-base font-semibold text-[#0F172A]">
                      Alex Mercer
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Experience excerpt
                    </div>
                  </div>

                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-800">
                    <li className="flex gap-2">
                      <span className="font-bold text-slate-500">•</span>
                      <span>
                        Built ingestion services in{' '}
                        <strong className="font-semibold text-emerald-700">
                          Python
                        </strong>{' '}
                        backed by{' '}
                        <strong className="font-semibold text-emerald-700">
                          PostgreSQL
                        </strong>{' '}
                        handling 18,000 events per minute.
                      </span>
                    </li>

                    {bulletInserted && (
                      <li className="animate-proof-bullet animate-proof-highlight flex gap-2 px-2 py-1.5 text-slate-900">
                        <span className="font-bold text-amber-700">•</span>
                        <span>
                          Orchestrated multi-service deployments on{' '}
                          <strong className="font-semibold text-emerald-700">
                            Kubernetes
                          </strong>{' '}
                          and Docker, cutting release rollback time by 40%.
                        </span>
                      </li>
                    )}
                  </ul>
                </div>

                {/* Interactive Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#263345] pt-4">
                  <span className="text-xs text-[#94A3B8]">
                    {bulletInserted
                      ? 'Kubernetes is now verified in experience.'
                      : 'Test inserting evidence for a missing skill:'}
                  </span>

                  {bulletInserted ? (
                    <button
                      type="button"
                      onClick={() => setBulletInserted(false)}
                      className="inline-flex items-center gap-1.5 border border-[#263345] bg-[#1A2533] px-3 py-1.5 text-xs font-medium text-[#F3F4F6] transition-[transform,border-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] active:scale-[0.985]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset specimen
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBulletInserted(true)}
                      className="inline-flex items-center gap-1.5 bg-[#E2A84B] px-3.5 py-1.5 text-xs font-semibold text-[#0B1117] transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:bg-[#F0B95E] active:scale-[0.985]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Insert evidence bullet
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Brand footer — full Atelier Studio logo */}
      <footer className="border-t border-[#263345] bg-[#0F1722]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-6 py-10 sm:flex-row sm:justify-center sm:gap-10">
          <Image
            src="/brand/rolefit-logo.png"
            alt="RoleFit — Atelier Studio, Resume Alignment Studio"
            width={180}
            height={222}
            className="h-auto w-[132px] border border-[#263345] sm:w-[180px]"
          />
          <div className="max-w-xs text-center sm:text-left">
            <p className="font-editorial text-xl font-normal text-[#F3F4F6]">
              The atelier standard for resumes.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
              Evidence-weighted keyword audits and one-page A4 typesetting, composed
              entirely in your browser.
            </p>
            <p className="mt-3 text-[11px] tracking-[0.18em] text-[#E2A84B] uppercase">
              Private by design · Local by default
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}