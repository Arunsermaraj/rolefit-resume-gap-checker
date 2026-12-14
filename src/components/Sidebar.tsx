'use client';

import Image from 'next/image';
import {
  FileText,
  Gauge,
  ListChecks,
  FileOutput,
  Sparkles,
  History,
  ArrowLeft,
  ShieldCheck,
  Download,
} from 'lucide-react';

interface SidebarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onLoadSample: () => void;
  onToggleHistory: () => void;
  onExportReport?: () => void;
  onBackHome: () => void;
  hasAnalysis: boolean;
  historyCount: number;
  resumeFileName?: string;
}

export function Sidebar({
  activeSection,
  onNavigate,
  onLoadSample,
  onToggleHistory,
  onExportReport,
  onBackHome,
  hasAnalysis,
  historyCount,
  resumeFileName,
}: SidebarProps) {
  const navItems = [
    {
      id: 'workspace',
      label: 'Resume & job input',
      icon: FileText,
      enabled: true,
    },
    {
      id: 'ats-score',
      label: 'ATS compatibility',
      icon: Gauge,
      enabled: hasAnalysis,
    },
    {
      id: 'matrix',
      label: 'Keyword gap audit',
      icon: ListChecks,
      enabled: hasAnalysis,
    },
    {
      id: 'builder',
      label: 'Typeset & export PDF',
      icon: FileOutput,
      enabled: hasAnalysis,
    },
  ];

  return (
    <aside className="no-print flex w-full flex-col border-b border-[#263345] bg-[#0F1722] lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[#263345] px-5 py-4">
          <button
            type="button"
            onClick={onBackHome}
            className="group flex items-center gap-2.5 text-left"
          >
            <Image
              src="/brand/rolefit-mark.png"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 border border-[#E2A84B]/50 transition-colors duration-[var(--duration-fast)] group-hover:border-[#E2A84B]"
            />
            <div>
              <div className="text-sm font-semibold tracking-tight text-[#F3F4F6]">
                RoleFit
              </div>
              <div className="text-[11px] text-[#94A3B8]">
                Atelier Studio
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            title="Return to overview"
            className="inline-flex items-center gap-1 border border-[#263345] bg-[#131C26] px-2 py-1 text-[11px] font-medium text-[#94A3B8] transition-[transform,border-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B]/60 hover:text-[#F3F4F6] active:scale-[0.985]"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Home</span>
          </button>
        </div>

        {/* Active File Status */}
        <div className="border-b border-[#263345] bg-[#131C26]/70 px-5 py-3">
          <div className="text-[11px] font-medium text-[#94A3B8]">
            Active document
          </div>
          <div className="mt-0.5 truncate text-xs font-medium text-[#F3F4F6]">
            {resumeFileName || 'No file loaded yet'}
          </div>
        </div>

        {/* Studio Section Navigation */}
        <nav aria-label="Studio sections" className="space-y-1.5 p-3">
          <div className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-[#94A3B8] uppercase">
            Workflow
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => onNavigate(item.id)}
                className={`relative flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-xs font-medium transition-[background-color,color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] ${
                  !item.enabled
                    ? 'cursor-not-allowed text-[#475569]'
                    : isActive
                      ? 'bg-[#1A2533] text-[#F3C669]'
                      : 'text-[#94A3B8] hover:bg-[#131C26] hover:text-[#F3F4F6]'
                }`}
              >
                {isActive && item.enabled && (
                  <span className="absolute inset-y-1.5 left-0 w-0.5 bg-[#E2A84B]" />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    !item.enabled
                      ? 'text-[#475569]'
                      : isActive
                        ? 'text-[#E2A84B]'
                        : 'text-[#94A3B8]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Actions */}
        <div className="space-y-2 border-t border-[#263345] p-3">
          <div className="px-2.5 pb-1 text-[11px] font-medium tracking-wider text-[#94A3B8] uppercase">
            Quick actions
          </div>

          <button
            type="button"
            onClick={onLoadSample}
            className="flex w-full items-center gap-2.5 border border-[#263345] bg-[#131C26] px-3 py-2 text-left text-xs font-medium text-[#F3F4F6] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B]/60 hover:bg-[#1A2533] active:scale-[0.985]"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E2A84B]" />
            <span>Load sample resume</span>
          </button>

          <button
            type="button"
            onClick={onToggleHistory}
            className="flex w-full items-center justify-between border border-[#263345] bg-[#131C26] px-3 py-2 text-left text-xs font-medium text-[#F3F4F6] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B]/60 hover:bg-[#1A2533] active:scale-[0.985]"
          >
            <span className="flex items-center gap-2.5">
              <History className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <span>Saved snapshots</span>
            </span>
            {historyCount > 0 && (
              <span className="tabular-metrics bg-[#E2A84B]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#E2A84B]">
                {historyCount}
              </span>
            )}
          </button>

          {hasAnalysis && onExportReport && (
            <button
              type="button"
              onClick={onExportReport}
              className="flex w-full items-center gap-2.5 bg-[#E2A84B] px-3 py-2 text-left text-xs font-semibold text-[#0B1117] transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:bg-[#F0B95E] active:scale-[0.985]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Export 1-page PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Privacy Footer Aligned with the Analyze Keyword Gap Bar */}
      <div className="hidden border-t border-[#263345] px-5 py-4 lg:mt-36 lg:block">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" />
          <span>Local-only NLP engine</span>
        </div>
      </div>
    </aside>
  );
}