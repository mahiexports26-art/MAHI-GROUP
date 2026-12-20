import { useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Pause,
  Play,
  TrendingUp,
} from 'lucide-react';
import { DivisionId } from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';

export type LoyaltyEntryKind = 'deal' | 'stat';
type LoyaltyFilter = 'all' | 'deal' | 'stat';

interface LocalizedEntryText {
  metric: string;
  headline: string;
  location: string;
  timeframe: string;
}

interface CustomerLoyaltyEntry {
  id: string;
  kind: LoyaltyEntryKind;
  division: DivisionId;
  copy: Record<Language, LocalizedEntryText>;
}

const LOYALTY_ENTRIES: CustomerLoyaltyEntry[] = [
  {
    id: 'deal-mep-180',
    kind: 'deal',
    division: 'manpower',
    copy: {
      en: {
        metric: '180 Specialists',
        headline: 'Multi-site MEP & safety workforce mobilized',
        location: 'Bangalore',
        timeframe: 'Completed in 19 days',
      },
      hi: {
        metric: '180 विशेषज्ञ',
        headline: 'मल्टी-साइट MEP व सुरक्षा टीम की तैनाती',
        location: 'बेंगलुरु',
        timeframe: '19 दिनों में पूर्ण',
      },
      ar: {
        metric: '180 مختصاً',
        headline: 'تعبئة كوادر MEP والسلامة لعدة مواقع',
        location: 'بنغالور',
        timeframe: 'أُنجز في 19 يوماً',
      },
    },
  },
  {
    id: 'stat-renewal-rate',
    kind: 'stat',
    division: 'manpower',
    copy: {
      en: {
        metric: '96.4%',
        headline: 'Annual enterprise client renewal rate',
        location: 'Multi-year retainers',
        timeframe: 'ISO 9001 audited',
      },
      hi: {
        metric: '96.4%',
        headline: 'वार्षिक एंटरप्राइज़ क्लाइंट नवीनीकरण दर',
        location: 'दीर्घकालिक अनुबंध',
        timeframe: 'ISO 9001 प्रमाणित',
      },
      ar: {
        metric: '96.4%',
        headline: 'معدل تجديد عقود العملاء السنوي',
        location: 'عقود طويلة الأمد',
        timeframe: 'معتمد ISO 9001',
      },
    },
  },
  {
    id: 'deal-hq-lease',
    kind: 'deal',
    division: 'real-estate',
    copy: {
      en: {
        metric: '36,500 sq ft',
        headline: 'Grade-A corporate headquarters lease closed',
        location: 'North Bangalore',
        timeframe: 'Handed over in 42 days',
      },
      hi: {
        metric: '36,500 वर्ग फुट',
        headline: 'ग्रेड-A कॉर्पोरेट मुख्यालय लीज़ पूर्ण',
        location: 'उत्तर बेंगलुरु',
        timeframe: '42 दिनों में हस्तांतरण',
      },
      ar: {
        metric: '36,500 قدم²',
        headline: 'إغلاق عقد إيجار مقر شركات من الفئة A',
        location: 'شمال بنغالور',
        timeframe: 'سُلّم في 42 يوماً',
      },
    },
  },
  {
    id: 'stat-projects-delivered',
    kind: 'stat',
    division: 'real-estate',
    copy: {
      en: {
        metric: '240+ Projects',
        headline: 'Enterprise mandates delivered end to end',
        location: 'India & Dubai (UAE)',
        timeframe: '20+ yrs combined legacy',
      },
      hi: {
        metric: '240+ प्रोजेक्ट्स',
        headline: 'शुरू से अंत तक सफल एंटरप्राइज़ डिलीवरी',
        location: 'भारत व दुबई (UAE)',
        timeframe: '20+ वर्षों का अनुभव',
      },
      ar: {
        metric: '+240 مشروعاً',
        headline: 'عقود مؤسسية مُنجزة بالكامل',
        location: 'الهند ودبي (الإمارات)',
        timeframe: 'خبرة تتجاوز 20 عاماً',
      },
    },
  },
  {
    id: 'deal-fleet-7',
    kind: 'deal',
    division: 'premium-cars',
    copy: {
      en: {
        metric: '7 Flagships',
        headline: 'Board-level executive SUV & sedan fleet delivered',
        location: '180-Point QC verified',
        timeframe: 'Registered in 21 days',
      },
      hi: {
        metric: '7 प्रमुख वाहन',
        headline: 'बोर्ड-स्तरीय SUV व सेडान फ्लीट की डिलीवरी',
        location: '180-पॉइंट QC सत्यापित',
        timeframe: '21 दिनों में पंजीकृत',
      },
      ar: {
        metric: '7 سيارات فاخرة',
        headline: 'تسليم أسطول SUV وسيدان تنفيذي لمجلس الإدارة',
        location: 'فحص جودة 180 نقطة',
        timeframe: 'سُجّل في 21 يوماً',
      },
    },
  },
  {
    id: 'stat-shift-attendance',
    kind: 'stat',
    division: 'manpower',
    copy: {
      en: {
        metric: '99.1%',
        headline: 'Verified daily shift attendance across sites',
        location: '1,850+ active personnel',
        timeframe: 'Zero lost-time incidents',
      },
      hi: {
        metric: '99.1%',
        headline: 'सभी साइटों पर सत्यापित दैनिक शिफ्ट उपस्थिति',
        location: '1,850+ सक्रिय कर्मी',
        timeframe: 'शून्य सुरक्षा दुर्घटना',
      },
      ar: {
        metric: '99.1%',
        headline: 'نسبة الحضور اليومي الموثّقة في المواقع',
        location: '+1,850 موظفاً نشطاً',
        timeframe: 'صفر حوادث توقّف عمل',
      },
    },
  },
  {
    id: 'deal-export-veg-48mt',
    kind: 'deal',
    division: 'exports',
    copy: {
      en: {
        metric: '48 MT Cargo',
        headline: 'Cold-chain fresh produce shipment cleared',
        location: 'Bangalore → Dubai UAE',
        timeframe: 'APEDA certified dispatch',
      },
      hi: {
        metric: '48 MT कार्गो',
        headline: 'कोल्ड-चेन ताज़ी सब्ज़ी निर्यात खेप रवाना',
        location: 'बेंगलुरु → दुबई UAE',
        timeframe: 'APEDA प्रमाणित प्रेषण',
      },
      ar: {
        metric: '48 طناً',
        headline: 'شحنة خضروات طازجة مبردة تم تخليصها',
        location: 'بنغالور ← دبي',
        timeframe: 'شحن معتمد APEDA',
      },
    },
  },
  {
    id: 'stat-managed-area',
    kind: 'stat',
    division: 'real-estate',
    copy: {
      en: {
        metric: '420,000 sq ft',
        headline: 'Managed land parcels & commercial floors',
        location: 'RERA-verified titles',
        timeframe: '100% clear diligence',
      },
      hi: {
        metric: '4,20,000 वर्ग फुट',
        headline: 'प्रबंधित भूमि व वाणिज्यिक संपत्तियाँ',
        location: 'RERA सत्यापित दस्तावेज़',
        timeframe: '100% स्पष्ट जांच',
      },
      ar: {
        metric: '420,000 قدم²',
        headline: 'أراضٍ ومساحات تجارية تحت الإدارة',
        location: 'سندات موثقة RERA',
        timeframe: 'تدقيق قانوني كامل',
      },
    },
  },
  {
    id: 'deal-dry-fruits-18mt',
    kind: 'deal',
    division: 'exports',
    copy: {
      en: {
        metric: '18 MT Import',
        headline: 'Premium dry fruits & saffron consignment released',
        location: 'Dubai · Najmat Group LLC',
        timeframe: 'On-schedule port release',
      },
      hi: {
        metric: '18 MT आयात',
        headline: 'प्रीमियम ड्राई फ्रूट्स व केसर खेप की डिलीवरी',
        location: 'दुबई · नजमत ग्रुप LLC',
        timeframe: 'समय पर पोर्ट रिलीज़',
      },
      ar: {
        metric: '18 طناً',
        headline: 'تسليم شحنة فواكه مجففة وزعفران فاخرة',
        location: 'دبي · مجموعة نجمات',
        timeframe: 'تخليص في الموعد المحدد',
      },
    },
  },
  {
    id: 'deal-devanahalli-land',
    kind: 'deal',
    division: 'real-estate',
    copy: {
      en: {
        metric: '3.2 Acres',
        headline: 'Airport corridor industrial parcel acquired',
        location: 'Devanahalli, Bangalore',
        timeframe: 'Registered ahead of schedule',
      },
      hi: {
        metric: '3.2 एकड़',
        headline: 'एयरपोर्ट कॉरिडोर औद्योगिक भूमि अधिग्रहण',
        location: 'देवनहल्ली, बेंगलुरु',
        timeframe: 'समय से पूर्व पंजीकरण',
      },
      ar: {
        metric: '3.2 فدان',
        headline: 'الاستحواذ على أرض صناعية بممر المطار',
        location: 'ديفاناهالي، بنغالور',
        timeframe: 'تم التسجيل قبل الموعد',
      },
    },
  },
  {
    id: 'stat-rapid-sla',
    kind: 'stat',
    division: 'manpower',
    copy: {
      en: {
        metric: '48-Hr SLA',
        headline: 'Rapid standby technical deployment window',
        location: 'Trade-tested pool',
        timeframe: 'Full statutory payroll',
      },
      hi: {
        metric: '48 घंटे SLA',
        headline: 'त्वरित तकनीकी व सुपरवाइजरी तैनाती सेवा',
        location: 'ट्रेड-टेस्टेड कर्मी',
        timeframe: 'पूर्ण वैधानिक अनुपालन',
      },
      ar: {
        metric: '48 ساعة SLA',
        headline: 'استجابة سريعة لتعبئة الكوادر الفنية',
        location: 'كوادر مختبرة مهنياً',
        timeframe: 'امتثال نظامي كامل',
      },
    },
  },
  {
    id: 'stat-client-rating',
    kind: 'stat',
    division: 'premium-cars',
    copy: {
      en: {
        metric: '4.9 / 5.0',
        headline: 'Client satisfaction across 4 operating divisions',
        location: '24+ verified reviews',
        timeframe: 'Zero title disputes',
      },
      hi: {
        metric: '4.9 / 5.0',
        headline: 'सभी 4 विभागों में सत्यापित ग्राहक संतुष्टि',
        location: '24+ सत्यापित समीक्षाएँ',
        timeframe: 'शून्य दस्तावेज़ विवाद',
      },
      ar: {
        metric: '4.9 / 5.0',
        headline: 'تقييم رضا العملاء عبر 4 قطاعات تشغيلية',
        location: '+24 مراجعة موثقة',
        timeframe: 'صفر نزاعات ملكية',
      },
    },
  },
];

interface SectionCopy {
  sectionAria: string;
  kicker: string;
  heading: string;
  summaryRepeat: string;
  summaryDelivered: string;
  summaryCorridor: string;
  filterAria: string;
  filterAll: string;
  filterDeals: string;
  filterStats: string;
  kindDeal: string;
  kindStat: string;
  pauseLabel: string;
  resumeLabel: string;
  pauseAria: string;
  resumeAria: string;
  inquireHint: string;
  trackRecordLink: string;
}

const SECTION_COPY: Record<Language, SectionCopy> = {
  en: {
    sectionAria: 'Customer loyalty ticker showing recent completed deals and service statistics',
    kicker: 'Customer Loyalty Ledger',
    heading: 'Recent Completed Deals & Service Benchmarks',
    summaryRepeat: '96.4% repeat retainers',
    summaryDelivered: '240+ mandates delivered',
    summaryCorridor: '4.9 / 5 verified rating',
    filterAria: 'Filter customer loyalty ticker items',
    filterAll: 'All',
    filterDeals: 'Completed Deals',
    filterStats: 'Statistics',
    kindDeal: 'Verified Deal',
    kindStat: 'Service Metric',
    pauseLabel: 'Pause',
    resumeLabel: 'Resume',
    pauseAria: 'Pause customer loyalty ticker animation',
    resumeAria: 'Resume customer loyalty ticker animation',
    inquireHint: 'Inquire about similar scope',
    trackRecordLink: 'View Track Record',
  },
  hi: {
    sectionAria: 'ग्राहक निष्ठा टिकर — हाल के सफल सौदे और सेवा आँकड़े',
    kicker: 'ग्राहक विश्वास एवं निष्ठा',
    heading: 'हालिया पूर्ण सौदे व सेवा उपलब्धियाँ',
    summaryRepeat: '96.4% नियमित ग्राहक',
    summaryDelivered: '240+ प्रोजेक्ट्स पूर्ण',
    summaryCorridor: '4.9 / 5 सत्यापित रेटिंग',
    filterAria: 'ग्राहक निष्ठा टिकर फ़िल्टर करें',
    filterAll: 'सभी',
    filterDeals: 'पूर्ण सौदे',
    filterStats: 'आँकड़े',
    kindDeal: 'सत्यापित सौदा',
    kindStat: 'सेवा आँकड़ा',
    pauseLabel: 'रोकें',
    resumeLabel: 'चलाएँ',
    pauseAria: 'ग्राहक निष्ठा टिकर रोकें',
    resumeAria: 'ग्राहक निष्ठा टिकर पुनः चलाएँ',
    inquireHint: 'समान सेवा के लिए पूछताछ करें',
    trackRecordLink: 'ट्रैक रिकॉर्ड देखें',
  },
  ar: {
    sectionAria: 'شريط ولاء العملاء يعرض الصفقات المنجزة وإحصاءات الخدمة',
    kicker: 'سجل ولاء العملاء',
    heading: 'أحدث الصفقات المنجزة ومؤشرات الإنجاز',
    summaryRepeat: '96.4% تجديد عقود',
    summaryDelivered: '+240 مشروعاً منجزاً',
    summaryCorridor: 'تقييم موثق 4.9 / 5',
    filterAria: 'تصفية عناصر شريط ولاء العملاء',
    filterAll: 'الكل',
    filterDeals: 'الصفقات المنجزة',
    filterStats: 'الإحصاءات',
    kindDeal: 'صفقة موثقة',
    kindStat: 'مؤشر خدمة',
    pauseLabel: 'إيقاف',
    resumeLabel: 'استئناف',
    pauseAria: 'إيقاف حركة شريط ولاء العملاء',
    resumeAria: 'استئناف حركة شريط ولاء العملاء',
    inquireHint: 'استفسر عن خدمة مماثلة',
    trackRecordLink: 'عرض سجل الإنجازات',
  },
};

interface CustomerLoyaltyMarqueeProps {
  onSelectDivision?: (division: DivisionId) => void;
  onViewTrackRecord?: () => void;
}

export function CustomerLoyaltyMarquee({
  onSelectDivision,
  onViewTrackRecord,
}: CustomerLoyaltyMarqueeProps) {
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<LoyaltyFilter>('all');
  const [isPaused, setIsPaused] = useState(false);

  const copy = SECTION_COPY[language] ?? SECTION_COPY.en;

  const visibleEntries = useMemo(() => {
    if (filter === 'all') return LOYALTY_ENTRIES;
    return LOYALTY_ENTRIES.filter((entry) => entry.kind === filter);
  }, [filter]);

  const renderCard = (
    entry: CustomerLoyaltyEntry,
    keyPrefix: string,
    isDuplicate = false
  ) => {
    const localized = entry.copy[language] ?? entry.copy.en;
    const divisionName = t.divisions.items[entry.division].shortName;
    const isDeal = entry.kind === 'deal';

    return (
      <button
        key={`${keyPrefix}-${entry.id}`}
        type="button"
        tabIndex={isDuplicate ? -1 : undefined}
        dir={isRtl ? 'rtl' : 'ltr'}
        onClick={() => onSelectDivision?.(entry.division)}
        title={`${localized.metric} — ${copy.inquireHint}`}
        className="group/card shrink-0 flex flex-col justify-between gap-2 min-w-[268px] sm:min-w-[292px] max-w-[330px] px-4 py-3.5 rounded-lg bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/65 dark:hover:border-[#D69E56]/70 transition-colors duration-150 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56]"
      >
        <div className="flex items-center justify-between gap-3 w-full">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap ${
              isDeal
                ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                : 'text-[#9A5B13] dark:text-[#F2B766]'
            }`}
          >
            {isDeal ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{isDeal ? copy.kindDeal : copy.kindStat}</span>
          </span>

          <ArrowUpRight
            className="w-3.5 h-3.5 text-[#848A96] dark:text-[#6B7280] group-hover/card:text-[#9A5B13] dark:group-hover/card:text-[#F2B766] transition-transform duration-150 group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 shrink-0"
            aria-hidden="true"
          />
        </div>

        <div className="space-y-0.5">
          <div className="font-mono text-base sm:text-[17px] font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] tabular-nums whitespace-nowrap">
            {localized.metric}
          </div>
          <div className="font-display text-xs sm:text-[13px] font-medium text-[#121417] dark:text-[#E8EAEE] leading-snug line-clamp-1">
            {localized.headline}
          </div>
        </div>

        <div className="pt-2 border-t border-[#F0EFE9] dark:border-[#23272F] flex items-center gap-1.5 text-[11px] text-[#525866] dark:text-[#A5ACB8] whitespace-nowrap overflow-hidden">
          <span className="font-medium text-[#121417] dark:text-[#D5D9E0] shrink-0">
            {divisionName}
          </span>
          <span aria-hidden="true" className="text-[#B4B6BC] dark:text-[#4B5260]">
            ·
          </span>
          <span className="truncate">{localized.location}</span>
          <span aria-hidden="true" className="text-[#B4B6BC] dark:text-[#4B5260]">
            ·
          </span>
          <span className="tabular-nums shrink-0">{localized.timeframe}</span>
        </div>
      </button>
    );
  };

  return (
    <section
      id="customer-loyalty"
      aria-label={copy.sectionAria}
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative z-10 py-8 sm:py-10 bg-[#F7F7F4] dark:bg-[#0E1115] border-y border-[#E3E2DC] dark:border-[#2A2E35] transition-colors duration-200"
    >
      {/* Header Row with Quiet Inline Proof Summary & Controls */}
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 mb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5B13] dark:text-[#F2B766]">
            <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance">
            {copy.heading}
          </h2>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#525866] dark:text-[#A5ACB8] tabular-nums pt-0.5">
            <span>{copy.summaryRepeat}</span>
            <span aria-hidden="true">·</span>
            <span>{copy.summaryDelivered}</span>
            <span aria-hidden="true">·</span>
            <span>{copy.summaryCorridor}</span>
            {onViewTrackRecord && (
              <>
                <span aria-hidden="true" className="print:hidden">·</span>
                <button
                  type="button"
                  onClick={onViewTrackRecord}
                  className="print:hidden inline-flex items-center gap-0.5 font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                >
                  <span>{copy.trackRecordLink}</span>
                  <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                </button>
              </>
            )}
          </p>
        </div>

        {/* Interactive Filter Tabs + Pause/Resume Control */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <div
            role="group"
            aria-label={copy.filterAria}
            className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-[#EBEAE4] dark:bg-[#16191D] border border-[#DFDDD5] dark:border-[#2A2E35]"
          >
            {(
              [
                { id: 'all', label: copy.filterAll },
                { id: 'deal', label: copy.filterDeals },
                { id: 'stat', label: copy.filterStats },
              ] as Array<{ id: LoyaltyFilter; label: string }>
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 min-h-[32px] rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    active
                      ? 'bg-white dark:bg-[#23272F] text-[#121417] dark:text-[#F7F7F4] shadow-2xs font-semibold'
                      : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {!prefersReducedMotion && (
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-pressed={isPaused}
              aria-label={isPaused ? copy.resumeAria : copy.pauseAria}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-[#D9D8D0] dark:border-[#2A2E35] bg-white dark:bg-[#16191D] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                  <span>{copy.resumeLabel}</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#525866] dark:text-[#A5ACB8] shrink-0" aria-hidden="true" />
                  <span>{copy.pauseLabel}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Reduced-motion static grid OR seamless GPU-composited marquee */}
      {prefersReducedMotion ? (
        <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleEntries.map((entry) => renderCard(entry, 'static'))}
        </div>
      ) : (
        <div dir="ltr" className="relative overflow-hidden group select-none">
          {/* Subtle Edge Fade Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 bg-gradient-to-r from-[#F7F7F4] dark:from-[#0E1115] to-transparent z-10 print:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 bg-gradient-to-l from-[#F7F7F4] dark:from-[#0E1115] to-transparent z-10 print:hidden"
          />

          <div
            key={`loyalty-track-${filter}`}
            className={`flex w-max animate-loyalty-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] ${
              isPaused ? '[animation-play-state:paused]' : ''
            }`}
          >
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1 ? true : undefined}
                className={
                  dup === 0
                    ? 'flex items-stretch gap-3.5 shrink-0 pe-3.5 print:flex-wrap print:gap-2 print:pe-0 print:shrink'
                    : 'flex items-stretch gap-3.5 shrink-0 pe-3.5 print:hidden'
                }
              >
                {visibleEntries.map((entry) =>
                  renderCard(entry, `track-${dup}`, dup === 1)
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
