import { useEffect, useRef, useState } from 'react';
import { Accessibility, Check, Contrast, Minus, Plus, RotateCcw, Type, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';

const A11Y_STORAGE_KEY = 'mahi-group-a11y';
const FONT_SCALES = [100, 112, 125, 138] as const;
type FontScale = (typeof FONT_SCALES)[number];

interface StoredA11yPrefs {
  fontScale: FontScale;
  highContrast: boolean;
}

function readInitialPrefs(): StoredA11yPrefs {
  if (typeof window === 'undefined') {
    return { fontScale: 100, highContrast: false };
  }
  try {
    const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
    if (!raw) return { fontScale: 100, highContrast: false };
    const parsed = JSON.parse(raw) as Partial<StoredA11yPrefs>;
    const validScale = FONT_SCALES.includes(parsed.fontScale as FontScale)
      ? (parsed.fontScale as FontScale)
      : 100;
    return {
      fontScale: validScale,
      highContrast: parsed.highContrast === true,
    };
  } catch {
    return { fontScale: 100, highContrast: false };
  }
}

export function AccessibilityControlsWidget() {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [prefs, setPrefs] = useState<StoredA11yPrefs>(readInitialPrefs);
  const [announcement, setAnnouncement] = useState<string>('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { fontScale, highContrast } = prefs;
  const currentScaleIndex = FONT_SCALES.indexOf(fontScale);
  const isModified = fontScale !== 100 || highContrast;

  useEffect(() => {
    const root = document.documentElement;
    if (fontScale === 100) {
      root.style.fontSize = '';
      root.removeAttribute('data-font-scale');
    } else {
      root.style.fontSize = `${16 * (fontScale / 100)}px`;
      root.setAttribute('data-font-scale', String(fontScale));
    }

    root.classList.toggle('high-contrast', highContrast);

    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota / iframe restrictions
    }
  }, [fontScale, highContrast, prefs]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen]);

  const setFontScale = (nextScale: FontScale) => {
    setPrefs((prev) => ({ ...prev, fontScale: nextScale }));
    setAnnouncement(`${t.accessibility.statusFontUpdated} ${nextScale}%`);
  };

  const handleDecrease = () => {
    if (currentScaleIndex > 0) {
      setFontScale(FONT_SCALES[currentScaleIndex - 1]);
    }
  };

  const handleIncrease = () => {
    if (currentScaleIndex < FONT_SCALES.length - 1) {
      setFontScale(FONT_SCALES[currentScaleIndex + 1]);
    }
  };

  const handleToggleContrast = () => {
    setPrefs((prev) => {
      const next = !prev.highContrast;
      setAnnouncement(
        next ? t.accessibility.statusContrastEnabled : t.accessibility.statusContrastDisabled,
      );
      return { ...prev, highContrast: next };
    });
  };

  const handleReset = () => {
    setPrefs({ fontScale: 100, highContrast: false });
    setAnnouncement(t.accessibility.statusReset);
  };

  return (
    <div ref={containerRef} className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-5 start-3 sm:start-6 z-40 print:hidden">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-modal="false"
            aria-labelledby="a11y-widget-title"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
            }
            className="mb-3 w-[300px] sm:w-[325px] max-w-[calc(100vw-2rem)] rounded-xl bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2E343D] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#EBEAE4] dark:border-[#2A2E35] bg-[#FCFBF8] dark:bg-[#121519]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-md bg-[#FAF7F0] dark:bg-[#242932] border border-[#9A5B13]/40 dark:border-[#D69E56]/55 inline-flex items-center justify-center shrink-0">
                  <Accessibility
                    className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766]"
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <h2
                    id="a11y-widget-title"
                    className="font-display text-xs font-bold text-[#121417] dark:text-[#F7F7F4] truncate"
                  >
                    {t.accessibility.panelTitle}
                  </h2>
                  <p className="text-[11px] text-[#525866] dark:text-[#CBD1DB] truncate">
                    {t.accessibility.panelSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t.accessibility.closeAria}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body Controls */}
            <div className="p-4 space-y-4">
              {/* Font Size Control */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    <Type className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{t.accessibility.fontSizeLabel}</span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                    {fontScale}%
                  </span>
                </div>

                {/* Stepper Row */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDecrease}
                    disabled={currentScaleIndex <= 0}
                    aria-label={t.accessibility.decreaseAria}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <div
                    role="group"
                    aria-label={t.accessibility.fontSizeLabel}
                    className="flex-1 grid grid-cols-4 gap-1 p-1 rounded-md bg-[#EBEAE4] dark:bg-[#121519] border border-[#D9D8D0] dark:border-[#2A2E35]"
                  >
                    {FONT_SCALES.map((scale, idx) => {
                      const active = fontScale === scale;
                      return (
                        <button
                          key={scale}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setFontScale(scale)}
                          className={`py-1.5 px-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-white dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] border-b-2 border-[#9A5B13] dark:border-[#D69E56] shadow-xs'
                              : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                          }`}
                        >
                          {t.accessibility.scaleLabels[idx] ?? `${scale}%`}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleIncrease}
                    disabled={currentScaleIndex >= FONT_SCALES.length - 1}
                    aria-label={t.accessibility.increaseAria}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* High Contrast Switch */}
              <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
                <button
                  type="button"
                  role="switch"
                  aria-checked={highContrast}
                  onClick={handleToggleContrast}
                  className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border text-start transition-colors cursor-pointer ${
                    highContrast
                      ? 'bg-[#FAF7F0] dark:bg-[#22262E] border-[#9A5B13] dark:border-[#D69E56]'
                      : 'bg-[#F7F7F4] dark:bg-[#121519] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/60 dark:hover:border-[#D69E56]/60'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Contrast
                      className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {t.accessibility.highContrastLabel}
                      </div>
                      <div className="text-[11px] text-[#525866] dark:text-[#CBD1DB] leading-snug mt-0.5">
                        {t.accessibility.highContrastDesc}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold shrink-0 ${
                      highContrast
                        ? 'bg-[#121417] text-white dark:bg-[#D69E56] dark:text-[#121417]'
                        : 'bg-[#EBEAE4] dark:bg-[#1E2228] text-[#525866] dark:text-[#CBD1DB]'
                    }`}
                  >
                    {highContrast && <Check className="w-3 h-3" aria-hidden="true" />}
                    <span>
                      {highContrast ? t.accessibility.highContrastOn : t.accessibility.highContrastOff}
                    </span>
                  </span>
                </button>
              </div>

              {/* Footer Row: Reset & Shortcut */}
              <div className="pt-2 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-[#6B7280] dark:text-[#B4BCC8]">
                  {t.accessibility.shortcutHint}
                </span>
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={!isModified}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>{t.accessibility.resetLabel}</span>
                </button>
              </div>

              {/* Screen Reader Live Feedback */}
              <div role="status" aria-live="polite" className="sr-only">
                {announcement}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Compact Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? t.accessibility.closeAria : t.accessibility.openAria}
        title={t.accessibility.openAria}
        className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] rounded-full border shadow-lg text-xs font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
          isOpen || isModified
            ? 'bg-[#121417] text-white border-[#9A5B13] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#F2B766]'
            : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
        }`}
      >
        <Accessibility
          className={`w-4 h-4 shrink-0 ${
            isOpen || isModified
              ? 'text-[#F2B766] dark:text-[#121417]'
              : 'text-[#9A5B13] dark:text-[#F2B766]'
          }`}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{t.accessibility.buttonLabel}</span>
        {isModified && (
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full bg-[#5BD68D] dark:bg-[#121417] shrink-0"
          />
        )}
      </button>
    </div>
  );
}
