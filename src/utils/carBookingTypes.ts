import { CurrencyCode } from './currency';

export type BookingTier = 'token-hold' | 'chauffeur-day' | 'priority-lock' | 'weekly-charter';
export type PaymentMethod = 'card' | 'upi' | 'international';
export type SettlementCurrency = 'INR' | 'AED' | 'USD' | 'GBP';
export type InternationalChannel = 'intl-card' | 'swift-wire' | 'wallet';
export type WalletProvider = 'apple-pay' | 'google-pay';
export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex';
export type UpiAppId = 'gpay' | 'phonepe' | 'paytm' | 'bhim' | 'qr' | 'vpa';

export interface SettlementCurrencyInfo {
  code: SettlementCurrency;
  symbol: string;
  label: string;
  shortLabel: string;
  corridor: string;
  rateFromInr: number;
  rateHint: string;
}

/**
 * Settlement currencies supported inside the Car Booking Payment Gateway.
 * Rates stay aligned with CURRENCY_META and authoritative server.ts rates.
 */
export const SETTLEMENT_CURRENCIES: Record<SettlementCurrency, SettlementCurrencyInfo> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'Indian Rupee',
    shortLabel: 'Rupee (INR)',
    corridor: 'India · Domestic',
    rateFromInr: 1,
    rateHint: 'Base INR · Zero FX fee',
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    label: 'UAE Dirham',
    shortLabel: 'UAE (AED)',
    corridor: 'Dubai · UAE',
    rateFromInr: 1 / 23.0,
    rateHint: '1 AED ≈ ₹23.0 · Dubai Desk',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'US Dollar',
    shortLabel: 'Dollar (USD)',
    corridor: 'Global · International',
    rateFromInr: 1 / 84.5,
    rateHint: '1 USD ≈ ₹84.5 · Global SWIFT',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'UK Pound',
    shortLabel: 'UK Pound (GBP)',
    corridor: 'London · UK',
    rateFromInr: 1 / 107.0,
    rateHint: '1 GBP ≈ ₹107.0 · UK / SWIFT',
  },
};

export function mapDisplayToSettlementCurrency(code: CurrencyCode): SettlementCurrency {
  if (code === 'AED') return 'AED';
  if (code === 'INR') return 'INR';
  if (code === 'GBP') return 'GBP';
  return 'USD';
}

export function convertInrToSettlement(
  amountInr: number,
  currency: SettlementCurrency
): number {
  if (currency === 'INR') return Math.round(amountInr);
  const rate = SETTLEMENT_CURRENCIES[currency].rateFromInr;
  return Math.max(1, Math.round(amountInr * rate));
}

export function formatSettlementAmount(
  amount: number,
  currency: SettlementCurrency
): string {
  const rounded = Math.round(amount);
  if (currency === 'INR') return `₹${rounded.toLocaleString('en-IN')}`;
  if (currency === 'AED') return `AED ${rounded.toLocaleString('en-US')}`;
  if (currency === 'GBP') return `£${rounded.toLocaleString('en-GB')}`;
  return `$${rounded.toLocaleString('en-US')}`;
}

export interface CarBookingTarget {
  id: string;
  referenceCode: string;
  title: string;
  subtitle?: string;
  location?: string;
  image?: string;
  imageAlt?: string;
  /** Indicative outright vehicle value in INR (used for token & priority lock sizing) */
  vehiclePriceInr: number;
  /** Indicative daily chauffeur rental rate in INR */
  dailyRentalInr: number;
  /** True when opened from a chauffeur/vehicle rental package card */
  isRentalPackage?: boolean;
  /** Original catalog item reference when user prefers switching to Consultation Desk */
  inquiryTitle?: string;
}

export interface VerifiedBookingReceipt {
  bookingRef: string;
  orderId: string;
  transactionId: string;
  gatewayMode: 'live-razorpay' | 'sandbox';
  method: PaymentMethod;
  instrumentLabel: string;
  settlementCurrency: SettlementCurrency;
  settlementAmount: number;
  settlementGst: number;
  settlementTotal: number;
  billingCountry?: string;
  tier: BookingTier;
  tierLabel: string;
  rentalDays: number;
  amountInr: number;
  gstInr: number;
  totalInr: number;
  displayCurrency: CurrencyCode;
  displayTotalLabel: string;
  paidAtIso: string;
  vehicle: {
    referenceCode: string;
    title: string;
    subtitle?: string;
  };
  customer: {
    fullName: string;
    email: string;
    phone: string;
    pickupDate: string;
    pickupCity: string;
    notes?: string;
  };
}

export const VPA_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/;

/**
 * Mirrors authoritative server-side INR calculation for instant UI preview.
 * Final settlement amount is always recomputed and verified on the server.
 */
export function computeClientBookingPricingInr(params: {
  tier: BookingTier;
  vehiclePriceInr: number;
  dailyRentalInr: number;
  rentalDays: number;
  isRentalPackage?: boolean;
}): { amountInr: number; gstInr: number; totalInr: number } {
  const safeVehiclePrice = Math.min(
    Math.max(Math.round(params.vehiclePriceInr || 0), 500_000),
    250_000_000
  );
  const safeDailyRate = Math.min(
    Math.max(Math.round(params.dailyRentalInr || 38_000), 8_000),
    450_000
  );
  const safeDays = Math.min(Math.max(Math.round(params.rentalDays || 1), 1), 30);

  if (params.tier === 'token-hold') {
    if (params.isRentalPackage) {
      return { amountInr: 10_000, gstInr: 0, totalInr: 10_000 };
    }
    const token =
      safeVehiclePrice >= 20_000_000
        ? 100_000
        : safeVehiclePrice >= 10_000_000
          ? 50_000
          : 25_000;
    return { amountInr: token, gstInr: 0, totalInr: token };
  }

  if (params.tier === 'chauffeur-day') {
    const amountInr = safeDailyRate * safeDays;
    const gstInr = Math.round(amountInr * 0.05);
    return { amountInr, gstInr, totalInr: amountInr + gstInr };
  }

  if (params.tier === 'weekly-charter') {
    const amountInr = Math.round(safeDailyRate * 7 * 0.9);
    const gstInr = Math.round(amountInr * 0.05);
    return { amountInr, gstInr, totalInr: amountInr + gstInr };
  }

  const lockRaw = Math.round((safeVehiclePrice * 0.01) / 5_000) * 5_000;
  const amountInr = Math.min(Math.max(lockRaw, 75_000), 500_000);
  return { amountInr, gstInr: 0, totalInr: amountInr };
}

export function detectCardNetwork(rawDigits: string): CardNetwork | null {
  const digits = rawDigits.replace(/\D/g, '');
  if (!digits) return null;
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'Mastercard';
  }
  return null;
}

export function formatCardNumberDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  const isAmex = /^3[47]/.test(digits);
  const clamped = digits.slice(0, isAmex ? 15 : 16);
  if (isAmex) {
    const p1 = clamped.slice(0, 4);
    const p2 = clamped.slice(4, 10);
    const p3 = clamped.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }
  return clamped.replace(/(.{4})/g, '$1 ').trim();
}

export function isValidLuhn(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function formatExpiryDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

export function isValidExpiry(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 4) return false;
  const month = Number(digits.slice(0, 2));
  const year = 2000 + Number(digits.slice(2, 4));
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  if (year > currentYear + 20) return false;
  return true;
}

export function formatExactInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Builds a strictly encoded NPCI UPI intent URI using URLSearchParams
 * after validating merchant VPA and numeric amount.
 */
export function buildSafeUpiIntentUri(params: {
  merchantVpa: string;
  merchantName: string;
  amountInr: number;
  transactionRef: string;
  note: string;
}): string {
  const safeVpa = VPA_PATTERN.test(params.merchantVpa)
    ? params.merchantVpa
    : 'mahigroup.cars@icici';
  const safeName = params.merchantName.replace(/[^\w\s&.-]/g, '').trim().slice(0, 50) || 'Mahi Group';
  const safeAmount = Math.max(1, Math.round(params.amountInr)).toFixed(2);
  const safeRef = params.transactionRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 35) || 'MAHICAR';
  const safeNote = params.note.replace(/[^\w\s.-]/g, '').trim().slice(0, 60) || 'Vehicle Booking';

  const query = new URLSearchParams({
    pa: safeVpa,
    pn: safeName,
    tr: safeRef,
    tn: safeNote,
    am: safeAmount,
    cu: 'INR',
  });
  return `upi://pay?${query.toString()}`;
}
