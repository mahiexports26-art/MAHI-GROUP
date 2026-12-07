import { jsPDF } from 'jspdf';
import {
  DIRECTOR_CONTACT,
  ISO_CERTIFICATE_DATA,
  OFFICE_LOCATION,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import { CurrencyCode, convertFromInr, formatCurrencyFromInr } from './currency';

export interface RoiTimelinePoint {
  monthLabel: string;
  conventionalCost: number;
  mahiCost: number;
  netSavings: number;
  conventionalInr: number;
  mahiInr: number;
  netSavingsInr: number;
}

export interface RoiPillarPoint {
  pillar: string;
  conventionalCost: number;
  mahiCost: number;
  conventionalInr: number;
  mahiInr: number;
}

export interface RoiReportPayload {
  generatedAtIso: string;
  currency: CurrencyCode;
  marketScenarioLabel: string;
  projectionModelLabel: string;
  projectionModelNote: string;
  industryLabel: string;
  tierLabel: string;
  headcount: number;
  attritionPct: number;
  retentionPct: number;
  horizonMonths: number;
  monthlyRecruitmentSavedInr: number;
  monthlyComplianceSavedInr: number;
  totalMonthlySavingsInr: number;
  totalAnnualSavingsInr: number;
  horizonNetSavingsInr: number;
  roiEfficiencyPct: number;
  daysSaved: number;
  turnoverDropPercent: number;
  recruitmentSharePct: number;
  complianceSharePct: number;
  timelineSeries: RoiTimelinePoint[];
  pillarData: RoiPillarPoint[];
}

/**
 * Formats currency using ASCII-safe prefixes so jsPDF built-in fonts
 * render cleanly without missing-glyph issues on Unicode symbols.
 */
function formatPdfMoneyFromInr(amountInr: number, currency: CurrencyCode): string {
  const converted = convertFromInr(amountInr, currency);
  if (currency === 'INR') {
    if (converted >= 10_000_000) {
      return `INR ${(converted / 10_000_000).toFixed(2)} Cr`;
    }
    if (converted >= 100_000) {
      return `INR ${(converted / 100_000).toFixed(2)} L`;
    }
    return `INR ${Math.round(converted).toLocaleString('en-IN')}`;
  }
  if (converted >= 1_000_000) {
    return `${currency} ${(converted / 1_000_000).toFixed(2)}M`;
  }
  if (currency === 'USD') {
    return `USD $${Math.round(converted).toLocaleString('en-US')}`;
  }
  return `${currency} ${Math.round(converted).toLocaleString('en-US')}`;
}

function sanitizeFilenameSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function buildReportFilename(
  payload: RoiReportPayload,
  ext: 'pdf' | 'csv' | 'json'
): string {
  const dateTag = payload.generatedAtIso.slice(0, 10);
  const sectorSlug = sanitizeFilenameSlug(payload.industryLabel) || 'manpower';
  return `Mahi-Manpower-ROI-${sectorSlug}-${payload.headcount}p-${payload.horizonMonths}m-${dateTag}.${ext}`;
}

export interface RoiMonetaryFigure {
  inr: number;
  converted: number;
  formatted: string;
}

export interface RoiStructuredExportDocument {
  schemaVersion: '1.0';
  reportTitle: string;
  generatedAt: string;
  currency: CurrencyCode;
  issuer: {
    company: string;
    isoCertificate: string;
    domain: string;
    contactPhone: string;
    contactEmail: string;
    office: string;
  };
  inputs: {
    marketScenario: string;
    projectionModel: string;
    projectionModelNote: string;
    industrySector: string;
    crewCategory: string;
    workforceHeadcount: number;
    baselineAnnualAttritionPct: number;
    targetRetentionPct: number;
    horizonMonths: number;
  };
  projectedOutputs: {
    estimatedAnnualSavings: RoiMonetaryFigure;
    horizonNetSavings: RoiMonetaryFigure;
    monthlyCostReduction: RoiMonetaryFigure;
    monthlyRecruitmentSavings: RoiMonetaryFigure;
    monthlyComplianceRetentionSavings: RoiMonetaryFigure;
    projectedRoiEfficiencyPct: number;
    mobilizationDaysSaved: number;
    turnoverReductionPct: number;
    savingsSplitPct: {
      recruitment: number;
      compliance: number;
    };
  };
  annualCostPillars: {
    pillar: string;
    conventional: { inr: number; converted: number };
    mahiTurnkey: { inr: number; converted: number };
    annualSavings: { inr: number; converted: number };
  }[];
  cumulativeTimeline: {
    month: string;
    conventionalCumulative: { inr: number; converted: number };
    mahiTurnkeyCumulative: { inr: number; converted: number };
    cumulativeNetSavings: { inr: number; converted: number };
  }[];
}

function toMonetaryFigure(amountInr: number, currency: CurrencyCode): RoiMonetaryFigure {
  return {
    inr: Math.round(amountInr),
    converted: Math.round(convertFromInr(amountInr, currency) * 100) / 100,
    formatted: formatCurrencyFromInr(amountInr, currency),
  };
}

export function buildManpowerRoiStructuredData(
  payload: RoiReportPayload
): RoiStructuredExportDocument {
  return {
    schemaVersion: '1.0',
    reportTitle: 'Mahi Group India — Manpower Recruitment ROI Simulation',
    generatedAt: payload.generatedAtIso,
    currency: payload.currency,
    issuer: {
      company: 'Mahi Group India',
      isoCertificate: ISO_CERTIFICATE_DATA.certificateNumber,
      domain: WEBSITE_DOMAIN,
      contactPhone: DIRECTOR_CONTACT.phoneDisplay,
      contactEmail: DIRECTOR_CONTACT.email,
      office: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
    },
    inputs: {
      marketScenario: payload.marketScenarioLabel,
      projectionModel: payload.projectionModelLabel,
      projectionModelNote: payload.projectionModelNote,
      industrySector: payload.industryLabel,
      crewCategory: payload.tierLabel,
      workforceHeadcount: payload.headcount,
      baselineAnnualAttritionPct: payload.attritionPct,
      targetRetentionPct: payload.retentionPct,
      horizonMonths: payload.horizonMonths,
    },
    projectedOutputs: {
      estimatedAnnualSavings: toMonetaryFigure(payload.totalAnnualSavingsInr, payload.currency),
      horizonNetSavings: toMonetaryFigure(payload.horizonNetSavingsInr, payload.currency),
      monthlyCostReduction: toMonetaryFigure(payload.totalMonthlySavingsInr, payload.currency),
      monthlyRecruitmentSavings: toMonetaryFigure(
        payload.monthlyRecruitmentSavedInr,
        payload.currency
      ),
      monthlyComplianceRetentionSavings: toMonetaryFigure(
        payload.monthlyComplianceSavedInr,
        payload.currency
      ),
      projectedRoiEfficiencyPct: payload.roiEfficiencyPct,
      mobilizationDaysSaved: payload.daysSaved,
      turnoverReductionPct: payload.turnoverDropPercent,
      savingsSplitPct: {
        recruitment: payload.recruitmentSharePct,
        compliance: payload.complianceSharePct,
      },
    },
    annualCostPillars: payload.pillarData.map((pillarRow) => ({
      pillar: pillarRow.pillar,
      conventional: {
        inr: Math.round(pillarRow.conventionalInr),
        converted: Math.round(pillarRow.conventionalCost * 100) / 100,
      },
      mahiTurnkey: {
        inr: Math.round(pillarRow.mahiInr),
        converted: Math.round(pillarRow.mahiCost * 100) / 100,
      },
      annualSavings: {
        inr: Math.round(Math.max(0, pillarRow.conventionalInr - pillarRow.mahiInr)),
        converted:
          Math.round(Math.max(0, pillarRow.conventionalCost - pillarRow.mahiCost) * 100) / 100,
      },
    })),
    cumulativeTimeline: payload.timelineSeries.map((pt) => ({
      month: pt.monthLabel,
      conventionalCumulative: {
        inr: Math.round(pt.conventionalInr),
        converted: Math.round(pt.conventionalCost * 100) / 100,
      },
      mahiTurnkeyCumulative: {
        inr: Math.round(pt.mahiInr),
        converted: Math.round(pt.mahiCost * 100) / 100,
      },
      cumulativeNetSavings: {
        inr: Math.round(pt.netSavingsInr),
        converted: Math.round(pt.netSavings * 100) / 100,
      },
    })),
  };
}

export function downloadManpowerRoiReportJson(payload: RoiReportPayload): {
  filename: string;
  data: RoiStructuredExportDocument;
} {
  const data = buildManpowerRoiStructuredData(payload);
  const formattedJson = JSON.stringify(data, null, 2);
  const blob = new Blob([formattedJson], { type: 'application/json;charset=utf-8;' });
  const filename = buildReportFilename(payload, 'json');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { filename, data };
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw) && typeof value === 'string';
  const safe = needsFormulaGuard ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function downloadManpowerRoiReportCsv(payload: RoiReportPayload): string {
  const rows: (string | number)[][] = [
    ['Mahi Group India — Manpower Recruitment ROI Projection Report'],
    ['Generated At', payload.generatedAtIso],
    ['Display Currency', payload.currency],
    [],
    ['INPUT PARAMETERS', 'VALUE', 'NOTES'],
    ['What-If Market Scenario', payload.marketScenarioLabel, ''],
    ['Projection Model', payload.projectionModelLabel, payload.projectionModelNote],
    ['Industry Sector', payload.industryLabel, ''],
    ['Crew Skill Category', payload.tierLabel, ''],
    ['Workforce Size', `${payload.headcount} personnel`, ''],
    ['In-House Annual Attrition', `${payload.attritionPct}%`, 'Baseline turnover assumption'],
    ['Target Workforce Retention', `${payload.retentionPct}%`, 'Mahi turnkey retention target'],
    ['Projection Horizon', `${payload.horizonMonths} Months`, ''],
    [],
    ['KEY PROJECTED ROI OUTPUTS', `AMOUNT (${payload.currency})`, 'METRIC / BENCHMARK'],
    [
      'Estimated Annual Savings',
      formatCurrencyFromInr(payload.totalAnnualSavingsInr, payload.currency),
      `${payload.horizonMonths}M Net: ${formatCurrencyFromInr(payload.horizonNetSavingsInr, payload.currency)}`,
    ],
    [
      'Monthly Cost Reduction',
      formatCurrencyFromInr(payload.totalMonthlySavingsInr, payload.currency),
      `Turnover Reduction: -${payload.turnoverDropPercent}%`,
    ],
    [
      'Projected ROI Efficiency',
      `+${payload.roiEfficiencyPct}%`,
      `Recruitment ${payload.recruitmentSharePct}% / Compliance ${payload.complianceSharePct}%`,
    ],
    ['Mobilization Time Saved', `${payload.daysSaved} days faster`, '48-Hr Replacement SLA'],
    [
      'Monthly Recruitment Savings',
      formatCurrencyFromInr(payload.monthlyRecruitmentSavedInr, payload.currency),
      'Sourcing, trade-testing & onboarding',
    ],
    [
      'Monthly Compliance & Retention Savings',
      formatCurrencyFromInr(payload.monthlyComplianceSavedInr, payload.currency),
      'PF/ESIC administration & downtime prevention',
    ],
    [],
    [
      'ANNUAL COST PILLAR BREAKDOWN',
      `CONVENTIONAL (${payload.currency})`,
      `MAHI TURNKEY (${payload.currency})`,
      `ANNUAL SAVINGS (${payload.currency})`,
    ],
    ...payload.pillarData.map((p) => [
      p.pillar,
      Math.round(p.conventionalCost),
      Math.round(p.mahiCost),
      Math.round(Math.max(0, p.conventionalCost - p.mahiCost)),
    ]),
    [],
    [
      'CUMULATIVE TIMELINE PROJECTION',
      `CONVENTIONAL CUMULATIVE (${payload.currency})`,
      `MAHI TURNKEY CUMULATIVE (${payload.currency})`,
      `CUMULATIVE NET SAVINGS (${payload.currency})`,
    ],
    ...payload.timelineSeries.map((pt) => [
      pt.monthLabel,
      Math.round(pt.conventionalCost),
      Math.round(pt.mahiCost),
      Math.round(pt.netSavings),
    ]),
  ];

  const csvBody = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const filename = buildReportFilename(payload, 'csv');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function downloadManpowerRoiReportPdf(payload: RoiReportPayload): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // Header Band
  doc.setFillColor(18, 20, 23); // #121417
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(214, 158, 86); // #D69E56
  doc.rect(0, 34, pageWidth, 1.4, 'F');

  doc.setTextColor(242, 183, 102);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('MAHI GROUP INDIA  |  ISO 9001:2015 CERTIFIED', margin, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.text('Manpower Recruitment ROI Projection', margin, 20.5);

  doc.setTextColor(203, 209, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    `Scenario: ${payload.marketScenarioLabel}  |  Model: ${payload.projectionModelLabel}  |  Currency: ${payload.currency}`,
    margin,
    27.5
  );

  let cursorY = 42;

  // Section 1: Simulation Parameters Summary Box
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(217, 216, 208);
  doc.roundedRect(margin, cursorY, contentWidth, 27, 2, 2, 'FD');

  doc.setTextColor(154, 91, 19);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SIMULATION PARAMETERS', margin + 4, cursorY + 6);

  const colW = contentWidth / 3;
  const paramPairs: [string, string, number, number][] = [
    ['Industry Sector', payload.industryLabel, 0, 0],
    ['Crew Category', payload.tierLabel, 1, 0],
    ['Workforce Size', `${payload.headcount} personnel`, 2, 0],
    ['Attrition / Retention', `${payload.attritionPct}% / ${payload.retentionPct}% target`, 0, 1],
    ['Projection Horizon', `${payload.horizonMonths} Months`, 1, 1],
    ['Projection Mode', payload.projectionModelLabel, 2, 1],
  ];

  for (const [k, v, col, row] of paramPairs) {
    const px = margin + 4 + col * colW;
    const py = cursorY + 12 + row * 8.5;
    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(k, px, py);
    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text(v.slice(0, 28), px, py + 3.6);
  }

  cursorY += 32;

  // Section 2: 4 KPI Cards
  const kpiGap = 3;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiCards = [
    {
      label: 'ANNUAL SAVINGS',
      value: formatPdfMoneyFromInr(payload.totalAnnualSavingsInr, payload.currency),
      sub: `${payload.horizonMonths}M: ${formatPdfMoneyFromInr(payload.horizonNetSavingsInr, payload.currency)}`,
      highlight: true,
    },
    {
      label: 'MONTHLY SAVINGS',
      value: formatPdfMoneyFromInr(payload.totalMonthlySavingsInr, payload.currency),
      sub: `-${payload.turnoverDropPercent}% turnover drop`,
      highlight: false,
    },
    {
      label: 'PROJECTED ROI',
      value: `+${payload.roiEfficiencyPct}%`,
      sub: `Split: ${payload.recruitmentSharePct}% / ${payload.complianceSharePct}%`,
      highlight: false,
    },
    {
      label: 'MOBILIZATION SLA',
      value: `${payload.daysSaved} days faster`,
      sub: '48-Hr Backup Replacement',
      highlight: false,
    },
  ];

  kpiCards.forEach((card, idx) => {
    const x = margin + idx * (kpiW + kpiGap);
    if (card.highlight) {
      doc.setFillColor(250, 247, 240);
      doc.setDrawColor(154, 91, 19);
    } else {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(217, 216, 208);
    }
    doc.roundedRect(x, cursorY, kpiW, 21, 1.8, 1.8, 'FD');

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text(card.label, x + 3, cursorY + 5.5);

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(card.value, x + 3, cursorY + 12.2);

    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text(card.sub, x + 3, cursorY + 17.5);
  });

  cursorY += 27;

  // Section 3: Annual Cost Pillars Comparison Table
  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Annual Recruitment & Operations Cost Pillars', margin, cursorY);
  cursorY += 3.5;

  // Table Header
  doc.setFillColor(18, 20, 23);
  doc.rect(margin, cursorY, contentWidth, 7.5, 'F');
  doc.setTextColor(242, 183, 102);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('COST PILLAR', margin + 3, cursorY + 5);
  doc.text('CONVENTIONAL IN-HOUSE', margin + 76, cursorY + 5);
  doc.text('MAHI TURNKEY', margin + 122, cursorY + 5);
  doc.text('NET SAVINGS', margin + 158, cursorY + 5);
  cursorY += 7.5;

  payload.pillarData.forEach((row, idx) => {
    const rowH = 8.2;
    doc.setFillColor(idx % 2 === 0 ? 255 : 247, idx % 2 === 0 ? 255 : 247, idx % 2 === 0 ? 255 : 244);
    doc.setDrawColor(227, 226, 220);
    doc.rect(margin, cursorY, contentWidth, rowH, 'FD');

    const savingsInr = Math.max(0, row.conventionalInr - row.mahiInr);

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(row.pillar, margin + 3, cursorY + 5.3);

    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.text(formatPdfMoneyFromInr(row.conventionalInr, payload.currency), margin + 76, cursorY + 5.3);

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoneyFromInr(row.mahiInr, payload.currency), margin + 122, cursorY + 5.3);

    doc.setTextColor(30, 107, 67);
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoneyFromInr(savingsInr, payload.currency), margin + 158, cursorY + 5.3);

    cursorY += rowH;
  });

  cursorY += 8;

  // Section 4: Cumulative Timeline Projection Table (sample up to 12 checkpoints cleanly)
  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Cumulative Horizon Schedule (${payload.horizonMonths} Months)`, margin, cursorY);
  cursorY += 3.5;

  doc.setFillColor(18, 20, 23);
  doc.rect(margin, cursorY, contentWidth, 7.5, 'F');
  doc.setTextColor(242, 183, 102);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('MONTH', margin + 3, cursorY + 5);
  doc.text('CONVENTIONAL CUMULATIVE', margin + 36, cursorY + 5);
  doc.text('MAHI TURNKEY CUMULATIVE', margin + 96, cursorY + 5);
  doc.text('CUMULATIVE NET SAVINGS', margin + 148, cursorY + 5);
  cursorY += 7.5;

  // If 24M, show every 2nd month + M1 & final month so it fits cleanly on 1 executive A4 page
  const scheduleRows =
    payload.timelineSeries.length > 12
      ? payload.timelineSeries.filter(
          (_, i) => i === 0 || (i + 1) % 2 === 0 || i === payload.timelineSeries.length - 1
        )
      : payload.timelineSeries;

  scheduleRows.forEach((pt, idx) => {
    const rowH = 6.8;
    doc.setFillColor(idx % 2 === 0 ? 255 : 247, idx % 2 === 0 ? 255 : 247, idx % 2 === 0 ? 255 : 244);
    doc.setDrawColor(227, 226, 220);
    doc.rect(margin, cursorY, contentWidth, rowH, 'FD');

    doc.setTextColor(18, 20, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.text(pt.monthLabel, margin + 3, cursorY + 4.6);

    doc.setTextColor(82, 88, 102);
    doc.setFont('helvetica', 'normal');
    doc.text(formatPdfMoneyFromInr(pt.conventionalInr, payload.currency), margin + 36, cursorY + 4.6);

    doc.setTextColor(154, 91, 19);
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoneyFromInr(pt.mahiInr, payload.currency), margin + 96, cursorY + 4.6);

    doc.setTextColor(30, 107, 67);
    doc.setFont('helvetica', 'bold');
    doc.text(formatPdfMoneyFromInr(pt.netSavingsInr, payload.currency), margin + 148, cursorY + 4.6);

    cursorY += rowH;
  });

  // Footer
  const footerY = pageHeight - 16;
  doc.setDrawColor(217, 216, 208);
  doc.line(margin, footerY - 3, pageWidth - margin, footerY - 3);

  doc.setTextColor(82, 88, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(
    `ISO 9001:2015 Cert: ${ISO_CERTIFICATE_DATA.certificateNumber}  |  ${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
    margin,
    footerY + 1.5
  );
  doc.text(
    `Contact: ${DIRECTOR_CONTACT.phoneDisplay}  |  ${DIRECTOR_CONTACT.email}  |  ${WEBSITE_DOMAIN}`,
    margin,
    footerY + 5.8
  );

  const filename = buildReportFilename(payload, 'pdf');
  doc.save(filename);
  return filename;
}
