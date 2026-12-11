import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

export type PriceAlertScope =
  | 'all-catalog'
  | 'luxury-suvs'
  | 'executive-sedans'
  | 'imported-cbu'
  | 'specific-models';

export type PriceAlertFrequency = 'instant' | 'weekly-digest';

export interface StoredServerPriceAlert {
  subscriptionId: string;
  email: string;
  emailNormalized: string;
  fullName?: string;
  scope: PriceAlertScope;
  minDropPct: 5 | 10 | 15;
  frequency: PriceAlertFrequency;
  vehicleIds: string[];
  vehicleTitles: string[];
  currency: string;
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  smsPhone?: string;
  subscribedAtIso: string;
  updatedAtIso: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHAR_PATTERN = /^[+\d\s\-().]{7,28}$/;

function isValidSmsPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 16 && PHONE_CHAR_PATTERN.test(phone);
}
const VALID_SCOPES: ReadonlySet<string> = new Set([
  'all-catalog',
  'luxury-suvs',
  'executive-sedans',
  'imported-cbu',
  'specific-models',
]);
const VALID_FREQUENCIES: ReadonlySet<string> = new Set(['instant', 'weekly-digest']);
const VALID_CURRENCIES: ReadonlySet<string> = new Set([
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
const VALID_THRESHOLDS: ReadonlySet<number> = new Set([5, 10, 15]);
const MAX_SUBSCRIPTIONS = 2000;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;
const RATE_MAX_IPS = 1000;

const subscriptionsByEmail = new Map<string, StoredServerPriceAlert>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getClientIpKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return raw.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'unknown';
}

function checkAlertRateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  for (const [ip, bucket] of rateBuckets) {
    if (now >= bucket.resetAt) {
      rateBuckets.delete(ip);
    }
  }
  const ipKey = getClientIpKey(req);
  const current = rateBuckets.get(ipKey);
  if (!current) {
    while (rateBuckets.size >= RATE_MAX_IPS) {
      const oldest = rateBuckets.keys().next().value;
      if (!oldest) break;
      rateBuckets.delete(oldest);
    }
    rateBuckets.set(ipKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    next();
    return;
  }
  if (current.count >= RATE_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: 'Too many alert subscription requests. Please wait a few minutes and try again.',
    });
    return;
  }
  current.count += 1;
  next();
}

export function createPriceAlertRouter(
  checkSameOrigin: (req: Request, res: Response, next: NextFunction) => void
) {
  const router = express.Router();

  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.post(
    '/price-alerts',
    checkSameOrigin,
    checkAlertRateLimit,
    async (req: Request, res: Response) => {
      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : null;

      if (!body) {
        res.status(400).json({ error: 'Invalid subscription payload.' });
        return;
      }

      const rawEmail = sanitizeText(body.email, 160);
      if (!EMAIL_PATTERN.test(rawEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      const emailNormalized = rawEmail.toLowerCase();

      const fullName = sanitizeText(body.fullName, 100);
      const rawScope = sanitizeText(body.scope, 32);
      const scope: PriceAlertScope = VALID_SCOPES.has(rawScope)
        ? (rawScope as PriceAlertScope)
        : 'all-catalog';

      const numericPct = Number(body.minDropPct);
      const minDropPct: 5 | 10 | 15 = VALID_THRESHOLDS.has(numericPct)
        ? (numericPct as 5 | 10 | 15)
        : 5;

      const rawFrequency = sanitizeText(body.frequency, 24);
      const frequency: PriceAlertFrequency = VALID_FREQUENCIES.has(rawFrequency)
        ? (rawFrequency as PriceAlertFrequency)
        : 'instant';

      const rawCurrency = sanitizeText(body.currency, 8).toUpperCase();
      const currency = VALID_CURRENCIES.has(rawCurrency) ? rawCurrency : 'INR';
      const emailNotificationsEnabled =
        typeof body.emailNotificationsEnabled === 'boolean'
          ? body.emailNotificationsEnabled
          : true;

      const rawSmsPhone = sanitizeText(body.smsPhone, 28);
      const requestedSmsEnabled = body.smsNotificationsEnabled === true;
      if (rawSmsPhone && !isValidSmsPhone(rawSmsPhone)) {
        res.status(400).json({ error: 'Please enter a valid mobile number for SMS notifications.' });
        return;
      }
      if (requestedSmsEnabled && !rawSmsPhone) {
        res.status(400).json({
          error: 'Please enter a valid mobile number to enable SMS notifications.',
        });
        return;
      }
      const smsNotificationsEnabled = Boolean(requestedSmsEnabled && rawSmsPhone);

      const vehicleIds = Array.isArray(body.vehicleIds)
        ? body.vehicleIds
            .map((id) => sanitizeText(id, 80))
            .filter(Boolean)
            .slice(0, 12)
        : [];

      const vehicleTitles = Array.isArray(body.vehicleTitles)
        ? body.vehicleTitles
            .map((t) => sanitizeText(t, 120))
            .filter(Boolean)
            .slice(0, 12)
        : [];

      const existing = subscriptionsByEmail.get(emailNormalized);
      const nowIso = new Date().toISOString();
      const subscriptionId =
        existing?.subscriptionId ||
        `ME-PDA-${nowIso.slice(0, 4)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      if (!existing && subscriptionsByEmail.size >= MAX_SUBSCRIPTIONS) {
        const oldest = subscriptionsByEmail.keys().next().value;
        if (oldest) subscriptionsByEmail.delete(oldest);
      }

      const record: StoredServerPriceAlert = {
        subscriptionId,
        email: rawEmail,
        emailNormalized,
        fullName: fullName || undefined,
        scope,
        minDropPct,
        frequency,
        vehicleIds,
        vehicleTitles,
        currency,
        emailNotificationsEnabled,
        smsNotificationsEnabled,
        smsPhone: rawSmsPhone || undefined,
        subscribedAtIso: existing?.subscribedAtIso ?? nowIso,
        updatedAtIso: nowIso,
      };
      subscriptionsByEmail.set(emailNormalized, record);

      let emailConfirmationSent = false;
      const resendKey = (process.env.RESEND_API_KEY || '').trim();
      const fromEmail =
        (process.env.EMAIL_FROM || '').replace(/[\r\n\u0000-\u001F\u007F]/g, '').trim() ||
        'Mahi Group Automotive <onboarding@resend.dev>';

      if (resendKey && emailNotificationsEnabled) {
        try {
          const scopeSummary =
            scope === 'specific-models' && vehicleTitles.length > 0
              ? `Selected Models (${vehicleTitles.join(', ')})`
              : scope === 'luxury-suvs'
                ? 'Luxury SUVs Collection'
                : scope === 'executive-sedans'
                  ? 'Executive Sedans Collection'
                  : scope === 'imported-cbu'
                    ? 'Imported CBU Fleet'
                    : 'All Premium Cars Catalog Discounts';

          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [rawEmail],
              subject: `[${subscriptionId}] Price Drop Alerts Active — Mahi Group Premium Cars`,
              html: [
                '<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#faf9f6;border:1px solid #e3e2dc;color:#121417;">',
                '<p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9a5b13;">Mahi Group · Premium Automotive Desk</p>',
                '<h2 style="margin:0 0 12px;font-size:20px;line-height:1.3;">Your Price Drop Alert Is Active</h2>',
                `<p style="margin:0 0 14px;font-size:13px;line-height:1.6;">Subscription ID: <strong style="font-family:monospace;">${escapeHtml(subscriptionId)}</strong></p>`,
                `<p style="margin:0 0 8px;font-size:13px;"><strong>Coverage:</strong> ${escapeHtml(scopeSummary)}</p>`,
                `<p style="margin:0 0 8px;font-size:13px;"><strong>Threshold:</strong> ${minDropPct}%+ price drop (${escapeHtml(currency)})</p>`,
                `<p style="margin:0;font-size:13px;"><strong>Cadence:</strong> ${frequency === 'instant' ? 'Instant Alert' : 'Weekly Markdown Digest'}</p>`,
                '</div>',
              ].join(''),
              text: [
                'MAHI GROUP PREMIUM CARS — PRICE DROP ALERT ACTIVE',
                `Subscription ID: ${subscriptionId}`,
                `Coverage: ${scopeSummary}`,
                `Threshold: ${minDropPct}%+ price drop (${currency})`,
                `Cadence: ${frequency === 'instant' ? 'Instant Alert' : 'Weekly Digest'}`,
              ].join('\n'),
            }),
            signal: AbortSignal.timeout(8_000),
          });
          emailConfirmationSent = response.ok;
        } catch {
          emailConfirmationSent = false;
        }
      }

      console.info(
        `[premium-cars/price-alerts] ${existing ? 'Updated' : 'Created'} id=${subscriptionId} scope=${scope} minDrop=${minDropPct}%`
      );

      res.status(existing ? 200 : 201).json({
        ok: true,
        updated: Boolean(existing),
        subscriptionId: record.subscriptionId,
        email: record.email,
        fullName: record.fullName ?? null,
        scope: record.scope,
        minDropPct: record.minDropPct,
        frequency: record.frequency,
        vehicleIds: record.vehicleIds,
        vehicleTitles: record.vehicleTitles,
        currency: record.currency,
        emailNotificationsEnabled: record.emailNotificationsEnabled,
        smsNotificationsEnabled: record.smsNotificationsEnabled,
        smsPhone: record.smsPhone ?? null,
        subscribedAtIso: record.subscribedAtIso,
        updatedAtIso: record.updatedAtIso,
        emailConfirmationSent,
      });
    }
  );

  router.delete('/price-alerts', checkSameOrigin, (req: Request, res: Response) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;
    const rawEmail = sanitizeText(body?.email, 160).toLowerCase();
    if (!rawEmail) {
      res.status(400).json({ error: 'Email address is required to unsubscribe.' });
      return;
    }
    const existed = subscriptionsByEmail.delete(rawEmail);
    res.status(200).json({ ok: true, removed: existed });
  });

  return router;
}
