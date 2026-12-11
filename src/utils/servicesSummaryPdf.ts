import { jsPDF } from 'jspdf';
import {
  ADVISORY_AND_RENTAL_PACKAGES,
  CAREERS_CONTACT,
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DIVISIONS,
  DIVISION_ESTIMATE_BENCHMARKS,
  DIVISION_SERVICE_OFFERINGS,
  DUBAI_OFFICE_CONTACT,
  DivisionId,
  DivisionInfo,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  ISO_CERTIFICATE_DATA,
  MAHI_EXPORTS_ISO_CERTIFICATE_DATA,
  MANPOWER_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
  TRACK_RECORD_STUDIES,
  TRACK_RECORD_SUMMARY_STATS,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import {
  CURRENCY_META,
  CurrencyCode,
  EstimateUnitKey,
  formatEstimateRange,
} from './currency';

export type ServicesPdfFormat = 'deck' | 'brief';

export interface ServicesSummaryPdfOptions {
  format: ServicesPdfFormat;
  divisions: DivisionId[];
  includePricing: boolean;
  includeGovernance: boolean;
  includeContacts: boolean;
  currency: CurrencyCode;
  preparedFor?: string;
  presentationSubtitle?: string;
}

export interface ServicesPdfOutlineItem {
  number: number;
  label: string;
  detail: string;
  kind: 'cover' | 'overview' | 'division' | 'pricing' | 'governance' | 'contacts';
}

export interface ServicesPdfResult {
  filename: string;
  pageCount: number;
  format: ServicesPdfFormat;
}

export type ServicesPdfProgressStage = 'assets' | 'rendering' | 'packaging' | 'complete';

export interface ServicesPdfProgress {
  stage: ServicesPdfProgressStage;
  currentPage: number;
  totalPages: number;
  percent: number;
  activeLabel: string;
  activeDetail?: string;
  activeKind?: ServicesPdfOutlineItem['kind'];
  assetsLoaded?: number;
  assetsTotal?: number;
}

function yieldToBrowser(delayMs = 55): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }
    window.requestAnimationFrame(() => {
      if (delayMs <= 0) {
        resolve();
      } else {
        window.setTimeout(resolve, delayMs);
      }
    });
  });
}

type RgbTuple = [number, number, number];

// Brand editorial palette — Obsidian, Warm Stone, Antique Bronze-Gold, Emerald
const OBSIDIAN: RgbTuple = [18, 20, 23];
const CHARCOAL: RgbTuple = [31, 35, 42];
const SLATE: RgbTuple = [75, 81, 92];
const MUTED: RgbTuple = [110, 117, 130];
const STONE_BG: RgbTuple = [247, 247, 244];
const CREAM: RgbTuple = [250, 249, 246];
const WHITE: RgbTuple = [255, 255, 255];
const BORDER: RgbTuple = [227, 226, 220];
const BORDER_DARK: RgbTuple = [54, 60, 70];
const GOLD: RgbTuple = [154, 91, 19];
const GOLD_BRIGHT: RgbTuple = [214, 158, 86];
const GOLD_SOFT: RgbTuple = [248, 242, 231];
const EMERALD: RgbTuple = [30, 107, 67];
const EMERALD_SOFT: RgbTuple = [235, 246, 239];

const UNIT_LABELS: Record<EstimateUnitKey, string> = {
  monthlyContract: 'per monthly contract',
  outrightValue: 'indicative asset value',
  annualLease: 'per annual lease',
  unitPrice: 'per unit value',
  transferFee: 'per transfer lot',
  exportLot: 'per export shipment',
  airFreightLot: 'per air-freight lot',
  customScope: 'custom project scope',
  advisoryRetainer: 'advisory retainer',
  dailyRental: 'per day (chauffeur)',
  monthlyRental: 'per month retainer',
};

const MAHI_LOGO_PATH = '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';
const COVER_SKYLINE_PATH = '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg';

const DIVISION_ORDER: readonly DivisionId[] = [
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
];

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
    .replace(/°/g, ' deg')
    .replace(/→/g, '->')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function slugifyForFilename(raw: string): string {
  return raw
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
}

function formatStatValue(target: number, prefix?: string, suffix?: string): string {
  const num = target >= 1000 ? target.toLocaleString('en-US') : String(target);
  return sanitizePdfText(`${prefix ?? ''}${num}${suffix ?? ''}`);
}

function formatIssueDate(): string {
  try {
    return new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function getOrderedDivisions(selected: DivisionId[]): DivisionInfo[] {
  const set = new Set(selected);
  const matched = DIVISION_ORDER.filter((id) => set.has(id))
    .map((id) => DIVISIONS.find((d) => d.id === id))
    .filter((d): d is DivisionInfo => Boolean(d));
  return matched.length > 0 ? matched : [...DIVISIONS];
}

export function buildServicesSummaryFilename(options: ServicesSummaryPdfOptions): string {
  const year = new Date().getFullYear();
  const modeSlug = options.format === 'deck' ? 'Presentation-Deck' : 'Executive-Brief';
  const clientSlug = options.preparedFor ? slugifyForFilename(options.preparedFor) : '';
  const divSlug =
    options.divisions.length === 1
      ? `-${slugifyForFilename(options.divisions[0])}`
      : '';
  if (clientSlug) {
    return `Mahi-Group-Services-${modeSlug}-${clientSlug}-${year}.pdf`;
  }
  return `Mahi-Group-Services-${modeSlug}${divSlug}-${year}.pdf`;
}

/**
 * Pure deterministic outline helper so the UI preview mirrors the exact
 * page/slide structure generated inside the PDF.
 */
export function buildServicesPdfOutline(
  options: ServicesSummaryPdfOptions
): ServicesPdfOutlineItem[] {
  const chosenDivisions = getOrderedDivisions(options.divisions);
  const items: ServicesPdfOutlineItem[] = [];
  let num = 1;

  if (options.format === 'deck') {
    items.push({
      number: num++,
      label: 'Title & Presentation Cover',
      detail: options.preparedFor?.trim()
        ? `Tailored for ${options.preparedFor.trim()}`
        : 'Mahi Group · Corporate Capability Deck',
      kind: 'cover',
    });
    items.push({
      number: num++,
      label: 'Executive Overview & Agenda',
      detail: '20+ yrs legacy, group KPIs & corridor footprint',
      kind: 'overview',
    });
    for (const div of chosenDivisions) {
      items.push({
        number: num++,
        label: `${div.index} · ${div.name}`,
        detail: div.coverage,
        kind: 'division',
      });
    }
  } else {
    items.push({
      number: num++,
      label: 'Executive Cover & Group Summary',
      detail: options.preparedFor?.trim()
        ? `Prepared for ${options.preparedFor.trim()} · KPIs & Index`
        : 'Overview, KPIs & Table of Contents',
      kind: 'cover',
    });
    for (let i = 0; i < chosenDivisions.length; i += 2) {
      const pair = chosenDivisions.slice(i, i + 2);
      items.push({
        number: num++,
        label:
          pair.length === 2
            ? `${pair[0].shortName} & ${pair[1].shortName}`
            : `${pair[0].index} · ${pair[0].name}`,
        detail:
          pair.length === 2
            ? 'Capabilities, service lines & deliverables'
            : pair[0].coverage,
        kind: 'division',
      });
    }
  }

  if (options.includePricing) {
    items.push({
      number: num++,
      label: `Indicative Rates & Packages (${options.currency})`,
      detail: 'Division benchmarks & advisory / fleet retainers',
      kind: 'pricing',
    });
  }

  if (options.includeGovernance) {
    items.push({
      number: num++,
      label: 'ISO 9001:2015 & Case Studies',
      detail: 'Certifications, quality scope & delivered outcomes',
      kind: 'governance',
    });
  }

  if (options.includeContacts) {
    items.push({
      number: num++,
      label: 'Leadership & Global Offices',
      detail: 'India HQ, Dubai UAE office & engagement workflow',
      kind: 'contacts',
    });
  }

  return items;
}

/**
 * Loads an image and center-crops it to an exact target aspect ratio so
 * jsPDF renders crisp photography with zero distortion.
 */
async function loadCroppedJpeg(
  src: string,
  targetAspectRatio: number,
  maxWidthPx = 920,
  darkenOverlay = 0
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeoutId = window.setTimeout(() => resolve(null), 3800);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const srcW = img.naturalWidth;
        const srcH = img.naturalHeight;
        if (!srcW || !srcH) {
          resolve(null);
          return;
        }
        const srcAspect = srcW / srcH;
        let cropW = srcW;
        let cropH = srcH;
        let cropX = 0;
        let cropY = 0;

        if (srcAspect > targetAspectRatio) {
          cropW = srcH * targetAspectRatio;
          cropX = (srcW - cropW) / 2;
        } else {
          cropH = srcW / targetAspectRatio;
          cropY = (srcH - cropH) / 2;
        }

        const outW = Math.max(120, Math.min(maxWidthPx, Math.round(cropW)));
        const outH = Math.max(80, Math.round(outW / targetAspectRatio));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#121417';
        ctx.fillRect(0, 0, outW, outH);
        ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

        if (darkenOverlay > 0) {
          ctx.fillStyle = `rgba(18, 20, 23, ${Math.min(0.85, darkenOverlay)})`;
          ctx.fillRect(0, 0, outW, outH);
        }

        resolve(canvas.toDataURL('image/jpeg', 0.84));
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

function getContactDirectoryEntries() {
  return [
    {
      name: DIRECTOR_CONTACT.name,
      role: `${DIRECTOR_CONTACT.role} - Group & Exports`,
      phone: DIRECTOR_CONTACT.phoneDisplay,
      email: DIRECTOR_CONTACT.exportsEmail,
      hub: 'Bangalore, India / Dubai',
    },
    {
      name: DUBAI_OFFICE_CONTACT.contactName,
      role: `Director - ${DUBAI_OFFICE_CONTACT.deskRole}`,
      phone: DUBAI_OFFICE_CONTACT.phoneDisplay,
      email: DUBAI_OFFICE_CONTACT.email,
      hub: `${DUBAI_OFFICE_CONTACT.company}, Dubai`,
    },
    {
      name: REAL_ESTATE_CONTACT.name,
      role: `Head - ${REAL_ESTATE_CONTACT.role}`,
      phone: REAL_ESTATE_CONTACT.phoneDisplay ?? DIRECTOR_CONTACT.phoneDisplay,
      email: REAL_ESTATE_CONTACT.email,
      hub: 'North Bangalore, India',
    },
    {
      name: REAL_ESTATE_BDM_CONTACT.name,
      role: `${REAL_ESTATE_BDM_CONTACT.role} (Real Estate)`,
      phone: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
      email: REAL_ESTATE_BDM_CONTACT.email,
      hub: 'Bangalore, India',
    },
    {
      name: PREMIUM_CARS_CONTACT.name,
      role: `Head - ${PREMIUM_CARS_CONTACT.role}`,
      phone: PREMIUM_CARS_CONTACT.phoneDisplay,
      email: PREMIUM_CARS_CONTACT.email,
      hub: 'Pan-India & CBU Imports',
    },
    {
      name: DEPARTMENT_LEADERS[3]?.name ?? MANPOWER_CONTACT.name,
      role: DEPARTMENT_LEADERS[3]?.role ?? MANPOWER_CONTACT.role,
      phone: DEPARTMENT_LEADERS[3]?.phoneDisplay ?? MANPOWER_CONTACT.phoneDisplay,
      email: DEPARTMENT_LEADERS[3]?.email ?? MANPOWER_CONTACT.email,
      hub: 'Pan-India & GCC',
    },
    {
      name: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
      role: 'Export/Import Legal & Compliance Advisor',
      phone: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
      email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
      hub: 'India & Global Trade',
    },
    {
      name: 'Talent & HR Desk',
      role: 'Careers & Corporate Mobilization',
      phone: CAREERS_CONTACT.phoneDisplay,
      email: CAREERS_CONTACT.email,
      hub: 'Bangalore & Dubai',
    },
  ];
}

function drawDeckChrome(
  doc: jsPDF,
  slideW: number,
  slideH: number,
  slideNum: number,
  totalSlides: number,
  sectionTag: string,
  darkBg = false
) {
  const m = 14;
  // Top thin bronze accent bar
  doc.setFillColor(...GOLD_BRIGHT);
  doc.rect(0, 0, slideW, 1.8, 'F');

  // Top hairline metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(...(darkBg ? GOLD_BRIGHT : GOLD));
  doc.text('MAHI GROUP  |  MAHI ENTERPRISES', m, 9.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  if (darkBg) {
    doc.setTextColor(175, 182, 194);
  } else {
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
  }
  doc.text(sanitizePdfText(sectionTag).toUpperCase(), slideW - m, 9.2, { align: 'right' });

  doc.setDrawColor(...(darkBg ? BORDER_DARK : BORDER));
  doc.setLineWidth(0.25);
  doc.line(m, 11.8, slideW - m, 11.8);

  // Bottom footer bar
  doc.line(m, slideH - 10.5, slideW - m, slideH - 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.4);
  if (darkBg) {
    doc.setTextColor(160, 168, 180);
  } else {
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
  }
  doc.text(
    sanitizePdfText(
      `Corporate Services Summary  |  ${WEBSITE_DOMAIN}  |  GSTIN ${OFFICE_LOCATION.gstNumber}  |  ISO 9001:2015 Certified`
    ),
    m,
    slideH - 6.1
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...(darkBg ? GOLD_BRIGHT : OBSIDIAN));
  doc.text(
    `SLIDE ${String(slideNum).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
    slideW - m,
    slideH - 6.1,
    { align: 'right' }
  );
}

function drawBriefChrome(
  doc: jsPDF,
  pageW: number,
  pageH: number,
  pageNum: number,
  totalPages: number,
  sectionTag: string
) {
  const m = 14;
  doc.setFillColor(...GOLD);
  doc.rect(0, 0, pageW, 1.8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...GOLD);
  doc.text('MAHI GROUP  |  SERVICES SUMMARY BRIEF', m, 9.4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...MUTED);
  doc.text(sanitizePdfText(sectionTag).toUpperCase(), pageW - m, 9.4, { align: 'right' });

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(m, 12, pageW - m, 12);

  doc.line(m, pageH - 12, pageW - m, pageH - 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  doc.text(
    sanitizePdfText(
      `Mahi Group & Mahi Enterprises  |  ${WEBSITE_DOMAIN}  |  GSTIN ${OFFICE_LOCATION.gstNumber}  |  Confidential Presentation Copy`
    ),
    m,
    pageH - 7.3
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...OBSIDIAN);
  doc.text(`Page ${pageNum} of ${totalPages}`, pageW - m, pageH - 7.3, { align: 'right' });
}

async function generateWidescreenDeck(
  options: ServicesSummaryPdfOptions,
  chosenDivisions: DivisionInfo[],
  outline: ServicesPdfOutlineItem[],
  issueDate: string,
  onProgress?: (progress: ServicesPdfProgress) => void
): Promise<jsPDF> {
  const slideW = 297;
  const slideH = 167; // 16:9 widescreen boardroom format
  const m = 14;
  const totalSlides = outline.length;

  const reportSlide = async (num: number) => {
    if (!onProgress) return;
    const item = outline[num - 1];
    const ratio = totalSlides > 0 ? num / totalSlides : 1;
    onProgress({
      stage: 'rendering',
      currentPage: num,
      totalPages: totalSlides,
      percent: Math.min(89, Math.round(30 + ratio * 58)),
      activeLabel: item?.label ?? `Slide ${num}`,
      activeDetail: item?.detail,
      activeKind: item?.kind,
    });
    await yieldToBrowser(65);
  };

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [slideW, slideH],
    compress: true,
  });

  // Preload visual assets in parallel with exact box aspect ratios & live counter
  const assetTasks: Array<() => Promise<string | null>> = [
    () => loadCroppedJpeg(MAHI_LOGO_PATH, 1, 240, 0),
    () => loadCroppedJpeg(COVER_SKYLINE_PATH, 108 / (slideH - 2), 960, 0.25),
    ...chosenDivisions.map((d) => () => loadCroppedJpeg(d.image, 96 / 54, 820, 0)),
  ];
  const assetsTotal = assetTasks.length;
  let assetsLoaded = 0;

  if (onProgress) {
    onProgress({
      stage: 'assets',
      currentPage: 0,
      totalPages: totalSlides,
      percent: 8,
      activeLabel: outline[0]?.label ?? 'Cover Slide',
      activeDetail: outline[0]?.detail,
      activeKind: 'cover',
      assetsLoaded: 0,
      assetsTotal,
    });
    await yieldToBrowser(60);
  }

  const loadedAssets = await Promise.all(
    assetTasks.map(async (run) => {
      const res = await run();
      assetsLoaded += 1;
      if (onProgress) {
        onProgress({
          stage: 'assets',
          currentPage: 0,
          totalPages: totalSlides,
          percent: Math.round(8 + (assetsLoaded / assetsTotal) * 20),
          activeLabel: outline[0]?.label ?? 'Cover Slide',
          activeDetail: outline[0]?.detail,
          activeKind: 'cover',
          assetsLoaded,
          assetsTotal,
        });
      }
      return res;
    })
  );
  const [logoImg, coverImg, ...divisionImgs] = loadedAssets;

  const divImageMap = new Map<DivisionId, string | null>();
  chosenDivisions.forEach((d, idx) => {
    divImageMap.set(d.id, divisionImgs[idx] ?? null);
  });

  const subtitleText = sanitizePdfText(
    options.presentationSubtitle?.trim() || 'Corporate Capability & Services Presentation'
  );
  const preparedForText = sanitizePdfText(options.preparedFor?.trim() || '');
  const currencyMeta = CURRENCY_META[options.currency];

  let slideIdx = 1;

  // =========================================================================
  // SLIDE 1: ARCHITECTURAL OBSIDIAN COVER SLIDE
  // =========================================================================
  await reportSlide(slideIdx);
  doc.setFillColor(...OBSIDIAN);
  doc.rect(0, 0, slideW, slideH, 'F');

  // Right visual panel
  const rightPanelW = 108;
  const rightPanelX = slideW - rightPanelW;
  if (coverImg) {
    doc.addImage(coverImg, 'JPEG', rightPanelX, 0, rightPanelW, slideH, undefined, 'FAST');
  } else {
    doc.setFillColor(...CHARCOAL);
    doc.rect(rightPanelX, 0, rightPanelW, slideH, 'F');
  }
  // Subtle bronze separator hairline
  doc.setFillColor(...GOLD_BRIGHT);
  doc.rect(rightPanelX, 0, 1.2, slideH, 'F');
  doc.rect(0, 0, slideW, 2.4, 'F');

  // Translucent dark bottom overlay card on right image
  doc.setFillColor(...OBSIDIAN);
  doc.rect(rightPanelX + 8, slideH - 42, rightPanelW - 16, 28, 'F');
  doc.setDrawColor(...GOLD_BRIGHT);
  doc.setLineWidth(0.35);
  doc.rect(rightPanelX + 8, slideH - 42, rightPanelW - 16, 28, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text('CERTIFIED ENTERPRISE STANDARDS', rightPanelX + 12.5, slideH - 35.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...WHITE);
  doc.text(`ISO 9001:2015  |  ${ISO_CERTIFICATE_DATA.certificateNumber}`, rightPanelX + 12.5, slideH - 29.8);
  doc.text(`India HQ: Bangalore Rural  |  UAE: Dubai`, rightPanelX + 12.5, slideH - 24.4);
  doc.setFontSize(6.8);
  doc.setTextColor(190, 196, 206);
  doc.text(
    sanitizePdfText(`GSTIN ${OFFICE_LOCATION.gstNumber}  |  ${WEBSITE_DOMAIN}`),
    rightPanelX + 12.5,
    slideH - 18.8
  );

  // Left cover typography
  let cy = 22;
  if (logoImg) {
    doc.addImage(logoImg, 'JPEG', m, cy - 3, 14, 14, undefined, 'FAST');
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.setLineWidth(0.3);
    doc.rect(m, cy - 3, 14, 14, 'S');
  }
  const brandX = logoImg ? m + 18 : m;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...WHITE);
  doc.text('MAHI GROUP', brandX, cy + 2.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text('MAHI ENTERPRISES (INDIA)  |  NAJMAT GROUP LLC (DUBAI)', brandX, cy + 7.2);

  cy = 56;
  doc.setDrawColor(...GOLD_BRIGHT);
  doc.setLineWidth(0.7);
  doc.line(m, cy - 8, m + 22, cy - 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text(subtitleText.toUpperCase(), m, cy - 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...WHITE);
  doc.text('Summary of', m, cy + 12);
  doc.text('Enterprise Services', m, cy + 24);

  const selectedNames = chosenDivisions.map((d) => d.shortName).join('  |  ');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(210, 214, 222);
  const coverIntro = doc.splitTextToSize(
    sanitizePdfText(
      `Integrated operating capabilities across ${selectedNames} — delivered with clear statutory governance and rapid cross-border execution.`
    ),
    rightPanelX - m * 2 - 4
  );
  doc.text(coverIntro, m, cy + 35);

  if (preparedForText) {
    const boxY = 114;
    const boxW = rightPanelX - m * 2 - 4;
    doc.setFillColor(...CHARCOAL);
    doc.rect(m, boxY, boxW, 20, 'F');
    doc.setFillColor(...GOLD_BRIGHT);
    doc.rect(m, boxY, 1.5, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text('PREPARED EXCLUSIVELY FOR', m + 6, boxY + 6.8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...WHITE);
    const clientLine = doc.splitTextToSize(preparedForText, boxW - 12)[0] || preparedForText;
    doc.text(clientLine, m + 6, boxY + 14.5);
  }

  // Cover metadata footer (left side)
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.25);
  doc.line(m, slideH - 22, rightPanelX - m, slideH - 22);

  const metaCols = [
    { k: 'ISSUE DATE', v: issueDate },
    { k: 'SCOPE', v: `${chosenDivisions.length} Operating Vertical${chosenDivisions.length === 1 ? '' : 's'}` },
    { k: 'CURRENCY', v: `${currencyMeta.code} (${currencyMeta.shortLabel})` },
    { k: 'SLIDES', v: `${totalSlides} Widescreen` },
  ];
  const metaStep = (rightPanelX - m * 2) / metaCols.length;
  metaCols.forEach((mc, i) => {
    const x = m + i * metaStep;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.1);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text(mc.k, x, slideH - 15.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(228, 231, 237);
    doc.text(sanitizePdfText(mc.v), x, slideH - 10.6);
  });

  // =========================================================================
  // SLIDE 2: EXECUTIVE OVERVIEW & PRESENTATION AGENDA
  // =========================================================================
  doc.addPage([slideW, slideH], 'landscape');
  slideIdx += 1;
  await reportSlide(slideIdx);
  doc.setFillColor(...STONE_BG);
  doc.rect(0, 0, slideW, slideH, 'F');
  drawDeckChrome(doc, slideW, slideH, slideIdx, totalSlides, '01 · Executive Overview');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...GOLD);
  doc.text('EXECUTIVE OVERVIEW', m, 22);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(...OBSIDIAN);
  doc.text('One Enterprise Partner. Four Core Verticals.', m, 31);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE);
  const overviewCopy = doc.splitTextToSize(
    sanitizePdfText(
      'Headquartered in Bangalore Rural, India, with international operations in Dubai, UAE (Najmat Group LLC), Mahi Group delivers turnkey execution across certified manpower supply, verified Bangalore real estate, CBU & Indian executive vehicles, and temperature-controlled global produce trade.'
    ),
    172
  );
  doc.text(overviewCopy, m, 38.5);

  // 4-Column KPI Row
  const kpiY = 56;
  const kpiGap = 4.5;
  const leftAreaW = 172;
  const kpiW = (leftAreaW - kpiGap) / 2;
  const kpiH = 26;
  TRACK_RECORD_SUMMARY_STATS.slice(0, 4).forEach((stat, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const kx = m + col * (kpiW + kpiGap);
    const ky = kpiY + row * (kpiH + kpiGap);

    doc.setFillColor(...WHITE);
    doc.rect(kx, ky, kpiW, kpiH, 'F');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(kx, ky, kpiW, kpiH, 'S');
    doc.setFillColor(...GOLD);
    doc.rect(kx, ky, kpiW, 1.1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15.5);
    doc.setTextColor(...OBSIDIAN);
    doc.text(formatStatValue(stat.target, stat.prefix, stat.suffix), kx + 5, ky + 10.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...GOLD);
    doc.text(sanitizePdfText(stat.label), kx + 5, ky + 16.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.7);
    doc.setTextColor(...SLATE);
    const detailLine = doc.splitTextToSize(sanitizePdfText(stat.detail), kpiW - 10)[0] || '';
    doc.text(detailLine, kx + 5, ky + 21.8);
  });

  // Operating Pillars Strip below KPIs
  const pillarY = 116;
  doc.setFillColor(...OBSIDIAN);
  doc.rect(m, pillarY, leftAreaW, 33, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text('OPERATING ADVANTAGE & GOVERNANCE', m + 6, pillarY + 7.5);

  const pillars = [
    {
      title: 'Dual-Corridor Hubs',
      desc: 'Bangalore HQ (NH-44 / BLR Cargo) & Dubai Deira Metro Hub',
    },
    {
      title: '100% Statutory Audit',
      desc: 'ISO 9001:2015 QMS, PF/ESIC payroll, RERA & APEDA export compliance',
    },
    {
      title: 'Single-Point SLAs',
      desc: 'Dedicated division heads with direct WhatsApp, phone & live desk access',
    },
  ];
  const pColW = (leftAreaW - 18) / 3;
  pillars.forEach((p, idx) => {
    const px = m + 6 + idx * (pColW + 3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...WHITE);
    doc.text(p.title, px, pillarY + 14.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(196, 202, 212);
    const wrapped = doc.splitTextToSize(p.desc, pColW - 2);
    doc.text(wrapped.slice(0, 3), px, pillarY + 19.5);
  });

  // Right Column: Presentation Agenda Card
  const agendaX = m + leftAreaW + 9;
  const agendaW = slideW - agendaX - m;
  doc.setFillColor(...WHITE);
  doc.rect(agendaX, 20, agendaW, 129, 'F');
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.rect(agendaX, 20, agendaW, 129, 'S');
  doc.setFillColor(...OBSIDIAN);
  doc.rect(agendaX, 20, agendaW, 11.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text('PRESENTATION AGENDA', agendaX + 6, 27.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(210, 214, 222);
  doc.text(`${totalSlides} Slides`, agendaX + agendaW - 6, 27.2, { align: 'right' });

  const agendaRowH = Math.min(13.2, 110 / Math.max(1, outline.length));
  outline.forEach((item, idx) => {
    const ry = 36 + idx * agendaRowH;
    if (idx > 0) {
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.18);
      doc.line(agendaX + 6, ry - 2.6, agendaX + agendaW - 6, ry - 2.6);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...GOLD);
    doc.text(String(item.number).padStart(2, '0'), agendaX + 6, ry + 2.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...OBSIDIAN);
    const lbl = doc.splitTextToSize(sanitizePdfText(item.label), agendaW - 22)[0] || '';
    doc.text(lbl, agendaX + 15, ry + 2.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...MUTED);
    const det = doc.splitTextToSize(sanitizePdfText(item.detail), agendaW - 22)[0] || '';
    doc.text(det, agendaX + 15, ry + 6.4);
  });

  // =========================================================================
  // SLIDES 3..N: DEDICATED SERVICE DIVISION DEEP-DIVE SLIDES
  // =========================================================================
  for (const division of chosenDivisions) {
    doc.addPage([slideW, slideH], 'landscape');
    slideIdx += 1;
    await reportSlide(slideIdx);
    doc.setFillColor(...CREAM);
    doc.rect(0, 0, slideW, slideH, 'F');
    drawDeckChrome(
      doc,
      slideW,
      slideH,
      slideIdx,
      totalSlides,
      `Division ${division.index} · ${division.shortName}`
    );

    // Header band
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text(`DIVISION ${division.index}  |  ${sanitizePdfText(division.coverage).toUpperCase()}`, m, 21.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(19.5);
    doc.setTextColor(...OBSIDIAN);
    doc.text(sanitizePdfText(division.name), m, 30.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...SLATE);
    const headlineLine = doc.splitTextToSize(sanitizePdfText(division.headline), 182)[0] || '';
    doc.text(headlineLine, m, 36.2);

    // Right benchmark badge (architectural box)
    const bench = DIVISION_ESTIMATE_BENCHMARKS[division.id];
    if (bench) {
      const bx = slideW - m - 76;
      doc.setFillColor(...GOLD_SOFT);
      doc.rect(bx, 16.5, 76, 19.5, 'F');
      doc.setDrawColor(...GOLD_BRIGHT);
      doc.setLineWidth(0.3);
      doc.rect(bx, 16.5, 76, 19.5, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...GOLD);
      doc.text(`INDICATIVE RANGE (${options.currency})`, bx + 4, 22);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...OBSIDIAN);
      const rangeStr = sanitizePdfText(formatEstimateRange(bench, options.currency));
      doc.text(rangeStr, bx + 4, 28.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...SLATE);
      doc.text(UNIT_LABELS[bench.unitKey], bx + 4, 33);
    }

    // Left column: Photo + Summary + Capabilities + Guarantee
    const leftW = 96;
    const photoY = 41.5;
    const photoH = 54;
    const dImg = divImageMap.get(division.id);
    if (dImg) {
      doc.addImage(dImg, 'JPEG', m, photoY, leftW, photoH, undefined, 'FAST');
    } else {
      doc.setFillColor(...CHARCOAL);
      doc.rect(m, photoY, leftW, photoH, 'F');
    }
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(m, photoY, leftW, photoH, 'S');

    // Operational guarantee bar directly under photo
    doc.setFillColor(...EMERALD_SOFT);
    doc.rect(m, photoY + photoH + 2.5, leftW, 10, 'F');
    doc.setDrawColor(...EMERALD);
    doc.setLineWidth(0.25);
    doc.rect(m, photoY + photoH + 2.5, leftW, 10, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...EMERALD);
    const guarLine =
      doc.splitTextToSize(
        `GUARANTEE: ${sanitizePdfText(division.operationalGuarantee)}`,
        leftW - 7
      )[0] || '';
    doc.text(guarLine, m + 3.5, photoY + photoH + 8.7);

    // Core Capabilities list
    const capY = photoY + photoH + 18.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...GOLD);
    doc.text('CORE CAPABILITIES', m, capY);

    division.capabilities.slice(0, 4).forEach((cap, idx) => {
      const cyRow = capY + 6 + idx * 7.8;
      doc.setFillColor(...GOLD);
      doc.rect(m, cyRow - 2.3, 2, 2, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.4);
      doc.setTextColor(...OBSIDIAN);
      const lines = doc.splitTextToSize(sanitizePdfText(cap), leftW - 5);
      doc.text(lines[0] || '', m + 4, cyRow);
      if (lines[1]) {
        doc.setFontSize(6.6);
        doc.setTextColor(...SLATE);
        doc.text(lines[1], m + 4, cyRow + 3.2);
      }
    });

    // Right column: Division narrative + Service Offerings cards + Lead Contact bar
    const rightX = m + leftW + 8;
    const rightW = slideW - rightX - m;

    doc.setFillColor(...WHITE);
    doc.rect(rightX, photoY, rightW, 24, 'F');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(rightX, photoY, rightW, 24, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...GOLD);
    doc.text('EXECUTIVE MANDATE', rightX + 5, photoY + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.1);
    doc.setTextColor(...SLATE);
    const sumLines = doc.splitTextToSize(sanitizePdfText(division.summary), rightW - 10);
    doc.text(sumLines.slice(0, 3), rightX + 5, photoY + 11.8);

    // Service Offerings (commercial & residential)
    const offerings = DIVISION_SERVICE_OFFERINGS.filter((o) => o.division === division.id);
    const offY = photoY + 29;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...GOLD);
    doc.text('PRIMARY SERVICE LINES & DELIVERABLES', rightX, offY);

    const cardTop = offY + 3.5;
    const shownOfferings = offerings.slice(0, 2);
    const cardH = 56;
    const cardGap = 5;
    const cardW =
      shownOfferings.length === 2 ? (rightW - cardGap) / 2 : rightW;

    shownOfferings.forEach((off, idx) => {
      const ox = rightX + idx * (cardW + cardGap);
      doc.setFillColor(...WHITE);
      doc.rect(ox, cardTop, cardW, cardH, 'F');
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.25);
      doc.rect(ox, cardTop, cardW, cardH, 'S');
      doc.setFillColor(...OBSIDIAN);
      doc.rect(ox, cardTop, cardW, 1.3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...GOLD);
      doc.text(
        sanitizePdfText(`${off.referenceCode}  |  ${off.sector.toUpperCase()} SECTOR`),
        ox + 4.5,
        cardTop + 6.8
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.7);
      doc.setTextColor(...OBSIDIAN);
      const tLines = doc.splitTextToSize(sanitizePdfText(off.title), cardW - 9);
      doc.text(tLines.slice(0, 2), ox + 4.5, cardTop + 12.2);

      const afterTitleY = cardTop + 12.2 + Math.min(2, tLines.length) * 4.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.7);
      doc.setTextColor(...MUTED);
      const scopeLine = doc.splitTextToSize(sanitizePdfText(off.scope), cardW - 9)[0] || '';
      doc.text(scopeLine, ox + 4.5, afterTitleY + 0.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(...SLATE);
      const sLines = doc.splitTextToSize(sanitizePdfText(off.summary), cardW - 9);
      doc.text(sLines.slice(0, 3), ox + 4.5, afterTitleY + 6.2);

      // Deliverables
      const delBaseY = cardTop + cardH - 15.5;
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.18);
      doc.line(ox + 4.5, delBaseY - 3, ox + cardW - 4.5, delBaseY - 3);
      off.deliverables.slice(0, 2).forEach((del, di) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.4);
        doc.setTextColor(...EMERALD);
        doc.text('+', ox + 4.5, delBaseY + di * 5.3);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.4);
        doc.setTextColor(...OBSIDIAN);
        const dl = doc.splitTextToSize(sanitizePdfText(del), cardW - 13)[0] || '';
        doc.text(dl, ox + 8, delBaseY + di * 5.3);
      });

      if (off.packageEstimateInr) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.2);
        doc.setTextColor(...GOLD);
        const est = sanitizePdfText(formatEstimateRange(off.packageEstimateInr, options.currency));
        doc.text(`Est: ${est}`, ox + cardW - 4.5, cardTop + 6.8, { align: 'right' });
      }
    });

    // Direct Division Contact Footer Card
    const contactY = cardTop + cardH + 5;
    doc.setFillColor(...OBSIDIAN);
    doc.rect(rightX, contactY, rightW, 18, 'F');
    const primaryContact = division.contactPerson;
    const secondaryContact = division.additionalContacts?.[0];

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text('DIRECT DIVISION DESK', rightX + 5, contactY + 6);

    if (primaryContact) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...WHITE);
      doc.text(
        sanitizePdfText(`${primaryContact.name}  -  ${primaryContact.role}`),
        rightX + 5,
        contactY + 11.4
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(210, 214, 222);
      doc.text(
        sanitizePdfText(
          `${primaryContact.phoneDisplay ?? DIRECTOR_CONTACT.phoneDisplay}  |  ${primaryContact.email}`
        ),
        rightX + 5,
        contactY + 15.6
      );
    }

    if (secondaryContact) {
      const sx = rightX + rightW * 0.54;
      doc.setDrawColor(...BORDER_DARK);
      doc.setLineWidth(0.25);
      doc.line(sx - 4, contactY + 3.5, sx - 4, contactY + 14.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text('ADVISORY SUPPORT', sx, contactY + 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...WHITE);
      doc.text(
        sanitizePdfText(`${secondaryContact.name}  -  ${secondaryContact.role}`).slice(0, 44),
        sx,
        contactY + 11.4
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(210, 214, 222);
      doc.text(
        sanitizePdfText(`${secondaryContact.phoneDisplay ?? ''}  |  ${secondaryContact.email}`),
        sx,
        contactY + 15.6
      );
    }
  }

  // =========================================================================
  // OPTIONAL SLIDE: INDICATIVE PRICING & RETAINER MATRIX
  // =========================================================================
  if (options.includePricing) {
    doc.addPage([slideW, slideH], 'landscape');
    slideIdx += 1;
    await reportSlide(slideIdx);
    doc.setFillColor(...STONE_BG);
    doc.rect(0, 0, slideW, slideH, 'F');
    drawDeckChrome(
      doc,
      slideW,
      slideH,
      slideIdx,
      totalSlides,
      `Commercial Matrix · ${options.currency}`
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text(`INDICATIVE INVESTMENT & RETAINER SCHEDULE (${currencyMeta.code})`, m, 21.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...OBSIDIAN);
    doc.text('Commercial Benchmarks & Advisory Packages', m, 30);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...SLATE);
    doc.text(
      sanitizePdfText(
        `Displayed in ${currencyMeta.fullName} (${currencyMeta.code} - ${currencyMeta.rateLabel}). All figures are indicative planning ranges subject to formal SLA quotation.`
      ),
      m,
      36
    );

    // Table 1: Division Engagement Benchmarks
    const t1Y = 42;
    const fullW = slideW - m * 2;
    doc.setFillColor(...OBSIDIAN);
    doc.rect(m, t1Y, fullW, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text('DIVISION', m + 4, t1Y + 5.3);
    doc.text('PRIMARY COVERAGE', m + 64, t1Y + 5.3);
    doc.text('OPERATIONAL GUARANTEE', m + 132, t1Y + 5.3);
    doc.text(`INDICATIVE RANGE (${options.currency})`, m + fullW - 4, t1Y + 5.3, {
      align: 'right',
    });

    chosenDivisions.forEach((div, idx) => {
      const ry = t1Y + 8 + idx * 9.5;
      doc.setFillColor(...(idx % 2 === 0 ? WHITE : CREAM));
      doc.rect(m, ry, fullW, 9.5, 'F');
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.18);
      doc.rect(m, ry, fullW, 9.5, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(...OBSIDIAN);
      doc.text(`${div.index}  ${sanitizePdfText(div.name)}`, m + 4, ry + 6.1);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...SLATE);
      doc.text(sanitizePdfText(div.coverage).slice(0, 42), m + 64, ry + 6.1);
      doc.text(sanitizePdfText(div.operationalGuarantee).slice(0, 46), m + 132, ry + 6.1);

      const bench = DIVISION_ESTIMATE_BENCHMARKS[div.id];
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...GOLD);
      const val = bench
        ? `${sanitizePdfText(formatEstimateRange(bench, options.currency))} (${UNIT_LABELS[bench.unitKey]})`
        : 'Custom Quote';
      doc.text(val, m + fullW - 4, ry + 6.1, { align: 'right' });
    });

    // Table 2: Packaged Real Estate Advisory & Executive Vehicle Retainers
    const t2Y = t1Y + 8 + chosenDivisions.length * 9.5 + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...GOLD);
    doc.text('FEATURED ADVISORY & EXECUTIVE FLEET PACKAGES', m, t2Y - 2);

    const pkgs = ADVISORY_AND_RENTAL_PACKAGES.slice(0, 6);
    const pGap = 4;
    const pColW = (fullW - pGap * 2) / 3;
    const pRowH = Math.min(25, Math.max(20, (slideH - 16 - t2Y - pGap) / 2));

    pkgs.forEach((pkg, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const px = m + col * (pColW + pGap);
      const py = t2Y + row * (pRowH + pGap);

      doc.setFillColor(...WHITE);
      doc.rect(px, py, pColW, pRowH, 'F');
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.22);
      doc.rect(px, py, pColW, pRowH, 'S');
      doc.setFillColor(...GOLD_BRIGHT);
      doc.rect(px, py, 1.2, pRowH, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.9);
      doc.setTextColor(...GOLD);
      doc.text(
        sanitizePdfText(`${pkg.referenceCode}  |  ${pkg.tierLabel}`).slice(0, 44),
        px + 4.2,
        py + 5.2
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.7);
      doc.setTextColor(...OBSIDIAN);
      const pt = doc.splitTextToSize(sanitizePdfText(pkg.title), pColW - 8)[0] || '';
      doc.text(pt, px + 4.2, py + 10.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...SLATE);
      const ps = doc.splitTextToSize(sanitizePdfText(pkg.scopeSummary), pColW - 8)[0] || '';
      doc.text(ps, px + 4.2, py + 14.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...EMERALD);
      const pr = sanitizePdfText(formatEstimateRange(pkg.estimateRangeInr, options.currency));
      doc.text(
        `${pr}  |  ${UNIT_LABELS[pkg.estimateRangeInr.unitKey]}`,
        px + 4.2,
        py + pRowH - 3.4
      );
    });
  }

  // =========================================================================
  // OPTIONAL SLIDE: ISO 9001:2015 GOVERNANCE & TRACK RECORD
  // =========================================================================
  if (options.includeGovernance) {
    doc.addPage([slideW, slideH], 'landscape');
    slideIdx += 1;
    await reportSlide(slideIdx);
    doc.setFillColor(...CREAM);
    doc.rect(0, 0, slideW, slideH, 'F');
    drawDeckChrome(
      doc,
      slideW,
      slideH,
      slideIdx,
      totalSlides,
      'Governance · ISO 9001:2015 & Track Record'
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text('CERTIFIED QUALITY & DELIVERED OUTCOMES', m, 21.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...OBSIDIAN);
    doc.text('ISO 9001:2015 Credentials & Case Study Track Record', m, 30);

    const fullW = slideW - m * 2;
    const certW = (fullW - 6) / 2;
    const certY = 36;
    const certH = 38;

    const certs = [
      {
        title: `${ISO_CERTIFICATE_DATA.organization} - ${ISO_CERTIFICATE_DATA.standard}`,
        subtitle: ISO_CERTIFICATE_DATA.systemName,
        certNo: ISO_CERTIFICATE_DATA.certificateNumber,
        validity: `${ISO_CERTIFICATE_DATA.issueDate} to ${ISO_CERTIFICATE_DATA.validUntil}`,
        scope: ISO_CERTIFICATE_DATA.scope,
      },
      {
        title: `${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.organization} - ${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.standard}`,
        subtitle: MAHI_EXPORTS_ISO_CERTIFICATE_DATA.systemName,
        certNo: MAHI_EXPORTS_ISO_CERTIFICATE_DATA.certificateNumber,
        validity: `${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.issueDate} to ${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.validUntil}`,
        scope: MAHI_EXPORTS_ISO_CERTIFICATE_DATA.scope,
      },
    ];

    certs.forEach((c, idx) => {
      const cx = m + idx * (certW + 6);
      doc.setFillColor(...OBSIDIAN);
      doc.rect(cx, certY, certW, certH, 'F');
      doc.setDrawColor(...GOLD_BRIGHT);
      doc.setLineWidth(0.45);
      doc.rect(cx, certY, certW, certH, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(`VERIFIED CERTIFICATE  |  ${c.certNo}`, cx + 5.5, certY + 7);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...WHITE);
      doc.text(sanitizePdfText(c.title), cx + 5.5, certY + 13.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(200, 206, 216);
      doc.text(sanitizePdfText(`${c.subtitle}  |  Valid: ${c.validity}`), cx + 5.5, certY + 18.8);

      doc.setFontSize(6.6);
      doc.setTextColor(178, 184, 196);
      const scLines = doc.splitTextToSize(sanitizePdfText(c.scope), certW - 11);
      doc.text(scLines.slice(0, 3), cx + 5.5, certY + 24.4);
    });

    // Case Studies (up to 4 cards across)
    const csY = certY + certH + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...GOLD);
    doc.text('VERIFIED CLIENT CASE STUDIES', m, csY - 2.5);

    const studies = TRACK_RECORD_STUDIES.slice(0, 4);
    const csGap = 4.5;
    const csW = (fullW - csGap * (studies.length - 1)) / studies.length;
    const csH = 66;

    studies.forEach((st, idx) => {
      const sx = m + idx * (csW + csGap);
      doc.setFillColor(...WHITE);
      doc.rect(sx, csY, csW, csH, 'F');
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.24);
      doc.rect(sx, csY, csW, csH, 'S');
      doc.setFillColor(...GOLD);
      doc.rect(sx, csY, csW, 1.3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...GOLD);
      doc.text(sanitizePdfText(st.divisionLabel).toUpperCase(), sx + 4, csY + 6.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(...OBSIDIAN);
      doc.text(sanitizePdfText(st.metricValue), sx + 4, csY + 14.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...EMERALD);
      doc.text(sanitizePdfText(st.metricUnit).slice(0, 34), sx + 4, csY + 19.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...OBSIDIAN);
      const titleLines = doc.splitTextToSize(sanitizePdfText(st.title), csW - 8);
      doc.text(titleLines.slice(0, 2), sx + 4, csY + 26.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.3);
      doc.setTextColor(...SLATE);
      const outLines = doc.splitTextToSize(sanitizePdfText(st.outcome), csW - 8);
      doc.text(outLines.slice(0, 4), sx + 4, csY + 35.8);

      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.18);
      doc.line(sx + 4, csY + csH - 13, sx + csW - 4, csY + csH - 13);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.1);
      doc.setTextColor(...OBSIDIAN);
      doc.text(sanitizePdfText(st.authorName), sx + 4, csY + csH - 8.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.7);
      doc.setTextColor(...MUTED);
      doc.text(sanitizePdfText(`${st.authorOrg} | ${st.timeframe}`).slice(0, 38), sx + 4, csY + csH - 4.2);
    });
  }

  // =========================================================================
  // OPTIONAL SLIDE: EXECUTIVE CONTACTS, GLOBAL HUBS & NEXT STEPS
  // =========================================================================
  if (options.includeContacts) {
    doc.addPage([slideW, slideH], 'landscape');
    slideIdx += 1;
    await reportSlide(slideIdx);
    doc.setFillColor(...OBSIDIAN);
    doc.rect(0, 0, slideW, slideH, 'F');
    drawDeckChrome(
      doc,
      slideW,
      slideH,
      slideIdx,
      totalSlides,
      'Executive Directory & Next Steps',
      true
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text('NEXT STEPS & GLOBAL CONTACT DIRECTORY', m, 21.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18.5);
    doc.setTextColor(...WHITE);
    doc.text('Engage Our Division Leadership Directly', m, 30);

    // 4-Step Engagement Flow Strip
    const fullW = slideW - m * 2;
    const stepY = 36;
    const stepGap = 4;
    const stepW = (fullW - stepGap * 3) / 4;
    const steps = [
      { n: '01', t: 'Scope Briefing', d: 'Share requirement brief via desk, call, or WhatsApp' },
      { n: '02', t: 'Due Diligence', d: 'Site, title, trade-test, or cold-chain specification audit' },
      { n: '03', t: 'Commercial SLA', d: 'Formal fixed timeline, statutory terms & quotation' },
      { n: '04', t: 'Mobilization', d: 'Supervised execution & single-point account reporting' },
    ];
    steps.forEach((s, idx) => {
      const sx = m + idx * (stepW + stepGap);
      doc.setFillColor(...CHARCOAL);
      doc.rect(sx, stepY, stepW, 18.5, 'F');
      doc.setDrawColor(...BORDER_DARK);
      doc.setLineWidth(0.25);
      doc.rect(sx, stepY, stepW, 18.5, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(s.n, sx + 4.5, stepY + 7.2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...WHITE);
      doc.text(s.t, sx + 12, stepY + 7.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.3);
      doc.setTextColor(192, 198, 208);
      const sl = doc.splitTextToSize(s.d, stepW - 9);
      doc.text(sl.slice(0, 2), sx + 4.5, stepY + 12.2);
    });

    // Global Hub Cards (Left Column)
    const hubW = 86;
    const hubY = 61;
    const hubs = [
      {
        tag: 'INDIA HEADQUARTERS',
        title: 'Mahi Enterprises (Mahi Group)',
        l1: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
        l2: `GSTIN: ${OFFICE_LOCATION.gstNumber}`,
        l3: OFFICE_LOCATION.hours,
        l4: `${DIRECTOR_CONTACT.phoneDisplay}  |  ${DIRECTOR_CONTACT.email}`,
      },
      {
        tag: 'UAE REGIONAL OFFICE',
        title: `${DUBAI_OFFICE_CONTACT.company} (Dubai)`,
        l1: `${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.poBox}`,
        l2: DUBAI_OFFICE_CONTACT.cityCountry,
        l3: `Lead: ${DUBAI_OFFICE_CONTACT.contactName}`,
        l4: `${DUBAI_OFFICE_CONTACT.phoneDisplay}  |  ${DUBAI_OFFICE_CONTACT.email}`,
      },
    ];

    hubs.forEach((h, idx) => {
      const hy = hubY + idx * 45;
      doc.setFillColor(...CHARCOAL);
      doc.rect(m, hy, hubW, 40.5, 'F');
      doc.setDrawColor(...GOLD_BRIGHT);
      doc.setLineWidth(0.35);
      doc.rect(m, hy, hubW, 40.5, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.1);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(h.tag, m + 5, hy + 7);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(...WHITE);
      doc.text(sanitizePdfText(h.title), m + 5, hy + 13.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(206, 211, 220);
      const aLines = doc.splitTextToSize(sanitizePdfText(h.l1), hubW - 10);
      doc.text(aLines.slice(0, 2), m + 5, hy + 19.2);
      doc.text(sanitizePdfText(h.l2), m + 5, hy + 27);
      doc.text(sanitizePdfText(h.l3), m + 5, hy + 31.6);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(sanitizePdfText(h.l4), m + 5, hy + 36.8);
    });

    // Right Column: Executive Directory Table (2x4 Grid)
    const dirX = m + hubW + 7;
    const dirW = slideW - dirX - m;
    const entries = getContactDirectoryEntries();
    const dGap = 3.5;
    const dColW = (dirW - dGap) / 2;
    const dRowH = 19.2;

    entries.forEach((entry, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const dx = dirX + col * (dColW + dGap);
      const dy = hubY + row * (dRowH + dGap);

      doc.setFillColor(26, 30, 36);
      doc.rect(dx, dy, dColW, dRowH, 'F');
      doc.setDrawColor(...BORDER_DARK);
      doc.setLineWidth(0.22);
      doc.rect(dx, dy, dColW, dRowH, 'S');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...WHITE);
      doc.text(sanitizePdfText(entry.name), dx + 4.2, dy + 6.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(sanitizePdfText(entry.role).slice(0, 42), dx + 4.2, dy + 10.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.4);
      doc.setTextColor(200, 206, 216);
      doc.text(sanitizePdfText(`${entry.phone}  |  ${entry.email}`), dx + 4.2, dy + 15.6);
    });
  }

  return doc;
}

async function generatePortraitBrief(
  options: ServicesSummaryPdfOptions,
  chosenDivisions: DivisionInfo[],
  outline: ServicesPdfOutlineItem[],
  issueDate: string,
  onProgress?: (progress: ServicesPdfProgress) => void
): Promise<jsPDF> {
  const pageW = 210;
  const pageH = 297; // A4 portrait executive dossier
  const m = 14;
  const fullW = pageW - m * 2;
  const totalPages = outline.length;

  const reportPage = async (num: number) => {
    if (!onProgress) return;
    const item = outline[num - 1];
    const ratio = totalPages > 0 ? num / totalPages : 1;
    onProgress({
      stage: 'rendering',
      currentPage: num,
      totalPages,
      percent: Math.min(89, Math.round(30 + ratio * 58)),
      activeLabel: item?.label ?? `Page ${num}`,
      activeDetail: item?.detail,
      activeKind: item?.kind,
    });
    await yieldToBrowser(75);
  };

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const assetTasks: Array<() => Promise<string | null>> = [
    () => loadCroppedJpeg(MAHI_LOGO_PATH, 1, 220, 0),
    () => loadCroppedJpeg(COVER_SKYLINE_PATH, fullW / 44, 920, 0.35),
    ...chosenDivisions.map((d) => () => loadCroppedJpeg(d.image, 62 / 36, 720, 0)),
  ];
  const assetsTotal = assetTasks.length;
  let assetsLoaded = 0;

  if (onProgress) {
    onProgress({
      stage: 'assets',
      currentPage: 0,
      totalPages,
      percent: 8,
      activeLabel: outline[0]?.label ?? 'Executive Cover',
      activeDetail: outline[0]?.detail,
      activeKind: 'cover',
      assetsLoaded: 0,
      assetsTotal,
    });
    await yieldToBrowser(60);
  }

  const loadedAssets = await Promise.all(
    assetTasks.map(async (run) => {
      const res = await run();
      assetsLoaded += 1;
      if (onProgress) {
        onProgress({
          stage: 'assets',
          currentPage: 0,
          totalPages,
          percent: Math.round(8 + (assetsLoaded / assetsTotal) * 20),
          activeLabel: outline[0]?.label ?? 'Executive Cover',
          activeDetail: outline[0]?.detail,
          activeKind: 'cover',
          assetsLoaded,
          assetsTotal,
        });
      }
      return res;
    })
  );
  const [logoImg, coverImg, ...divisionImgs] = loadedAssets;

  const divImageMap = new Map<DivisionId, string | null>();
  chosenDivisions.forEach((d, idx) => {
    divImageMap.set(d.id, divisionImgs[idx] ?? null);
  });

  const subtitleText = sanitizePdfText(
    options.presentationSubtitle?.trim() || 'Corporate Capability & Services Brief'
  );
  const preparedForText = sanitizePdfText(options.preparedFor?.trim() || '');
  const currencyMeta = CURRENCY_META[options.currency];

  let pageNum = 1;

  // =========================================================================
  // PAGE 1: EXECUTIVE COVER & OVERVIEW
  // =========================================================================
  await reportPage(pageNum);
  doc.setFillColor(...STONE_BG);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Top obsidian masthead
  const mastH = preparedForText ? 104 : 88;
  doc.setFillColor(...OBSIDIAN);
  doc.rect(0, 0, pageW, mastH, 'F');
  doc.setFillColor(...GOLD_BRIGHT);
  doc.rect(0, 0, pageW, 2.5, 'F');

  if (logoImg) {
    doc.addImage(logoImg, 'JPEG', m, 13, 13, 13, undefined, 'FAST');
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.setLineWidth(0.3);
    doc.rect(m, 13, 13, 13, 'S');
  }
  const bx = logoImg ? m + 17 : m;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...WHITE);
  doc.text('MAHI GROUP', bx, 18.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text('MAHI ENTERPRISES (INDIA)  |  NAJMAT GROUP LLC (DUBAI)', bx, 22.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(196, 202, 212);
  doc.text(sanitizePdfText(issueDate), pageW - m, 18.2, { align: 'right' });
  doc.text(sanitizePdfText(WEBSITE_DOMAIN), pageW - m, 22.8, { align: 'right' });

  doc.setDrawColor(...GOLD_BRIGHT);
  doc.setLineWidth(0.6);
  doc.line(m, 34, m + 20, 34);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text(subtitleText.toUpperCase(), m, 41);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(23.5);
  doc.setTextColor(...WHITE);
  doc.text('Summary of Enterprise Services', m, 52.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(210, 214, 222);
  const introWrap = doc.splitTextToSize(
    sanitizePdfText(
      `Integrated corporate execution across ${chosenDivisions
        .map((d) => d.shortName)
        .join(', ')} — operating under ISO 9001:2015 governance across Bangalore (India) and Dubai (UAE).`
    ),
    fullW
  );
  doc.text(introWrap.slice(0, 2), m, 61);

  if (preparedForText) {
    doc.setFillColor(...CHARCOAL);
    doc.rect(m, 76, fullW, 18, 'F');
    doc.setFillColor(...GOLD_BRIGHT);
    doc.rect(m, 76, 1.5, 18, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text('PREPARED FOR', m + 5.5, 82.2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...WHITE);
    doc.text(preparedForText.slice(0, 62), m + 5.5, 89.6);
  }

  let y = mastH + 8;
  if (coverImg) {
    doc.addImage(coverImg, 'JPEG', m, y, fullW, 44, undefined, 'FAST');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.rect(m, y, fullW, 44, 'S');
    y += 51;
  }

  // 4-Column KPI Strip
  const kGap = 3.5;
  const kW = (fullW - kGap * 3) / 4;
  TRACK_RECORD_SUMMARY_STATS.slice(0, 4).forEach((stat, idx) => {
    const kx = m + idx * (kW + kGap);
    doc.setFillColor(...WHITE);
    doc.rect(kx, y, kW, 24, 'F');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.24);
    doc.rect(kx, y, kW, 24, 'S');
    doc.setFillColor(...GOLD);
    doc.rect(kx, y, kW, 1.1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...OBSIDIAN);
    doc.text(formatStatValue(stat.target, stat.prefix, stat.suffix), kx + 3.5, y + 10);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...GOLD);
    const lbl = doc.splitTextToSize(sanitizePdfText(stat.label), kW - 7);
    doc.text(lbl.slice(0, 2), kx + 3.5, y + 15.2);
  });
  y += 32;

  // Document Contents Index
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...GOLD);
  doc.text('CONTENTS & BRIEFING STRUCTURE', m, y);
  y += 4;

  outline.forEach((item, idx) => {
    const ry = y + idx * 10.2;
    doc.setFillColor(...(idx % 2 === 0 ? WHITE : CREAM));
    doc.rect(m, ry, fullW, 9.6, 'F');
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.18);
    doc.rect(m, ry, fullW, 9.6, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...GOLD);
    doc.text(String(item.number).padStart(2, '0'), m + 4, ry + 6.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...OBSIDIAN);
    doc.text(sanitizePdfText(item.label), m + 13, ry + 6.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...MUTED);
    doc.text(sanitizePdfText(item.detail).slice(0, 52), pageW - m - 16, ry + 6.2, {
      align: 'right',
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...OBSIDIAN);
    doc.text(`P.${item.number}`, pageW - m - 4, ry + 6.2, { align: 'right' });
  });

  // Footer note on Page 1
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(m, pageH - 12, pageW - m, pageH - 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...MUTED);
  doc.text(
    sanitizePdfText(
      `ISO 9001:2015 (${ISO_CERTIFICATE_DATA.certificateNumber})  |  GSTIN ${OFFICE_LOCATION.gstNumber}  |  Currency: ${currencyMeta.code}`
    ),
    m,
    pageH - 7.3
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...OBSIDIAN);
  doc.text(`Page 1 of ${totalPages}`, pageW - m, pageH - 7.3, { align: 'right' });

  // =========================================================================
  // DIVISION PAGES (2 Divisions per portrait A4 page)
  // =========================================================================
  for (let i = 0; i < chosenDivisions.length; i += 2) {
    const pair = chosenDivisions.slice(i, i + 2);
    doc.addPage('a4', 'portrait');
    pageNum += 1;
    await reportPage(pageNum);
    doc.setFillColor(...STONE_BG);
    doc.rect(0, 0, pageW, pageH, 'F');
    drawBriefChrome(
      doc,
      pageW,
      pageH,
      pageNum,
      totalPages,
      pair.map((p) => p.shortName).join(' & ')
    );

    pair.forEach((div, slotIdx) => {
      const topY = slotIdx === 0 ? 19 : 151;
      const boxH = 126;

      doc.setFillColor(...WHITE);
      doc.rect(m, topY, fullW, boxH, 'F');
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.28);
      doc.rect(m, topY, fullW, boxH, 'S');
      doc.setFillColor(...OBSIDIAN);
      doc.rect(m, topY, fullW, 1.8, 'F');

      // Image thumbnail on top-right
      const imgW = 62;
      const imgH = 36;
      const dImg = divImageMap.get(div.id);
      if (dImg) {
        doc.addImage(dImg, 'JPEG', m + fullW - imgW - 5, topY + 6, imgW, imgH, undefined, 'FAST');
        doc.setDrawColor(...BORDER);
        doc.rect(m + fullW - imgW - 5, topY + 6, imgW, imgH, 'S');
      }

      const textW = fullW - imgW - 15;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...GOLD);
      doc.text(
        sanitizePdfText(`DIVISION ${div.index}  |  ${div.coverage}`).toUpperCase(),
        m + 5.5,
        topY + 10.5
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14.5);
      doc.setTextColor(...OBSIDIAN);
      doc.text(sanitizePdfText(div.name), m + 5.5, topY + 17.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(...SLATE);
      const sumWrap = doc.splitTextToSize(sanitizePdfText(div.summary), textW);
      doc.text(sumWrap.slice(0, 4), m + 5.5, topY + 23.2);

      // Capabilities row (2x2 grid)
      const capTop = topY + 46.5;
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.18);
      doc.line(m + 5.5, capTop - 2.2, m + fullW - 5.5, capTop - 2.2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...GOLD);
      doc.text('KEY CAPABILITIES', m + 5.5, capTop + 2.2);

      const halfW = (fullW - 15) / 2;
      div.capabilities.slice(0, 4).forEach((cap, ci) => {
        const cx = m + 5.5 + (ci % 2) * (halfW + 4);
        const cyRow = capTop + 7.2 + Math.floor(ci / 2) * 6.2;
        doc.setFillColor(...GOLD);
        doc.rect(cx, cyRow - 2, 1.6, 1.6, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(...OBSIDIAN);
        const cl = doc.splitTextToSize(sanitizePdfText(cap), halfW - 4)[0] || '';
        doc.text(cl, cx + 3.2, cyRow);
      });

      // Offerings (Commercial & Residential)
      const offTop = capTop + 21;
      const offs = DIVISION_SERVICE_OFFERINGS.filter((o) => o.division === div.id).slice(0, 2);
      offs.forEach((off, oi) => {
        const ox = m + 5.5 + oi * (halfW + 4);
        doc.setFillColor(...CREAM);
        doc.rect(ox, offTop, halfW, 38, 'F');
        doc.setDrawColor(...BORDER);
        doc.setLineWidth(0.2);
        doc.rect(ox, offTop, halfW, 38, 'S');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.setTextColor(...GOLD);
        doc.text(
          sanitizePdfText(`${off.referenceCode} | ${off.sector.toUpperCase()}`),
          ox + 3.5,
          offTop + 5.2
        );
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...OBSIDIAN);
        const ot = doc.splitTextToSize(sanitizePdfText(off.title), halfW - 7);
        doc.text(ot.slice(0, 2), ox + 3.5, offTop + 9.8);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.1);
        doc.setTextColor(...SLATE);
        const os = doc.splitTextToSize(sanitizePdfText(off.summary), halfW - 7);
        doc.text(os.slice(0, 2), ox + 3.5, offTop + 18.5);
        off.deliverables.slice(0, 2).forEach((d, di) => {
          doc.setFontSize(5.8);
          doc.setTextColor(...EMERALD);
          doc.text('+', ox + 3.5, offTop + 28.5 + di * 4.4);
          doc.setTextColor(...OBSIDIAN);
          const dl = doc.splitTextToSize(sanitizePdfText(d), halfW - 10)[0] || '';
          doc.text(dl, ox + 6.5, offTop + 28.5 + di * 4.4);
        });
      });

      // Bottom guarantee & direct contact strip inside card
      const footY = topY + boxH - 13.5;
      doc.setFillColor(...OBSIDIAN);
      doc.rect(m, footY, fullW, 13.5, 'F');
      const lead = div.contactPerson;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(
        sanitizePdfText(`GUARANTEE: ${div.operationalGuarantee}`).slice(0, 56),
        m + 5.5,
        footY + 5.5
      );
      const bench = DIVISION_ESTIMATE_BENCHMARKS[div.id];
      if (bench) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.1);
        doc.setTextColor(210, 214, 222);
        doc.text(
          sanitizePdfText(
            `Indicative: ${formatEstimateRange(bench, options.currency)} (${UNIT_LABELS[bench.unitKey]})`
          ),
          m + 5.5,
          footY + 10.3
        );
      }
      if (lead) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.7);
        doc.setTextColor(...WHITE);
        doc.text(
          sanitizePdfText(`${lead.name} (${lead.role})`),
          m + fullW - 5.5,
          footY + 5.5,
          { align: 'right' }
        );
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.2);
        doc.setTextColor(...GOLD_BRIGHT);
        doc.text(
          sanitizePdfText(`${lead.phoneDisplay ?? DIRECTOR_CONTACT.phoneDisplay} | ${lead.email}`),
          m + fullW - 5.5,
          footY + 10.3,
          { align: 'right' }
        );
      }
    });
  }

  // =========================================================================
  // OPTIONAL PAGE: PRICING SCHEDULE
  // =========================================================================
  if (options.includePricing) {
    doc.addPage('a4', 'portrait');
    pageNum += 1;
    await reportPage(pageNum);
    doc.setFillColor(...STONE_BG);
    doc.rect(0, 0, pageW, pageH, 'F');
    drawBriefChrome(doc, pageW, pageH, pageNum, totalPages, `Indicative Rates · ${options.currency}`);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text(`INDICATIVE COMMERCIAL SCHEDULE (${currencyMeta.code})`, m, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...OBSIDIAN);
    doc.text('Division Benchmarks & Advisory Packages', m, 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...SLATE);
    doc.text(
      sanitizePdfText(
        `Converted using ${currencyMeta.fullName} (${currencyMeta.rateLabel}). Figures are indicative planning ranges subject to formal proposal.`
      ),
      m,
      36.2
    );

    let py = 44;
    doc.setFillColor(...OBSIDIAN);
    doc.rect(m, py, fullW, 8.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text('OPERATING DIVISION', m + 4, py + 5.6);
    doc.text('UNIT BASIS', m + 88, py + 5.6);
    doc.text(`ESTIMATE RANGE (${options.currency})`, m + fullW - 4, py + 5.6, { align: 'right' });
    py += 8.5;

    chosenDivisions.forEach((div, idx) => {
      const bench = DIVISION_ESTIMATE_BENCHMARKS[div.id];
      doc.setFillColor(...(idx % 2 === 0 ? WHITE : CREAM));
      doc.rect(m, py, fullW, 11.5, 'F');
      doc.setDrawColor(...BORDER);
      doc.rect(m, py, fullW, 11.5, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...OBSIDIAN);
      doc.text(`${div.index}  ${sanitizePdfText(div.name)}`, m + 4, py + 7.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...SLATE);
      doc.text(bench ? UNIT_LABELS[bench.unitKey] : 'custom quotation', m + 88, py + 7.2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...GOLD);
      doc.text(
        bench ? sanitizePdfText(formatEstimateRange(bench, options.currency)) : 'On Request',
        m + fullW - 4,
        py + 7.2,
        { align: 'right' }
      );
      py += 11.5;
    });

    py += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text('STRUCTURED REAL ESTATE ADVISORY & EXECUTIVE FLEET RETAINERS', m, py);
    py += 4;

    ADVISORY_AND_RENTAL_PACKAGES.slice(0, 6).forEach((pkg) => {
      doc.setFillColor(...WHITE);
      doc.rect(m, py, fullW, 25, 'F');
      doc.setDrawColor(...BORDER);
      doc.rect(m, py, fullW, 25, 'S');
      doc.setFillColor(...GOLD_BRIGHT);
      doc.rect(m, py, 1.4, 25, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.1);
      doc.setTextColor(...GOLD);
      doc.text(sanitizePdfText(`${pkg.referenceCode}  |  ${pkg.tierLabel}`), m + 5, py + 6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...OBSIDIAN);
      doc.text(sanitizePdfText(pkg.title), m + 5, py + 11.8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(...SLATE);
      const sw = doc.splitTextToSize(sanitizePdfText(pkg.scopeSummary), fullW - 58);
      doc.text(sw.slice(0, 2), m + 5, py + 16.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(...EMERALD);
      doc.text(
        sanitizePdfText(formatEstimateRange(pkg.estimateRangeInr, options.currency)),
        m + fullW - 5,
        py + 12.2,
        { align: 'right' }
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.1);
      doc.setTextColor(...MUTED);
      doc.text(UNIT_LABELS[pkg.estimateRangeInr.unitKey], m + fullW - 5, py + 16.8, {
        align: 'right',
      });
      py += 28;
    });
  }

  // =========================================================================
  // OPTIONAL PAGE: GOVERNANCE & TRACK RECORD
  // =========================================================================
  if (options.includeGovernance) {
    doc.addPage('a4', 'portrait');
    pageNum += 1;
    await reportPage(pageNum);
    doc.setFillColor(...STONE_BG);
    doc.rect(0, 0, pageW, pageH, 'F');
    drawBriefChrome(doc, pageW, pageH, pageNum, totalPages, 'ISO 9001:2015 & Track Record');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text('QUALITY CREDENTIALS & PROVEN DELIVERY', m, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...OBSIDIAN);
    doc.text('ISO 9001:2015 Certifications & Case Studies', m, 30);

    let gy = 38;
    const certs = [ISO_CERTIFICATE_DATA, MAHI_EXPORTS_ISO_CERTIFICATE_DATA];
    certs.forEach((c) => {
      doc.setFillColor(...OBSIDIAN);
      doc.rect(m, gy, fullW, 33, 'F');
      doc.setDrawColor(...GOLD_BRIGHT);
      doc.setLineWidth(0.4);
      doc.rect(m, gy, fullW, 33, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(`CERTIFICATE NO: ${c.certificateNumber}  |  VALID UNTIL ${c.validUntil.toUpperCase()}`, m + 5.5, gy + 7);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...WHITE);
      doc.text(sanitizePdfText(`${c.organization} - ${c.standard} (${c.systemName})`), m + 5.5, gy + 13.8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(200, 206, 216);
      const sl = doc.splitTextToSize(sanitizePdfText(c.scope), fullW - 11);
      doc.text(sl.slice(0, 3), m + 5.5, gy + 20);
      gy += 37.5;
    });

    gy += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text('SELECTED CLIENT ENGAGEMENT OUTCOMES', m, gy);
    gy += 4.5;

    TRACK_RECORD_STUDIES.slice(0, 4).forEach((st) => {
      doc.setFillColor(...WHITE);
      doc.rect(m, gy, fullW, 35.5, 'F');
      doc.setDrawColor(...BORDER);
      doc.rect(m, gy, fullW, 35.5, 'S');
      doc.setFillColor(...GOLD);
      doc.rect(m, gy, 1.4, 35.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(...GOLD);
      doc.text(
        sanitizePdfText(`${st.divisionLabel.toUpperCase()}  |  ${st.timeframe.toUpperCase()}`),
        m + 5,
        gy + 6
      );

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(...OBSIDIAN);
      const tl = doc.splitTextToSize(sanitizePdfText(st.title), fullW - 46);
      doc.text(tl[0] || '', m + 5, gy + 11.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...SLATE);
      const ol = doc.splitTextToSize(sanitizePdfText(st.outcome), fullW - 46);
      doc.text(ol.slice(0, 2), m + 5, gy + 17.2);

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.2);
      doc.setTextColor(...MUTED);
      doc.text(
        sanitizePdfText(`"${st.quote.slice(0, 96)}..." - ${st.authorName}, ${st.authorOrg}`),
        m + 5,
        gy + 29.8
      );

      // Right metric block
      doc.setFillColor(...EMERALD_SOFT);
      doc.rect(m + fullW - 38, gy + 5, 33, 25, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...EMERALD);
      doc.text(sanitizePdfText(st.metricValue), m + fullW - 21.5, gy + 15.8, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);
      doc.setTextColor(...OBSIDIAN);
      const mu = doc.splitTextToSize(sanitizePdfText(st.metricUnit), 29);
      doc.text(mu.slice(0, 2), m + fullW - 21.5, gy + 21, { align: 'center' });

      gy += 39;
    });
  }

  // =========================================================================
  // OPTIONAL PAGE: EXECUTIVE CONTACTS & GLOBAL HUBS
  // =========================================================================
  if (options.includeContacts) {
    doc.addPage('a4', 'portrait');
    pageNum += 1;
    await reportPage(pageNum);
    doc.setFillColor(...STONE_BG);
    doc.rect(0, 0, pageW, pageH, 'F');
    drawBriefChrome(doc, pageW, pageH, pageNum, totalPages, 'Leadership & Global Offices');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...GOLD);
    doc.text('EXECUTIVE DIRECTORY & GLOBAL HUBS', m, 22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...OBSIDIAN);
    doc.text('Direct Division Contacts & Office Locations', m, 30);

    const entries = getContactDirectoryEntries();
    let cy = 38;
    const halfW = (fullW - 4) / 2;
    entries.forEach((entry, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ex = m + col * (halfW + 4);
      const ey = cy + row * 28;
      doc.setFillColor(...WHITE);
      doc.rect(ex, ey, halfW, 24.5, 'F');
      doc.setDrawColor(...BORDER);
      doc.rect(ex, ey, halfW, 24.5, 'S');
      doc.setFillColor(...GOLD);
      doc.rect(ex, ey, halfW, 1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(...OBSIDIAN);
      doc.text(sanitizePdfText(entry.name), ex + 4.5, ey + 7.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...GOLD);
      doc.text(sanitizePdfText(entry.role), ex + 4.5, ey + 12.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(...SLATE);
      doc.text(sanitizePdfText(`${entry.phone}  |  ${entry.email}`), ex + 4.5, ey + 17.4);
      doc.setFontSize(6);
      doc.setTextColor(...MUTED);
      doc.text(sanitizePdfText(entry.hub), ex + 4.5, ey + 21.5);
    });

    cy += Math.ceil(entries.length / 2) * 28 + 10;

    // Office Hub Cards
    const hubs = [
      {
        tag: 'INDIA HEADQUARTERS',
        title: 'Mahi Enterprises (Mahi Group)',
        lines: [
          `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
          `GSTIN: ${OFFICE_LOCATION.gstNumber}  |  ${OFFICE_LOCATION.hours}`,
          `Phone: ${DIRECTOR_CONTACT.phoneDisplay}  |  Email: ${DIRECTOR_CONTACT.email}`,
        ],
      },
      {
        tag: 'DUBAI REGIONAL OFFICE (UAE)',
        title: `${DUBAI_OFFICE_CONTACT.company} - ${DUBAI_OFFICE_CONTACT.cityCountry}`,
        lines: [
          `${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.poBox}`,
          `Director: ${DUBAI_OFFICE_CONTACT.contactName} (${DUBAI_OFFICE_CONTACT.deskRole})`,
          `Phone: ${DUBAI_OFFICE_CONTACT.phoneDisplay}  |  Email: ${DUBAI_OFFICE_CONTACT.email}`,
        ],
      },
    ];

    hubs.forEach((h) => {
      doc.setFillColor(...OBSIDIAN);
      doc.rect(m, cy, fullW, 31, 'F');
      doc.setDrawColor(...GOLD_BRIGHT);
      doc.setLineWidth(0.35);
      doc.rect(m, cy, fullW, 31, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(...GOLD_BRIGHT);
      doc.text(h.tag, m + 5.5, cy + 7.2);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...WHITE);
      doc.text(sanitizePdfText(h.title), m + 5.5, cy + 13.6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.1);
      doc.setTextColor(210, 214, 222);
      h.lines.forEach((ln, li) => {
        doc.text(sanitizePdfText(ln), m + 5.5, cy + 19.2 + li * 4.5);
      });
      cy += 36;
    });

    // Global Export Contact Note
    doc.setFillColor(...GOLD_SOFT);
    doc.rect(m, cy + 2, fullW, 18, 'F');
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.rect(m, cy + 2, fullW, 18, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...GOLD);
    doc.text('DIRECT INTERNATIONAL TRADE & OFFICIAL PORTAL', m + 5.5, cy + 9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(...OBSIDIAN);
    doc.text(
      sanitizePdfText(
        `Web: ${WEBSITE_DOMAIN}  |  Exports Desk: ${EXPORTS_CONTACT.email}  |  General Desk: ${DIRECTOR_CONTACT.email}`
      ),
      m + 5.5,
      cy + 14.8
    );
  }

  return doc;
}

/**
 * Generates and downloads a corporate-presentation-ready Services Summary PDF
 * in either Widescreen 16:9 Slide Deck or Portrait A4 Executive Brief format.
 */
export async function downloadServicesSummaryPdf(
  options: ServicesSummaryPdfOptions,
  onProgress?: (progress: ServicesPdfProgress) => void
): Promise<ServicesPdfResult> {
  const chosenDivisions = getOrderedDivisions(options.divisions);
  const normalizedOptions: ServicesSummaryPdfOptions = {
    ...options,
    divisions: chosenDivisions.map((d) => d.id),
  };
  const outline = buildServicesPdfOutline(normalizedOptions);
  const issueDate = formatIssueDate();

  const doc =
    normalizedOptions.format === 'deck'
      ? await generateWidescreenDeck(
          normalizedOptions,
          chosenDivisions,
          outline,
          issueDate,
          onProgress
        )
      : await generatePortraitBrief(
          normalizedOptions,
          chosenDivisions,
          outline,
          issueDate,
          onProgress
        );

  const totalPages = doc.getNumberOfPages();
  const filename = buildServicesSummaryFilename(normalizedOptions);

  if (onProgress) {
    onProgress({
      stage: 'packaging',
      currentPage: totalPages,
      totalPages,
      percent: 95,
      activeLabel: filename,
      activeKind: outline[outline.length - 1]?.kind ?? 'contacts',
    });
    await yieldToBrowser(120);
  }

  doc.save(filename);

  if (onProgress) {
    onProgress({
      stage: 'complete',
      currentPage: totalPages,
      totalPages,
      percent: 100,
      activeLabel: filename,
      activeKind: 'cover',
    });
  }

  return {
    filename,
    pageCount: totalPages,
    format: normalizedOptions.format,
  };
}
