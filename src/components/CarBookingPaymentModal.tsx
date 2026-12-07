import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CarFront,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileDown,
  Globe,
  Loader2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { useCurrency } from '../currency/CurrencyContext';
import { PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { formatCurrencyFromInr } from '../utils/currency';
import { downloadCarBookingReceiptPdf } from '../utils/carBookingReceiptPdf';
import {
  BookingTier,
  buildSafeUpiIntentUri,
  CarBookingTarget,
  CardNetwork,
  computeClientBookingPricingInr,
  convertInrToSettlement,
  detectCardNetwork,
  formatCardNumberDisplay,
  formatExactInr,
  formatExpiryDisplay,
  formatSettlementAmount,
  InternationalChannel,
  isValidExpiry,
  isValidLuhn,
  mapDisplayToSettlementCurrency,
  PaymentMethod,
  SETTLEMENT_CURRENCIES,
  SettlementCurrency,
  UpiAppId,
  VerifiedBookingReceipt,
  VPA_PATTERN,
  WalletProvider,
} from '../utils/carBookingTypes';
import { ReceiptConfettiBurst } from './ReceiptConfettiBurst';
import { ResilientImage } from './ResilientImage';

interface GatewayConfigResponse {
  mode: 'live-razorpay' | 'sandbox';
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  upiMerchantVpa: string;
  upiMerchantName: string;
  supportedMethods?: PaymentMethod[];
  supportedCurrencies?: SettlementCurrency[];
}

interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (resp: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

type ModalStep = 'details' | 'payment' | 'receipt';
type UpiSubMode = 'vpa' | 'qr';
type ProcessingPhase = 'idle' | 'creating-order' | 'authorizing' | 'verifying' | 'done';

interface CarBookingPaymentModalProps {
  target: CarBookingTarget | null;
  onClose: () => void;
  onRequestCustomQuote?: (target: CarBookingTarget) => void;
}

const CITY_OPTIONS = [
  'Mumbai — Concierge Showroom',
  'Bangalore — Executive Hub',
  'Delhi NCR — VIP Delivery',
  'Hyderabad — Private Handover',
  'Dubai, UAE — Cross-Border Desk',
  'Custom Enclosed Carrier Delivery',
];

const UPI_HANDLES = ['@okhdfcbank', '@okaxis', '@okicici', '@ybl', '@paytm'];

const UPI_APPS: Array<{
  id: Exclude<UpiAppId, 'qr' | 'vpa'>;
  name: string;
  short: string;
  defaultHandle: string;
}> = [
  { id: 'gpay', name: 'Google Pay', short: 'GPay', defaultHandle: '@okaxis' },
  { id: 'phonepe', name: 'PhonePe', short: 'PhonePe', defaultHandle: '@ybl' },
  { id: 'paytm', name: 'Paytm UPI', short: 'Paytm', defaultHandle: '@paytm' },
  { id: 'bhim', name: 'BHIM UPI', short: 'BHIM', defaultHandle: '@upi' },
];

const SETTLEMENT_ORDER: SettlementCurrency[] = ['INR', 'AED', 'USD', 'GBP'];
const WIRE_REF_PATTERN = /^[a-zA-Z0-9._-]{4,36}$/;

const BILLING_COUNTRIES: Array<{ code: string; name: string }> = [
  { code: 'AE', name: 'United Arab Emirates (UAE)' },
  { code: 'GB', name: 'United Kingdom (UK)' },
  { code: 'US', name: 'United States' },
  { code: 'IN', name: 'India' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'QA', name: 'Qatar' },
  { code: 'KW', name: 'Kuwait' },
  { code: 'OM', name: 'Oman' },
  { code: 'BH', name: 'Bahrain' },
  { code: 'SG', name: 'Singapore' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
];

function defaultCountryForCurrency(code: SettlementCurrency): string {
  if (code === 'AED') return 'AE';
  if (code === 'GBP') return 'GB';
  if (code === 'USD') return 'US';
  return 'IN';
}

interface ModalCopy {
  kicker: string;
  title: string;
  closeLabel: string;
  stepDetails: string;
  stepPayment: string;
  stepConfirmed: string;
  planHeading: string;
  tiers: {
    tokenHold: { label: string; desc: string; rentalDesc: string };
    chauffeurDay: { label: string; desc: string };
    priorityLock: { label: string; desc: string };
    weeklyCharter: { label: string; desc: string };
  };
  daysLabel: string;
  baseLabel: string;
  gstLabel: string;
  totalLabel: string;
  inrSettlementNote: string;
  refundableNote: string;
  sandboxNotice: string;
  liveNotice: string;
  fullName: string;
  email: string;
  phone: string;
  pickupDate: string;
  pickupCity: string;
  notes: string;
  notesPlaceholder: string;
  continueToPay: string;
  preferQuote: string;
  editDetails: string;
  methodHeading: string;
  currencyHeading: string;
  currencyLabels: Record<SettlementCurrency, { name: string; region: string }>;
  tabCard: string;
  tabCardSub: string;
  tabUpi: string;
  tabUpiSub: string;
  tabIntl: string;
  tabIntlSub: string;
  upiInrNotice: string;
  switchToInrBtn: string;
  switchToIntlBtn: string;
  intlSubCard: string;
  intlSubWallet: string;
  intlSubWire: string;
  billingCountryLabel: string;
  corridorLabel: string;
  walletHeading: string;
  walletSub: string;
  wireBeneficiaryLabel: string;
  wireDeskLabel: string;
  wireNarrationLabel: string;
  wireCopyRef: string;
  wireCopiedRef: string;
  wireCoordsNote: string;
  wireRefInputLabel: string;
  wireRefPlaceholder: string;
  wireSubmitBtn: string;
  baseInrEquiv: string;
  vehicleBasePriceLabel: string;
  rentalBaseRateLabel: string;
  perDaySuffix: string;
  liveSyncHint: string;
  cardHolder: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  fillTestCard: string;
  pciNote: string;
  upiModeVpa: string;
  upiModeQr: string;
  upiAppLabel: string;
  upiIdLabel: string;
  verifyVpa: string;
  vpaVerified: string;
  qrInstruction: string;
  qrExpires: string;
  copyVpa: string;
  copiedVpa: string;
  openUpiApp: string;
  confirmQrPaid: string;
  payBtnPrefix: string;
  payLiveBtn: string;
  phases: {
    creatingOrder: string;
    authorizingCard: string;
    authorizingUpi: string;
    authorizingIntl: string;
    authorizingWallet: string;
    authorizingWire: string;
    verifying: string;
    done: string;
  };
  receiptTitle: string;
  receiptSub: string;
  bookingRef: string;
  txnId: string;
  paidVia: string;
  schedule: string;
  totalSettled: string;
  downloadPdf: string;
  whatsappDesk: string;
  doneBtn: string;
}

const COPY: Record<Language, ModalCopy> = {
  en: {
    kicker: 'PREMIUM CARS · INSTANT BOOKING',
    title: 'Reserve Vehicle Online',
    closeLabel: 'Close booking checkout',
    stepDetails: '1. Details',
    stepPayment: '2. Payment',
    stepConfirmed: '3. Confirmed',
    planHeading: 'Select Booking Plan',
    tiers: {
      tokenHold: {
        label: 'Priority Token Hold',
        desc: '100% refundable · Locks unit for 7 days',
        rentalDesc: '100% adjustable advance slot lock',
      },
      chauffeurDay: {
        label: 'Chauffeur Day Charter',
        desc: '8 hrs / 80 km · Uniformed protocol driver',
      },
      priorityLock: {
        label: '1% Allocation Deposit',
        desc: 'Priority inspection & carrier scheduling',
      },
      weeklyCharter: {
        label: '7-Day Weekly Charter',
        desc: '10% preference rate · Dedicated crew',
      },
    },
    daysLabel: 'Charter Days',
    baseLabel: 'Booking Amount',
    gstLabel: 'GST (5% Charter)',
    totalLabel: 'Payable Now',
    inrSettlementNote: 'Settled in selected currency',
    refundableNote: '100% refundable within 7 days or adjusted on delivery invoice.',
    sandboxNotice: 'Test Gateway Active — no live bank/card charge',
    liveNotice: 'Live Razorpay Gateway — 256-bit TLS encrypted',
    fullName: 'Full Name',
    email: 'Email Address',
    phone: 'Mobile / WhatsApp Number',
    pickupDate: 'Preferred Viewing / Pickup Date',
    pickupCity: 'City / Delivery Hub',
    notes: 'Chauffeur / Delivery Notes (Optional)',
    notesPlaceholder: 'Airport pickup terminal, armored spec preference, enclosed carrier city…',
    continueToPay: 'Proceed to Payment',
    preferQuote: 'Prefer offline invoice or quote?',
    editDetails: 'Edit details',
    methodHeading: 'Choose Payment Method',
    currencyHeading: 'Payment Currency',
    currencyLabels: {
      INR: { name: 'Indian Rupee', region: 'India · Domestic' },
      AED: { name: 'UAE Dirham', region: 'Dubai · UAE' },
      USD: { name: 'US Dollar', region: 'Global · SWIFT' },
      GBP: { name: 'UK Pound', region: 'London · UK' },
    },
    tabCard: 'Card',
    tabCardSub: 'Visa · MC · RuPay · Amex',
    tabUpi: 'UPI Instant',
    tabUpiSub: 'GPay · PhonePe · QR (INR)',
    tabIntl: 'International',
    tabIntlSub: '3DS · Wallets · UAE / SWIFT',
    upiInrNotice: 'NPCI UPI strictly settles in Indian Rupee (INR). This payment will be charged as',
    switchToInrBtn: 'Switch to INR',
    switchToIntlBtn: 'Pay via International',
    intlSubCard: '3DS Global Card',
    intlSubWallet: 'Apple / Google Pay',
    intlSubWire: 'UAE / SWIFT Wire',
    billingCountryLabel: 'Billing Country / Region',
    corridorLabel: 'Settlement Desk',
    walletHeading: 'Select International Wallet',
    walletSub: 'Instant cross-border 3D Secure tokenized authorization in',
    wireBeneficiaryLabel: 'Beneficiary Entity',
    wireDeskLabel: 'Transfer Amount',
    wireNarrationLabel: 'Payment Reference / Narration',
    wireCopyRef: 'Copy Ref',
    wireCopiedRef: 'Copied',
    wireCoordsNote: 'Official IBAN / SWIFT routing coordinates are issued directly on your proforma PDF and verified WhatsApp desk.',
    wireRefInputLabel: 'Bank Transfer / SWIFT Ref No. (Optional)',
    wireRefPlaceholder: 'e.g., SWFT892041 or leave blank to reserve hold',
    wireSubmitBtn: 'Lock Wire Booking',
    baseInrEquiv: 'Base INR',
    vehicleBasePriceLabel: 'Base Vehicle Price',
    rentalBaseRateLabel: 'Base Daily Rate',
    perDaySuffix: '/ day',
    liveSyncHint: 'Synced with Currency',
    cardHolder: 'Cardholder Name',
    cardNumber: 'Card Number',
    expiry: 'Expiry (MM / YY)',
    cvv: 'CVV',
    fillTestCard: 'Use sample test card',
    pciNote: 'Card number & CVV are never stored or sent to Mahi Group servers.',
    upiModeVpa: 'UPI ID / Apps',
    upiModeQr: 'Scan UPI QR',
    upiAppLabel: 'Select Preferred UPI App',
    upiIdLabel: 'Enter UPI ID (VPA)',
    verifyVpa: 'Verify',
    vpaVerified: 'Verified UPI handle',
    qrInstruction: 'Scan with Google Pay, PhonePe, Paytm, or any BHIM UPI app to pay the exact INR amount.',
    qrExpires: 'QR valid for',
    copyVpa: 'Copy UPI ID',
    copiedVpa: 'Copied',
    openUpiApp: 'Open UPI App',
    confirmQrPaid: 'Verify & Complete Booking',
    payBtnPrefix: 'Pay',
    payLiveBtn: 'Open Secure Razorpay Checkout',
    phases: {
      creatingOrder: 'Creating encrypted booking order…',
      authorizingCard: 'Authorizing with card network…',
      authorizingUpi: 'Sending & verifying UPI collect confirmation…',
      authorizingIntl: 'Authorizing cross-border 3DS settlement…',
      authorizingWallet: 'Authorizing international digital wallet…',
      authorizingWire: 'Logging cross-border SWIFT wire allocation…',
      verifying: 'Verifying server-side payment signature…',
      done: 'Payment verified — issuing voucher',
    },
    receiptTitle: 'Vehicle Booking Confirmed',
    receiptSub: 'Your reservation has been logged with Shahid Pasha at the Premium Cars Desk.',
    bookingRef: 'Booking Reference',
    txnId: 'Transaction ID',
    paidVia: 'Payment Method',
    schedule: 'Preferred Schedule',
    totalSettled: 'Total Settled',
    downloadPdf: 'Download Receipt (PDF)',
    whatsappDesk: 'Confirm on WhatsApp',
    doneBtn: 'Done',
  },
  hi: {
    kicker: 'प्रीमियम कार्स · त्वरित बुकिंग',
    title: 'ऑनलाइन वाहन बुक करें',
    closeLabel: 'बुकिंग चेकआउट बंद करें',
    stepDetails: '1. विवरण',
    stepPayment: '2. भुगतान',
    stepConfirmed: '3. पुष्ट',
    planHeading: 'बुकिंग प्लान चुनें',
    tiers: {
      tokenHold: {
        label: 'प्राथमिकता टोकन होल्ड',
        desc: '100% रिफंडेबल · 7 दिन वाहन लॉक',
        rentalDesc: '100% समायोज्य अग्रिम स्लॉट लॉक',
      },
      chauffeurDay: {
        label: 'शॉफर दैनिक चार्टर',
        desc: '8 घंटे / 80 किमी · प्रशिक्षित ड्राइवर',
      },
      priorityLock: {
        label: '1% आवंटन जमा',
        desc: 'प्राथमिक निरीक्षण और कैरियर डिलीवरी',
      },
      weeklyCharter: {
        label: '7-दिन साप्ताहिक चार्टर',
        desc: '10% विशेष छूट · समर्पित टीम',
      },
    },
    daysLabel: 'दिनों की संख्या',
    baseLabel: 'बुकिंग राशि',
    gstLabel: 'GST (5% चार्टर)',
    totalLabel: 'अभी देय राशि',
    inrSettlementNote: 'चयनित मुद्रा में निपटान',
    refundableNote: '7 दिनों के भीतर 100% रिफंडेबल या डिलीवरी इनवॉइस में समायोजित।',
    sandboxNotice: 'टेस्ट गेटवे सक्रिय — कोई वास्तविक बैंक/कार्ड शुल्क नहीं',
    liveNotice: 'लाइव रेज़रपे गेटवे — 256-बिट TLS सुरक्षित',
    fullName: 'पूरा नाम',
    email: 'ईमेल पता',
    phone: 'मोबाइल / व्हाट्सएप नंबर',
    pickupDate: 'पिकअप / देखने की तिथि',
    pickupCity: 'शहर / डिलीवरी हब',
    notes: 'विशेष निर्देश (वैकल्पिक)',
    notesPlaceholder: 'एयरपोर्ट पिकअप, डिलीवरी शहर या विशेष अनुरोध…',
    continueToPay: 'भुगतान पर जाएँ',
    preferQuote: 'ऑफ़लाइन इनवॉइस या कोट चाहिए?',
    editDetails: 'विवरण बदलें',
    methodHeading: 'भुगतान माध्यम चुनें',
    currencyHeading: 'भुगतान मुद्रा',
    currencyLabels: {
      INR: { name: 'भारतीय रुपया', region: 'भारत · घरेलू' },
      AED: { name: 'UAE दिरहम', region: 'दुबई · UAE' },
      USD: { name: 'यूएस डॉलर', region: 'वैश्विक · SWIFT' },
      GBP: { name: 'यूके पाउंड', region: 'लंदन · यूके' },
    },
    tabCard: 'कार्ड',
    tabCardSub: 'Visa · MC · RuPay · Amex',
    tabUpi: 'UPI तुरंत',
    tabUpiSub: 'GPay · PhonePe · QR (INR)',
    tabIntl: 'अंतर्राष्ट्रीय',
    tabIntlSub: '3DS · वॉलेट · UAE / SWIFT',
    upiInrNotice: 'NPCI UPI केवल भारतीय रुपये (INR) में निपटान करता है। देय राशि:',
    switchToInrBtn: 'INR चुनें',
    switchToIntlBtn: 'अंतर्राष्ट्रीय मोड चुनें',
    intlSubCard: '3DS ग्लोबल कार्ड',
    intlSubWallet: 'Apple / Google Pay',
    intlSubWire: 'UAE / SWIFT वायर',
    billingCountryLabel: 'बिलिंग देश / क्षेत्र',
    corridorLabel: 'निपटान डेस्क',
    walletHeading: 'अंतर्राष्ट्रीय वॉलेट चुनें',
    walletSub: 'तुरंत क्रॉस-बॉर्डर 3DS टोकन भुगतान मुद्रा:',
    wireBeneficiaryLabel: 'लाभार्थी संस्था',
    wireDeskLabel: 'ट्रांसफर राशि',
    wireNarrationLabel: 'भुगतान संदर्भ / नरेशन',
    wireCopyRef: 'कॉपी करें',
    wireCopiedRef: 'कॉपी हुआ',
    wireCoordsNote: 'आधिकारिक IBAN / SWIFT बैंक विवरण आपकी PDF रसीद और WhatsApp डेस्क पर सीधे जारी किए जाते हैं।',
    wireRefInputLabel: 'बैंक ट्रांसफर / SWIFT संदर्भ संख्या (वैकल्पिक)',
    wireRefPlaceholder: 'उदा. SWFT892041 या होल्ड के लिए खाली छोड़ें',
    wireSubmitBtn: 'वायर बुकिंग लॉक करें',
    baseInrEquiv: 'आधार INR',
    vehicleBasePriceLabel: 'वाहन का आधार मूल्य',
    rentalBaseRateLabel: 'दैनिक आधार दर',
    perDaySuffix: '/ दिन',
    liveSyncHint: 'मुद्रा से सिंक',
    cardHolder: 'कार्डधारक का नाम',
    cardNumber: 'कार्ड नंबर',
    expiry: 'समाप्ति (MM / YY)',
    cvv: 'CVV',
    fillTestCard: 'सैंपल टेस्ट कार्ड भरें',
    pciNote: 'कार्ड नंबर और CVV कभी सर्वर पर सेव या भेजे नहीं जाते।',
    upiModeVpa: 'UPI आईडी / ऐप्स',
    upiModeQr: 'UPI QR स्कैन करें',
    upiAppLabel: 'पसंदीदा UPI ऐप चुनें',
    upiIdLabel: 'UPI आईडी (VPA) दर्ज करें',
    verifyVpa: 'सत्यापित करें',
    vpaVerified: 'सत्यापित UPI हैंडल',
    qrInstruction: 'सटीक INR राशि का भुगतान करने के लिए Google Pay, PhonePe, Paytm या BHIM से स्कैन करें।',
    qrExpires: 'QR वैधता',
    copyVpa: 'UPI आईडी कॉपी करें',
    copiedVpa: 'कॉपी हुआ',
    openUpiApp: 'UPI ऐप खोलें',
    confirmQrPaid: 'सत्यापित करें और बुक करें',
    payBtnPrefix: 'भुगतान करें',
    payLiveBtn: 'सुरक्षित रेज़रपे चेकआउट खोलें',
    phases: {
      creatingOrder: 'एन्क्रिप्टेड बुकिंग ऑर्डर बन रहा है…',
      authorizingCard: 'कार्ड नेटवर्क से स्वीकृति ली जा रही है…',
      authorizingUpi: 'UPI भुगतान पुष्टि सत्यापित की जा रही है…',
      authorizingIntl: 'अंतर्राष्ट्रीय 3DS स्वीकृति ली जा रही है…',
      authorizingWallet: 'अंतर्राष्ट्रीय डिजिटल वॉलेट सत्यापित हो रहा है…',
      authorizingWire: 'SWIFT वायर आवंटन दर्ज हो रहा है…',
      verifying: 'सर्वर-साइड भुगतान हस्ताक्षर की जाँच…',
      done: 'भुगतान पुष्ट — रसीद तैयार हो रही है',
    },
    receiptTitle: 'वाहन बुकिंग पुष्ट हुई',
    receiptSub: 'आपकी बुकिंग प्रीमियम कार्स डेस्क (शाहिद पाशा) के पास दर्ज कर ली गई है।',
    bookingRef: 'बुकिंग संदर्भ',
    txnId: 'ट्रांज़ैक्शन आईडी',
    paidVia: 'भुगतान माध्यम',
    schedule: 'निर्धारित तिथि और शहर',
    totalSettled: 'कुल भुगतान',
    downloadPdf: 'रसीद डाउनलोड करें (PDF)',
    whatsappDesk: 'WhatsApp पर पुष्टि करें',
    doneBtn: 'पूर्ण',
  },
  ar: {
    kicker: 'السيارات الفاخرة · حجز فوري',
    title: 'احجز السيارة عبر الإنترنت',
    closeLabel: 'إغلاق بوابة الحجز',
    stepDetails: '1. البيانات',
    stepPayment: '2. الدفع',
    stepConfirmed: '3. مؤكد',
    planHeading: 'اختر باقة الحجز',
    tiers: {
      tokenHold: {
        label: 'حجز أولوية (عربون)',
        desc: 'قابل للاسترداد 100% · يحجز السيارة 7 أيام',
        rentalDesc: 'دفعة مقدمة قابلة للتسوية بالكامل',
      },
      chauffeurDay: {
        label: 'تأجير يومي مع سائق',
        desc: '8 ساعات / 80 كم · سائق بروتوكول محترف',
      },
      priorityLock: {
        label: 'وديعة تخصيص 1%',
        desc: 'فحص أولوية وجدولة الشحن المغلق',
      },
      weeklyCharter: {
        label: 'تأجير أسبوعي (7 أيام)',
        desc: 'خصم تفضيلي 10% · طاقم مخصص',
      },
    },
    daysLabel: 'عدد الأيام',
    baseLabel: 'مبلغ الحجز',
    gstLabel: 'ضريبة (5%)',
    totalLabel: 'المبلغ المستحق الآن',
    inrSettlementNote: 'تتم التسوية بالعملة المختارة',
    refundableNote: 'قابل للاسترداد 100% خلال 7 أيام أو يُخصم من الفاتورة النهائية.',
    sandboxNotice: 'وضع الاختبار نشط — لا يوجد خصم فعلي من البطاقة',
    liveNotice: 'بوابة Razorpay المباشرة — تشفير 256-bit TLS',
    fullName: 'الاسم الكامل',
    email: 'البريد الإلكتروني',
    phone: 'رقم الجوال / واتساب',
    pickupDate: 'تاريخ المعاينة / الاستلام المفضل',
    pickupCity: 'المدينة / مركز التسليم',
    notes: 'ملاحظات إضافية (اختياري)',
    notesPlaceholder: 'محطة المطار، عنوان التسليم، أو أي طلب خاص…',
    continueToPay: 'المتابعة للدفع',
    preferQuote: 'هل تفضل فاتورة أو عرض سعر؟',
    editDetails: 'تعديل البيانات',
    methodHeading: 'اختر طريقة الدفع',
    currencyHeading: 'عملة الدفع',
    currencyLabels: {
      INR: { name: 'روبية هندية', region: 'الهند · محلي' },
      AED: { name: 'درهم إماراتي', region: 'دبي · الإمارات' },
      USD: { name: 'دولار أمريكي', region: 'دولي · SWIFT' },
      GBP: { name: 'جنيه إسترليني', region: 'لندن · بريطانيا' },
    },
    tabCard: 'البطاقة',
    tabCardSub: 'Visa · MC · RuPay · Amex',
    tabUpi: 'دفع UPI',
    tabUpiSub: 'GPay · PhonePe · QR (INR)',
    tabIntl: 'دفع دولي',
    tabIntlSub: '3DS · محافظ · SWIFT',
    upiInrNotice: 'تتم تسوية UPI حصرياً بالروبية الهندية (INR). المبلغ المستحق:',
    switchToInrBtn: 'التبديل إلى INR',
    switchToIntlBtn: 'الدفع عبر الدولي',
    intlSubCard: 'بطاقة دولية 3DS',
    intlSubWallet: 'Apple / Google Pay',
    intlSubWire: 'تحويل الإمارات / SWIFT',
    billingCountryLabel: 'بلد / منطقة الفوترة',
    corridorLabel: 'مكتب التسوية',
    walletHeading: 'اختر المحفظة الدولية',
    walletSub: 'تفويض فوري مشفّر عبر الحدود (3DS) بعملة',
    wireBeneficiaryLabel: 'الجهة المستفيدة',
    wireDeskLabel: 'مبلغ التحويل',
    wireNarrationLabel: 'مرجع الدفع / البيان',
    wireCopyRef: 'نسخ المرجع',
    wireCopiedRef: 'تم النسخ',
    wireCoordsNote: 'تُصدر بيانات IBAN / SWIFT المصرفية الرسمية مباشرة على الفاتورة المبدئية PDF ومكتب واتساب المعتمد.',
    wireRefInputLabel: 'رقم مرجع التحويل / SWIFT (اختياري)',
    wireRefPlaceholder: 'مثال: SWFT892041 أو اتركه فارغاً للحجز',
    wireSubmitBtn: 'تثبيت حجز التحويل',
    baseInrEquiv: 'المعادل بـ INR',
    vehicleBasePriceLabel: 'السعر الأساسي للمركبة',
    rentalBaseRateLabel: 'السعر اليومي الأساسي',
    perDaySuffix: '/ يوم',
    liveSyncHint: 'متزامن مع العملة',
    cardHolder: 'اسم حامل البطاقة',
    cardNumber: 'رقم البطاقة',
    expiry: 'الانتهاء (MM / YY)',
    cvv: 'CVV',
    fillTestCard: 'استخدام بطاقة اختبار',
    pciNote: 'لا يتم حفظ رقم البطاقة أو رمز CVV أو إرساله إلى خوادم المجموعة.',
    upiModeVpa: 'معرّف UPI / التطبيقات',
    upiModeQr: 'مسح رمز UPI QR',
    upiAppLabel: 'اختر تطبيق UPI المفضل',
    upiIdLabel: 'أدخل معرّف UPI (VPA)',
    verifyVpa: 'تحقق',
    vpaVerified: 'تم التحقق من المعرّف',
    qrInstruction: 'امسح الرمز عبر Google Pay أو PhonePe أو Paytm أو BHIM لدفع المبلغ الدقيق بالروبية.',
    qrExpires: 'صلاحية الرمز',
    copyVpa: 'نسخ معرّف UPI',
    copiedVpa: 'تم النسخ',
    openUpiApp: 'فتح تطبيق UPI',
    confirmQrPaid: 'تأكيد وإتمام الحجز',
    payBtnPrefix: 'ادفع',
    payLiveBtn: 'فتح بوابة Razorpay الآمنة',
    phases: {
      creatingOrder: 'جارٍ إنشاء طلب حجز مشفّر…',
      authorizingCard: 'جارٍ التفويض مع شبكة البطاقة…',
      authorizingUpi: 'جارٍ التحقق من تأكيد الدفع عبر UPI…',
      authorizingIntl: 'جارٍ تفويض التسوية الدولية 3DS…',
      authorizingWallet: 'جارٍ تفويض المحفظة الرقمية الدولية…',
      authorizingWire: 'جارٍ تسجيل تخصيص تحويل SWIFT الدولي…',
      verifying: 'جارٍ التحقق من توقيع الدفع على الخادم…',
      done: 'تم تأكيد الدفع — جارٍ إصدار الإيصال',
    },
    receiptTitle: 'تم تأكيد حجز السيارة',
    receiptSub: 'تم تسجيل حجزك لدى مكتب السيارات الفاخرة بإشراف شاهد باشا.',
    bookingRef: 'مرجع الحجز',
    txnId: 'رقم المعاملة',
    paidVia: 'طريقة الدفع',
    schedule: 'الموعد المفضل',
    totalSettled: 'إجمالي المدفوع',
    downloadPdf: 'تحميل الإيصال (PDF)',
    whatsappDesk: 'تأكيد عبر واتساب',
    doneBtn: 'تم',
  },
};

function getTomorrowIsoDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function renderCardBrandBadge(network: CardNetwork | null) {
  if (!network) {
    return (
      <span className="font-mono text-[10px] tracking-wider text-[#9CA3AF]">
        CARD
      </span>
    );
  }
  const styles: Record<CardNetwork, string> = {
    Visa: 'text-[#F2C98A] border-[#F2C98A]/50',
    Mastercard: 'text-[#FDBA74] border-[#FDBA74]/50',
    RuPay: 'text-[#86EFAC] border-[#86EFAC]/50',
    Amex: 'text-[#93C5FD] border-[#93C5FD]/50',
  };
  return (
    <span
      className={`font-mono text-[10px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded border ${styles[network]}`}
    >
      {network}
    </span>
  );
}

export function CarBookingPaymentModal({
  target,
  onClose,
  onRequestCustomQuote,
}: CarBookingPaymentModalProps) {
  const { language } = useLanguage();
  const { currency, setCurrency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';
  const currencyRef = useRef(currency);
  currencyRef.current = currency;

  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfigResponse>({
    mode: 'sandbox',
    razorpayEnabled: false,
    razorpayKeyId: null,
    upiMerchantVpa: 'mahigroup.cars@icici',
    upiMerchantName: 'Mahi Group Premium Cars',
  });

  const [step, setStep] = useState<ModalStep>('details');
  const [tier, setTier] = useState<BookingTier>('token-hold');
  const [rentalDays, setRentalDays] = useState(1);

  // Guest details
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupDate, setPickupDate] = useState(getTomorrowIsoDate);
  const [pickupCity, setPickupCity] = useState(CITY_OPTIONS[0]);
  const [notes, setNotes] = useState('');
  const [detailError, setDetailError] = useState<string | null>(null);

  // Payment method & settlement currency state (raw cardNumber & cvv remain strictly transient in memory)
  const [settlementCurrency, setSettlementCurrency] = useState<SettlementCurrency>(() =>
    mapDisplayToSettlementCurrency(currency)
  );
  const [method, setMethod] = useState<PaymentMethod>('card');
  const [intlChannel, setIntlChannel] = useState<InternationalChannel>('intl-card');
  const [billingCountry, setBillingCountry] = useState<string>(() =>
    defaultCountryForCurrency(mapDisplayToSettlementCurrency(currency))
  );
  const [walletProvider, setWalletProvider] = useState<WalletProvider>('apple-pay');
  const [wireRef, setWireRef] = useState('');
  const [wireRefCopied, setWireRefCopied] = useState(false);

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [upiSubMode, setUpiSubMode] = useState<UpiSubMode>('vpa');
  const [selectedUpiApp, setSelectedUpiApp] = useState<Exclude<UpiAppId, 'qr' | 'vpa'>>('gpay');
  const [upiVpa, setUpiVpa] = useState('');
  const [vpaVerifying, setVpaVerifying] = useState(false);
  const [vpaVerified, setVpaVerified] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrSecondsLeft, setQrSecondsLeft] = useState(300);
  const [vpaCopied, setVpaCopied] = useState(false);

  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [processingPhase, setProcessingPhase] = useState<ProcessingPhase>('idle');
  const [receipt, setReceipt] = useState<VerifiedBookingReceipt | null>(null);

  const isProcessing = processingPhase !== 'idle';
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const wipeSensitiveCardMemory = useCallback(() => {
    setCardNumber('');
    setCardCvv('');
    setCardExpiry('');
  }, []);

  // Fetch public gateway capabilities when modal opens
  useEffect(() => {
    if (!target) return;
    let active = true;
    fetch('/api/payments/config', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GatewayConfigResponse | null) => {
        if (active && data && (data.mode === 'live-razorpay' || data.mode === 'sandbox')) {
          setGatewayConfig(data);
        }
      })
      .catch(() => {
        // Retain safe default sandbox display if offline
      });
    return () => {
      active = false;
    };
  }, [target]);

  // Reset form cleanly whenever a new car target is opened (preserves state on live currency switches)
  useEffect(() => {
    if (!target) {
      clearTimers();
      wipeSensitiveCardMemory();
      return;
    }
    clearTimers();
    setStep('details');
    setTier(target.isRentalPackage ? 'chauffeur-day' : 'token-hold');
    setRentalDays(1);
    setDetailError(null);
    setPaymentError(null);
    setProcessingPhase('idle');
    setReceipt(null);
    const initialSettlement = mapDisplayToSettlementCurrency(currencyRef.current);
    setSettlementCurrency(initialSettlement);
    setBillingCountry(defaultCountryForCurrency(initialSettlement));
    setMethod(initialSettlement === 'INR' ? 'card' : 'international');
    setIntlChannel('intl-card');
    setWalletProvider('apple-pay');
    setWireRef('');
    setWireRefCopied(false);
    setUpiSubMode('vpa');
    setVpaVerified(false);
    setVpaVerifying(false);
    setQrSecondsLeft(300);
    setVpaCopied(false);
    setPickupDate(getTomorrowIsoDate());
    wipeSensitiveCardMemory();
  }, [target, clearTimers, wipeSensitiveCardMemory]);

  // Real-time sync when user changes currency preference in CurrencyContext (e.g. header/cross-tab)
  useEffect(() => {
    if (!target || isProcessing || step === 'receipt') return;
    const mapped = mapDisplayToSettlementCurrency(currency);
    setSettlementCurrency((prev) => {
      if (prev === mapped) return prev;
      setBillingCountry(defaultCountryForCurrency(mapped));
      return mapped;
    });
  }, [currency, target, isProcessing, step]);

  // Lock body scroll & support Escape key when not processing
  useEffect(() => {
    if (!target) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        wipeSensitiveCardMemory();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [target, isProcessing, onClose, wipeSensitiveCardMemory]);

  useEffect(() => clearTimers, [clearTimers]);

  const tierOptions = useMemo(() => {
    if (!target) return [];
    const base = {
      vehiclePriceInr: target.vehiclePriceInr,
      dailyRentalInr: target.dailyRentalInr,
      rentalDays,
      isRentalPackage: target.isRentalPackage,
    };
    if (target.isRentalPackage) {
      return [
        {
          id: 'chauffeur-day' as BookingTier,
          label: copy.tiers.chauffeurDay.label,
          desc: copy.tiers.chauffeurDay.desc,
          totalInr: computeClientBookingPricingInr({ ...base, tier: 'chauffeur-day' }).totalInr,
        },
        {
          id: 'weekly-charter' as BookingTier,
          label: copy.tiers.weeklyCharter.label,
          desc: copy.tiers.weeklyCharter.desc,
          totalInr: computeClientBookingPricingInr({ ...base, tier: 'weekly-charter' }).totalInr,
        },
        {
          id: 'token-hold' as BookingTier,
          label: copy.tiers.tokenHold.label,
          desc: copy.tiers.tokenHold.rentalDesc,
          totalInr: computeClientBookingPricingInr({ ...base, tier: 'token-hold' }).totalInr,
        },
      ];
    }
    return [
      {
        id: 'token-hold' as BookingTier,
        label: copy.tiers.tokenHold.label,
        desc: copy.tiers.tokenHold.desc,
        totalInr: computeClientBookingPricingInr({ ...base, tier: 'token-hold' }).totalInr,
      },
      {
        id: 'chauffeur-day' as BookingTier,
        label: copy.tiers.chauffeurDay.label,
        desc: copy.tiers.chauffeurDay.desc,
        totalInr: computeClientBookingPricingInr({ ...base, tier: 'chauffeur-day' }).totalInr,
      },
      {
        id: 'priority-lock' as BookingTier,
        label: copy.tiers.priorityLock.label,
        desc: copy.tiers.priorityLock.desc,
        totalInr: computeClientBookingPricingInr({ ...base, tier: 'priority-lock' }).totalInr,
      },
    ];
  }, [target, rentalDays, copy.tiers]);

  const pricing = useMemo(() => {
    if (!target) return { amountInr: 0, gstInr: 0, totalInr: 0 };
    return computeClientBookingPricingInr({
      tier,
      vehiclePriceInr: target.vehiclePriceInr,
      dailyRentalInr: target.dailyRentalInr,
      rentalDays,
      isRentalPackage: target.isRentalPackage,
    });
  }, [target, tier, rentalDays]);

  const effectiveCurrency: SettlementCurrency =
    method === 'upi' ? 'INR' : settlementCurrency;

  const settledPricing = useMemo(() => {
    const settlementAmount = convertInrToSettlement(pricing.amountInr, effectiveCurrency);
    const settlementGst =
      pricing.gstInr > 0 ? convertInrToSettlement(pricing.gstInr, effectiveCurrency) : 0;
    return {
      settlementAmount,
      settlementGst,
      settlementTotal: settlementAmount + settlementGst,
    };
  }, [pricing.amountInr, pricing.gstInr, effectiveCurrency]);

  const activeCurrencyMeta = SETTLEMENT_CURRENCIES[effectiveCurrency];

  const activeTierLabel =
    tierOptions.find((t) => t.id === tier)?.label ?? copy.tiers.tokenHold.label;

  const wireNarration = useMemo(() => {
    if (!target) return '';
    return `${target.referenceCode}-${tier.toUpperCase()}-${effectiveCurrency}`;
  }, [target, tier, effectiveCurrency]);

  const wireBeneficiary =
    effectiveCurrency === 'AED'
      ? 'Najmat Group LLC · Dubai, UAE'
      : effectiveCurrency === 'GBP'
        ? 'Mahi Group Enterprises · UK GBP Desk'
        : effectiveCurrency === 'USD'
          ? 'Mahi Group Enterprises · International Desk'
          : 'Mahi Group Enterprises · India RTGS / NRE Desk';

  const upiIntentUri = useMemo(() => {
    if (!target) return '';
    return buildSafeUpiIntentUri({
      merchantVpa: gatewayConfig.upiMerchantVpa,
      merchantName: gatewayConfig.upiMerchantName,
      amountInr: pricing.totalInr,
      transactionRef: `${target.referenceCode}-${tier.toUpperCase()}`,
      note: `${target.referenceCode} ${target.title}`,
    });
  }, [target, gatewayConfig.upiMerchantVpa, gatewayConfig.upiMerchantName, pricing.totalInr, tier]);

  // Generate local scannable UPI QR image whenever user opens UPI QR tab
  useEffect(() => {
    if (!target || step !== 'payment' || method !== 'upi' || upiSubMode !== 'qr' || !upiIntentUri) {
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(upiIntentUri, {
      width: 220,
      margin: 2,
      color: {
        dark: '#121417',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [target, step, method, upiSubMode, upiIntentUri]);

  // Live 5:00 countdown for UPI QR code
  useEffect(() => {
    if (step !== 'payment' || method !== 'upi' || upiSubMode !== 'qr' || isProcessing) {
      return;
    }
    const interval = window.setInterval(() => {
      setQrSecondsLeft((prev) => (prev <= 1 ? 300 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [step, method, upiSubMode, isProcessing]);

  const detectedNetwork = useMemo(() => detectCardNetwork(cardNumber), [cardNumber]);
  const expectedCvvLen = detectedNetwork === 'Amex' ? 4 : 3;

  const handleClose = () => {
    if (isProcessing) return;
    clearTimers();
    wipeSensitiveCardMemory();
    onClose();
  };

  const handleContinueDetails = (e: FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setDetailError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setDetailError('Please enter a valid email address.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setDetailError('Please enter a valid mobile number (7–15 digits).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate)) {
      setDetailError('Please select a valid pickup or viewing date.');
      return;
    }
    setDetailError(null);
    if (!cardHolder.trim()) {
      setCardHolder(fullName.trim());
    }
    setStep('payment');
  };

  const handleVerifyVpa = () => {
    const trimmed = upiVpa.trim();
    if (!VPA_PATTERN.test(trimmed)) {
      setVpaVerified(false);
      setPaymentError('Please enter a valid UPI ID (e.g. yourname@okhdfcbank).');
      return;
    }
    setPaymentError(null);
    setVpaVerifying(true);
    const id = window.setTimeout(() => {
      setVpaVerifying(false);
      setVpaVerified(true);
    }, prefersReducedMotion ? 80 : 380);
    timersRef.current.push(id);
  };

  const handleApplyUpiHandle = (handle: string) => {
    const base = upiVpa.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');
    const prefix = base || fullName.trim().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'client';
    setUpiVpa(`${prefix}${handle}`);
    setVpaVerified(false);
    setPaymentError(null);
  };

  const handleCopyMerchantVpa = async () => {
    try {
      await navigator.clipboard.writeText(gatewayConfig.upiMerchantVpa);
      setVpaCopied(true);
      const id = window.setTimeout(() => setVpaCopied(false), 2000);
      timersRef.current.push(id);
    } catch {
      // Ignore clipboard permission errors in restricted iframes
    }
  };

  const handleCopyWireNarration = async () => {
    if (!wireNarration) return;
    try {
      await navigator.clipboard.writeText(wireNarration);
      setWireRefCopied(true);
      const id = window.setTimeout(() => setWireRefCopied(false), 2000);
      timersRef.current.push(id);
    } catch {
      // Ignore clipboard permission errors in restricted iframes
    }
  };

  const handleSelectSettlementCurrency = (next: SettlementCurrency) => {
    setSettlementCurrency(next);
    setBillingCountry(defaultCountryForCurrency(next));
    setPaymentError(null);
    if (currency !== next) {
      setCurrency(next);
    }
  };

  const handleFillSampleTestCard = () => {
    // Public Razorpay/Stripe standard sandbox test Visa number (passes Luhn, not a real card)
    setCardHolder(fullName.trim() || 'Siddharth Verma');
    setCardNumber('4111 1111 1111 1111');
    const futureYear = String((new Date().getFullYear() + 3) % 100).padStart(2, '0');
    setCardExpiry(`08 / ${futureYear}`);
    setCardCvv('123');
    setPaymentError(null);
  };

  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      const id = window.setTimeout(resolve, prefersReducedMotion ? Math.min(ms, 80) : ms);
      timersRef.current.push(id);
    });

  const handleExecutePayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!target || isProcessing) return;
    setPaymentError(null);

    const isLiveRazorpay = gatewayConfig.mode === 'live-razorpay' && gatewayConfig.razorpayEnabled;

    // Validate sandbox card / UPI / international fields client-side before requesting order
    let cardLast4 = '';
    let cardNetwork: CardNetwork = 'Visa';
    const isCardCapture =
      method === 'card' || (method === 'international' && intlChannel === 'intl-card');
    const cleanWireRef = wireRef.trim();

    if (!isLiveRazorpay) {
      if (isCardCapture) {
        const digits = cardNumber.replace(/\D/g, '');
        if (cardHolder.trim().length < 2) {
          setPaymentError('Please enter the cardholder name.');
          return;
        }
        const net = detectCardNetwork(digits);
        if (!net) {
          setPaymentError('Please enter a valid Visa, Mastercard, RuPay, or Amex card number.');
          return;
        }
        const validLen = net === 'Amex' ? digits.length === 15 : digits.length === 16;
        if (!validLen || !isValidLuhn(digits)) {
          setPaymentError('Card number did not pass checksum validation.');
          return;
        }
        if (!isValidExpiry(cardExpiry)) {
          setPaymentError('Please enter a valid non-expired MM / YY date.');
          return;
        }
        const cvvDigits = cardCvv.replace(/\D/g, '');
        if (cvvDigits.length !== (net === 'Amex' ? 4 : 3)) {
          setPaymentError(`Please enter a valid ${net === 'Amex' ? 4 : 3}-digit CVV.`);
          return;
        }
        cardNetwork = net;
        cardLast4 = digits.slice(-4);
      } else if (method === 'upi' && upiSubMode === 'vpa') {
        if (!VPA_PATTERN.test(upiVpa.trim())) {
          setPaymentError('Please enter a valid UPI ID (for example: name@okhdfcbank).');
          return;
        }
      } else if (method === 'international' && intlChannel === 'swift-wire' && cleanWireRef) {
        if (!WIRE_REF_PATTERN.test(cleanWireRef)) {
          setPaymentError('SWIFT / wire reference must be 4–36 letters or numbers.');
          return;
        }
      }
    }

    // Immediately clear raw card PAN & CVV from React memory before any network call
    if (isCardCapture && !isLiveRazorpay) {
      wipeSensitiveCardMemory();
    }

    try {
      setProcessingPhase('creating-order');
      const createRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: target.id,
          vehicleRef: target.referenceCode,
          vehicleTitle: target.title,
          tier,
          vehiclePriceInr: target.vehiclePriceInr,
          dailyRentalInr: target.dailyRentalInr,
          rentalDays,
          isRentalPackage: Boolean(target.isRentalPackage),
          currencyDisplay: currency,
          settlementCurrency,
          requestedMethod: method,
          customerName: fullName.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          pickupDate,
          pickupCity,
        }),
      });

      const orderData = (await createRes.json()) as {
        error?: string;
        orderId?: string;
        gatewayMode?: 'live-razorpay' | 'sandbox';
        razorpayKeyId?: string | null;
        amountMinorUnits?: number;
        amountPaise?: number;
        totalInr?: number;
        settlementCurrency?: SettlementCurrency;
        settlementAmount?: number;
        settlementGst?: number;
        settlementTotal?: number;
      };

      if (!createRes.ok || !orderData.orderId) {
        setProcessingPhase('idle');
        setPaymentError(orderData.error || 'Could not initialize payment order. Please try again.');
        return;
      }

      const orderCurrency: SettlementCurrency = orderData.settlementCurrency || effectiveCurrency;

      // Live Razorpay hosted checkout path (PCI-compliant iframe)
      if (orderData.gatewayMode === 'live-razorpay' && orderData.razorpayKeyId) {
        setProcessingPhase('authorizing');
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setProcessingPhase('idle');
          setPaymentError('Could not load Razorpay checkout script. Please check network settings.');
          return;
        }

        const rzpPayload = await new Promise<RazorpaySuccessPayload | null>((resolve, reject) => {
          const instance = new window.Razorpay!({
            key: orderData.razorpayKeyId,
            amount: orderData.amountMinorUnits ?? orderData.amountPaise,
            currency: orderCurrency,
            name: 'Mahi Group',
            description: `${target.referenceCode} · ${activeTierLabel}`,
            order_id: orderData.orderId,
            prefill: {
              name: fullName.trim(),
              email: email.trim(),
              contact: phone.trim(),
            },
            method: {
              card: method === 'card' || method === 'international',
              upi: method === 'upi',
              netbanking: false,
              wallet: method === 'international',
            },
            theme: { color: '#9A5B13' },
            handler: (response: RazorpaySuccessPayload) => resolve(response),
            modal: {
              ondismiss: () => resolve(null),
            },
          });
          instance.on('payment.failed', (failure) => {
            reject(new Error(failure?.error?.description || 'Payment authorization failed.'));
          });
          instance.open();
        });

        if (!rzpPayload) {
          setProcessingPhase('idle');
          return;
        }

        setProcessingPhase('verifying');
        const verifyRes = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: orderData.orderId,
            method,
            razorpayPaymentId: rzpPayload.razorpay_payment_id,
            razorpaySignature: rzpPayload.razorpay_signature,
          }),
        });
        const verified = (await verifyRes.json()) as {
          error?: string;
          verified?: boolean;
          bookingRef?: string;
          orderId?: string;
          transactionId?: string;
          gatewayMode?: 'live-razorpay' | 'sandbox';
          instrumentLabel?: string;
          settlementCurrency?: SettlementCurrency;
          settlementAmount?: number;
          settlementGst?: number;
          settlementTotal?: number;
          billingCountry?: string;
          amountInr?: number;
          gstInr?: number;
          totalInr?: number;
          paidAtIso?: string;
        };

        if (!verifyRes.ok || !verified.verified || !verified.bookingRef) {
          setProcessingPhase('idle');
          setPaymentError(verified.error || 'Payment verification failed.');
          return;
        }

        setProcessingPhase('done');
        await wait(260);
        const totalInrVal = verified.totalInr ?? pricing.totalInr;
        const resolvedCurrency = verified.settlementCurrency || orderCurrency;
        const resolvedAmount =
          verified.settlementAmount ?? convertInrToSettlement(verified.amountInr ?? pricing.amountInr, resolvedCurrency);
        const resolvedGst =
          verified.settlementGst ??
          ((verified.gstInr ?? pricing.gstInr) > 0
            ? convertInrToSettlement(verified.gstInr ?? pricing.gstInr, resolvedCurrency)
            : 0);
        const resolvedTotal = verified.settlementTotal ?? resolvedAmount + resolvedGst;

        setReceipt({
          bookingRef: verified.bookingRef,
          orderId: verified.orderId || orderData.orderId,
          transactionId: verified.transactionId || rzpPayload.razorpay_payment_id,
          gatewayMode: 'live-razorpay',
          method,
          instrumentLabel:
            verified.instrumentLabel ||
            (method === 'upi'
              ? 'UPI'
              : method === 'international'
                ? `International ${resolvedCurrency}`
                : `Card · ${resolvedCurrency}`),
          settlementCurrency: resolvedCurrency,
          settlementAmount: resolvedAmount,
          settlementGst: resolvedGst,
          settlementTotal: resolvedTotal,
          billingCountry: verified.billingCountry || (method === 'international' ? billingCountry : undefined),
          tier,
          tierLabel: activeTierLabel,
          rentalDays,
          amountInr: verified.amountInr ?? pricing.amountInr,
          gstInr: verified.gstInr ?? pricing.gstInr,
          totalInr: totalInrVal,
          displayCurrency: currency,
          displayTotalLabel: formatCurrencyFromInr(totalInrVal, currency),
          paidAtIso: verified.paidAtIso || new Date().toISOString(),
          vehicle: {
            referenceCode: target.referenceCode,
            title: target.title,
            subtitle: target.subtitle,
          },
          customer: {
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            pickupDate,
            pickupCity,
            notes: notes.trim() || undefined,
          },
        });
        setProcessingPhase('idle');
        setStep('receipt');
        return;
      }

      // Server-verified Sandbox Checkout path (only masked non-sensitive metadata sent)
      await wait(340);
      setProcessingPhase('authorizing');
      await wait(680);
      setProcessingPhase('verifying');

      const verifyPayload =
        method === 'card'
          ? {
              orderId: orderData.orderId,
              method: 'card',
              cardNetwork,
              cardLast4,
            }
          : method === 'upi'
            ? {
                orderId: orderData.orderId,
                method: 'upi',
                upiApp: upiSubMode === 'qr' ? 'qr' : selectedUpiApp,
                upiVpa: upiSubMode === 'qr' ? '' : upiVpa.trim(),
              }
            : intlChannel === 'intl-card'
              ? {
                  orderId: orderData.orderId,
                  method: 'international',
                  intlChannel: 'intl-card',
                  billingCountry,
                  cardNetwork,
                  cardLast4,
                }
              : intlChannel === 'wallet'
                ? {
                    orderId: orderData.orderId,
                    method: 'international',
                    intlChannel: 'wallet',
                    billingCountry,
                    walletProvider,
                  }
                : {
                    orderId: orderData.orderId,
                    method: 'international',
                    intlChannel: 'swift-wire',
                    billingCountry,
                    wireRef: cleanWireRef,
                  };

      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(verifyPayload),
      });

      const verified = (await verifyRes.json()) as {
        error?: string;
        verified?: boolean;
        bookingRef?: string;
        orderId?: string;
        transactionId?: string;
        gatewayMode?: 'live-razorpay' | 'sandbox';
        instrumentLabel?: string;
        settlementCurrency?: SettlementCurrency;
        settlementAmount?: number;
        settlementGst?: number;
        settlementTotal?: number;
        billingCountry?: string;
        amountInr?: number;
        gstInr?: number;
        totalInr?: number;
        paidAtIso?: string;
      };

      if (!verifyRes.ok || !verified.verified || !verified.bookingRef) {
        setProcessingPhase('idle');
        setPaymentError(verified.error || 'Could not verify booking authorization.');
        return;
      }

      await wait(300);
      setProcessingPhase('done');
      await wait(280);

      const totalInrVal = verified.totalInr ?? pricing.totalInr;
      const resolvedCurrency = verified.settlementCurrency || orderCurrency;
      const resolvedAmount =
        verified.settlementAmount ?? convertInrToSettlement(verified.amountInr ?? pricing.amountInr, resolvedCurrency);
      const resolvedGst =
        verified.settlementGst ??
        ((verified.gstInr ?? pricing.gstInr) > 0
          ? convertInrToSettlement(verified.gstInr ?? pricing.gstInr, resolvedCurrency)
          : 0);
      const resolvedTotal = verified.settlementTotal ?? resolvedAmount + resolvedGst;

      setReceipt({
        bookingRef: verified.bookingRef,
        orderId: verified.orderId || orderData.orderId,
        transactionId: verified.transactionId || `TXN-${resolvedCurrency}-VERIFIED`,
        gatewayMode: verified.gatewayMode || 'sandbox',
        method,
        instrumentLabel:
          verified.instrumentLabel ||
          (method === 'upi'
            ? 'UPI (INR)'
            : method === 'international'
              ? `International ${resolvedCurrency}`
              : `${cardNetwork} •••• ${cardLast4}`),
        settlementCurrency: resolvedCurrency,
        settlementAmount: resolvedAmount,
        settlementGst: resolvedGst,
        settlementTotal: resolvedTotal,
        billingCountry: verified.billingCountry || (method === 'international' ? billingCountry : undefined),
        tier,
        tierLabel: activeTierLabel,
        rentalDays,
        amountInr: verified.amountInr ?? pricing.amountInr,
        gstInr: verified.gstInr ?? pricing.gstInr,
        totalInr: totalInrVal,
        displayCurrency: currency,
        displayTotalLabel: formatCurrencyFromInr(totalInrVal, currency),
        paidAtIso: verified.paidAtIso || new Date().toISOString(),
        vehicle: {
          referenceCode: target.referenceCode,
          title: target.title,
          subtitle: target.subtitle,
        },
        customer: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          pickupDate,
          pickupCity,
          notes: notes.trim() || undefined,
        },
      });
      setProcessingPhase('idle');
      setStep('receipt');
    } catch (err) {
      setProcessingPhase('idle');
      setPaymentError(
        err instanceof Error ? err.message : 'Payment could not be completed. Please retry.'
      );
    }
  };

  const progressFraction =
    processingPhase === 'creating-order'
      ? 0.28
      : processingPhase === 'authorizing'
        ? 0.68
        : processingPhase === 'verifying'
          ? 0.9
          : processingPhase === 'done'
            ? 1
            : 0;

  const phaseLabel =
    processingPhase === 'creating-order'
      ? copy.phases.creatingOrder
      : processingPhase === 'authorizing'
        ? method === 'upi'
          ? copy.phases.authorizingUpi
          : method === 'international'
            ? intlChannel === 'wallet'
              ? copy.phases.authorizingWallet
              : intlChannel === 'swift-wire'
                ? copy.phases.authorizingWire
                : copy.phases.authorizingIntl
            : copy.phases.authorizingCard
        : processingPhase === 'verifying'
          ? copy.phases.verifying
          : processingPhase === 'done'
            ? copy.phases.done
            : '';

  const maskedPreviewDigits = useMemo(() => {
    const digits = cardNumber.replace(/\D/g, '');
    if (!digits) return '••••  ••••  ••••  ••••';
    const isAmex = /^3[47]/.test(digits);
    const total = isAmex ? 15 : 16;
    const padded = digits.padEnd(total, '•');
    if (isAmex) {
      return `${padded.slice(0, 4)}  ${padded.slice(4, 10)}  ${padded.slice(10, 15)}`;
    }
    return `${padded.slice(0, 4)}  ${padded.slice(4, 8)}  ${padded.slice(8, 12)}  ${padded.slice(12, 16)}`;
  }, [cardNumber]);

  const formattedQrCountdown = `${String(Math.floor(qrSecondsLeft / 60)).padStart(2, '0')}:${String(
    qrSecondsLeft % 60
  ).padStart(2, '0')}`;

  const whatsappReceiptHref = useMemo(() => {
    if (!receipt) return PREMIUM_CARS_CONTACT.whatsappUrl;
    const phoneDigits = PREMIUM_CARS_CONTACT.phoneHref.replace(/\D/g, '');
    const settledStr = formatSettlementAmount(
      receipt.settlementTotal,
      receipt.settlementCurrency
    );
    const amountLine =
      receipt.settlementCurrency !== 'INR'
        ? `${settledStr} (≈ ${formatExactInr(receipt.totalInr)}) via ${receipt.instrumentLabel}`
        : `${settledStr} via ${receipt.instrumentLabel}`;
    const msg = [
      `Hello ${PREMIUM_CARS_CONTACT.name},`,
      `I have completed a car booking on Mahi Group.`,
      `Booking Ref: ${receipt.bookingRef}`,
      `Vehicle: ${receipt.vehicle.title} (${receipt.vehicle.referenceCode})`,
      `Plan: ${receipt.tierLabel}${receipt.tier === 'chauffeur-day' ? ` (${receipt.rentalDays}d)` : ''}`,
      `Amount: ${amountLine}`,
      `Currency: ${receipt.settlementCurrency}${receipt.billingCountry ? ` · Country: ${receipt.billingCountry}` : ''}`,
      `Preferred Date: ${receipt.customer.pickupDate} · ${receipt.customer.pickupCity}`,
      `Mode: ${receipt.gatewayMode === 'live-razorpay' ? 'Verified Live Payment' : 'Sandbox Reservation'}`,
    ].join('\n');
    return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(msg)}`;
  }, [receipt]);

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          key="car-booking-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="car-booking-modal-title"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/72 backdrop-blur-[3px] p-3 sm:p-5 overflow-y-auto"
        >
          <motion.div
            key="car-booking-panel"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl border border-[#E3E2DC] dark:border-[#2C313A] bg-[#F7F7F4] dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xl"
          >
            {/* Subtle top hairline progress ribbon while authorizing */}
            <AnimatePresence>
              {isProcessing && (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="sticky top-0 inset-x-0 h-[3px] z-30 bg-[#E3E2DC] dark:bg-[#23272F] overflow-hidden"
                >
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: progressFraction }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full w-full ${isRtl ? 'origin-right' : 'origin-left'} ${
                      processingPhase === 'done'
                        ? 'bg-[#1E6B43]'
                        : 'bg-gradient-to-r from-[#9A5B13] via-[#D69E56] to-[#9A5B13]'
                    }`}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Modal Header */}
            <div className="dark-keep-bg dark-keep-text bg-[#121417] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-[#D69E56]/30">
              <div className="min-w-0">
                <p className="text-[10px] font-mono font-semibold tracking-[0.14em] text-[#D69E56] uppercase truncate">
                  {copy.kicker}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-0.5">
                  <h2
                    id="car-booking-modal-title"
                    className="font-display text-lg sm:text-xl font-bold tracking-tight text-white"
                  >
                    {copy.title}
                  </h2>
                  {/* Crisp text stepper */}
                  <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium">
                    <span className={step === 'details' ? 'text-[#F2C98A] font-semibold' : 'text-[#9CA3AF]'}>
                      {copy.stepDetails}
                    </span>
                    <span aria-hidden="true" className="text-[#4B5563]">/</span>
                    <span className={step === 'payment' ? 'text-[#F2C98A] font-semibold' : 'text-[#9CA3AF]'}>
                      {copy.stepPayment}
                    </span>
                    <span aria-hidden="true" className="text-[#4B5563]">/</span>
                    <span className={step === 'receipt' ? 'text-[#5BD68D] font-semibold' : 'text-[#9CA3AF]'}>
                      {copy.stepConfirmed}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {step !== 'receipt' && (
                  <div
                    role="group"
                    aria-label={copy.currencyHeading}
                    dir="ltr"
                    className="hidden sm:inline-flex items-center p-0.5 rounded-md bg-white/8 border border-white/15"
                  >
                    {SETTLEMENT_ORDER.map((code) => {
                      const active = settlementCurrency === code;
                      return (
                        <button
                          key={code}
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleSelectSettlementCurrency(code)}
                          aria-pressed={active}
                          className={`px-2 py-1 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                            active
                              ? 'bg-[#D69E56] text-[#121417]'
                              : 'text-[#CBD5E1] hover:text-white'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isProcessing}
                  aria-label={copy.closeLabel}
                  className="w-9 h-9 rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body Grid */}
            {step === 'receipt' && receipt ? (
              <div className="relative overflow-hidden p-5 sm:p-8">
                <ReceiptConfettiBurst triggerKey={receipt.bookingRef} />
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.3 }}
                  className="relative z-10 max-w-2xl mx-auto bg-white dark:bg-[#161A20] border border-[#E3E2DC] dark:border-[#2C313A] rounded-lg p-6 sm:p-7 space-y-6"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-[#1E6B43]/12 dark:bg-[#1E6B43]/25 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6 text-[#1E6B43] dark:text-[#5BD68D]" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-bold text-[#121417] dark:text-[#F7F7F4]">
                          {copy.receiptTitle}
                        </h3>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[#9A5B13] dark:text-[#F2C98A]">
                          · {receipt.gatewayMode === 'live-razorpay' ? 'Verified Live' : 'Sandbox Voucher'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#4B515C] dark:text-[#B4BCC8] mt-1">
                        {copy.receiptSub}
                      </p>
                    </div>
                  </div>

                  {/* Vehicle mini banner */}
                  <div className="flex items-center gap-3.5 p-3.5 rounded-md bg-[#F7F7F4] dark:bg-[#111419] border border-[#E3E2DC] dark:border-[#2A2E35]">
                    {target.image ? (
                      <div className="w-20 h-14 rounded overflow-hidden bg-[#121417] shrink-0">
                        <ResilientImage
                          src={target.image}
                          alt={target.imageAlt || target.title}
                          division="premium-cars"
                          fallbackLabel={target.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded bg-[#121417] text-[#D69E56] flex items-center justify-center shrink-0">
                        <CarFront className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[11px] text-[#9A5B13] dark:text-[#F2C98A]">
                        {receipt.vehicle.referenceCode}
                      </p>
                      <p className="text-sm font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
                        {receipt.vehicle.title}
                      </p>
                      <p className="text-xs text-[#525866] dark:text-[#A8AFB9] truncate">
                        {receipt.tierLabel}
                        {receipt.tier === 'chauffeur-day'
                          ? ` · ${receipt.rentalDays} day${receipt.rentalDays > 1 ? 's' : ''}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] text-xs">
                    <div>
                      <dt className="text-[#525866] dark:text-[#9CA3AF] mb-0.5">{copy.bookingRef}</dt>
                      <dd dir="ltr" className="font-mono font-bold text-sm text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                        {receipt.bookingRef}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#525866] dark:text-[#9CA3AF] mb-0.5">{copy.txnId}</dt>
                      <dd dir="ltr" className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums break-all">
                        {receipt.transactionId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#525866] dark:text-[#9CA3AF] mb-0.5">{copy.paidVia}</dt>
                      <dd className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {receipt.instrumentLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#525866] dark:text-[#9CA3AF] mb-0.5">{copy.schedule}</dt>
                      <dd className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                        {receipt.customer.pickupDate} · {receipt.customer.pickupCity}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 pt-3 border-t border-[#EBEAE4] dark:border-[#262B33] flex flex-wrap items-baseline justify-between gap-2">
                      <dt className="text-[#525866] dark:text-[#9CA3AF] font-medium">
                        {copy.totalSettled} ({receipt.settlementCurrency})
                      </dt>
                      <dd dir="ltr" className="text-right">
                        <span className="font-mono text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums">
                          {formatSettlementAmount(receipt.settlementTotal, receipt.settlementCurrency)}
                        </span>
                        {receipt.settlementCurrency !== 'INR' && (
                          <span className="ms-2 font-mono text-xs text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                            ({copy.baseInrEquiv}: {formatExactInr(receipt.totalInr)})
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  {receipt.gatewayMode === 'sandbox' && (
                    <p className="text-[11px] leading-relaxed text-[#525866] dark:text-[#9CA3AF] bg-[#FAF7F0] dark:bg-[#1C1A15] border border-[#9A5B13]/30 rounded-md px-3.5 py-2.5">
                      Sandbox reservation voucher: no real bank or card charge occurred. Add live Razorpay keys in server environment secrets to enable live card, UPI &amp; multi-currency (INR / AED / USD / GBP) settlements, or share this voucher on WhatsApp to finalize directly.
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => downloadCarBookingReceiptPdf(receipt)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md border border-[#9A5B13]/70 bg-[#FAF7F0] hover:bg-[#9A5B13] text-[#121417] hover:text-white dark:bg-[#231D14] dark:text-[#F2C98A] dark:hover:bg-[#D69E56] dark:hover:text-[#121417] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 shrink-0" />
                      <span>{copy.downloadPdf}</span>
                    </button>
                    <a
                      href={whatsappReceiptHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="dark-keep-bg dark-keep-text inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md bg-[#126032] hover:bg-[#0D4A26] text-white text-xs font-semibold transition-colors"
                    >
                      <span>{copy.whatsappDesk}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="ms-auto px-5 py-2.5 min-h-[42px] rounded-md bg-[#121417] hover:bg-[#272B30] dark:bg-[#F7F7F4] dark:text-[#121417] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {copy.doneBtn}
                    </button>
                  </div>
                </motion.div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Vehicle Summary & Booking Plan */}
                <aside className="lg:col-span-5 bg-white dark:bg-[#14181D] border-b lg:border-b-0 lg:border-e border-[#E3E2DC] dark:border-[#2A2E35] p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    {/* Vehicle Card */}
                    <div className="flex items-start gap-3.5 pb-4 border-b border-[#EBEAE4] dark:border-[#262B33]">
                      {target.image ? (
                        <div className="w-24 h-16 rounded-md overflow-hidden bg-[#121417] shrink-0 border border-[#E3E2DC] dark:border-[#2A2E35]">
                          <ResilientImage
                            src={target.image}
                            alt={target.imageAlt || target.title}
                            division="premium-cars"
                            fallbackLabel={target.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-md bg-[#121417] text-[#D69E56] flex items-center justify-center shrink-0">
                          <CarFront className="w-7 h-7" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2C98A]">
                          {target.referenceCode}
                        </p>
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                          {target.title}
                        </h3>
                        {target.subtitle && (
                          <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] mt-0.5 line-clamp-2">
                            {target.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Real-Time Base Vehicle Price Converter (INR -> USD / GBP / AED) */}
                    {(() => {
                      const baseInr = target.isRentalPackage
                        ? target.dailyRentalInr
                        : target.vehiclePriceInr;
                      const convertedBase = convertInrToSettlement(baseInr, effectiveCurrency);
                      const isOtherSiteCurrency = !SETTLEMENT_ORDER.includes(
                        currency as SettlementCurrency
                      );
                      return (
                        <div className="rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF7F0]/75 dark:bg-[#1A1814] px-3 py-2.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#9A5B13] dark:text-[#F2C98A]">
                                {target.isRentalPackage
                                  ? copy.rentalBaseRateLabel
                                  : copy.vehicleBasePriceLabel}
                              </p>
                              <p className="text-[10px] text-[#525866] dark:text-[#9CA3AF] mt-0.5">
                                {copy.liveSyncHint} · {activeCurrencyMeta.rateHint}
                              </p>
                            </div>
                            <div dir="ltr" className="text-right shrink-0">
                              <motion.p
                                key={`${effectiveCurrency}-${convertedBase}`}
                                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.45, y: -2 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                                className="font-mono text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                              >
                                {formatSettlementAmount(convertedBase, effectiveCurrency)}
                                {target.isRentalPackage && (
                                  <span className="text-[10px] font-normal text-[#525866] dark:text-[#9CA3AF] ms-0.5">
                                    {copy.perDaySuffix}
                                  </span>
                                )}
                              </motion.p>
                              {effectiveCurrency !== 'INR' && (
                                <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                                  {copy.baseInrEquiv}: {formatExactInr(baseInr)}
                                </p>
                              )}
                              {isOtherSiteCurrency && (
                                <p className="font-mono text-[10px] text-[#9A5B13] dark:text-[#F2C98A] tabular-nums">
                                  ≈ {formatCurrencyFromInr(baseInr, currency)} ({currency})
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Compact mobile currency switcher (also mirrors header switcher) */}
                          <div
                            role="group"
                            aria-label={copy.currencyHeading}
                            dir="ltr"
                            className="grid grid-cols-4 gap-1 sm:hidden"
                          >
                            {SETTLEMENT_ORDER.map((code) => {
                              const active = settlementCurrency === code;
                              return (
                                <button
                                  key={code}
                                  type="button"
                                  disabled={isProcessing}
                                  onClick={() => handleSelectSettlementCurrency(code)}
                                  aria-pressed={active}
                                  className={`py-1 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                    active
                                      ? 'bg-[#121417] text-[#F2C98A] border-[#9A5B13]'
                                      : 'bg-white dark:bg-[#14181D] text-[#525866] dark:text-[#9CA3AF] border-[#D9D8D0] dark:border-[#2C313A]'
                                  }`}
                                >
                                  {code}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Tier selector */}
                    <div>
                      <p className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
                        {copy.planHeading}
                      </p>
                      <div className="space-y-2">
                        {tierOptions.map((opt) => {
                          const selected = tier === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isProcessing}
                              onClick={() => setTier(opt.id)}
                              className={`w-full text-start p-3 rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                selected
                                  ? 'bg-[#FAF7F0] dark:bg-[#1E1A13] border-[#9A5B13] dark:border-[#D69E56]'
                                  : 'bg-[#FAFAF8] dark:bg-[#101317] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/50'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                        selected
                                          ? 'border-[#9A5B13] bg-[#9A5B13] dark:border-[#D69E56] dark:bg-[#D69E56]'
                                          : 'border-[#9CA3AF]'
                                      }`}
                                    >
                                      {selected && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-[#121417]" />
                                      )}
                                    </span>
                                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                      {opt.label}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] mt-1 ps-5.5 leading-snug">
                                    {opt.desc}
                                  </p>
                                </div>
                                <span
                                  dir="ltr"
                                  className="font-mono text-xs font-bold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums shrink-0"
                                >
                                  {formatSettlementAmount(
                                    convertInrToSettlement(opt.totalInr, effectiveCurrency),
                                    effectiveCurrency
                                  )}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {tier === 'chauffeur-day' && (
                        <div className="mt-2.5 flex items-center justify-between gap-3 px-3 py-2 rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#F7F7F4] dark:bg-[#101317]">
                          <span className="text-xs font-medium text-[#121417] dark:text-[#F7F7F4]">
                            {copy.daysLabel}
                          </span>
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isProcessing || rentalDays <= 1}
                              onClick={() => setRentalDays((d) => Math.max(1, d - 1))}
                              aria-label="Decrease days"
                              className="w-7 h-7 rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1A1F26] text-xs font-bold cursor-pointer disabled:opacity-40"
                            >
                              −
                            </button>
                            <span dir="ltr" className="w-6 text-center font-mono text-xs font-bold tabular-nums">
                              {rentalDays}
                            </span>
                            <button
                              type="button"
                              disabled={isProcessing || rentalDays >= 14}
                              onClick={() => setRentalDays((d) => Math.min(14, d + 1))}
                              aria-label="Increase days"
                              className="w-7 h-7 rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1A1F26] text-xs font-bold cursor-pointer disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Breakdown */}
                    <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#262B33] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[#525866] dark:text-[#A8AFB9]">
                        <span>{copy.baseLabel}</span>
                        <span dir="ltr" className="font-mono tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                          {formatSettlementAmount(settledPricing.settlementAmount, effectiveCurrency)}
                        </span>
                      </div>
                      {pricing.gstInr > 0 && (
                        <div className="flex items-center justify-between text-[#525866] dark:text-[#A8AFB9]">
                          <span>{copy.gstLabel}</span>
                          <span dir="ltr" className="font-mono tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                            {formatSettlementAmount(settledPricing.settlementGst, effectiveCurrency)}
                          </span>
                        </div>
                      )}
                      <div className="pt-2 mt-1 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex items-baseline justify-between gap-2">
                        <div>
                          <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.totalLabel}
                          </span>
                          <p className="text-[10px] font-mono text-[#6B7280] dark:text-[#9CA3AF] mt-0.5">
                            {activeCurrencyMeta.rateHint}
                          </p>
                        </div>
                        <div dir="ltr" className="text-right shrink-0">
                          <div className="font-mono text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                            {formatSettlementAmount(settledPricing.settlementTotal, effectiveCurrency)}
                          </div>
                          {effectiveCurrency !== 'INR' && (
                            <div className="font-mono text-[10px] text-[#9A5B13] dark:text-[#F2C98A] tabular-nums">
                              {copy.baseInrEquiv}: {formatExactInr(pricing.totalInr)}
                            </div>
                          )}
                        </div>
                      </div>
                      {pricing.gstInr === 0 && (
                        <p className="text-[11px] text-[#1E6B43] dark:text-[#5BD68D] pt-1">
                          {copy.refundableNote}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quiet Security Footer */}
                  <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#262B33] flex items-start gap-2 text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                    <ShieldCheck className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0 mt-0.5" />
                    <span>
                      {gatewayConfig.mode === 'live-razorpay'
                        ? copy.liveNotice
                        : copy.sandboxNotice}
                    </span>
                  </div>
                </aside>

                {/* Right Column: Active Step Form */}
                <div className="lg:col-span-7 p-5 sm:p-6">
                  {step === 'details' ? (
                    <form onSubmit={handleContinueDetails} noValidate className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="book-fullname" className="block text-xs font-semibold mb-1.5">
                            {copy.fullName} <span className="text-[#9A5B13]">*</span>
                          </label>
                          <input
                            id="book-fullname"
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => {
                              setFullName(e.target.value);
                              setDetailError(null);
                            }}
                            placeholder="e.g., Siddharth Verma"
                            className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                          />
                        </div>
                        <div>
                          <label htmlFor="book-phone" className="block text-xs font-semibold mb-1.5">
                            {copy.phone} <span className="text-[#9A5B13]">*</span>
                          </label>
                          <input
                            id="book-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              setDetailError(null);
                            }}
                            placeholder="+91 98200 00000"
                            className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="book-email" className="block text-xs font-semibold mb-1.5">
                          {copy.email} <span className="text-[#9A5B13]">*</span>
                        </label>
                        <input
                          id="book-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setDetailError(null);
                          }}
                          placeholder="name@company.com"
                          className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label htmlFor="book-date" className="flex items-center gap-1.5 text-xs font-semibold mb-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                            <span>{copy.pickupDate}</span>
                            <span className="text-[#9A5B13]">*</span>
                          </label>
                          <input
                            id="book-date"
                            type="date"
                            min={new Date().toISOString().slice(0, 10)}
                            value={pickupDate}
                            onChange={(e) => {
                              setPickupDate(e.target.value);
                              setDetailError(null);
                            }}
                            className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                          />
                        </div>
                        <div>
                          <label htmlFor="book-city" className="flex items-center gap-1.5 text-xs font-semibold mb-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                            <span>{copy.pickupCity}</span>
                          </label>
                          <select
                            id="book-city"
                            value={pickupCity}
                            onChange={(e) => setPickupCity(e.target.value)}
                            className="w-full px-3 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                          >
                            {CITY_OPTIONS.map((city) => (
                              <option key={city} value={city}>
                                {city}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="book-notes" className="block text-xs font-semibold mb-1.5">
                          {copy.notes}
                        </label>
                        <textarea
                          id="book-notes"
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder={copy.notesPlaceholder}
                          className="w-full px-3.5 py-2 text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                        />
                      </div>

                      {detailError && (
                        <div
                          role="alert"
                          className="flex items-center gap-2 rounded-md border border-[#B91C1C]/35 bg-[#FEF2F2] dark:bg-[#2A1517] px-3.5 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{detailError}</span>
                        </div>
                      )}

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        {onRequestCustomQuote ? (
                          <button
                            type="button"
                            onClick={() => {
                              const current = target;
                              handleClose();
                              onRequestCustomQuote(current);
                            }}
                            className="text-xs font-medium text-[#525866] dark:text-[#A8AFB9] hover:text-[#9A5B13] dark:hover:text-[#F2C98A] underline underline-offset-4 cursor-pointer"
                          >
                            {copy.preferQuote}
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-sm font-semibold transition-colors cursor-pointer"
                        >
                          <span>{copy.continueToPay}</span>
                          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                        </button>
                      </div>
                    </form>
                  ) : (
                    <form onSubmit={(e) => void handleExecutePayment(e)} noValidate className="space-y-4">
                      {/* Compact booking contact summary */}
                      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-white dark:bg-[#161A20] border border-[#E3E2DC] dark:border-[#2A2E35] text-xs">
                        <div className="min-w-0 truncate text-[#4B515C] dark:text-[#B4BCC8]">
                          <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            {fullName.trim()}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{pickupDate}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{pickupCity.split('—')[0].trim()}</span>
                        </div>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => {
                            setPaymentError(null);
                            setStep('details');
                          }}
                          className="inline-flex items-center gap-1 text-[#9A5B13] dark:text-[#F2C98A] font-semibold hover:underline shrink-0 cursor-pointer disabled:opacity-40"
                        >
                          <ArrowLeft className="w-3 h-3 rtl:rotate-180" />
                          <span>{copy.editDetails}</span>
                        </button>
                      </div>

                      {/* Settlement Currency Selector: INR · AED · USD · GBP */}
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <p className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.currencyHeading}
                          </p>
                          <span dir="ltr" className="font-mono text-[10px] text-[#9A5B13] dark:text-[#F2C98A]">
                            {SETTLEMENT_CURRENCIES[effectiveCurrency].rateHint}
                          </span>
                        </div>
                        <div
                          role="radiogroup"
                          aria-label={copy.currencyHeading}
                          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                        >
                          {SETTLEMENT_ORDER.map((code) => {
                            const meta = SETTLEMENT_CURRENCIES[code];
                            const loc = copy.currencyLabels[code];
                            const selected = settlementCurrency === code;
                            const previewTotal = convertInrToSettlement(pricing.totalInr, code);
                            return (
                              <button
                                key={code}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                disabled={isProcessing}
                                onClick={() => handleSelectSettlementCurrency(code)}
                                className={`text-start px-2.5 py-2 rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                  selected
                                    ? 'bg-[#FAF7F0] dark:bg-[#231D14] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4]'
                                    : 'bg-white dark:bg-[#161A20] border-[#D9D8D0] dark:border-[#2F3540] text-[#4B515C] dark:text-[#B4BCC8] hover:border-[#9A5B13]/60'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span dir="ltr" className="font-mono text-xs font-bold text-[#121417] dark:text-[#F7F7F4]">
                                    {code === 'AED' ? 'AED' : `${meta.symbol} ${code}`}
                                  </span>
                                  {selected && (
                                    <Check className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" />
                                  )}
                                </div>
                                <p className="text-[10px] font-medium truncate mt-0.5 text-[#121417] dark:text-[#E5E7EB]">
                                  {loc.name}
                                </p>
                                <p dir="ltr" className="font-mono text-[10px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums truncate">
                                  {formatSettlementAmount(previewTotal, code)}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Segmented Payment Method Selector: Card · UPI · International */}
                      <div>
                        <p className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
                          {copy.methodHeading}
                        </p>
                        <div
                          role="tablist"
                          aria-label={copy.methodHeading}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                        >
                          <button
                            type="button"
                            role="tab"
                            aria-selected={method === 'card'}
                            disabled={isProcessing}
                            onClick={() => {
                              setMethod('card');
                              setPaymentError(null);
                            }}
                            className={`text-start p-3 rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                              method === 'card'
                                ? 'bg-[#121417] text-white border-[#121417] dark:bg-[#231D14] dark:border-[#D69E56]'
                                : 'bg-white dark:bg-[#161A20] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#2F3540] hover:border-[#9A5B13]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <CreditCard
                                className={`w-4 h-4 shrink-0 ${
                                  method === 'card'
                                    ? 'text-[#D69E56]'
                                    : 'text-[#9A5B13] dark:text-[#F2C98A]'
                                }`}
                              />
                              <span className="text-xs font-bold">{copy.tabCard}</span>
                            </div>
                            <p
                              className={`text-[10px] mt-1 leading-tight ${
                                method === 'card'
                                  ? 'text-[#D1D5DB]'
                                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
                              }`}
                            >
                              {copy.tabCardSub}
                            </p>
                          </button>

                          <button
                            type="button"
                            role="tab"
                            aria-selected={method === 'upi'}
                            disabled={isProcessing}
                            onClick={() => {
                              setMethod('upi');
                              setPaymentError(null);
                            }}
                            className={`text-start p-3 rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                              method === 'upi'
                                ? 'bg-[#121417] text-white border-[#121417] dark:bg-[#231D14] dark:border-[#D69E56]'
                                : 'bg-white dark:bg-[#161A20] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#2F3540] hover:border-[#9A5B13]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Smartphone
                                className={`w-4 h-4 shrink-0 ${
                                  method === 'upi'
                                    ? 'text-[#D69E56]'
                                    : 'text-[#9A5B13] dark:text-[#F2C98A]'
                                }`}
                              />
                              <span className="text-xs font-bold">{copy.tabUpi}</span>
                            </div>
                            <p
                              className={`text-[10px] mt-1 leading-tight ${
                                method === 'upi'
                                  ? 'text-[#D1D5DB]'
                                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
                              }`}
                            >
                              {copy.tabUpiSub}
                            </p>
                          </button>

                          <button
                            type="button"
                            role="tab"
                            aria-selected={method === 'international'}
                            disabled={isProcessing}
                            onClick={() => {
                              setMethod('international');
                              setPaymentError(null);
                            }}
                            className={`text-start p-3 rounded-md border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                              method === 'international'
                                ? 'bg-[#121417] text-white border-[#121417] dark:bg-[#231D14] dark:border-[#D69E56]'
                                : 'bg-white dark:bg-[#161A20] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#2F3540] hover:border-[#9A5B13]'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Globe
                                className={`w-4 h-4 shrink-0 ${
                                  method === 'international'
                                    ? 'text-[#D69E56]'
                                    : 'text-[#9A5B13] dark:text-[#F2C98A]'
                                }`}
                              />
                              <span className="text-xs font-bold">{copy.tabIntl}</span>
                            </div>
                            <p
                              className={`text-[10px] mt-1 leading-tight ${
                                method === 'international'
                                  ? 'text-[#D1D5DB]'
                                  : 'text-[#6B7280] dark:text-[#9CA3AF]'
                              }`}
                            >
                              {copy.tabIntlSub}
                            </p>
                          </button>
                        </div>
                      </div>

                      {/* Live Razorpay Mode: Delegate card/UPI/international capture to official PCI iframe */}
                      {gatewayConfig.mode === 'live-razorpay' && gatewayConfig.razorpayEnabled ? (
                        <div className="rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] p-4 space-y-2.5 text-xs">
                          <div className="flex items-center gap-2 font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            <Lock className="w-4 h-4 text-[#1E6B43]" />
                            <span>
                              {method === 'card'
                                ? `Razorpay Hosted Card Checkout · ${effectiveCurrency} (3D Secure / OTP)`
                                : method === 'international'
                                  ? `Razorpay International Multi-Currency Checkout · ${effectiveCurrency}`
                                  : 'Razorpay Hosted UPI Checkout · INR (GPay, PhonePe, Paytm, QR)'}
                            </span>
                          </div>
                          <p className="text-[#525866] dark:text-[#A8AFB9] leading-relaxed">
                            You will complete authorization inside Razorpay&apos;s encrypted checkout overlay. Payment signatures are verified server-side before issuing your booking voucher.
                          </p>
                        </div>
                      ) : method === 'card' ? (
                        <fieldset disabled={isProcessing} className="space-y-3.5 border-0 p-0 m-0">
                          {/* Compact luxury card preview bar */}
                          <div className="dark-keep-bg dark-keep-text rounded-lg bg-gradient-to-br from-[#121417] via-[#1C2026] to-[#2B2216] border border-[#D69E56]/35 px-4 py-3 text-white flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono tracking-[0.16em] text-[#D69E56] uppercase">
                                MAHI PAY · CARD · {effectiveCurrency}
                              </span>
                              {renderCardBrandBadge(detectedNetwork)}
                            </div>
                            <div
                              dir="ltr"
                              className="font-mono text-sm sm:text-base tracking-[0.12em] text-white/95 tabular-nums"
                            >
                              {maskedPreviewDigits}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-[#CBD5E1] font-mono">
                              <span className="truncate uppercase max-w-[65%]">
                                {cardHolder.trim() || 'CARDHOLDER NAME'}
                              </span>
                              <span dir="ltr">{cardExpiry || 'MM / YY'}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <label htmlFor="pay-card-number" className="text-xs font-semibold">
                              {copy.cardNumber}
                            </label>
                            <button
                              type="button"
                              onClick={handleFillSampleTestCard}
                              className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2C98A] hover:underline cursor-pointer"
                            >
                              {copy.fillTestCard}
                            </button>
                          </div>
                          <div className="relative -mt-2">
                            <input
                              id="pay-card-number"
                              type="text"
                              inputMode="numeric"
                              autoComplete="cc-number"
                              dir="ltr"
                              value={cardNumber}
                              onChange={(e) => {
                                setCardNumber(formatCardNumberDisplay(e.target.value));
                                setPaymentError(null);
                              }}
                              placeholder="4111 1111 1111 1111"
                              className="w-full px-3.5 pe-20 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] tabular-nums"
                            />
                            <div className="absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none text-[10px] font-mono font-bold text-[#9A5B13] dark:text-[#F2C98A] uppercase">
                              {detectedNetwork || 'VISA/MC'}
                            </div>
                          </div>

                          <div>
                            <label htmlFor="pay-card-holder" className="block text-xs font-semibold mb-1.5">
                              {copy.cardHolder}
                            </label>
                            <input
                              id="pay-card-holder"
                              type="text"
                              autoComplete="cc-name"
                              value={cardHolder}
                              onChange={(e) => {
                                setCardHolder(e.target.value);
                                setPaymentError(null);
                              }}
                              placeholder="Name on card"
                              className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label htmlFor="pay-card-expiry" className="block text-xs font-semibold mb-1.5">
                                {copy.expiry}
                              </label>
                              <input
                                id="pay-card-expiry"
                                type="text"
                                inputMode="numeric"
                                autoComplete="cc-exp"
                                dir="ltr"
                                maxLength={7}
                                value={cardExpiry}
                                onChange={(e) => {
                                  setCardExpiry(formatExpiryDisplay(e.target.value));
                                  setPaymentError(null);
                                }}
                                placeholder="08 / 29"
                                className="w-full px-3.5 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] tabular-nums"
                              />
                            </div>
                            <div>
                              <label htmlFor="pay-card-cvv" className="block text-xs font-semibold mb-1.5">
                                {copy.cvv}
                              </label>
                              <input
                                id="pay-card-cvv"
                                type="password"
                                inputMode="numeric"
                                autoComplete="cc-csc"
                                dir="ltr"
                                maxLength={expectedCvvLen}
                                value={cardCvv}
                                onChange={(e) => {
                                  setCardCvv(e.target.value.replace(/\D/g, '').slice(0, expectedCvvLen));
                                  setPaymentError(null);
                                }}
                                placeholder={expectedCvvLen === 4 ? '••••' : '•••'}
                                className="w-full px-3.5 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] tabular-nums"
                              />
                            </div>
                          </div>

                          <p className="flex items-center gap-1.5 text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                            <Lock className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" />
                            <span>{copy.pciNote}</span>
                          </p>
                        </fieldset>
                      ) : method === 'upi' ? (
                        /* UPI Tab (strictly INR per NPCI mandate) */
                        <fieldset disabled={isProcessing} className="space-y-3.5 border-0 p-0 m-0">
                          {settlementCurrency !== 'INR' && (
                            <div className="rounded-md border border-[#9A5B13]/40 bg-[#FAF7F0] dark:bg-[#231D14] px-3.5 py-2.5 text-[11px] text-[#4B515C] dark:text-[#E5D5BC] flex flex-wrap items-center justify-between gap-2">
                              <span>
                                {copy.upiInrNotice}{' '}
                                <strong dir="ltr" className="font-mono text-[#121417] dark:text-white tabular-nums">
                                  {formatExactInr(pricing.totalInr)}
                                </strong>
                                .
                              </span>
                              <div className="inline-flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleSelectSettlementCurrency('INR')}
                                  className="px-2 py-1 rounded border border-[#9A5B13]/60 text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2C98A] hover:bg-white dark:hover:bg-[#161A20] cursor-pointer"
                                >
                                  {copy.switchToInrBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMethod('international')}
                                  className="px-2 py-1 rounded bg-[#121417] text-white text-[10px] font-semibold hover:bg-[#9A5B13] cursor-pointer"
                                >
                                  {copy.switchToIntlBtn} ({settlementCurrency})
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Sub-mode switch: UPI ID / Apps vs Scan QR */}
                          <div className="inline-flex p-1 rounded-md bg-[#EBEAE4] dark:bg-[#181C22] border border-[#DFDDD5] dark:border-[#2C313A]">
                            <button
                              type="button"
                              onClick={() => {
                                setUpiSubMode('vpa');
                                setPaymentError(null);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                                upiSubMode === 'vpa'
                                  ? 'bg-white dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                                  : 'text-[#525866] dark:text-[#9CA3AF]'
                              }`}
                            >
                              <Smartphone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                              <span>{copy.upiModeVpa}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUpiSubMode('qr');
                                setQrSecondsLeft(300);
                                setPaymentError(null);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                                upiSubMode === 'qr'
                                  ? 'bg-white dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                                  : 'text-[#525866] dark:text-[#9CA3AF]'
                              }`}
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                              <span>{copy.upiModeQr}</span>
                            </button>
                          </div>

                          {upiSubMode === 'vpa' ? (
                            <div className="space-y-3.5">
                              <div>
                                <p className="text-xs font-semibold mb-2">{copy.upiAppLabel}</p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  {UPI_APPS.map((app) => {
                                    const active = selectedUpiApp === app.id;
                                    return (
                                      <button
                                        key={app.id}
                                        type="button"
                                        onClick={() => {
                                          setSelectedUpiApp(app.id);
                                          if (!upiVpa.includes('@') && upiVpa.trim()) {
                                            setUpiVpa(`${upiVpa.trim()}${app.defaultHandle}`);
                                          }
                                        }}
                                        className={`px-3 py-2.5 rounded-md border text-xs font-semibold text-center transition-colors cursor-pointer ${
                                          active
                                            ? 'bg-[#FAF7F0] dark:bg-[#231D14] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-[#F2C98A]'
                                            : 'bg-white dark:bg-[#161A20] border-[#D9D8D0] dark:border-[#2F3540] text-[#4B515C] dark:text-[#B4BCC8] hover:border-[#9A5B13]/60'
                                        }`}
                                      >
                                        {app.short}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <label htmlFor="pay-upi-vpa" className="block text-xs font-semibold mb-1.5">
                                  {copy.upiIdLabel}
                                </label>
                                <div className="flex items-stretch gap-2">
                                  <input
                                    id="pay-upi-vpa"
                                    type="text"
                                    dir="ltr"
                                    autoComplete="off"
                                    value={upiVpa}
                                    onChange={(e) => {
                                      setUpiVpa(e.target.value.replace(/\s/g, ''));
                                      setVpaVerified(false);
                                      setPaymentError(null);
                                    }}
                                    placeholder="yourname@okhdfcbank"
                                    className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleVerifyVpa}
                                    disabled={vpaVerifying || !upiVpa.trim()}
                                    className="px-3.5 min-h-[42px] rounded-md border border-[#9A5B13]/65 bg-white dark:bg-[#1A1F26] hover:bg-[#FAF7F0] text-xs font-semibold text-[#9A5B13] dark:text-[#F2C98A] inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                                  >
                                    {vpaVerifying ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : vpaVerified ? (
                                      <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" />
                                    ) : null}
                                    <span>{copy.verifyVpa}</span>
                                  </button>
                                </div>

                                {vpaVerified && (
                                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#1E6B43] dark:text-[#5BD68D]">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{copy.vpaVerified}: {upiVpa.trim()}</span>
                                  </p>
                                )}

                                {/* Quick handle suffix helpers */}
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {UPI_HANDLES.map((handle) => (
                                    <button
                                      key={handle}
                                      type="button"
                                      onClick={() => handleApplyUpiHandle(handle)}
                                      className="px-2 py-1 rounded border border-[#E3E2DC] dark:border-[#2C313A] bg-white dark:bg-[#161A20] hover:border-[#9A5B13] font-mono text-[10px] text-[#525866] dark:text-[#B4BCC8] transition-colors cursor-pointer"
                                    >
                                      {handle}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ) : (
                            /* Scan UPI QR Sub-mode */
                            <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] p-4 flex flex-col sm:flex-row items-center gap-4">
                              <div className="w-40 h-40 rounded-md border border-[#E3E2DC] bg-white p-2 flex items-center justify-center shrink-0">
                                {qrDataUrl ? (
                                  <img
                                    src={qrDataUrl}
                                    alt={`UPI QR code for ${formatExactInr(pricing.totalInr)}`}
                                    className="w-full h-full object-contain"
                                  />
                                ) : (
                                  <Loader2 className="w-6 h-6 text-[#9A5B13] animate-spin" />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-start">
                                <p className="text-xs text-[#4B515C] dark:text-[#B4BCC8] leading-relaxed">
                                  {copy.qrInstruction}
                                </p>
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                                  <span dir="ltr" className="font-mono font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                                    {formatExactInr(pricing.totalInr)}
                                  </span>
                                  <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
                                  <span className="text-[11px] text-[#525866] dark:text-[#9CA3AF] font-mono tabular-nums">
                                    {copy.qrExpires} {formattedQrCountdown}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyMerchantVpa()}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#D9D8D0] dark:border-[#343942] bg-[#F7F7F4] dark:bg-[#101317] font-mono text-[11px] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] cursor-pointer"
                                  >
                                    {vpaCopied ? (
                                      <Check className="w-3 h-3 text-[#1E6B43]" />
                                    ) : (
                                      <Copy className="w-3 h-3 text-[#9A5B13]" />
                                    )}
                                    <span dir="ltr">
                                      {vpaCopied ? copy.copiedVpa : gatewayConfig.upiMerchantVpa}
                                    </span>
                                  </button>

                                  <a
                                    href={upiIntentUri}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#9A5B13]/60 text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2C98A] hover:bg-[#FAF7F0] dark:hover:bg-[#231D14]"
                                  >
                                    <span>{copy.openUpiApp}</span>
                                    <ArrowUpRight className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}
                        </fieldset>
                      ) : (
                        /* International Multi-Currency Tab (AED / USD / INR) */
                        <fieldset disabled={isProcessing} className="space-y-3.5 border-0 p-0 m-0">
                          {/* International Sub-Channel Switcher */}
                          <div className="flex flex-wrap gap-1 p-1 rounded-md bg-[#EBEAE4] dark:bg-[#181C22] border border-[#DFDDD5] dark:border-[#2C313A]">
                            <button
                              type="button"
                              onClick={() => {
                                setIntlChannel('intl-card');
                                setPaymentError(null);
                              }}
                              className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                                intlChannel === 'intl-card'
                                  ? 'bg-white dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                                  : 'text-[#525866] dark:text-[#9CA3AF]'
                              }`}
                            >
                              <CreditCard className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                              <span>{copy.intlSubCard}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIntlChannel('wallet');
                                setPaymentError(null);
                              }}
                              className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                                intlChannel === 'wallet'
                                  ? 'bg-white dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                                  : 'text-[#525866] dark:text-[#9CA3AF]'
                              }`}
                            >
                              <Wallet className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                              <span>{copy.intlSubWallet}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIntlChannel('swift-wire');
                                setPaymentError(null);
                              }}
                              className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                                intlChannel === 'swift-wire'
                                  ? 'bg-white dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                                  : 'text-[#525866] dark:text-[#9CA3AF]'
                              }`}
                            >
                              <Building2 className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                              <span>{copy.intlSubWire}</span>
                            </button>
                          </div>

                          {/* Billing Country & Settlement Desk Strip */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label htmlFor="pay-intl-country" className="block text-xs font-semibold mb-1.5">
                                {copy.billingCountryLabel}
                              </label>
                              <select
                                id="pay-intl-country"
                                value={billingCountry}
                                onChange={(e) => setBillingCountry(e.target.value)}
                                className="w-full px-3 py-2 min-h-[40px] text-xs rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                              >
                                {BILLING_COUNTRIES.map((c) => (
                                  <option key={c.code} value={c.code}>
                                    {c.name} ({c.code})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex flex-col justify-end">
                              <span className="block text-xs font-semibold mb-1.5">
                                {copy.corridorLabel}
                              </span>
                              <div className="px-3 py-2 min-h-[40px] rounded-md bg-white dark:bg-[#161A20] border border-[#E3E2DC] dark:border-[#2A2E35] flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                                  {effectiveCurrency === 'AED'
                                    ? 'Dubai Desk · Najmat Group'
                                    : effectiveCurrency === 'GBP'
                                      ? 'UK Desk · London GBP'
                                      : effectiveCurrency === 'USD'
                                        ? 'Global SWIFT Corridor'
                                        : 'India NRE / Domestic'}
                                </span>
                                <span dir="ltr" className="font-mono text-[10px] font-bold text-[#9A5B13] dark:text-[#F2C98A] shrink-0">
                                  {effectiveCurrency}
                                </span>
                              </div>
                            </div>
                          </div>

                          {intlChannel === 'intl-card' ? (
                            <div className="space-y-3">
                              {/* Luxury International 3DS Card Preview */}
                              <div className="dark-keep-bg dark-keep-text rounded-lg bg-gradient-to-br from-[#0F141B] via-[#1B222C] to-[#2C2214] border border-[#D69E56]/40 px-4 py-3 text-white flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-mono tracking-[0.14em] text-[#D69E56] uppercase">
                                    INTERNATIONAL 3DS · {effectiveCurrency} · {billingCountry}
                                  </span>
                                  {renderCardBrandBadge(detectedNetwork)}
                                </div>
                                <div
                                  dir="ltr"
                                  className="font-mono text-sm sm:text-base tracking-[0.12em] text-white/95 tabular-nums"
                                >
                                  {maskedPreviewDigits}
                                </div>
                                <div className="flex items-center justify-between text-[10px] text-[#CBD5E1] font-mono">
                                  <span className="truncate uppercase max-w-[65%]">
                                    {cardHolder.trim() || 'CARDHOLDER NAME'}
                                  </span>
                                  <span dir="ltr">{cardExpiry || 'MM / YY'}</span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <label htmlFor="pay-intl-card-number" className="text-xs font-semibold">
                                  {copy.cardNumber}
                                </label>
                                <button
                                  type="button"
                                  onClick={handleFillSampleTestCard}
                                  className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2C98A] hover:underline cursor-pointer"
                                >
                                  {copy.fillTestCard}
                                </button>
                              </div>
                              <div className="relative -mt-1.5">
                                <input
                                  id="pay-intl-card-number"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="cc-number"
                                  dir="ltr"
                                  value={cardNumber}
                                  onChange={(e) => {
                                    setCardNumber(formatCardNumberDisplay(e.target.value));
                                    setPaymentError(null);
                                  }}
                                  placeholder="4111 1111 1111 1111"
                                  className="w-full px-3.5 pe-20 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] tabular-nums"
                                />
                                <div className="absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none text-[10px] font-mono font-bold text-[#9A5B13] dark:text-[#F2C98A] uppercase">
                                  {detectedNetwork || 'VISA/MC/AMEX'}
                                </div>
                              </div>

                              <div>
                                <label htmlFor="pay-intl-card-holder" className="block text-xs font-semibold mb-1.5">
                                  {copy.cardHolder}
                                </label>
                                <input
                                  id="pay-intl-card-holder"
                                  type="text"
                                  autoComplete="cc-name"
                                  value={cardHolder}
                                  onChange={(e) => {
                                    setCardHolder(e.target.value);
                                    setPaymentError(null);
                                  }}
                                  placeholder="Name on card"
                                  className="w-full px-3.5 py-2.5 min-h-[42px] text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label htmlFor="pay-intl-card-expiry" className="block text-xs font-semibold mb-1.5">
                                    {copy.expiry}
                                  </label>
                                  <input
                                    id="pay-intl-card-expiry"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="cc-exp"
                                    dir="ltr"
                                    maxLength={7}
                                    value={cardExpiry}
                                    onChange={(e) => {
                                      setCardExpiry(formatExpiryDisplay(e.target.value));
                                      setPaymentError(null);
                                    }}
                                    placeholder="08 / 29"
                                    className="w-full px-3.5 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] tabular-nums"
                                  />
                                </div>
                                <div>
                                  <label htmlFor="pay-intl-card-cvv" className="block text-xs font-semibold mb-1.5">
                                    {copy.cvv}
                                  </label>
                                  <input
                                    id="pay-intl-card-cvv"
                                    type="password"
                                    inputMode="numeric"
                                    autoComplete="cc-csc"
                                    dir="ltr"
                                    maxLength={expectedCvvLen}
                                    value={cardCvv}
                                    onChange={(e) => {
                                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, expectedCvvLen));
                                      setPaymentError(null);
                                    }}
                                    placeholder={expectedCvvLen === 4 ? '••••' : '•••'}
                                    className="w-full px-3.5 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] tabular-nums"
                                  />
                                </div>
                              </div>

                              <p className="flex items-center gap-1.5 text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                                <Lock className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" />
                                <span>{copy.pciNote}</span>
                              </p>
                            </div>
                          ) : intlChannel === 'wallet' ? (
                            <div className="space-y-3">
                              <p className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                {copy.walletHeading}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {(
                                  [
                                    {
                                      id: 'apple-pay' as WalletProvider,
                                      title: 'Apple Pay',
                                      sub: 'Biometric Safari / iOS Token',
                                    },
                                    {
                                      id: 'google-pay' as WalletProvider,
                                      title: 'Google Pay International',
                                      sub: 'Global Tokenized Card Vault',
                                    },
                                  ] as const
                                ).map((w) => {
                                  const active = walletProvider === w.id;
                                  return (
                                    <button
                                      key={w.id}
                                      type="button"
                                      onClick={() => {
                                        setWalletProvider(w.id);
                                        setPaymentError(null);
                                      }}
                                      className={`text-start p-3.5 rounded-md border transition-colors cursor-pointer ${
                                        active
                                          ? 'bg-[#FAF7F0] dark:bg-[#231D14] border-[#9A5B13] dark:border-[#D69E56]'
                                          : 'bg-white dark:bg-[#161A20] border-[#D9D8D0] dark:border-[#2F3540] hover:border-[#9A5B13]/60'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                                          {w.title}
                                        </span>
                                        {active && (
                                          <CheckCircle2 className="w-4 h-4 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" />
                                        )}
                                      </div>
                                      <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] mt-1">
                                        {w.sub}
                                      </p>
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] px-3.5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="text-[#525866] dark:text-[#A8AFB9]">
                                  {copy.walletSub} <strong className="text-[#121417] dark:text-white">{effectiveCurrency}</strong> ({billingCountry})
                                </span>
                                <span dir="ltr" className="font-mono font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                                  {formatSettlementAmount(settledPricing.settlementTotal, effectiveCurrency)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            /* UAE IBAN / Global SWIFT / India RTGS Wire */
                            <div className="space-y-3">
                              <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] p-4 space-y-3 text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                                      {copy.wireBeneficiaryLabel}
                                    </p>
                                    <p className="font-semibold text-[#121417] dark:text-[#F7F7F4] mt-0.5">
                                      {wireBeneficiary}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                                      {copy.wireDeskLabel}
                                    </p>
                                    <p dir="ltr" className="font-mono font-bold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums mt-0.5">
                                      {formatSettlementAmount(settledPricing.settlementTotal, effectiveCurrency)}
                                      {effectiveCurrency !== 'INR' && (
                                        <span className="ms-1.5 text-[10px] font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                                          ({formatExactInr(pricing.totalInr)})
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>

                                <div className="pt-2.5 border-t border-[#EBEAE4] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] dark:text-[#9CA3AF]">
                                      {copy.wireNarrationLabel}
                                    </p>
                                    <p dir="ltr" className="font-mono font-bold text-[#121417] dark:text-[#F7F7F4] mt-0.5">
                                      {wireNarration}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyWireNarration()}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#D9D8D0] dark:border-[#343942] bg-[#F7F7F4] dark:bg-[#101317] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] cursor-pointer"
                                  >
                                    {wireRefCopied ? (
                                      <Check className="w-3 h-3 text-[#1E6B43]" />
                                    ) : (
                                      <Copy className="w-3 h-3 text-[#9A5B13]" />
                                    )}
                                    <span>{wireRefCopied ? copy.wireCopiedRef : copy.wireCopyRef}</span>
                                  </button>
                                </div>

                                <p className="text-[11px] leading-relaxed text-[#525866] dark:text-[#9CA3AF]">
                                  {copy.wireCoordsNote}
                                </p>
                              </div>

                              <div>
                                <label htmlFor="pay-wire-ref" className="block text-xs font-semibold mb-1.5">
                                  {copy.wireRefInputLabel}
                                </label>
                                <input
                                  id="pay-wire-ref"
                                  type="text"
                                  dir="ltr"
                                  maxLength={36}
                                  autoComplete="off"
                                  value={wireRef}
                                  onChange={(e) => {
                                    setWireRef(e.target.value.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 36));
                                    setPaymentError(null);
                                  }}
                                  placeholder={copy.wireRefPlaceholder}
                                  className="w-full px-3.5 py-2.5 min-h-[42px] font-mono text-sm rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#323842] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                                />
                              </div>
                            </div>
                          )}
                        </fieldset>
                      )}

                      {/* Live Staged Payment Processing Bar */}
                      <AnimatePresence>
                        {isProcessing && (
                          <motion.div
                            role="status"
                            aria-live="polite"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] px-3.5 py-3 flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {processingPhase === 'done' ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" />
                                ) : (
                                  <Loader2
                                    className={`w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0 ${
                                      prefersReducedMotion ? '' : 'animate-spin'
                                    }`}
                                  />
                                )}
                                <span className="font-medium truncate">{phaseLabel}</span>
                              </div>
                              <span dir="ltr" className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#D69E56] tabular-nums shrink-0">
                                {Math.round(progressFraction * 100)}%
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {paymentError && (
                        <div
                          role="alert"
                          className="flex items-center gap-2 rounded-md border border-[#B91C1C]/35 bg-[#FEF2F2] dark:bg-[#2A1517] px-3.5 py-2.5 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{paymentError}</span>
                        </div>
                      )}

                      {/* Primary Pay Button */}
                      <button
                        type="submit"
                        disabled={isProcessing}
                        aria-busy={isProcessing}
                        className={`relative overflow-hidden w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[46px] rounded-md text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                          processingPhase === 'done'
                            ? 'bg-[#1E6B43] cursor-default'
                            : isProcessing
                              ? 'bg-[#121417] cursor-wait'
                              : 'bg-[#9A5B13] hover:bg-[#7E490D] cursor-pointer'
                        }`}
                      >
                        {isProcessing && (
                          <motion.span
                            aria-hidden="true"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: progressFraction }}
                            transition={{ duration: prefersReducedMotion ? 0.01 : 0.4 }}
                            className={`absolute inset-0 pointer-events-none ${
                              isRtl ? 'origin-right' : 'origin-left'
                            } ${
                              processingPhase === 'done' ? 'bg-[#1E6B43]' : 'bg-[#D69E56]/25'
                            }`}
                          />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-2">
                          {isProcessing ? (
                            processingPhase === 'done' ? (
                              <Check className="w-4 h-4" strokeWidth={2.5} />
                            ) : (
                              <Loader2 className={`w-4 h-4 ${prefersReducedMotion ? '' : 'animate-spin'}`} />
                            )
                          ) : (
                            <Lock className="w-4 h-4" />
                          )}
                          <span>
                            {isProcessing
                              ? phaseLabel
                              : gatewayConfig.mode === 'live-razorpay' && gatewayConfig.razorpayEnabled
                                ? `${copy.payLiveBtn} · ${formatSettlementAmount(settledPricing.settlementTotal, effectiveCurrency)}`
                                : method === 'upi' && upiSubMode === 'qr'
                                  ? `${copy.confirmQrPaid} · ${formatExactInr(pricing.totalInr)}`
                                  : method === 'international' && intlChannel === 'swift-wire'
                                    ? `${copy.wireSubmitBtn} · ${formatSettlementAmount(settledPricing.settlementTotal, effectiveCurrency)}`
                                    : `${copy.payBtnPrefix} ${formatSettlementAmount(settledPricing.settlementTotal, effectiveCurrency)}`}
                          </span>
                        </span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
