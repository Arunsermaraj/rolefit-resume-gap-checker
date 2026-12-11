'use client';

import { useEffect, useState } from 'react';
import { X, Trash2, Clock } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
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
      // Ignore storage errors in restricted browser contexts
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
    setStatusMessage(`Analyzed in ${elapsedMs} ms • ${result.results.length} terms evaluated.`);

    const presetObj = ROLE_PRESETS.find((p) => p.id === selectedPresetId);
    const firstJdLine = jdText.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || 'Custom Role';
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

  const handleExportReport = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar
        onLoadSample={handleLoadSample}
        onExportReport={analysis ? handleExportReport : undefined}
        historyCount={history.length}
        onToggleHistory={() => setIsHistoryOpen((prev) => !prev)}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
            Resume &amp; Job-Description Keyword Gap Checker
          </h1>
          <p className="text-sm text-[#475569]">
            Compare your resume against a target role to spot missing skills, surface-only matches, and bullet-point upgrades.
          </p>
        </div>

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

        {analysis && (
          <section className="space-y-5">
            <ScoreOverview analysis={analysis} />
            <KeywordMatrix
              results={analysis.results}
              onSelectMissingTerm={(item) => setSelectedGapItem(item)}
            />
            <AnnotatedPreview
              resumeText={resumeText}
              results={analysis.results}
              onSelectMissingTerm={(item) => setSelectedGapItem(item)}
            />
            <TailoredResumeBuilder
              resumeText={resumeText}
              jdText={jdText}
              results={analysis.results}
            />
          </section>
        )}

        {statusMessage && (
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 font-mono text-xs text-[#475569]">
            {statusMessage}
          </div>
        )}
      </main>

      {isHistoryOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-slate-900/35 backdrop-blur-[1px]"
          onClick={() => setIsHistoryOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-sm flex-col border-l border-[#E2E8F0] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#F1F5F9] pb-3">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">Recent Analyses</h2>
                <p className="text-xs text-[#475569]">Stored locally in your browser</p>
              </div>
              <div className="flex items-center gap-1">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    title="Clear history"
                    className="rounded-lg p-1.5 text-[#475569] transition hover:bg-[#FFF1F2] hover:text-[#E11D48]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(false)}
                  aria-label="Close history drawer"
                  className="rounded-lg p-1.5 text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-xs text-[#475569]">
                <Clock className="mb-2 h-6 w-6 text-[#94A3B8]" />
                <p>No saved runs yet.</p>
                <p className="mt-1 text-[11px] text-[#64748B]">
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
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left transition hover:border-[#2563EB] hover:bg-white"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#0F172A]">
                        {item.jdLabel}
                      </span>
                      <span className="rounded-full bg-[#EFF6FF] px-2 py-0.5 font-mono text-xs font-bold text-[#2563EB]">
                        {item.score}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#475569]">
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