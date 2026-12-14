'use client';

import { useCallback, useEffect, useState } from 'react';
import { X, Trash2, Clock, History } from 'lucide-react';
import { LandingHero } from '@/components/LandingHero';
import { Sidebar } from '@/components/Sidebar';
import { InputWorkspace } from '@/components/InputWorkspace';
import { AtsScoreBanner } from '@/components/AtsScoreBanner';
import { KeywordMatrix } from '@/components/KeywordMatrix';
import { AnnotatedPreview } from '@/components/AnnotatedPreview';
import { TailoredResumeBuilder } from '@/components/TailoredResumeBuilder';
import { BulletHelperModal } from '@/components/BulletHelperModal';
import { analyzeGap, type GapAnalysisResult, type KeywordResult } from '@/lib/nlpEngine';
import { ROLE_PRESETS, SAMPLE_RESUME } from '@/lib/sampleData';
import { ALL_ROLE_PRESETS } from '@/data/allRolePresets';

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

/** Validate persisted snapshots so corrupt/old localStorage data cannot crash the UI. */
function readStoredHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry): entry is HistoryEntry => {
        if (!entry || typeof entry !== 'object') return false;
        const e = entry as Partial<HistoryEntry>;
        return (
          typeof e.id === 'string' &&
          typeof e.timestamp === 'string' &&
          typeof e.resumeLabel === 'string' &&
          typeof e.jdLabel === 'string' &&
          typeof e.score === 'number' &&
          typeof e.missingCount === 'number' &&
          typeof e.resumeText === 'string' &&
          typeof e.jdText === 'string' &&
          !!e.analysis &&
          typeof e.analysis.overallScore === 'number' &&
          Array.isArray(e.analysis.results)
        );
      })
      .slice(0, 8);
  } catch {
    return [];
  }
}

function makeHistoryId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function HomePage() {
  const [showLanding, setShowLanding] = useState(true);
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
  const [resumePdfExporter, setResumePdfExporter] = useState<(() => void) | null>(null);

  useEffect(() => {
    // Read external storage outside the synchronous effect body to avoid a
    // cascading render on mount (and to keep SSR/client hydration identical).
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setHistory(readStoredHistory());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const closeBulletModal = useCallback(() => setSelectedGapItem(null), []);

  useEffect(() => {
    if (!isHistoryOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      // Escape should close only the topmost overlay, not both at once.
      if (event.key === 'Escape' && !selectedGapItem) {
        setIsHistoryOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHistoryOpen, selectedGapItem]);

  const persistHistory = (next: HistoryEntry[]) => {
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Quota exceeded / storage disabled: retry with fewer snapshots, and
      // tell the user instead of silently pretending the save succeeded.
      const trimmed = next.slice(0, 3);
      try {
        window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
        setHistory(trimmed);
      } catch {
        setStatusMessage(
          'Could not save snapshots locally — browser storage is full or disabled.'
        );
      }
    }
  };

  const handleEnterWorkspace = (targetSection = 'workspace') => {
    // Entering the workspace is an instant local state change; no overlay timer.
    setShowLanding(false);
    setActiveSection(targetSection);

    if (targetSection !== 'workspace') {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetSection);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }
  };

  const handleLoadSampleAndEnter = () => {
    const defaultPreset = ROLE_PRESETS[0];
    setResumeText(SAMPLE_RESUME);
    setResumeFileName('alex-mercer-resume.txt');
    setResumeWarning(undefined);
    setSelectedPresetId(defaultPreset.id);
    setJdText(defaultPreset.jdSample);
    setAnalysis(null);
    setSelectedGapItem(null);
    setStatusMessage('Loaded sample resume and Senior Backend Engineer job description.');
    handleEnterWorkspace('workspace');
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
    setStatusMessage('Loaded sample resume and Senior Backend Engineer job description.');
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (presetId === 'custom') return;
    const found =
      ROLE_PRESETS.find((p) => p.id === presetId) ||
      ALL_ROLE_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setJdText(found.jdSample);
      setAnalysis(null);
      setSelectedGapItem(null);
      setStatusMessage(`Loaded "${found.label}" job description.`);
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
    // analyzeGap is fully synchronous (<5 ms). Showing a full-screen 420 ms
    // "analysis" overlay was fake latency on a local, instant operation.
    const start = performance.now();
    const result = analyzeGap(resumeText, jdText);
    const elapsedMs = (performance.now() - start).toFixed(1);

    setAnalysis(result);
    setSelectedGapItem(null);
    setActiveSection('ats-score');
    setStatusMessage(
      `Analyzed in ${elapsedMs} ms: ${result.overallScore}% fit with ${result.summaryCounts.missing} missing items.`
    );

    const presetObj =
      ROLE_PRESETS.find((p) => p.id === selectedPresetId) ||
      ALL_ROLE_PRESETS.find((p) => p.id === selectedPresetId);
    const firstJdLine =
      jdText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find(Boolean) || 'Custom role';
    const entry: HistoryEntry = {
      id: makeHistoryId(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      resumeLabel: resumeFileName || 'Pasted resume',
      jdLabel: presetObj ? presetObj.label : firstJdLine.slice(0, 36),
      score: result.overallScore,
      missingCount: result.summaryCounts.missing,
      resumeText,
      jdText,
      analysis: result,
    };

    persistHistory([entry, ...history].slice(0, 8));

    window.requestAnimationFrame(() => {
      const el = document.getElementById('ats-score');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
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
    setStatusMessage('Cleared saved local snapshots.');
  };

  const handleExportCustomizedResumePdf = () => {
    if (resumePdfExporter) {
      resumePdfExporter();
    } else {
      // window.print() here used to print the entire studio UI. Tell the user
      // where the real one-page exporter lives instead.
      setStatusMessage(
        'The one-page PDF exporter is still loading — use “Download as PDF” in Typeset & export.'
      );
    }
  };

  if (showLanding) {
    return (
      <>
        <LandingHero
          onStart={handleEnterWorkspace}
          onLoadSampleAndStart={handleLoadSampleAndEnter}
        />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1117] text-[#F3F4F6] lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onLoadSample={handleLoadSample}
        onToggleHistory={() => setIsHistoryOpen((prev) => !prev)}
        onExportReport={analysis ? handleExportCustomizedResumePdf : undefined}
        onBackHome={() => setShowLanding(true)}
        hasAnalysis={Boolean(analysis)}
        historyCount={history.length}
        resumeFileName={resumeFileName}
      />

      <div className="flex-1 overflow-x-hidden">
        <header className="no-print sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#263345] bg-[#0F1722]/95 px-6 py-3.5 backdrop-blur-xs">
          <div>
            <h1 className="font-editorial text-2xl leading-tight font-normal text-[#F3F4F6]">
              Resume alignment studio
            </h1>
            <p className="text-xs text-[#94A3B8]">
              Audit keyword evidence against the target role and typeset a one-page PDF.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {analysis && (
              <nav
                aria-label="Jump to report section"
                className="hidden items-center border border-[#263345] bg-[#131C26] p-0.5 md:flex"
              >
                {[
                  { id: 'ats-score', label: 'ATS score' },
                  { id: 'matrix', label: 'What to add' },
                  { id: 'builder', label: 'Typeset & export' },
                ].map((tab) => {
                  const isActive = activeSection === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleNavigate(tab.id)}
                      className={`px-3 py-1 text-xs transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] ${
                        isActive
                          ? 'bg-[#E2A84B] font-semibold text-[#0B1117]'
                          : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            )}

            <div className="tabular-metrics hidden items-center gap-2 border border-[#263345] bg-[#131C26] px-3 py-1.5 text-xs text-[#F3F4F6] sm:flex">
              <span>
                {analysis
                  ? `${analysis.overallScore}% fit • ${analysis.summaryCounts.missing} missing`
                  : 'Ready to audit'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              title="Open saved snapshots"
              className="relative inline-flex items-center gap-1.5 border border-[#263345] bg-[#131C26] px-2.5 py-1.5 text-xs font-medium text-[#F3F4F6] transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B]/60 hover:bg-[#1A2533] active:scale-[0.985]"
            >
              <History className="h-3.5 w-3.5 text-[#E2A84B]" />
              <span className="hidden sm:inline">History</span>
              {history.length > 0 && (
                <span className="tabular-metrics bg-[#E2A84B] px-1.5 py-0.2 text-[11px] font-bold text-[#0B1117]">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="w-full space-y-6 p-4 sm:p-6">
          <div
            id="workspace"
            className="animate-atelier-in mx-auto w-full max-w-6xl border border-[#263345] bg-[#131C26] p-1"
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
            <section className="w-full space-y-6">
              <div className="animate-stagger-1 w-full">
                <AtsScoreBanner analysis={analysis} />
              </div>

              <div id="matrix" className="animate-stagger-2 w-full border border-[#263345] bg-[#131C26]">
                <KeywordMatrix
                  results={analysis.results}
                  onSelectMissingTerm={(item) => setSelectedGapItem(item)}
                />
              </div>

              <div className="animate-stagger-3 w-full border border-[#263345] bg-[#131C26]">
                <AnnotatedPreview
                  resumeText={resumeText}
                  results={analysis.results}
                  onSelectMissingTerm={(item) => setSelectedGapItem(item)}
                />
              </div>

              <div id="builder" className="animate-stagger-4 w-full">
                <TailoredResumeBuilder
                  resumeText={resumeText}
                  jdText={jdText}
                  results={analysis.results}
                  initialScore={analysis.overallScore}
                  onRegisterPdfExporter={setResumePdfExporter}
                />
              </div>
            </section>
          )}

          {statusMessage && (
            <div className="w-full border border-[#263345] bg-[#131C26] px-4 py-2.5 text-xs text-[#94A3B8]">
              {statusMessage}
            </div>
          )}
        </main>
      </div>

      {/* Interruptible Slide-Over History Drawer */}
      <div
        aria-hidden={!isHistoryOpen}
        className={`fixed inset-0 z-40 flex justify-end bg-[#0B1117]/70 backdrop-blur-xs transition-[opacity,visibility] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] ${
          isHistoryOpen ? 'visible pointer-events-auto opacity-100' : 'invisible pointer-events-none opacity-0'
        }`}
        onClick={() => setIsHistoryOpen(false)}
      >
        <aside
          className={`flex h-full w-full max-w-sm flex-col border-l border-[#263345] bg-[#131C26] p-5 transition-[transform,visibility] duration-[var(--duration-base)] ease-[var(--ease-out-quint)] ${
            isHistoryOpen ? 'visible translate-x-0' : 'invisible translate-x-full'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-4 flex items-center justify-between border-b border-[#263345] pb-3">
            <div>
              <h2 className="font-editorial text-xl font-normal text-[#F3F4F6]">
                Saved snapshots
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Stored locally in your browser
              </p>
            </div>
            <div className="flex items-center gap-1">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  title="Clear saved snapshots"
                  className="p-1.5 text-[#94A3B8] transition-colors duration-[var(--duration-fast)] hover:text-[#FB7185]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                aria-label="Close history drawer"
                className="p-1.5 text-[#94A3B8] transition-colors duration-[var(--duration-fast)] hover:text-[#F3F4F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 text-center text-xs text-[#94A3B8]">
              <Clock className="mb-2 h-5 w-5 text-[#E2A84B]" />
              <p className="font-medium text-[#F3F4F6]">No saved runs yet</p>
              <p className="mt-1 leading-relaxed">
                Run an analysis on your resume and job description to save a snapshot here.
              </p>
            </div>
          ) : (
            <div className="flex-1 space-y-2.5 overflow-y-auto">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRestoreHistory(item)}
                  className="w-full border border-[#263345] bg-[#0F1722] p-3 text-left transition-[transform,border-color,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] hover:bg-[#1A2533] active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-[#F3F4F6]">
                      {item.jdLabel}
                    </span>
                    <span className="tabular-metrics bg-[#E2A84B]/15 px-2 py-0.5 text-xs font-bold text-[#E2A84B]">
                      {item.score}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#94A3B8]">
                    <span className="truncate">{item.resumeLabel}</span>
                    <span className="tabular-metrics">
                      {item.missingCount} missing at {item.timestamp}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      <BulletHelperModal
        key={selectedGapItem?.term ?? 'closed'}
        selectedTerm={selectedGapItem}
        onClose={closeBulletModal}
      />
    </div>
  );
}