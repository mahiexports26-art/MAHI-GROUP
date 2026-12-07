import { jsPDF } from 'jspdf';
import {
  DIRECTOR_CONTACT,
  DIVISIONS,
  DUBAI_OFFICE_CONTACT,
  ISO_CERTIFICATE_DATA,
  MANAGING_DIRECTOR_PROFILE,
  OFFICE_LOCATION,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';

export const DIRECTOR_PROFILE_FILENAME = 'Mahi-Group-MD-Profile-Mohammed-Imran.pdf';

const MAHI_LOGO_PATH = '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

async function loadImageAsJpegDataUrl(
  src: string,
  maxWidth = 720,
  bgFill = '#F7F7F4'
): Promise<LoadedImage | null> {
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
        ctx.fillStyle = bgFill;
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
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

async function buildDirectorProfileDocument(): Promise<jsPDF> {
  const logoImg = await loadImageAsJpegDataUrl(MAHI_LOGO_PATH, 320, '#000000');

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // -------------------------------------------------------------------------
  // 1. Executive Header Band
  // -------------------------------------------------------------------------
  doc.setFillColor(18, 20, 23); // #121417
  doc.rect(0, 0, pageWidth, 32, 'F');

  doc.setFillColor(154, 91, 19); // #9A5B13
  doc.rect(0, 32, pageWidth, 1.5, 'F');

  if (logoImg) {
    try {
      doc.addImage(logoImg.dataUrl, 'JPEG', margin, 6.5, 19, 19, undefined, 'FAST');
      doc.setDrawColor(214, 158, 86);
      doc.setLineWidth(0.4);
      doc.rect(margin, 6.5, 19, 19, 'S');
    } catch {
      // Fallback handled cleanly below
    }
  } else {
    doc.setFillColor(154, 91, 19);
    doc.roundedRect(margin, 6.5, 19, 19, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('MG', margin + 9.5, 17.5, { align: 'center' });
  }

  const headerTextX = margin + 23;
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(
    `MAHI GROUP  ·  MAHI ENTERPRISES  ·  EXECUTIVE LEADERSHIP PROFILE`,
    headerTextX,
    11
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.text(MANAGING_DIRECTOR_PROFILE.name, headerTextX, 19.2);

  doc.setTextColor(209, 213, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `${MANAGING_DIRECTOR_PROFILE.title}  |  ${DUBAI_OFFICE_CONTACT.company} (Dubai, UAE)`,
    headerTextX,
    25.5
  );

  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(WEBSITE_DOMAIN.toUpperCase(), pageWidth - margin, 11, { align: 'right' });

  doc.setTextColor(229, 231, 235);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`ISO 9001:2015 Certified`, pageWidth - margin, 17.5, { align: 'right' });
  doc.text(`GSTIN: ${OFFICE_LOCATION.gstNumber}`, pageWidth - margin, 23, { align: 'right' });

  // -------------------------------------------------------------------------
  // 2. Executive Identity Card (text-forward, no portrait image)
  // -------------------------------------------------------------------------
  let y = 39;
  doc.setFillColor(250, 247, 240); // #FAF7F0
  doc.setDrawColor(227, 226, 220); // #E3E2DC
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentWidth, 45, 2, 2, 'FD');

  doc.setFillColor(154, 91, 19); // #9A5B13 accent rule
  doc.rect(margin, y, 2.2, 45, 'F');

  const cardTextX = margin + 7;
  const cardTextW = contentWidth - 13;

  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text(
    'MANAGING DIRECTOR BRIEF  ·  CROSS-BORDER GOVERNANCE & ACCOUNTABILITY',
    cardTextX,
    y + 8.2
  );

  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  const headlineLines = doc.splitTextToSize(MANAGING_DIRECTOR_PROFILE.headline, cardTextW);
  doc.text(headlineLines, cardTextX, y + 14.5);

  const metrics = [
    { value: '1,850+', label: 'Active Workforce' },
    { value: '420,000 sq ft', label: 'Managed Realty' },
    { value: 'ISO 9001:2015', label: 'Quality Standard' },
    { value: 'India · UAE · UK', label: 'Trade Corridors' },
  ];

  const metricGap = 2.5;
  const metricW = (cardTextW - metricGap * 3) / 4;
  const metricY = y + 28.5;

  metrics.forEach((metric, idx) => {
    const mx = cardTextX + idx * (metricW + metricGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(217, 216, 208);
    doc.setLineWidth(0.25);
    doc.roundedRect(mx, metricY, metricW, 12.5, 1.2, 1.2, 'FD');

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(metric.value, mx + 2.5, metricY + 5.3);

    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.4);
    doc.text(metric.label, mx + 2.5, metricY + 9.8);
  });

  // -------------------------------------------------------------------------
  // 3. Managing Director's Message
  // -------------------------------------------------------------------------
  y += 52;
  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text("MANAGING DIRECTOR'S MESSAGE & OPERATING PHILOSOPHY", margin, y);

  doc.setDrawColor(227, 226, 220);
  doc.setLineWidth(0.3);
  doc.line(margin, y + 2.2, pageWidth - margin, y + 2.2);

  y += 7;
  doc.setTextColor(45, 50, 58);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);

  MANAGING_DIRECTOR_PROFILE.paragraphs.forEach((paragraph) => {
    const lines = doc.splitTextToSize(paragraph, contentWidth) as string[];
    doc.text(lines, margin, y, { lineHeightFactor: 1.42 });
    y += lines.length * 4.55 + 3.2;
  });

  // -------------------------------------------------------------------------
  // 4. Core Divisions Under Direct Executive Oversight
  // -------------------------------------------------------------------------
  y += 2;
  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('OPERATING VERTICALS UNDER DIRECT OVERSIGHT', margin, y);

  doc.setDrawColor(227, 226, 220);
  doc.setLineWidth(0.3);
  doc.line(margin, y + 2.2, pageWidth - margin, y + 2.2);

  y += 5.5;
  const colGap = 4;
  const cardW = (contentWidth - colGap) / 2;
  const cardH = 26.5;

  DIVISIONS.slice(0, 4).forEach((div, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = margin + col * (cardW + colGap);
    const cy = y + row * (cardH + 3.5);

    doc.setFillColor(247, 247, 244); // #F7F7F4
    doc.setDrawColor(227, 226, 220);
    doc.setLineWidth(0.3);
    doc.roundedRect(cx, cy, cardW, cardH, 1.5, 1.5, 'FD');

    // Left bronze accent bar
    doc.setFillColor(154, 91, 19);
    doc.rect(cx, cy, 1.3, cardH, 'F');

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text(`DIVISION ${div.index}  ·  ${div.shortName.toUpperCase()}`, cx + 4, cy + 5.2);

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(div.name, cx + 4, cy + 10);

    doc.setTextColor(75, 81, 92);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    const headlineTxt = doc.splitTextToSize(div.operationalGuarantee, cardW - 7.5) as string[];
    doc.text(headlineTxt.slice(0, 2), cx + 4, cy + 14.8, { lineHeightFactor: 1.3 });

    const contactStr = div.contactPerson
      ? `Desk Lead: ${div.contactPerson.name} (${div.contactPerson.phoneDisplay})`
      : `Coverage: ${div.coverage}`;
    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.9);
    doc.text(contactStr, cx + 4, cy + 23.4);
  });

  y += cardH * 2 + 9.5;

  // -------------------------------------------------------------------------
  // 5. Direct Executive Contact & Registered Offices Block
  // -------------------------------------------------------------------------
  const footerReservedTop = pageHeight - 15;
  const officeBlockH = Math.min(48, Math.max(40, footerReservedTop - y - 4));

  doc.setFillColor(18, 20, 23);
  doc.roundedRect(margin, y, contentWidth, officeBlockH, 2, 2, 'F');

  doc.setFillColor(154, 91, 19);
  doc.rect(margin, y, contentWidth, 1.2, 'F');

  const innerColGap = 5;
  const innerColW = (contentWidth - 10 - innerColGap * 2) / 3;
  const col1X = margin + 5;
  const col2X = col1X + innerColW + innerColGap;
  const col3X = col2X + innerColW + innerColGap;

  // Column 1: Executive Contact
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.text('DIRECT EXECUTIVE CONTACT', col1X, y + 7.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(DIRECTOR_CONTACT.name, col1X, y + 13.5);

  doc.setTextColor(209, 213, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.text(`Tel: ${DIRECTOR_CONTACT.phoneDisplay}`, col1X, y + 19);
  doc.text(`Alt: ${DIRECTOR_CONTACT.secondaryPhoneDisplay}`, col1X, y + 24);
  doc.text(DIRECTOR_CONTACT.exportsEmail, col1X, y + 29.5);
  doc.text(DIRECTOR_CONTACT.email, col1X, y + 34.5);
  doc.text(`Web: ${WEBSITE_DOMAIN}`, col1X, y + 39.5);

  // Column 2: India Office
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.text('INDIA BRANCH OFFICE', col2X, y + 7.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Mahi Enterprises', col2X, y + 13.5);

  doc.setTextColor(209, 213, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  const indiaLines = doc.splitTextToSize(
    `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
    innerColW
  ) as string[];
  doc.text(indiaLines, col2X, y + 19, { lineHeightFactor: 1.35 });
  doc.text(`GSTIN: ${OFFICE_LOCATION.gstNumber}`, col2X, y + 29.5);
  const hoursLines = doc.splitTextToSize(OFFICE_LOCATION.hours, innerColW) as string[];
  doc.text(hoursLines, col2X, y + 34.5, { lineHeightFactor: 1.3 });

  // Column 3: Dubai Office
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.3);
  doc.text('DUBAI HEAD OFFICE', col3X, y + 7.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(DUBAI_OFFICE_CONTACT.company, col3X, y + 13.5);

  doc.setTextColor(209, 213, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  const dubaiAddr = doc.splitTextToSize(
    `${DUBAI_OFFICE_CONTACT.poBox}, ${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.cityCountry}`,
    innerColW
  ) as string[];
  doc.text(dubaiAddr, col3X, y + 19, { lineHeightFactor: 1.35 });
  doc.text(`${DUBAI_OFFICE_CONTACT.contactName}`, col3X, y + 29.5);
  doc.text(`Tel: ${DUBAI_OFFICE_CONTACT.phoneDisplay}`, col3X, y + 34.5);
  doc.text(DUBAI_OFFICE_CONTACT.email, col3X, y + 39.5);

  // -------------------------------------------------------------------------
  // 6. Document Footer
  // -------------------------------------------------------------------------
  doc.setDrawColor(217, 216, 208);
  doc.setLineWidth(0.3);
  doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  doc.setTextColor(82, 88, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(
    `Mahi Group  ·  Mahi Enterprises  ·  ${WEBSITE_DOMAIN}  ·  Offline Executive Profile`,
    margin,
    pageHeight - 8
  );

  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.text(
    `ISO Cert: ${ISO_CERTIFICATE_DATA.certificateNumber}  ·  Issued ${generatedDate}`,
    pageWidth - margin,
    pageHeight - 8,
    { align: 'right' }
  );

  return doc;
}

export async function downloadDirectorProfilePdf(): Promise<void> {
  const doc = await buildDirectorProfileDocument();
  doc.save(DIRECTOR_PROFILE_FILENAME);
}
