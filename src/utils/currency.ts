import { Language } from '../i18n/LanguageContext';

export type CurrencyCode =
  | 'INR'
  | 'USD'
  | 'AED'
  | 'GBP'
  | 'EUR'
  | 'SAR'
  | 'SGD'
  | 'CAD'
  | 'AUD';

export type EstimateUnitKey =
  | 'monthlyContract'
  | 'outrightValue'
  | 'annualLease'
  | 'unitPrice'
  | 'transferFee'
  | 'exportLot'
  | 'airFreightLot'
  | 'customScope'
  | 'advisoryRetainer'
  | 'dailyRental'
  | 'monthlyRental';

export interface EstimateRangeInr {
  minInr: number;
  maxInr: number;
  unitKey: EstimateUnitKey;
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  shortLabel: string;
  fullName: string;
  regionHint: string;
  rateFromInr: number;
  rateLabel: string;
  prefixCodeInFormat?: boolean;
}

/**
 * Indicative conversion rates anchored to INR base figures.
 */
export const CURRENCY_META: Record<CurrencyCode, CurrencyMeta> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    shortLabel: 'INR',
    fullName: 'Indian Rupee',
    regionHint: 'India Corridor',
    rateFromInr: 1,
    rateLabel: 'INR Base',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    shortLabel: 'USD',
    fullName: 'US Dollar',
    regionHint: 'US & Global',
    rateFromInr: 1 / 84.5,
    rateLabel: '1 USD ≈ ₹84.5',
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    shortLabel: 'AED',
    fullName: 'UAE Dirham',
    regionHint: 'Dubai & UAE',
    rateFromInr: 1 / 23.0,
    rateLabel: '1 AED ≈ ₹23.0',
    prefixCodeInFormat: true,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    shortLabel: 'GBP',
    fullName: 'British Pound',
    regionHint: 'United Kingdom',
    rateFromInr: 1 / 107.0,
    rateLabel: '1 GBP ≈ ₹107.0',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    shortLabel: 'EUR',
    fullName: 'Euro',
    regionHint: 'Eurozone',
    rateFromInr: 1 / 91.5,
    rateLabel: '1 EUR ≈ ₹91.5',
  },
  SAR: {
    code: 'SAR',
    symbol: 'SAR',
    shortLabel: 'SAR',
    fullName: 'Saudi Riyal',
    regionHint: 'Saudi Arabia',
    rateFromInr: 1 / 22.5,
    rateLabel: '1 SAR ≈ ₹22.5',
    prefixCodeInFormat: true,
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    shortLabel: 'SGD',
    fullName: 'Singapore Dollar',
    regionHint: 'Singapore',
    rateFromInr: 1 / 63.0,
    rateLabel: '1 SGD ≈ ₹63.0',
  },
  CAD: {
    code: 'CAD',
    symbol: 'C$',
    shortLabel: 'CAD',
    fullName: 'Canadian Dollar',
    regionHint: 'Canada',
    rateFromInr: 1 / 60.5,
    rateLabel: '1 CAD ≈ ₹60.5',
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    shortLabel: 'AUD',
    fullName: 'Australian Dollar',
    regionHint: 'Australia',
    rateFromInr: 1 / 55.0,
    rateLabel: '1 AUD ≈ ₹55.0',
  },
};

export const CURRENCY_ORDER: CurrencyCode[] = [
  'INR',
  'USD',
  'AED',
  'GBP',
  'EUR',
  'SAR',
  'SGD',
  'CAD',
  'AUD',
];

export const PRIMARY_CURRENCY_ORDER: CurrencyCode[] = ['INR', 'USD', 'AED', 'GBP', 'EUR'];
export const INR_USD_ORDER: readonly ('INR' | 'USD')[] = ['INR', 'USD'];

export function isSupportedCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && value in CURRENCY_META;
}

/**
 * Maps interface language to intuitive regional currency defaults:
 * - Hindi ('hi')   -> INR
 * - Arabic ('ar')  -> AED
 * - English ('en') -> USD
 */
export function getDefaultCurrencyForLanguage(language: Language): CurrencyCode {
  if (language === 'hi') return 'INR';
  if (language === 'ar') return 'AED';
  return 'USD';
}

const EUROZONE_COUNTRY_CODES = new Set([
  'AT',
  'BE',
  'CY',
  'DE',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PT',
  'SI',
  'SK',
]);

const TIMEZONE_TO_CURRENCY: Record<string, CurrencyCode> = {
  'Asia/Kolkata': 'INR',
  'Asia/Calcutta': 'INR',
  'Asia/Colombo': 'INR',
  'Asia/Dubai': 'AED',
  'Asia/Abu_Dhabi': 'AED',
  'Asia/Muscat': 'AED',
  'Asia/Riyadh': 'SAR',
  'Asia/Qatar': 'AED',
  'Asia/Singapore': 'SGD',
  'Europe/London': 'GBP',
  'Europe/Belfast': 'GBP',
  'Australia/Sydney': 'AUD',
  'Australia/Melbourne': 'AUD',
  'Australia/Brisbane': 'AUD',
  'Australia/Perth': 'AUD',
  'Australia/Adelaide': 'AUD',
  'America/Toronto': 'CAD',
  'America/Vancouver': 'CAD',
  'America/Edmonton': 'CAD',
  'America/Winnipeg': 'CAD',
  'America/Halifax': 'CAD',
  'America/Montreal': 'CAD',
};

const EURO_TIMEZONE_PREFIXES = [
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Madrid',
  'Europe/Rome',
  'Europe/Amsterdam',
  'Europe/Brussels',
  'Europe/Vienna',
  'Europe/Dublin',
  'Europe/Lisbon',
  'Europe/Athens',
  'Europe/Helsinki',
  'Europe/Luxembourg',
  'Europe/Milan',
  'Europe/Munich',
];

export interface LocalCurrencyDetection {
  currency: CurrencyCode;
  detectedBy: 'timezone' | 'locale' | 'language';
}

/**
 * Detects the visitor's local currency using browser timezone first,
 * then navigator locale region subtags, and finally language default.
 */
export function detectLocalCurrency(fallbackLanguage: Language): LocalCurrencyDetection {
  if (typeof window !== 'undefined') {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        if (TIMEZONE_TO_CURRENCY[tz]) {
          return { currency: TIMEZONE_TO_CURRENCY[tz], detectedBy: 'timezone' };
        }
        if (EURO_TIMEZONE_PREFIXES.includes(tz)) {
          return { currency: 'EUR', detectedBy: 'timezone' };
        }
        if (tz.startsWith('Australia/')) {
          return { currency: 'AUD', detectedBy: 'timezone' };
        }
        if (tz.startsWith('America/')) {
          return { currency: 'USD', detectedBy: 'timezone' };
        }
      }
    } catch {
      // Ignore Intl errors in restricted browsers
    }

    try {
      const locales: readonly string[] =
        Array.isArray(navigator.languages) && navigator.languages.length > 0
          ? navigator.languages
          : navigator.language
            ? [navigator.language]
            : [];

      for (const locale of locales) {
        const parts = locale.split(/[-_]/);
        const langSubtag = parts[0]?.toLowerCase();
        const regionSubtag = parts
          .find((p: string, idx: number) => idx > 0 && p.length === 2)
          ?.toUpperCase();

        if (regionSubtag === 'IN') return { currency: 'INR', detectedBy: 'locale' };
        if (regionSubtag === 'AE') return { currency: 'AED', detectedBy: 'locale' };
        if (regionSubtag === 'SA') return { currency: 'SAR', detectedBy: 'locale' };
        if (regionSubtag === 'GB') return { currency: 'GBP', detectedBy: 'locale' };
        if (regionSubtag === 'SG') return { currency: 'SGD', detectedBy: 'locale' };
        if (regionSubtag === 'CA') return { currency: 'CAD', detectedBy: 'locale' };
        if (regionSubtag === 'AU') return { currency: 'AUD', detectedBy: 'locale' };
        if (regionSubtag === 'US') return { currency: 'USD', detectedBy: 'locale' };
        if (regionSubtag && EUROZONE_COUNTRY_CODES.has(regionSubtag)) {
          return { currency: 'EUR', detectedBy: 'locale' };
        }

        if (langSubtag === 'hi') return { currency: 'INR', detectedBy: 'locale' };
        if (langSubtag === 'ar') return { currency: 'AED', detectedBy: 'locale' };
      }
    } catch {
      // Ignore navigator access issues
    }
  }

  return {
    currency: getDefaultCurrencyForLanguage(fallbackLanguage),
    detectedBy: 'language',
  };
}

/**
 * Converts an INR base figure into the target currency with clean commercial rounding.
 */
export function convertFromInr(amountInr: number, currency: CurrencyCode): number {
  const raw = amountInr * CURRENCY_META[currency].rateFromInr;
  if (raw >= 10_000_000) return Math.round(raw / 50_000) * 50_000;
  if (raw >= 1_000_000) return Math.round(raw / 10_000) * 10_000;
  if (raw >= 100_000) return Math.round(raw / 1_000) * 1_000;
  if (raw >= 10_000) return Math.round(raw / 100) * 100;
  if (raw >= 1_000) return Math.round(raw / 50) * 50;
  return Math.round(raw / 10) * 10;
}

/**
 * Formats a single INR base figure in the selected currency using concise notation
 * for large Indian Crore/Lakh or Million thresholds when appropriate.
 */
export function formatCurrencyFromInr(amountInr: number, currency: CurrencyCode): string {
  const converted = convertFromInr(amountInr, currency);
  const meta = CURRENCY_META[currency];

  if (currency === 'INR') {
    if (converted >= 10_000_000) {
      const crores = converted / 10_000_000;
      return `₹${crores.toFixed(crores % 1 === 0 ? 0 : 2)} Cr`;
    }
    if (converted >= 100_000) {
      const lakhs = converted / 100_000;
      return `₹${lakhs.toFixed(lakhs % 1 === 0 ? 0 : 1)} L`;
    }
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(converted);
  }

  if (meta.prefixCodeInFormat) {
    if (converted >= 1_000_000) {
      const millions = converted / 1_000_000;
      return `${meta.symbol} ${millions.toFixed(millions >= 10 ? 1 : 2)}M`;
    }
    return `${meta.symbol} ${new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(converted)}`;
  }

  if (converted >= 1_000_000) {
    const millions = converted / 1_000_000;
    return `${meta.symbol}${millions.toFixed(millions >= 10 ? 1 : 2)}M`;
  }

  return `${meta.symbol}${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(converted)}`;
}

/**
 * Formats an indicative min–max range in the selected currency.
 */
export function formatEstimateRange(
  range: Pick<EstimateRangeInr, 'minInr' | 'maxInr'>,
  currency: CurrencyCode
): string {
  const minFormatted = formatCurrencyFromInr(range.minInr, currency);
  const maxFormatted = formatCurrencyFromInr(range.maxInr, currency);
  if (minFormatted === maxFormatted) return minFormatted;
  return `${minFormatted} – ${maxFormatted}`;
}

/**
 * Formats an already-converted monetary value compactly for chart Y-axis ticks
 * across all supported currencies (e.g. ₹4.2Cr, $120K, AED 1.4M, £85K).
 */
export function formatCompactAxisValue(
  convertedValue: number,
  currency: CurrencyCode
): string {
  const meta = CURRENCY_META[currency];
  const prefix = meta.prefixCodeInFormat ? `${meta.symbol} ` : meta.symbol;

  if (convertedValue === 0) return `${prefix}0`;

  if (currency === 'INR') {
    if (convertedValue >= 10_000_000) {
      return `₹${(convertedValue / 10_000_000).toFixed(1)}Cr`;
    }
    if (convertedValue >= 100_000) {
      return `₹${(convertedValue / 100_000).toFixed(0)}L`;
    }
    if (convertedValue >= 1_000) {
      return `₹${Math.round(convertedValue / 1_000)}K`;
    }
    return `₹${Math.round(convertedValue)}`;
  }

  if (convertedValue >= 1_000_000) {
    return `${prefix}${(convertedValue / 1_000_000).toFixed(1)}M`;
  }
  if (convertedValue >= 1_000) {
    return `${prefix}${Math.round(convertedValue / 1_000)}K`;
  }
  return `${prefix}${Math.round(convertedValue)}`;
}

/**
 * Formats an already-converted monetary value for interactive chart tooltips
 * across all supported currencies.
 */
export function formatConvertedValue(
  convertedValue: number,
  currency: CurrencyCode
): string {
  const meta = CURRENCY_META[currency];
  const prefix = meta.prefixCodeInFormat ? `${meta.symbol} ` : meta.symbol;

  if (currency === 'INR') {
    if (convertedValue >= 10_000_000) {
      return `₹${(convertedValue / 10_000_000).toFixed(2)} Cr`;
    }
    if (convertedValue >= 100_000) {
      return `₹${(convertedValue / 100_000).toFixed(1)} L`;
    }
    return `₹${Math.round(convertedValue).toLocaleString('en-IN')}`;
  }

  if (convertedValue >= 1_000_000) {
    return `${prefix}${(convertedValue / 1_000_000).toFixed(2)}M`;
  }
  return `${prefix}${Math.round(convertedValue).toLocaleString('en-US')}`;
}

