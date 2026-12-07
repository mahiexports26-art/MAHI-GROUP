import crypto from 'crypto';
import { exec } from 'child_process';
import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';

const execAsync = promisify(exec);

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(rootDir, 'dist');
const distIndex = path.join(distDir, 'index.html');
const isDevMode = process.env.NODE_ENV === 'development';

const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;
const primaryPort = Number(process.env.PORT) || defaultAppPort;

// ---------------------------------------------------------------------------
// Payment Gateway Helpers (PCI-safe: never accepts/stores raw PAN or CVV)
// ---------------------------------------------------------------------------
type BookingTier = 'token-hold' | 'chauffeur-day' | 'priority-lock' | 'weekly-charter';
type PaymentMethod = 'card' | 'upi' | 'international';
type SettlementCurrency = 'INR' | 'AED' | 'USD' | 'GBP';
type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex';

interface PendingBookingOrder {
  orderId: string;
  gatewayMode: 'live-razorpay' | 'sandbox';
  vehicleId: string;
  vehicleRef: string;
  vehicleTitle: string;
  tier: BookingTier;
  rentalDays: number;
  amountInr: number;
  gstInr: number;
  totalInr: number;
  settlementCurrency: SettlementCurrency;
  settlementAmount: number;
  settlementGst: number;
  settlementTotal: number;
  currencyDisplay: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  pickupDate: string;
  pickupCity: string;
  createdAt: number;
  settled: boolean;
}

const MAX_PENDING_ORDERS = 500;
const ORDER_TTL_MS = 30 * 60 * 1000; // 30 minutes
const pendingOrders = new Map<string, PendingBookingOrder>();

const ALLOWED_TIERS: ReadonlySet<string> = new Set([
  'token-hold',
  'chauffeur-day',
  'priority-lock',
  'weekly-charter',
]);

const ALLOWED_CURRENCIES: ReadonlySet<string> = new Set([
  'INR',
  'USD',
  'AED',
  'GBP',
  'EUR',
  'SAR',
  'SGD',
  'CAD',
  'AUD',
]);

const ALLOWED_CARD_NETWORKS: ReadonlySet<string> = new Set([
  'Visa',
  'Mastercard',
  'RuPay',
  'Amex',
]);

const ALLOWED_UPI_APPS: ReadonlySet<string> = new Set([
  'gpay',
  'phonepe',
  'paytm',
  'bhim',
  'qr',
  'vpa',
]);

const SETTLEMENT_RATES_FROM_INR: Record<SettlementCurrency, number> = {
  INR: 1,
  AED: 1 / 23.0,
  USD: 1 / 84.5,
  GBP: 1 / 107.0,
};

const ALLOWED_SETTLEMENT_CURRENCIES: ReadonlySet<string> = new Set(['INR', 'AED', 'USD', 'GBP']);
const ALLOWED_INTL_CHANNELS: ReadonlySet<string> = new Set(['intl-card', 'swift-wire', 'wallet']);
const ALLOWED_WALLETS: ReadonlySet<string> = new Set(['apple-pay', 'google-pay']);
const COUNTRY_CODE_PATTERN = /^[A-Z]{2}$/;
const WIRE_REF_PATTERN = /^[a-zA-Z0-9._-]{4,36}$/;

function convertInrForSettlement(
  amountInr: number,
  gstInr: number,
  currency: SettlementCurrency
): { settlementAmount: number; settlementGst: number; settlementTotal: number } {
  if (currency === 'INR') {
    return {
      settlementAmount: Math.round(amountInr),
      settlementGst: Math.round(gstInr),
      settlementTotal: Math.round(amountInr + gstInr),
    };
  }
  const rate = SETTLEMENT_RATES_FROM_INR[currency];
  const settlementAmount = Math.max(1, Math.round(amountInr * rate));
  const settlementGst = gstInr > 0 ? Math.max(1, Math.round(gstInr * rate)) : 0;
  return {
    settlementAmount,
    settlementGst,
    settlementTotal: settlementAmount + settlementGst,
  };
}

const DEFAULT_UPI_VPA = 'mahigroup.cars@icici';
const DEFAULT_UPI_NAME = 'Mahi Group Premium Cars';
const VPA_PATTERN = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

function getGatewayEnv() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const rawVpa = (process.env.UPI_MERCHANT_VPA || '').trim();
  const upiMerchantVpa = VPA_PATTERN.test(rawVpa) ? rawVpa : DEFAULT_UPI_VPA;
  const upiMerchantName =
    sanitizeText(process.env.UPI_MERCHANT_NAME, 60) || DEFAULT_UPI_NAME;
  const razorpayEnabled = Boolean(keyId && keySecret);
  return { keyId, keySecret, razorpayEnabled, upiMerchantVpa, upiMerchantName };
}

function pruneExpiredOrders() {
  const now = Date.now();
  for (const [key, order] of pendingOrders) {
    if (now - order.createdAt > ORDER_TTL_MS) {
      pendingOrders.delete(key);
    }
  }
  while (pendingOrders.size >= MAX_PENDING_ORDERS) {
    const oldestKey = pendingOrders.keys().next().value;
    if (!oldestKey) break;
    pendingOrders.delete(oldestKey);
  }
}

/**
 * Authoritative server-side INR calculation based on tier and clamped vehicle base prices.
 */
function computeBookingPricingInr(params: {
  tier: BookingTier;
  vehiclePriceInr: number;
  dailyRentalInr: number;
  rentalDays: number;
  isRentalPackage: boolean;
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
    const gstInr = Math.round(amountInr * 0.05); // 5% transport/chauffeur GST
    return { amountInr, gstInr, totalInr: amountInr + gstInr };
  }

  if (params.tier === 'weekly-charter') {
    // 10% weekly charter preference rate on 7-day chauffeur booking
    const amountInr = Math.round(safeDailyRate * 7 * 0.9);
    const gstInr = Math.round(amountInr * 0.05);
    return { amountInr, gstInr, totalInr: amountInr + gstInr };
  }

  // priority-lock: 1% priority allocation deposit capped between ₹75,000 and ₹5,00,000 (100% adjustable)
  const lockRaw = Math.round((safeVehiclePrice * 0.01) / 5_000) * 5_000;
  const amountInr = Math.min(Math.max(lockRaw, 75_000), 500_000);
  return { amountInr, gstInr: 0, totalInr: amountInr };
}

function maskUpiVpa(vpa: string): string {
  const [userPart, domainPart] = vpa.split('@');
  if (!userPart || !domainPart) return 'upi@verified';
  if (userPart.length <= 3) {
    return `${userPart[0] ?? 'u'}**@${domainPart}`;
  }
  return `${userPart.slice(0, 2)}${'*'.repeat(Math.min(4, userPart.length - 2))}@${domainPart}`;
}

function checkSameOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }
  try {
    const originHost = new URL(origin).host;
    const forwardedHost =
      typeof req.headers['x-forwarded-host'] === 'string'
        ? req.headers['x-forwarded-host'].split(',')[0].trim()
        : '';
    const hostHeader = req.headers.host || '';
    if (originHost === hostHeader || (forwardedHost && originHost === forwardedHost)) {
      next();
      return;
    }
  } catch {
    // Invalid origin header format
  }
  res.status(403).json({ error: 'Cross-origin payment request rejected.' });
}

let buildPromise: Promise<void> | null = null;
function ensureDistBuilt(): Promise<void> {
  if (fs.existsSync(distIndex)) {
    return Promise.resolve();
  }
  if (!buildPromise) {
    console.log('dist/index.html missing; building client bundle...');
    buildPromise = execAsync('npm run build', { cwd: rootDir })
      .then(() => {
        console.log('Client bundle build completed.');
      })
      .catch((err) => {
        buildPromise = null;
        console.error('Automatic client build failed:', err);
      });
  }
  return buildPromise;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    if (req.path.startsWith('/api/')) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
  }
  next(err);
});
app.use('/api/payments', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/healthz', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' });
});

// Public gateway capability check (never returns secret key)
app.get('/api/payments/config', (_req: Request, res: Response) => {
  const { keyId, razorpayEnabled, upiMerchantVpa, upiMerchantName } = getGatewayEnv();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    mode: razorpayEnabled ? 'live-razorpay' : 'sandbox',
    razorpayEnabled,
    razorpayKeyId: razorpayEnabled ? keyId : null,
    upiMerchantVpa,
    upiMerchantName,
    supportedMethods: ['card', 'upi', 'international'],
    supportedCurrencies: ['INR', 'AED', 'USD', 'GBP'],
  });
});

// Server-validated payment order creation (supports live Razorpay or sandbox mode)
app.post('/api/payments/create-order', checkSameOrigin, async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Invalid booking payload.' });
    return;
  }

  // Strictly refuse raw card details at the server boundary
  if ('cardNumber' in body || 'cvv' in body || 'pan' in body || 'cardCvv' in body) {
    res.status(400).json({ error: 'Raw card credentials must not be submitted to this endpoint.' });
    return;
  }

  const tierRaw = sanitizeText(body.tier, 32);
  if (!ALLOWED_TIERS.has(tierRaw)) {
    res.status(400).json({ error: 'Invalid booking tier selected.' });
    return;
  }
  const tier = tierRaw as BookingTier;

  const vehicleId = sanitizeText(body.vehicleId, 80);
  const vehicleRef = sanitizeText(body.vehicleRef, 40) || 'ME-PC';
  const vehicleTitle = sanitizeText(body.vehicleTitle, 140);
  const customerName = sanitizeText(body.customerName, 100);
  const customerEmail = sanitizeText(body.customerEmail, 120);
  const customerPhone = sanitizeText(body.customerPhone, 30);
  const pickupDate = sanitizeText(body.pickupDate, 16);
  const pickupCity = sanitizeText(body.pickupCity, 80) || 'Mumbai';
  const currencyDisplay = ALLOWED_CURRENCIES.has(String(body.currencyDisplay || 'INR'))
    ? String(body.currencyDisplay)
    : 'INR';
  const rawSettlement = sanitizeText(body.settlementCurrency, 8).toUpperCase();
  const settlementCurrency: SettlementCurrency = ALLOWED_SETTLEMENT_CURRENCIES.has(rawSettlement)
    ? (rawSettlement as SettlementCurrency)
    : 'INR';
  const requestedMethod = sanitizeText(body.requestedMethod, 16);
  // NPCI UPI strictly settles in INR
  const effectiveCurrency: SettlementCurrency =
    requestedMethod === 'upi' ? 'INR' : settlementCurrency;

  if (!vehicleId || !vehicleTitle) {
    res.status(400).json({ error: 'Vehicle details are required.' });
    return;
  }
  if (customerName.length < 2) {
    res.status(400).json({ error: 'Please enter a valid full name.' });
    return;
  }
  if (!EMAIL_PATTERN.test(customerEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const phoneDigits = customerPhone.replace(/\D/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    res.status(400).json({ error: 'Please enter a valid contact phone number.' });
    return;
  }
  if (!DATE_PATTERN.test(pickupDate)) {
    res.status(400).json({ error: 'Please choose a valid pickup or viewing date.' });
    return;
  }

  const vehiclePriceInr = Number(body.vehiclePriceInr);
  const dailyRentalInr = Number(body.dailyRentalInr);
  const rentalDays = Number(body.rentalDays);
  const isRentalPackage = Boolean(body.isRentalPackage);

  const pricing = computeBookingPricingInr({
    tier,
    vehiclePriceInr: Number.isFinite(vehiclePriceInr) ? vehiclePriceInr : 12_000_000,
    dailyRentalInr: Number.isFinite(dailyRentalInr) ? dailyRentalInr : 38_000,
    rentalDays: Number.isFinite(rentalDays) ? rentalDays : 1,
    isRentalPackage,
  });
  const settledPricing = convertInrForSettlement(
    pricing.amountInr,
    pricing.gstInr,
    effectiveCurrency
  );

  const { keyId, keySecret, razorpayEnabled, upiMerchantVpa, upiMerchantName } = getGatewayEnv();
  const receiptCode = `ME-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  pruneExpiredOrders();

  if (razorpayEnabled) {
    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: settledPricing.settlementTotal * 100, // minor units: paise / fils / cents
          currency: effectiveCurrency,
          receipt: receiptCode.slice(0, 40),
          notes: {
            vehicleRef,
            tier,
            pickupCity,
            settlementCurrency: effectiveCurrency,
          },
        }),
      });

      if (!rzpRes.ok) {
        console.error('Razorpay order creation failed with status:', rzpRes.status);
        res.status(502).json({ error: 'Payment gateway could not initialize the order. Please retry.' });
        return;
      }

      const rzpOrder = (await rzpRes.json()) as { id?: string };
      if (!rzpOrder.id) {
        res.status(502).json({ error: 'Invalid response from payment gateway.' });
        return;
      }

      const record: PendingBookingOrder = {
        orderId: rzpOrder.id,
        gatewayMode: 'live-razorpay',
        vehicleId,
        vehicleRef,
        vehicleTitle,
        tier,
        rentalDays: Math.min(Math.max(Math.round(Number.isFinite(rentalDays) ? rentalDays : 1), 1), 30),
        ...pricing,
        settlementCurrency: effectiveCurrency,
        ...settledPricing,
        currencyDisplay,
        customerName,
        customerEmail,
        customerPhone,
        pickupDate,
        pickupCity,
        createdAt: Date.now(),
        settled: false,
      };
      pendingOrders.set(record.orderId, record);

      res.status(201).json({
        orderId: record.orderId,
        gatewayMode: 'live-razorpay',
        razorpayKeyId: keyId,
        amountMinorUnits: record.settlementTotal * 100,
        amountPaise: record.totalInr * 100,
        ...pricing,
        settlementCurrency: record.settlementCurrency,
        ...settledPricing,
        currency: record.settlementCurrency,
        upiMerchantVpa,
        upiMerchantName,
      });
      return;
    } catch (err) {
      console.error('Razorpay request error:', err instanceof Error ? err.message : 'unknown');
      res.status(502).json({ error: 'Unable to reach payment gateway right now.' });
      return;
    }
  }

  // Sandbox mode (used when live Razorpay credentials are not configured)
  const sandboxOrderId = `ord_mahi_${crypto.randomBytes(6).toString('hex')}`;
  const record: PendingBookingOrder = {
    orderId: sandboxOrderId,
    gatewayMode: 'sandbox',
    vehicleId,
    vehicleRef,
    vehicleTitle,
    tier,
    rentalDays: Math.min(Math.max(Math.round(Number.isFinite(rentalDays) ? rentalDays : 1), 1), 30),
    ...pricing,
    settlementCurrency: effectiveCurrency,
    ...settledPricing,
    currencyDisplay,
    customerName,
    customerEmail,
    customerPhone,
    pickupDate,
    pickupCity,
    createdAt: Date.now(),
    settled: false,
  };
  pendingOrders.set(record.orderId, record);

  res.status(201).json({
    orderId: record.orderId,
    gatewayMode: 'sandbox',
    razorpayKeyId: null,
    amountMinorUnits: record.settlementTotal * 100,
    amountPaise: record.totalInr * 100,
    ...pricing,
    settlementCurrency: record.settlementCurrency,
    ...settledPricing,
    currency: record.settlementCurrency,
    upiMerchantVpa,
    upiMerchantName,
  });
});

// Server-side verification & booking receipt issuance
app.post('/api/payments/verify', checkSameOrigin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const body = req.body as Record<string, unknown> | null;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Invalid verification payload.' });
    return;
  }

  // Strictly reject any raw card numbers or CVV codes
  if ('cardNumber' in body || 'cvv' in body || 'pan' in body || 'cardCvv' in body) {
    res.status(400).json({ error: 'Raw card credentials must not be transmitted.' });
    return;
  }

  const orderId = sanitizeText(body.orderId, 80);
  const methodRaw = sanitizeText(body.method, 16);
  if (methodRaw !== 'card' && methodRaw !== 'upi' && methodRaw !== 'international') {
    res.status(400).json({ error: 'Unsupported payment method.' });
    return;
  }
  const method = methodRaw as PaymentMethod;

  pruneExpiredOrders();
  const order = pendingOrders.get(orderId);
  if (!order) {
    res.status(404).json({ error: 'Booking order expired or not found. Please initiate again.' });
    return;
  }
  if (order.settled) {
    res.status(409).json({ error: 'This booking order has already been settled.' });
    return;
  }

  let transactionId = '';
  let instrumentLabel = '';
  let billingCountry: string | undefined;

  if (order.gatewayMode === 'live-razorpay') {
    const { keySecret } = getGatewayEnv();
    const razorpayPaymentId = sanitizeText(body.razorpayPaymentId, 80);
    const razorpaySignature = sanitizeText(body.razorpaySignature, 160);
    if (!keySecret || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'Missing payment verification signature.' });
      return;
    }

    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${order.orderId}|${razorpayPaymentId}`)
      .digest('hex');

    const providedBuf = Buffer.from(razorpaySignature, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }
    transactionId = razorpayPaymentId;
    instrumentLabel =
      method === 'upi'
        ? 'UPI (Razorpay Verified)'
        : method === 'international'
          ? `International ${order.settlementCurrency} (Razorpay 3DS Verified)`
          : `Card · ${order.settlementCurrency} (Razorpay Verified)`;
  } else {
    // Sandbox verification — validates non-sensitive masked metadata only
    if (method === 'card') {
      const cardNetworkRaw = sanitizeText(body.cardNetwork, 24);
      const cardLast4 = sanitizeText(body.cardLast4, 4);
      if (!ALLOWED_CARD_NETWORKS.has(cardNetworkRaw) || !/^\d{4}$/.test(cardLast4)) {
        res.status(400).json({ error: 'Invalid masked card metadata.' });
        return;
      }
      const network = cardNetworkRaw as CardNetwork;
      instrumentLabel = `${network} •••• ${cardLast4} (${order.settlementCurrency})`;
    } else if (method === 'upi') {
      if (order.settlementCurrency !== 'INR') {
        res.status(400).json({ error: 'NPCI UPI payments strictly settle in INR.' });
        return;
      }
      const upiApp = sanitizeText(body.upiApp, 24);
      const upiVpa = sanitizeText(body.upiVpa, 100);
      if (!ALLOWED_UPI_APPS.has(upiApp)) {
        res.status(400).json({ error: 'Invalid UPI instrument.' });
        return;
      }
      if (upiApp !== 'qr' && !VPA_PATTERN.test(upiVpa)) {
        res.status(400).json({ error: 'Please provide a valid UPI ID (e.g. name@bank).' });
        return;
      }
      const appNames: Record<string, string> = {
        gpay: 'Google Pay',
        phonepe: 'PhonePe',
        paytm: 'Paytm',
        bhim: 'BHIM UPI',
        qr: 'UPI QR Scan',
        vpa: 'UPI ID',
      };
      instrumentLabel =
        upiApp === 'qr'
          ? 'UPI QR Instant Pay (INR)'
          : `${appNames[upiApp] || 'UPI'} (${maskUpiVpa(upiVpa)})`;
    } else {
      // International multi-currency mode (AED / USD / INR)
      const intlChannel = sanitizeText(body.intlChannel, 24);
      if (!ALLOWED_INTL_CHANNELS.has(intlChannel)) {
        res.status(400).json({ error: 'Invalid international payment channel.' });
        return;
      }
      const rawCountry = sanitizeText(body.billingCountry, 4).toUpperCase();
      billingCountry = COUNTRY_CODE_PATTERN.test(rawCountry) ? rawCountry : 'AE';

      if (intlChannel === 'intl-card') {
        const cardNetworkRaw = sanitizeText(body.cardNetwork, 24);
        const cardLast4 = sanitizeText(body.cardLast4, 4);
        if (!ALLOWED_CARD_NETWORKS.has(cardNetworkRaw) || !/^\d{4}$/.test(cardLast4)) {
          res.status(400).json({ error: 'Invalid masked international card metadata.' });
          return;
        }
        instrumentLabel = `Intl ${cardNetworkRaw} 3DS •••• ${cardLast4} (${billingCountry} · ${order.settlementCurrency})`;
      } else if (intlChannel === 'wallet') {
        const walletProvider = sanitizeText(body.walletProvider, 24);
        if (!ALLOWED_WALLETS.has(walletProvider)) {
          res.status(400).json({ error: 'Unsupported international digital wallet.' });
          return;
        }
        const walletName = walletProvider === 'apple-pay' ? 'Apple Pay' : 'Google Pay';
        instrumentLabel = `${walletName} International (${billingCountry} · ${order.settlementCurrency})`;
      } else {
        const wireRef = sanitizeText(body.wireRef, 36);
        if (wireRef && !WIRE_REF_PATTERN.test(wireRef)) {
          res.status(400).json({ error: 'Wire / SWIFT reference must be 4–36 letters or numbers.' });
          return;
        }
        const corridorLabel =
          order.settlementCurrency === 'AED'
            ? 'UAE IBAN / Dubai Desk'
            : order.settlementCurrency === 'GBP'
              ? 'UK Faster Payments / SWIFT GBP'
              : order.settlementCurrency === 'USD'
                ? 'Global SWIFT USD'
                : 'India RTGS / NRE INR';
        instrumentLabel = wireRef
          ? `SWIFT Wire · ${corridorLabel} (Ref: ${wireRef})`
          : `SWIFT Wire Hold · ${corridorLabel}`;
      }
    }
    transactionId = `TXN-${order.settlementCurrency}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  order.settled = true;
  const bookingRef = `ME-CAR-2026-${crypto.randomInt(1000, 9999)}`;

  res.status(200).json({
    verified: true,
    bookingRef,
    orderId: order.orderId,
    transactionId,
    gatewayMode: order.gatewayMode,
    method,
    instrumentLabel,
    settlementCurrency: order.settlementCurrency,
    settlementAmount: order.settlementAmount,
    settlementGst: order.settlementGst,
    settlementTotal: order.settlementTotal,
    billingCountry,
    amountInr: order.amountInr,
    gstInr: order.gstInr,
    totalInr: order.totalInr,
    paidAtIso: new Date().toISOString(),
  });
});

async function mountFrontend() {
  if (isDevMode) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    return;
  }

  app.use(async (_req: Request, _res: Response, next: NextFunction) => {
    await ensureDistBuilt();
    next();
  });

  app.use(
    express.static(distDir, {
      maxAge: '1d',
      setHeaders: (res, filePath) => {
        if (
          filePath.endsWith('index.html') ||
          filePath.endsWith('sw.js') ||
          filePath.endsWith('registerSW.js') ||
          filePath.endsWith('manifest.webmanifest')
        ) {
          res.setHeader('Cache-Control', 'no-cache');
        }
        if (filePath.endsWith('manifest.webmanifest')) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        }
      },
    }),
  );

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    if (path.extname(req.path)) {
      res.status(404).end();
      return;
    }
    if (!fs.existsSync(distIndex)) {
      res.status(503).send('Application build not found.');
      return;
    }
    res.sendFile(distIndex);
  });
}

async function startServer() {
  await mountFrontend();

  const server = http.createServer(app);
  let activePort = primaryPort;
  let triedFallback = false;

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && !triedFallback && activePort !== defaultAppPort) {
      triedFallback = true;
      activePort = defaultAppPort;
      console.warn(`Port ${primaryPort} is already in use; falling back to port ${activePort}.`);
      server.listen(activePort, '0.0.0.0');
      return;
    }
    console.error('Server failed to start:', err);
    process.exit(1);
  });

  server.listen(activePort, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${activePort}`);
    if (!isDevMode) {
      void ensureDistBuilt();
    }
  });
}

void startServer();
