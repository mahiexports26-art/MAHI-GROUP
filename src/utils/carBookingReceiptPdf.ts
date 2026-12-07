import { jsPDF } from 'jspdf';
import { PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { VerifiedBookingReceipt } from './carBookingTypes';

function formatInrAscii(amount: number): string {
  return `INR ${Math.round(amount).toLocaleString('en-IN')}`;
}

function cleanPdfText(input: string | undefined): string {
  if (!input) return '—';
  // Replace non-Latin-1 glyphs (e.g. ₹) with safe PDF Helvetica text
  return input
    .replace(/₹/g, 'INR ')
    .replace(/•/g, '*')
    .replace(/[—–]/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .trim() || '—';
}

export function downloadCarBookingReceiptPdf(receipt: VerifiedBookingReceipt): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  // Obsidian header band
  doc.setFillColor(18, 20, 23);
  doc.rect(0, 0, pageWidth, 42, 'F');

  // Champagne gold accent stripe
  doc.setFillColor(154, 91, 19);
  doc.rect(0, 42, pageWidth, 2.2, 'F');

  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('MAHI GROUP  |  PREMIUM CARS & FLEET DESK', margin, 16);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(19);
  doc.text('Vehicle Booking Payment Receipt', margin, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(200, 204, 212);
  const modeLabel =
    receipt.gatewayMode === 'live-razorpay'
      ? 'VERIFIED LIVE GATEWAY PAYMENT'
      : 'SANDBOX / TEST MODE RESERVATION VOUCHER';
  doc.text(modeLabel, margin, 34);

  // Reference block right-aligned inside header
  doc.setTextColor(214, 158, 86);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(cleanPdfText(receipt.bookingRef), pageWidth - margin, 25, { align: 'right' });
  doc.setTextColor(190, 196, 206);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const dateLabel = new Date(receipt.paidAtIso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  doc.text(cleanPdfText(dateLabel), pageWidth - margin, 32, { align: 'right' });

  let y = 56;

  // Status summary box
  doc.setFillColor(242, 249, 245);
  doc.setDrawColor(30, 107, 67);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentWidth, 20, 2, 2, 'FD');

  doc.setTextColor(30, 107, 67);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(
    receipt.gatewayMode === 'live-razorpay'
      ? 'PAYMENT CONFIRMED'
      : 'BOOKING AUTHORIZED (SANDBOX RECEIPT)',
    margin + 6,
    y + 8
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  doc.text(
    `Transaction ID: ${cleanPdfText(receipt.transactionId)}   |   Order ID: ${cleanPdfText(receipt.orderId)}`,
    margin + 6,
    y + 14.5
  );

  y += 30;

  // Helper to render key-value rows
  const renderSection = (title: string, rows: Array<[string, string]>) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(154, 91, 19);
    doc.text(title.toUpperCase(), margin, y);
    y += 2.5;
    doc.setDrawColor(227, 226, 220);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6.5;

    for (const [label, value] of rows) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(82, 88, 102);
      doc.text(cleanPdfText(label), margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(18, 20, 23);
      const wrapped = doc.splitTextToSize(cleanPdfText(value), contentWidth - 58);
      doc.text(wrapped, margin + 58, y);
      y += Math.max(6.2, wrapped.length * 4.8 + 1.8);
    }
    y += 5;
  };

  renderSection('Vehicle & Booking Plan', [
    ['Vehicle', receipt.vehicle.title],
    ['Reference Code', receipt.vehicle.referenceCode],
    ['Details', receipt.vehicle.subtitle || 'Premium Cars Division'],
    [
      'Booking Plan',
      receipt.tier === 'chauffeur-day'
        ? `${receipt.tierLabel} (${receipt.rentalDays} day${receipt.rentalDays > 1 ? 's' : ''})`
        : receipt.tierLabel,
    ],
    ['Preferred Date', receipt.customer.pickupDate],
    ['City / Delivery Hub', receipt.customer.pickupCity],
  ]);

  renderSection('Client Information', [
    ['Full Name', receipt.customer.fullName],
    ['Email', receipt.customer.email],
    ['Phone', receipt.customer.phone],
    ...(receipt.customer.notes ? ([['Special Notes', receipt.customer.notes]] as Array<[string, string]>) : []),
  ]);

  // Payment breakdown card
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(154, 91, 19);
  doc.text('PAYMENT BREAKDOWN', margin, y);
  y += 3;

  const boxHeight = receipt.gstInr > 0 ? 44 : 36;
  doc.setFillColor(247, 247, 244);
  doc.setDrawColor(227, 226, 220);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

  let py = y + 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 81, 92);
  doc.text('Payment Method', margin + 6, py);
  doc.setTextColor(18, 20, 23);
  doc.setFont('helvetica', 'bold');
  const methodPrefix =
    receipt.method === 'upi'
      ? 'UPI'
      : receipt.method === 'international'
        ? 'International'
        : 'Card';
  const formatSettledAscii = (amt: number) =>
    `${receipt.settlementCurrency} ${Math.round(amt).toLocaleString(
      receipt.settlementCurrency === 'INR' ? 'en-IN' : 'en-US'
    )}`;

  doc.text(
    cleanPdfText(`${methodPrefix} - ${receipt.instrumentLabel}`),
    pageWidth - margin - 6,
    py,
    { align: 'right' }
  );

  py += 7;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(75, 81, 92);
  doc.text(`Base Amount (${receipt.settlementCurrency})`, margin + 6, py);
  doc.setTextColor(18, 20, 23);
  doc.text(formatSettledAscii(receipt.settlementAmount), pageWidth - margin - 6, py, {
    align: 'right',
  });

  if (receipt.settlementGst > 0) {
    py += 7;
    doc.setTextColor(75, 81, 92);
    doc.text('GST (5% Chauffeur Charter)', margin + 6, py);
    doc.setTextColor(18, 20, 23);
    doc.text(formatSettledAscii(receipt.settlementGst), pageWidth - margin - 6, py, {
      align: 'right',
    });
  }

  py += 4;
  doc.setDrawColor(210, 208, 200);
  doc.line(margin + 6, py, pageWidth - margin - 6, py);

  py += 7.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(18, 20, 23);
  doc.text(`Total Settled (${receipt.settlementCurrency})`, margin + 6, py);
  doc.setTextColor(154, 91, 19);
  const totalLine =
    receipt.settlementCurrency !== 'INR'
      ? `${formatSettledAscii(receipt.settlementTotal)}  (${formatInrAscii(receipt.totalInr)})`
      : receipt.displayCurrency !== 'INR'
        ? `${formatInrAscii(receipt.totalInr)}  (approx. ${cleanPdfText(receipt.displayTotalLabel)})`
        : formatInrAscii(receipt.totalInr);
  doc.text(totalLine, pageWidth - margin - 6, py, { align: 'right' });

  y += boxHeight + 12;

  // Policy & concierge contact note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(96, 102, 112);
  const disclaimer =
    receipt.gatewayMode === 'live-razorpay'
      ? 'Token holds are 100% refundable within 7 days or fully adjustable against final invoice. No full card numbers or CVV codes are stored by Mahi Group.'
      : 'Note: This receipt was generated in Sandbox / Test Mode before live merchant gateway keys were enabled. No live card or bank account charge occurred. Present this reference to our Premium Cars Desk to finalize delivery or live settlement.';
  doc.text(doc.splitTextToSize(disclaimer, contentWidth), margin, y);

  // Footer
  const footerY = 278;
  doc.setDrawColor(227, 226, 220);
  doc.line(margin, footerY - 6, pageWidth - margin, footerY - 6);
  doc.setFontSize(8);
  doc.setTextColor(82, 88, 102);
  doc.text(
    `Premium Cars Desk: ${PREMIUM_CARS_CONTACT.name}  |  ${PREMIUM_CARS_CONTACT.phoneDisplay}  |  ${PREMIUM_CARS_CONTACT.email}`,
    margin,
    footerY
  );
  doc.text('Mahi Group Enterprises', pageWidth - margin, footerY, { align: 'right' });

  const safeFilename = `Mahi-Group-Receipt-${receipt.bookingRef.replace(/[^a-zA-Z0-9-]/g, '')}.pdf`;
  doc.save(safeFilename);
}
