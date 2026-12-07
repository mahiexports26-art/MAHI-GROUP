import {
  KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Language, useLanguage } from '../i18n/LanguageContext';

interface LanguageSwitcherProps {
  fullWidth?: boolean;
  placement?: 'down' | 'up';
}

interface LanguageOption {
  code: Language;
  shortLabel: string;
  mobileCompactLabel: string;
  fullLabel: string;
  englishName: string;
  regionHint: string;
  dir: 'ltr' | 'rtl';
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'en',
    shortLabel: 'EN',
    mobileCompactLabel: 'EN',
    fullLabel: 'English',
    englishName: 'English',
    regionHint: 'International · LTR',
    dir: 'ltr',
  },
  {
    code: 'hi',
    shortLabel: 'HI',
    mobileCompactLabel: 'हिं',
    fullLabel: 'हिन्दी',
    englishName: 'Hindi',
    regionHint: 'Hindi · भारत · LTR',
    dir: 'ltr',
  },
  {
    code: 'ar',
    shortLabel: 'AR',
    mobileCompactLabel: 'AR',
    fullLabel: 'العربية',
    englishName: 'Arabic',
    regionHint: 'Arabic · الخليج · RTL',
    dir: 'rtl',
  },
];

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const CLOSE_AFTER_SWITCH_MS = 220;
const PULSE_DURATION_MS = 620;

export function LanguageSwitcher({
  fullWidth = false,
  placement = 'down',
}: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [justSwitched, setJustSwitched] = useState(false);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
    Math.max(
      0,
      LANGUAGE_OPTIONS.findIndex((opt) => opt.code === language)
    )
  );
  const [rotationAngle, setRotationAngle] = useState(0);
  const prevLanguageRef = useRef<Language>(language);
  const closeTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const rawId = useId().replace(/:/g, '');
  const triggerId = `lang-dropdown-trigger-${rawId}`;
  const menuId = `lang-dropdown-menu-${rawId}`;
  const isRtl = language === 'ar';

  const activeIndex = Math.max(
    0,
    LANGUAGE_OPTIONS.findIndex((opt) => opt.code === language)
  );
  const activeOption = LANGUAGE_OPTIONS[activeIndex] ?? LANGUAGE_OPTIONS[0];

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const clearPulseTimer = useCallback(() => {
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearCloseTimer();
      clearPulseTimer();
    };
  }, [clearCloseTimer, clearPulseTimer]);

  useEffect(() => {
    if (prevLanguageRef.current === language) return;
    const prevIdx = LANGUAGE_OPTIONS.findIndex((opt) => opt.code === prevLanguageRef.current);
    const nextIdx = LANGUAGE_OPTIONS.findIndex((opt) => opt.code === language);
    prevLanguageRef.current = language;
    setSlideDirection(nextIdx >= prevIdx ? 1 : -1);

    if (!prefersReducedMotion) {
      setRotationAngle((prev) => prev + 180);
      setJustSwitched(true);
      clearPulseTimer();
      pulseTimerRef.current = window.setTimeout(() => {
        pulseTimerRef.current = null;
        setJustSwitched(false);
      }, PULSE_DURATION_MS);
    }
  }, [language, prefersReducedMotion, clearPulseTimer]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        clearCloseTimer();
        setIsSwitching(false);
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearCloseTimer();
        setIsSwitching(false);
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, clearCloseTimer]);

  const openMenuAt = (index: number) => {
    clearCloseTimer();
    setIsSwitching(false);
    setHighlightedIndex(index);
    setIsOpen(true);
    window.requestAnimationFrame(() => {
      optionRefs.current[index]?.focus();
    });
  };

  const handleSelectLanguage = (code: Language) => {
    clearCloseTimer();
    const isChanged = code !== language;
    const nextIdx = LANGUAGE_OPTIONS.findIndex((opt) => opt.code === code);
    if (nextIdx >= 0) {
      setHighlightedIndex(nextIdx);
    }

    if (!isChanged || prefersReducedMotion) {
      if (isChanged) setLanguage(code);
      setIsSwitching(false);
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    // Apply language immediately so the gliding selection pill, checkmark, and
    // trigger label animate cleanly inside view before the dropdown folds away.
    setIsSwitching(true);
    setLanguage(code);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsSwitching(false);
      setIsOpen(false);
      triggerRef.current?.focus();
    }, CLOSE_AFTER_SWITCH_MS);
  };

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (isSwitching) return;
    const total = LANGUAGE_OPTIONS.length;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (highlightedIndex + 1) % total;
      setHighlightedIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (highlightedIndex - 1 + total) % total;
      setHighlightedIndex(prev);
      optionRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setHighlightedIndex(0);
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      setHighlightedIndex(total - 1);
      optionRefs.current[total - 1]?.focus();
    } else if (event.key === 'Tab') {
      clearCloseTimer();
      setIsOpen(false);
    }
  };

  const menuPositionClass =
    placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2';

  const menuOrigin = fullWidth
    ? placement === 'up'
      ? 'bottom center'
      : 'top center'
    : placement === 'up'
      ? isRtl
        ? 'bottom left'
        : 'bottom right'
      : isRtl
        ? 'top left'
        : 'top right';

  const labelEnterY = prefersReducedMotion ? 0 : slideDirection * 8;
  const labelExitY = prefersReducedMotion ? 0 : slideDirection * -8;

  return (
    <div
      ref={containerRef}
      className={fullWidth ? 'relative w-full print:hidden' : 'relative shrink-0 print:hidden'}
    >
      <motion.button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={`${t.nav.languageLabel}: ${activeOption.englishName} (${activeOption.fullLabel})`}
        title={`${t.nav.languageLabel} — EN / HI / AR`}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
        transition={{ duration: 0.12, ease: EDITORIAL_EASE }}
        onClick={() => {
          if (isOpen) {
            clearCloseTimer();
            setIsSwitching(false);
            setIsOpen(false);
          } else {
            openMenuAt(activeIndex);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            openMenuAt((activeIndex + 1) % LANGUAGE_OPTIONS.length);
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            openMenuAt(
              (activeIndex - 1 + LANGUAGE_OPTIONS.length) % LANGUAGE_OPTIONS.length
            );
          }
        }}
        className={`relative overflow-hidden inline-flex items-center justify-between gap-1.5 px-2.5 min-h-[38px] rounded-md border text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
          fullWidth ? 'w-full px-3.5 py-2.5' : 'shrink-0'
        } ${
          isOpen
            ? 'bg-[#FAF7F0] dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13] dark:border-[#D69E56] shadow-xs'
            : justSwitched
              ? 'bg-[#FAF7F0] dark:bg-[#231E15] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13] dark:border-[#F2B766] shadow-[0_0_0_2px_rgba(154,91,19,0.16)] dark:shadow-[0_0_0_2px_rgba(242,183,102,0.22)]'
              : 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343943] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
        }`}
      >
        <AnimatePresence>
          {justSwitched && !prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ x: isRtl ? '120%' : '-120%', opacity: 0.7 }}
              animate={{ x: isRtl ? '-140%' : '140%', opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.56, ease: EDITORIAL_EASE }}
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-[#D69E56]/30 to-transparent"
            />
          )}
        </AnimatePresence>

        <span className="relative z-10 inline-flex items-center gap-1.5 min-w-0">
          <motion.span
            animate={{
              rotate: prefersReducedMotion ? 0 : rotationAngle,
              scale: justSwitched && !prefersReducedMotion ? [1, 1.18, 1] : 1,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : {
                    rotate: { duration: 0.48, ease: EDITORIAL_EASE },
                    scale: { duration: 0.36, ease: EDITORIAL_EASE },
                  }
            }
            className="inline-flex items-center justify-center text-[#9A5B13] dark:text-[#F2B766] shrink-0"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          </motion.span>

          <span className="relative inline-flex items-center overflow-hidden min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={activeOption.code}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: labelEnterY, filter: 'blur(1.5px)' }
                }
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: labelExitY, filter: 'blur(1.5px)' }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.18, ease: EDITORIAL_EASE }
                }
                className="inline-flex items-center min-w-0"
              >
                {fullWidth ? (
                  <span
                    lang={activeOption.code}
                    dir={activeOption.dir}
                    className="truncate"
                  >
                    {activeOption.fullLabel}
                    {activeOption.code !== 'en' ? ` · ${activeOption.englishName}` : ''}
                  </span>
                ) : (
                  <>
                    <span lang={activeOption.code} className="sm:hidden">
                      {activeOption.mobileCompactLabel}
                    </span>
                    <span
                      lang={activeOption.code}
                      dir={activeOption.dir}
                      className="hidden sm:inline"
                    >
                      {activeOption.fullLabel}
                    </span>
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </span>

        <motion.span
          aria-hidden="true"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 420, damping: 28 }
          }
          className={`relative z-10 inline-flex items-center justify-center shrink-0 transition-colors duration-150 ${
            isOpen
              ? 'text-[#9A5B13] dark:text-[#F2B766]'
              : 'text-[#525866] dark:text-[#B4BCC8]'
          }`}
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </motion.span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={menuId}
            role="listbox"
            aria-labelledby={triggerId}
            aria-activedescendant={`${menuId}-opt-${LANGUAGE_OPTIONS[highlightedIndex]?.code ?? language}`}
            onKeyDown={handleMenuKeyDown}
            style={{ transformOrigin: menuOrigin }}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, y: placement === 'up' ? 8 : -8, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    y: placement === 'up' ? 6 : -6,
                    scale: 0.96,
                    transition: { duration: 0.14, ease: EDITORIAL_EASE },
                  }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.22, ease: EDITORIAL_EASE }
            }
            className={`absolute end-0 ${menuPositionClass} rounded-lg bg-white/98 dark:bg-[#16191D]/98 backdrop-blur-md border border-[#D9D8D0] dark:border-[#2E343D] shadow-2xl p-1.5 z-50 ${
              fullWidth ? 'inset-x-0 w-full' : 'w-60'
            }`}
          >
            <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] border-b border-[#EBEAE4] dark:border-[#2A2E35] mb-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={language}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.14, ease: EDITORIAL_EASE }}
                  className="truncate"
                >
                  {t.nav.languageLabel}
                </motion.span>
              </AnimatePresence>
              <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums shrink-0">
                {LANGUAGE_OPTIONS.map((opt, idx) => (
                  <span key={opt.code} className="inline-flex items-center gap-1">
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                        ·
                      </span>
                    )}
                    <span
                      className={`transition-colors duration-200 ${
                        language === opt.code
                          ? 'text-[#9A5B13] dark:text-[#F2B766] font-bold'
                          : 'text-[#6B7280] dark:text-[#7A808C]'
                      }`}
                    >
                      {opt.shortLabel}
                    </span>
                  </span>
                ))}
              </span>
            </div>

            <div className="space-y-1">
              {LANGUAGE_OPTIONS.map((option, idx) => {
                const isSelected = language === option.code;
                const isHighlighted = highlightedIndex === idx;
                return (
                  <motion.button
                    key={option.code}
                    ref={(el) => {
                      optionRefs.current[idx] = el;
                    }}
                    id={`${menuId}-opt-${option.code}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    lang={option.code}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: placement === 'up' ? 5 : -5 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : {
                            duration: 0.18,
                            delay: idx * 0.032,
                            ease: EDITORIAL_EASE,
                          }
                    }
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                    onMouseEnter={() => {
                      if (!isSwitching) setHighlightedIndex(idx);
                    }}
                    onClick={() => handleSelectLanguage(option.code)}
                    className={`relative w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md border text-start transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isSelected
                        ? 'border-transparent text-[#121417] dark:text-[#F7F7F4]'
                        : isHighlighted
                          ? 'border-transparent bg-[#F7F7F4] dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4]'
                          : 'border-transparent bg-transparent text-[#121417] dark:text-[#F7F7F4] hover:bg-[#F7F7F4] dark:hover:bg-[#1E2228]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId={`lang-active-bg-${rawId}`}
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 460, damping: 34, mass: 0.85 }
                        }
                        className="absolute inset-0 rounded-md bg-[#FAF7F0] dark:bg-[#242932] border border-[#9A5B13]/50 dark:border-[#D69E56]/60 shadow-2xs"
                      />
                    )}

                    {isSelected && (
                      <motion.span
                        layoutId={`lang-active-bar-${rawId}`}
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 460, damping: 34, mass: 0.85 }
                        }
                        className="absolute inset-y-1.5 start-0.5 w-[2.5px] rounded-full bg-[#9A5B13] dark:bg-[#F2B766]"
                      />
                    )}

                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <motion.span
                        animate={{
                          scale: isSelected && !prefersReducedMotion ? 1.04 : 1,
                        }}
                        transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                        className={`w-7 h-7 rounded flex items-center justify-center font-mono text-[10px] font-bold shrink-0 border transition-colors duration-200 ${
                          isSelected
                            ? 'bg-[#121417] text-[#F2B766] border-[#9A5B13] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#F2B766]'
                            : 'bg-[#F7F7F4] dark:bg-[#1E2228] text-[#525866] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#343942]'
                        }`}
                      >
                        {option.shortLabel}
                      </motion.span>

                      <div className="min-w-0">
                        <div
                          dir={option.dir}
                          className="text-xs font-semibold leading-tight truncate"
                        >
                          {option.fullLabel}
                        </div>
                        <div className="text-[10px] font-mono text-[#525866] dark:text-[#A8AFB9] mt-0.5 truncate">
                          {option.regionHint}
                        </div>
                      </div>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      {isSelected && (
                        <motion.span
                          key={`check-${option.code}`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : { opacity: 0, scale: 0.45, rotate: -18 }
                          }
                          animate={{ opacity: 1, scale: 1, rotate: 0 }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.55 }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.01 }
                              : { type: 'spring', stiffness: 520, damping: 24 }
                          }
                          className="relative z-10 inline-flex items-center justify-center shrink-0 text-[#9A5B13] dark:text-[#F2B766]"
                        >
                          <Check className="w-4 h-4" aria-hidden="true" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

