import { useEffect, useState } from 'react';
import { ArrowUpRight, Briefcase, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DivisionId } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface ActivityToastProps {
  onSelectDivision?: (division: DivisionId) => void;
}

const INITIAL_DELAY_MS = 3500;
const VISIBLE_DURATION_MS = 5500;
const PAUSE_DURATION_MS = 7500;

export function ActivityToast({ onSelectDivision }: ActivityToastProps) {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissedSession, setDismissedSession] = useState(false);

  const items = t.toast.items;

  useEffect(() => {
    if (dismissedSession || items.length === 0) return;

    let showTimer = 0;
    let hideTimer = 0;

    const scheduleCycle = (delayMs: number) => {
      showTimer = window.setTimeout(() => {
        setVisible(true);
        hideTimer = window.setTimeout(() => {
          setVisible(false);
          setCurrentIndex((prev) => (prev + 1) % items.length);
          scheduleCycle(PAUSE_DURATION_MS);
        }, VISIBLE_DURATION_MS);
      }, delayMs);
    };

    scheduleCycle(INITIAL_DELAY_MS);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [dismissedSession, items.length]);

  const current = items[currentIndex % items.length];
  if (!current || dismissedSession) return null;

  const isMilestone = current.kind === 'milestone';

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-[calc(7.75rem+env(safe-area-inset-bottom))] lg:bottom-[4.25rem] start-3 sm:start-6 z-30 max-w-[calc(100vw-5rem)] sm:max-w-[330px] pointer-events-none print:hidden"
    >
      <AnimatePresence mode="wait">
        {visible && (
          <motion.aside
            key={currentIndex}
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
            className="pointer-events-auto bg-white/95 dark:bg-[#16191D]/95 backdrop-blur-md border border-[#D9D8D0] dark:border-[#2A2E35] rounded-lg shadow-lg p-3 flex items-start gap-2.5"
          >
            <div
              className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                isMilestone
                  ? 'bg-[#F3F9F5] dark:bg-[#14281E] text-[#1E6B43] dark:text-[#5BD68D] border border-[#1E6B43]/25 dark:border-[#5BD68D]/30'
                  : 'bg-[#FAF7F0] dark:bg-[#261F14] text-[#9A5B13] dark:text-[#D69E56] border border-[#9A5B13]/25 dark:border-[#D69E56]/35'
              }`}
            >
              {isMilestone ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setVisible(false);
                onSelectDivision?.(current.division);
              }}
              className="flex-1 min-w-0 text-start group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#525866]">
                <span className={isMilestone ? 'text-[#1E6B43]' : 'text-[#9A5B13]'}>
                  {isMilestone ? t.toast.milestoneBadge : t.toast.inquiryBadge}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{current.timeAgo}</span>
              </div>

              <div className="mt-0.5 flex items-center gap-1 font-display text-xs font-semibold text-[#121417] group-hover:text-[#9A5B13] transition-colors truncate">
                <span className="truncate">{current.title}</span>
                <ArrowUpRight className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
              </div>

              <p className="mt-0.5 text-[11px] text-[#4B515C] leading-snug line-clamp-2">
                {current.detail}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setVisible(false);
                setDismissedSession(true);
              }}
              aria-label={t.toast.dismissLabel}
              className="w-6 h-6 inline-flex items-center justify-center rounded-sm text-[#7A808C] hover:text-[#121417] hover:bg-[#F7F7F4] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
