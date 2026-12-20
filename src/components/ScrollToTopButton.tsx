import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';

interface ScrollToTopButtonProps {
  isLiveChatOpen?: boolean;
}

const SCROLL_THRESHOLD_PX = 420;
const HOVER_OPEN_DELAY_MS = 110;

export function ScrollToTopButton({ isLiveChatOpen = false }: ScrollToTopButtonProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const openTimerRef = useRef<number | null>(null);
  const tooltipId = useId();
  const prefersReducedMotion = useReducedMotion();
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';
  const tooltipLabel = language === 'en' ? 'Back to top' : t.nav.scrollTopLabel;

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  }, []);

  const hideTooltip = useCallback(() => {
    clearOpenTimer();
    setShowTooltip(false);
  }, [clearOpenTimer]);

  const scheduleTooltipOpen = useCallback(() => {
    clearOpenTimer();
    if (prefersReducedMotion) {
      setShowTooltip(true);
      return;
    }
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setShowTooltip(true);
    }, HOVER_OPEN_DELAY_MS);
  }, [clearOpenTimer, prefersReducedMotion]);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > SCROLL_THRESHOLD_PX);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isVisible || isLiveChatOpen) {
      hideTooltip();
    }
  }, [isVisible, isLiveChatOpen, hideTooltip]);

  useEffect(() => {
    if (!showTooltip) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        hideTooltip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTooltip, hideTooltip]);

  useEffect(() => clearOpenTimer, [clearOpenTimer]);

  const handleScrollToTop = () => {
    hideTooltip();
    const topEl = document.getElementById('top');
    if (topEl) {
      topEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      return;
    }

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const tooltipOffsetX = isRtl ? -5 : 5;

  return (
    <AnimatePresence>
      {isVisible && !isLiveChatOpen && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.18, ease: 'easeOut' }}
          className="fixed bottom-[calc(11rem+env(safe-area-inset-bottom))] lg:bottom-[8.75rem] end-3 sm:end-6 z-40 print:hidden"
        >
          <div
            className="relative flex items-center"
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') {
                scheduleTooltipOpen();
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch') {
                hideTooltip();
              }
            }}
          >
            <div
              className={`select-none absolute end-full pe-2.5 inset-y-0 flex items-center ${
                showTooltip ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <AnimatePresence>
                {showTooltip && (
                  <motion.div
                    id={tooltipId}
                    role="tooltip"
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, x: tooltipOffsetX, scale: 0.96 }
                    }
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: tooltipOffsetX, scale: 0.96 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
                    }
                    className="dark-keep-bg dark-keep-text relative px-2.5 py-1 rounded-md bg-[#121417]/92 dark:bg-[#16191D]/95 backdrop-blur-[2px] text-[#F7F7F4] border border-[#9A5B13]/55 dark:border-[#D69E56]/60 text-[11px] font-medium tracking-[0.01em] shadow-md whitespace-nowrap"
                  >
                    <span>{tooltipLabel}</span>
                    <span
                      aria-hidden="true"
                      className={`absolute -end-[4.5px] top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-[#121417]/92 dark:bg-[#16191D]/95 border-[#9A5B13]/55 dark:border-[#D69E56]/60 ${
                        isRtl ? 'border-b border-l' : 'border-t border-r'
                      }`}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={handleScrollToTop}
              onFocus={() => {
                clearOpenTimer();
                setShowTooltip(true);
              }}
              onBlur={hideTooltip}
              aria-label={showTooltip ? undefined : tooltipLabel}
              aria-labelledby={showTooltip ? tooltipId : undefined}
              className="group w-11 h-11 sm:w-10 sm:h-10 rounded-full bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#D69E56] shadow-md inline-flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#101317] focus-visible:ring-[#9A5B13]"
            >
              <ArrowUp
                className="w-4 h-4 transition-transform duration-150 ease-out group-hover:-translate-y-0.5 motion-reduce:transform-none"
                aria-hidden="true"
              />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
