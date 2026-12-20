import { useEffect, useRef, useState } from 'react';
import { BookOpen, Clock } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { estimateSectionReadMinutes } from '../utils/readingTime';

interface TrackedSectionConfig {
  id: string;
  key:
    | 'leadership'
    | 'departmentLeadership'
    | 'teamDirectory'
    | 'divisions'
    | 'portfolio'
    | 'media'
    | 'trackRecord'
    | 'operationsMap'
    | 'testimonials'
    | 'reviews'
    | 'isoCerts'
    | 'exportCerts'
    | 'brochure'
    | 'careers'
    | 'qrAccess'
    | 'contact';
}

const TRACKED_LONG_FORM_SECTIONS: TrackedSectionConfig[] = [
  { id: 'leadership', key: 'leadership' },
  { id: 'department-leadership', key: 'departmentLeadership' },
  { id: 'team-directory', key: 'teamDirectory' },
  { id: 'divisions', key: 'divisions' },
  { id: 'portfolio', key: 'portfolio' },
  { id: 'media', key: 'media' },
  { id: 'track-record', key: 'trackRecord' },
  { id: 'operations-map', key: 'operationsMap' },
  { id: 'client-testimonials', key: 'testimonials' },
  { id: 'reviews', key: 'reviews' },
  { id: 'iso-certificate', key: 'isoCerts' },
  { id: 'export-certifications', key: 'exportCerts' },
  { id: 'brochure', key: 'brochure' },
  { id: 'careers', key: 'careers' },
  { id: 'qr-access', key: 'qrAccess' },
  { id: 'contact', key: 'contact' },
];

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = language === 'ar';
  const [scrollPercent, setScrollPercent] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const nextPct = Math.min(100, Math.max(0, Math.round(latest * 100)));
    setScrollPercent((prev) => (prev === nextPct ? prev : nextPct));
  });

  const labelPositionStyle = isRtl
    ? { right: `clamp(28px, ${scrollPercent}%, calc(100% - 28px))` }
    : { left: `clamp(28px, ${scrollPercent}%, calc(100% - 28px))` };

  return (
    <div
      role="progressbar"
      aria-label={t.readingProgress.progressAria}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={scrollPercent}
      aria-valuetext={`${scrollPercent}%`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="fixed top-0 inset-x-0 z-[60] h-3 bg-transparent print:hidden"
    >
      <div
        className={`w-full bg-[#E3E2DC]/85 dark:bg-[#1E222A]/90 transition-[height] duration-150 ${
          isHovered ? 'h-[5px]' : 'h-[3px]'
        }`}
      >
        <motion.div
          className={`h-full shadow-[0_1px_6px_rgba(214,158,86,0.42)] will-change-transform ${
            isRtl
              ? 'origin-right bg-gradient-to-l from-[#9A5B13] via-[#C6862D] to-[#D69E56] dark:from-[#B87A28] dark:via-[#D69E56] dark:to-[#F2B766]'
              : 'origin-left bg-gradient-to-r from-[#9A5B13] via-[#C6862D] to-[#D69E56] dark:from-[#B87A28] dark:via-[#D69E56] dark:to-[#F2B766]'
          }`}
          style={{ scaleX: prefersReducedMotion ? scrollYProgress : smoothProgress }}
        />
      </div>

      <AnimatePresence>
        {isHovered && (
          <motion.div
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -3, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3, scale: 0.94 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
            style={labelPositionStyle}
            className={`pointer-events-none select-none absolute top-[9px] flex flex-col items-center ${
              isRtl ? 'translate-x-1/2' : '-translate-x-1/2'
            }`}
          >
            <span className="w-1.5 h-1.5 rotate-45 -mb-[4px] bg-[#121417] dark:bg-[#16191D] border-t border-s border-[#9A5B13]/70 dark:border-[#D69E56]/75" />
            <span
              dir="ltr"
              className="dark-keep-bg dark-keep-text px-2 py-0.5 rounded-md bg-[#121417]/95 dark:bg-[#16191D]/95 border border-[#9A5B13]/70 dark:border-[#D69E56]/75 text-[11px] font-mono font-semibold text-[#F2B766] tabular-nums shadow-lg whitespace-nowrap"
            >
              {scrollPercent}%
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ReadingState {
  activeSection: TrackedSectionConfig | null;
  sectionIndex: number;
  sectionProgress: number; // 0..1
  estimatedMinutes: number;
}

export function ReadingOrientationStrip() {
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = language === 'ar';
  const cachedMinutesRef = useRef<Record<string, number>>({});

  const [readingState, setReadingState] = useState<ReadingState>({
    activeSection: null,
    sectionIndex: -1,
    sectionProgress: 0,
    estimatedMinutes: 1,
  });

  useEffect(() => {
    cachedMinutesRef.current = {};
    let rafId = 0;

    const computeSectionProgress = () => {
      const anchorY = window.scrollY + Math.min(240, window.innerHeight * 0.28);
      let matched: TrackedSectionConfig | null = null;
      let matchedIndex = -1;
      let matchedProgress = 0;
      let matchedMinutes = 1;

      for (let i = 0; i < TRACKED_LONG_FORM_SECTIONS.length; i += 1) {
        const entry = TRACKED_LONG_FORM_SECTIONS[i];
        const el = document.getElementById(entry.id);
        if (!el || el.offsetHeight === 0) continue;

        const rect = el.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const height = Math.max(1, el.offsetHeight);
        const bottom = top + height;

        if (anchorY >= top && anchorY <= bottom) {
          matched = entry;
          matchedIndex = i;
          matchedProgress = Math.min(1, Math.max(0, (anchorY - top) / height));
          if (cachedMinutesRef.current[entry.id] === undefined) {
            cachedMinutesRef.current[entry.id] = estimateSectionReadMinutes(el);
          }
          matchedMinutes = cachedMinutesRef.current[entry.id];
          break;
        }
      }

      setReadingState((prev) => {
        const roundedPrev = Math.round(prev.sectionProgress * 100);
        const roundedNext = Math.round(matchedProgress * 100);
        if (
          prev.activeSection?.id === matched?.id &&
          prev.sectionIndex === matchedIndex &&
          prev.estimatedMinutes === matchedMinutes &&
          roundedPrev === roundedNext
        ) {
          return prev;
        }
        return {
          activeSection: matched,
          sectionIndex: matchedIndex,
          sectionProgress: matchedProgress,
          estimatedMinutes: matchedMinutes,
        };
      });
    };

    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(computeSectionProgress);
    };

    const handleResize = () => {
      cachedMinutesRef.current = {};
      handleScroll();
    };

    computeSectionProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    const mainEl = document.querySelector('main');
    const mutationObserver =
      typeof MutationObserver !== 'undefined' && mainEl
        ? new MutationObserver(handleScroll)
        : null;
    if (mutationObserver && mainEl) {
      mutationObserver.observe(mainEl, { childList: true, subtree: true });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      mutationObserver?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [language]);

  const { activeSection, sectionIndex, sectionProgress, estimatedMinutes } = readingState;
  const pct = Math.round(sectionProgress * 100);
  const totalSections = TRACKED_LONG_FORM_SECTIONS.length;
  const isNearSectionEnd = sectionProgress >= 0.85;
  const remainingMinutes = isNearSectionEnd
    ? 0
    : Math.max(1, Math.ceil(estimatedMinutes * (1 - sectionProgress)));
  const showRemainingDelta = isNearSectionEnd || (estimatedMinutes > 1 && pct >= 10);

  return (
    <AnimatePresence>
      {activeSection && (
        <motion.div
          role="region"
          aria-label={t.readingProgress.progressAria}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[#FAF9F5] dark:bg-[#15181D] border-b border-[#E3E2DC] dark:border-[#2A2E35] print:hidden"
        >
          <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 h-7 flex items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <BookOpen
                className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                aria-hidden="true"
              />
              <span className="hidden sm:inline text-[#525866] dark:text-[#A8AFB9]">
                {t.readingProgress.readingLabel}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#9A5B13]/60">
                ·
              </span>
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                {t.readingProgress.sections[activeSection.key]}
              </span>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              {/* Subtle Section Reading Time Estimator */}
              <span
                aria-label={`${t.readingProgress.readingTimeAriaPrefix} ~${estimatedMinutes} ${t.readingProgress.minReadSuffix}`}
                title={`${t.readingProgress.readingTimeAriaPrefix} ~${estimatedMinutes} ${t.readingProgress.minReadSuffix}`}
                className="inline-flex items-center gap-1 font-mono text-[#525866] dark:text-[#CBD1DB] tabular-nums whitespace-nowrap shrink-0"
              >
                <Clock
                  className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                  aria-hidden="true"
                />
                <span className="sm:hidden">
                  {isNearSectionEnd
                    ? '<1m'
                    : `~${remainingMinutes}${t.readingProgress.compactMinSuffix}`}
                </span>
                <span className="hidden sm:inline">
                  {isNearSectionEnd
                    ? t.readingProgress.lessThanMinLeft
                    : showRemainingDelta
                    ? `~${remainingMinutes} ${t.readingProgress.minLeftSuffix}`
                    : `~${estimatedMinutes} ${t.readingProgress.minReadSuffix}`}
                </span>
                {showRemainingDelta && (
                  <span className="hidden lg:inline text-[#7A808C] dark:text-[#9CA3AF]">
                    · {estimatedMinutes} {t.readingProgress.minReadSuffix}
                  </span>
                )}
              </span>

              <span
                aria-hidden="true"
                className="hidden sm:inline text-[#D9D8D0] dark:text-[#343942]"
              >
                |
              </span>

              <div
                className="w-16 sm:w-32 lg:w-36 h-1.5 rounded-full bg-[#E3E2DC] dark:bg-[#272C35] overflow-hidden"
                aria-hidden="true"
              >
                <div
                  style={{
                    transform: `scaleX(${sectionProgress})`,
                    transformOrigin: isRtl ? 'right center' : 'left center',
                  }}
                  className="h-full w-full bg-[#9A5B13] dark:bg-[#F2B766] transition-transform duration-150 ease-out will-change-transform"
                />
              </div>

              <span className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums w-9 text-end">
                {pct}%
              </span>

              <span className="hidden md:inline font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                {String(sectionIndex + 1).padStart(2, '0')} {t.readingProgress.sectionOfWord}{' '}
                {String(totalSections).padStart(2, '0')}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

