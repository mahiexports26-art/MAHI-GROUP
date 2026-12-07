import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import { PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useCurrency } from '../currency/CurrencyContext';
import { EstimateRangeInr, formatEstimateRange } from '../utils/currency';
import { ResilientImage } from './ResilientImage';

export interface VehicleAlertTarget {
  id: string;
  referenceCode: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt?: string;
  estimateRangeInr?: EstimateRangeInr;
  priceLabel?: string;
}

export type AlertMatchScope = 'exact' | 'similar-trim' | 'broader-class';
export type AlertAcquisitionMode =
  | 'outright'
  | 'corporate-lease'
  | 'cbu-import'
  | 'export';

export interface VehicleStockAlertRecord {
  alertId: string;
  vehicleId: string;
  vehicleRef: string;
  vehicleTitle: string;
  fullName: string;
  email: string;
  phone: string;
  channels: {
    email: boolean;
    whatsapp: boolean;
    smsCall: boolean;
  };
  matchScope: AlertMatchScope;
  yearRange: string;
  maxBudget: string;
  preferredColor: string;
  maxMileage: string;
  acquisitionMode: AlertAcquisitionMode;
  deliveryCity: string;
  notes: string;
  createdAt: number;
}

const STORAGE_KEY = 'mahi_vehicle_stock_alerts_v1';
export const STOCK_ALERTS_EVENT = 'mahi-stock-alerts-updated';

export function loadVehicleStockAlerts(): Record<string, VehicleStockAlertRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, VehicleStockAlertRecord>;
  } catch {
    return {};
  }
}

export function saveVehicleStockAlert(record: VehicleStockAlertRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadVehicleStockAlerts();
    current[record.vehicleId] = record;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent(STOCK_ALERTS_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function removeVehicleStockAlert(vehicleId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadVehicleStockAlerts();
    delete current[vehicleId];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent(STOCK_ALERTS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function isVehicleSoldOut(item: {
  division?: string;
  soldOut?: boolean;
  availability?: string;
}): boolean {
  if (item.division && item.division !== 'premium-cars') return false;
  if (item.soldOut) return true;
  if (!item.availability) return false;
  return /\bsold\s*out\b|\bsold\b/i.test(item.availability);
}

interface VehicleStockAlertModalProps {
  vehicle: VehicleAlertTarget | null;
  onClose: () => void;
}

export function VehicleStockAlertModal({
  vehicle,
  onClose,
}: VehicleStockAlertModalProps) {
  const { language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const { currency } = useCurrency();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channelEmail, setChannelEmail] = useState(true);
  const [channelWhatsapp, setChannelWhatsapp] = useState(true);
  const [channelSms, setChannelSms] = useState(false);
  const [matchScope, setMatchScope] = useState<AlertMatchScope>('similar-trim');
  const [yearRange, setYearRange] = useState('2024–2026');
  const [maxBudget, setMaxBudget] = useState('');
  const [preferredColor, setPreferredColor] = useState('Any Verified Finish');
  const [maxMileage, setMaxMileage] = useState('Under 5,000 km');
  const [acquisitionMode, setAcquisitionMode] = useState<AlertAcquisitionMode>('outright');
  const [deliveryCity, setDeliveryCity] = useState('Bangalore / Pan-India');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<VehicleStockAlertRecord | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const copy = useMemo(() => {
    if (language === 'hi') {
      return {
        kicker: 'ऑटोमेटेड स्टॉक अलर्ट · प्रीमियम ऑटोमोटिव',
        soldOutTag: 'बिक चुका (सोल्ड आउट)',
        heading: 'उपलब्ध होने पर सूचित करें',
        subtext:
          'अपना संपर्क विवरण और पसंदीदा कार विनिर्देश दर्ज करें। समान वाहन स्टॉक या CBU आवंटन में आते ही हमारी टीम आपको तुरंत अलर्ट भेजेगी।',
        contactHeading: 'संपर्क विवरण',
        fullName: 'पूरा नाम',
        email: 'ईमेल पता',
        phone: 'फ़ोन / WhatsApp नंबर',
        channelsLabel: 'अलर्ट माध्यम चुनें',
        channelEmail: 'ईमेल अलर्ट',
        channelWhatsapp: 'WhatsApp',
        channelSms: 'SMS / कॉल',
        reqsHeading: 'वाहन प्राथमिकताएँ',
        matchScopeLabel: 'मैच स्तर',
        scopeExact: 'समान मॉडल व स्पेक',
        scopeSimilar: 'समान ट्रिम / नया वर्ष',
        scopeBroader: 'समान श्रेणी विकल्प',
        yearRange: 'पसंदीदा मॉडल वर्ष',
        maxBudget: 'अधिकतम बजट',
        color: 'बाहरी रंग',
        mileage: 'अधिकतम माइलेज',
        acquisition: 'खरीद विकल्प',
        city: 'डिलीवरी शहर',
        notes: 'अतिरिक्त आवश्यकताएँ (इंटीरियर, पैकेज आदि)',
        submitBtn: 'स्टॉक अलर्ट सक्रिय करें',
        updateBtn: 'अलर्ट अपडेट करें',
        cancel: 'रद्द करें',
        confirmedTitle: 'वाहन स्टॉक अलर्ट सक्रिय हो गया',
        confirmedBody:
          'आपकी प्राथमिकताएँ इस डिवाइस पर सहेजी गई हैं। लाइव प्राथमिकता अलर्ट के लिए नीचे दिए बटन से इसे सीधे ऑटोमोटिव डेस्क पर भेजें।',
        alertIdLabel: 'अलर्ट संदर्भ ID',
        sendWhatsapp: 'WhatsApp डेस्क को भेजें',
        copyBrief: 'अलर्ट सारांश कॉपी करें',
        copied: 'कॉपी हो गया',
        editAlert: 'विवरण बदलें',
        removeAlert: 'अलर्ट हटाएँ',
        close: 'बंद करें',
        deskNote: 'समान मॉडल आवंटन आते ही प्राथमिकता सूचना',
      };
    }
    if (language === 'ar') {
      return {
        kicker: 'تنبيه تلقائي للتوفر · السيارات الفاخرة',
        soldOutTag: 'نفذت الكمية',
        heading: 'أبلغني عند التوفر',
        subtext:
          'أدخل بيانات التواصل ومواصفات المركبة المطلوبة لتلقي تنبيه فوري عند وصول مركبة مماثلة أو تخصيص CBU جديد.',
        contactHeading: 'بيانات التواصل',
        fullName: 'الاسم الكامل',
        email: 'البريد الإلكتروني',
        phone: 'رقم الهاتف / واتساب',
        channelsLabel: 'قنوات التنبيه المفضلة',
        channelEmail: 'البريد الإلكتروني',
        channelWhatsapp: 'واتساب',
        channelSms: 'رسالة / اتصال',
        reqsHeading: 'متطلبات المركبة',
        matchScopeLabel: 'نطاق المطابقة',
        scopeExact: 'نفس الطراز والمواصفات',
        scopeSimilar: 'فئة مماثلة / سنة أحدث',
        scopeBroader: 'بدائل من نفس الفئة',
        yearRange: 'سنة الصنع المفضلة',
        maxBudget: 'الحد الأقصى للميزانية',
        color: 'اللون الخارجي',
        mileage: 'أقصى عداد كيلومترات',
        acquisition: 'نوع الاستحواذ',
        city: 'مدينة التسليم',
        notes: 'ملاحظات إضافية (المقصورة، الباقات الخاصة...)',
        submitBtn: 'تفعيل تنبيه التوفر',
        updateBtn: 'تحديث التنبيه',
        cancel: 'إلغاء',
        confirmedTitle: 'تم تفعيل تنبيه توفر المركبة',
        confirmedBody:
          'تم حفظ تفضيلات التنبيه على هذا الجهاز. أرسل الملخص مباشرة إلى مكتب السيارات عبر واتساب لتسجيل أولوية الإشعار الفوري.',
        alertIdLabel: 'رقم مرجع التنبيه',
        sendWhatsapp: 'إرسال إلى واتساب المكتب',
        copyBrief: 'نسخ ملخص التنبيه',
        copied: 'تم النسخ',
        editAlert: 'تعديل المتطلبات',
        removeAlert: 'إلغاء التنبيه',
        close: 'إغلاق',
        deskNote: 'أولوية الإشعار عند وصول مخزون مماثل',
      };
    }
    return {
      kicker: 'Automated Restock Alert · Premium Automotive',
      soldOutTag: 'Sold Out',
      heading: 'Notify me when available',
      subtext:
        'Leave your contact details and target vehicle requirements. We will alert you as soon as an identical allocation or matching low-mileage unit arrives in stock.',
      contactHeading: 'Contact Details',
      fullName: 'Full Name',
      email: 'Email Address',
      phone: 'Phone / WhatsApp',
      channelsLabel: 'Alert Delivery Channels',
      channelEmail: 'Email Alert',
      channelWhatsapp: 'WhatsApp',
      channelSms: 'SMS / Call',
      reqsHeading: 'Specific Vehicle Requirements',
      matchScopeLabel: 'Match Flexibility',
      scopeExact: 'Exact Model & Spec',
      scopeSimilar: 'Similar Trim / Next Year',
      scopeBroader: 'Comparable Class',
      yearRange: 'Preferred Model Years',
      maxBudget: 'Target Budget',
      color: 'Exterior Finish',
      mileage: 'Maximum Odometer',
      acquisition: 'Acquisition Preference',
      city: 'Delivery City / Port',
      notes: 'Additional Specs (interior hide, rear lounge, armor/PPF, etc.)',
      submitBtn: 'Activate Restock Alert',
      updateBtn: 'Update Alert Preferences',
      cancel: 'Cancel',
      confirmedTitle: 'Restock Alert Activated',
      confirmedBody:
        'Your vehicle watch criteria are saved on this device. Forward directly to our Automotive Desk via WhatsApp to log live SMS/WhatsApp priority sourcing notifications.',
      alertIdLabel: 'Alert Reference ID',
      sendWhatsapp: 'Dispatch to Automotive Desk',
      copyBrief: 'Copy Alert Brief',
      copied: 'Copied',
      editAlert: 'Edit Criteria',
      removeAlert: 'Remove Alert',
      close: 'Close',
      deskNote: 'Priority queue ahead of public showroom listing',
    };
  }, [language]);

  // Populate from existing saved alert or smart vehicle defaults when opened
  useEffect(() => {
    if (!vehicle) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const existing = loadVehicleStockAlerts()[vehicle.id] ?? null;
    setErrorMsg(null);
    setCopied(false);

    if (existing) {
      setSavedRecord(existing);
      setIsEditing(false);
      setFullName(existing.fullName);
      setEmail(existing.email);
      setPhone(existing.phone);
      setChannelEmail(existing.channels.email);
      setChannelWhatsapp(existing.channels.whatsapp);
      setChannelSms(existing.channels.smsCall);
      setMatchScope(existing.matchScope);
      setYearRange(existing.yearRange);
      setMaxBudget(existing.maxBudget);
      setPreferredColor(existing.preferredColor);
      setMaxMileage(existing.maxMileage);
      setAcquisitionMode(existing.acquisitionMode);
      setDeliveryCity(existing.deliveryCity);
      setNotes(existing.notes);
    } else {
      setSavedRecord(null);
      setIsEditing(true);
      const defaultBudget = vehicle.estimateRangeInr
        ? formatEstimateRange(vehicle.estimateRangeInr, currency)
        : vehicle.priceLabel || '';
      setMaxBudget(defaultBudget);
      setMatchScope('similar-trim');
      setYearRange('2024–2026');
      setPreferredColor('Any Verified Finish');
      setMaxMileage('Under 5,000 km');
      setAcquisitionMode('outright');
      setDeliveryCity('Bangalore / Pan-India');
      setNotes('');
      window.setTimeout(() => {
        nameInputRef.current?.focus({ preventScroll: true });
      }, 120);
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [vehicle, currency, onClose]);

  if (!vehicle || typeof document === 'undefined') return null;

  const activePriceDisplay = vehicle.estimateRangeInr
    ? formatEstimateRange(vehicle.estimateRangeInr, currency)
    : vehicle.priceLabel;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      setErrorMsg('Please enter a valid phone or WhatsApp number (7–15 digits).');
      return;
    }
    if (!channelEmail && !channelWhatsapp && !channelSms) {
      setErrorMsg('Please select at least one alert delivery channel.');
      return;
    }

    const record: VehicleStockAlertRecord = {
      alertId: savedRecord?.alertId || `ALT-PC-${Math.floor(1000 + Math.random() * 9000)}`,
      vehicleId: vehicle.id,
      vehicleRef: vehicle.referenceCode,
      vehicleTitle: vehicle.title,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      channels: {
        email: channelEmail,
        whatsapp: channelWhatsapp,
        smsCall: channelSms,
      },
      matchScope,
      yearRange: yearRange.trim() || '2024–2026',
      maxBudget: maxBudget.trim() || activePriceDisplay || 'Open / Market Verified',
      preferredColor,
      maxMileage,
      acquisitionMode,
      deliveryCity: deliveryCity.trim() || 'Bangalore / Pan-India',
      notes: notes.trim(),
      createdAt: Date.now(),
    };

    saveVehicleStockAlert(record);
    setSavedRecord(record);
    setIsEditing(false);
  };

  const handleRemove = () => {
    removeVehicleStockAlert(vehicle.id);
    setSavedRecord(null);
    onClose();
  };

  const buildSummaryText = (rec: VehicleStockAlertRecord) => {
    const activeChannels = [
      rec.channels.email && 'Email',
      rec.channels.whatsapp && 'WhatsApp',
      rec.channels.smsCall && 'SMS/Call',
    ]
      .filter(Boolean)
      .join(', ');
    const scopeLabel =
      rec.matchScope === 'exact'
        ? 'Exact Model & Spec'
        : rec.matchScope === 'similar-trim'
          ? 'Similar Trim / Next Model Year'
          : 'Comparable Luxury Class';
    return [
      `MAHI PREMIUM AUTOMOTIVE — STOCK ALERT (${rec.alertId})`,
      `Sold-Out Reference: ${rec.vehicleRef} — ${rec.vehicleTitle}`,
      `Client: ${rec.fullName} | ${rec.phone} | ${rec.email}`,
      `Alert Channels: ${activeChannels}`,
      `Match Flexibility: ${scopeLabel} | Years: ${rec.yearRange}`,
      `Target Budget: ${rec.maxBudget} | Max Mileage: ${rec.maxMileage}`,
      `Preferred Finish: ${rec.preferredColor} | Acquisition: ${rec.acquisitionMode}`,
      `Delivery Location: ${rec.deliveryCity}`,
      rec.notes ? `Notes: ${rec.notes}` : null,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const whatsappDispatchHref = savedRecord
    ? `${PREMIUM_CARS_CONTACT.whatsappUrl.split('?')[0]}?text=${encodeURIComponent(
        buildSummaryText(savedRecord)
      )}`
    : PREMIUM_CARS_CONTACT.whatsappUrl;

  const inputClass =
    'w-full px-3 py-2 min-h-[38px] text-xs rounded-md bg-[#FAFAF8] dark:bg-[#121519] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#323842] placeholder:text-[#8E95A2] focus:outline-none focus:border-[#9A5B13] dark:focus:border-[#D69E56] focus:ring-1 focus:ring-[#9A5B13] dark:focus:ring-[#D69E56] transition-colors';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-alert-modal-title"
      className="fixed inset-0 z-[88] flex items-center justify-center p-4 bg-black/72 backdrop-blur-[2px] print:hidden"
      onClick={onClose}
    >
      <div
        dir={dir}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] shadow-2xl"
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-white dark:bg-[#16191D] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#9A5B13] dark:text-[#F2C98A]">
              <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{copy.kicker}</span>
            </div>
            <h2
              id="stock-alert-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4] mt-0.5"
            >
              {savedRecord && !isEditing ? copy.confirmedTitle : copy.heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white hover:bg-[#F2F1EC] dark:hover:bg-[#22262E] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Sold-Out Vehicle Preview Strip */}
        <div className="px-5 sm:px-6 py-3.5 bg-[#FAFAF8] dark:bg-[#121519] border-b border-[#EBEAE4] dark:border-[#262B33] flex items-center gap-3.5">
          <div className="relative w-20 h-15 rounded-md overflow-hidden bg-[#EBEAE4] dark:bg-[#1E2228] shrink-0">
            <ResilientImage
              src={vehicle.image}
              alt={vehicle.imageAlt || vehicle.title}
              division="premium-cars"
              fallbackLabel={vehicle.title}
              className="w-full h-full object-cover grayscale-[25%]"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
              <span className="font-semibold text-[#9A2C2C] dark:text-[#F08A8A]">
                {copy.soldOutTag}
              </span>
              <span aria-hidden="true" className="text-[#8E95A2]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#525866] dark:text-[#B4BCC8]">
                {vehicle.referenceCode}
              </span>
              {activePriceDisplay && (
                <>
                  <span aria-hidden="true" className="text-[#8E95A2]">
                    ·
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums"
                  >
                    {activePriceDisplay}
                  </span>
                </>
              )}
            </div>
            <div className="text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] truncate mt-0.5">
              {vehicle.title}
            </div>
            <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9] truncate">
              {vehicle.subtitle}
            </div>
          </div>
        </div>

        {/* Body: Confirmed Receipt OR Form */}
        {savedRecord && !isEditing ? (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-[#F0FDF4] dark:bg-[#10261A] border border-[#86EFAC]/60 dark:border-[#1E6B43]">
              <CheckCircle2
                className="w-5 h-5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs text-[#121417] dark:text-[#E8F5ED] space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" />
                  <span>{copy.deskNote}</span>
                </p>
                <p className="text-[#3C4A42] dark:text-[#BDD6C7] leading-relaxed">
                  {copy.confirmedBody}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.alertIdLabel}
                </dt>
                <dd className="font-mono font-bold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums">
                  {savedRecord.alertId}
                </dd>
              </div>
              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.channelsLabel}
                </dt>
                <dd className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {[
                    savedRecord.channels.email && copy.channelEmail,
                    savedRecord.channels.whatsapp && copy.channelWhatsapp,
                    savedRecord.channels.smsCall && copy.channelSms,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </dd>
              </div>
              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.contactHeading}
                </dt>
                <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] break-words">
                  {savedRecord.fullName} · {savedRecord.phone}
                  <span className="block text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {savedRecord.email}
                  </span>
                </dd>
              </div>
              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.maxBudget}
                </dt>
                <dd
                  dir="ltr"
                  className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                >
                  {savedRecord.maxBudget}
                </dd>
                <span className="block text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                  {savedRecord.yearRange} · {savedRecord.maxMileage}
                </span>
              </div>
              <div className="sm:col-span-2 p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.reqsHeading}
                </dt>
                <dd className="text-[#121417] dark:text-[#F7F7F4] font-medium">
                  {savedRecord.preferredColor} · {savedRecord.deliveryCity}
                  {savedRecord.notes && (
                    <span className="block text-[11px] font-normal text-[#525866] dark:text-[#B4BCC8] mt-1">
                      {savedRecord.notes}
                    </span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#EBEAE4] dark:border-[#262B33]">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsappDispatchHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[38px] text-xs font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.sendWhatsapp}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(buildSummaryText(savedRecord)).catch(() => {});
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[38px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAFAF8] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" />
                      <span>{copy.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A]" />
                      <span>{copy.copyBrief}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2C98A] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copy.editAlert}
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#B42318] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1517] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.removeAlert}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-5">
            <p className="text-xs text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
              {copy.subtext}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="text-xs text-[#B42318] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#2A1517] border border-[#FCA5A5]/60 dark:border-[#7F1D1D] rounded-md px-3 py-2"
              >
                {errorMsg}
              </div>
            )}

            {/* Contact Details */}
            <div className="space-y-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#525866] dark:text-[#A8AFB9]">
                {copy.contactHeading}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.fullName} <span className="text-[#9A5B13] dark:text-[#F2C98A]">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Arjun Malhotra"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.email} <span className="text-[#9A5B13] dark:text-[#F2C98A]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.phone} <span className="text-[#9A5B13] dark:text-[#F2C98A]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98200 00000"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5">
                  {copy.channelsLabel}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    {
                      checked: channelEmail,
                      toggle: () => setChannelEmail((v) => !v),
                      label: copy.channelEmail,
                      Icon: Mail,
                    },
                    {
                      checked: channelWhatsapp,
                      toggle: () => setChannelWhatsapp((v) => !v),
                      label: copy.channelWhatsapp,
                      Icon: MessageCircle,
                    },
                    {
                      checked: channelSms,
                      toggle: () => setChannelSms((v) => !v),
                      label: copy.channelSms,
                      Icon: Phone,
                    },
                  ].map(({ checked, toggle, label, Icon }) => (
                    <button
                      key={label}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={toggle}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        checked
                          ? 'bg-[#FAF7F0] dark:bg-[#231E16] text-[#9A5B13] dark:text-[#F2C98A] border-[#9A5B13] dark:border-[#D69E56]'
                          : 'bg-white dark:bg-[#121519] text-[#525866] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#323842]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                      {checked && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Specific Vehicle Requirements */}
            <div className="space-y-3 pt-4 border-t border-[#EBEAE4] dark:border-[#262B33]">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#525866] dark:text-[#A8AFB9]">
                {copy.reqsHeading}
              </h3>

              <div>
                <span className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5">
                  {copy.matchScopeLabel}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'exact', label: copy.scopeExact },
                      { id: 'similar-trim', label: copy.scopeSimilar },
                      { id: 'broader-class', label: copy.scopeBroader },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={matchScope === opt.id}
                      onClick={() => setMatchScope(opt.id)}
                      className={`px-2.5 py-2 min-h-[36px] text-[11px] font-semibold rounded-md border transition-colors text-center cursor-pointer ${
                        matchScope === opt.id
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                          : 'bg-[#FAFAF8] dark:bg-[#121519] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#323842] hover:border-[#9A5B13]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.yearRange}
                  </label>
                  <input
                    type="text"
                    value={yearRange}
                    onChange={(e) => setYearRange(e.target.value)}
                    placeholder="2024–2026"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.maxBudget} ({currency})
                  </label>
                  <input
                    type="text"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder="e.g., ₹4.2 Cr"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.color}
                  </label>
                  <select
                    value={preferredColor}
                    onChange={(e) => setPreferredColor(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Any Verified Finish">Any Verified Finish</option>
                    <option value="Obsidian Black / Metallic">Obsidian Black / Metallic</option>
                    <option value="Pearl White / Diamond">Pearl White / Diamond</option>
                    <option value="Satin Grey / Silver">Satin Grey / Silver</option>
                    <option value="Two-Tone / Champagne">Two-Tone / Champagne</option>
                    <option value="Bespoke / Collector Color">Bespoke / Collector Color</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.mileage}
                  </label>
                  <select
                    value={maxMileage}
                    onChange={(e) => setMaxMileage(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Delivery Miles (<1,000 km)">Delivery Miles (&lt;1,000 km)</option>
                    <option value="Under 5,000 km">Under 5,000 km</option>
                    <option value="Under 12,000 km">Under 12,000 km</option>
                    <option value="Any Verified Low-km">Any Verified Low-km</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.acquisition}
                  </label>
                  <select
                    value={acquisitionMode}
                    onChange={(e) => setAcquisitionMode(e.target.value as AlertAcquisitionMode)}
                    className={inputClass}
                  >
                    <option value="outright">Outright Purchase</option>
                    <option value="corporate-lease">Corporate Lease</option>
                    <option value="cbu-import">Direct CBU Import</option>
                    <option value="export">International Export</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                    {copy.city}
                  </label>
                  <input
                    type="text"
                    value={deliveryCity}
                    onChange={(e) => setDeliveryCity(e.target.value)}
                    placeholder="Bangalore / Mumbai / Dubai"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                  {copy.notes}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional: interior leather tone, carbon ceramic brakes, RHD/LHD preference..."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                Desk: <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">{PREMIUM_CARS_CONTACT.name}</span> ·{' '}
                <span className="font-mono tabular-nums">{PREMIUM_CARS_CONTACT.phoneDisplay}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={savedRecord ? () => setIsEditing(false) : onClose}
                  className="px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white border border-[#D9D8D0] dark:border-[#343942] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copy.cancel}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#9A5B13] hover:bg-[#7D490E] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{savedRecord ? copy.updateBtn : copy.submitBtn}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
