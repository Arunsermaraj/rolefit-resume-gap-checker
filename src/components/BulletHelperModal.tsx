'use client';

import { useEffect, useMemo, useState } from 'react';
import { X, Copy, Check, Sparkles, ArrowRight } from 'lucide-react';
import bulletTemplates from '@/data/bulletTemplates.json';
import type { KeywordResult } from '@/lib/nlpEngine';

interface BulletHelperModalProps {
  selectedTerm: KeywordResult | null;
  onClose: () => void;
}

type TemplatePack = keyof typeof bulletTemplates;

function detectPack(term: KeywordResult): TemplatePack {
  const lower = term.term.toLowerCase();
  if (
    term.domain === 'cybersecurity' ||
    [
      'incident response',
      'threat modeling',
      'vulnerability management',
      'appsec',
      'cloud security',
      'iam',
      'waf',
      'ids/ips',
    ].some((k) => lower.includes(k))
  ) {
    return 'cybersecurity';
  }
  if (
    term.domain === 'data_and_ai' ||
    ['etl', 'sql', 'postgresql', 'redis', 'data modeling', 'pipeline'].some((k) =>
      lower.includes(k)
    )
  ) {
    return 'data';
  }
  return 'default';
}

export function BulletHelperModal({ selectedTerm, onClose }: BulletHelperModalProps) {
  const [pack, setPack] = useState<TemplatePack>('default');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [metricValue, setMetricValue] = useState('25');
  const [countValue, setCountValue] = useState('3');
  const [processLabel, setProcessLabel] = useState('core production workflows');
  const [customBullet, setCustomBullet] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!selectedTerm) return;
    const detected = detectPack(selectedTerm);
    setPack(detected);
    setSelectedIndex(0);
    setMetricValue('25');
    setCountValue('3');
    setProcessLabel('core production workflows');
    setCopied(false);
  }, [selectedTerm]);

  const templates = useMemo(() => {
    return bulletTemplates[pack] || bulletTemplates.default;
  }, [pack]);

  const generatedBullet = useMemo(() => {
    if (!selectedTerm) return '';
    const rawTemplate = templates[selectedIndex] || templates[0] || '';
    return rawTemplate
      .replace(/\{SKILL\}/g, selectedTerm.term)
      .replace(/\{PROCESS\}/g, processLabel.trim() || 'core production workflows')
      .replace(/\{N\}/g, countValue.trim() || '3')
      .replace(/\{X\}/g, metricValue.trim() || '25');
  }, [selectedTerm, templates, selectedIndex, processLabel, countValue, metricValue]);

  useEffect(() => {
    setCustomBullet(generatedBullet);
  }, [generatedBullet]);

  if (!selectedTerm) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(customBullet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="animate-fade-up w-full max-w-xl rounded-2xl border border-[#1E293B] bg-[#111827] p-6 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#1E293B] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Resume Bullet Point Helper
            </div>
            <h3 className="mt-1.5 text-base font-semibold text-white">
              Add Evidence for{' '}
              <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono text-sm text-rose-300">
                {selectedTerm.term}
              </span>
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Mentioned <strong className="font-mono text-slate-200">{selectedTerm.jdCount}×</strong> in
              the JD
              {selectedTerm.priorityJdCount > 0 ? ' (inside Requirements/Qualifications)' : ''}.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#1E293B] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Role Domain Pack Selector */}
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Role Template Domain
          </label>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'default', label: 'Software & Platform' },
                { id: 'cybersecurity', label: 'Cyber Security' },
                { id: 'data', label: 'Data & Pipelines' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPack(item.id);
                  setSelectedIndex(0);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  pack === item.id
                    ? 'bg-cyan-400 font-semibold text-slate-950'
                    : 'bg-[#0E1424] text-slate-400 hover:bg-[#1E293B] hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Template Variant Pills */}
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Bullet Structure
          </label>
          <div className="flex flex-wrap gap-2">
            {templates.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                  selectedIndex === idx
                    ? 'border border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                    : 'border border-[#1E293B] bg-[#0E1424] text-slate-400 hover:text-slate-200'
                }`}
              >
                Option {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Editable Inputs */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Impact Metric (%)
            </label>
            <input
              type="text"
              value={metricValue}
              onChange={(e) => setMetricValue(e.target.value)}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B101D] px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Scope Count (N)
            </label>
            <input
              type="text"
              value={countValue}
              onChange={(e) => setCountValue(e.target.value)}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B101D] px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              System / Process
            </label>
            <input
              type="text"
              value={processLabel}
              onChange={(e) => setProcessLabel(e.target.value)}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B101D] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Editable Bullet Output */}
        <div className="mb-5">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Tailored Bullet Preview (Edit freely before copying)
          </label>
          <textarea
            value={customBullet}
            onChange={(e) => setCustomBullet(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-[#1E293B] bg-[#0B101D] p-3 text-xs leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#1E293B] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#1E293B] bg-[#0E1424] px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-[#1E293B]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:brightness-110"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied Bullet
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Bullet
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}