import { GState, jsPDF } from 'jspdf';
import {
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DIVISIONS,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  ISO_CERTIFICATE_DATA,
  MAHI_EXPORTS_ISO_CERTIFICATE_DATA,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
  TRACK_RECORD_SUMMARY_STATS,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import {
  readCachedBrochureBlob,
  STATIC_BROCHURE_PDF_URL,
  storeGeneratedBrochureInCache,
} from './offlineCache';

export const BROCHURE_FILENAME = 'Mahi-Group-India-Brochure-2026.pdf';
export const BROCHURE_STATIC_URL = STATIC_BROCHURE_PDF_URL;
export const BROCHURE_WATERMARK_STORAGE_KEY = 'mahi_brochure_client_watermark_v1';
export const BROCHURE_WATERMARK_EVENT = 'mahi-brochure-watermark-updated';
export const BROCHURE_WATERMARK_PRESETS_KEY = 'mahi_brochure_watermark_presets_v1';
export const BROCHURE_WATERMARK_PRESETS_EVENT = 'mahi-brochure-watermark-presets-updated';

export type BrochureWatermarkStyle = 'diagonal' | 'tiled';

export interface BrochurePdfOptions {
  /** Custom client or company name stamped across every brochure page */
  clientWatermark?: string;
  /** When false, suppresses watermark even if clientWatermark or saved settings exist */
  includeWatermark?: boolean;
  /** Visual layout of the watermark across each page */
  watermarkStyle?: BrochureWatermarkStyle;
}

export interface SavedBrochureWatermarkConfig {
  enabled: boolean;
  clientName: string;
  style: BrochureWatermarkStyle;
}

const DEFAULT_WATERMARK_CONFIG: SavedBrochureWatermarkConfig = {
  enabled: false,
  clientName: '',
  style: 'diagonal',
};

export function normalizeClientWatermarkName(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, 48);
}

function sanitizePdfText(raw: string): string {
  return raw
    .replace(/₹/g, 'INR ')
    .replace(/€/g, 'EUR ')
    .replace(/£/g, 'GBP ')
    .replace(/≈/g, '~')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/•/g, '-')
    .replace(/·/g, ' | ')
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();
}

function isWinAnsiSafe(text: string): boolean {
  return /^[\x20-\x7E\xA0-\xFF]*$/.test(text);
}

export function getBrochureDownloadFilename(clientWatermark?: string): string {
  const normalized = normalizeClientWatermarkName(clientWatermark);
  if (!normalized) return BROCHURE_FILENAME;
  const slug = normalized
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  if (!slug) {
    return 'Mahi-Group-India-Brochure-2026-Client-Copy.pdf';
  }
  return `Mahi-Group-India-Brochure-2026-${slug}.pdf`;
}

export function loadBrochureWatermarkConfig(): SavedBrochureWatermarkConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_WATERMARK_CONFIG };
  try {
    const raw = window.localStorage.getItem(BROCHURE_WATERMARK_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WATERMARK_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SavedBrochureWatermarkConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      clientName: normalizeClientWatermarkName(
        typeof parsed.clientName === 'string' ? parsed.clientName : ''
      ),
      style: parsed.style === 'tiled' ? 'tiled' : 'diagonal',
    };
  } catch {
    return { ...DEFAULT_WATERMARK_CONFIG };
  }
}

export function saveBrochureWatermarkConfig(config: SavedBrochureWatermarkConfig): void {
  if (typeof window === 'undefined') return;
  const sanitized: SavedBrochureWatermarkConfig = {
    enabled: Boolean(config.enabled),
    clientName: normalizeClientWatermarkName(config.clientName),
    style: config.style === 'tiled' ? 'tiled' : 'diagonal',
  };
  try {
    window.localStorage.setItem(BROCHURE_WATERMARK_STORAGE_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new CustomEvent(BROCHURE_WATERMARK_EVENT, { detail: sanitized }));
  } catch {
    // Ignore storage quota / private-browsing failures cleanly
  }
}

export interface BrochureWatermarkPreset {
  id: string;
  clientName: string;
  style: BrochureWatermarkStyle;
  isCustom: boolean;
  usageCount: number;
  lastUsedAt: number;
}

const DEFAULT_WATERMARK_PRESETS: BrochureWatermarkPreset[] = [
  {
    id: 'preset-najmat-dubai',
    clientName: 'Najmat Al Najom Trading LLC Dubai',
    style: 'diagonal',
    isCustom: false,
    usageCount: 0,
    lastUsedAt: 0,
  },
  {
    id: 'preset-mahi-enterprises',
    clientName: 'Mahi Enterprises — Executive Copy',
    style: 'diagonal',
    isCustom: false,
    usageCount: 0,
    lastUsedAt: 0,
  },
  {
    id: 'preset-biappa-advisory',
    clientName: 'BIAPPA & North Bangalore Land Desk',
    style: 'tiled',
    isCustom: false,
    usageCount: 0,
    lastUsedAt: 0,
  },
  {
    id: 'preset-gcc-exports',
    clientName: 'GCC & UK Cold-Chain Procurement',
    style: 'tiled',
    isCustom: false,
    usageCount: 0,
    lastUsedAt: 0,
  },
  {
    id: 'preset-confidential-board',
    clientName: 'Confidential — Board & Tender Review',
    style: 'diagonal',
    isCustom: false,
    usageCount: 0,
    lastUsedAt: 0,
  },
];

const MAX_SAVED_PRESETS = 16;

function sortWatermarkPresets(presets: BrochureWatermarkPreset[]): BrochureWatermarkPreset[] {
  return [...presets].sort((a, b) => {
    if (a.isCustom !== b.isCustom) return a.isCustom ? -1 : 1;
    if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount;
    if (b.lastUsedAt !== a.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
    return a.clientName.localeCompare(b.clientName);
  });
}

function persistWatermarkPresets(presets: BrochureWatermarkPreset[]): BrochureWatermarkPreset[] {
  const sorted = sortWatermarkPresets(presets).slice(0, MAX_SAVED_PRESETS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BROCHURE_WATERMARK_PRESETS_KEY, JSON.stringify(sorted));
      window.dispatchEvent(new CustomEvent(BROCHURE_WATERMARK_PRESETS_EVENT, { detail: sorted }));
    } catch {
      // Ignore storage quota / private-browsing failures cleanly
    }
  }
  return sorted;
}

export function loadBrochureWatermarkPresets(): BrochureWatermarkPreset[] {
  if (typeof window === 'undefined') return [...DEFAULT_WATERMARK_PRESETS];
  try {
    const raw = window.localStorage.getItem(BROCHURE_WATERMARK_PRESETS_KEY);
    if (raw === null) {
      return sortWatermarkPresets(DEFAULT_WATERMARK_PRESETS);
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return sortWatermarkPresets(DEFAULT_WATERMARK_PRESETS);
    }
    const cleaned: BrochureWatermarkPreset[] = [];
    const seenKeys = new Set<string>();

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const clientName = normalizeClientWatermarkName(
        typeof entry.clientName === 'string' ? entry.clientName : ''
      );
      if (!clientName) continue;
      const dedupeKey = clientName.toLowerCase();
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      cleaned.push({
        id:
          typeof entry.id === 'string' && entry.id.trim()
            ? entry.id.trim()
            : `preset-${dedupeKey.replace(/[^a-z0-9]+/g, '-')}`,
        clientName,
        style: entry.style === 'tiled' ? 'tiled' : 'diagonal',
        isCustom: Boolean(entry.isCustom),
        usageCount:
          typeof entry.usageCount === 'number' && Number.isFinite(entry.usageCount)
            ? Math.max(0, Math.floor(entry.usageCount))
            : 0,
        lastUsedAt:
          typeof entry.lastUsedAt === 'number' && Number.isFinite(entry.lastUsedAt)
            ? entry.lastUsedAt
            : 0,
      });
    }

    return sortWatermarkPresets(cleaned);
  } catch {
    return sortWatermarkPresets(DEFAULT_WATERMARK_PRESETS);
  }
}

export function saveBrochureWatermarkPreset(
  clientNameRaw: string,
  style: BrochureWatermarkStyle
): BrochureWatermarkPreset[] {
  const clientName = normalizeClientWatermarkName(clientNameRaw);
  const current = loadBrochureWatermarkPresets();
  if (!clientName) return current;

  const existingIdx = current.findIndex(
    (p) => p.clientName.toLowerCase() === clientName.toLowerCase()
  );
  const now = Date.now();

  if (existingIdx >= 0) {
    const updated = [...current];
    updated[existingIdx] = {
      ...updated[existingIdx],
      clientName,
      style,
      isCustom: true,
      lastUsedAt: now,
    };
    return persistWatermarkPresets(updated);
  }

  const nextPreset: BrochureWatermarkPreset = {
    id: `custom-${now}-${Math.random().toString(36).slice(2, 6)}`,
    clientName,
    style,
    isCustom: true,
    usageCount: 0,
    lastUsedAt: now,
  };
  return persistWatermarkPresets([nextPreset, ...current]);
}

export function recordBrochureWatermarkUsage(
  clientNameRaw: string,
  style: BrochureWatermarkStyle
): BrochureWatermarkPreset[] {
  const clientName = normalizeClientWatermarkName(clientNameRaw);
  const current = loadBrochureWatermarkPresets();
  if (!clientName) return current;

  const existingIdx = current.findIndex(
    (p) => p.clientName.toLowerCase() === clientName.toLowerCase()
  );
  const now = Date.now();

  if (existingIdx >= 0) {
    const updated = [...current];
    updated[existingIdx] = {
      ...updated[existingIdx],
      clientName,
      style,
      usageCount: updated[existingIdx].usageCount + 1,
      lastUsedAt: now,
    };
    return persistWatermarkPresets(updated);
  }

  const nextPreset: BrochureWatermarkPreset = {
    id: `custom-${now}-${Math.random().toString(36).slice(2, 6)}`,
    clientName,
    style,
    isCustom: true,
    usageCount: 1,
    lastUsedAt: now,
  };
  return persistWatermarkPresets([nextPreset, ...current]);
}

export function deleteBrochureWatermarkPreset(id: string): BrochureWatermarkPreset[] {
  const current = loadBrochureWatermarkPresets();
  const filtered = current.filter((p) => p.id !== id);
  return persistWatermarkPresets(filtered);
}

export function resetDefaultBrochureWatermarkPresets(): BrochureWatermarkPreset[] {
  const current = loadBrochureWatermarkPresets();
  const customOnly = current.filter((p) => p.isCustom);
  const seen = new Set(customOnly.map((p) => p.clientName.toLowerCase()));
  const restoredDefaults = DEFAULT_WATERMARK_PRESETS.filter(
    (d) => !seen.has(d.clientName.toLowerCase())
  );
  return persistWatermarkPresets([...customOnly, ...restoredDefaults]);
}

export const DEFAULT_WATERMARK_PRESETS_COUNT = DEFAULT_WATERMARK_PRESETS.length;

export function restoreFactoryDefaultBrochureWatermarkPresets(): BrochureWatermarkPreset[] {
  return persistWatermarkPresets(DEFAULT_WATERMARK_PRESETS.map((preset) => ({ ...preset })));
}

export interface BrochureWatermarkBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  website: string;
  activeWatermarkConfig: SavedBrochureWatermarkConfig;
  presetsCount: number;
  presets: BrochureWatermarkPreset[];
}

export function exportBrochureWatermarkPresetsJson(): {
  filename: string;
  presetsCount: number;
} {
  const presets = loadBrochureWatermarkPresets();
  const activeWatermarkConfig = loadBrochureWatermarkConfig();
  const payload: BrochureWatermarkBackupPayload = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    website: WEBSITE_DOMAIN,
    activeWatermarkConfig,
    presetsCount: presets.length,
    presets,
  };

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `mahi-group-watermark-presets-${dateStamp}.json`;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  return { filename, presetsCount: presets.length };
}

export type BrochureWatermarkImportResult =
  | {
      ok: true;
      presets: BrochureWatermarkPreset[];
      importedCount: number;
      restoredActiveConfig: boolean;
    }
  | {
      ok: false;
      reason: 'invalid-json' | 'invalid-schema' | 'no-valid-presets';
    };

export function importBrochureWatermarkPresetsJson(
  rawJsonText: string
): BrochureWatermarkImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return { ok: false, reason: 'invalid-json' };
  }

  let candidateList: unknown[] | null = null;
  let activeCandidate: Partial<SavedBrochureWatermarkConfig> | null = null;

  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.presets)) {
      candidateList = obj.presets;
    }
    if (obj.activeWatermarkConfig && typeof obj.activeWatermarkConfig === 'object') {
      activeCandidate = obj.activeWatermarkConfig as Partial<SavedBrochureWatermarkConfig>;
    }
  }

  if (!candidateList) {
    return { ok: false, reason: 'invalid-schema' };
  }

  const parsedPresets: BrochureWatermarkPreset[] = [];
  const seenKeys = new Set<string>();
  const now = Date.now();

  for (const item of candidateList) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    const clientName = normalizeClientWatermarkName(
      typeof entry.clientName === 'string' ? entry.clientName : ''
    );
    if (!clientName) continue;

    const dedupeKey = clientName.toLowerCase();
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    parsedPresets.push({
      id:
        typeof entry.id === 'string' && entry.id.trim()
          ? entry.id.trim().slice(0, 64)
          : `imported-${now}-${dedupeKey.replace(/[^a-z0-9]+/g, '-').slice(0, 24)}`,
      clientName,
      style: entry.style === 'tiled' ? 'tiled' : 'diagonal',
      isCustom: typeof entry.isCustom === 'boolean' ? entry.isCustom : true,
      usageCount:
        typeof entry.usageCount === 'number' && Number.isFinite(entry.usageCount)
          ? Math.max(0, Math.floor(entry.usageCount))
          : 0,
      lastUsedAt:
        typeof entry.lastUsedAt === 'number' && Number.isFinite(entry.lastUsedAt)
          ? entry.lastUsedAt
          : 0,
    });
  }

  if (parsedPresets.length === 0 && !activeCandidate) {
    return { ok: false, reason: 'no-valid-presets' };
  }

  // Merge imported presets cleanly with existing presets (preserving higher usage counts & newest timestamps)
  const existing = loadBrochureWatermarkPresets();
  const mergedMap = new Map<string, BrochureWatermarkPreset>();

  for (const ex of existing) {
    mergedMap.set(ex.clientName.toLowerCase(), ex);
  }

  for (const imp of parsedPresets) {
    const key = imp.clientName.toLowerCase();
    const prev = mergedMap.get(key);
    if (prev) {
      mergedMap.set(key, {
        ...prev,
        clientName: imp.clientName,
        style: imp.style,
        isCustom: prev.isCustom || imp.isCustom,
        usageCount: Math.max(prev.usageCount, imp.usageCount),
        lastUsedAt: Math.max(prev.lastUsedAt, imp.lastUsedAt),
      });
    } else {
      mergedMap.set(key, imp);
    }
  }

  const savedPresets = persistWatermarkPresets(Array.from(mergedMap.values()));

  let restoredActiveConfig = false;
  if (activeCandidate) {
    const cleanActiveName = normalizeClientWatermarkName(
      typeof activeCandidate.clientName === 'string' ? activeCandidate.clientName : ''
    );
    saveBrochureWatermarkConfig({
      enabled: Boolean(activeCandidate.enabled),
      clientName: cleanActiveName,
      style: activeCandidate.style === 'tiled' ? 'tiled' : 'diagonal',
    });
    restoredActiveConfig = true;
  }

  return {
    ok: true,
    presets: savedPresets,
    importedCount: parsedPresets.length,
    restoredActiveConfig,
  };
}

function resolveEffectiveWatermark(options?: BrochurePdfOptions): {
  clientName: string;
  style: BrochureWatermarkStyle;
} {
  if (options?.includeWatermark === false) {
    return { clientName: '', style: options.watermarkStyle ?? 'diagonal' };
  }
  if (options && Object.prototype.hasOwnProperty.call(options, 'clientWatermark')) {
    return {
      clientName: normalizeClientWatermarkName(options.clientWatermark),
      style: options.watermarkStyle ?? 'diagonal',
    };
  }
  const saved = loadBrochureWatermarkConfig();
  if (saved.enabled && saved.clientName) {
    return {
      clientName: saved.clientName,
      style: options?.watermarkStyle ?? saved.style,
    };
  }
  return { clientName: '', style: options?.watermarkStyle ?? 'diagonal' };
}

function createUnicodeWatermarkStampDataUrl(
  clientName: string,
  subLabel: string,
  fontPx: number
): { dataUrl: string; widthMm: number; heightMm: number } | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    const pxWidth = 720;
    const pxHeight = 280;
    canvas.width = pxWidth;
    canvas.height = pxHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, pxWidth, pxHeight);
    ctx.save();
    ctx.translate(pxWidth / 2, pxHeight / 2);
    ctx.rotate((-32 * Math.PI) / 180);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `700 ${Math.round(fontPx * 0.42)}px "Inter", "Noto Sans Devanagari", "Noto Sans Arabic", sans-serif`;
    ctx.fillStyle = 'rgba(154, 91, 19, 0.20)';
    ctx.fillText(subLabel, 0, -fontPx * 0.72);

    ctx.font = `800 ${fontPx}px "Inter", "Noto Sans Devanagari", "Noto Sans Arabic", sans-serif`;
    ctx.fillStyle = 'rgba(18, 20, 23, 0.14)';
    ctx.fillText(clientName, 0, fontPx * 0.12, pxWidth * 0.88);

    ctx.restore();
    return {
      dataUrl: canvas.toDataURL('image/png'),
      widthMm: 148,
      heightMm: 57,
    };
  } catch {
    return null;
  }
}

function applyClientWatermarkToAllPages(
  doc: jsPDF,
  clientName: string,
  style: BrochureWatermarkStyle
): void {
  const cleanName = normalizeClientWatermarkName(clientName);
  if (!cleanName) return;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const totalPages = doc.getNumberOfPages();
  const winAnsiSafe = isWinAnsiSafe(cleanName);
  const safeName = sanitizePdfText(cleanName);
  const unicodePrimaryStamp = winAnsiSafe
    ? null
    : createUnicodeWatermarkStampDataUrl(cleanName, 'PREPARED EXCLUSIVELY FOR', 44);

  const mainFontSize =
    safeName.length > 34 ? 19 : safeName.length > 24 ? 23 : safeName.length > 16 ? 27 : 31;
  const secondaryFontSize = safeName.length > 26 ? 11.5 : 13.5;

  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);

    // Subtle executive attribution ribbon immediately above the page footer divider
    if (winAnsiSafe) {
      doc.setTextColor(154, 91, 19);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.text(
        `PREPARED EXCLUSIVELY FOR: ${safeName.toUpperCase()}`,
        pageWidth / 2,
        pageHeight - 15.3,
        { align: 'center' }
      );
    } else {
      doc.setTextColor(154, 91, 19);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.text(
        'PREPARED EXCLUSIVELY FOR CLIENT DISTRIBUTION · CONFIDENTIAL',
        pageWidth / 2,
        pageHeight - 15.3,
        { align: 'center' }
      );
    }

    // Translucent watermark layer over page content & cards
    let usedGState = false;
    try {
      doc.saveGraphicsState();
      doc.setGState(new GState({ opacity: 0.095 }));
      usedGState = true;
    } catch {
      usedGState = false;
    }

    if (!winAnsiSafe && unicodePrimaryStamp) {
      if (style === 'tiled') {
        const positions = [
          { cx: pageWidth * 0.31, cy: pageHeight * 0.27 },
          { cx: pageWidth * 0.71, cy: pageHeight * 0.27 },
          { cx: pageWidth * 0.31, cy: pageHeight * 0.54 },
          { cx: pageWidth * 0.71, cy: pageHeight * 0.54 },
          { cx: pageWidth * 0.31, cy: pageHeight * 0.8 },
          { cx: pageWidth * 0.71, cy: pageHeight * 0.8 },
        ];
        const w = 96;
        const h = 37;
        positions.forEach(({ cx, cy }) => {
          doc.addImage(unicodePrimaryStamp.dataUrl, 'PNG', cx - w / 2, cy - h / 2, w, h);
        });
      } else {
        const w = unicodePrimaryStamp.widthMm;
        const h = unicodePrimaryStamp.heightMm;
        doc.addImage(
          unicodePrimaryStamp.dataUrl,
          'PNG',
          pageWidth / 2 - w / 2,
          pageHeight * 0.53 - h / 2,
          w,
          h
        );
      }
    } else {
      const displayUpper = safeName.toUpperCase();
      doc.setTextColor(usedGState ? 18 : 216, usedGState ? 20 : 215, usedGState ? 23 : 210);

      if (style === 'tiled') {
        const cols = [pageWidth * 0.29, pageWidth * 0.71];
        const rows = [pageHeight * 0.26, pageHeight * 0.53, pageHeight * 0.79];
        const tiledFont = safeName.length > 26 ? 11.5 : safeName.length > 18 ? 13.5 : 15.5;

        rows.forEach((ry) => {
          cols.forEach((cx) => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.text('CONFIDENTIAL · PREPARED FOR', cx - 3.8, ry - 5.2, {
              align: 'center',
              angle: 33,
            });
            doc.setFontSize(tiledFont);
            doc.text(displayUpper, cx, ry, {
              align: 'center',
              angle: 33,
            });
          });
        });
      } else {
        // Centerpiece diagonal watermark + two soft corner echoes
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.text('CONFIDENTIAL · PREPARED EXCLUSIVELY FOR', pageWidth / 2 - 6.5, pageHeight * 0.53 - 9, {
          align: 'center',
          angle: 34,
        });
        doc.setFontSize(mainFontSize);
        doc.text(displayUpper, pageWidth / 2, pageHeight * 0.53, {
          align: 'center',
          angle: 34,
        });

        doc.setFontSize(secondaryFontSize);
        doc.text(displayUpper, pageWidth * 0.27, pageHeight * 0.25, {
          align: 'center',
          angle: 34,
        });
        doc.text(displayUpper, pageWidth * 0.73, pageHeight * 0.8, {
          align: 'center',
          angle: 34,
        });
      }
    }

    if (usedGState) {
      try {
        doc.restoreGraphicsState();
      } catch {
        // Safe no-op
      }
    }
  }
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

const BROCHURE_IMAGE_PATHS = {
  heroSkyline: '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
  movingCars: '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
  luxuryVillas: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
  exportTrucks: '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
  manpowerCrew: '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
  realEstateDiv: '/src/assets/images/division_realestate_1795516597239.jpg',
  premiumCarShowroom: '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
  exportPortCargo: '/src/assets/images/moving_export_goods_port_cargo_1795887547915.jpg',
  corridorMap: '/src/assets/images/export_corridor_map_india_1795888091105.jpg',
} as const;

async function loadImageAsJpegDataUrl(src: string): Promise<LoadedImage | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timeoutId = window.setTimeout(() => resolve(null), 5000);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const maxWidth = 960;
        const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
        const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
        const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#F7F7F4';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.84),
          width: targetW,
          height: targetH,
        });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeoutId);
      resolve(null);
    };

    img.src = src;
  });
}

function drawSafeImageBox(
  doc: jsPDF,
  img: LoadedImage | null,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackCaption: string
) {
  if (img) {
    try {
      doc.addImage(img.dataUrl, 'JPEG', x, y, w, h, undefined, 'FAST');
      doc.setDrawColor(217, 216, 208);
      doc.rect(x, y, w, h, 'S');
      return;
    } catch {
      // Fall through to clean editorial placeholder
    }
  }
  doc.setFillColor(235, 234, 228);
  doc.setDrawColor(217, 216, 208);
  doc.rect(x, y, w, h, 'FD');
  doc.setTextColor(82, 88, 102);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(fallbackCaption, x + w / 2, y + h / 2 + 1, { align: 'center' });
}

async function buildBrochureDocument(options?: BrochurePdfOptions): Promise<jsPDF> {
  const [
    heroSkyline,
    movingCars,
    luxuryVillas,
    exportTrucks,
    manpowerCrew,
    realEstateDiv,
    premiumCarShowroom,
    exportPortCargo,
    corridorMap,
  ] = await Promise.all([
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.heroSkyline),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.movingCars),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.luxuryVillas),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.exportTrucks),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.manpowerCrew),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.realEstateDiv),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.premiumCarShowroom),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.exportPortCargo),
    loadImageAsJpegDataUrl(BROCHURE_IMAGE_PATHS.corridorMap),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  const drawHeaderBand = (title: string, subtitle: string, pageNum: number) => {
    doc.setFillColor(18, 20, 23); // #121417
    doc.rect(0, 0, pageWidth, 29, 'F');

    doc.setFillColor(154, 91, 19); // #9A5B13
    doc.rect(0, 29, pageWidth, 1.5, 'F');

    doc.setTextColor(214, 158, 86);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(`MAHI GROUP  ·  MAHI ENTERPRISES  ·  ${WEBSITE_DOMAIN.toUpperCase()}`, margin, 10);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14.5);
    doc.text(title, margin, 19);

    doc.setTextColor(199, 204, 212);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(subtitle, margin, 25);

    doc.setTextColor(214, 158, 86);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`PAGE 0${pageNum} / 03`, pageWidth - margin, 10, { align: 'right' });
  };

  const drawFooter = () => {
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(227, 226, 220);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(
      `Mahi Group (Mahi Enterprises) · ${WEBSITE_DOMAIN} · GSTIN: ${OFFICE_LOCATION.gstNumber}`,
      margin,
      pageHeight - 7.5
    );
    doc.text(
      `${DIRECTOR_CONTACT.phoneDisplay} · ${DIRECTOR_CONTACT.email} · ${DIRECTOR_CONTACT.exportsEmail}`,
      pageWidth - margin,
      pageHeight - 7.5,
      { align: 'right' }
    );
  };

  // ==================== PAGE 1: COVER VISUALS, BUSINESS DETAILS & SCALE ====================
  drawHeaderBand(
    'Mahi Group Corporate Brochure 2026',
    'Manpower Solutions · Bangalore Real Estate · Premium Cars · Global Exports & Air Cargo',
    1
  );

  let y = 36;

  // Main Cover Banner Image
  drawSafeImageBox(
    doc,
    heroSkyline,
    margin,
    y,
    contentWidth,
    56,
    'Mahi Group Corporate & Commercial Operations'
  );
  y += 61;

  // 3-Image Operations Strip (Moving Cars, Real Estate, Export Delivery Goods)
  const stripW = (contentWidth - 6) / 3;
  const stripItems = [
    { img: movingCars, caption: 'Premium Cars · CBU & Indian Fleet' },
    { img: luxuryVillas, caption: 'Real Estate · North Bangalore & NH-44' },
    { img: exportTrucks, caption: 'Cold-Chain · Export Delivery Goods' },
  ];

  stripItems.forEach((item, idx) => {
    const x = margin + idx * (stripW + 3);
    drawSafeImageBox(doc, item.img, x, y, stripW, 30, item.caption);
    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(item.caption, x, y + 34.5);
  });

  y += 41;

  // Business Details Card
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(227, 226, 220);
  doc.roundedRect(margin, y, contentWidth, 42, 2, 2, 'FD');

  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('CORPORATE PROFILE & BUSINESS DETAILS', margin + 5, y + 7);

  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Unified Execution Across India & Dubai (UAE)', margin + 5, y + 13.5);

  doc.setTextColor(75, 81, 92);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  const mandateLines = doc.splitTextToSize(
    `Operating through Mahi Enterprises (India, GSTIN ${OFFICE_LOCATION.gstNumber}) and ${DUBAI_OFFICE_CONTACT.company} (Deira, Dubai, UAE), Mahi Group delivers ISO 9001:2015 compliant technical manpower, BIAPPA & RERA-verified commercial & villa lands, CBU luxury & Indian fleet cars, and global cold-chain produce exports & wholesale dry fruits imports.`,
    contentWidth - 10
  );
  doc.text(mandateLines, margin + 5, y + 19.5);

  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text(
    `Managing Director: ${DIRECTOR_CONTACT.name}  ·  India: ${DIRECTOR_CONTACT.phoneDisplay} / ${DIRECTOR_CONTACT.secondaryPhoneDisplay}  ·  Dubai: ${DUBAI_OFFICE_CONTACT.phoneDisplay}`,
    margin + 5,
    y + 37.5
  );

  y += 48;

  // 4-Column Track Record Metrics
  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Verified Operational Scale', margin, y);
  y += 4;

  const colW = (contentWidth - 9) / 4;
  TRACK_RECORD_SUMMARY_STATS.forEach((stat, idx) => {
    const x = margin + idx * (colW + 3);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(217, 216, 208);
    doc.roundedRect(x, y, colW, 23, 1.5, 1.5, 'FD');

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`${stat.target.toLocaleString('en-US')}${stat.suffix ?? ''}`, x + 3.5, y + 8.5);

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    const lblLines = doc.splitTextToSize(stat.label, colW - 7);
    doc.text(lblLines, x + 3.5, y + 14.5);
  });

  y += 30;

  // Quick Business Registration & Hours Strip
  doc.setFillColor(18, 20, 23);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'F');
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('INDIA OFFICE · BANGALORE, INDIA', margin + 5, y + 7);
  doc.text('DUBAI OFFICE · NAJMAT GROUP LLC', margin + contentWidth / 2 + 4, y + 7);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(`${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`, margin + 5, y + 13);
  doc.text(`GSTIN: ${OFFICE_LOCATION.gstNumber} · ${OFFICE_LOCATION.hours}`, margin + 5, y + 18.5);

  doc.text(`${DUBAI_OFFICE_CONTACT.poBox}, ${DUBAI_OFFICE_CONTACT.addressLine}`, margin + contentWidth / 2 + 4, y + 13);
  doc.text(`${DUBAI_OFFICE_CONTACT.cityCountry} · ${DUBAI_OFFICE_CONTACT.phoneDisplay}`, margin + contentWidth / 2 + 4, y + 18.5);

  drawFooter();

  // ==================== PAGE 2: FOUR DIVISIONS WITH IMAGES + CORRIDOR MAP ====================
  doc.addPage();
  drawHeaderBand(
    'Operating Divisions & Global Export Corridor',
    'Visual Division Portfolio & India – Dubai – London Logistics Network',
    2
  );

  y = 36;

  const divisionImages: Record<string, LoadedImage | null> = {
    manpower: manpowerCrew,
    'real-estate': realEstateDiv,
    'premium-cars': premiumCarShowroom,
    exports: exportPortCargo,
  };

  DIVISIONS.forEach((div) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(227, 226, 220);
    doc.roundedRect(margin, y, contentWidth, 35, 1.5, 1.5, 'FD');

    const thumbW = 46;
    const thumbH = 29;
    drawSafeImageBox(doc, divisionImages[div.id], margin + 3, y + 3, thumbW, thumbH, div.shortName);

    const textX = margin + thumbW + 7;
    const textW = contentWidth - thumbW - 11;

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`${div.index}. ${div.name.toUpperCase()}`, textX, y + 7.5);

    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(div.operationalGuarantee, pageWidth - margin - 4, y + 7.5, { align: 'right' });

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(div.headline, textX, y + 13.5);

    doc.setTextColor(75, 81, 92);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const sumLines = doc.splitTextToSize(div.summary, textW);
    doc.text(sumLines.slice(0, 2), textX, y + 19);

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.text(`Coverage: ${div.coverage}`, textX, y + 30.5);

    y += 38.5;
  });

  y += 3;

  // Embedded Export Corridor Map Showcase
  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Global Operations Corridor: India · Dubai (DXB) · London (LHR)', margin, y);
  y += 3.5;

  drawSafeImageBox(
    doc,
    corridorMap,
    margin,
    y,
    contentWidth,
    66,
    'India – Dubai – London Export Operations Corridor Map'
  );
  y += 70;

  doc.setTextColor(82, 88, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    'Daily India cold-chain ULD air freight to Dubai (DXB) and London (LHR), plus refrigerated sea containers via Jebel Ali.',
    margin,
    y
  );

  drawFooter();

  // ==================== PAGE 3: FULL BUSINESS CONTACTS & CERTIFICATIONS ====================
  doc.addPage();
  drawHeaderBand(
    'Leadership Directory, Contact Details & Certifications',
    'Direct Division Heads, India & Dubai Head Offices, and Verified Compliance Records',
    3
  );

  y = 37;

  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('EXECUTIVE & DIVISION LEADERSHIP DIRECTORY', margin, y);
  y += 4.5;

  const directoryEntries = [
    {
      name: DIRECTOR_CONTACT.name,
      role: 'Managing Director · Exports & Group Desk',
      location: 'Bangalore, India & Dubai Corridor',
      phone: `${DIRECTOR_CONTACT.phoneDisplay} / ${DIRECTOR_CONTACT.secondaryPhoneDisplay}`,
      email: `${DIRECTOR_CONTACT.exportsEmail} · ${DIRECTOR_CONTACT.email}`,
    },
    {
      name: DUBAI_OFFICE_CONTACT.contactName,
      role: 'Director · GCC Operations & MEPC / Dubai Imports',
      location: 'Najmat Group LLC · Deira, Dubai, UAE',
      phone: DUBAI_OFFICE_CONTACT.phoneDisplay,
      email: DUBAI_OFFICE_CONTACT.email,
    },
    {
      name: PREMIUM_CARS_CONTACT.name,
      role: 'Head · Premium Cars & Fleet Logistics',
      location: 'Bangalore & Pan-India Dispatch',
      phone: PREMIUM_CARS_CONTACT.phoneDisplay,
      email: PREMIUM_CARS_CONTACT.email,
    },
    {
      name: REAL_ESTATE_CONTACT.name,
      role: 'Head · Real Estate & Land Advisory',
      location: 'Bangalore Rural, India',
      phone: REAL_ESTATE_CONTACT.phoneDisplay ?? DIRECTOR_CONTACT.phoneDisplay,
      email: REAL_ESTATE_CONTACT.email,
    },
    {
      name: REAL_ESTATE_BDM_CONTACT.name,
      role: `${REAL_ESTATE_BDM_CONTACT.role} · Real Estate`,
      location: 'Bangalore Rural, India',
      phone: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
      email: REAL_ESTATE_BDM_CONTACT.email,
    },
    {
      name: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
      role: EXPORTS_LEGAL_ADVISOR_CONTACT.role,
      location: 'India & International Trade Compliance',
      phone: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
      email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
    },
    {
      name: DEPARTMENT_LEADERS[3]?.name ?? 'Noor Ur Rahaman',
      role: DEPARTMENT_LEADERS[3]?.role ?? 'Head · Industrial Manpower & Trade Testing',
      location: DEPARTMENT_LEADERS[3]?.location ?? 'Pan-India & Dubai Deployment',
      phone: DIRECTOR_CONTACT.phoneDisplay,
      email: DIRECTOR_CONTACT.exportsEmail,
    },
    {
      name: 'Careers in Mahi Group',
      role: 'Recruitment, Technical Trade Testing & Corporate Roles',
      location: 'Bangalore (India) & Dubai (UAE)',
      phone: DIRECTOR_CONTACT.phoneDisplay,
      email: 'info@mahi-group.com',
    },
  ];

  const cardHalfW = (contentWidth - 4) / 2;
  directoryEntries.forEach((entry, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = margin + col * (cardHalfW + 4);
    const cardY = y + row * 28;

    doc.setFillColor(252, 251, 248);
    doc.setDrawColor(217, 216, 208);
    doc.roundedRect(x, cardY, cardHalfW, 25, 1.5, 1.5, 'FD');

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(entry.name, x + 3.5, cardY + 6);

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.text(entry.role, x + 3.5, cardY + 11);

    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(entry.location, x + 3.5, cardY + 15.5);

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.text(`Tel: ${entry.phone}`, x + 3.5, cardY + 19.8);

    doc.setTextColor(75, 81, 92);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(entry.email, x + 3.5, cardY + 23.3);
  });

  y += 89;

  // Registered Business Offices Section
  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('REGISTERED OFFICES & OPERATING HOURS', margin, y);
  y += 4.5;

  doc.setFillColor(18, 20, 23);
  doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'F');

  const half = (contentWidth - 10) / 2;
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('India Branch Office · Mahi Enterprises', margin + 5, y + 7);
  doc.text(`Dubai Head Office · ${DUBAI_OFFICE_CONTACT.company}`, margin + half + 7, y + 7);

  doc.setTextColor(229, 231, 235);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(`${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`, margin + 5, y + 13);
  doc.text(`GSTIN: ${OFFICE_LOCATION.gstNumber}`, margin + 5, y + 18.5);
  doc.text(OFFICE_LOCATION.hours, margin + 5, y + 24);
  doc.text(`Exports: ${EXPORTS_CONTACT.email}`, margin + 5, y + 29.5);

  doc.text(`${DUBAI_OFFICE_CONTACT.poBox}, ${DUBAI_OFFICE_CONTACT.addressLine}`, margin + half + 7, y + 13);
  doc.text(DUBAI_OFFICE_CONTACT.cityCountry, margin + half + 7, y + 18.5);
  doc.text(`${DUBAI_OFFICE_CONTACT.contactName} (${DUBAI_OFFICE_CONTACT.deskRole})`, margin + half + 7, y + 24);
  doc.text(`Direct: ${DUBAI_OFFICE_CONTACT.phoneDisplay}`, margin + half + 7, y + 29.5);

  y += 41;

  // Compliance & ISO Summary
  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ISO CERTIFICATIONS, LICENSES & QUALITY ACCREDITATIONS', margin, y);
  y += 4.5;

  const certList = [
    {
      title: `ISO 9001:2015 Quality Management (${ISO_CERTIFICATE_DATA.certificateNumber})`,
      detail: 'Certified across industrial manpower mobilization, real estate legal due diligence, automotive diagnostics, and international trade.',
    },
    {
      title: `Mahi Exports Cold-Chain ISO 9001:2015 (${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.certificateNumber})`,
      detail: 'APEDA RCMC, GlobalG.A.P., HACCP, and ISPM-15 export packaging across India, GCC, UK, and European air/sea routes.',
    },
    {
      title: 'BIAPPA, RERA & Automotive Trade Compliance',
      detail: '100% clear A-Khata land title verification in North Bangalore and 180-point diagnostics with enclosed carrier transfers.',
    },
  ];

  certList.forEach((cert) => {
    doc.setFillColor(247, 247, 244);
    doc.setDrawColor(227, 226, 220);
    doc.roundedRect(margin, y, contentWidth, 18.5, 1.5, 1.5, 'FD');

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.text(cert.title, margin + 4, y + 6.5);

    doc.setTextColor(75, 81, 92);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    const lines = doc.splitTextToSize(cert.detail, contentWidth - 8);
    doc.text(lines, margin + 4, y + 12);
    y += 21.5;
  });

  drawFooter();

  const effectiveWatermark = resolveEffectiveWatermark(options);
  if (effectiveWatermark.clientName) {
    applyClientWatermarkToAllPages(doc, effectiveWatermark.clientName, effectiveWatermark.style);
  }

  return doc;
}

export async function createBrochurePdfBlobUrl(options?: BrochurePdfOptions): Promise<string> {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const { clientName } = resolveEffectiveWatermark(options);
  const hasCustomWatermark = Boolean(clientName);

  if (isOffline && !hasCustomWatermark) {
    const cachedBlob = await readCachedBrochureBlob();
    if (cachedBlob) {
      return URL.createObjectURL(cachedBlob);
    }
  }

  try {
    const doc = await buildBrochureDocument(options);
    const blob = doc.output('blob');
    if (!hasCustomWatermark) {
      void storeGeneratedBrochureInCache(blob);
    }
    return URL.createObjectURL(blob);
  } catch {
    const cachedBlob = await readCachedBrochureBlob();
    if (cachedBlob) {
      return URL.createObjectURL(cachedBlob);
    }
    const res = await fetch(STATIC_BROCHURE_PDF_URL);
    if (!res.ok) {
      throw new Error('Unable to load brochure PDF');
    }
    return URL.createObjectURL(await res.blob());
  }
}

export async function downloadPremiumBrochurePdf(options?: BrochurePdfOptions): Promise<void> {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const { clientName, style } = resolveEffectiveWatermark(options);
  const hasCustomWatermark = Boolean(clientName);
  const downloadFilename = getBrochureDownloadFilename(clientName);

  if (hasCustomWatermark) {
    recordBrochureWatermarkUsage(clientName, style);
  }

  if (isOffline && !hasCustomWatermark) {
    const cachedBlob = await readCachedBrochureBlob();
    if (cachedBlob) {
      const url = URL.createObjectURL(cachedBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = BROCHURE_FILENAME;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      return;
    }
  }

  try {
    const doc = await buildBrochureDocument(options);
    const blob = doc.output('blob');
    if (!hasCustomWatermark) {
      void storeGeneratedBrochureInCache(blob);
    }
    doc.save(downloadFilename);
  } catch {
    if (isOffline) {
      const cachedBlob = await readCachedBrochureBlob();
      if (cachedBlob) {
        const url = URL.createObjectURL(cachedBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = downloadFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        return;
      }
    }
    const link = document.createElement('a');
    link.href = STATIC_BROCHURE_PDF_URL;
    link.download = BROCHURE_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}


