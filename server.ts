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
import { createClientPortalRouter } from './server/clientPortalRouter.ts';
import { createPriceAlertRouter } from './server/priceAlertRouter.ts';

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
  res.status(403).json({ error: 'Cross-origin request rejected.' });
}

// ---------------------------------------------------------------------------
// Careers HR Application & Multi-File Notification Helpers (in-memory only)
// ---------------------------------------------------------------------------
const DEFAULT_HR_NOTIFICATION_EMAIL = 'info@mahi-group.com';
const DEFAULT_CAREER_FROM_EMAIL = 'Mahi Group Careers <onboarding@resend.dev>';
const CAREER_MAX_FILES = 5;
const CAREER_MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB per file
const CAREER_MAX_TOTAL_BYTES = 10 * 1024 * 1024; // 10 MB combined decoded bytes
const CAREER_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const CAREER_RATE_MAX_REQUESTS = 10;
const CAREER_RATE_MAX_TRACKED_IPS = 1000;
const CAREER_RESEND_ENDPOINT = 'https://api.resend.com/emails';
const PHONE_CHARS_PATTERN = /^[0-9+\-\s().]{7,30}$/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

const CAREER_ALLOWED_EXT_MIME: Readonly<Record<string, readonly string[]>> = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword', 'application/octet-stream'],
  '.docx': [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream',
  ],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
  '.txt': ['text/plain'],
};

const CAREER_ALLOWED_CATEGORIES: Readonly<Record<string, string>> = {
  resume: 'Resume / CV',
  certificate: 'Certificate',
  'id-license': 'ID / License',
  portfolio: 'Portfolio',
  other: 'Supporting Document',
};

const careerRateBuckets = new Map<string, { count: number; resetAt: number }>();

function getCareersMailEnv() {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const rawHrEmail = (process.env.HR_NOTIFICATION_EMAIL || '').trim();
  const hrEmail = EMAIL_PATTERN.test(rawHrEmail)
    ? rawHrEmail
    : DEFAULT_HR_NOTIFICATION_EMAIL;
  const rawFrom = (process.env.EMAIL_FROM || '')
    .replace(/[\r\n\u0000-\u001F\u007F]/g, '')
    .trim();
  const fromEmail =
    rawFrom.length > 0 && rawFrom.length <= 160 && rawFrom.includes('@')
      ? rawFrom
      : DEFAULT_CAREER_FROM_EMAIL;
  return {
    apiKey,
    liveEmailEnabled: apiKey.length > 0,
    hrEmail,
    fromEmail,
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeMultilineText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeFilename(rawName: unknown): { safeName: string; ext: string } | null {
  if (typeof rawName !== 'string') return null;
  const baseSegment = rawName.replace(/\\/g, '/').split('/').pop() || '';
  const cleaned = baseSegment
    .replace(/[\u0000-\u001F\u007F<>:"/\\|?*;\r\n]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') return null;
  const dotIdx = cleaned.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === cleaned.length - 1) return null;
  const ext = cleaned.slice(dotIdx).toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(CAREER_ALLOWED_EXT_MIME, ext)) {
    return null;
  }
  const stemRaw = cleaned.slice(0, dotIdx).replace(/^\.+/, '').trim() || 'document';
  const maxStemLen = Math.max(8, 100 - ext.length);
  const safeStem = stemRaw.slice(0, maxStemLen);
  return { safeName: `${safeStem}${ext}`, ext };
}

function hasValidMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length === 0) return false;
  switch (ext) {
    case '.pdf':
      return (
        buf.length >= 5 &&
        buf[0] === 0x25 &&
        buf[1] === 0x50 &&
        buf[2] === 0x44 &&
        buf[3] === 0x46 &&
        buf[4] === 0x2d
      );
    case '.png':
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case '.jpg':
    case '.jpeg':
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case '.webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case '.docx':
      return (
        buf.length >= 4 &&
        buf[0] === 0x50 &&
        buf[1] === 0x4b &&
        (buf[2] === 0x03 || buf[2] === 0x05) &&
        (buf[3] === 0x04 || buf[3] === 0x06)
      );
    case '.doc':
      return (
        buf.length >= 8 &&
        buf[0] === 0xd0 &&
        buf[1] === 0xcf &&
        buf[2] === 0x11 &&
        buf[3] === 0xe0 &&
        buf[4] === 0xa1 &&
        buf[5] === 0xb1 &&
        buf[6] === 0x1a &&
        buf[7] === 0xe1
      );
    case '.txt': {
      // Reject NUL bytes or excessive non-printable control chars disguised as .txt
      const sampleLen = Math.min(buf.length, 4096);
      let suspicious = 0;
      for (let i = 0; i < sampleLen; i++) {
        const b = buf[i];
        if (b === 0x00) return false;
        if (b < 0x09 || (b > 0x0d && b < 0x20)) {
          suspicious++;
        }
      }
      return suspicious / sampleLen < 0.05;
    }
    default:
      return false;
  }
}

function getClientIpKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return raw.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'unknown';
}

function checkCareerRateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  for (const [ip, bucket] of careerRateBuckets) {
    if (now >= bucket.resetAt) {
      careerRateBuckets.delete(ip);
    }
  }
  const ipKey = getClientIpKey(req);
  const current = careerRateBuckets.get(ipKey);
  if (!current) {
    while (careerRateBuckets.size >= CAREER_RATE_MAX_TRACKED_IPS) {
      const oldestKey = careerRateBuckets.keys().next().value;
      if (!oldestKey) break;
      careerRateBuckets.delete(oldestKey);
    }
    careerRateBuckets.set(ipKey, { count: 1, resetAt: now + CAREER_RATE_WINDOW_MS });
    next();
    return;
  }
  if (current.count >= CAREER_RATE_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: 'Too many career applications submitted recently. Please try again in a few minutes.',
    });
    return;
  }
  current.count += 1;
  next();
}

function formatBytesHuman(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
const defaultJsonParser = express.json({ limit: '16kb' });
const careerUploadJsonParser = express.json({ limit: '16mb' });

app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/api/careers/apply' && req.method === 'POST') {
    next();
    return;
  }
  defaultJsonParser(req, res, next);
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/') && err && typeof err === 'object') {
    const status = (err as { status?: number; type?: string }).status;
    const type = (err as { type?: string }).type;
    if (status === 413 || type === 'entity.too.large') {
      res.status(413).json({ error: 'Request payload exceeds allowed size limit.' });
      return;
    }
    if (err instanceof SyntaxError && status === 400) {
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
app.use('/api/careers', (_req: Request, res: Response, next: NextFunction) => {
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

// Public careers email dispatch capability check (never returns API key)
app.get('/api/careers/config', (_req: Request, res: Response) => {
  const { liveEmailEnabled, hrEmail } = getCareersMailEnv();
  res.status(200).json({
    emailDispatchMode: liveEmailEnabled ? 'live-email' : 'queued-local',
    hrEmail,
    maxFiles: CAREER_MAX_FILES,
    maxFileBytes: CAREER_MAX_FILE_BYTES,
    maxTotalBytes: CAREER_MAX_TOTAL_BYTES,
    allowedExtensions: Object.keys(CAREER_ALLOWED_EXT_MIME),
  });
});

// Multi-file career application endpoint with strict in-memory validation & optional Resend dispatch
app.post(
  '/api/careers/apply',
  checkSameOrigin,
  checkCareerRateLimit,
  (req: Request, res: Response, next: NextFunction) => {
    careerUploadJsonParser(req, res, (err: unknown) => {
      if (err && typeof err === 'object') {
        const status = (err as { status?: number; type?: string }).status;
        const type = (err as { type?: string }).type;
        if (status === 413 || type === 'entity.too.large') {
          res.status(413).json({
            error: 'Uploaded files exceed the 10 MB combined application limit.',
          });
          return;
        }
        if (err instanceof SyntaxError && status === 400) {
          res.status(400).json({ error: 'Malformed JSON application payload.' });
          return;
        }
        next(err);
        return;
      }
      next();
    });
  },
  async (req: Request, res: Response) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;

    if (!body) {
      res.status(400).json({ error: 'Invalid application payload.' });
      return;
    }

    const fullName = sanitizeText(body.fullName, 100);
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please provide your full name (2–100 characters).' });
      return;
    }

    const phone = sanitizeText(body.phone, 30);
    const phoneDigits = phone.replace(/\D/g, '');
    if (!PHONE_CHARS_PATTERN.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please provide a valid phone number (7–15 digits).' });
      return;
    }

    const rawEmail = sanitizeText(body.email, 160);
    if (rawEmail && !EMAIL_PATTERN.test(rawEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
      return;
    }

    const roleTitle =
      sanitizeText(body.roleTitle, 140) || 'General Application — Talent Pool';

    const message = sanitizeMultilineText(body.message, 2000);
    if (message.length < 10) {
      res.status(400).json({
        error: 'Please enter a brief message about your experience (at least 10 characters).',
      });
      return;
    }

    const rawAttachments = body.attachments === undefined ? [] : body.attachments;
    if (!Array.isArray(rawAttachments)) {
      res.status(400).json({ error: 'Attachments must be provided as a list.' });
      return;
    }
    if (rawAttachments.length > CAREER_MAX_FILES) {
      res.status(400).json({
        error: `You can attach up to ${CAREER_MAX_FILES} files per application.`,
      });
      return;
    }

    interface ValidatedAttachment {
      name: string;
      ext: string;
      categoryLabel: string;
      sizeBytes: number;
      base64: string;
    }

    const validatedAttachments: ValidatedAttachment[] = [];
    const seenNames = new Set<string>();
    let totalBytes = 0;

    for (let i = 0; i < rawAttachments.length; i++) {
      const item = rawAttachments[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        res.status(400).json({ error: `Attachment #${i + 1} is invalid.` });
        return;
      }
      const entry = item as Record<string, unknown>;
      const nameCheck = sanitizeFilename(entry.name);
      if (!nameCheck) {
        res.status(400).json({
          error: `Attachment #${i + 1} uses an unsupported file type. Allowed: PDF, DOC, DOCX, PNG, JPG, WEBP, TXT.`,
        });
        return;
      }

      const declaredMime =
        typeof entry.type === 'string' ? entry.type.trim().toLowerCase().slice(0, 120) : '';
      const allowedMimes = CAREER_ALLOWED_EXT_MIME[nameCheck.ext];
      if (declaredMime && !allowedMimes.includes(declaredMime)) {
        res.status(400).json({
          error: `File "${nameCheck.safeName}" MIME type does not match its extension.`,
        });
        return;
      }

      if (typeof entry.base64 !== 'string') {
        res.status(400).json({ error: `File "${nameCheck.safeName}" data is missing.` });
        return;
      }
      const compactB64 = entry.base64.replace(/\s+/g, '');
      if (
        compactB64.length === 0 ||
        compactB64.length % 4 !== 0 ||
        !BASE64_PATTERN.test(compactB64)
      ) {
        res.status(400).json({
          error: `File "${nameCheck.safeName}" encoding is invalid.`,
        });
        return;
      }

      const padding = compactB64.endsWith('==') ? 2 : compactB64.endsWith('=') ? 1 : 0;
      const estimatedBytes = Math.floor((compactB64.length * 3) / 4) - padding;
      if (estimatedBytes <= 0 || estimatedBytes > CAREER_MAX_FILE_BYTES) {
        res.status(400).json({
          error: `File "${nameCheck.safeName}" must be smaller than 4 MB.`,
        });
        return;
      }
      if (totalBytes + estimatedBytes > CAREER_MAX_TOTAL_BYTES) {
        res.status(413).json({
          error: 'Combined uploaded files exceed the 10 MB total limit.',
        });
        return;
      }

      const decoded = Buffer.from(compactB64, 'base64');
      if (decoded.length === 0 || decoded.length > CAREER_MAX_FILE_BYTES) {
        res.status(400).json({
          error: `File "${nameCheck.safeName}" exceeds the 4 MB per-file limit.`,
        });
        return;
      }
      if (!hasValidMagicBytes(nameCheck.ext, decoded)) {
        res.status(400).json({
          error: `File "${nameCheck.safeName}" content does not match a valid ${nameCheck.ext.toUpperCase()} file.`,
        });
        return;
      }

      // Deduplicate sanitized filenames cleanly if two files share a name
      let finalName = nameCheck.safeName;
      let suffix = 2;
      while (seenNames.has(finalName.toLowerCase())) {
        const stem = nameCheck.safeName.slice(0, -nameCheck.ext.length);
        finalName = `${stem}-${suffix}${nameCheck.ext}`;
        suffix++;
      }
      seenNames.add(finalName.toLowerCase());

      const rawCategory =
        typeof entry.category === 'string' ? entry.category.trim().toLowerCase() : 'other';
      const categoryLabel =
        CAREER_ALLOWED_CATEGORIES[rawCategory] || CAREER_ALLOWED_CATEGORIES.other;

      totalBytes += decoded.length;
      validatedAttachments.push({
        name: finalName,
        ext: nameCheck.ext,
        categoryLabel,
        sizeBytes: decoded.length,
        base64: decoded.toString('base64'),
      });
    }

    const submittedAtIso = new Date().toISOString();
    const year = submittedAtIso.slice(0, 4);
    const referenceId = `ME-HR-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const attachmentSummaries = validatedAttachments.map((file) => ({
      name: file.name,
      categoryLabel: file.categoryLabel,
      sizeBytes: file.sizeBytes,
    }));

    const { apiKey, liveEmailEnabled, hrEmail, fromEmail } = getCareersMailEnv();

    let deliveryMode: 'live-email' | 'queued-local' = 'queued-local';
    let providerMessageId: string | null = null;
    let providerFallback = false;

    if (liveEmailEnabled) {
      const subject = `[${referenceId}] Career Application: ${roleTitle} — ${fullName}`.slice(
        0,
        220
      );

      const safeAttachmentRowsHtml =
        validatedAttachments.length > 0
          ? validatedAttachments
              .map(
                (f) =>
                  `<tr><td style="padding:6px 10px;border-bottom:1px solid #e3e2dc;font-family:monospace;font-size:12px;">${escapeHtml(
                    f.name
                  )}</td><td style="padding:6px 10px;border-bottom:1px solid #e3e2dc;font-size:12px;color:#525866;">${escapeHtml(
                    f.categoryLabel
                  )}</td><td style="padding:6px 10px;border-bottom:1px solid #e3e2dc;font-size:12px;color:#525866;text-align:right;">${escapeHtml(
                    formatBytesHuman(f.sizeBytes)
                  )}</td></tr>`
              )
              .join('')
          : `<tr><td colspan="3" style="padding:8px 10px;font-size:12px;color:#525866;">No files attached.</td></tr>`;

      const htmlBody = [
        '<div style="font-family:Inter,Arial,sans-serif;color:#121417;max-width:640px;margin:0 auto;padding:24px;background:#faf9f6;border:1px solid #e3e2dc;">',
        '<p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9a5b13;">Mahi Group · HR Notification</p>',
        `<h2 style="margin:0 0 14px;font-size:20px;line-height:1.3;color:#121417;">New Career Application — ${escapeHtml(roleTitle)}</h2>`,
        `<p style="margin:0 0 18px;font-size:12px;color:#525866;">Reference: <strong style="font-family:monospace;color:#121417;">${escapeHtml(
          referenceId
        )}</strong> &middot; Submitted ${escapeHtml(submittedAtIso)}</p>`,
        '<table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e3e2dc;margin-bottom:18px;">',
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e3e2dc;font-size:12px;color:#525866;width:150px;">Applicant Name</td><td style="padding:8px 12px;border-bottom:1px solid #e3e2dc;font-size:13px;font-weight:600;">${escapeHtml(
          fullName
        )}</td></tr>`,
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e3e2dc;font-size:12px;color:#525866;">Phone Number</td><td style="padding:8px 12px;border-bottom:1px solid #e3e2dc;font-size:13px;font-family:monospace;">${escapeHtml(
          phone
        )}</td></tr>`,
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e3e2dc;font-size:12px;color:#525866;">Reply-To Email</td><td style="padding:8px 12px;border-bottom:1px solid #e3e2dc;font-size:13px;">${escapeHtml(
          rawEmail || 'Not provided'
        )}</td></tr>`,
        `<tr><td style="padding:8px 12px;font-size:12px;color:#525866;">Position / Role</td><td style="padding:8px 12px;font-size:13px;">${escapeHtml(
          roleTitle
        )}</td></tr>`,
        '</table>',
        '<div style="background:#ffffff;border:1px solid #e3e2dc;padding:12px 14px;margin-bottom:18px;">',
        '<p style="margin:0 0 6px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#525866;">Applicant Message</p>',
        `<p style="margin:0;font-size:13px;line-height:1.6;white-space:pre-wrap;color:#121417;">${escapeHtml(
          message
        )}</p>`,
        '</div>',
        '<p style="margin:0 0 6px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#525866;">Attached Documents</p>',
        '<table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e3e2dc;">',
        safeAttachmentRowsHtml,
        '</table>',
        '</div>',
      ].join('');

      const textBody = [
        'MAHI GROUP — HR CAREER APPLICATION NOTIFICATION',
        `Reference: ${referenceId}`,
        `Submitted: ${submittedAtIso}`,
        '',
        `Position / Role: ${roleTitle}`,
        `Applicant Name: ${fullName}`,
        `Phone Number: ${phone}`,
        `Email: ${rawEmail || 'Not provided'}`,
        '',
        'Applicant Message:',
        message,
        '',
        `Attached Documents (${validatedAttachments.length}):`,
        ...(validatedAttachments.length > 0
          ? validatedAttachments.map(
              (f) => `- ${f.name} (${f.categoryLabel}, ${formatBytesHuman(f.sizeBytes)})`
            )
          : ['- None']),
      ].join('\n');

      try {
        const resendPayload: Record<string, unknown> = {
          from: fromEmail,
          to: [hrEmail],
          subject,
          html: htmlBody,
          text: textBody,
        };
        if (rawEmail) {
          resendPayload.reply_to = rawEmail;
        }
        if (validatedAttachments.length > 0) {
          resendPayload.attachments = validatedAttachments.map((f) => ({
            filename: f.name,
            content: f.base64,
          }));
        }

        const providerRes = await fetch(CAREER_RESEND_ENDPOINT, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(resendPayload),
          signal: AbortSignal.timeout(12_000),
        });

        if (providerRes.ok) {
          const data = (await providerRes.json().catch(() => null)) as { id?: unknown } | null;
          deliveryMode = 'live-email';
          providerMessageId = typeof data?.id === 'string' ? data.id.slice(0, 80) : null;
        } else {
          providerFallback = true;
          console.warn(
            `[careers/apply] Email provider rejected request (ref=${referenceId}, status=${providerRes.status})`
          );
        }
      } catch {
        providerFallback = true;
        console.warn(`[careers/apply] Email provider dispatch failed (ref=${referenceId})`);
      }
    }

    // Log strictly non-PII operational metadata
    console.info(
      `[careers/apply] Recorded ref=${referenceId} mode=${deliveryMode} files=${validatedAttachments.length} bytes=${totalBytes}`
    );

    res.status(200).json({
      ok: true,
      referenceId,
      submittedAtIso,
      deliveryMode,
      providerFallback,
      providerMessageId,
      hrEmail,
      roleTitle,
      fullName,
      phone,
      email: rawEmail || null,
      attachments: attachmentSummaries,
      totalBytes,
    });
  }
);

// Secure Client Portal API (scrypt-hashed auth, signed Bearer tokens, RBAC-scoped tracking)
app.use('/api/portal', createClientPortalRouter(checkSameOrigin));

// Premium Cars Price Drop Alert Subscriptions
app.use('/api/premium-cars', createPriceAlertRouter(checkSameOrigin));

async function mountFrontend(server: http.Server) {
  if (isDevMode) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
      },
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
  const server = http.createServer(app);
  await mountFrontend(server);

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

// On Vercel, api/index.ts serves this app as a serverless function and the
// static frontend is served from dist by the platform, so no listener is started.
if (!process.env.VERCEL) {
  void startServer();
}

export default app;
