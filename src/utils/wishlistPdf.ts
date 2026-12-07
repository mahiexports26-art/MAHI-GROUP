import { jsPDF } from 'jspdf';
import {
  CatalogDivision,
  CatalogItem,
  DIRECTOR_CONTACT,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  ISO_CERTIFICATE_DATA,
  MANPOWER_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_CONTACT,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import {
  CURRENCY_META,
  CurrencyCode,
  EstimateUnitKey,
  formatEstimateRange,
} from './currency';

const MAHI_LOGO_PATH = '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';

const UNIT_LABELS_EN: Record<EstimateUnitKey, string> = {
  monthlyContract: 'per month',
  outrightValue: 'outright value',
  annualLease: 'per year lease',
  unitPrice: 'unit price',
  transferFee: 'transfer fee',
  exportLot: 'per export lot',
  airFreightLot: 'per air-freight lot',
  customScope: 'custom scope',
  advisoryRetainer: 'advisory retainer',
  dailyRental: 'per day rental',
  monthlyRental: 'per month lease',
};

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Normalizes Unicode punctuation & currency glyphs so jsPDF's built-in
 * Helvetica (WinAnsiEncoding) font never renders broken symbols.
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
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadImageAsJpegDataUrl(
  src: string,
  maxWidth = 520,
  bgFill = '#EBEAE4',
  cropBottomRatio = 1
): Promise<LoadedImage | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timeoutId = window.setTimeout(() => resolve(null), 4500);

    img.onload = () => {
      window.clearTimeout(timeoutId);
      try {
        const srcW = img.naturalWidth;
        const srcH = Math.max(1, Math.floor(img.naturalHeight * cropBottomRatio));
        const scale = srcW > maxWidth ? maxWidth / srcW : 1;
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
        ctx.fillStyle = bgFill;
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, targetW, targetH);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.85),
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

function getDivisionDeskLine(division: CatalogDivision): string {
  switch (division) {
    case 'real-estate':
      return `Real Estate Advisory: ${REAL_ESTATE_CONTACT.name} | ${REAL_ESTATE_CONTACT.phoneDisplay} | ${REAL_ESTATE_CONTACT.email}`;
    case 'premium-cars':
      return `Premium Cars & Fleet: ${PREMIUM_CARS_CONTACT.name} | ${PREMIUM_CARS_CONTACT.phoneDisplay} | ${PREMIUM_CARS_CONTACT.email}`;
    case 'manpower':
      return `Manpower Operations: ${MANPOWER_CONTACT.name} | ${MANPOWER_CONTACT.phoneDisplay} | ${MANPOWER_CONTACT.email}`;
    case 'exports':
      return `Exports & Imports: ${EXPORTS_CONTACT.name} | ${EXPORTS_CONTACT.phoneDisplay} | ${EXPORTS_CONTACT.email}`;
  }
}

export function buildWishlistPdfFilename(): string {
  const isoDate = new Date().toISOString().slice(0, 10);
  return `Mahi-Group-Wishlist-${isoDate}.pdf`;
}

async function buildWishlistPdfDocument(
  items: CatalogItem[],
  currency: CurrencyCode
): Promise<jsPDF> {
  const [logoImg, ...itemImages] = await Promise.all([
    loadImageAsJpegDataUrl(MAHI_LOGO_PATH, 260, '#050708', 0.94),
    ...items.map((item) => loadImageAsJpegDataUrl(item.image, 480, '#EBEAE4')),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const bottomLimit = pageHeight - 17;

  const currencyMeta = CURRENCY_META[currency];
  const issuedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const drawContinuationHeader = () => {
    doc.setFillColor(18, 20, 23);
    doc.rect(0, 0, pageWidth, 14, 'F');
    doc.setFillColor(154, 91, 19);
    doc.rect(0, 14, pageWidth, 1, 'F');
    doc.setTextColor(214, 158, 86);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('MAHI GROUP  |  SAVED WISHLIST REFERENCE', margin, 9);
    doc.setTextColor(220, 224, 232);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(
      sanitizePdfText(`${items.length} Saved Items | Currency: ${currency} | ${issuedDate}`),
      pageWidth - margin,
      9,
      { align: 'right' }
    );
  };

  // -------------------------------------------------------------------------
  // 1. Page 1 Executive Header Band
  // -------------------------------------------------------------------------
  doc.setFillColor(18, 20, 23);
  doc.rect(0, 0, pageWidth, 31, 'F');
  doc.setFillColor(154, 91, 19);
  doc.rect(0, 31, pageWidth, 1.4, 'F');

  if (logoImg) {
    try {
      doc.addImage(logoImg.dataUrl, 'JPEG', margin, 6, 19, 19, undefined, 'FAST');
      doc.setDrawColor(214, 158, 86);
      doc.setLineWidth(0.35);
      doc.rect(margin, 6, 19, 19, 'S');
    } catch {
      // Fallback monogram ignored if image fails
    }
  } else {
    doc.setFillColor(154, 91, 19);
    doc.roundedRect(margin, 6, 19, 19, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('MG', margin + 9.5, 17, { align: 'center' });
  }

  const headerTextX = margin + 23;
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('MAHI GROUP  |  MAHI ENTERPRISES  |  CLIENT WISHLIST SHORTLIST', headerTextX, 11.2);

  doc.setTextColor(247, 247, 244);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.text('Saved Catalog Reference Document', headerTextX, 19.2);

  doc.setTextColor(196, 203, 214);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    sanitizePdfText(
      `Generated ${issuedDate}  |  Pricing in ${currencyMeta.code} (${currencyMeta.fullName})  |  ${WEBSITE_DOMAIN}`
    ),
    headerTextX,
    24.8
  );

  // -------------------------------------------------------------------------
  // 2. Executive Summary Strip
  // -------------------------------------------------------------------------
  let cursorY = 38;
  const uniqueDivisions = Array.from(new Set(items.map((item) => item.division)));
  const divisionNames = Array.from(new Set(items.map((item) => item.divisionLabel)));
  const pricedItems = items.filter((item) => Boolean(item.estimateRangeInr));
  const combinedMinInr = pricedItems.reduce(
    (sum, item) => sum + (item.estimateRangeInr?.minInr ?? 0),
    0
  );
  const combinedMaxInr = pricedItems.reduce(
    (sum, item) => sum + (item.estimateRangeInr?.maxInr ?? 0),
    0
  );

  doc.setFillColor(250, 249, 245);
  doc.setDrawColor(227, 226, 220);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, cursorY, contentWidth, 16, 1.5, 1.5, 'FD');

  const colW = contentWidth / 3;
  const drawSummaryCell = (colIdx: number, label: string, value: string, accent = false) => {
    const x = margin + colIdx * colW + 4;
    if (colIdx > 0) {
      doc.setDrawColor(227, 226, 220);
      doc.line(margin + colIdx * colW, cursorY + 3, margin + colIdx * colW, cursorY + 13);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(110, 117, 130);
    doc.text(label.toUpperCase(), x, cursorY + 5.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(accent ? 154 : 18, accent ? 91 : 20, accent ? 19 : 23);
    const trimmed = doc.splitTextToSize(sanitizePdfText(value), colW - 8);
    doc.text(trimmed[0] ?? '', x, cursorY + 11.8);
  };

  drawSummaryCell(
    0,
    'Shortlisted Items',
    `${items.length} ${items.length === 1 ? 'Item' : 'Items'} (${uniqueDivisions.length} ${
      uniqueDivisions.length === 1 ? 'Division' : 'Divisions'
    })`
  );
  drawSummaryCell(
    1,
    'Currency Basis',
    `${currencyMeta.code} - ${currencyMeta.rateLabel}`
  );
  drawSummaryCell(
    2,
    pricedItems.length > 0 ? `Indicative Sum (${pricedItems.length} Priced)` : 'Divisions Included',
    pricedItems.length > 0
      ? formatEstimateRange({ minInr: combinedMinInr, maxInr: combinedMaxInr }, currency)
      : divisionNames.join(', '),
    pricedItems.length > 0
  );

  cursorY += 21.5;

  // -------------------------------------------------------------------------
  // 3. Individual Saved Item Reference Cards
  // -------------------------------------------------------------------------
  const thumbW = 42;
  const thumbH = 31.5;
  const cardPad = 4;
  const bodyX = margin + cardPad + thumbW + 4.5;
  const bodyW = contentWidth - cardPad * 2 - thumbW - 4.5;

  items.forEach((item, idx) => {
    const titleLines = doc.splitTextToSize(sanitizePdfText(item.title), bodyW - 14);
    const subtitleLines = doc.splitTextToSize(sanitizePdfText(item.subtitle), bodyW);
    const visibleSpecs = item.specs.slice(0, 6);
    const specRows = Math.ceil(visibleSpecs.length / 2);
    const visibleHighlights = item.highlights.slice(0, 3);

    const priceLine = item.estimateRangeInr
      ? sanitizePdfText(
          `${formatEstimateRange(item.estimateRangeInr, currency)} (${
            UNIT_LABELS_EN[item.estimateRangeInr.unitKey]
          })`
        )
      : sanitizePdfText(item.priceOrRate);

    const rentalLine = item.rentalEstimateInr
      ? sanitizePdfText(
          `Rental: ${formatEstimateRange(item.rentalEstimateInr, currency)} (${
            UNIT_LABELS_EN[item.rentalEstimateInr.unitKey]
          })`
        )
      : null;

    // Estimate card height accurately for clean page breaks
    const topHeaderH = 4.5 + titleLines.length * 4.5 + subtitleLines.length * 3.5 + 2.5;
    const priceBoxH = rentalLine ? 12.5 : 8.8;
    const rightTopTotalH = topHeaderH + priceBoxH + 3.5;
    const upperBlockH = Math.max(thumbH + 1.5, rightTopTotalH);
    const specsBlockH = specRows > 0 ? 4.5 + specRows * 4.6 + 1.5 : 0;
    const highlightsBlockH = visibleHighlights.length > 0 ? 4.5 + visibleHighlights.length * 3.9 : 0;
    const cardH = cardPad * 2 + upperBlockH + specsBlockH + highlightsBlockH + 2;

    if (cursorY + cardH > bottomLimit) {
      doc.addPage();
      drawContinuationHeader();
      cursorY = 20;
    }

    // Outer card shell
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(217, 216, 208);
    doc.setLineWidth(0.32);
    doc.roundedRect(margin, cursorY, contentWidth, cardH, 1.8, 1.8, 'FD');

    // Top subtle gold accent bar on the left edge
    doc.setFillColor(154, 91, 19);
    doc.rect(margin, cursorY + 1.5, 1.2, cardH - 3, 'F');

    // Thumbnail image (4:3)
    const thumbX = margin + cardPad + 0.5;
    const thumbY = cursorY + cardPad;
    const loadedThumb = itemImages[idx];
    if (loadedThumb) {
      try {
        doc.addImage(loadedThumb.dataUrl, 'JPEG', thumbX, thumbY, thumbW, thumbH, undefined, 'FAST');
      } catch {
        doc.setFillColor(235, 234, 228);
        doc.rect(thumbX, thumbY, thumbW, thumbH, 'F');
      }
    } else {
      doc.setFillColor(235, 234, 228);
      doc.rect(thumbX, thumbY, thumbW, thumbH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(110, 117, 130);
      doc.text(sanitizePdfText(item.referenceCode), thumbX + thumbW / 2, thumbY + thumbH / 2 + 1, {
        align: 'center',
      });
    }
    doc.setDrawColor(227, 226, 220);
    doc.setLineWidth(0.25);
    doc.rect(thumbX, thumbY, thumbW, thumbH, 'S');

    // Right column metadata + title
    let y = cursorY + cardPad + 3;
    const itemNum = String(idx + 1).padStart(2, '0');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(154, 91, 19);
    doc.text(
      sanitizePdfText(`${item.divisionLabel.toUpperCase()}  |  ${item.referenceCode}`),
      bodyX,
      y
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(82, 88, 102);
    doc.text(`#${itemNum}`, margin + contentWidth - cardPad, y, { align: 'right' });

    y += 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(18, 20, 23);
    doc.text(titleLines, bodyX, y);
    y += titleLines.length * 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.7);
    doc.setTextColor(75, 81, 92);
    doc.text(subtitleLines, bodyX, y);
    y += subtitleLines.length * 3.5 + 1.5;

    // Pricing & availability highlight box
    doc.setFillColor(250, 247, 240);
    doc.setDrawColor(214, 158, 86);
    doc.setLineWidth(0.22);
    doc.roundedRect(bodyX, y, bodyW, priceBoxH, 1.2, 1.2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(154, 91, 19);
    doc.text(priceLine, bodyX + 2.8, y + 4.3);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(30, 107, 67);
    const availText = sanitizePdfText(item.availability);
    doc.text(availText, bodyX + bodyW - 2.8, y + 4.3, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(82, 88, 102);
    const metaLine = sanitizePdfText(
      `Location / Scope: ${item.locationOrScope}  |  Basis: ${item.priceOrRate}`
    );
    const clippedMeta = doc.splitTextToSize(metaLine, bodyW - 5.6);
    doc.text(clippedMeta[0] ?? '', bodyX + 2.8, y + 7.6);

    if (rentalLine) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.9);
      doc.setTextColor(30, 107, 67);
      doc.text(rentalLine, bodyX + 2.8, y + 11.0);
    }

    // Divider before specifications
    let lowerY = cursorY + cardPad + upperBlockH + 1;
    const fullInnerX = margin + cardPad + 0.5;
    const fullInnerW = contentWidth - cardPad * 2 - 0.5;

    if (visibleSpecs.length > 0) {
      doc.setDrawColor(235, 234, 228);
      doc.setLineWidth(0.25);
      doc.line(fullInnerX, lowerY, fullInnerX + fullInnerW, lowerY);
      lowerY += 3.6;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(110, 117, 130);
      doc.text('VERIFIED SPECIFICATIONS', fullInnerX, lowerY);
      lowerY += 3.8;

      const halfW = (fullInnerW - 4) / 2;
      for (let s = 0; s < visibleSpecs.length; s += 1) {
        const spec = visibleSpecs[s];
        const col = s % 2;
        const row = Math.floor(s / 2);
        const sx = fullInnerX + col * (halfW + 4);
        const sy = lowerY + row * 4.5;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.9);
        doc.setTextColor(82, 88, 102);
        const labelStr = `${sanitizePdfText(spec.label)}: `;
        doc.text(labelStr, sx, sy);

        const labelW = Math.min(doc.getTextWidth(labelStr), halfW * 0.52);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(18, 20, 23);
        const valText = doc.splitTextToSize(sanitizePdfText(spec.value), halfW - labelW - 1);
        doc.text(valText[0] ?? '', sx + labelW, sy);
      }

      lowerY += specRows * 4.5 + 0.8;
    }

    if (visibleHighlights.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(110, 117, 130);
      doc.text('KEY FEATURES & HIGHLIGHTS', fullInnerX, lowerY + 1.5);
      lowerY += 5.0;

      visibleHighlights.forEach((hl) => {
        doc.setFillColor(154, 91, 19);
        doc.rect(fullInnerX, lowerY - 1.9, 1.5, 1.5, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.0);
        doc.setTextColor(65, 72, 82);
        const hlLines = doc.splitTextToSize(sanitizePdfText(hl), fullInnerW - 4);
        doc.text(hlLines[0] ?? '', fullInnerX + 3.2, lowerY);
        lowerY += 3.85;
      });
    }

    cursorY += cardH + 4.5;
  });

  // -------------------------------------------------------------------------
  // 4. Direct Inquiry & Desk Contacts Block
  // -------------------------------------------------------------------------
  const deskLines = uniqueDivisions.map(getDivisionDeskLine);
  const contactBoxH = 22 + deskLines.length * 4.2;
  if (cursorY + contactBoxH > bottomLimit) {
    doc.addPage();
    drawContinuationHeader();
    cursorY = 20;
  }

  doc.setFillColor(18, 20, 23);
  doc.roundedRect(margin, cursorY, contentWidth, contactBoxH, 1.8, 1.8, 'F');
  doc.setDrawColor(214, 158, 86);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, cursorY, contentWidth, contactBoxH, 1.8, 1.8, 'S');

  let cy = cursorY + 5.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(214, 158, 86);
  doc.text('DIRECT INQUIRY & DIVISION DESKS  |  REFERENCE YOUR SAVED CODES', margin + 4.5, cy);

  cy += 4.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(240, 241, 238);
  doc.text(
    sanitizePdfText(
      `Managing Director: ${DIRECTOR_CONTACT.name} | ${DIRECTOR_CONTACT.phoneDisplay} / ${DIRECTOR_CONTACT.secondaryPhoneDisplay} | ${DIRECTOR_CONTACT.email}`
    ),
    margin + 4.5,
    cy
  );

  deskLines.forEach((line) => {
    cy += 4.2;
    doc.setTextColor(212, 217, 226);
    doc.text(sanitizePdfText(line), margin + 4.5, cy);
  });

  cy += 4.8;
  doc.setFontSize(6.6);
  doc.setTextColor(176, 184, 196);
  doc.text(
    sanitizePdfText(
      `India HQ: ${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2} (GSTIN: ${OFFICE_LOCATION.gstNumber})  |  Dubai HQ: ${DUBAI_OFFICE_CONTACT.company}, ${DUBAI_OFFICE_CONTACT.cityCountry}`
    ),
    margin + 4.5,
    cy
  );

  // -------------------------------------------------------------------------
  // 5. Running Page Footers
  // -------------------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(227, 226, 220);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 108, 120);
    doc.text(
      sanitizePdfText(
        `Mahi Group | Mahi Enterprises | ${WEBSITE_DOMAIN} | Indicative pricing subject to formal quotation`
      ),
      margin,
      pageHeight - 7.8
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(154, 91, 19);
    doc.text(
      sanitizePdfText(
        `ISO 9001:2015 (${ISO_CERTIFICATE_DATA.certificateNumber}) | Page ${p} of ${totalPages}`
      ),
      pageWidth - margin,
      pageHeight - 7.8,
      { align: 'right' }
    );
  }

  return doc;
}

export async function downloadWishlistPdf(
  items: CatalogItem[],
  currency: CurrencyCode
): Promise<void> {
  if (items.length === 0) return;
  const doc = await buildWishlistPdfDocument(items, currency);
  doc.save(buildWishlistPdfFilename());
}
