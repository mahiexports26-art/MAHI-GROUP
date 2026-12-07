import { jsPDF } from 'jspdf';
import {
  CAREERS_CONTACT,
  CatalogItem,
  DIRECTOR_CONTACT,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  ISO_CERTIFICATE_DATA,
  MANPOWER_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import { CURRENCY_META, CurrencyCode } from './currency';
import type { BookedAppointmentSelection } from '../components/DivisionAppointmentCalendar';
import type { RoiProjectionSnapshot } from '../components/ConsultationRoiVisualizer';
import type { InquiryDivision } from '../components/ConsultationDesk';

const MAHI_LOGO_PATH = '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';

export interface ConsultationSummaryPdfInput {
  isSubmitted: boolean;
  referenceId?: string;
  division: InquiryDivision;
  divisionLabel: string;
  fullName?: string;
  organization?: string;
  email?: string;
  phone?: string;
  timeline?: string;
  requirements?: string;
  selectedItem?: CatalogItem | null;
  selectedItemLabel?: string;
  jobRole?: string | null;
  estimatedScope?: string;
  currency: CurrencyCode;
  appointment?: BookedAppointmentSelection;
  roiProjection?: RoiProjectionSnapshot;
  roiIsAttached?: boolean;
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Normalizes Unicode symbols so jsPDF's built-in Helvetica (WinAnsiEncoding)
 * font always renders clean ASCII-compatible characters.
 */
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
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

async function loadLogoAsJpeg(src: string): Promise<LoadedImage | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timeoutId = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const srcW = img.naturalWidth;
        const srcH = Math.max(1, Math.floor(img.naturalHeight * 0.94));
        const maxW = 240;
        const scale = srcW > maxW ? maxW / srcW : 1;
        const targetW = Math.max(1, Math.round(srcW * scale));
        const targetH = Math.max(1, Math.round(srcH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#0D1014';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, targetW, targetH);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.88),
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

function getDivisionContactSummary(division: InquiryDivision): {
  desk: string;
  name: string;
  phone: string;
  email: string;
} {
  switch (division) {
    case 'manpower':
      return {
        desk: 'Manpower Mobilization Desk',
        name: MANPOWER_CONTACT.name,
        phone: MANPOWER_CONTACT.phoneDisplay,
        email: MANPOWER_CONTACT.email,
      };
    case 'real-estate':
      return {
        desk: 'Real Estate & Land Advisory Desk',
        name: REAL_ESTATE_BDM_CONTACT.name,
        phone: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
        email: REAL_ESTATE_BDM_CONTACT.email,
      };
    case 'premium-cars':
      return {
        desk: 'Premium Automotive & Fleet Desk',
        name: PREMIUM_CARS_CONTACT.name,
        phone: PREMIUM_CARS_CONTACT.phoneDisplay,
        email: PREMIUM_CARS_CONTACT.email,
      };
    case 'exports':
      return {
        desk: 'Global Exports & Imports Desk',
        name: EXPORTS_CONTACT.name,
        phone: EXPORTS_CONTACT.phoneDisplay,
        email: EXPORTS_CONTACT.email,
      };
    case 'careers':
      return {
        desk: 'Human Resources & Careers Desk',
        name: DIRECTOR_CONTACT.name,
        phone: DIRECTOR_CONTACT.phoneDisplay,
        email: CAREERS_CONTACT.email,
      };
    default:
      return {
        desk: 'Executive Multi-Division Desk',
        name: DIRECTOR_CONTACT.name,
        phone: DIRECTOR_CONTACT.phoneDisplay,
        email: DIRECTOR_CONTACT.email,
      };
  }
}

export function buildConsultationSummaryFilename(
  referenceId?: string,
  division?: InquiryDivision
): string {
  const isoDate = new Date().toISOString().slice(0, 10);
  const safeRef = referenceId
    ? referenceId.replace(/[^a-zA-Z0-9-]+/g, '')
    : division
      ? `Draft-${division.replace(/[^a-zA-Z0-9-]+/g, '')}`
      : 'Draft';
  return `Mahi-Group-Inquiry-Summary-${safeRef}-${isoDate}.pdf`;
}

export async function downloadConsultationSummaryPdf(
  input: ConsultationSummaryPdfInput
): Promise<string> {
  const logoImg = await loadLogoAsJpeg(MAHI_LOGO_PATH);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const hasRoi = Boolean(input.roiProjection);
  const docTitle = hasRoi ? 'Consultation & ROI Summary' : 'Consultation Inquiry Summary';
  doc.setProperties({
    title: sanitizePdfText(
      `Mahi Group - ${docTitle}${input.referenceId ? ` (${input.referenceId})` : ' (Draft)'}`
    ),
    subject: sanitizePdfText(`${input.divisionLabel} Inquiry Brief`),
    author: 'Mahi Group & Mahi Enterprises',
    creator: 'Mahi Group Consultation Desk',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - margin * 2;
  const bottomLimit = pageH - 18;

  const currencyMeta = CURRENCY_META[input.currency];
  const now = new Date();
  const issuedDate = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const issuedTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Palette RGB tuples matching official Mahi brand identity
  const OBSIDIAN: [number, number, number] = [18, 20, 23];
  const CHARCOAL: [number, number, number] = [38, 43, 51];
  const SLATE: [number, number, number] = [82, 88, 102];
  const MUTED: [number, number, number] = [115, 122, 136];
  const GOLD: [number, number, number] = [154, 91, 19];
  const GOLD_BRIGHT: [number, number, number] = [214, 158, 86];
  const EMERALD: [number, number, number] = [30, 107, 67];
  const STONE: [number, number, number] = [247, 247, 244];
  const CREAM: [number, number, number] = [250, 247, 240];
  const BORDER: [number, number, number] = [223, 221, 214];
  const WHITE: [number, number, number] = [255, 255, 255];

  let y = 0;

  const drawContinuationHeader = () => {
    doc.setFillColor(...OBSIDIAN);
    doc.rect(0, 0, pageW, 14, 'F');
    doc.setFillColor(...GOLD_BRIGHT);
    doc.rect(0, 14, pageW, 0.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...WHITE);
    doc.text(
      hasRoi
        ? 'MAHI ENTERPRISES  |  CONSULTATION & ROI SUMMARY REPORT'
        : 'MAHI ENTERPRISES  |  CONSULTATION INQUIRY SUMMARY',
      margin,
      9
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GOLD_BRIGHT);
    const refText = input.referenceId
      ? `REF: ${sanitizePdfText(input.referenceId)}`
      : 'DRAFT BRIEF';
    doc.text(refText, pageW - margin, 9, { align: 'right' });
    y = 22;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      drawContinuationHeader();
    }
  };

  const drawSectionHeading = (indexNum: string, title: string, rightNote?: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...GOLD);
    doc.text(indexNum, margin, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...OBSIDIAN);
    doc.text(sanitizePdfText(title), margin + 7.5, y);

    if (rightNote) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...SLATE);
      doc.text(sanitizePdfText(rightNote), pageW - margin, y, { align: 'right' });
    }

    y += 2.6;
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.setLineWidth(0.45);
    doc.line(margin, y, margin + 28, y);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(margin + 28, y, pageW - margin, y);
    y += 5.5;
  };

  // === HERO EXECUTIVE HEADER ===
  const headerH = 38;
  doc.setFillColor(...OBSIDIAN);
  doc.rect(0, 0, pageW, headerH, 'F');
  doc.setFillColor(...GOLD_BRIGHT);
  doc.rect(0, headerH, pageW, 1.2, 'F');

  let textStartX = margin;
  if (logoImg) {
    const logoH = 22;
    const logoW = Math.min(28, (logoImg.width / logoImg.height) * logoH);
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, 8, logoW + 1.4, logoH + 1.4, 1.5, 1.5, 'S');
    doc.addImage(logoImg.dataUrl, 'JPEG', margin + 0.7, 8.7, logoW, logoH);
    textStartX = margin + logoW + 6.5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text('MAHI GROUP  |  MAHI ENTERPRISES  |  NAJMAT GROUP LLC', textStartX, 13);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(...WHITE);
  doc.text(docTitle, textStartX, 21.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(208, 213, 222);
  doc.text(
    sanitizePdfText(
      hasRoi
        ? `Executive Brief & Estimated Return Dossier  |  ISO ${ISO_CERTIFICATE_DATA.standard} Governed`
        : `Printable Client Inquiry Record  |  ISO ${ISO_CERTIFICATE_DATA.standard} Governed`
    ),
    textStartX,
    27.5
  );

  doc.setFontSize(7.4);
  doc.setTextColor(170, 178, 190);
  doc.text(
    sanitizePdfText(`Issued ${issuedDate} at ${issuedTime}  |  Currency: ${currencyMeta.code} (${currencyMeta.rateLabel})`),
    textStartX,
    33
  );

  // Reference / Status box top-right
  const badgeW = 44;
  const badgeX = pageW - margin - badgeW;
  doc.setFillColor(29, 33, 40);
  doc.setDrawColor(...GOLD_BRIGHT);
  doc.setLineWidth(0.35);
  doc.roundedRect(badgeX, 9.5, badgeW, 19, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.setTextColor(...GOLD_BRIGHT);
  doc.text(input.isSubmitted ? 'REFERENCE NUMBER' : 'DOCUMENT STATUS', badgeX + badgeW / 2, 14.5, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(input.referenceId ? 9.5 : 8.5);
  doc.setTextColor(...WHITE);
  doc.text(
    sanitizePdfText(input.referenceId || 'DRAFT SUMMARY'),
    badgeX + badgeW / 2,
    20.3,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(input.isSubmitted ? 124 : 214, input.isSubmitted ? 214 : 185, input.isSubmitted ? 158 : 130);
  doc.text(
    input.isSubmitted ? 'SUBMITTED & ROUTED' : 'PRE-SUBMISSION COPY',
    badgeX + badgeW / 2,
    25.2,
    { align: 'center' }
  );

  y = headerH + 10;

  // === SECTION 01: INQUIRY & CLIENT DETAILS ===
  drawSectionHeading(
    '01',
    'Client & Inquiry Details',
    input.isSubmitted ? 'Confirmed Intake Record' : 'Draft Client Record'
  );

  const clientRows: [string, string, string, string][] = [
    [
      'Client Full Name',
      input.fullName?.trim() || 'Not specified yet',
      'Organization / Entity',
      input.organization?.trim() || 'Private / Individual Inquiry',
    ],
    [
      'Email Address',
      input.email?.trim() || 'Not specified yet',
      'Phone / WhatsApp',
      input.phone?.trim() || 'Not specified yet',
    ],
    [
      'Selected Division',
      input.divisionLabel,
      'Target Timeline',
      input.timeline?.trim() || 'Flexible / Advisory',
    ],
  ];

  const colHalfW = (contentW - 4) / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.6);
  const measuredRows = clientRows.map(([l1, v1, l2, v2]) => {
    const v1Lines = (doc.splitTextToSize(sanitizePdfText(v1), colHalfW - 6) as string[]).slice(0, 3);
    const v2Lines = (doc.splitTextToSize(sanitizePdfText(v2), colHalfW - 6) as string[]).slice(0, 3);
    const maxLines = Math.max(v1Lines.length, v2Lines.length, 1);
    const height = 8.6 + maxLines * 3.9;
    return { l1, v1Lines, l2, v2Lines, height };
  });
  const gridH = measuredRows.reduce((sum, r) => sum + r.height, 0) + 4;
  ensureSpace(gridH + 6);

  doc.setFillColor(...STONE);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, y, contentW, gridH, 1.8, 1.8, 'FD');

  let rowCursorY = y + 3.2;
  measuredRows.forEach((row, idx) => {
    if (idx > 0) {
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.18);
      doc.line(margin + 3.5, rowCursorY - 1.5, pageW - margin - 3.5, rowCursorY - 1.5);
    }

    // Left cell
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...MUTED);
    doc.text(sanitizePdfText(row.l1.toUpperCase()), margin + 4, rowCursorY + 2.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(...OBSIDIAN);
    row.v1Lines.forEach((ln, li) => {
      doc.text(ln, margin + 4, rowCursorY + 7 + li * 3.9);
    });

    // Right cell
    const rx = margin + colHalfW + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...MUTED);
    doc.text(sanitizePdfText(row.l2.toUpperCase()), rx + 2, rowCursorY + 2.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(...OBSIDIAN);
    row.v2Lines.forEach((ln, li) => {
      doc.text(ln, rx + 2, rowCursorY + 7 + li * 3.9);
    });

    rowCursorY += row.height;
  });

  y += gridH + 5;

  // Commercial Benchmark & Selected Listing Strip
  if (input.estimatedScope || input.selectedItem || input.selectedItemLabel || input.jobRole) {
    const stripLines: { label: string; value: string; accent?: boolean }[] = [];
    if (input.selectedItem) {
      stripLines.push({
        label: 'SELECTED CATALOG REFERENCE',
        value: `${input.selectedItem.referenceCode} - ${input.selectedItem.title} (${input.selectedItem.subtitle})`,
      });
    } else if (input.selectedItemLabel) {
      stripLines.push({
        label: 'SELECTED CATALOG REFERENCE',
        value: input.selectedItemLabel,
      });
    }
    if (input.jobRole) {
      stripLines.push({
        label: 'CAREER ROLE APPLICATION',
        value: input.jobRole,
      });
    }
    if (input.estimatedScope) {
      stripLines.push({
        label: `INDICATIVE COMMERCIAL BENCHMARK (${input.currency})`,
        value: input.estimatedScope,
        accent: true,
      });
    }

    const boxH = stripLines.length * 11.5 + 4;
    ensureSpace(boxH + 4);
    doc.setFillColor(...CREAM);
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentW, boxH, 1.8, 1.8, 'FD');

    stripLines.forEach((line, i) => {
      const ly = y + 5.2 + i * 11.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...GOLD);
      doc.text(sanitizePdfText(line.label), margin + 4, ly);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(line.accent ? 10 : 8.8);
      doc.setTextColor(...(line.accent ? OBSIDIAN : CHARCOAL));
      const wrapped = doc.splitTextToSize(sanitizePdfText(line.value), contentW - 8);
      doc.text(wrapped[0] || '', margin + 4, ly + 4.8);
    });
    y += boxH + 6;
  }

  // Scope / Requirement Notes (paginated so long briefs are never truncated)
  const cleanReq = (input.requirements || '').trim();
  if (cleanReq) {
    const rawParagraphs = cleanReq.split(/\n+/).map((p) => sanitizePdfText(p)).filter(Boolean);
    const wrappedLines: string[] = [];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    rawParagraphs.forEach((para, pIdx) => {
      const lines = doc.splitTextToSize(para, contentW - 9) as string[];
      wrappedLines.push(...lines);
      if (pIdx < rawParagraphs.length - 1) {
        wrappedLines.push('');
      }
    });

    const lineStep = 4.2;
    let cursor = 0;
    let isContinuation = false;
    while (cursor < wrappedLines.length) {
      ensureSpace(22);
      const availableH = bottomLimit - y - 12;
      const maxFit = Math.max(2, Math.floor(availableH / lineStep));
      const chunk = wrappedLines.slice(cursor, cursor + maxFit);
      const reqBoxH = Math.max(16, chunk.length * lineStep + 9.5);

      doc.setFillColor(...WHITE);
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin, y, contentW, reqBoxH, 1.8, 1.8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.setTextColor(...SLATE);
      doc.text(
        isContinuation ? 'REQUIREMENT & SCOPE NOTES (CONTINUED)' : 'REQUIREMENT & SCOPE NOTES',
        margin + 4,
        y + 5
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(...CHARCOAL);
      chunk.forEach((line, idx) => {
        if (line) {
          doc.text(line, margin + 4, y + 9.8 + idx * lineStep);
        }
      });

      y += reqBoxH + 5;
      cursor += chunk.length;
      isContinuation = true;
    }
    y += 2;
  } else {
    const emptyBoxH = 26;
    ensureSpace(emptyBoxH + 5);
    doc.setFillColor(...WHITE);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y, contentW, emptyBoxH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...SLATE);
    doc.text('REQUIREMENT & SCOPE NOTES', margin + 4, y + 5);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.6);
    doc.setTextColor(...MUTED);
    doc.text(
      'No notes entered yet. Space provided below for printed reference notes:',
      margin + 4,
      y + 10.2
    );

    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.18);
    doc.line(margin + 4, y + 16, pageW - margin - 4, y + 16);
    doc.line(margin + 4, y + 21.5, pageW - margin - 4, y + 21.5);
    y += emptyBoxH + 6;
  }

  // === SECTION 02: ESTIMATED ROI PROJECTION DATA ===
  if (input.roiProjection) {
    const roi = input.roiProjection;
    drawSectionHeading(
      '02',
      'Estimated ROI Projection & Financial Model',
      input.roiIsAttached
        ? `Attached to Brief  |  ${roi.currency}`
        : `Active Calculator Snapshot  |  ${roi.currency}`
    );

    // Track & Criteria summary bar
    const criteriaWrapped = doc.splitTextToSize(
      sanitizePdfText(roi.criteriaSummary),
      contentW - 10
    );
    const criteriaH = Math.max(14, criteriaWrapped.length * 4 + 9);
    ensureSpace(criteriaH + 26);

    doc.setFillColor(...OBSIDIAN);
    doc.roundedRect(margin, y, contentW, criteriaH, 1.8, 1.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...GOLD_BRIGHT);
    doc.text(
      sanitizePdfText(
        `${roi.trackLabel.toUpperCase()}${roi.scenarioLabel ? `  |  ${roi.scenarioLabel.toUpperCase()} SCENARIO` : ''}`
      ),
      margin + 4.5,
      y + 5.2
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(232, 235, 240);
    criteriaWrapped.slice(0, 2).forEach((ln: string, i: number) => {
      doc.text(ln, margin + 4.5, y + 10 + i * 4);
    });

    y += criteriaH + 3.5;

    // 4-Column Executive KPI Strip
    const kpiItems =
      roi.metrics && roi.metrics.length > 0
        ? roi.metrics.slice(0, 4)
        : [
            { label: 'Projected Net Return', value: roi.headlineMetric, emphasis: 'positive' as const },
            { label: 'Return Profile', value: roi.roiPctLabel, emphasis: 'gold' as const },
            { label: 'Active Track', value: roi.trackLabel },
            { label: 'Reporting Currency', value: roi.currency },
          ];

    const gap = 2.6;
    const cardW = (contentW - gap * (kpiItems.length - 1)) / kpiItems.length;
    const cardH = 19;
    ensureSpace(cardH + 5);

    kpiItems.forEach((metric, idx) => {
      const cx = margin + idx * (cardW + gap);
      doc.setFillColor(...STONE);
      doc.setDrawColor(...(idx === 0 ? EMERALD : BORDER));
      doc.setLineWidth(idx === 0 ? 0.45 : 0.25);
      doc.roundedRect(cx, y, cardW, cardH, 1.6, 1.6, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(...SLATE);
      const lbl = doc.splitTextToSize(sanitizePdfText(metric.label.toUpperCase()), cardW - 5);
      doc.text(lbl[0] || '', cx + 3, y + 5.6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(idx <= 1 ? 10.2 : 9.2);
      if (metric.emphasis === 'positive' || idx === 0) {
        doc.setTextColor(...EMERALD);
      } else if (metric.emphasis === 'gold') {
        doc.setTextColor(...GOLD);
      } else {
        doc.setTextColor(...OBSIDIAN);
      }
      const valLines = doc.splitTextToSize(sanitizePdfText(metric.value), cardW - 5);
      doc.text(valLines[0] || '', cx + 3, y + 12.2);

      if (metric.sublabel) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.2);
        doc.setTextColor(...MUTED);
        const subLines = doc.splitTextToSize(sanitizePdfText(metric.sublabel), cardW - 5);
        doc.text(subLines[0] || '', cx + 3, y + 16.4);
      }
    });

    y += cardH + 5;

    // Compact Vector Milestone Bar Chart (drawn natively with jsPDF primitives)
    if (roi.chartBars && roi.chartBars.length >= 2) {
      const chartBoxH = 38;
      ensureSpace(chartBoxH + 6);

      doc.setFillColor(...WHITE);
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin, y, contentW, chartBoxH, 1.8, 1.8, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...SLATE);
      doc.text(
        sanitizePdfText(roi.chartTitle || 'CUMULATIVE PROJECTED RETURN TRAJECTORY'),
        margin + 4,
        y + 5.2
      );

      const bars = roi.chartBars.slice(0, 8);
      const maxVal = Math.max(...bars.map((b) => Math.max(0, b.value)), 1);
      const plotX = margin + 6;
      const plotW = contentW - 12;
      const plotBottomY = y + chartBoxH - 7.5;
      const plotMaxH = 19;
      const slotW = plotW / bars.length;
      const barW = Math.min(16, slotW * 0.56);

      // Subtle baseline
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.2);
      doc.line(plotX, plotBottomY, plotX + plotW, plotBottomY);

      bars.forEach((b, i) => {
        const ratio = Math.max(0.06, Math.min(1, b.value / maxVal));
        const bh = ratio * plotMaxH;
        const bx = plotX + i * slotW + (slotW - barW) / 2;
        const by = plotBottomY - bh;

        if (i === bars.length - 1) {
          doc.setFillColor(...EMERALD);
        } else {
          doc.setFillColor(...GOLD_BRIGHT);
        }
        doc.roundedRect(bx, by, barW, bh, 0.8, 0.8, 'F');

        // Value label above bar
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.1);
        doc.setTextColor(...OBSIDIAN);
        doc.text(sanitizePdfText(b.formatted), bx + barW / 2, by - 1.3, { align: 'center' });

        // Axis label below bar
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.3);
        doc.setTextColor(...SLATE);
        doc.text(sanitizePdfText(b.label), bx + barW / 2, plotBottomY + 4, { align: 'center' });
      });

      y += chartBoxH + 4.5;
    }

    // Structured Projection Ledger Table (if available)
    if (roi.ledgerHeaders && roi.ledgerRows && roi.ledgerRows.length > 0) {
      const headers = roi.ledgerHeaders;
      const rows = roi.ledgerRows.slice(0, 6);
      const colW = contentW / headers.length;
      const rowHeight = 6.3;
      const tableH = (rows.length + 1) * rowHeight + 1;
      ensureSpace(tableH + 6);

      // Header row
      doc.setFillColor(...CHARCOAL);
      doc.rect(margin, y, contentW, rowHeight, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...WHITE);
      headers.forEach((h, i) => {
        doc.text(
          sanitizePdfText(h),
          margin + i * colW + (i === 0 ? 3 : colW - 3),
          y + 4.2,
          { align: i === 0 ? 'left' : 'right' }
        );
      });

      rows.forEach((row, rIdx) => {
        const ry = y + (rIdx + 1) * rowHeight;
        doc.setFillColor(...(rIdx % 2 === 0 ? STONE : WHITE));
        doc.rect(margin, ry, contentW, rowHeight, 'F');
        doc.setDrawColor(...BORDER);
        doc.setLineWidth(0.15);
        doc.line(margin, ry + rowHeight, margin + contentW, ry + rowHeight);

        const isLast = rIdx === rows.length - 1;
        doc.setFont('helvetica', isLast ? 'bold' : 'normal');
        doc.setFontSize(7.1);
        row.forEach((cell, cIdx) => {
          doc.setTextColor(...(isLast && cIdx === row.length - 1 ? EMERALD : OBSIDIAN));
          doc.text(
            sanitizePdfText(cell),
            margin + cIdx * colW + (cIdx === 0 ? 3 : colW - 3),
            ry + 4.2,
            { align: cIdx === 0 ? 'left' : 'right' }
          );
        });
      });

      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.25);
      doc.rect(margin, y, contentW, tableH - 1, 'S');
      y += tableH + 3;
    }

    // Disclaimer line
    ensureSpace(8);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.7);
    doc.setTextColor(...MUTED);
    const disclaimer =
      'Note: Projected ROI figures are indicative planning estimates modeled on user-selected criteria and historical Mahi Group benchmarks. Formal commercial proposals and binding schedules are issued after technical/legal due diligence.';
    const discLines = doc.splitTextToSize(disclaimer, contentW);
    doc.text(discLines, margin, y + 2);
    y += discLines.length * 3.2 + 5;
  }

  // === SECTION 03: SCHEDULED APPOINTMENT (OPTIONAL) ===
  const nextSectionIdx = input.roiProjection ? '03' : '02';
  if (input.appointment && input.appointment.enabled) {
    drawSectionHeading(nextSectionIdx, 'Scheduled Consultation Slot', 'Division Head Calendar');
    ensureSpace(22);

    doc.setFillColor(...CREAM);
    doc.setDrawColor(...GOLD_BRIGHT);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, contentW, 18, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...OBSIDIAN);
    doc.text(
      sanitizePdfText(
        `${input.appointment.dateLabel}  |  ${input.appointment.slotLabel} (${input.appointment.timezoneLabel})`
      ),
      margin + 4.5,
      y + 7
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.1);
    doc.setTextColor(...CHARCOAL);
    doc.text(
      sanitizePdfText(
        `Assigned Lead: ${input.appointment.leaderName} - ${input.appointment.leaderRole}  |  Format: ${input.appointment.meetingMode.toUpperCase()}`
      ),
      margin + 4.5,
      y + 13
    );

    y += 24;
  }

  // === DIRECT ADVISORY DESK & OFFICES ===
  const contactIdx =
    input.roiProjection && input.appointment?.enabled
      ? '04'
      : input.roiProjection || input.appointment?.enabled
        ? '03'
        : '02';
  drawSectionHeading(contactIdx, 'Assigned Advisory Desk & Global Offices');

  const deskContact = getDivisionContactSummary(input.division);
  const contactBoxH = 29;
  ensureSpace(contactBoxH + 4);

  doc.setFillColor(...STONE);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, y, contentW, contactBoxH, 1.8, 1.8, 'FD');

  const thirdW = contentW / 3;
  const cols = [
    {
      kicker: deskContact.desk.toUpperCase(),
      title: deskContact.name,
      line1: deskContact.phone,
      line2: deskContact.email,
      line3: `SLA: Written response <= 4 business hrs`,
    },
    {
      kicker: 'INDIA OFFICE (BANGALORE)',
      title: 'Mahi Enterprises',
      line1: OFFICE_LOCATION.line1,
      line2: OFFICE_LOCATION.line2,
      line3: `GSTIN: ${OFFICE_LOCATION.gstNumber}`,
    },
    {
      kicker: 'DUBAI HEAD OFFICE (UAE)',
      title: DUBAI_OFFICE_CONTACT.company,
      line1: `${DUBAI_OFFICE_CONTACT.poBox} | ${DUBAI_OFFICE_CONTACT.cityCountry}`,
      line2: DUBAI_OFFICE_CONTACT.phoneDisplay,
      line3: DUBAI_OFFICE_CONTACT.email,
    },
  ];

  cols.forEach((col, i) => {
    const cx = margin + i * thirdW;
    if (i > 0) {
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.2);
      doc.line(cx, y + 3.5, cx, y + contactBoxH - 3.5);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...GOLD);
    const kLines = doc.splitTextToSize(sanitizePdfText(col.kicker), thirdW - 6);
    doc.text(kLines[0] || '', cx + 3.5, y + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...OBSIDIAN);
    const tLines = doc.splitTextToSize(sanitizePdfText(col.title), thirdW - 6);
    doc.text(tLines[0] || '', cx + 3.5, y + 11.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(...SLATE);
    [col.line1, col.line2, col.line3].forEach((ln, li) => {
      const wrapped = doc.splitTextToSize(sanitizePdfText(ln), thirdW - 6);
      doc.text(wrapped[0] || '', cx + 3.5, y + 15.8 + li * 3.8);
    });
  });

  // === PAGE FOOTERS ===
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(margin, pageH - 12, pageW - margin, pageH - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    doc.text(
      sanitizePdfText(
        `Mahi Group & Mahi Enterprises  |  ${WEBSITE_DOMAIN}  |  Confidential Client Consultation Record`
      ),
      margin,
      pageH - 7.5
    );
    doc.text(`Page ${p} of ${pageCount}`, pageW - margin, pageH - 7.5, { align: 'right' });
  }

  const filename = buildConsultationSummaryFilename(input.referenceId, input.division);
  doc.save(filename);
  return filename;
}
