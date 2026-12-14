'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, Sparkles } from 'lucide-react';
import bulletTemplates from '@/data/bulletTemplates.json';
import type { KeywordResult } from '@/lib/nlpEngine';

interface BulletHelperModalProps {
  selectedTerm: KeywordResult | null;
  onClose: () => void;
}

type TemplatePack = keyof typeof bulletTemplates;

function resolvePack(item: KeywordResult): TemplatePack {
  const lower = item.term.toLowerCase();
  if (
    item.domain === 'cybersecurity' ||
    ['security', 'iam', 'waf', 'threat', 'vulnerability', 'incident'].some((k) =>
      lower.includes(k)
    )
  ) {
    return 'cybersecurity';
  }
  if (
    item.domain === 'data_and_ai' ||
    ['sql', 'etl', 'data', 'pipeline', 'postgres', 'redis'].some((k) =>
      lower.includes(k)
    )
  ) {
    return 'data';
  }
  return 'default';
}

export function BulletHelperModal({
  selectedTerm,
  onClose,
}: BulletHelperModalProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // The parent gives this dialog a key per term, so copiedIndex already resets
  // on open. This effect only handles focus management and keyboard dismissal.
  useEffect(() => {
    if (!selectedTerm) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [selectedTerm, onClose]);

  if (!selectedTerm) return null;

  const pack = resolvePack(selectedTerm);
  const rawList = bulletTemplates[pack] || bulletTemplates.default;
  const examples = rawList.map((tpl) =>
    tpl
      .replace(/\{SKILL\}/g, selectedTerm.term)
      .replace(/\{PROCESS\}/g, '[process / system]')
      .replace(/\{N\}/g, '[N]')
      .replace(/\{X\}/g, '[X]')
  );

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      window.setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      setCopiedIndex(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bullet-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1117]/80 p-4 backdrop-blur-xs"
    >
      <div
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
        className="animate-atelier-in w-full max-w-lg border border-[#263345] bg-[#131C26] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#263345] pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E2A84B]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Evidence bullet starter</span>
            </div>
            <h3
              id="bullet-modal-title"
              className="font-editorial mt-1 text-2xl font-normal text-[#F3F4F6]"
            >
              Demonstrate “{selectedTerm.term}”
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-[#94A3B8] transition-colors hover:text-[#F3F4F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
          Copy one of these outcome-driven bullet structures and replace the
          metrics with your own project results:
        </p>

        <div className="mt-4 space-y-2.5">
          {examples.map((bullet, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-3 border border-[#263345] bg-[#0F1722] p-3.5 text-xs"
            >
              <p className="leading-relaxed text-[#F3F4F6]">• {bullet}</p>

              <button
                type="button"
                onClick={() => void handleCopy(bullet, idx)}
                className="inline-flex shrink-0 items-center gap-1 border border-[#263345] bg-[#1A2533] px-2.5 py-1 text-[11px] font-medium text-[#F3F4F6] transition-[transform,border-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:border-[#E2A84B] active:scale-[0.985]"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="h-3 w-3 text-[#34D399]" />
                    <span className="text-[#34D399]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-[#E2A84B]" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end border-t border-[#263345] pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="bg-[#E2A84B] px-4 py-1.5 text-xs font-semibold text-[#0B1117] transition-[transform,background-color] duration-[var(--duration-fast)] ease-[var(--ease-out-quint)] hover:bg-[#F0B95E] active:scale-[0.985]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}