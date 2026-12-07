import { motion, useReducedMotion } from 'motion/react';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { CURRENCY_META, INR_USD_ORDER } from '../utils/currency';
import { GlobalCurrencySwitcher } from './CurrencySwitcher';

interface CurrencyToggleProps {
  layoutId: string;
  compact?: boolean;
  showRateHint?: boolean;
  mode?: 'global' | 'inr-usd';
}

export function CurrencyToggle({
  layoutId,
  compact = false,
  showRateHint = false,
  mode = 'global',
}: CurrencyToggleProps) {
  const { inrUsdCurrency, setCurrency } = useCurrency();
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  if (mode === 'global') {
    return (
      <GlobalCurrencySwitcher
        layoutId={layoutId}
        variant={compact ? 'dropdown' : 'bar'}
        compact={compact}
        showRateHint={showRateHint}
      />
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2 shrink-0 print:hidden">
      {!compact && (
        <span className="text-[11px] font-medium text-[#525866] dark:text-[#CBD1DB] whitespace-nowrap">
          {t.currency.switcherLabel}:
        </span>
      )}

      <div
        role="radiogroup"
        aria-label={t.currency.toggleAria}
        className="inline-flex items-center gap-0.5 p-0.5 bg-[#EBEAE4] dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] rounded-md"
      >
        {INR_USD_ORDER.map((code) => {
          const meta = CURRENCY_META[code];
          const active = inrUsdCurrency === code;
          const label = code === 'INR' ? t.currency.inrLabel : t.currency.usdLabel;

          return (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={active}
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
                <span>{label}</span>
                {meta.code === 'INR' && <span className="sr-only">Indian Rupee</span>}
                {meta.code === 'USD' && <span className="sr-only">US Dollar</span>}
              </span>
            </button>
          );
        })}
      </div>

      {showRateHint && (
        <span
          dir="ltr"
          className="text-[11px] font-mono text-[#6B7280] dark:text-[#B4BCC8] tabular-nums whitespace-nowrap"
        >
          ({CURRENCY_META.USD.rateLabel})
        </span>
      )}
    </div>
  );
}
