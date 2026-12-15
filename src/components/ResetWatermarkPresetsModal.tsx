import { useEffect, useRef } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { BrochureWatermarkPreset } from '../utils/brochurePdf';
import type { BrochureWatermarkCopy } from './brochureWatermarkCopy';

interface ResetWatermarkPresetsModalProps {
  isOpen: boolean;
  presets: BrochureWatermarkPreset[];
  defaultPresetsCount: number;
  copy: BrochureWatermarkCopy;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetWatermarkPresetsModal({
  isOpen,
  presets,
  defaultPresetsCount,
  copy,
  onCancel,
  onConfirm,
}: ResetWatermarkPresetsModalProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  const customOrUsedCount = presets.filter((p) => p.isCustom || p.usageCount > 0).length;
  const isAlreadyCleanDefault =
    customOrUsedCount === 0 && presets.length === defaultPresetsCount;

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      cancelButtonRef.current?.focus();
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.08 : 0.16 }}
          onClick={onCancel}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#121417]/60 backdrop-blur-xs"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-watermark-presets-title"
            aria-describedby="reset-watermark-presets-desc"
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }
            }
            transition={{ duration: prefersReducedMotion ? 0.08 : 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#FAF9F6] dark:bg-[#111418] border-b border-[#EBEAE4] dark:border-[#2A2E35] flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-[#FDF5E9] dark:bg-[#2A2116] border border-[#9A5B13]/25 dark:border-[#D69E56]/30 flex items-center justify-center shrink-0">
                  <AlertTriangle
                    className="w-4.5 h-4.5 text-[#9A5B13] dark:text-[#F2B766]"
                    aria-hidden="true"
                  />
                </span>
                <h3
                  id="reset-watermark-presets-title"
                  className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4]"
                >
                  {copy.resetConfirmTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label={copy.resetConfirmCancelBtn}
                className="p-1.5 rounded-md text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#23272E] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p
                id="reset-watermark-presets-desc"
                className="text-xs sm:text-sm text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed"
              >
                {copy.resetConfirmDescription}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]">
                  <div className="font-mono text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                    {customOrUsedCount}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#B4BCC8] leading-snug">
                    {copy.resetConfirmCustomCountLabel}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F6] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]">
                  <div className="font-mono text-lg font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                    {defaultPresetsCount}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#B4BCC8] leading-snug">
                    {copy.resetConfirmRestoreCountLabel}
                  </div>
                </div>
              </div>

              {isAlreadyCleanDefault && (
                <div className="px-3 py-2.5 rounded-md bg-[#FAF6EE] dark:bg-[#231D15] border border-[#9A5B13]/25 dark:border-[#D69E56]/25 text-xs text-[#6B4414] dark:text-[#F2B766] leading-relaxed">
                  {copy.resetConfirmAlreadyCleanNote}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-[#FAF9F6] dark:bg-[#111418] border-t border-[#EBEAE4] dark:border-[#2A2E35] flex flex-wrap items-center justify-end gap-2.5">
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={onCancel}
                className="px-4 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] hover:border-[#121417] dark:hover:border-[#CBD1DB] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {copy.resetConfirmCancelBtn}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#9A5B13] hover:bg-[#7F4A0E] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.resetConfirmActionBtn}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
