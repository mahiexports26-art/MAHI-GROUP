import type { PriceAlertFrequency, PriceAlertScope, PriceDropSubscriptionRecord } from './priceDropAlerts';

const SCOPE_LABELS_EN: Record<PriceAlertScope, string> = {
  'all-catalog': 'All Catalog Discounts',
  'luxury-suvs': 'Luxury SUVs',
  'executive-sedans': 'Executive Sedans',
  'imported-cbu': 'Imported CBU Fleet',
  'specific-models': 'Specific Models',
};

const FREQUENCY_LABELS_EN: Record<PriceAlertFrequency, string> = {
  instant: 'Instant Alert on Price Drop',
  'weekly-digest': 'Weekly Catalog Discount Digest',
};

/**
 * Escapes a value per RFC 4180 CSV rules and neutralizes formula injection
 * when opened in Excel, LibreOffice Calc, or Google Sheets.
 */
function escapeCsvCell(rawValue: unknown): string {
  let str = rawValue === null || rawValue === undefined ? '' : String(rawValue);
  str = str.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (/^[=+\-@\t]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPriceDropAlertsCsv(records: PriceDropSubscriptionRecord[]): string {
  const headers = [
    'Subscription ID',
    'Status',
    'Alert Email',
    'Subscriber Name',
    'Coverage Scope',
    'Watched Vehicle IDs',
    'Watched Vehicles',
    'Minimum Discount (%)',
    'Notification Cadence',
    'Preferred Currency',
    'Email Alerts',
    'SMS Alerts',
    'SMS Phone',
    'Server Synced',
    'Subscribed At (UTC)',
    'Last Updated (UTC)',
  ];

  const rows = records.map((rec) => {
    const scopeLabel = SCOPE_LABELS_EN[rec.scope] ?? rec.scope;
    const cadenceLabel = FREQUENCY_LABELS_EN[rec.frequency] ?? rec.frequency;
    const watchedIds =
      rec.scope === 'specific-models' && rec.vehicleIds.length > 0
        ? rec.vehicleIds.join('; ')
        : 'All Qualifying Models';
    const watchedTitles =
      rec.scope === 'specific-models' && rec.vehicleTitles.length > 0
        ? rec.vehicleTitles.join('; ')
        : scopeLabel;

    return [
      rec.subscriptionId,
      'Active',
      rec.email,
      rec.fullName ?? '',
      scopeLabel,
      watchedIds,
      watchedTitles,
      `${rec.minDropPct}%`,
      cadenceLabel,
      rec.currency,
      rec.emailNotificationsEnabled !== false ? 'Enabled' : 'Paused',
      rec.smsNotificationsEnabled && rec.smsPhone ? 'Enabled' : 'Disabled',
      rec.smsPhone ?? '',
      rec.syncedWithServer ? 'Yes' : 'Local Only',
      rec.subscribedAtIso,
      rec.updatedAtIso,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // Prepend UTF-8 BOM so Excel cleanly renders non-ASCII names/titles
  return `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}\r\n`;
}

export function downloadPriceDropAlertsCsv(
  records: PriceDropSubscriptionRecord[]
): { filename: string; count: number } {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `mahi-premium-cars-price-alerts-${dateStamp}.csv`;
  const csvContent = buildPriceDropAlertsCsv(records);

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  return { filename, count: records.length };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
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

function unescapeFormulaGuard(value: string): string {
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (/^'[=+\-@\t]/.test(trimmed)) {
    return trimmed.slice(1).trim();
  }
  return trimmed;
}

function parseCsvRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== '')) {
    rows.push(row);
  }

  return rows;
}

function parseScope(raw: string): PriceAlertScope {
  const norm = raw.trim().toLowerCase();
  if (!norm || norm === 'all-catalog' || norm.includes('all catalog') || norm.includes('सभी कैटलॉग') || norm.includes('جميع خصومات')) {
    return 'all-catalog';
  }
  if (norm === 'luxury-suvs' || norm.includes('suv') || norm.includes('الدفع الرباعي')) {
    return 'luxury-suvs';
  }
  if (norm === 'executive-sedans' || norm.includes('sedan') || norm.includes('सेडान') || norm.includes('السيدان')) {
    return 'executive-sedans';
  }
  if (norm === 'imported-cbu' || norm.includes('cbu') || norm.includes('imported') || norm.includes('इम्पोर्टेड') || norm.includes('المستورد')) {
    return 'imported-cbu';
  }
  if (norm === 'specific-models' || norm.includes('specific') || norm.includes('विशिष्ट') || norm.includes('طرازات محددة')) {
    return 'specific-models';
  }
  return 'all-catalog';
}

function parseMinDropPct(raw: string): 5 | 10 | 15 {
  const match = raw.match(/\d+/);
  const num = match ? Number(match[0]) : 5;
  if (num >= 15) return 15;
  if (num >= 10) return 10;
  return 5;
}

function parseFrequency(raw: string): PriceAlertFrequency {
  const norm = raw.trim().toLowerCase();
  if (
    norm === 'weekly-digest' ||
    norm.includes('weekly') ||
    norm.includes('digest') ||
    norm.includes('साप्ताहिक') ||
    norm.includes('أسبوعي')
  ) {
    return 'weekly-digest';
  }
  return 'instant';
}

function normalizeHeaderName(header: string): string {
  return header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

export interface ParsedPriceAlertsCsvResult {
  records: PriceDropSubscriptionRecord[];
  skippedRows: number;
}

export function parsePriceDropAlertsCsv(
  csvText: string,
  availableVehicles: ReadonlyArray<{ id: string; title: string }> = []
): ParsedPriceAlertsCsvResult {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    return { records: [], skippedRows: 0 };
  }

  const rawHeaders = rows[0].map((h) => normalizeHeaderName(unescapeFormulaGuard(h)));
  const colIndex = (candidates: string[]): number => {
    for (const candidate of candidates) {
      const idx = rawHeaders.indexOf(candidate);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxId = colIndex(['subscriptionid', 'id', 'ref', 'referenceid']);
  const idxStatus = colIndex(['status', 'state']);
  const idxEmail = colIndex(['alertemail', 'email', 'emailaddress', 'notificationemail']);
  const idxName = colIndex(['subscribername', 'fullname', 'name', 'clientname']);
  const idxScope = colIndex(['coveragescope', 'scope', 'watchscope', 'coverage']);
  const idxVehicleIds = colIndex(['watchedvehicleids', 'vehicleids']);
  const idxVehicleTitles = colIndex(['watchedvehicles', 'vehicletitles', 'vehicles', 'models']);
  const idxMinDrop = colIndex(['minimumdiscount', 'mindrop', 'mindroppct', 'discount', 'threshold']);
  const idxFrequency = colIndex(['notificationcadence', 'frequency', 'cadence', 'deliverycadence']);
  const idxCurrency = colIndex(['preferredcurrency', 'currency']);
  const idxEmailAlerts = colIndex(['emailalerts', 'instantemailalerts', 'emailnotificationsenabled', 'emailnotifications']);
  const idxSmsAlerts = colIndex(['smsalerts', 'smsnotificationsenabled', 'smsnotifications']);
  const idxSmsPhone = colIndex(['smsphone', 'phonenumber', 'mobile', 'phone', 'smsnumber']);
  const idxSubscribedAt = colIndex(['subscribedatutc', 'subscribedat', 'subscribedatiso', 'createdat']);
  const idxUpdatedAt = colIndex(['lastupdatedutc', 'updatedat', 'updatedatiso']);

  if (idxEmail === -1) {
    return { records: [], skippedRows: Math.max(0, rows.length - 1) };
  }

  const idToTitle = new Map<string, string>();
  const titleToId = new Map<string, string>();
  for (const v of availableVehicles) {
    idToTitle.set(v.id, v.title);
    titleToId.set(v.title.trim().toLowerCase(), v.id);
  }

  const records: PriceDropSubscriptionRecord[] = [];
  let skippedRows = 0;

  const getCell = (cells: string[], idx: number): string =>
    idx >= 0 && idx < cells.length ? unescapeFormulaGuard(cells[idx]) : '';

  for (let r = 1; r < rows.length && records.length < 25; r += 1) {
    const cells = rows[r];
    const email = getCell(cells, idxEmail).slice(0, 160);
    if (!EMAIL_PATTERN.test(email)) {
      skippedRows += 1;
      continue;
    }

    const status = getCell(cells, idxStatus).toLowerCase();
    if (status && /^(inactive|unsubscribed|removed|cancelled|canceled|disabled)$/.test(status)) {
      skippedRows += 1;
      continue;
    }

    const nowIso = new Date().toISOString();
    const rawId = getCell(cells, idxId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const subscriptionId =
      rawId ||
      `ME-PDA-${nowIso.slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const fullName = getCell(cells, idxName).slice(0, 100) || undefined;
    const rawScope = getCell(cells, idxScope);
    let scope = parseScope(rawScope);

    const rawVehicleIds = getCell(cells, idxVehicleIds);
    const rawVehicleTitles = getCell(cells, idxVehicleTitles);

    let vehicleIds =
      rawVehicleIds && !/^all qualifying models$/i.test(rawVehicleIds)
        ? rawVehicleIds
            .split(/[;|]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12)
        : [];

    let vehicleTitles =
      rawVehicleTitles &&
      !/^(all catalog discounts|luxury suvs|executive sedans|imported cbu fleet|specific models)$/i.test(
        rawVehicleTitles
      )
        ? rawVehicleTitles
            .split(/[;|]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12)
        : [];

    if (vehicleIds.length === 0 && vehicleTitles.length > 0 && scope === 'specific-models') {
      vehicleIds = vehicleTitles
        .map((title) => titleToId.get(title.toLowerCase()) || '')
        .filter(Boolean);
    }
    if (vehicleTitles.length === 0 && vehicleIds.length > 0) {
      vehicleTitles = vehicleIds
        .map((id) => idToTitle.get(id) || id)
        .filter(Boolean);
    }
    if (scope === 'specific-models' && vehicleIds.length === 0 && vehicleTitles.length === 0) {
      scope = 'all-catalog';
    }
    if (scope !== 'specific-models') {
      vehicleIds = [];
      vehicleTitles = [];
    }

    const minDropPct = parseMinDropPct(getCell(cells, idxMinDrop));
    const frequency = parseFrequency(getCell(cells, idxFrequency));
    const rawCurrency = getCell(cells, idxCurrency).toUpperCase();
    const currency = VALID_CURRENCIES.has(rawCurrency) ? rawCurrency : 'INR';
    const rawEmailAlerts = getCell(cells, idxEmailAlerts).trim().toLowerCase();
    const emailNotificationsEnabled = rawEmailAlerts
      ? !/^(false|no|off|0|paused|disabled)$/.test(rawEmailAlerts)
      : true;

    const rawSmsPhone = getCell(cells, idxSmsPhone).slice(0, 28).trim();
    const smsPhone = rawSmsPhone || undefined;
    const rawSmsAlerts = getCell(cells, idxSmsAlerts).trim().toLowerCase();
    const smsNotificationsEnabled = Boolean(
      smsPhone &&
        (rawSmsAlerts
          ? /^(true|yes|on|1|enabled|active)$/.test(rawSmsAlerts)
          : false)
    );

    const rawSubAt = getCell(cells, idxSubscribedAt);
    const rawUpdAt = getCell(cells, idxUpdatedAt);
    const subscribedAtIso =
      rawSubAt && !Number.isNaN(Date.parse(rawSubAt)) ? rawSubAt : nowIso;
    const updatedAtIso =
      rawUpdAt && !Number.isNaN(Date.parse(rawUpdAt)) ? rawUpdAt : nowIso;

    records.push({
      subscriptionId,
      email,
      fullName,
      scope,
      minDropPct,
      frequency,
      vehicleIds,
      vehicleTitles,
      currency,
      emailNotificationsEnabled,
      smsNotificationsEnabled,
      smsPhone,
      subscribedAtIso,
      updatedAtIso,
      syncedWithServer: false,
    });
  }

  return { records, skippedRows };
}
