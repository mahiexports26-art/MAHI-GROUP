import { jsPDF } from 'jspdf';
import type { EscrowAuditEvent, EscrowDocument } from './clientPortalTypes';

function safePdfAscii(value: string): string {
  return value
    .replace(/₹/g, 'INR ')
    .replace(/•/g, '*')
    .replace(/–|—/g, '-')
    .replace(/·/g, '|')
    .replace(/→/g, '->')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function downloadVerifiedEscrowPdf(
  document: EscrowDocument,
  watermarkStamp: string,
  auditEvent: EscrowAuditEvent
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentW = pageW - marginX * 2;

  // Obsidian executive header band
  doc.setFillColor(18, 20, 23);
  doc.rect(0, 0, pageW, 38, 'F');
  doc.setFillColor(154, 91, 19);
  doc.rect(0, 38, pageW, 1.8, 'F');

  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('MAHI GROUP  |  MAHI ENTERPRISES  |  NAJMAT GROUP LLC (DUBAI)', marginX, 12);

  doc.setTextColor(247, 247, 244);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('REAL ESTATE ESCROW VERIFICATION DOSSIER', marginX, 22);

  doc.setTextColor(203, 209, 219);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('ISO 9001:2015 Certified  |  www.mahi-group.com  |  info@mahi-group.com', marginX, 30);

  // Document ref badge on right of header
  doc.setTextColor(242, 183, 102);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text(safePdfAscii(document.documentCode), pageW - marginX, 20, { align: 'right' });
  doc.setTextColor(203, 209, 219);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `STATUS: ${safePdfAscii(document.status.toUpperCase())}`,
    pageW - marginX,
    27,
    { align: 'right' }
  );

  // Subtle diagonal verification watermark stamp bar
  let y = 48;
  doc.setFillColor(250, 249, 245);
  doc.setDrawColor(214, 158, 86);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, y, contentW, 11, 1.5, 1.5, 'FD');
  doc.setTextColor(138, 79, 14);
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.8);
  doc.text(safePdfAscii(watermarkStamp), marginX + 4, y + 6.7);

  // Document Title & Property
  y += 19;
  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  const titleLines = doc.splitTextToSize(safePdfAscii(document.title), contentW);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 5.8 + 1.5;

  doc.setTextColor(82, 88, 102);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(safePdfAscii(document.propertyTitle), marginX, y);
  y += 7;

  // Hairline rule
  doc.setDrawColor(227, 226, 220);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageW - marginX, y);
  y += 7;

  // Key metadata grid (2 columns)
  const metaRows: Array<[string, string]> = [
    ['Client Organization', safePdfAscii(document.clientOrganization)],
    ['Jurisdiction', safePdfAscii(document.jurisdiction)],
    ['Regulator Reference', safePdfAscii(document.regulatorRef)],
    ['Escrow Trustee Bank', safePdfAscii(document.escrowBank)],
    ['Escrow Account (Masked)', safePdfAscii(document.escrowAccountMasked)],
    ['Total Contract Value', safePdfAscii(document.totalValueFormatted)],
    ['Issued Date', safePdfAscii(document.issuedDate)],
    ['Document Scope', `${document.pageCount} pages (${safePdfAscii(document.fileSizeLabel)})`],
  ];

  const colW = (contentW - 6) / 2;
  for (let i = 0; i < metaRows.length; i += 2) {
    const [leftLabel, leftVal] = metaRows[i];
    const rightPair = metaRows[i + 1];

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.setTextColor(154, 91, 19);
    doc.text(leftLabel.toUpperCase(), marginX, y);
    if (rightPair) {
      doc.text(rightPair[0].toUpperCase(), marginX + colW + 6, y);
    }

    y += 4.3;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(18, 20, 23);
    doc.text(doc.splitTextToSize(leftVal, colW), marginX, y);
    if (rightPair) {
      doc.text(doc.splitTextToSize(rightPair[1], colW), marginX + colW + 6, y);
    }
    y += 8.2;
  }

  // Executive Summary
  y += 2;
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(227, 226, 220);
  const summaryLines = doc.splitTextToSize(safePdfAscii(document.summary), contentW - 8);
  const summaryBoxH = summaryLines.length * 4.6 + 11;
  doc.roundedRect(marginX, y, contentW, summaryBoxH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(154, 91, 19);
  doc.text('EXECUTIVE SUMMARY', marginX + 4, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(55, 65, 81);
  doc.text(summaryLines, marginX + 4, y + 11.2);
  y += summaryBoxH + 8;

  // Escrow Balance Progress Bar
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(18, 20, 23);
  doc.text(
    `ESCROW DISBURSEMENT SPLIT  -  RELEASED ${document.releasedPct}%  |  HELD ${document.heldPct}%`,
    marginX,
    y
  );
  y += 3.5;
  doc.setFillColor(232, 230, 223);
  doc.roundedRect(marginX, y, contentW, 4, 1, 1, 'F');
  const releasedW = Math.max(0, Math.min(contentW, (contentW * document.releasedPct) / 100));
  if (releasedW > 0) {
    doc.setFillColor(18, 96, 50);
    doc.roundedRect(marginX, y, releasedW, 4, 1, 1, 'F');
  }
  y += 11;

  // Tranche Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(18, 20, 23);
  doc.text('MILESTONE TRANCHE SCHEDULE', marginX, y);
  y += 4;

  // Table header
  doc.setFillColor(18, 20, 23);
  doc.rect(marginX, y, contentW, 7.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(242, 183, 102);
  doc.text('TRANCHE', marginX + 3, y + 4.9);
  doc.text('MILESTONE GATE', marginX + 34, y + 4.9);
  doc.text('SHARE', marginX + 116, y + 4.9, { align: 'right' });
  doc.text('AMOUNT', marginX + 148, y + 4.9, { align: 'right' });
  doc.text('STATE', pageW - marginX - 3, y + 4.9, { align: 'right' });
  y += 7.5;

  document.tranches.forEach((tranche, idx) => {
    const rowH = 8.5;
    if (idx % 2 === 1) {
      doc.setFillColor(250, 249, 245);
      doc.rect(marginX, y, contentW, rowH, 'F');
    }
    doc.setDrawColor(227, 226, 220);
    doc.line(marginX, y + rowH, pageW - marginX, y + rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(18, 20, 23);
    doc.text(safePdfAscii(tranche.label), marginX + 3, y + 5.4);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(75, 81, 92);
    const milestoneText = safePdfAscii(tranche.milestone).slice(0, 48);
    doc.text(milestoneText, marginX + 34, y + 5.4);

    doc.setFont('courier', 'normal');
    doc.setTextColor(18, 20, 23);
    doc.text(`${tranche.percentage}%`, marginX + 116, y + 5.4, { align: 'right' });
    doc.text(safePdfAscii(tranche.amountFormatted), marginX + 148, y + 5.4, { align: 'right' });

    if (tranche.status === 'released') {
      doc.setTextColor(18, 96, 50);
    } else if (tranche.status === 'held') {
      doc.setTextColor(154, 91, 19);
    } else {
      doc.setTextColor(82, 88, 102);
    }
    doc.setFont('helvetica', 'bold');
    doc.text(tranche.status.toUpperCase(), pageW - marginX - 3, y + 5.4, { align: 'right' });
    y += rowH;
  });

  // Authorized Signatories
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(18, 20, 23);
  doc.text('AUTHORIZED SIGNATORIES & WITNESSES', marginX, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  document.signatories.forEach((sig, i) => {
    doc.text(`${i + 1}. ${safePdfAscii(sig)}`, marginX + 2, y);
    y += 5;
  });

  // Integrity & Audit Receipt Box
  y += 5;
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(180, 178, 170);
  doc.roundedRect(marginX, y, contentW, 24, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(18, 20, 23);
  doc.text('CRYPTOGRAPHIC INTEGRITY & ACCESS AUDIT RECEIPT', marginX + 4, y + 5.8);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(75, 81, 92);
  doc.text(`SHA-256: ${document.sha256Fingerprint}`, marginX + 4, y + 11.4);
  doc.text(
    `Audit ID: ${safePdfAscii(auditEvent.auditId)}  |  Accessed By: ${safePdfAscii(
      auditEvent.actorName
    )} (${safePdfAscii(auditEvent.actorOrg)})`,
    marginX + 4,
    y + 16.4
  );
  doc.text(
    `Timestamp: ${safePdfAscii(auditEvent.timestampIso)}  |  Action: ${safePdfAscii(
      auditEvent.action
    )}`,
    marginX + 4,
    y + 21.1
  );

  // Footer
  doc.setDrawColor(227, 226, 220);
  doc.line(marginX, pageH - 16, pageW - marginX, pageH - 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(106, 112, 124);
  doc.text(
    'Confidential client portal extract issued by Mahi Group (Mahi Enterprises / Najmat Group LLC). Verify originals with Escrow Trustee Bank.',
    marginX,
    pageH - 10.5
  );
  doc.text('Page 1 of 1', pageW - marginX, pageH - 10.5, { align: 'right' });

  const safeCode = document.documentCode.replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `MahiGroup_${safeCode}_${auditEvent.auditId}.pdf`;
  doc.save(filename);
  return filename;
}
