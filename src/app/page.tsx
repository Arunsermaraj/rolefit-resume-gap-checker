'use client';

import { useEffect, useState } from 'react';
import { X, Trash2, Clock, Search, Bell } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { InputWorkspace } from '@/components/InputWorkspace';
import { ScoreOverview } from '@/components/ScoreOverview';
import { KeywordMatrix } from '@/components/KeywordMatrix';
import { AnnotatedPreview } from '@/components/AnnotatedPreview';
import { TailoredResumeBuilder } from '@/components/TailoredResumeBuilder';
import { BulletHelperModal } from '@/components/BulletHelperModal';
import { analyzeGap, type GapAnalysisResult, type KeywordResult } from '@/lib/nlpEngine';
import { ROLE_PRESETS, SAMPLE_RESUME } from '@/lib/sampleData';

interface HistoryEntry {
  id: string;
  timestamp: string;
  resumeLabel: string;
  jdLabel: string;
  score: number;
  missingCount: number;
  resumeText: string;
  jdText: string;
  analysis: GapAnalysisResult;
}

const HISTORY_STORAGE_KEY = 'rolefit_analysis_history_v1';

export default function HomePage() {
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState<string | undefined>(undefined);
  const [resumeWarning, setResumeWarning] = useState<string | undefined>(undefined);
  const [jdText, setJdText] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('custom');
  const [analysis, setAnalysis] = useState<GapAnalysisResult | null>(null);
  const [selectedGapItem, setSelectedGapItem] = useState<KeywordResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('workspace');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as HistoryEntry[];
        if (Array.isArray(parsed)) {
          setHistory(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistHistory = (next: HistoryEntry[]) => {
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleNavigate = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLoadSample = () => {
    const defaultPreset = ROLE_PRESETS[0];
    setResumeText(SAMPLE_RESUME);
    setResumeFileName('alex-mercer-resume.txt');
    setResumeWarning(undefined);
    setSelectedPresetId(defaultPreset.id);
    setJdText(defaultPreset.jdSample);
    setAnalysis(null);
    setSelectedGapItem(null);
    setStatusMessage('Loaded sample resume and Senior Backend Engineer JD.');
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (presetId === 'custom') return;
    const found = ROLE_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setJdText(found.jdSample);
      setAnalysis(null);
      setSelectedGapItem(null);
      setStatusMessage(`Loaded "${found.label}" sample job description.`);
    }
  };

  const handleClearAll = () => {
    setResumeText('');
    setResumeFileName(undefined);
    setResumeWarning(undefined);
    setJdText('');
    setSelectedPresetId('custom');
    setAnalysis(null);
    setSelectedGapItem(null);
    setStatusMessage(null);
  };

  const handleAnalyze = () => {
    const start = performance.now();
    const result = analyzeGap(resumeText, jdText);
    const elapsedMs = (performance.now() - start).toFixed(1);
    setAnalysis(result);
    setSelectedGapItem(null);
    setActiveSection('overview');
    setStatusMessage(`Analyzed in ${elapsedMs} ms • ${result.results.length} terms evaluated.`);

    const presetObj = ROLE_PRESETS.find((p) => p.id === selectedPresetId);
    const firstJdLine =
      jdText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find(Boolean) || 'Custom Role';
    const entry: HistoryEntry = {
      id: `${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      resumeLabel: resumeFileName || 'Pasted Resume',
      jdLabel: presetObj ? presetObj.label : firstJdLine.slice(0, 36),
      score: result.overallScore,
      missingCount: result.summaryCounts.missing,
      resumeText,
      jdText,
      analysis: result,
    };

    persistHistory([entry, ...history].slice(0, 8));
  };

  const handleRestoreHistory = (item: HistoryEntry) => {
    setResumeText(item.resumeText);
    setResumeFileName(item.resumeLabel);
    setResumeWarning(undefined);
    setJdText(item.jdText);
    setSelectedPresetId('custom');
    setAnalysis(item.analysis);
    setIsHistoryOpen(false);
    setStatusMessage(`Restored snapshot from ${item.timestamp} (${item.jdLabel}).`);
  };

  const handleClearHistory = () => {
    persistHistory([]);
    setStatusMessage('Cleared saved local analysis history.');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0B101D] text-slate-100 lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onLoadSample={handleLoadSample}
        onToggleHistory={() => setIsHistoryOpen((prev) => !prev)}
        onExportReport={analysis ? () => window.print() : undefined}
        historyCount={history.length}
        resumeFileName={resumeFileName}
      />

      <div className="flex-1 overflow-x-hidden">
        <header className="no-print sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0B101D]/90 px-6 py-3.5 backdrop-blur">
          <div>
            <h1 className="text-base font-semibold text-white">
              Resume Alignment &amp; Template Studio
            </h1>
            <p className="text-[11px] text-slate-400">
              Upload resume &amp; job role → view fit % &amp; missing items → update score &amp; pick template
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {analysis && (
              <div className="hidden items-center gap-1 rounded-xl border border-[#1E293B] bg-[#111827] p-1 md:flex">
                <button
                  type="button"
                  onClick={() => handleNavigate('overview')}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-[#1E293B] hover:text-cyan-300"
                >
                  Fit %
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('matrix')}
                  className="rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-[#1E293B] hover:text-rose-300"
                >
                  What to Add
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('builder')}
                  className="rounded-lg bg-cyan-500/15 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
                >
                  Templates
                </button>
              </div>
            )}

            <div className="hidden items-center gap-2 rounded-xl border border-[#1E293B] bg-[#111827] px-3 py-1.5 text-xs text-slate-400 sm:flex">
              <Search className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono text-[11px]">
                {analysis
                  ? `${analysis.overallScore}% Fit • ${analysis.summaryCounts.missing} To Add`
                  : 'Ready to scan resume & JD'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              title="Recent Analyses"
              className="relative rounded-xl border border-[#1E293B] bg-[#111827] p-2 text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
            >
              <Bell className="h-4 w-4" />
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-cyan-400" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
          <div
            id="workspace"
            className="rounded-2xl border border-[#1E293B] bg-[#111827] p-1 shadow-lg transition-all duration-300 [&_.bg-white]:!bg-[#111827] [&_.bg-\[\#F8FAFC\]]:!bg-[#0E1424] [&_.border-\[\#E2E8F0\]]:!border-[#1E293B] [&_.text-\[\#0F172A\]]:!text-slate-100 [&_.text-\[\#475569\]]:!text-slate-400 [&_textarea]:!bg-[#0B101D] [&_textarea]:!text-slate-100 [&_select]:!bg-[#0B101D] [&_select]:!text-slate-100"
          >
            <InputWorkspace
              resumeText={resumeText}
              resumeFileName={resumeFileName}
              resumeWarning={resumeWarning}
              jdText={jdText}
              selectedPresetId={selectedPresetId}
              onResumeChange={(text, fileName, warning) => {
                setResumeText(text);
                setResumeFileName(fileName);
                setResumeWarning(warning);
                setAnalysis(null);
              }}
              onJdChange={(text) => {
                setJdText(text);
                setSelectedPresetId('custom');
                setAnalysis(null);
              }}
              onSelectPreset={handleSelectPreset}
              onClearAll={handleClearAll}
              onAnalyze={handleAnalyze}
            />
          </div>

          {analysis && (
            <section className="space-y-6">
              <ScoreOverview analysis={analysis} />

              <div
                id="matrix"
                className="transition-all duration-300 [&_.bg-white]:!bg-[#111827] [&_.bg-\[\#F8FAFC\]]:!bg-[#0E1424] [&_.border-\[\#E2E8F0\]]:!border-[#1E293B] [&_.border-\[\#F1F5F9\]]:!border-[#1E293B] [&_.text-\[\#0F172A\]]:!text-slate-100 [&_.text-\[\#475569\]]:!text-slate-400"
              >
                <KeywordMatrix
                  results={analysis.results}
                  onSelectMissingTerm={(item) => setSelectedGapItem(item)}
                />
              </div>

              <div className="transition-all duration-300 [&_.bg-white]:!bg-[#111827] [&_.bg-\[\#F8FAFC\]\/70]:!bg-[#0B101D] [&_.border-\[\#E2E8F0\]]:!border-[#1E293B] [&_.text-\[\#0F172A\]]:!text-slate-100 [&_.text-\[\#475569\]]:!text-slate-400">
                <AnnotatedPreview
                  resumeText={resumeText}
                  results={analysis.results}
                  onSelectMissingTerm={(item) => setSelectedGapItem(item)}
                />
              </div>

              <div id="builder" className="transition-all duration-300">
                <TailoredResumeBuilder
                  resumeText={resumeText}
                  jdText={jdText}
                  results={analysis.results}
                  initialScore={analysis.overallScore}
                />
              </div>
            </section>
          )}

          {statusMessage && (
            <div className="rounded-xl border border-[#1E293B] bg-[#111827] px-4 py-3 font-mono text-xs text-cyan-300">
              {statusMessage}
            </div>
          )}
        </main>
      </div>

      {isHistoryOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setIsHistoryOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-sm flex-col border-l border-[#1E293B] bg-[#0E1424] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#1E293B] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-white">Recent Analyses</h2>
                <p className="text-xs text-slate-400">Stored locally in your browser</p>
              </div>
              <div className="flex items-center gap-1">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    title="Clear history"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(false)}
                  aria-label="Close history drawer"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#1E293B] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-xs text-slate-400">
                <Clock className="mb-2 h-6 w-6 text-slate-500" />
                <p>No saved runs yet.</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Click Analyze Keyword Gap to record a local snapshot.
                </p>
              </div>
            ) : (
              <div className="flex-1 space-y-2.5 overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleRestoreHistory(item)}
                    className="w-full rounded-xl border border-[#1E293B] bg-[#111827] p-3 text-left transition hover:border-cyan-500/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-white">
                        {item.jdLabel}
                      </span>
                      <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                        {item.score}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate">{item.resumeLabel}</span>
                      <span className="font-mono">
                        {item.missingCount} gaps • {item.timestamp}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      <BulletHelperModal
        selectedTerm={selectedGapItem}
        onClose={() => setSelectedGapItem(null)}
      />
    </div>
  );
}