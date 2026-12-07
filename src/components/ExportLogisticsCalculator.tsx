import { useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  Check,
  Copy,
  Plane,
  Ship,
  Snowflake,
} from 'lucide-react';
import { Language, useLanguage } from '../i18n/LanguageContext';

type DestinationId = 'dubai' | 'doha' | 'riyadh' | 'london' | 'rotterdam' | 'singapore';
type ProduceType = 'tropical' | 'orchard' | 'vegetables' | 'roots';
type FreightSelection = 'auto' | 'air' | 'sea';
type ResolvedFreight = 'air' | 'sea';
type SeasonWindow = 'steady' | 'peak' | 'monsoon';

interface DestinationSpec {
  id: DestinationId;
  airPort: string;
  seaPort: string;
  airTransit: [number, number]; // calendar days
  seaTransit: [number, number]; // calendar days
  seaOrigin: string;
  extraCustomsDays: number; // extra biosecurity / TRACES / municipal clearance buffer
}

const DESTINATIONS: DestinationSpec[] = [
  {
    id: 'dubai',
    airPort: 'DXB',
    seaPort: 'Jebel Ali',
    airTransit: [1, 2],
    seaTransit: [5, 7],
    seaOrigin: 'INNSA (Nhava Sheva)',
    extraCustomsDays: 0,
  },
  {
    id: 'doha',
    airPort: 'DOH',
    seaPort: 'Hamad Port',
    airTransit: [1, 2],
    seaTransit: [6, 8],
    seaOrigin: 'INNSA (Nhava Sheva)',
    extraCustomsDays: 0.5,
  },
  {
    id: 'riyadh',
    airPort: 'RUH / JED',
    seaPort: 'Jeddah / Dammam',
    airTransit: [2, 3],
    seaTransit: [7, 10],
    seaOrigin: 'INNSA (Nhava Sheva)',
    extraCustomsDays: 0.5,
  },
  {
    id: 'london',
    airPort: 'LHR',
    seaPort: 'Felixstowe',
    airTransit: [2, 3],
    seaTransit: [20, 24],
    seaOrigin: 'INNSA (Nhava Sheva)',
    extraCustomsDays: 1,
  },
  {
    id: 'rotterdam',
    airPort: 'AMS',
    seaPort: 'Rotterdam (RTM)',
    airTransit: [2, 3],
    seaTransit: [22, 26],
    seaOrigin: 'INNSA (Nhava Sheva)',
    extraCustomsDays: 1,
  },
  {
    id: 'singapore',
    airPort: 'SIN',
    seaPort: 'PSA Singapore',
    airTransit: [1, 2],
    seaTransit: [7, 9],
    seaOrigin: 'INMAA (Chennai)',
    extraCustomsDays: 0,
  },
];

interface ProduceSpec {
  id: ProduceType;
  tempRange: string;
  maxSafeSeaDays: number;
  autoSeaThresholdMt: number; // above this tonnage, sea reefer is recommended if transit <= maxSafeSeaDays
  preCoolExtraDay: number;
  baseLeadBookDays: number;
  mtPerAirPallet: number; // PMC main/lower deck pallet net weight
  mtPerReefer40: number;
  mtPerReefer20: number;
}

const PRODUCE_SPECS: Record<ProduceType, ProduceSpec> = {
  vegetables: {
    id: 'vegetables',
    tempRange: '4°C–8°C',
    maxSafeSeaDays: 10,
    autoSeaThresholdMt: 18,
    preCoolExtraDay: 0,
    baseLeadBookDays: 5,
    mtPerAirPallet: 2.8,
    mtPerReefer40: 18,
    mtPerReefer20: 9,
  },
  tropical: {
    id: 'tropical',
    tempRange: '8°C–12°C',
    maxSafeSeaDays: 14,
    autoSeaThresholdMt: 16,
    preCoolExtraDay: 0.5,
    baseLeadBookDays: 12,
    mtPerAirPallet: 3.1,
    mtPerReefer40: 20,
    mtPerReefer20: 10,
  },
  orchard: {
    id: 'orchard',
    tempRange: '0°C–2°C / 13°C',
    maxSafeSeaDays: 28,
    autoSeaThresholdMt: 10,
    preCoolExtraDay: 0.5,
    baseLeadBookDays: 10,
    mtPerAirPallet: 3.2,
    mtPerReefer40: 21,
    mtPerReefer20: 11,
  },
  roots: {
    id: 'roots',
    tempRange: '2°C–6°C',
    maxSafeSeaDays: 35,
    autoSeaThresholdMt: 6,
    preCoolExtraDay: 1, // curing & mesh-sack palletization
    baseLeadBookDays: 8,
    mtPerAirPallet: 3.5,
    mtPerReefer40: 25,
    mtPerReefer20: 13,
  },
};

const VOLUME_PRESETS = [2, 5, 12, 24, 48] as const;
const MIN_VOLUME_MT = 0.5;
const MAX_VOLUME_MT = 120;

interface CopyBundle {
  kicker: string;
  heading: string;
  subtitle: string;
  badgeText: string;
  volumeLabel: string;
  volumeUnit: string;
  volumePresetsAria: string;
  destinationLabel: string;
  produceLabel: string;
  modeLabel: string;
  seasonLabel: string;
  modes: Record<FreightSelection, string>;
  resolvedModeNames: Record<ResolvedFreight, string>;
  seasons: Record<SeasonWindow, string>;
  destinations: Record<DestinationId, string>;
  produce: Record<ProduceType, { name: string; short: string; detail: string }>;
  resultLeadTimeLabel: string;
  resultDaysUnit: string;
  resultArrivalPrefix: string;
  resultLoadLabel: string;
  resultBookingLabel: string;
  resultBookAhead: (days: number) => string;
  stageSourcing: string;
  stageCustoms: string;
  stageTransit: string;
  originAir: string;
  viaPrefix: string;
  autoTag: string;
  airPalletUnit: (count: number) => string;
  reeferUnit: (ft40: number, ft20: number) => string;
  shelfLifeWarning: (produce: string, maxDays: number) => string;
  highVolumeNotice: string;
  copyEstimate: string;
  copiedEstimate: string;
  requestQuote: string;
  footnote: string;
  locale: string;
}

const COPY: Record<Language, CopyBundle> = {
  en: {
    kicker: 'Export Logistics Calculator',
    heading: 'Estimate Fresh Produce Lead Time & Load Sizing',
    subtitle:
      'Enter shipment tonnage and destination hub to calculate indicative farm-to-port cold-chain lead time, equipment count, and booking window.',
    badgeText: 'BLR Air · INNSA/INMAA Sea',
    volumeLabel: 'Order Volume',
    volumeUnit: 'MT',
    volumePresetsAria: 'Quick shipment tonnage presets',
    destinationLabel: 'Shipping Destination',
    produceLabel: 'Seasonal Produce Line',
    modeLabel: 'Freight Mode',
    seasonLabel: 'Season Window',
    modes: {
      auto: 'Auto',
      air: 'Air ULD',
      sea: 'Sea Reefer',
    },
    resolvedModeNames: {
      air: 'Air Freight Cold-Chain',
      sea: 'Reefer Sea Container',
    },
    seasons: {
      steady: 'Steady',
      peak: 'Peak Harvest',
      monsoon: 'Monsoon',
    },
    destinations: {
      dubai: 'Dubai, UAE (DXB / Jebel Ali)',
      doha: 'Doha, Qatar (DOH / Hamad)',
      riyadh: 'Saudi Arabia (RUH / Jeddah)',
      london: 'London, UK (LHR / Felixstowe)',
      rotterdam: 'Rotterdam, EU (AMS / RTM)',
      singapore: 'Singapore (SIN / PSA)',
    },
    produce: {
      vegetables: {
        name: 'Assorted Vegetables',
        short: 'Fresh Veg.',
        detail: 'Tomatoes, Okra, Chilies, Peppers',
      },
      tropical: {
        name: 'Mangoes & Pomegranates',
        short: 'Mangoes & Pom.',
        detail: 'Alphonso, Bhagwa Pomegranate',
      },
      orchard: {
        name: 'Grapes & Bananas',
        short: 'Grapes & Ban.',
        detail: 'Seedless Grapes, Cavendish',
      },
      roots: {
        name: 'Roots & Bulbs',
        short: 'Roots & Bulbs',
        detail: 'Red Onions, Potatoes, Ginger',
      },
    },
    resultLeadTimeLabel: 'Est. Door-to-Port Lead Time',
    resultDaysUnit: 'days',
    resultArrivalPrefix: 'Est. arrival',
    resultLoadLabel: 'Estimated Equipment',
    resultBookingLabel: 'Pre-Book & Cold Chain',
    resultBookAhead: (days) => `Book ${days}d ahead`,
    stageSourcing: 'Harvest & Pre-Cool',
    stageCustoms: 'APEDA & Customs',
    stageTransit: 'Cold-Chain Transit',
    originAir: 'BLR Kempegowda Cargo',
    viaPrefix: 'Via',
    autoTag: 'Recommended',
    airPalletUnit: (count) => `${count} ${count === 1 ? 'PMC ULD Pallet' : 'PMC ULD Pallets'}`,
    reeferUnit: (ft40, ft20) => {
      const parts: string[] = [];
      if (ft40 > 0) parts.push(`${ft40} × 40ft HC`);
      if (ft20 > 0) parts.push(`${ft20} × 20ft`);
      return parts.join(' + ') || '1 × 20ft Reefer';
    },
    shelfLifeWarning: (produce, maxDays) =>
      `Shelf-life advisory: Sea transit exceeds the optimal ${maxDays}-day cold-chain window for ${produce}. Air Cargo ULD is recommended.`,
    highVolumeNotice: 'Multi-lot staggered dispatch advised for optimal freshness above 40 MT.',
    copyEstimate: 'Copy Summary',
    copiedEstimate: 'Copied',
    requestQuote: 'Request Export Quote',
    footnote:
      'Indicative calendar-day estimate covering packhouse grading, hydro/pre-cooling, APEDA phytosanitary clearance, and port-to-port transit.',
    locale: 'en-US',
  },
  hi: {
    kicker: 'निर्यात लॉजिस्टिक्स कैलकुलेटर',
    heading: 'ताज़ा उत्पाद लीड टाइम और लोड अनुमान',
    subtitle:
      'अनुमानित फ़ार्म-टू-पोर्ट कोल्ड-चेन समय, कंटेनर/पैलेट संख्या और प्री-बुकिंग अवधि जानने के लिए टन भार और गंतव्य चुनें।',
    badgeText: 'BLR एयर · INNSA/INMAA सी',
    volumeLabel: 'ऑर्डर मात्रा',
    volumeUnit: 'MT',
    volumePresetsAria: 'त्वरित टन भार विकल्प',
    destinationLabel: 'शिपिंग गंतव्य',
    produceLabel: 'मौसमी उत्पाद श्रेणी',
    modeLabel: 'परिवहन मोड',
    seasonLabel: 'मौसम अवधि',
    modes: {
      auto: 'ऑटो',
      air: 'एयर ULD',
      sea: 'सी रीफ़र',
    },
    resolvedModeNames: {
      air: 'एयर फ़्रेट कोल्ड-चेन',
      sea: 'रीफ़र सी कंटेनर',
    },
    seasons: {
      steady: 'सामान्य',
      peak: 'पीक सीज़न',
      monsoon: 'मानसून',
    },
    destinations: {
      dubai: 'दुबई, UAE (DXB / जेबेल अली)',
      doha: 'दोहा, क़तर (DOH / हमद)',
      riyadh: 'सऊदी अरब (RUH / जेद्दा)',
      london: 'लंदन, UK (LHR / फेलिक्सस्टो)',
      rotterdam: 'रॉटरडैम, EU (AMS / RTM)',
      singapore: 'सिंगापुर (SIN / PSA)',
    },
    produce: {
      vegetables: {
        name: 'ताज़ा सब्ज़ियाँ',
        short: 'ताज़ा सब्ज़ी',
        detail: 'टमाटर, भिंडी, हरी मिर्च, शिमला मिर्च',
      },
      tropical: {
        name: 'आम व अनार',
        short: 'आम व अनार',
        detail: 'अल्फांसो आम, भगवा अनार',
      },
      orchard: {
        name: 'अंगूर व केला',
        short: 'अंगूर व केला',
        detail: 'बीजरहित अंगूर, कैवेंडिश केला',
      },
      roots: {
        name: 'जड़ व कंद सब्ज़ी',
        short: 'प्याज़-आलू',
        detail: 'लाल प्याज़, आलू, अदरक',
      },
    },
    resultLeadTimeLabel: 'अनुमानित कुल लीड टाइम',
    resultDaysUnit: 'दिन',
    resultArrivalPrefix: 'अनुमानित आगमन',
    resultLoadLabel: 'अनुमानित लोड इकाई',
    resultBookingLabel: 'प्री-बुकिंग व तापमान',
    resultBookAhead: (days) => `${days} दिन पहले बुक करें`,
    stageSourcing: 'कटाई व प्री-कूलिंग',
    stageCustoms: 'APEDA व कस्टम्स',
    stageTransit: 'कोल्ड-चेन ट्रांज़िट',
    originAir: 'BLR केम्पेगौड़ा कार्गो',
    viaPrefix: 'रूट',
    autoTag: 'अनुशंसित',
    airPalletUnit: (count) => `${count} PMC ULD पैलेट`,
    reeferUnit: (ft40, ft20) => {
      const parts: string[] = [];
      if (ft40 > 0) parts.push(`${ft40} × 40ft HC`);
      if (ft20 > 0) parts.push(`${ft20} × 20ft`);
      return parts.join(' + ') || '1 × 20ft रीफ़र';
    },
    shelfLifeWarning: (produce, maxDays) =>
      `ताज़गी चेतावनी: ${produce} के लिए समुद्री ट्रांज़िट ${maxDays} दिन की आदर्श सीमा से अधिक है। एयर कार्गो चुनें।`,
    highVolumeNotice: '40 MT से अधिक मात्रा के लिए चरणबद्ध डिस्पैच सर्वोत्तम ताज़गी देता है।',
    copyEstimate: 'सारांश कॉपी करें',
    copiedEstimate: 'कॉपी हो गया',
    requestQuote: 'निर्यात कोटेशन माँगें',
    footnote:
      'पैकहाउस ग्रेडिंग, प्री-कूलिंग, APEDA फाइटोसैनिटरी क्लीयरेंस और पोर्ट-टू-पोर्ट ट्रांज़िट का सांकेतिक अनुमान।',
    locale: 'hi-IN',
  },
  ar: {
    kicker: 'حاسبة لوجستيات التصدير',
    heading: 'تقدير مدة التسليم وحجم شحنات المنتجات الطازجة',
    subtitle:
      'أدخل حجم الطلب بالطن والوجهة الدولية لحساب مدة سلسلة التبريد التقديرية وعدد الحاويات ونافذة الحجز المسبق.',
    badgeText: 'شحن جوي BLR · بحري INNSA',
    volumeLabel: 'حجم الطلب',
    volumeUnit: 'MT',
    volumePresetsAria: 'اختصارات حجم الشحنة بالطن',
    destinationLabel: 'وجهة الشحن',
    produceLabel: 'فئة المنتج الموسمي',
    modeLabel: 'وسيلة الشحن',
    seasonLabel: 'الفترة الموسمية',
    modes: {
      auto: 'تلقائي',
      air: 'جوي ULD',
      sea: 'بحري مبرد',
    },
    resolvedModeNames: {
      air: 'شحن جوي مبرد',
      sea: 'حاوية بحرية مبردة',
    },
    seasons: {
      steady: 'مستقر',
      peak: 'ذروة الحصاد',
      monsoon: 'موسم الأمطار',
    },
    destinations: {
      dubai: 'دبي، الإمارات (DXB / جبل علي)',
      doha: 'الدوحة، قطر (DOH / حمد)',
      riyadh: 'السعودية (الرياض / جدة)',
      london: 'لندن، بريطانيا (LHR / فيليكسستو)',
      rotterdam: 'روتردام، أوروبا (AMS / RTM)',
      singapore: 'سنغافورة (SIN / PSA)',
    },
    produce: {
      vegetables: {
        name: 'خضروات متنوعة',
        short: 'خضروات طازجة',
        detail: 'طماطم، بامية، فلفل حار، فلفل رومي',
      },
      tropical: {
        name: 'المانجو والرمان',
        short: 'مانجو ورمان',
        detail: 'مانجو ألفونسو، رمان بهاجوا',
      },
      orchard: {
        name: 'العنب والموز',
        short: 'عنب وموز',
        detail: 'عنب بدون بذور، موز كافنديش',
      },
      roots: {
        name: 'الجذور والبصليات',
        short: 'جذور وبصل',
        detail: 'بصل أحمر، بطاطس، زنجبيل',
      },
    },
    resultLeadTimeLabel: 'المدة التقديرية حتى الميناء',
    resultDaysUnit: 'يوم',
    resultArrivalPrefix: 'الوصول المتوقع',
    resultLoadLabel: 'سعة الشحن المقدرة',
    resultBookingLabel: 'الحجز المسبق والتبريد',
    resultBookAhead: (days) => `احجز قبل ${days} يوماً`,
    stageSourcing: 'الحصاد والتبريد',
    stageCustoms: 'APEDA والجمارك',
    stageTransit: 'النقل المبرد',
    originAir: 'مطار بنغالورو للشحن BLR',
    viaPrefix: 'عبر',
    autoTag: 'موصى به',
    airPalletUnit: (count) => `${count} منصة جوية PMC ULD`,
    reeferUnit: (ft40, ft20) => {
      const parts: string[] = [];
      if (ft40 > 0) parts.push(`${ft40} × 40ft HC`);
      if (ft20 > 0) parts.push(`${ft20} × 20ft`);
      return parts.join(' + ') || '1 × 20ft مبردة';
    },
    shelfLifeWarning: (produce, maxDays) =>
      `تنبيه الصلاحية: مدة الشحن البحري تتجاوز الحد الأمثل (${maxDays} يوماً) لفئة ${produce}. يُنصح بالشحن الجوي.`,
    highVolumeNotice: 'يُنصح بتقسيم الشحنات فوق 40 طناً على دفعات متتالية للحفاظ على أعلى طزاجة.',
    copyEstimate: 'نسخ الملخص',
    copiedEstimate: 'تم النسخ',
    requestQuote: 'طلب عرض تصدير',
    footnote:
      'تقدير استرشادي بالأيام يشمل الفرز والتبريد المسبق وشهادات APEDA الصحية والنقل حتى ميناء الوصول.',
    locale: 'ar-AE',
  },
};

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export interface ExportLogisticsCalculatorProps {
  variant?: 'compact' | 'full';
  onRequestQuote?: () => void;
}

export function ExportLogisticsCalculator({
  variant = 'compact',
  onRequestQuote,
}: ExportLogisticsCalculatorProps) {
  const { language } = useLanguage();
  const copy = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';
  const isCompact = variant === 'compact';
  const uid = useId();

  const [volumeInput, setVolumeInput] = useState<string>('12');
  const [destinationId, setDestinationId] = useState<DestinationId>('dubai');
  const [produceType, setProduceType] = useState<ProduceType>('tropical');
  const [freightSelection, setFreightSelection] = useState<FreightSelection>('auto');
  const [season, setSeason] = useState<SeasonWindow>('peak');
  const [copied, setCopied] = useState<boolean>(false);

  const volumeMt = useMemo(() => {
    const parsed = Number.parseFloat(volumeInput);
    if (!Number.isFinite(parsed)) return 1;
    return Math.max(MIN_VOLUME_MT, Math.min(MAX_VOLUME_MT, parsed));
  }, [volumeInput]);

  const estimate = useMemo(() => {
    const dest = DESTINATIONS.find((d) => d.id === destinationId) ?? DESTINATIONS[0];
    const prod = PRODUCE_SPECS[produceType];

    const seaSafeForProduce = dest.seaTransit[1] <= prod.maxSafeSeaDays;
    const recommendedMode: ResolvedFreight =
      seaSafeForProduce && volumeMt >= prod.autoSeaThresholdMt ? 'sea' : 'air';
    const mode: ResolvedFreight =
      freightSelection === 'auto' ? recommendedMode : freightSelection;

    // 1. Harvest, grading, hydro/pre-cooling & packhouse stuffing days
    const baseSourcingMin =
      volumeMt <= 5 ? 1 : volumeMt <= 18 ? 1.5 : volumeMt <= 40 ? 2.5 : 3.5;
    const baseSourcingMax =
      volumeMt <= 5 ? 1.5 : volumeMt <= 18 ? 2.5 : volumeMt <= 40 ? 4 : 5.5;
    const seasonExtraMin = season === 'steady' ? 0 : season === 'peak' ? 0.5 : 1;
    const seasonExtraMax = season === 'steady' ? 0 : season === 'peak' ? 1.5 : 2;

    const sourcingMin = Math.max(1, Math.round(baseSourcingMin + prod.preCoolExtraDay + seasonExtraMin));
    const sourcingMax = Math.max(
      sourcingMin,
      Math.ceil(baseSourcingMax + prod.preCoolExtraDay + seasonExtraMax)
    );

    // 2. APEDA certification, residue test, phytosanitary & port customs
    const volumeCustomsExtra = volumeMt > 35 ? 1 : 0;
    const modeCustomsBase = mode === 'air' ? 0.5 : 1.5;
    const customsMin = Math.max(
      1,
      Math.round(modeCustomsBase + dest.extraCustomsDays * 0.5 + (volumeMt > 60 ? 0.5 : 0))
    );
    const customsMax = Math.max(
      customsMin,
      Math.ceil(modeCustomsBase + 0.5 + dest.extraCustomsDays + volumeCustomsExtra + (season === 'peak' ? 0.5 : 0))
    );

    // 3. Port-to-port cold-chain transit
    const transitMin = mode === 'air' ? dest.airTransit[0] : dest.seaTransit[0];
    const transitMax =
      (mode === 'air' ? dest.airTransit[1] : dest.seaTransit[1]) +
      (season === 'monsoon' && mode === 'sea' ? 2 : season === 'peak' && mode === 'sea' ? 1 : 0);

    const totalMin = sourcingMin + customsMin + transitMin;
    const totalMax = sourcingMax + customsMax + transitMax;

    // Proportional stage shares (based on midpoints) for the lightweight SVG bar
    const sMid = (sourcingMin + sourcingMax) / 2;
    const cMid = (customsMin + customsMax) / 2;
    const tMid = (transitMin + transitMax) / 2;
    const sumMid = Math.max(1, sMid + cMid + tMid);
    const pctSourcing = Math.max(10, (sMid / sumMid) * 100);
    const pctCustoms = Math.max(10, (cMid / sumMid) * 100);
    const pctTransit = Math.max(10, 100 - pctSourcing - pctCustoms);
    const norm = pctSourcing + pctCustoms + pctTransit;

    // Equipment / load sizing
    let airPallets = 0;
    let reefer40 = 0;
    let reefer20 = 0;
    if (mode === 'air') {
      airPallets = Math.max(1, Math.ceil(volumeMt / prod.mtPerAirPallet));
    } else {
      reefer40 = Math.floor(volumeMt / prod.mtPerReefer40);
      const remainder = volumeMt - reefer40 * prod.mtPerReefer40;
      if (remainder > 0.01) {
        if (remainder <= prod.mtPerReefer20) {
          reefer20 = 1;
        } else {
          reefer40 += 1;
        }
      }
      if (reefer40 === 0 && reefer20 === 0) reefer20 = 1;
    }

    // Recommended pre-booking lead days ahead of desired harvest start
    const preBookDays = Math.round(
      prod.baseLeadBookDays +
        (season === 'peak' ? 7 : season === 'monsoon' ? 4 : 0) +
        (volumeMt > 25 ? 5 : volumeMt > 12 ? 2 : 0) +
        (mode === 'sea' ? 4 : 0)
    );

    // Shelf-life warning when manual Sea Reefer exceeds delicate produce transit tolerance
    const showShelfLifeWarning = mode === 'sea' && transitMax > prod.maxSafeSeaDays;

    // Estimated arrival window from today
    const today = new Date();
    const fmt = new Intl.DateTimeFormat(copy.locale, { month: 'short', day: 'numeric' });
    const arrivalWindow = `${fmt.format(addDays(today, totalMin))} – ${fmt.format(
      addDays(today, totalMax)
    )}`;

    return {
      dest,
      prod,
      mode,
      isAutoMode: freightSelection === 'auto',
      sourcing: [sourcingMin, sourcingMax] as [number, number],
      customs: [customsMin, customsMax] as [number, number],
      transit: [transitMin, transitMax] as [number, number],
      totalMin,
      totalMax,
      barWidths: {
        sourcing: (pctSourcing / norm) * 100,
        customs: (pctCustoms / norm) * 100,
        transit: (pctTransit / norm) * 100,
      },
      airPallets,
      reefer40,
      reefer20,
      preBookDays,
      showShelfLifeWarning,
      showHighVolumeNotice: volumeMt > 40,
      arrivalWindow,
      originLabel: mode === 'air' ? copy.originAir : dest.seaOrigin,
      destPortLabel: mode === 'air' ? dest.airPort : dest.seaPort,
    };
  }, [copy.locale, copy.originAir, destinationId, freightSelection, produceType, season, volumeMt]);

  const handleVolumeTextChange = (raw: string) => {
    if (raw === '' || /^\d{0,3}(\.\d?)?$/.test(raw)) {
      setVolumeInput(raw);
    }
  };

  const handleVolumeBlur = () => {
    setVolumeInput(String(Number(volumeMt.toFixed(1))));
  };

  const handleCopySummary = async () => {
    const loadText =
      estimate.mode === 'air'
        ? copy.airPalletUnit(estimate.airPallets)
        : copy.reeferUnit(estimate.reefer40, estimate.reefer20);
    const lines = [
      `Mahi Group Exports — Indicative Lead-Time Estimate`,
      `Produce: ${copy.produce[produceType].name} (${estimate.prod.tempRange})`,
      `Volume: ${volumeMt} MT`,
      `Destination: ${copy.destinations[destinationId]}`,
      `Mode: ${copy.resolvedModeNames[estimate.mode]} (${estimate.originLabel} → ${estimate.destPortLabel})`,
      `Season: ${copy.seasons[season]}`,
      `Est. Lead Time: ${estimate.totalMin}–${estimate.totalMax} days (${estimate.arrivalWindow})`,
      `Equipment: ${loadText}`,
      `Pre-Book Window: ${copy.resultBookAhead(estimate.preBookDays)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const equipmentDisplay =
    estimate.mode === 'air'
      ? copy.airPalletUnit(estimate.airPallets)
      : copy.reeferUnit(estimate.reefer40, estimate.reefer20);

  const stageX1 = estimate.barWidths.sourcing;
  const stageX2 = estimate.barWidths.sourcing + estimate.barWidths.customs;

  return (
    <div
      id={`export-logistics-calculator-${variant}`}
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`print-avoid-break rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#13161B] space-y-4 ${
        isCompact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766]">
            <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </div>
          <h4
            className={`font-display font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight mt-0.5 text-balance ${
              isCompact ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
            }`}
          >
            {copy.heading}
          </h4>
          <p className="text-xs text-[#525866] dark:text-[#A5ACB8] mt-0.5 leading-relaxed max-w-2xl">
            {copy.subtitle}
          </p>
        </div>
        <span
          dir="ltr"
          className="font-mono text-[10px] text-[#525866] dark:text-[#9CA3AF] tabular-nums shrink-0"
        >
          {copy.badgeText}
        </span>
      </div>

      {/* Lightweight Inputs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 pt-3 border-t border-[#E6E5DE] dark:border-[#242830] print:hidden">
        {/* Volume (MT) Input + Slider + Presets */}
        <div className="md:col-span-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`${uid}-volume`}
              className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]"
            >
              {copy.volumeLabel}
            </label>
            <div
              dir="ltr"
              className="inline-flex items-center rounded-md border border-[#D9D8D0] dark:border-[#323842] bg-white dark:bg-[#161A20] focus-within:border-[#9A5B13] dark:focus-within:border-[#D69E56] overflow-hidden"
            >
              <input
                id={`${uid}-volume`}
                type="text"
                inputMode="decimal"
                value={volumeInput}
                onChange={(e) => handleVolumeTextChange(e.target.value)}
                onBlur={handleVolumeBlur}
                aria-label={`${copy.volumeLabel} (${copy.volumeUnit})`}
                className="w-16 px-2 py-1 text-right font-mono text-xs font-bold text-[#121417] dark:text-[#F7F7F4] bg-transparent tabular-nums focus:outline-none"
              />
              <span className="px-2 py-1 text-[10px] font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-[#F3F1EA] dark:bg-[#1E232B] border-l border-[#E6E5DE] dark:border-[#2A2F38]">
                {copy.volumeUnit}
              </span>
            </div>
          </div>

          <input
            type="range"
            min={1}
            max={MAX_VOLUME_MT}
            step={1}
            value={Math.round(volumeMt)}
            onChange={(e) => setVolumeInput(e.target.value)}
            aria-label={copy.volumeLabel}
            className="w-full h-1.5 rounded-sm bg-[#DFDDD5] dark:bg-[#2A2F38] accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer"
          />

          <div
            role="group"
            aria-label={copy.volumePresetsAria}
            className="flex flex-wrap items-center gap-1"
          >
            {VOLUME_PRESETS.map((preset) => {
              const active = Math.abs(volumeMt - preset) < 0.1;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setVolumeInput(String(preset))}
                  aria-pressed={active}
                  dir="ltr"
                  className={`px-2 py-0.5 min-h-[24px] rounded-xs border font-mono text-[10px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                      : 'bg-white dark:bg-[#161A20] text-[#525866] dark:text-[#A5ACB8] border-[#DFDDD5] dark:border-[#2C313A] hover:border-[#9A5B13]'
                  }`}
                >
                  {preset}t
                </button>
              );
            })}
          </div>
        </div>

        {/* Shipping Destination Select */}
        <div className="md:col-span-4 space-y-1.5">
          <label
            htmlFor={`${uid}-dest`}
            className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]"
          >
            {copy.destinationLabel}
          </label>
          <select
            id={`${uid}-dest`}
            value={destinationId}
            onChange={(e) => setDestinationId(e.target.value as DestinationId)}
            className="w-full min-h-[36px] px-2.5 py-1.5 rounded-md border border-[#D9D8D0] dark:border-[#323842] bg-white dark:bg-[#161A20] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13] cursor-pointer"
          >
            {DESTINATIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {copy.destinations[d.id]}
              </option>
            ))}
          </select>

          <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] font-mono text-[#525866] dark:text-[#9CA3AF]">
            <span>{copy.viaPrefix}:</span>
            <span dir="ltr" className="truncate font-semibold text-[#121417] dark:text-[#CBD1DB]">
              {estimate.originLabel.split(' ')[0]} → {estimate.destPortLabel}
            </span>
          </div>
        </div>

        {/* Produce Category Select */}
        <div className="md:col-span-3 space-y-1.5">
          <label
            htmlFor={`${uid}-produce`}
            className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]"
          >
            {copy.produceLabel}
          </label>
          <select
            id={`${uid}-produce`}
            value={produceType}
            onChange={(e) => setProduceType(e.target.value as ProduceType)}
            className="w-full min-h-[36px] px-2.5 py-1.5 rounded-md border border-[#D9D8D0] dark:border-[#323842] bg-white dark:bg-[#161A20] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13] cursor-pointer"
          >
            {(['tropical', 'orchard', 'vegetables', 'roots'] as ProduceType[]).map((key) => (
              <option key={key} value={key}>
                {copy.produce[key].name}
              </option>
            ))}
          </select>

          <p className="text-[10px] text-[#525866] dark:text-[#9CA3AF] truncate pt-0.5">
            {copy.produce[produceType].detail}
          </p>
        </div>
      </div>

      {/* Secondary Inline Mode + Season Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div className="flex items-center gap-2">
          <span className="text-[10.5px] font-medium text-[#525866] dark:text-[#A5ACB8] whitespace-nowrap">
            {copy.modeLabel}:
          </span>
          <div
            role="group"
            aria-label={copy.modeLabel}
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#DFDDD5] dark:border-[#2D323B]"
          >
            {(['auto', 'air', 'sea'] as FreightSelection[]).map((m) => {
              const active = freightSelection === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFreightSelection(m)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 px-2 py-1 min-h-[26px] rounded-xs text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#262B34] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                      : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {m === 'air' && (
                    <Plane className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  )}
                  {m === 'sea' && (
                    <Ship className="w-3 h-3 text-[#1D6B78] dark:text-[#5CC5D4]" aria-hidden="true" />
                  )}
                  <span>{copy.modes[m]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10.5px] font-medium text-[#525866] dark:text-[#A5ACB8] whitespace-nowrap">
            {copy.seasonLabel}:
          </span>
          <div
            role="group"
            aria-label={copy.seasonLabel}
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#DFDDD5] dark:border-[#2D323B]"
          >
            {(['steady', 'peak', 'monsoon'] as SeasonWindow[]).map((s) => {
              const active = season === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeason(s)}
                  aria-pressed={active}
                  className={`px-2 py-1 min-h-[26px] rounded-xs text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                      : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {copy.seasons[s]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Output Panel */}
      <div
        role="status"
        aria-live="polite"
        className="rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#121519] p-3.5 sm:p-4 space-y-3"
      >
        {/* 3-Column Tabular Estimate Strip */}
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <dt className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
              {copy.resultLeadTimeLabel}
            </dt>
            <dd
              dir="ltr"
              className="font-mono text-lg sm:text-xl font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums mt-0.5"
            >
              {estimate.totalMin}–{estimate.totalMax} {copy.resultDaysUnit}
            </dd>
            <dd className="text-[10.5px] text-[#525866] dark:text-[#A5ACB8] mt-0.5 tabular-nums">
              {copy.resultArrivalPrefix}: <span className="font-medium text-[#121417] dark:text-[#F7F7F4]">{estimate.arrivalWindow}</span>
            </dd>
          </div>

          <div className="sm:border-s sm:border-[#E6E5DE] dark:sm:border-[#242830] sm:ps-3">
            <dt className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] flex items-center gap-1.5">
              <span>{copy.resultLoadLabel}</span>
              {estimate.isAutoMode && (
                <span className="font-mono text-[9px] font-semibold uppercase text-[#9A5B13] dark:text-[#F2B766]">
                  · {copy.autoTag}
                </span>
              )}
            </dt>
            <dd
              dir="ltr"
              className="font-mono text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5 inline-flex items-center gap-1.5"
            >
              {estimate.mode === 'air' ? (
                <Plane className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              ) : (
                <Ship className="w-3.5 h-3.5 text-[#1D6B78] dark:text-[#5CC5D4] shrink-0" aria-hidden="true" />
              )}
              <span>{equipmentDisplay}</span>
            </dd>
            <dd className="text-[10.5px] text-[#525866] dark:text-[#A5ACB8] mt-0.5 truncate">
              {copy.resolvedModeNames[estimate.mode]} · <span dir="ltr" className="font-mono">{volumeMt} {copy.volumeUnit}</span>
            </dd>
          </div>

          <div className="sm:border-s sm:border-[#E6E5DE] dark:sm:border-[#242830] sm:ps-3">
            <dt className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
              {copy.resultBookingLabel}
            </dt>
            <dd className="font-mono text-sm sm:text-base font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums mt-0.5">
              {copy.resultBookAhead(estimate.preBookDays)}
            </dd>
            <dd className="text-[10.5px] text-[#525866] dark:text-[#A5ACB8] mt-0.5 inline-flex items-center gap-1">
              <Snowflake className="w-3 h-3 text-[#1D6B78] dark:text-[#5CC5D4] shrink-0" aria-hidden="true" />
              <span dir="ltr" className="font-mono font-medium text-[#121417] dark:text-[#CBD1DB]">
                {estimate.prod.tempRange}
              </span>
            </dd>
          </div>
        </dl>

        {/* Lightweight Proportional Lead-Time Breakdown Bar (SVG, zero inline CSS styles) */}
        <div className="pt-2.5 border-t border-[#E6E5DE] dark:border-[#242830] space-y-1.5">
          <div dir="ltr" className="w-full h-2.5 rounded-xs overflow-hidden bg-[#EBEAE4] dark:bg-[#1E232B]">
            <svg
              viewBox="0 0 100 10"
              preserveAspectRatio="none"
              className="w-full h-full block"
              aria-hidden="true"
            >
              <rect
                x={0}
                y={0}
                width={Math.max(0, estimate.barWidths.sourcing - 0.5)}
                height={10}
                className="fill-[#1E6B43] dark:fill-[#5BD68D] transition-all duration-300"
              />
              <rect
                x={stageX1}
                y={0}
                width={Math.max(0, estimate.barWidths.customs - 0.5)}
                height={10}
                className="fill-[#B46914] dark:fill-[#F2B766] transition-all duration-300"
              />
              <rect
                x={stageX2}
                y={0}
                width={Math.max(0, estimate.barWidths.transit)}
                height={10}
                className="fill-[#1D6B78] dark:fill-[#5CC5D4] transition-all duration-300"
              />
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 text-[#525866] dark:text-[#A5ACB8]">
              <span className="w-2 h-2 rounded-xs bg-[#1E6B43] dark:bg-[#5BD68D] shrink-0" aria-hidden="true" />
              <span>{copy.stageSourcing}:</span>
              <span dir="ltr" className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                {estimate.sourcing[0] === estimate.sourcing[1]
                  ? `${estimate.sourcing[0]}d`
                  : `${estimate.sourcing[0]}–${estimate.sourcing[1]}d`}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 text-[#525866] dark:text-[#A5ACB8]">
              <span className="w-2 h-2 rounded-xs bg-[#B46914] dark:bg-[#F2B766] shrink-0" aria-hidden="true" />
              <span>{copy.stageCustoms}:</span>
              <span dir="ltr" className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                {estimate.customs[0] === estimate.customs[1]
                  ? `${estimate.customs[0]}d`
                  : `${estimate.customs[0]}–${estimate.customs[1]}d`}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 text-[#525866] dark:text-[#A5ACB8]">
              <span className="w-2 h-2 rounded-xs bg-[#1D6B78] dark:bg-[#5CC5D4] shrink-0" aria-hidden="true" />
              <span>{copy.stageTransit}:</span>
              <span dir="ltr" className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                {estimate.transit[0] === estimate.transit[1]
                  ? `${estimate.transit[0]}d`
                  : `${estimate.transit[0]}–${estimate.transit[1]}d`}
              </span>
            </span>
          </div>
        </div>

        {/* Conditional Shelf-Life or High-Volume Advisory */}
        {(estimate.showShelfLifeWarning || estimate.showHighVolumeNotice) && (
          <div className="pt-2 border-t border-[#E6E5DE] dark:border-[#242830] space-y-1">
            {estimate.showShelfLifeWarning && (
              <p className="flex items-start gap-1.5 text-[10.5px] font-medium text-[#9A5B13] dark:text-[#F2B766] leading-snug">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {copy.shelfLifeWarning(
                    copy.produce[produceType].name,
                    estimate.prod.maxSafeSeaDays
                  )}
                </span>
              </p>
            )}
            {estimate.showHighVolumeNotice && (
              <p className="text-[10.5px] text-[#525866] dark:text-[#A5ACB8] leading-snug">
                · {copy.highVolumeNotice}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footnote & Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <p className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] leading-relaxed max-w-xl">
          {copy.footnote}
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-md border border-[#D9D8D0] dark:border-[#323740] bg-white dark:bg-[#181C22] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" aria-hidden="true" />
                <span className="text-[#1E6B43] dark:text-[#5BD68D]">{copy.copiedEstimate}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>{copy.copyEstimate}</span>
              </>
            )}
          </button>
          {onRequestQuote && (
            <button
              type="button"
              onClick={onRequestQuote}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[32px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <span>{copy.requestQuote}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
