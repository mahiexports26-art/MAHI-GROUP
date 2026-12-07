import { KeyboardEvent as ReactKeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronDown, Coins, RotateCcw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CURRENCY_META,
  CURRENCY_ORDER,
  CurrencyCode,
  PRIMARY_CURRENCY_ORDER,
} from '../utils/currency';

interface CurrencySwitcherProps {
  layoutId?: string;
  variant?: 'bar' | 'dropdown' | 'navbar-toggle';
  compact?: boolean;
  fullWidth?: boolean;
  showRateHint?: boolean;
  placement?: 'down' | 'up';
}

export function CurrencySwitcher({
  layoutId = 'global-currency-switcher-pill',
  variant = 'bar',
  compact = false,
  fullWidth = false,
  showRateHint = false,
  placement = 'down',
}: CurrencySwitcherProps) {
  const {
    currency,
    localCurrency,
    isUsingLocalCurrency,
    nextQuickToggleCurrency,
    setCurrency,
    resetToLocalCurrency,
    cycleQuickCurrency,
  } = useCurrency();
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const [menuOpen, setMenuOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(() =>
    Math.max(0, CURRENCY_ORDER.indexOf(currency))
  );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rawId = useId().replace(/:/g, '');
  const triggerId = `currency-trigger-${rawId}`;
  const listboxId = `currency-listbox-${rawId}`;
  const optionIdFor = (code: CurrencyCode) => `currency-option-${rawId}-${code}`;

  const activeMeta = CURRENCY_META[currency];
  const nextToggleMeta = CURRENCY_META[nextQuickToggleCurrency];
  const isUp = placement === 'up';

  const quickToggleTitle = useMemo(() => {
    if (language === 'hi') {
      return `मुद्रा बदलें: ${activeMeta.code} → ${nextToggleMeta.code} (${nextToggleMeta.fullName})`;
    }
    if (language === 'ar') {
      return `تبديل العملة سريعًا: ${activeMeta.code} ← ${nextToggleMeta.code} (${nextToggleMeta.fullName})`;
    }
    return `Quick toggle currency: ${activeMeta.code} → ${nextToggleMeta.code} (${nextToggleMeta.fullName})`;
  }, [language, activeMeta.code, nextToggleMeta.code, nextToggleMeta.fullName]);

  const quickBarHeading =
    language === 'hi' ? 'त्वरित चुनें' : language === 'ar' ? 'تبديل سريع' : 'Quick toggle';

  const allCurrenciesAria =
    language === 'hi'
      ? `सभी मुद्राएं चुनें (वर्तमान: ${activeMeta.code})`
      : language === 'ar'
        ? `اختر من جميع العملات (الحالية: ${activeMeta.code})`
        : `Select from all currencies (current: ${activeMeta.code})`;

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleWindowKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleWindowKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleWindowKeyDown);
    };
  }, [menuOpen]);

  const openMenuAt = (index: number) => {
    const safeIdx = Math.max(0, Math.min(CURRENCY_ORDER.length - 1, index));
    setFocusedIndex(safeIdx);
    setMenuOpen(true);
    window.requestAnimationFrame(() => {
      optionRefs.current[safeIdx]?.focus();
    });
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const currentIdx = Math.max(0, CURRENCY_ORDER.indexOf(currency));
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (menuOpen) {
        const nextIdx = (focusedIndex + 1) % CURRENCY_ORDER.length;
        setFocusedIndex(nextIdx);
        optionRefs.current[nextIdx]?.focus();
      } else {
        openMenuAt(currentIdx);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (menuOpen) {
        const prevIdx = (focusedIndex - 1 + CURRENCY_ORDER.length) % CURRENCY_ORDER.length;
        setFocusedIndex(prevIdx);
        optionRefs.current[prevIdx]?.focus();
      } else {
        openMenuAt(CURRENCY_ORDER.length - 1);
      }
    } else if (event.key === 'Home' && menuOpen) {
      event.preventDefault();
      setFocusedIndex(0);
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End' && menuOpen) {
      event.preventDefault();
      const last = CURRENCY_ORDER.length - 1;
      setFocusedIndex(last);
      optionRefs.current[last]?.focus();
    }
  };

  const handleOptionKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = (index + 1) % CURRENCY_ORDER.length;
      setFocusedIndex(nextIdx);
      optionRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = (index - 1 + CURRENCY_ORDER.length) % CURRENCY_ORDER.length;
      setFocusedIndex(prevIdx);
      optionRefs.current[prevIdx]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setFocusedIndex(0);
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = CURRENCY_ORDER.length - 1;
      setFocusedIndex(last);
      optionRefs.current[last]?.focus();
    } else if (event.key === 'Tab') {
      setMenuOpen(false);
    }
  };

  const barCurrencies = useMemo<CurrencyCode[]>(() => {
    const ordered: CurrencyCode[] = [];
    const pushUnique = (code: CurrencyCode) => {
      if (!ordered.includes(code)) ordered.push(code);
    };
    pushUnique(localCurrency);
    pushUnique(currency);
    for (const code of PRIMARY_CURRENCY_ORDER) {
      pushUnique(code);
    }
    return ordered;
  }, [localCurrency, currency]);

  const handleSelectCurrency = (code: CurrencyCode) => {
    setCurrency(code);
    setMenuOpen(false);
    triggerRef.current?.focus();
  };

  const renderDropdownMenu = () => (
    <AnimatePresence>
      {menuOpen && (
        <motion.div
          id={listboxId}
          role="listbox"
          aria-labelledby={triggerId}
          aria-activedescendant={optionIdFor(CURRENCY_ORDER[focusedIndex] ?? currency)}
          initial={
            prefersReducedMotion
              ? { opacity: 1 }
              : { opacity: 0, y: isUp ? 6 : -6, scale: 0.98 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, y: isUp ? 4 : -4, scale: 0.98 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { duration: 0.16, ease: [0.16, 1, 0.3, 1] }
          }
          className={`absolute end-0 rounded-lg bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2E343D] shadow-2xl p-1.5 z-50 ${
            isUp ? 'bottom-full mb-2' : 'top-full mt-2'
          } ${fullWidth ? 'inset-x-0 w-full' : 'w-68'}`}
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] border-b border-[#EBEAE4] dark:border-[#2A2E35] mb-1.5">
            <span>{t.currency.switcherLabel}</span>
            <span className="text-[#1E6B43] dark:text-[#5BD68D]">
              {t.currency.localBadge}: {localCurrency}
            </span>
          </div>

          {/* One-tap quick toggle strip for the 5 primary corridor currencies */}
          <div
            className="px-1.5 pb-1.5 mb-1 border-b border-[#EBEAE4] dark:border-[#2A2E35]"
            aria-label={quickBarHeading}
          >
            <div className="grid grid-cols-5 gap-1 p-0.5 rounded-md bg-[#F2F1EC] dark:bg-[#101317] border border-[#E3E2DC] dark:border-[#262B33]">
              {PRIMARY_CURRENCY_ORDER.map((code) => {
                const isSelected = currency === code;
                return (
                  <button
                    key={`quick-${code}`}
                    type="button"
                    onClick={() => handleSelectCurrency(code)}
                    dir="ltr"
                    className={`py-1 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isSelected
                        ? 'bg-[#121417] text-[#F2B766] dark:bg-[#D69E56] dark:text-[#121417] shadow-xs'
                        : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white hover:bg-white/70 dark:hover:bg-[#1E2228]'
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto space-y-0.5 pr-0.5">
            {CURRENCY_ORDER.map((code, index) => {
              const meta = CURRENCY_META[code];
              const isSelected = currency === code;
              const isLocal = localCurrency === code;

              return (
                <button
                  key={code}
                  ref={(el) => {
                    optionRefs.current[index] = el;
                  }}
                  id={optionIdFor(code)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onFocus={() => setFocusedIndex(index)}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  onClick={() => handleSelectCurrency(code)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    isSelected
                      ? 'bg-[#FAF7F0] dark:bg-[#242932] border-[#9A5B13]/45 dark:border-[#D69E56]/55 text-[#121417] dark:text-[#F7F7F4]'
                      : 'bg-transparent border-transparent text-[#121417] dark:text-[#F7F7F4] hover:bg-[#F7F7F4] dark:hover:bg-[#1E2228]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      dir="ltr"
                      className={`w-8 h-7 rounded flex items-center justify-center font-mono text-[11px] font-bold shrink-0 border ${
                        isSelected
                          ? 'bg-[#121417] text-[#F2B766] border-[#9A5B13] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#F2B766]'
                          : 'bg-[#F7F7F4] dark:bg-[#1E2228] text-[#9A5B13] dark:text-[#F2B766] border-[#D9D8D0] dark:border-[#343942]'
                      }`}
                    >
                      {meta.symbol}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold leading-tight">
                        <span className="font-mono">{meta.shortLabel}</span>
                        <span className="text-[#525866] dark:text-[#B4BCC8] font-normal truncate">
                          {meta.fullName}
                        </span>
                      </div>
                      <div
                        dir="ltr"
                        className="text-[10px] font-mono text-[#525866] dark:text-[#A8AFB9] mt-0.5 tabular-nums flex items-center gap-1.5"
                      >
                        <span>{meta.rateLabel}</span>
                        {isLocal && (
                          <span className="text-[#1E6B43] dark:text-[#5BD68D] font-semibold">
                            · {t.currency.localBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <Check
                      className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {!isUsingLocalCurrency && (
            <div className="mt-1 pt-1 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
              <button
                type="button"
                onClick={() => {
                  resetToLocalCurrency();
                  setMenuOpen(false);
                  triggerRef.current?.focus();
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-[11px] font-medium text-[#1E6B43] dark:text-[#5BD68D] hover:bg-[#F3F9F5] dark:hover:bg-[#14261C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>
                    {t.currency.useLocalCta} ({localCurrency})
                  </span>
                </span>
                <span dir="ltr" className="font-mono text-[10px] opacity-85">
                  {CURRENCY_META[localCurrency].symbol}
                </span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Split Navbar Currency Toggle: 1-click instant cycle (INR ↔ USD ↔ AED) + full 9-currency listbox menu
  if (variant === 'navbar-toggle') {
    return (
      <div
        ref={containerRef}
        className="relative inline-flex items-stretch shrink-0 print:hidden"
      >
        <div
          className={`inline-flex items-stretch min-h-[38px] rounded-md border overflow-hidden transition-colors duration-150 ${
            menuOpen
              ? 'bg-[#FAF7F0] dark:bg-[#242932] border-[#9A5B13] dark:border-[#D69E56] shadow-xs'
              : 'bg-white dark:bg-[#1E2228] border-[#D9D8D0] dark:border-[#343943] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
          }`}
        >
          {/* Left: instant 1-click quick toggle across INR / USD / AED */}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              cycleQuickCurrency();
            }}
            aria-label={quickToggleTitle}
            title={quickToggleTitle}
            className="group inline-flex items-center gap-1 ps-2.5 pe-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:bg-[#FAF7F0] dark:hover:bg-[#252A33] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13]"
          >
            <span dir="ltr" className="inline-flex items-center gap-1 font-mono tabular-nums">
              {!activeMeta.prefixCodeInFormat && (
                <span className="text-[#9A5B13] dark:text-[#F2B766] font-bold">
                  {activeMeta.symbol}
                </span>
              )}
              <motion.span
                key={activeMeta.code}
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.14 }}
                className={
                  activeMeta.prefixCodeInFormat
                    ? 'text-[#9A5B13] dark:text-[#F2B766] font-bold'
                    : ''
                }
              >
                {activeMeta.shortLabel}
              </motion.span>
            </span>
            <ArrowLeftRight
              className="w-3 h-3 text-[#7A808C] dark:text-[#9CA3AF] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-transform duration-150 group-hover:scale-110 shrink-0 hidden sm:inline"
              aria-hidden="true"
            />
          </button>

          {/* Subtle vertical divider */}
          <span
            aria-hidden="true"
            className="w-px self-stretch my-1.5 bg-[#E3E2DC] dark:bg-[#343943] shrink-0"
          />

          {/* Right: full 9-currency dropdown trigger */}
          <button
            ref={triggerRef}
            id={triggerId}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            aria-controls={listboxId}
            aria-label={allCurrenciesAria}
            title={`${t.currency.switcherLabel}: ${activeMeta.fullName} (${activeMeta.rateLabel})`}
            onClick={() => {
              if (menuOpen) {
                setMenuOpen(false);
              } else {
                setFocusedIndex(Math.max(0, CURRENCY_ORDER.indexOf(currency)));
                setMenuOpen(true);
              }
            }}
            onKeyDown={handleTriggerKeyDown}
            className="inline-flex items-center justify-center px-1.5 text-[#525866] dark:text-[#B4BCC8] hover:text-[#9A5B13] dark:hover:text-[#F2B766] hover:bg-[#FAF7F0] dark:hover:bg-[#252A33] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13]"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                menuOpen ? 'rotate-180 text-[#9A5B13] dark:text-[#F2B766]' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {renderDropdownMenu()}
      </div>
    );
  }

  if (variant === 'dropdown') {
    return (
      <div
        ref={containerRef}
        className={fullWidth ? 'relative w-full print:hidden' : 'relative shrink-0 print:hidden'}
      >
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={menuOpen}
          aria-controls={listboxId}
          aria-label={`${t.currency.switcherAria}: ${activeMeta.fullName} (${activeMeta.code})`}
          title={`${t.currency.switcherLabel}: ${activeMeta.fullName} (${activeMeta.rateLabel})`}
          onClick={() => {
            if (menuOpen) {
              setMenuOpen(false);
            } else {
              setFocusedIndex(Math.max(0, CURRENCY_ORDER.indexOf(currency)));
              setMenuOpen(true);
            }
          }}
          onKeyDown={handleTriggerKeyDown}
          className={`inline-flex items-center justify-between gap-1.5 px-2.5 min-h-[38px] rounded-md border text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
            fullWidth ? 'w-full px-3.5 py-2.5' : 'shrink-0'
          } ${
            menuOpen
              ? 'bg-[#FAF7F0] dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13] dark:border-[#D69E56] shadow-xs'
              : 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343943] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0" dir="ltr">
            <Coins
              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
              aria-hidden="true"
            />
            {!activeMeta.prefixCodeInFormat && (
              <span className="font-mono text-[#9A5B13] dark:text-[#F2B766]">
                {activeMeta.symbol}
              </span>
            )}
            <span className="font-mono">{activeMeta.shortLabel}</span>
            {fullWidth && (
              <span className="text-[11px] font-normal text-[#525866] dark:text-[#B4BCC8] truncate">
                · {activeMeta.fullName}
                {isUsingLocalCurrency ? ` (${t.currency.localBadge})` : ''}
              </span>
            )}
          </span>

          <ChevronDown
            className={`w-3.5 h-3.5 text-[#525866] dark:text-[#B4BCC8] transition-transform duration-150 shrink-0 ${
              menuOpen ? 'rotate-180 text-[#9A5B13] dark:text-[#F2B766]' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {renderDropdownMenu()}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative inline-flex flex-wrap items-center gap-2 shrink-0 print:hidden"
    >
      {!compact && (
        <span className="text-[11px] font-medium text-[#525866] dark:text-[#CBD1DB] whitespace-nowrap">
          {t.currency.switcherLabel}:
        </span>
      )}

      <div
        role="radiogroup"
        aria-label={t.currency.switcherAria}
        className="inline-flex items-center gap-0.5 p-0.5 bg-[#EBEAE4] dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] rounded-md overflow-x-auto max-w-full"
      >
        {barCurrencies.map((code) => {
          const meta = CURRENCY_META[code];
          const active = currency === code;
          const isLocal = localCurrency === code;

          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={active}
              title={
                isLocal
                  ? `${meta.fullName} (${t.currency.autoDetectedHint})`
                  : `${meta.fullName} (${meta.rateLabel})`
              }
              onClick={() => setCurrency(code)}
              className={`relative px-2.5 py-1.5 min-h-[32px] text-[11px] font-mono font-semibold rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                active
                  ? 'text-[#121417] dark:text-[#F7F7F4]'
                  : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 440, damping: 34 }
                  }
                  className="absolute inset-0 bg-white dark:bg-[#242932] rounded shadow-xs border-b-2 border-[#9A5B13] dark:border-[#D69E56]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1" dir="ltr">
                {!meta.prefixCodeInFormat && (
                  <span className="text-[#9A5B13] dark:text-[#F2B766]">{meta.symbol}</span>
                )}
                <span>{meta.shortLabel}</span>
                {isLocal && (
                  <span className="text-[9px] font-sans font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                    · {t.currency.localBadge}
                  </span>
                )}
              </span>
            </button>
          );
        })}

        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={menuOpen}
          aria-controls={listboxId}
          aria-label={t.currency.moreCurrenciesLabel}
          title={t.currency.moreCurrenciesLabel}
          onClick={() => {
            if (menuOpen) {
              setMenuOpen(false);
            } else {
              setFocusedIndex(Math.max(0, CURRENCY_ORDER.indexOf(currency)));
              setMenuOpen(true);
            }
          }}
          onKeyDown={handleTriggerKeyDown}
          className="inline-flex items-center justify-center px-2 py-1.5 min-h-[32px] text-[11px] font-mono text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white rounded transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${
              menuOpen ? 'rotate-180 text-[#9A5B13] dark:text-[#F2B766]' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {showRateHint && (
        <span
          dir="ltr"
          className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#6B7280] dark:text-[#B4BCC8] tabular-nums whitespace-nowrap"
        >
          <span>({activeMeta.rateLabel})</span>
          {!isUsingLocalCurrency && (
            <button
              type="button"
              onClick={resetToLocalCurrency}
              className="font-sans text-[11px] font-semibold text-[#1E6B43] dark:text-[#5BD68D] hover:underline underline-offset-2 cursor-pointer"
            >
              {t.currency.useLocalCta} ({localCurrency})
            </button>
          )}
        </span>
      )}

      {renderDropdownMenu()}
    </div>
  );
}

export const GlobalCurrencySwitcher = CurrencySwitcher;
