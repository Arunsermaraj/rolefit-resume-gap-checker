'use client';

import {
  Sparkles,
  LayoutDashboard,
  Target,
  FileText,
  Wand2,
  History,
  ShieldCheck,
  FileDown,
} from 'lucide-react';

interface SidebarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onLoadSample: () => void;
  onToggleHistory: () => void;
  onExportReport?: () => void;
  historyCount: number;
  resumeFileName?: string;
}

export function Sidebar({
  activeSection,
  onNavigate,
  onLoadSample,
  onToggleHistory,
  onExportReport,
  historyCount,
  resumeFileName,
}: SidebarProps) {
  const navItems = [
    { id: 'workspace', label: 'Resume & JD Input', icon: LayoutDashboard },
    { id: 'overview', label: 'Match & Donut Rings', icon: Target },
    { id: 'matrix', label: 'Keyword Gap Matrix', icon: FileText },
    { id: 'builder', label: 'Tailored Resume Draft', icon: Wand2 },
  ];

  return (
    <aside className="no-print flex w-full flex-col justify-between border-b border-[#1E293B] bg-[#0E1424] p-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 font-mono text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20">
            RF
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">
              RoleFit <span className="text-cyan-400">AI</span>
            </div>
            <div className="font-mono text-[10px] text-slate-400">v2.0 • Local ATS Studio</div>
          </div>
        </div>

        {/* Active Resume Card (mirrors wallet card in screenshot) */}
        <div className="rounded-xl border border-[#1E293B] bg-[#131B2E] p-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 shrink-0 rounded-lg bg-gradient-to-tr from-indigo-500 via-cyan-400 to-emerald-400 p-[1px]">
              <div className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#0E1424] font-mono text-[11px] font-bold text-cyan-300">
                PDF
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-mono text-xs font-semibold text-cyan-300">
                {resumeFileName || 'No file loaded'}
              </div>
              <div className="text-[11px] text-slate-400">100% Local Browser</div>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
            Analysis Panel
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#162138] text-cyan-400 shadow-inner'
                    : 'text-slate-400 hover:bg-[#131B2E] hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-cyan-400" />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onToggleHistory}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-slate-400 transition hover:bg-[#131B2E] hover:text-slate-200"
          >
            <span className="flex items-center gap-3">
              <History className="h-4 w-4 shrink-0" />
              Saved Snapshots
            </span>
            <span className="rounded-md bg-[#1E293B] px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
              {historyCount}
            </span>
          </button>

          {onExportReport && (
            <button
              type="button"
              onClick={onExportReport}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-400 transition hover:bg-[#131B2E] hover:text-slate-200"
            >
              <FileDown className="h-4 w-4 shrink-0" />
              <span>Export PDF Report</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="mt-6 space-y-3 border-t border-[#1E293B] pt-4">
        <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Zero Server Upload
          </span>
          <span className="font-mono text-[10px] text-slate-500">LOCAL</span>
        </div>

        <button
          type="button"
          onClick={onLoadSample}
          className="glow-cyan flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
        >
          <Sparkles className="h-4 w-4" />
          Load Sample Demo
        </button>
      </div>
    </aside>
  );
}