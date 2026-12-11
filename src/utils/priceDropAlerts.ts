export type PriceAlertScope =
  | 'all-catalog'
  | 'luxury-suvs'
  | 'executive-sedans'
  | 'imported-cbu'
  | 'specific-models';

export type PriceAlertFrequency = 'instant' | 'weekly-digest';

export interface PriceDropSubscriptionRecord {
  subscriptionId: string;
  email: string;
  fullName?: string;
  scope: PriceAlertScope;
  minDropPct: 5 | 10 | 15;
  frequency: PriceAlertFrequency;
  vehicleIds: string[];
  vehicleTitles: string[];
  currency: string;
  emailNotificationsEnabled?: boolean;
  smsNotificationsEnabled?: boolean;
  smsPhone?: string;
  subscribedAtIso: string;
  updatedAtIso: string;
  syncedWithServer: boolean;
  emailConfirmationSent?: boolean;
}

const STORAGE_KEY = 'mahi_premium_cars_price_alerts_v1';
const ACTIVE_LIST_STORAGE_KEY = 'mahi_premium_cars_price_alerts_list_v1';
export const PRICE_ALERTS_EVENT = 'mahi-price-alerts-updated';

const VALID_SCOPES: ReadonlySet<string> = new Set([
  'all-catalog',
  'luxury-suvs',
  'executive-sedans',
  'imported-cbu',
  'specific-models',
]);

function isValidSubscription(raw: unknown): raw is PriceDropSubscriptionRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.subscriptionId === 'string' &&
    r.subscriptionId.length > 0 &&
    typeof r.email === 'string' &&
    r.email.includes('@') &&
    typeof r.scope === 'string' &&
    VALID_SCOPES.has(r.scope) &&
    (r.minDropPct === 5 || r.minDropPct === 10 || r.minDropPct === 15) &&
    (r.frequency === 'instant' || r.frequency === 'weekly-digest')
  );
}

function normalizeRecord(record: PriceDropSubscriptionRecord): PriceDropSubscriptionRecord {
  return {
    ...record,
    vehicleIds: Array.isArray(record.vehicleIds) ? record.vehicleIds : [],
    vehicleTitles: Array.isArray(record.vehicleTitles) ? record.vehicleTitles : [],
    currency: typeof record.currency === 'string' && record.currency ? record.currency : 'INR',
    emailNotificationsEnabled: record.emailNotificationsEnabled !== false,
    smsNotificationsEnabled: Boolean(record.smsNotificationsEnabled && typeof record.smsPhone === 'string' && record.smsPhone.trim()),
    smsPhone:
      typeof record.smsPhone === 'string' && record.smsPhone.trim()
        ? record.smsPhone.trim().slice(0, 28)
        : undefined,
    subscribedAtIso:
      typeof record.subscribedAtIso === 'string' && record.subscribedAtIso
        ? record.subscribedAtIso
        : new Date().toISOString(),
    updatedAtIso:
      typeof record.updatedAtIso === 'string' && record.updatedAtIso
        ? record.updatedAtIso
        : new Date().toISOString(),
    syncedWithServer: Boolean(record.syncedWithServer),
  };
}

export function loadAllPriceDropSubscriptions(): PriceDropSubscriptionRecord[] {
  if (typeof window === 'undefined') return [];
  const merged = new Map<string, PriceDropSubscriptionRecord>();

  const addRecord = (rec: PriceDropSubscriptionRecord) => {
    const normalized = normalizeRecord(rec);
    const key = normalized.email.trim().toLowerCase() || normalized.subscriptionId;
    const existing = merged.get(key);
    if (!existing || normalized.updatedAtIso >= existing.updatedAtIso) {
      merged.set(key, normalized);
    }
  };

  try {
    const rawList = window.localStorage.getItem(ACTIVE_LIST_STORAGE_KEY);
    if (rawList) {
      const parsed: unknown = JSON.parse(rawList);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (isValidSubscription(item)) {
            addRecord(item);
          }
        }
      }
    }
  } catch {
    // Ignore storage parse errors
  }

  try {
    const rawSingle = window.localStorage.getItem(STORAGE_KEY);
    if (rawSingle) {
      const parsed: unknown = JSON.parse(rawSingle);
      if (isValidSubscription(parsed)) {
        addRecord(parsed);
      }
    }
  } catch {
    // Ignore storage parse errors
  }

  return Array.from(merged.values()).sort((a, b) =>
    b.updatedAtIso.localeCompare(a.updatedAtIso)
  );
}

export function loadPriceDropSubscription(): PriceDropSubscriptionRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidSubscription(parsed)) return normalizeRecord(parsed);
    }
  } catch {
    // Fall through to list lookup
  }
  const all = loadAllPriceDropSubscriptions();
  return all[0] ?? null;
}

export function savePriceDropSubscription(record: PriceDropSubscriptionRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeRecord(record);
    const emailKey = normalized.email.trim().toLowerCase();
    const currentList = loadAllPriceDropSubscriptions().filter(
      (item) =>
        item.subscriptionId !== normalized.subscriptionId &&
        item.email.trim().toLowerCase() !== emailKey
    );
    const nextList = [normalized, ...currentList].slice(0, 25);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    window.localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new CustomEvent(PRICE_ALERTS_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function clearPriceDropSubscription(subscriptionIdOrEmail?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (!subscriptionIdOrEmail) {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_LIST_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(PRICE_ALERTS_EVENT));
      return;
    }

    const target = subscriptionIdOrEmail.trim().toLowerCase();
    const remaining = loadAllPriceDropSubscriptions().filter(
      (item) =>
        item.subscriptionId.toLowerCase() !== target &&
        item.email.trim().toLowerCase() !== target
    );

    if (remaining.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_LIST_STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining[0]));
      window.localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, JSON.stringify(remaining));
    }
    window.dispatchEvent(new CustomEvent(PRICE_ALERTS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function importPriceDropSubscriptions(
  records: PriceDropSubscriptionRecord[]
): { importedCount: number; totalCount: number } {
  if (typeof window === 'undefined' || records.length === 0) {
    return { importedCount: 0, totalCount: loadAllPriceDropSubscriptions().length };
  }

  const validIncoming = records.filter(isValidSubscription).map(normalizeRecord);
  if (validIncoming.length === 0) {
    return { importedCount: 0, totalCount: loadAllPriceDropSubscriptions().length };
  }

  const byEmail = new Map<string, PriceDropSubscriptionRecord>();
  for (const existing of loadAllPriceDropSubscriptions()) {
    const key = existing.email.trim().toLowerCase() || existing.subscriptionId;
    byEmail.set(key, existing);
  }
  for (const incoming of validIncoming) {
    const key = incoming.email.trim().toLowerCase() || incoming.subscriptionId;
    byEmail.set(key, incoming);
  }

  const nextList = Array.from(byEmail.values())
    .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
    .slice(0, 25);

  try {
    if (nextList.length > 0) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList[0]));
      window.localStorage.setItem(ACTIVE_LIST_STORAGE_KEY, JSON.stringify(nextList));
    }
    window.dispatchEvent(new CustomEvent(PRICE_ALERTS_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }

  return { importedCount: validIncoming.length, totalCount: nextList.length };
}

export const PRICE_SNAPSHOTS_STORAGE_KEY = 'mahi_premium_cars_price_snapshots_v1';
export const PRICE_REDUCTIONS_STORAGE_KEY = 'mahi_premium_cars_price_reductions_v1';
export const PRICE_REDUCTIONS_EVENT = 'mahi-price-reductions-updated';

export interface VehiclePriceReductionEntry {
  vehicleId: string;
  title: string;
  previousPriceInr: number;
  newPriceInr: number;
  dropPct: number;
  detectedAtIso: string;
  acknowledged?: boolean;
}

function isValidReductionEntry(raw: unknown): raw is VehiclePriceReductionEntry {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.vehicleId === 'string' &&
    r.vehicleId.length > 0 &&
    typeof r.title === 'string' &&
    r.title.length > 0 &&
    typeof r.previousPriceInr === 'number' &&
    Number.isFinite(r.previousPriceInr) &&
    typeof r.newPriceInr === 'number' &&
    Number.isFinite(r.newPriceInr) &&
    r.newPriceInr > 0 &&
    r.newPriceInr < r.previousPriceInr &&
    typeof r.dropPct === 'number' &&
    Number.isFinite(r.dropPct) &&
    r.dropPct > 0
  );
}

function loadAllStoredReductions(): VehiclePriceReductionEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRICE_REDUCTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidReductionEntry).slice(0, 50);
  } catch {
    return [];
  }
}

export function loadUnacknowledgedPriceReductions(): VehiclePriceReductionEntry[] {
  return loadAllStoredReductions().filter((entry) => entry.acknowledged !== true);
}

export function detectAndRecordVehiclePriceReductions(
  vehicles: ReadonlyArray<{ id: string; title: string; priceInr: number }>
): VehiclePriceReductionEntry[] {
  if (typeof window === 'undefined' || vehicles.length === 0) {
    return loadUnacknowledgedPriceReductions();
  }

  let snapshots: Record<string, number> = {};
  let hasExistingSnapshots = false;

  try {
    const rawSnapshots = window.localStorage.getItem(PRICE_SNAPSHOTS_STORAGE_KEY);
    if (rawSnapshots) {
      const parsed: unknown = JSON.parse(rawSnapshots);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        snapshots = { ...(parsed as Record<string, number>) };
        hasExistingSnapshots = Object.keys(snapshots).length > 0;
      }
    }
  } catch {
    snapshots = {};
  }

  const existingReductions = loadAllStoredReductions();
  const reductionByVehicleId = new Map<string, VehiclePriceReductionEntry>();
  for (const item of existingReductions) {
    reductionByVehicleId.set(item.vehicleId, item);
  }

  let snapshotsChanged = !hasExistingSnapshots;
  let reductionsChanged = false;
  const nowIso = new Date().toISOString();

  for (const vehicle of vehicles) {
    if (!vehicle.id || !Number.isFinite(vehicle.priceInr) || vehicle.priceInr <= 0) {
      continue;
    }

    const previousPrice = snapshots[vehicle.id];
    if (
      hasExistingSnapshots &&
      typeof previousPrice === 'number' &&
      Number.isFinite(previousPrice) &&
      previousPrice > 0 &&
      vehicle.priceInr < previousPrice
    ) {
      const dropPct = Math.max(
        0.1,
        Math.round(((previousPrice - vehicle.priceInr) / previousPrice) * 1000) / 10
      );
      reductionByVehicleId.set(vehicle.id, {
        vehicleId: vehicle.id,
        title: vehicle.title,
        previousPriceInr: previousPrice,
        newPriceInr: vehicle.priceInr,
        dropPct,
        detectedAtIso: nowIso,
        acknowledged: false,
      });
      snapshots[vehicle.id] = vehicle.priceInr;
      snapshotsChanged = true;
      reductionsChanged = true;
    } else if (previousPrice !== vehicle.priceInr) {
      snapshots[vehicle.id] = vehicle.priceInr;
      snapshotsChanged = true;
    }
  }

  try {
    if (snapshotsChanged) {
      window.localStorage.setItem(PRICE_SNAPSHOTS_STORAGE_KEY, JSON.stringify(snapshots));
    }
    if (reductionsChanged) {
      const updatedList = Array.from(reductionByVehicleId.values())
        .sort((a, b) => b.detectedAtIso.localeCompare(a.detectedAtIso))
        .slice(0, 50);
      window.localStorage.setItem(PRICE_REDUCTIONS_STORAGE_KEY, JSON.stringify(updatedList));
      window.dispatchEvent(new CustomEvent(PRICE_REDUCTIONS_EVENT));
    }
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }

  return Array.from(reductionByVehicleId.values()).filter(
    (entry) => entry.acknowledged !== true
  );
}

export function acknowledgePriceReductions(vehicleId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadAllStoredReductions();
    if (current.length === 0) return;

    const updated = current.map((entry) =>
      !vehicleId || entry.vehicleId === vehicleId
        ? { ...entry, acknowledged: true }
        : entry
    );
    window.localStorage.setItem(PRICE_REDUCTIONS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(PRICE_REDUCTIONS_EVENT));
  } catch {
    // Ignore storage errors
  }
}
