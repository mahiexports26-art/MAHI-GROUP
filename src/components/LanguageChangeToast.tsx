import { useEffect, useRef, useState } from 'react';
import { Check, Globe, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Language, useLanguage } from '../i18n/LanguageContext';

const AUTO_HIDE_MS = 3200;

export function LanguageChangeToast() {
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const prevLanguageRef = useRef<Language>(language);
  const timerRef = useRef<number | null>(null);
  const [visible, setVisible] = useState(false);
  const [toastRevision, setToastRevision] = useState(0);

  useEffect(() => {
    if (prevLanguageRef.current === language) return;
    prevLanguageRef.current = language;

    setToastRevision((prev) => prev + 1);
    setVisible(true);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      setVisible(false);
      timerRef.current = null;
    }, AUTO_HIDE_MS);
  }, [language]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleDismiss = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setVisible(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-[4.25rem] sm:top-[6.25rem] end-3 sm:end-6 z-50 pointer-events-none max-w-[calc(100vw-1.5rem)] sm:max-w-[360px] print:hidden"
    >
      <AnimatePresence mode="wait">
        {visible && (
          <motion.aside
            key={toastRevision}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
            }
            className="pointer-events-auto relative overflow-hidden bg-white/95 dark:bg-[#16191D]/95 backdrop-blur-md border border-[#D9D8D0] dark:border-[#2A2E35] rounded-lg shadow-lg px-3.5 py-2.5 flex items-center gap-2.5"
          >
            <span className="w-6 h-6 rounded-md bg-[#FAF7F0] dark:bg-[#261F14] border border-[#9A5B13]/30 dark:border-[#D69E56]/35 flex items-center justify-center shrink-0">
              <Globe
                className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]"
                aria-hidden="true"
              />
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#121417] dark:text-[#F7F7F4] leading-snug">
              <Check
                className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                aria-hidden="true"
              />
              <span>{t.nav.languageChangedMessage}</span>
            </span>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t.toast.dismissLabel}
              className="w-6 h-6 inline-flex items-center justify-center rounded-sm text-[#7A808C] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white hover:bg-[#F2F1EC] dark:hover:bg-[#22262D] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            {!prefersReducedMotion && (
              <motion.span
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_HIDE_MS / 1000, ease: 'linear' }}
                style={{ transformOrigin: language === 'ar' ? 'right' : 'left' }}
                className="absolute bottom-0 inset-x-0 h-[2px] bg-[#9A5B13] dark:bg-[#D69E56]"
                aria-hidden="true"
              />
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
