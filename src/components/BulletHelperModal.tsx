'use client';

import { useEffect, useState } from 'react';
import { X, Copy, Check, Sparkles } from 'lucide-react';
import bulletTemplates from '@/data/bulletTemplates.json';
import type { KeywordResult } from '@/lib/nlpEngine';

interface BulletHelperModalProps {
  selectedTerm: KeywordResult | null;
  onClose: () => void;
}

type TemplatePack = keyof typeof bulletTemplates;

function inferTemplatePack(item: KeywordResult): TemplatePack {
  const termLower = item.term.toLowerCase();
  if (
    item.domain === 'cybersecurity' ||
    ['incident response', 'threat modeling', 'vulnerability management', 'appsec', 'cloud security', 'iam', 'siem'].some(
      (k) => termLower.includes(k)
    )
  ) {
    return 'cybersecurity';
  }
  if (
    item.domain === 'data_and_ai' ||
    ['etl', 'sql', 'postgresql', 'redis', 'data modeling', 'analytics', 'pipeline'].some((k) =>
      termLower.includes(k)
    )
  ) {
    return 'data';
  }
  return 'default';
}

export function BulletHelperModal({ selectedTerm, onClose }: BulletHelperModalProps) {
  const [pack, setPack] = useState<TemplatePack>('default');
  const [templateIdx, setTemplateIdx] = useState(0);
  const [skillValue, setSkillValue] = useState('');
  const [processValue, setProcessValue] = useState('deployment & observability workflows');
  const [countValue, setCountValue] = useState('4');
  const [metricValue, setMetricValue] = useState('30');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!selectedTerm) return;
    setPack(inferTemplatePack(selectedTerm));
    setTemplateIdx(0);
    setSkillValue(selectedTerm.term);
    setCopied(false);
  }, [selectedTerm]);

  if (!selectedTerm) return null;

  const templates = bulletTemplates[pack] || bulletTemplates.default;
  const activeTemplate = templates[templateIdx % templates.length] || templates[0];

  const generatedBullet = activeTemplate
    .replace(/\{SKILL\}/g, skillValue.trim() || selectedTerm.term)
    .replace(/\{PROCESS\}/g, processValue.trim() || 'core workflows')
    .replace(/\{N\}/g, countValue.trim() || '3')
    .replace(/\{X\}/g, metricValue.trim() || '25');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedBullet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#2563EB]">
              <Sparkles className="h-3.5 w-3.5" />
              {selectedTerm.term}
            </div>
            <h3 className="mt-2 text-base font-semibold text-[#0F172A]">
              Resume Bullet Point Helper
            </h3>
            <p className="text-xs text-[#475569]">
              Customize placeholders with real impact from your projects or experience before adding to your resume.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Domain Pack Selector */}
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-medium text-[#475569]">
            Template Category
          </label>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'default', label: 'Engineering & Platform' },
                { id: 'cybersecurity', label: 'Cybersecurity & AppSec' },
                { id: 'data', label: 'Data & Pipelines' },
              ] as { id: TemplatePack; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPack(item.id);
                  setTemplateIdx(0);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  pack === item.id
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Template Variant Picker */}
        <div className="mb-4">
          <label className="mb-1.5 block text-xs font-medium text-[#475569]">
            Bullet Pattern ({templateIdx + 1} of {templates.length})
          </label>
          <div className="space-y-1.5">
            {templates.map((tpl, idx) => (
              <button
                key={tpl}
                type="button"
                onClick={() => setTemplateIdx(idx)}
                className={`w-full rounded-lg border p-2.5 text-left font-mono text-[11px] leading-relaxed transition ${
                  templateIdx === idx
                    ? 'border-[#2563EB] bg-[#EFF6FF]/60 text-[#0F172A]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-white'
                }`}
              >
                {tpl}
              </button>
            ))}
          </div>
        </div>

        {/* Placeholder Inputs */}
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              {'{SKILL}'}
            </label>
            <input
              type="text"
              value={skillValue}
              onChange={(e) => setSkillValue(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              {'{PROCESS}'}
            </label>
            <input
              type="text"
              value={processValue}
              onChange={(e) => setProcessValue(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              {'{N}'} (Services / Assets)
            </label>
            <input
              type="text"
              value={countValue}
              onChange={(e) => setCountValue(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-[#475569]">
              {'{X}'} (Impact % or Metric)
            </label>
            <input
              type="text"
              value={metricValue}
              onChange={(e) => setMetricValue(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Live Preview + Copy */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[#475569] uppercase">
              Ready-to-Use Bullet Preview
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Bullet
                </>
              )}
            </button>
          </div>
          <p className="text-xs leading-relaxed font-medium text-[#0F172A]">
            • {generatedBullet}
          </p>
        </div>
      </div>
    </div>
  );
}