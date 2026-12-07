import { jsPDF } from 'jspdf';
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

async function buildBrochureDocument(): Promise<jsPDF> {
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

  return doc;
}

export async function createBrochurePdfBlobUrl(): Promise<string> {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (isOffline) {
    const cachedBlob = await readCachedBrochureBlob();
    if (cachedBlob) {
      return URL.createObjectURL(cachedBlob);
    }
  }

  try {
    const doc = await buildBrochureDocument();
    const blob = doc.output('blob');
    void storeGeneratedBrochureInCache(blob);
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

export async function downloadPremiumBrochurePdf(): Promise<void> {
  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;

  if (isOffline) {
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
    const doc = await buildBrochureDocument();
    const blob = doc.output('blob');
    void storeGeneratedBrochureInCache(blob);
    doc.save(BROCHURE_FILENAME);
  } catch {
    const link = document.createElement('a');
    link.href = STATIC_BROCHURE_PDF_URL;
    link.download = BROCHURE_FILENAME;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
