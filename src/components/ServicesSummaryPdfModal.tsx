import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  CarFront,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  Loader2,
  Presentation,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCurrency } from '../currency/CurrencyContext';
import { DIVISIONS, DivisionId, WEBSITE_DOMAIN } from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { CURRENCY_META, CurrencyCode } from '../utils/currency';
import {
  ServicesPdfFormat,
  ServicesPdfOutlineItem,
  ServicesPdfProgress,
  ServicesPdfResult,
  buildServicesPdfOutline,
  buildServicesSummaryFilename,
  downloadServicesSummaryPdf,
} from '../utils/servicesSummaryPdf';

export interface ServicesSummaryPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDivision?: DivisionId | null;
}

const ALL_DIVISIONS: readonly DivisionId[] = [
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
];

const CURRENCY_CODES: readonly CurrencyCode[] = [
  'INR',
  'USD',
  'AED',
  'GBP',
  'EUR',
  'SAR',
  'SGD',
  'CAD',
  'AUD',
];

const DIVISION_ICONS: Record<DivisionId, LucideIcon> = {
  manpower: Users,
  'real-estate': Building2,
  'premium-cars': CarFront,
  exports: Globe,
};

const PURPOSE_PRESETS = [
  'Corporate Capability Briefing',
  'RFP / Tender Submission',
  'Vendor Onboarding Pack',
  'Board & Investor Review',
] as const;

interface ModalCopy {
  kicker: string;
  title: string;
  subtitle: string;
  formatLabel: string;
  deckTitle: string;
  deckMeta: string;
  deckDesc: string;
  briefTitle: string;
  briefMeta: string;
  briefDesc: string;
  divisionsLabel: string;
  selectAll: string;
  onlySelectedHint: (count: number) => string;
  sectionsLabel: string;
  pricingTitle: string;
  pricingDesc: string;
  governanceTitle: string;
  governanceDesc: string;
  contactsTitle: string;
  contactsDesc: string;
  personalizeLabel: string;
  optionalTag: string;
  preparedForLabel: string;
  preparedForPlaceholder: string;
  purposeLabel: string;
  currencyLabel: string;
  previewHeading: string;
  slidesUnit: string;
  pagesUnit: string;
  outlineHeading: string;
  filenameLabel: string;
  downloadDeckBtn: string;
  downloadBriefBtn: string;
  generatingBtn: string;
  genHeadingDeck: string;
  genHeadingBrief: string;
  genAssetsStage: (loaded: number, total: number) => string;
  genRenderingStage: (current: number, total: number, unitSingular: string) => string;
  genPackagingStage: string;
  genCompleteStage: string;
  genFooterNote: string;
  slideSingular: string;
  pageSingular: string;
  downloadedMsg: (pages: number, unit: string, filename: string) => string;
  errorMsg: string;
  closeLabel: string;
}

const COPY: Record<Language, ModalCopy> = {
  en: {
    kicker: 'Corporate Presentation Builder',
    title: 'Download Services Summary PDF',
    subtitle:
      'Generate a tailored, boardroom-ready PDF summarizing Mahi Group operating verticals, deliverables, indicative rates, and ISO 9001:2015 credentials.',
    formatLabel: 'Document Format',
    deckTitle: 'Presentation Deck',
    deckMeta: '16:9 Widescreen',
    deckDesc: 'Designed for boardrooms, client calls & screen sharing.',
    briefTitle: 'Executive Brief',
    briefMeta: 'A4 Portrait',
    briefDesc: 'Designed for printing, RFP packs & email distribution.',
    divisionsLabel: 'Operating Divisions to Include',
    selectAll: 'Select all',
    onlySelectedHint: (count) => `${count} of 4 selected`,
    sectionsLabel: 'Corporate Appendix Sections',
    pricingTitle: 'Indicative Rates & Packages',
    pricingDesc: 'Division benchmarks plus advisory & chauffeur retainers.',
    governanceTitle: 'ISO 9001:2015 & Case Studies',
    governanceDesc: 'Certificate numbers, quality scope & 4 delivered outcomes.',
    contactsTitle: 'Leadership & Global Offices',
    contactsDesc: 'India HQ, Dubai UAE hub, engagement flow & direct phones.',
    personalizeLabel: 'Cover Personalization',
    optionalTag: 'Optional',
    preparedForLabel: 'Prepared For (Company / Client Name)',
    preparedForPlaceholder: 'e.g. Horizon Infrastructure Ltd.',
    purposeLabel: 'Presentation Purpose',
    currencyLabel: 'Display Currency',
    previewHeading: 'Live Cover Preview',
    slidesUnit: 'slides',
    pagesUnit: 'pages',
    outlineHeading: 'Document Structure',
    filenameLabel: 'Output file',
    downloadDeckBtn: 'Download Presentation PDF',
    downloadBriefBtn: 'Download Executive Brief PDF',
    generatingBtn: 'Building PDF…',
    genHeadingDeck: 'Preparing Presentation Deck',
    genHeadingBrief: 'Preparing Executive Brief',
    genAssetsStage: (loaded, total) =>
      `Optimizing brand & division photography (${loaded}/${total})`,
    genRenderingStage: (current, total, unitSingular) =>
      `Composing ${unitSingular} ${String(current).padStart(2, '0')} of ${String(total).padStart(2, '0')}`,
    genPackagingStage: 'Compressing vector layout & exporting PDF file…',
    genCompleteStage: 'PDF ready — starting download',
    genFooterNote: 'Generated locally in your browser. Please wait a moment.',
    slideSingular: 'slide',
    pageSingular: 'page',
    downloadedMsg: (pages, unit, filename) =>
      `Downloaded ${pages}-${unit} PDF: ${filename}`,
    errorMsg: 'Could not generate the PDF right now. Please try again.',
    closeLabel: 'Close',
  },
  hi: {
    kicker: 'कॉर्पोरेट प्रेजेंटेशन बिल्डर',
    title: 'सेवा सारांश PDF डाउनलोड करें',
    subtitle:
      'माही ग्रुप के प्रभागों, डिलिवरेबल्स, सांकेतिक दरों और ISO 9001:2015 प्रमाणपत्रों का पेशेवर कॉर्पोरेट PDF तैयार करें।',
    formatLabel: 'दस्तावेज़ प्रारूप',
    deckTitle: 'प्रेजेंटेशन डेक',
    deckMeta: '16:9 वाइडस्क्रीन',
    deckDesc: 'बोर्डरूम मीटिंग, क्लाइंट कॉल और स्क्रीन शेयरिंग के लिए।',
    briefTitle: 'एग्जीक्यूटिव ब्रीफ',
    briefMeta: 'A4 पोर्ट्रेट',
    briefDesc: 'प्रिंटिंग, RFP/टेंडर और ईमेल साझा करने के लिए।',
    divisionsLabel: 'शामिल किए जाने वाले प्रभाग',
    selectAll: 'सभी चुनें',
    onlySelectedHint: (count) => `4 में से ${count} चयनित`,
    sectionsLabel: 'अतिरिक्त कॉर्पोरेट अनुभाग',
    pricingTitle: 'सांकेतिक दरें एवं पैकेज',
    pricingDesc: 'प्रभाग बेंचमार्क, सलाहकार और फ्लीट रिटेनर।',
    governanceTitle: 'ISO 9001:2015 एवं केस स्टडी',
    governanceDesc: 'प्रमाणपत्र संख्या, गुणवत्ता दायरा और 4 प्रमुख परिणाम।',
    contactsTitle: 'नेतृत्व एवं वैश्विक कार्यालय',
    contactsDesc: 'भारत मुख्यालय, दुबई UAE कार्यालय और सीधे संपर्क।',
    personalizeLabel: 'कवर वैयक्तिकरण',
    optionalTag: 'वैकल्पिक',
    preparedForLabel: 'क्लाइंट / कंपनी का नाम',
    preparedForPlaceholder: 'जैसे: Horizon Infrastructure Ltd.',
    purposeLabel: 'प्रेजेंटेशन उद्देश्य',
    currencyLabel: 'प्रदर्शन मुद्रा',
    previewHeading: 'लाइव कवर पूर्वावलोकन',
    slidesUnit: 'स्लाइड्स',
    pagesUnit: 'पृष्ठ',
    outlineHeading: 'दस्तावेज़ संरचना',
    filenameLabel: 'आउटपुट फ़ाइल',
    downloadDeckBtn: 'प्रेजेंटेशन PDF डाउनलोड करें',
    downloadBriefBtn: 'एग्जीक्यूटिव ब्रीफ PDF डाउनलोड करें',
    generatingBtn: 'PDF तैयार हो रहा है…',
    genHeadingDeck: 'प्रेजेंटेशन डेक तैयार हो रहा है',
    genHeadingBrief: 'एग्जीक्यूटिव ब्रीफ तैयार हो रहा है',
    genAssetsStage: (loaded, total) =>
      `ब्रांड और प्रभाग चित्र तैयार हो रहे हैं (${loaded}/${total})`,
    genRenderingStage: (current, total, unitSingular) =>
      `${unitSingular} ${String(current).padStart(2, '0')} / ${String(total).padStart(2, '0')} संयोजित हो रहा है`,
    genPackagingStage: 'दस्तावेज़ को संपीड़ित और PDF निर्यात किया जा रहा है…',
    genCompleteStage: 'PDF तैयार — डाउनलोड प्रारंभ हो रहा है',
    genFooterNote: 'यह PDF सीधे आपके ब्राउज़र में तैयार किया जा रहा है।',
    slideSingular: 'स्लाइड',
    pageSingular: 'पृष्ठ',
    downloadedMsg: (pages, unit, filename) =>
      `${pages} ${unit} PDF डाउनलोड हुआ: ${filename}`,
    errorMsg: 'अभी PDF तैयार नहीं हो सका। कृपया पुनः प्रयास करें।',
    closeLabel: 'बंद करें',
  },
  ar: {
    kicker: 'منشئ العروض المؤسسية',
    title: 'تحميل ملخص الخدمات بصيغة PDF',
    subtitle:
      'أنشئ ملف PDF احترافياً جاهزاً لاجتماعات الإدارة يلخص قطاعات مجموعة ماهي والمخرجات والأسعار الإرشادية وشهادات ISO 9001:2015.',
    formatLabel: 'تنسيق المستند',
    deckTitle: 'عرض تقديمي',
    deckMeta: '16:9 شاشة عريضة',
    deckDesc: 'مصمم لقاعات الاجتماعات ومشاركة الشاشة مع العملاء.',
    briefTitle: 'ملخص تنفيذي',
    briefMeta: 'A4 عمودي',
    briefDesc: 'مصمم للطباعة وملفات المناقصات والمراسلات الرسمية.',
    divisionsLabel: 'الأقسام التشغيلية المشمولة',
    selectAll: 'تحديد الكل',
    onlySelectedHint: (count) => `تم تحديد ${count} من 4`,
    sectionsLabel: 'الأقسام المرفقة',
    pricingTitle: 'الأسعار الإرشادية والباقات',
    pricingDesc: 'معايير الأقسام وباقات الاستشارات والأسطول التنفيذي.',
    governanceTitle: 'شهادات ISO 9001:2015 ودراسات الحالة',
    governanceDesc: 'أرقام الشهادات ونطاق الجودة و4 مشاريع منجزة.',
    contactsTitle: 'القيادة والمكاتب العالمية',
    contactsDesc: 'المقر الرئيسي في الهند ومكتب دبي وأرقام التواصل المباشرة.',
    personalizeLabel: 'تخصيص صفحة الغلاف',
    optionalTag: 'اختياري',
    preparedForLabel: 'مُعدّ لصالح (اسم الشركة / العميل)',
    preparedForPlaceholder: 'مثال: Horizon Infrastructure Ltd.',
    purposeLabel: 'الغرض من العرض',
    currencyLabel: 'عملة العرض',
    previewHeading: 'معاينة الغلاف',
    slidesUnit: 'شرائح',
    pagesUnit: 'صفحات',
    outlineHeading: 'هيكل المستند',
    filenameLabel: 'اسم الملف',
    downloadDeckBtn: 'تحميل العرض التقديمي PDF',
    downloadBriefBtn: 'تحميل الملخص التنفيذي PDF',
    generatingBtn: 'جارٍ إنشاء PDF…',
    genHeadingDeck: 'جارٍ إعداد العرض التقديمي',
    genHeadingBrief: 'جارٍ إعداد الملخص التنفيذي',
    genAssetsStage: (loaded, total) =>
      `تجهيز صور العلامة التجارية والأقسام (${loaded}/${total})`,
    genRenderingStage: (current, total, unitSingular) =>
      `تنسيق ${unitSingular} ${String(current).padStart(2, '0')} من ${String(total).padStart(2, '0')}`,
    genPackagingStage: 'ضغط المستند وتجهيز ملف PDF للتحميل…',
    genCompleteStage: 'الملف جاهز — جارٍ بدء التحميل',
    genFooterNote: 'يتم إنشاء الملف محلياً داخل المتصفح. يرجى الانتظار لحظة.',
    slideSingular: 'الشريحة',
    pageSingular: 'الصفحة',
    downloadedMsg: (pages, unit, filename) =>
      `تم تحميل PDF (${pages} ${unit}): ${filename}`,
    errorMsg: 'تعذر إنشاء ملف PDF حالياً. يرجى المحاولة مرة أخرى.',
    closeLabel: 'إغلاق',
  },
};

interface MiniSheetStageProps {
  format: ServicesPdfFormat;
  kind: ServicesPdfOutlineItem['kind'];
  title: string;
  detail?: string;
  pageNum: number;
  totalPages: number;
  purpose: string;
  preparedFor: string;
  selectedDivisionNames: string;
  currency: CurrencyCode;
}

function MiniSheetPreview({
  format,
  kind,
  title,
  detail,
  pageNum,
  totalPages,
  purpose,
  preparedFor,
  selectedDivisionNames,
  currency,
}: MiniSheetStageProps) {
  const isDeck = format === 'deck';
  const isDarkSheet = kind === 'cover' || (isDeck && kind === 'contacts');

  if (kind === 'cover') {
    return (
      <div className="dark-keep-bg dark-keep-text bg-[#121417] text-white h-full w-full flex flex-col justify-between p-3.5 sm:p-4">
        <div className="space-y-1.5">
          <div className="h-[2px] w-full bg-[#D69E56] mb-1.5" />
          <div className="flex items-center justify-between gap-2 text-[6.5px] font-mono tracking-wider text-[#D69E56]">
            <span>MAHI GROUP</span>
            <span>ISO 9001:2015</span>
          </div>
          <div className="pt-1.5">
            <p className="text-[6.5px] font-semibold uppercase tracking-widest text-[#D69E56] truncate">
              {purpose}
            </p>
            <p
              className={`font-display font-bold leading-tight text-white mt-0.5 ${
                isDeck ? 'text-[13px] sm:text-[15px]' : 'text-[11px]'
              }`}
            >
              Summary of Enterprise Services
            </p>
            <p className="text-[7px] text-[#CBD1DB] mt-1 leading-snug line-clamp-2">
              {selectedDivisionNames}
            </p>
          </div>
        </div>
        <div className="space-y-1.5">
          {preparedFor.trim() && (
            <div className="bg-[#1F232A] border-s-2 border-[#D69E56] px-2 py-1">
              <p className="text-[5px] font-mono uppercase tracking-wider text-[#D69E56]">
                PREPARED FOR
              </p>
              <p className="text-[8px] font-semibold text-white truncate">{preparedFor.trim()}</p>
            </div>
          )}
          <div className="pt-1 border-t border-white/15 flex items-center justify-between gap-2 text-[6px] font-mono text-[#A8AFB9] tabular-nums">
            <span>{WEBSITE_DOMAIN}</span>
            <span>
              {totalPages} {isDeck ? 'SLIDES' : 'PAGES'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`dark-keep-bg dark-keep-text h-full w-full flex flex-col justify-between p-3 sm:p-3.5 ${
        isDarkSheet ? 'bg-[#121417] text-white' : 'bg-[#FAF9F6] text-[#121417]'
      }`}
    >
      {/* Top chrome */}
      <div>
        <div className="h-[2px] w-full bg-[#D69E56] mb-1.5" />
        <div className="flex items-center justify-between gap-2 text-[5.5px] font-mono tracking-wider pb-1 border-b border-[#D69E56]/25">
          <span className={isDarkSheet ? 'text-[#D69E56]' : 'text-[#9A5B13]'}>MAHI GROUP</span>
          <span className={isDarkSheet ? 'text-[#A8AFB9]' : 'text-[#6E7582]'}>
            {kind.toUpperCase()} · {currency}
          </span>
        </div>
        <p
          className={`font-display font-bold leading-tight mt-2 truncate ${
            isDeck ? 'text-[11px] sm:text-[12px]' : 'text-[9.5px]'
          } ${isDarkSheet ? 'text-white' : 'text-[#121417]'}`}
        >
          {title}
        </p>
        {detail && (
          <p
            className={`text-[6.5px] truncate mt-0.5 ${
              isDarkSheet ? 'text-[#B4BAC5]' : 'text-[#525866]'
            }`}
          >
            {detail}
          </p>
        )}
      </div>

      {/* Kind-specific miniature architectural wireframe */}
      <div className="my-2 flex-1 flex flex-col justify-center gap-1.5">
        {kind === 'overview' && (
          <>
            <div className="grid grid-cols-4 gap-1">
              {[0, 1, 2, 3].map((k) => (
                <div
                  key={k}
                  className="bg-white border border-[#E3E2DC] border-t-2 border-t-[#9A5B13] p-1 space-y-0.5"
                >
                  <div className="h-1.5 w-2/3 bg-[#121417]/80 rounded-xs" />
                  <div className="h-1 w-full bg-[#CBD1DB] rounded-xs" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <div className="space-y-1">
                <div className="h-1 w-full bg-[#CBD1DB] rounded-xs" />
                <div className="h-1 w-5/6 bg-[#CBD1DB] rounded-xs" />
                <div className="h-1 w-4/6 bg-[#D69E56]/50 rounded-xs" />
              </div>
              <div className="bg-white border border-[#E3E2DC] p-1 space-y-1">
                <div className="h-1 w-4/5 bg-[#121417]/60 rounded-xs" />
                <div className="h-1 w-3/4 bg-[#CBD1DB] rounded-xs" />
                <div className="h-1 w-5/6 bg-[#CBD1DB] rounded-xs" />
              </div>
            </div>
          </>
        )}

        {kind === 'division' && (
          <div className={`grid gap-1.5 ${isDeck ? 'grid-cols-12' : 'grid-cols-1'}`}>
            <div
              className={`${
                isDeck ? 'col-span-5' : 'h-12'
              } bg-[#1F232A] border border-[#D69E56]/40 p-1.5 flex flex-col justify-end min-h-[42px]`}
            >
              <div className="h-1 w-1/2 bg-[#D69E56] rounded-xs mb-0.5" />
              <div className="h-1 w-3/4 bg-white/60 rounded-xs" />
            </div>
            <div className={`${isDeck ? 'col-span-7' : ''} grid grid-cols-2 gap-1`}>
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="bg-white border border-[#E3E2DC] p-1 space-y-0.5">
                  <div className="h-1 w-1/2 bg-[#9A5B13]/75 rounded-xs" />
                  <div className="h-1 w-full bg-[#CBD1DB] rounded-xs" />
                  <div className="h-1 w-4/5 bg-[#E3E2DC] rounded-xs" />
                </div>
              ))}
            </div>
          </div>
        )}

        {kind === 'pricing' && (
          <div className="bg-white border border-[#E3E2DC] overflow-hidden">
            <div className="h-2.5 bg-[#121417] flex items-center justify-between px-1.5">
              <div className="h-0.5 w-1/4 bg-[#D69E56]" />
              <div className="h-0.5 w-1/6 bg-white/70" />
            </div>
            <div className="divide-y divide-[#E3E2DC] p-1 space-y-1">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="h-1 w-1/2 bg-[#4B515C]/45 rounded-xs" />
                  <div className="h-1 w-1/5 bg-[#9A5B13]/75 rounded-xs" />
                </div>
              ))}
            </div>
          </div>
        )}

        {kind === 'governance' && (
          <div className="grid grid-cols-2 gap-1.5">
            <div className="bg-[#121417] border border-[#D69E56]/50 p-1.5 space-y-1">
              <div className="h-1 w-1/2 bg-[#D69E56] rounded-xs" />
              <div className="h-1.5 w-3/4 bg-white/85 rounded-xs" />
              <div className="h-1 w-full bg-white/30 rounded-xs" />
            </div>
            <div className="grid grid-cols-1 gap-1">
              {[0, 1].map((c) => (
                <div
                  key={c}
                  className="bg-white border border-[#E3E2DC] border-s-2 border-s-[#1E6B43] p-1 space-y-0.5"
                >
                  <div className="h-1 w-2/3 bg-[#121417]/70 rounded-xs" />
                  <div className="h-0.5 w-full bg-[#CBD1DB]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {kind === 'contacts' && (
          <div className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((card) => (
              <div
                key={card}
                className={`p-1.5 border space-y-0.5 ${
                  isDarkSheet
                    ? 'bg-[#1F232A] border-white/15'
                    : 'bg-white border-[#E3E2DC]'
                }`}
              >
                <div className="h-1 w-1/2 bg-[#D69E56] rounded-xs" />
                <div
                  className={`h-0.5 w-4/5 rounded-xs ${
                    isDarkSheet ? 'bg-white/60' : 'bg-[#4B515C]/50'
                  }`}
                />
                <div
                  className={`h-0.5 w-3/5 rounded-xs ${
                    isDarkSheet ? 'bg-white/35' : 'bg-[#CBD1DB]'
                  }`}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom footer bar */}
      <div
        className={`pt-1 border-t flex items-center justify-between text-[5.5px] font-mono tabular-nums ${
          isDarkSheet
            ? 'border-white/15 text-[#A8AFB9]'
            : 'border-[#E3E2DC] text-[#6E7582]'
        }`}
      >
        <span>{WEBSITE_DOMAIN}</span>
        <span className={isDarkSheet ? 'text-[#D69E56]' : 'text-[#121417] font-semibold'}>
          {isDeck ? 'SLIDE' : 'PAGE'} {String(Math.max(1, pageNum)).padStart(2, '0')} /{' '}
          {String(totalPages).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}

export function ServicesSummaryPdfModal({
  isOpen,
  onClose,
  initialDivision = null,
}: ServicesSummaryPdfModalProps) {
  const { language, t } = useLanguage();
  const { currency: appCurrency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = language === 'ar';
  const dict = COPY[language] ?? COPY.en;
  const uid = useId();

  const [format, setFormat] = useState<ServicesPdfFormat>('deck');
  const [selectedDivisions, setSelectedDivisions] = useState<DivisionId[]>([...ALL_DIVISIONS]);
  const [includePricing, setIncludePricing] = useState(true);
  const [includeGovernance, setIncludeGovernance] = useState(true);
  const [includeContacts, setIncludeContacts] = useState(true);
  const [currency, setCurrency] = useState<CurrencyCode>(appCurrency);
  const [preparedFor, setPreparedFor] = useState('');
  const [purpose, setPurpose] = useState<string>(PURPOSE_PRESETS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genProgress, setGenProgress] = useState<ServicesPdfProgress | null>(null);
  const [lastResult, setLastResult] = useState<ServicesPdfResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isGeneratingRef = useRef(false);

  useEffect(() => {
    isGeneratingRef.current = isGenerating;
  }, [isGenerating]);

  // Sync currency, initial division, scroll lock & focus restoration only when opened/closed
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setCurrency(appCurrency);
    setLastResult(null);
    setErrorText(null);
    setGenProgress(null);
    if (initialDivision) {
      setSelectedDivisions([initialDivision]);
    } else {
      setSelectedDivisions([...ALL_DIVISIONS]);
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 40);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, appCurrency, initialDivision]);

  // Escape-to-close listener (reads ref so toggling isGenerating never resets form state)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGeneratingRef.current) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const toggleDivision = (divId: DivisionId) => {
    setLastResult(null);
    setSelectedDivisions((prev) => {
      if (prev.includes(divId)) {
        if (prev.length === 1) return prev; // Keep at least 1 division selected
        return prev.filter((id) => id !== divId);
      }
      return ALL_DIVISIONS.filter((id) => id === divId || prev.includes(id));
    });
  };

  const options = useMemo(
    () => ({
      format,
      divisions: selectedDivisions,
      includePricing,
      includeGovernance,
      includeContacts,
      currency,
      preparedFor: preparedFor.trim() || undefined,
      presentationSubtitle: purpose.trim() || PURPOSE_PRESETS[0],
    }),
    [
      format,
      selectedDivisions,
      includePricing,
      includeGovernance,
      includeContacts,
      currency,
      preparedFor,
      purpose,
    ]
  );

  const outline = useMemo(() => buildServicesPdfOutline(options), [options]);
  const filenamePreview = useMemo(() => buildServicesSummaryFilename(options), [options]);
  const unitWord = format === 'deck' ? dict.slidesUnit : dict.pagesUnit;
  const unitSingular = format === 'deck' ? dict.slideSingular : dict.pageSingular;
  const allSelected = selectedDivisions.length === ALL_DIVISIONS.length;
  const selectedDivisionNames = useMemo(
    () =>
      DIVISIONS.filter((d) => selectedDivisions.includes(d.id))
        .map((d) => d.shortName)
        .join(' · '),
    [selectedDivisions]
  );

  const stageStatusText = useMemo(() => {
    if (!genProgress) return dict.generatingBtn;
    if (genProgress.stage === 'assets') {
      return dict.genAssetsStage(genProgress.assetsLoaded ?? 0, genProgress.assetsTotal ?? 1);
    }
    if (genProgress.stage === 'rendering') {
      return dict.genRenderingStage(
        Math.max(1, genProgress.currentPage),
        genProgress.totalPages,
        unitSingular
      );
    }
    if (genProgress.stage === 'packaging') {
      return dict.genPackagingStage;
    }
    return dict.genCompleteStage;
  }, [genProgress, dict, unitSingular]);

  const handleDownload = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setErrorText(null);
    setLastResult(null);
    setGenProgress({
      stage: 'assets',
      currentPage: 0,
      totalPages: outline.length,
      percent: 5,
      activeLabel: outline[0]?.label ?? 'Cover',
      activeDetail: outline[0]?.detail,
      activeKind: 'cover',
      assetsLoaded: 0,
      assetsTotal: selectedDivisions.length + 2,
    });
    try {
      const result = await downloadServicesSummaryPdf(options, (progress) => {
        setGenProgress(progress);
      });
      if (!prefersReducedMotion) {
        await new Promise((resolve) => window.setTimeout(resolve, 420));
      }
      setLastResult(result);
    } catch {
      setErrorText(dict.errorMsg);
    } finally {
      setIsGenerating(false);
      setGenProgress(null);
    }
  };

  const titleId = `${uid}-title`;
  const clientInputId = `${uid}-client`;
  const currencySelectId = `${uid}-currency`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="services-pdf-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
          onClick={() => {
            if (!isGenerating) onClose();
          }}
          className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6 bg-[#0B0D10]/75 backdrop-blur-[2px] print:hidden overflow-y-auto"
        >
          <motion.div
            key="services-pdf-dialog"
            role="dialog"
            aria-modal="true"
            aria-busy={isGenerating}
            aria-labelledby={titleId}
            dir={isRtl ? 'rtl' : 'ltr'}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[960px] max-h-[92vh] flex flex-col bg-[#FAF9F6] dark:bg-[#14171C] border border-[#D9D8D0] dark:border-[#2E333C] rounded-xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 sm:px-7 sm:py-5 bg-white dark:bg-[#181C22] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-start justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                  <Presentation className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{dict.kicker}</span>
                </div>
                <h2
                  id={titleId}
                  className="font-display text-lg sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight mt-0.5"
                >
                  {dict.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#4B515C] dark:text-[#B4BAC5] mt-1 leading-relaxed max-w-2xl">
                  {dict.subtitle}
                </p>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                disabled={isGenerating}
                aria-label={dict.closeLabel}
                className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E3E2DC] dark:border-[#323740] bg-[#F7F7F4] dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body + Live Generation Visual Preview Overlay */}
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
              <div
                aria-hidden={isGenerating}
                className={`flex-1 overflow-y-auto p-5 sm:p-7 transition-opacity duration-200 ${
                  isGenerating ? 'opacity-20 pointer-events-none select-none' : 'opacity-100'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
                {/* Left Column: Configuration */}
                <div className="lg:col-span-7 space-y-6">
                  {/* 1. Document Format */}
                  <fieldset className="space-y-2.5">
                    <legend className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {dict.formatLabel}
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          {
                            id: 'deck' as const,
                            title: dict.deckTitle,
                            meta: dict.deckMeta,
                            desc: dict.deckDesc,
                            Icon: Presentation,
                          },
                          {
                            id: 'brief' as const,
                            title: dict.briefTitle,
                            meta: dict.briefMeta,
                            desc: dict.briefDesc,
                            Icon: FileText,
                          },
                        ] as const
                      ).map((opt) => {
                        const active = format === opt.id;
                        const Icon = opt.Icon;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setFormat(opt.id);
                              setLastResult(null);
                            }}
                            className={`text-start p-3.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                              active
                                ? 'bg-white dark:bg-[#1E232B] border-[#9A5B13] dark:border-[#D69E56] ring-1 ring-[#9A5B13]/30 dark:ring-[#D69E56]/30'
                                : 'bg-white/70 dark:bg-[#181C22] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#B9B7AE] dark:hover:border-[#434954]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                                <Icon
                                  className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{opt.title}</span>
                              </span>
                              <span className="font-mono text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                                {opt.meta}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] mt-1.5 leading-snug">
                              {opt.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {/* 2. Divisions Picker */}
                  <fieldset className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <legend className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {dict.divisionsLabel}
                      </legend>
                      <div className="flex items-center gap-2.5 text-[11px]">
                        <span className="font-mono text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                          {dict.onlySelectedHint(selectedDivisions.length)}
                        </span>
                        {!allSelected && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDivisions([...ALL_DIVISIONS]);
                              setLastResult(null);
                            }}
                            className="font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline underline-offset-2 cursor-pointer"
                          >
                            {dict.selectAll}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {DIVISIONS.map((div) => {
                        const checked = selectedDivisions.includes(div.id);
                        const locked = checked && selectedDivisions.length === 1;
                        const Icon = DIVISION_ICONS[div.id];
                        const localizedName = t.divisions.items[div.id]?.name ?? div.name;
                        return (
                          <button
                            key={div.id}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            disabled={locked}
                            onClick={() => toggleDivision(div.id)}
                            className={`flex items-start gap-2.5 text-start p-3 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                              checked
                                ? 'bg-white dark:bg-[#1E232B] border-[#121417]/70 dark:border-[#D69E56]/75'
                                : 'bg-white/50 dark:bg-[#181C22]/70 border-[#E3E2DC] dark:border-[#2A2E35] opacity-75 hover:opacity-100'
                            } ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 flex items-center justify-center w-4 h-4 rounded-xs border shrink-0 transition-colors ${
                                checked
                                  ? 'bg-[#121417] dark:bg-[#D69E56] border-[#121417] dark:border-[#D69E56] text-white dark:text-[#121417]'
                                  : 'border-[#B9B7AE] dark:border-[#4B515C] bg-transparent'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                <Icon
                                  className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{localizedName}</span>
                              </div>
                              <p className="font-mono text-[10px] text-[#525866] dark:text-[#9CA3AF] mt-0.5 truncate">
                                {div.index} · {div.coverage}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {/* 3. Corporate Appendix Sections */}
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                      {dict.sectionsLabel}
                    </legend>
                    <div className="divide-y divide-[#E3E2DC] dark:divide-[#2A2E35] rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#181C22]">
                      {[
                        {
                          key: 'pricing',
                          checked: includePricing,
                          onChange: () => {
                            setIncludePricing((v) => !v);
                            setLastResult(null);
                          },
                          title: dict.pricingTitle,
                          desc: dict.pricingDesc,
                        },
                        {
                          key: 'governance',
                          checked: includeGovernance,
                          onChange: () => {
                            setIncludeGovernance((v) => !v);
                            setLastResult(null);
                          },
                          title: dict.governanceTitle,
                          desc: dict.governanceDesc,
                        },
                        {
                          key: 'contacts',
                          checked: includeContacts,
                          onChange: () => {
                            setIncludeContacts((v) => !v);
                            setLastResult(null);
                          },
                          title: dict.contactsTitle,
                          desc: dict.contactsDesc,
                        },
                      ].map((row) => (
                        <label
                          key={row.key}
                          className="flex items-start justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-[#FAF9F6] dark:hover:bg-[#1E232B] transition-colors"
                        >
                          <div className="min-w-0">
                            <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                              {row.title}
                            </span>
                            <span className="block text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                              {row.desc}
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={row.checked}
                            onChange={row.onChange}
                            className="mt-1 h-4 w-4 accent-[#9A5B13] dark:accent-[#D69E56] rounded-xs shrink-0 cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  {/* 4. Optional Cover Personalization & Currency */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {dict.personalizeLabel}
                      </span>
                      <span className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                        {dict.optionalTag}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-8">
                        <label
                          htmlFor={clientInputId}
                          className="block text-[11px] font-medium text-[#525866] dark:text-[#B4BAC5] mb-1"
                        >
                          {dict.preparedForLabel}
                        </label>
                        <input
                          id={clientInputId}
                          type="text"
                          maxLength={70}
                          value={preparedFor}
                          placeholder={dict.preparedForPlaceholder}
                          onChange={(e) => {
                            setPreparedFor(e.target.value);
                            setLastResult(null);
                          }}
                          className="w-full px-3 py-2 min-h-[40px] text-xs sm:text-sm text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A808C] dark:placeholder:text-[#7E8591] bg-white dark:bg-[#1B1F25] border border-[#D9D8D0] dark:border-[#323740] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label
                          htmlFor={currencySelectId}
                          className="block text-[11px] font-medium text-[#525866] dark:text-[#B4BAC5] mb-1"
                        >
                          {dict.currencyLabel}
                        </label>
                        <select
                          id={currencySelectId}
                          value={currency}
                          onChange={(e) => {
                            setCurrency(e.target.value as CurrencyCode);
                            setLastResult(null);
                          }}
                          className="w-full px-3 py-2 min-h-[40px] font-mono text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1B1F25] border border-[#D9D8D0] dark:border-[#323740] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        >
                          {CURRENCY_CODES.map((code) => (
                            <option key={code} value={code}>
                              {code} ({CURRENCY_META[code].symbol})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <span className="block text-[11px] font-medium text-[#525866] dark:text-[#B4BAC5] mb-1.5">
                        {dict.purposeLabel}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {PURPOSE_PRESETS.map((preset) => {
                          const active = purpose === preset;
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                setPurpose(preset);
                                setLastResult(null);
                              }}
                              className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#121417] text-white border-[#121417] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#D69E56]'
                                  : 'bg-white dark:bg-[#181C22] text-[#4B515C] dark:text-[#CBD1DB] border-[#E3E2DC] dark:border-[#2E333C] hover:border-[#9A5B13]'
                              }`}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Cover Preview & Exact Document Structure */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {dict.previewHeading}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                        {outline.length} {unitWord} · {currency}
                      </span>
                    </div>

                    {/* Architectural Mini Cover Preview */}
                    <div className="p-4 rounded-lg bg-[#EBEAE4]/80 dark:bg-[#0E1014] border border-[#E3E2DC] dark:border-[#2A2E35] flex items-center justify-center">
                      <div
                        dir="ltr"
                        className={`dark-keep-bg dark-keep-text bg-[#121417] text-white border border-[#D69E56]/55 shadow-lg overflow-hidden flex flex-col justify-between transition-all duration-200 ${
                          format === 'deck'
                            ? 'w-full aspect-[16/9] p-4'
                            : 'w-[186px] aspect-[210/297] p-3.5'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="h-[2px] w-full bg-[#D69E56] -mt-1 mb-2" />
                          <div className="flex items-center justify-between gap-2 text-[7px] font-mono tracking-wider text-[#D69E56]">
                            <span>MAHI GROUP</span>
                            <span>ISO 9001:2015</span>
                          </div>
                          <div className="pt-2">
                            <p className="text-[7px] font-semibold uppercase tracking-widest text-[#D69E56] truncate">
                              {purpose}
                            </p>
                            <p
                              className={`font-display font-bold leading-tight text-white mt-0.5 ${
                                format === 'deck' ? 'text-[14px]' : 'text-[12px]'
                              }`}
                            >
                              Summary of Enterprise Services
                            </p>
                            <p className="text-[7.5px] text-[#CBD1DB] mt-1 leading-snug line-clamp-2">
                              {DIVISIONS.filter((d) => selectedDivisions.includes(d.id))
                                .map((d) => d.shortName)
                                .join(' · ')}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {preparedFor.trim() && (
                            <div className="bg-[#1F232A] border-s-2 border-[#D69E56] px-2 py-1">
                              <p className="text-[5.5px] font-mono uppercase tracking-wider text-[#D69E56]">
                                PREPARED FOR
                              </p>
                              <p className="text-[8.5px] font-semibold text-white truncate">
                                {preparedFor.trim()}
                              </p>
                            </div>
                          )}
                          <div className="pt-1.5 border-t border-white/15 flex items-center justify-between gap-2 text-[6.5px] font-mono text-[#A8AFB9] tabular-nums">
                            <span>{WEBSITE_DOMAIN}</span>
                            <span>
                              {outline.length} {format === 'deck' ? 'SLIDES' : 'PAGES'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Exact Numbered Outline */}
                    <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#181C22] overflow-hidden">
                      <div className="px-3.5 py-2 bg-[#F7F7F4] dark:bg-[#1E2228] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-center justify-between text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        <span>{dict.outlineHeading}</span>
                        <span className="font-mono text-[10px] text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                          {format === 'deck' ? '297 × 167 mm' : '210 × 297 mm'}
                        </span>
                      </div>
                      <ol className="divide-y divide-[#E3E2DC] dark:divide-[#2A2E35] max-h-[215px] overflow-y-auto">
                        {outline.map((item) => (
                          <li
                            key={`${item.number}-${item.kind}-${item.label}`}
                            className="px-3.5 py-2 flex items-start gap-2.5 text-xs"
                          >
                            <span className="font-mono text-[10px] font-bold text-[#9A5B13] dark:text-[#F2B766] mt-0.5 tabular-nums shrink-0">
                              {String(item.number).padStart(2, '0')}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                                {item.label}
                              </p>
                              <p className="text-[10px] text-[#525866] dark:text-[#9CA3AF] truncate">
                                {item.detail}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* Filename readout */}
                  <div className="px-3 py-2 rounded-md bg-white dark:bg-[#181C22] border border-[#E3E2DC] dark:border-[#2A2E35] text-[11px]">
                    <span className="text-[#525866] dark:text-[#9CA3AF]">
                      {dict.filenameLabel}:{' '}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-[#121417] dark:text-[#F7F7F4] break-all"
                    >
                      {filenamePreview}
                    </span>
                  </div>
                </div>
              </div>
              </div>

              {/* Animated Visual Preview & Spinner Overlay while PDF is generating */}
              <AnimatePresence>
                {isGenerating && genProgress && (
                  <motion.div
                    key="pdf-generating-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
                    className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-7 bg-[#FAF9F6]/90 dark:bg-[#14171C]/92 backdrop-blur-sm overflow-y-auto"
                  >
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full max-w-[680px] rounded-xl bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#2E333C] shadow-2xl overflow-hidden"
                    >
                      <div className="h-[3px] w-full bg-[#E3E2DC] dark:bg-[#2A2E35] overflow-hidden">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: Math.max(0.05, genProgress.percent / 100) }}
                          transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.25,
                            ease: 'easeOut',
                          }}
                          className="h-full w-full origin-left rtl:origin-right bg-gradient-to-r from-[#9A5B13] via-[#D69E56] to-[#F2B766]"
                        />
                      </div>

                      <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-6 items-center">
                        {/* Left: Animated Stacked Sheet Live Preview */}
                        <div className="sm:col-span-6 flex flex-col items-center justify-center">
                          <div className="relative w-full p-5 rounded-lg bg-[#EBEAE4]/90 dark:bg-[#0E1014] border border-[#E3E2DC] dark:border-[#2A2E35] flex items-center justify-center overflow-hidden">
                            {/* Subtle ambient stacked backing sheets */}
                            <div
                              aria-hidden="true"
                              className={`relative flex items-center justify-center ${
                                format === 'deck' ? 'w-full max-w-[260px]' : 'w-[164px]'
                              }`}
                            >
                              <div
                                className={`absolute inset-0 bg-[#1F232A]/25 dark:bg-white/10 border border-[#9A5B13]/30 rounded-[2px] translate-x-2 translate-y-2 ${
                                  prefersReducedMotion ? '' : 'rotate-[2.2deg]'
                                }`}
                              />
                              <div
                                className={`absolute inset-0 bg-white/80 dark:bg-[#1C2028] border border-[#D9D8D0] dark:border-[#343942] rounded-[2px] translate-x-1 translate-y-1 ${
                                  prefersReducedMotion ? '' : 'rotate-[1deg]'
                                }`}
                              />

                              {/* Active Composing Sheet */}
                              <div
                                dir="ltr"
                                className={`relative w-full border border-[#D69E56]/75 shadow-xl overflow-hidden bg-[#121417] ${
                                  format === 'deck' ? 'aspect-[16/9]' : 'aspect-[210/297]'
                                }`}
                              >
                                <AnimatePresence mode="wait">
                                  <motion.div
                                    key={`${genProgress.stage}-${genProgress.currentPage}-${genProgress.activeKind ?? 'cover'}`}
                                    initial={
                                      prefersReducedMotion
                                        ? { opacity: 1 }
                                        : { opacity: 0, x: 10, scale: 0.985 }
                                    }
                                    animate={{ opacity: 1, x: 0, scale: 1 }}
                                    exit={
                                      prefersReducedMotion
                                        ? { opacity: 0 }
                                        : { opacity: 0, x: -10, scale: 0.985 }
                                    }
                                    transition={{
                                      duration: prefersReducedMotion ? 0.01 : 0.16,
                                      ease: 'easeOut',
                                    }}
                                    className="h-full w-full"
                                  >
                                    <MiniSheetPreview
                                      format={format}
                                      kind={genProgress.activeKind ?? 'cover'}
                                      title={genProgress.activeLabel}
                                      detail={genProgress.activeDetail}
                                      pageNum={genProgress.currentPage || 1}
                                      totalPages={genProgress.totalPages}
                                      purpose={purpose}
                                      preparedFor={preparedFor}
                                      selectedDivisionNames={selectedDivisionNames}
                                      currency={currency}
                                    />
                                  </motion.div>
                                </AnimatePresence>

                                {/* Sweeping Bronze-Gold Composition Scan Line */}
                                {!prefersReducedMotion && genProgress.stage !== 'complete' && (
                                  <motion.div
                                    aria-hidden="true"
                                    initial={{ y: '-20%' }}
                                    animate={{ y: '120%' }}
                                    transition={{
                                      duration: 1.25,
                                      repeat: Infinity,
                                      ease: 'easeInOut',
                                    }}
                                    className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-transparent via-[#F2B766]/30 to-transparent border-b border-[#F2B766]/70"
                                  />
                                )}

                                {/* Subtle Top-Right Spinner / Complete Checkmark Badge */}
                                <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#121417]/88 border border-[#D69E56]/75 flex items-center justify-center shadow-md">
                                  {genProgress.stage === 'complete' ? (
                                    <Check className="w-3.5 h-3.5 text-[#5BD68D]" strokeWidth={3} />
                                  ) : (
                                    <Loader2
                                      className={`w-3.5 h-3.5 text-[#F2B766] ${
                                        prefersReducedMotion ? '' : 'animate-spin'
                                      }`}
                                    />
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <p
                            dir="ltr"
                            className="mt-2.5 text-[10px] font-mono text-[#525866] dark:text-[#9CA3AF] text-center truncate max-w-full"
                          >
                            {filenamePreview}
                          </p>
                        </div>

                        {/* Right: Orbital Progress Ring, Stage Readout & Live Slide Checklist */}
                        <div className="sm:col-span-6 space-y-4 min-w-0">
                          <div className="flex items-center gap-3.5">
                            {/* Dual-ring SVG Progress + Orbital Spinner */}
                            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                              <svg
                                viewBox="0 0 56 56"
                                className="w-14 h-14 -rotate-90"
                                aria-hidden="true"
                              >
                                <circle
                                  cx="28"
                                  cy="28"
                                  r="23"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  className="text-[#E3E2DC] dark:text-[#2A2E35]"
                                />
                                <motion.circle
                                  cx="28"
                                  cy="28"
                                  r="23"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3.5"
                                  strokeLinecap="round"
                                  initial={{ pathLength: 0.06 }}
                                  animate={{ pathLength: Math.max(0.06, genProgress.percent / 100) }}
                                  transition={{
                                    duration: prefersReducedMotion ? 0.01 : 0.24,
                                    ease: 'easeOut',
                                  }}
                                  className={
                                    genProgress.stage === 'complete'
                                      ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                                      : 'text-[#9A5B13] dark:text-[#F2B766]'
                                  }
                                />
                              </svg>
                              {!prefersReducedMotion && genProgress.stage !== 'complete' && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-1 rounded-full border border-transparent border-t-[#D69E56]/70 animate-spin"
                                />
                              )}
                              <span className="absolute font-mono text-xs font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                                {genProgress.stage === 'complete' ? (
                                  <CheckCircle2
                                    className="w-5 h-5 text-[#1E6B43] dark:text-[#5BD68D]"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  `${genProgress.percent}%`
                                )}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4] leading-tight">
                                {format === 'deck' ? dict.genHeadingDeck : dict.genHeadingBrief}
                              </h3>
                              <p className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mt-0.5 leading-snug">
                                {stageStatusText}
                              </p>
                              {genProgress.stage === 'rendering' && (
                                <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] truncate mt-0.5">
                                  {genProgress.activeLabel}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Accessible Progressbar */}
                          <div
                            role="progressbar"
                            aria-label={
                              format === 'deck' ? dict.genHeadingDeck : dict.genHeadingBrief
                            }
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={genProgress.percent}
                            className="h-1.5 w-full rounded-full bg-[#EBEAE4] dark:bg-[#252A33] overflow-hidden"
                          >
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: Math.max(0.05, genProgress.percent / 100) }}
                              transition={{
                                duration: prefersReducedMotion ? 0.01 : 0.24,
                                ease: 'easeOut',
                              }}
                              className={`h-full w-full origin-left rtl:origin-right rounded-full ${
                                genProgress.stage === 'complete'
                                  ? 'bg-[#1E6B43] dark:bg-[#5BD68D]'
                                  : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                              }`}
                            />
                          </div>

                          {/* Live Slide/Page Assembly Checklist */}
                          <ol className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F6] dark:bg-[#14171C] divide-y divide-[#E3E2DC] dark:divide-[#2A2E35] max-h-[168px] overflow-y-auto">
                            {outline.map((item) => {
                              const isDone =
                                genProgress.stage === 'packaging' ||
                                genProgress.stage === 'complete' ||
                                (genProgress.stage === 'rendering' &&
                                  item.number < genProgress.currentPage);
                              const isActive =
                                genProgress.stage === 'rendering' &&
                                item.number === genProgress.currentPage;
                              return (
                                <li
                                  key={`gen-${item.number}-${item.kind}`}
                                  className={`px-3 py-1.5 flex items-center gap-2.5 text-[11px] transition-colors ${
                                    isActive
                                      ? 'bg-[#FAF3E6] dark:bg-[#231F18] text-[#121417] dark:text-[#F7F7F4] font-semibold'
                                      : isDone
                                        ? 'text-[#4B515C] dark:text-[#CBD1DB]'
                                        : 'text-[#7A808C] dark:text-[#6E7582]'
                                  }`}
                                >
                                  <span className="w-4 h-4 flex items-center justify-center shrink-0">
                                    {isDone ? (
                                      <Check
                                        className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]"
                                        strokeWidth={2.75}
                                        aria-hidden="true"
                                      />
                                    ) : isActive ? (
                                      <Loader2
                                        className={`w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] ${
                                          prefersReducedMotion ? '' : 'animate-spin'
                                        }`}
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <span className="font-mono text-[10px] tabular-nums">
                                        {String(item.number).padStart(2, '0')}
                                      </span>
                                    )}
                                  </span>
                                  <span className="truncate flex-1">{item.label}</span>
                                </li>
                              );
                            })}
                          </ol>

                          <p className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
                            {dict.genFooterNote}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Action Row */}
            <div className="px-5 py-4 sm:px-7 bg-white dark:bg-[#181C22] border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div role="status" aria-live="polite" className="min-w-0 text-xs">
                {isGenerating && genProgress ? (
                  <span className="inline-flex items-center gap-2 font-medium text-[#9A5B13] dark:text-[#F2B766]">
                    <Loader2
                      className={`w-3.5 h-3.5 shrink-0 ${prefersReducedMotion ? '' : 'animate-spin'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{stageStatusText}</span>
                    <span className="font-mono text-[11px] tabular-nums shrink-0">
                      ({genProgress.percent}%)
                    </span>
                  </span>
                ) : lastResult ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#1E6B43] dark:text-[#5BD68D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {dict.downloadedMsg(
                        lastResult.pageCount,
                        lastResult.format === 'deck' ? dict.slidesUnit : dict.pagesUnit,
                        lastResult.filename
                      )}
                    </span>
                  </span>
                ) : errorText ? (
                  <span className="font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                    {errorText}
                  </span>
                ) : (
                  <span className="text-[#525866] dark:text-[#9CA3AF] font-mono text-[11px] tabular-nums">
                    PDF · {outline.length} {unitWord} ·{' '}
                    {format === 'deck' ? '16:9 Deck' : 'A4 Brief'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isGenerating}
                  className="px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#323740] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  {dict.closeLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleDownload();
                  }}
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:text-[#121417] dark:hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-70 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isGenerating
                      ? dict.generatingBtn
                      : format === 'deck'
                        ? dict.downloadDeckBtn
                        : dict.downloadBriefBtn}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
