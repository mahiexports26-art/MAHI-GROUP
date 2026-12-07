import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CURRENCY_ORDER,
  CurrencyCode,
  detectLocalCurrency,
  getDefaultCurrencyForLanguage,
  isSupportedCurrencyCode,
} from '../utils/currency';

const CURRENCY_STORAGE_KEY = 'mahi_currency_preference';
const QUICK_TOGGLE_CYCLE: readonly CurrencyCode[] = ['INR', 'USD', 'AED'];

interface CurrencyContextValue {
  currency: CurrencyCode;
  localCurrency: CurrencyCode;
  localDetectionSource: 'timezone' | 'locale' | 'language';
  isUsingLocalCurrency: boolean;
  hasExplicitChoice: boolean;
  inrUsdCurrency: 'INR' | 'USD';
  availableCurrencies: readonly CurrencyCode[];
  nextQuickToggleCurrency: CurrencyCode;
  manualChangeSeq: number;
  setCurrency: (currency: CurrencyCode) => void;
  resetToLocalCurrency: () => void;
  toggleInrUsd: () => void;
  cycleQuickCurrency: () => void;
  defaultCurrencyForLanguage: CurrencyCode;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const defaultCurrencyForLanguage = getDefaultCurrencyForLanguage(language);
  const localDetection = useMemo(() => detectLocalCurrency(language), [language]);
  const localCurrency = localDetection.currency;

  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
        if (isSupportedCurrencyCode(stored)) {
          return stored;
        }
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
    return detectLocalCurrency(language).currency;
  });

  const [hasExplicitChoice, setHasExplicitChoice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      return isSupportedCurrencyCode(stored);
    } catch {
      return false;
    }
  });

  const [manualChangeSeq, setManualChangeSeq] = useState(0);
  const currencyRef = useRef<CurrencyCode>(currency);
  currencyRef.current = currency;

  // Sync to detected local/language currency only if the user hasn't picked a manual currency
  useEffect(() => {
    if (!hasExplicitChoice) {
      setCurrencyState(localCurrency);
    }
  }, [localCurrency, hasExplicitChoice]);

  // Synchronize currency preference across open browser tabs/windows
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== CURRENCY_STORAGE_KEY) return;
      if (isSupportedCurrencyCode(event.newValue)) {
        setHasExplicitChoice(true);
        setCurrencyState(event.newValue);
      } else if (event.newValue === null) {
        setHasExplicitChoice(false);
        setCurrencyState(localCurrency);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [localCurrency]);

  const setCurrency = useCallback((next: CurrencyCode) => {
    const changed = currencyRef.current !== next;
    currencyRef.current = next;
    setHasExplicitChoice(true);
    setCurrencyState(next);
    if (changed) {
      setManualChangeSeq((seq) => seq + 1);
    }
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const resetToLocalCurrency = useCallback(() => {
    const changed = currencyRef.current !== localCurrency;
    currencyRef.current = localCurrency;
    setHasExplicitChoice(false);
    setCurrencyState(localCurrency);
    if (changed) {
      setManualChangeSeq((seq) => seq + 1);
    }
    try {
      window.localStorage.removeItem(CURRENCY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [localCurrency]);

  const inrUsdCurrency: 'INR' | 'USD' = currency === 'INR' ? 'INR' : 'USD';

  const toggleInrUsd = useCallback(() => {
    setCurrency(inrUsdCurrency === 'INR' ? 'USD' : 'INR');
  }, [inrUsdCurrency, setCurrency]);

  const nextQuickToggleCurrency = useMemo<CurrencyCode>(() => {
    const idx = QUICK_TOGGLE_CYCLE.indexOf(currency);
    if (idx === -1) {
      return localCurrency !== currency ? localCurrency : 'USD';
    }
    return QUICK_TOGGLE_CYCLE[(idx + 1) % QUICK_TOGGLE_CYCLE.length];
  }, [currency, localCurrency]);

  const cycleQuickCurrency = useCallback(() => {
    setCurrency(nextQuickToggleCurrency);
  }, [nextQuickToggleCurrency, setCurrency]);

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        localCurrency,
        localDetectionSource: localDetection.detectedBy,
        isUsingLocalCurrency: currency === localCurrency,
        hasExplicitChoice,
        inrUsdCurrency,
        availableCurrencies: CURRENCY_ORDER,
        nextQuickToggleCurrency,
        manualChangeSeq,
        setCurrency,
        resetToLocalCurrency,
        toggleInrUsd,
        cycleQuickCurrency,
        defaultCurrencyForLanguage,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return ctx;
}

