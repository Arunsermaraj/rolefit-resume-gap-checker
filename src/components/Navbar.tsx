'use client';

import { ShieldCheck, Sparkles, FileDown, History } from 'lucide-react';

interface NavbarProps {
  onLoadSample: () => void;
  onExportReport?: () => void;
  historyCount?: number;
  onToggleHistory?: () => void;
}

export function Navbar({
  onLoadSample,
  onExportReport,
  historyCount = 0,
  onToggleHistory,
}: NavbarProps) {
  return (
    <header className="no-print sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] font-mono text-sm font-bold text-white">
            RF
          </div>
          <span className="text-base font-semibold tracking-tight text-[#0F172A]">
            RoleFit
          </span>
          <span className="hidden rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] text-[#475569] sm:inline-block">
            v1.0 • Local ATS
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition hover:bg-[#F8FAFC]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
            Load Sample Data
          </button>

          {onToggleHistory && (
            <button
              type="button"
              onClick={onToggleHistory}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] md:inline-flex"
            >
              <History className="h-3.5 w-3.5" />
              <span>History</span>
              <span className="rounded bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[11px] text-[#0F172A]">
                {historyCount}
              </span>
            </button>
          )}

          {onExportReport && (
            <button
              type="button"
              onClick={onExportReport}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] sm:inline-flex"
            >
              <FileDown className="h-3.5 w-3.5" />
              Export
            </button>
          )}

          <div
            title="100% Client-Side Processing — Your resume never leaves your browser."
            className="hidden items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-medium text-[#059669] lg:inline-flex"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Local Only
          </div>
        </div>
      </div>
    </header>
  );
}