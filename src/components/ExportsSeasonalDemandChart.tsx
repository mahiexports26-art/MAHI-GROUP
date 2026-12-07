import { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useReducedMotion } from 'motion/react';
import { ArrowUpRight, CalendarRange, Grid3x3, TrendingUp } from 'lucide-react';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';

type ForecastView = 'curve' | 'calendar';
type ExportCorridor = 'all' | 'dubai' | 'uk-eu' | 'gcc-asia';
type ProduceKey = 'tropical' | 'orchard' | 'vegetables' | 'roots';
type ProduceFilter = 'all' | ProduceKey;
type BookingTier = 'peak' | 'high' | 'steady' | 'tight';

const PRODUCE_KEYS: ProduceKey[] = ['tropical', 'orchard', 'vegetables', 'roots'];
const CORRIDOR_KEYS: ExportCorridor[] = ['all', 'dubai', 'uk-eu', 'gcc-asia'];

interface BaseMonthProjection {
  monthIndex: number; // 0..11 (Jan..Dec 2027)
  tropicalMt: number; // Alphonso Mangoes & Bhagwa Pomegranates
  orchardMt: number; // Seedless Grapes, Cavendish Bananas & Pineapples
  vegetablesMt: number; // Tomatoes, Bell Peppers, Okra, G4 Chilies, French Beans
  rootsMt: number; // Red Onions, Potatoes, Carrots, Ginger
  uncertaintyPct: number; // Forecast +/- confidence band ratio
  milestoneKey?: 'grapePeak' | 'ramadanPrep' | 'mangoOpen' | 'mangoPeak' | 'monsoonTight' | 'festiveSurge' | 'winterDeficit';
}

/**
 * Forward 12-month fresh produce demand projections (Jan–Dec 2027, metric tonnes)
 * grounded in Indian APEDA harvest calendars & Najmat Group LLC (Dubai) trade lanes.
 */
const BASE_PROJECTIONS_2027: BaseMonthProjection[] = [
  { monthIndex: 0, tropicalMt: 38, orchardMt: 82, vegetablesMt: 96, rootsMt: 94, uncertaintyPct: 0.08, milestoneKey: 'winterDeficit' },
  { monthIndex: 1, tropicalMt: 44, orchardMt: 108, vegetablesMt: 104, rootsMt: 90, uncertaintyPct: 0.09, milestoneKey: 'ramadanPrep' },
  { monthIndex: 2, tropicalMt: 78, orchardMt: 124, vegetablesMt: 112, rootsMt: 84, uncertaintyPct: 0.1, milestoneKey: 'grapePeak' },
  { monthIndex: 3, tropicalMt: 136, orchardMt: 102, vegetablesMt: 104, rootsMt: 76, uncertaintyPct: 0.12, milestoneKey: 'mangoOpen' },
  { monthIndex: 4, tropicalMt: 168, orchardMt: 74, vegetablesMt: 98, rootsMt: 72, uncertaintyPct: 0.13, milestoneKey: 'mangoPeak' },
  { monthIndex: 5, tropicalMt: 128, orchardMt: 62, vegetablesMt: 90, rootsMt: 68, uncertaintyPct: 0.12 },
  { monthIndex: 6, tropicalMt: 64, orchardMt: 56, vegetablesMt: 82, rootsMt: 60, uncertaintyPct: 0.13, milestoneKey: 'monsoonTight' },
  { monthIndex: 7, tropicalMt: 58, orchardMt: 60, vegetablesMt: 86, rootsMt: 64, uncertaintyPct: 0.13, milestoneKey: 'monsoonTight' },
  { monthIndex: 8, tropicalMt: 82, orchardMt: 68, vegetablesMt: 96, rootsMt: 78, uncertaintyPct: 0.11 },
  { monthIndex: 9, tropicalMt: 98, orchardMt: 76, vegetablesMt: 108, rootsMt: 92, uncertaintyPct: 0.11, milestoneKey: 'festiveSurge' },
  { monthIndex: 10, tropicalMt: 92, orchardMt: 84, vegetablesMt: 118, rootsMt: 102, uncertaintyPct: 0.12, milestoneKey: 'festiveSurge' },
  { monthIndex: 11, tropicalMt: 76, orchardMt: 92, vegetablesMt: 114, rootsMt: 106, uncertaintyPct: 0.12, milestoneKey: 'winterDeficit' },
];

interface CorridorProfile {
  share: number;
  yoyGrowthPct: number;
  categoryBias: Record<ProduceKey, number>;
  monthMultipliers: number[]; // subtle regional seasonality adjustments (len 12)
}

const CORRIDOR_PROFILES: Record<ExportCorridor, CorridorProfile> = {
  all: {
    share: 1,
    yoyGrowthPct: 14.6,
    categoryBias: { tropical: 1, orchard: 1, vegetables: 1, roots: 1 },
    monthMultipliers: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  dubai: {
    share: 0.46,
    yoyGrowthPct: 16.4,
    categoryBias: { tropical: 1.08, orchard: 0.96, vegetables: 1.06, roots: 0.92 },
    monthMultipliers: [1.04, 1.12, 1.1, 1.04, 1.02, 0.92, 0.86, 0.88, 0.96, 1.06, 1.1, 1.08],
  },
  'uk-eu': {
    share: 0.31,
    yoyGrowthPct: 13.8,
    categoryBias: { tropical: 1.12, orchard: 1.16, vegetables: 0.94, roots: 0.8 },
    monthMultipliers: [1.08, 1.06, 1.08, 1.12, 1.14, 1.04, 0.84, 0.82, 0.9, 0.98, 1.04, 1.08],
  },
  'gcc-asia': {
    share: 0.23,
    yoyGrowthPct: 12.1,
    categoryBias: { tropical: 0.82, orchard: 0.88, vegetables: 1.02, roots: 1.32 },
    monthMultipliers: [0.96, 0.98, 0.96, 0.94, 0.96, 0.98, 1.04, 1.06, 1.06, 1.08, 1.06, 1.02],
  },
};

interface ProduceMeta {
  tempSpec: string;
  freightCode: 'air' | 'reefer' | 'hybrid';
  leadDaysPeak: string;
  leadDaysNormal: string;
  colorLight: string;
  colorDark: string;
}

const PRODUCE_META: Record<ProduceKey, ProduceMeta> = {
  tropical: {
    tempSpec: '8°C–12°C',
    freightCode: 'air',
    leadDaysPeak: '21–30d',
    leadDaysNormal: '10–14d',
    colorLight: '#B46914',
    colorDark: '#F2B766',
  },
  orchard: {
    tempSpec: '0°C–2°C / 13°C',
    freightCode: 'hybrid',
    leadDaysPeak: '18–25d',
    leadDaysNormal: '10–14d',
    colorLight: '#1E6B43',
    colorDark: '#5BD68D',
  },
  vegetables: {
    tempSpec: '4°C–8°C',
    freightCode: 'air',
    leadDaysPeak: '7–12d',
    leadDaysNormal: '4–7d',
    colorLight: '#1D6B78',
    colorDark: '#5CC5D4',
  },
  roots: {
    tempSpec: '2°C–6°C',
    freightCode: 'reefer',
    leadDaysPeak: '14–21d',
    leadDaysNormal: '10–14d',
    colorLight: '#8C4930',
    colorDark: '#E1997C',
  },
};

interface ComputedMonth {
  monthIndex: number;
  values: Record<ProduceKey, number>;
  totalMt: number;
  lowMt: number;
  highMt: number;
  selectedMt: number;
  selectedLowMt: number;
  selectedHighMt: number;
  uncertaintyPct: number;
  milestoneKey?: BaseMonthProjection['milestoneKey'];
}

interface HeatmapCell {
  produce: ProduceKey;
  monthIndex: number;
  mt: number;
  indexScore: number; // 0..100 relative to that produce's annual peak
  tier: BookingTier;
  preBookMonthIndex: number;
}

interface CopyBundle {
  kicker: string;
  heading: string;
  subtitle: string;
  horizonBadge: string;
  viewCurve: string;
  viewCalendar: string;
  viewGroupAria: string;
  corridorGroupAria: string;
  produceGroupAria: string;
  corridors: Record<ExportCorridor, string>;
  allProduceLabel: string;
  produce: Record<ProduceKey, { label: string; shortLabel: string; items: string }>;
  shortMonths: string[];
  fullMonths: string[];
  unitMt: string;
  kpiTotalLabel: string;
  kpiTotalSub: (yoy: string) => string;
  kpiPeakLabel: string;
  kpiPeakSub: (driver: string) => string;
  kpiBookingLabel: string;
  kpiBookingValue: (month: string, lead: string) => string;
  kpiBookingSub: string;
  legendBand: string;
  legendPeakWindow: string;
  legendTotalLine: string;
  peakAnnotation: (month: string, mt: number) => string;
  hintCurve: string;
  hintCalendar: string;
  readoutRange: string;
  readoutTotal: string;
  readoutShare: string;
  readoutPreBook: string;
  readoutLead: string;
  readoutTemp: string;
  readoutDemandIndex: string;
  freightLabels: Record<ProduceMeta['freightCode'], string>;
  tierLabels: Record<BookingTier, string>;
  milestones: Record<NonNullable<BaseMonthProjection['milestoneKey']>, string>;
  matrixScaleLow: string;
  matrixScalePeak: string;
  methodology: string;
  planOrderCta: string;
  ariaCurve: string;
  ariaCalendar: string;
}

const COPY: Record<Language, CopyBundle> = {
  en: {
    kicker: 'Seasonal Demand Projection · D3 Forecast',
    heading: '2027 Fresh Produce Demand & Order Planning',
    subtitle:
      'Projected monthly tonnage (MT), forecast variance bands, and optimal pre-booking windows across key export corridors.',
    horizonBadge: 'FY 2027 · MT Forecast',
    viewCurve: 'Demand Forecast',
    viewCalendar: 'Order Matrix',
    viewGroupAria: 'Seasonal demand chart view',
    corridorGroupAria: 'Select destination trade corridor',
    produceGroupAria: 'Filter fresh produce category',
    corridors: {
      all: 'All Corridors',
      dubai: 'Dubai · UAE',
      'uk-eu': 'UK · Europe',
      'gcc-asia': 'GCC · Asia',
    },
    allProduceLabel: 'All Produce',
    produce: {
      tropical: {
        label: 'Mangoes & Pomegranates',
        shortLabel: 'Mangoes & Pom.',
        items: 'Alphonso Mangoes, Bhagwa Pomegranates',
      },
      orchard: {
        label: 'Grapes & Bananas',
        shortLabel: 'Grapes & Ban.',
        items: 'Seedless Grapes, Cavendish Bananas, Pineapples',
      },
      vegetables: {
        label: 'Assorted Vegetables',
        shortLabel: 'Fresh Veg.',
        items: 'Tomatoes, Capsicums, Okra, G4 Chilies, Beans',
      },
      roots: {
        label: 'Roots & Bulbs',
        shortLabel: 'Roots & Bulbs',
        items: 'Red Onions, Potatoes, Carrots, Ginger',
      },
    },
    shortMonths: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    fullMonths: [
      'Jan 2027',
      'Feb 2027',
      'Mar 2027',
      'Apr 2027',
      'May 2027',
      'Jun 2027',
      'Jul 2027',
      'Aug 2027',
      'Sep 2027',
      'Oct 2027',
      'Nov 2027',
      'Dec 2027',
    ],
    unitMt: 'MT',
    kpiTotalLabel: 'Projected 12-Mo Demand',
    kpiTotalSub: (yoy) => `+${yoy}% YoY forecast · APEDA lanes`,
    kpiPeakLabel: 'Peak Demand Month',
    kpiPeakSub: (driver) => `Led by ${driver}`,
    kpiBookingLabel: 'Optimal Pre-Book Window',
    kpiBookingValue: (month, lead) => `${month} · ${lead}`,
    kpiBookingSub: 'Lock air ULD & reefer capacity ahead of peak',
    legendBand: 'Forecast Range (±%)',
    legendPeakWindow: 'Peak Harvest Window',
    legendTotalLine: 'Total Projected MT',
    peakAnnotation: (month, mt) => `Peak · ${month} (${mt} MT)`,
    hintCurve: 'Hover or press left/right arrow keys across 2027 months to inspect projections.',
    hintCalendar: 'Hover or use arrow keys across the matrix to inspect harvest tiers & booking lead times.',
    readoutRange: 'Range',
    readoutTotal: 'Total',
    readoutShare: 'Share',
    readoutPreBook: 'Book by',
    readoutLead: 'Lead',
    readoutTemp: 'Cold chain',
    readoutDemandIndex: 'Index',
    freightLabels: {
      air: 'Air Cargo ULD',
      reefer: 'Sea Reefer 20/40ft',
      hybrid: 'Reefer Sea + Air',
    },
    tierLabels: {
      peak: 'Peak Surge · Lock Early',
      high: 'High Harvest',
      steady: 'Steady Supply',
      tight: 'Tight / Monsoon Window',
    },
    milestones: {
      winterDeficit: 'Winter EU/GCC import demand surge',
      ramadanPrep: 'Ramadan & Eid wholesale stocking window',
      grapePeak: 'Peak seedless grape harvest & reefer dispatch',
      mangoOpen: 'Alphonso mango air-freight window opens',
      mangoPeak: 'Peak Alphonso mango export surge',
      monsoonTight: 'Monsoon supply dip — book fixed contracts early',
      festiveSurge: 'Q4 festive retail & pomegranate peak',
    },
    matrixScaleLow: 'Tight / Off-Peak',
    matrixScalePeak: 'Peak Surge',
    methodology:
      'Indicative 2027 seasonal forecast modeled on APEDA harvest cycles, historical Bengaluru air-cargo & port dispatch pacing, and destination hospitality/retail peaks.',
    planOrderCta: 'Plan Seasonal Order',
    ariaCurve:
      'D3 multi-series seasonal demand forecast chart projecting 2027 monthly fresh produce tonnage in metric tonnes with variance bands',
    ariaCalendar:
      'D3 seasonal order planning matrix showing monthly fresh produce demand intensity and pre-booking windows across 2027',
  },
  hi: {
    kicker: 'मौसमी मांग पूर्वानुमान · D3 मॉडल',
    heading: '2027 ताज़ा उत्पाद मांग और ऑर्डर योजना',
    subtitle:
      'प्रमुख निर्यात कॉरिडोर में अनुमानित मासिक टन भार (MT), पूर्वानुमान रेंज और प्री-बुकिंग विंडो।',
    horizonBadge: 'FY 2027 · MT पूर्वानुमान',
    viewCurve: 'मांग पूर्वानुमान',
    viewCalendar: 'ऑर्डर मैट्रिक्स',
    viewGroupAria: 'मौसमी मांग चार्ट दृश्य',
    corridorGroupAria: 'गंतव्य व्यापार कॉरिडोर चुनें',
    produceGroupAria: 'ताज़ा उत्पाद श्रेणी चुनें',
    corridors: {
      all: 'सभी कॉरिडोर',
      dubai: 'दुबई · UAE',
      'uk-eu': 'UK · यूरोप',
      'gcc-asia': 'GCC · एशिया',
    },
    allProduceLabel: 'सभी उत्पाद',
    produce: {
      tropical: {
        label: 'आम व अनार',
        shortLabel: 'आम व अनार',
        items: 'अल्फांसो आम, भगवा अनार',
      },
      orchard: {
        label: 'अंगूर व केला',
        shortLabel: 'अंगूर व केला',
        items: 'बीजरहित अंगूर, कैवेंडिश केला, अनानास',
      },
      vegetables: {
        label: 'ताज़ा सब्ज़ियाँ',
        shortLabel: 'ताज़ा सब्ज़ी',
        items: 'टमाटर, शिमला मिर्च, भिंडी, हरी मिर्च, बीन्स',
      },
      roots: {
        label: 'जड़ व कंद सब्ज़ी',
        shortLabel: 'प्याज़-आलू',
        items: 'लाल प्याज़, आलू, गाजर, अदरक',
      },
    },
    shortMonths: ['जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
    fullMonths: [
      'जनवरी 2027',
      'फ़रवरी 2027',
      'मार्च 2027',
      'अप्रैल 2027',
      'मई 2027',
      'जून 2027',
      'जुलाई 2027',
      'अगस्त 2027',
      'सितंबर 2027',
      'अक्टूबर 2027',
      'नवंबर 2027',
      'दिसंबर 2027',
    ],
    unitMt: 'MT',
    kpiTotalLabel: 'अनुमानित 12-माह मांग',
    kpiTotalSub: (yoy) => `+${yoy}% वार्षिक वृद्धि अनुमान`,
    kpiPeakLabel: 'शीर्ष मांग महीना',
    kpiPeakSub: (driver) => `प्रमुख श्रेणी: ${driver}`,
    kpiBookingLabel: 'सर्वोत्तम प्री-बुक समय',
    kpiBookingValue: (month, lead) => `${month} · ${lead}`,
    kpiBookingSub: 'पीक से पहले एयर ULD व रीफ़र स्लॉट सुरक्षित करें',
    legendBand: 'पूर्वानुमान सीमा (±%)',
    legendPeakWindow: 'पीक फसल अवधि',
    legendTotalLine: 'कुल अनुमानित MT',
    peakAnnotation: (month, mt) => `शीर्ष · ${month} (${mt} MT)`,
    hintCurve: 'मासिक पूर्वानुमान देखने के लिए चार्ट पर होवर करें या एरो कुंजी दबाएँ।',
    hintCalendar: 'फसल स्तर और बुकिंग लीड टाइम देखने के लिए मैट्रिक्स पर होवर करें।',
    readoutRange: 'सीमा',
    readoutTotal: 'कुल',
    readoutShare: 'हिस्सा',
    readoutPreBook: 'बुक करें',
    readoutLead: 'लीड टाइम',
    readoutTemp: 'कोल्ड चेन',
    readoutDemandIndex: 'सूचकांक',
    freightLabels: {
      air: 'एयर कार्गो ULD',
      reefer: 'सी रीफ़र 20/40ft',
      hybrid: 'सी रीफ़र + एयर',
    },
    tierLabels: {
      peak: 'शीर्ष मांग · अग्रिम बुकिंग',
      high: 'उच्च आवक',
      steady: 'स्थिर आपूर्ति',
      tight: 'मानसून / सीमित आवक',
    },
    milestones: {
      winterDeficit: 'सर्दियों में EU/GCC आयात मांग वृद्धि',
      ramadanPrep: 'रमज़ान व ईद थोक स्टॉकिंग विंडो',
      grapePeak: 'बीजरहित अंगूर की शीर्ष फसल',
      mangoOpen: 'अल्फांसो आम एयर-फ़्रेट सीज़न प्रारंभ',
      mangoPeak: 'अल्फांसो आम निर्यात की चरम मांग',
      monsoonTight: 'मानसून आपूर्ति दबाव — पहले अनुबंध लॉक करें',
      festiveSurge: 'Q4 त्योहारी रिटेल व अनार मांग चरम',
    },
    matrixScaleLow: 'सीमित / ऑफ-पीक',
    matrixScalePeak: 'शीर्ष मांग',
    methodology:
      'APEDA फसल चक्र, ऐतिहासिक बेंगलुरु एयर-कार्गो व पोर्ट डिस्पैच और विदेशी बाज़ार की मौसमी मांग पर आधारित 2027 का सांकेतिक पूर्वानुमान।',
    planOrderCta: 'मौसमी ऑर्डर प्लान करें',
    ariaCurve: '2027 में ताज़ा उत्पादों की मासिक मांग दर्शाने वाला D3 पूर्वानुमान चार्ट',
    ariaCalendar: '2027 में मौसमी ऑर्डर योजना और प्री-बुकिंग विंडो दर्शाने वाला D3 मैट्रिक्स',
  },
  ar: {
    kicker: 'توقعات الطلب الموسمي · نموذج D3',
    heading: 'تخطيط طلبات المنتجات الطازجة لعام 2027',
    subtitle:
      'الأحجام الشهرية المتوقعة (طن متري) ونطاقات التباين وأفضل نوافذ الحجز المسبق عبر الممرات الدولية.',
    horizonBadge: '2027 · توقعات الطن',
    viewCurve: 'منحنى التوقعات',
    viewCalendar: 'مصفوفة الطلب',
    viewGroupAria: 'عرض مخطط الطلب الموسمي',
    corridorGroupAria: 'اختر الممر التجاري المستهدف',
    produceGroupAria: 'تصفية فئة المنتجات الطازجة',
    corridors: {
      all: 'جميع الممرات',
      dubai: 'دبي · الإمارات',
      'uk-eu': 'بريطانيا · أوروبا',
      'gcc-asia': 'الخليج · آسيا',
    },
    allProduceLabel: 'جميع المنتجات',
    produce: {
      tropical: {
        label: 'المانجو والرمان',
        shortLabel: 'مانجو ورمان',
        items: 'مانجو ألفونسو، رمان بهاجوا',
      },
      orchard: {
        label: 'العنب والموز',
        shortLabel: 'عنب وموز',
        items: 'عنب بدون بذور، موز كافنديش، أناناس',
      },
      vegetables: {
        label: 'خضروات متنوعة',
        shortLabel: 'خضروات طازجة',
        items: 'طماطم، فلفل رومي، بامية، فلفل حار، فاصوليا',
      },
      roots: {
        label: 'الجذور والبصليات',
        shortLabel: 'جذور وبصل',
        items: 'بصل أحمر، بطاطس، جزر، زنجبيل',
      },
    },
    shortMonths: ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'],
    fullMonths: [
      'يناير 2027',
      'فبراير 2027',
      'مارس 2027',
      'أبريل 2027',
      'مايو 2027',
      'يونيو 2027',
      'يوليو 2027',
      'أغسطس 2027',
      'سبتمبر 2027',
      'أكتوبر 2027',
      'نوفمبر 2027',
      'ديسمبر 2027',
    ],
    unitMt: 'MT',
    kpiTotalLabel: 'الطلب المتوقع (12 شهراً)',
    kpiTotalSub: (yoy) => `+${yoy}% نمو سنوي متوقع`,
    kpiPeakLabel: 'شهر الذروة المتوقع',
    kpiPeakSub: (driver) => `بقيادة ${driver}`,
    kpiBookingLabel: 'أفضل نافذة حجز مسبق',
    kpiBookingValue: (month, lead) => `${month} · ${lead}`,
    kpiBookingSub: 'احجز سعة الشحن الجوي والمبرد قبل الذروة',
    legendBand: 'نطاق التوقع (±%)',
    legendPeakWindow: 'موسم الذروة',
    legendTotalLine: 'الإجمالي المتوقع (طن)',
    peakAnnotation: (month, mt) => `الذروة · ${month} (${mt} MT)`,
    hintCurve: 'مرّر المؤشر أو استخدم الأسهم لاستعراض توقعات كل شهر لعام 2027.',
    hintCalendar: 'مرّر المؤشر أو استخدم الأسهم لاستعراض مستويات الحصاد ومهل الحجز.',
    readoutRange: 'النطاق',
    readoutTotal: 'الإجمالي',
    readoutShare: 'الحصة',
    readoutPreBook: 'احجز قبل',
    readoutLead: 'المهلة',
    readoutTemp: 'التبريد',
    readoutDemandIndex: 'المؤشر',
    freightLabels: {
      air: 'شحن جوي ULD',
      reefer: 'حاوية بحرية مبردة',
      hybrid: 'بحري مبرد + جوي',
    },
    tierLabels: {
      peak: 'ذروة الطلب · حجز مبكر',
      high: 'موسم حصاد مرتفع',
      steady: 'توريد مستقر',
      tight: 'نافذة موسمية محدودة',
    },
    milestones: {
      winterDeficit: 'ارتفاع طلب الاستيراد الشتوي في أوروبا والخليج',
      ramadanPrep: 'نافذة تجهيز مخزون رمضان والعيد بالجملة',
      grapePeak: 'ذروة حصاد العنب بدون بذور والشحن المبرد',
      mangoOpen: 'انطلاق موسم الشحن الجوي لمانجو ألفونسو',
      mangoPeak: 'ذروة الطلب العالمي على مانجو ألفونسو',
      monsoonTight: 'انخفاض المعروض الموسمي — يُنصح بالحجز المبكر',
      festiveSurge: 'ذروة مبيعات الربع الرابع وموسم الرمان',
    },
    matrixScaleLow: 'محدود / خارج الذروة',
    matrixScalePeak: 'ذروة الطلب',
    methodology:
      'توقعات موسمية استرشادية لعام 2027 مبنية على مواسم حصاد APEDA ووتيرة الشحن الجوي والبحري من الهند ومواسم الطلب في دبي وأوروبا.',
    planOrderCta: 'خطّط لطلبك الموسمي',
    ariaCurve: 'مخطط D3 لتوقعات الطلب الشهري على المنتجات الطازجة لعام 2027 بالطن المتري',
    ariaCalendar: 'مصفوفة D3 لتخطيط الطلبات الموسمية ونوافذ الحجز المسبق لعام 2027',
  },
};

function classifyTier(indexScore: number): BookingTier {
  if (indexScore >= 84) return 'peak';
  if (indexScore >= 66) return 'high';
  if (indexScore >= 46) return 'steady';
  return 'tight';
}

export interface ExportsSeasonalDemandChartProps {
  variant?: 'compact' | 'full';
  onPlanOrder?: () => void;
}

export function ExportsSeasonalDemandChart({
  variant = 'compact',
  onPlanOrder,
}: ExportsSeasonalDemandChartProps) {
  const { language } = useLanguage();
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const isRtl = language === 'ar';
  const copy = COPY[language] ?? COPY.en;
  const isCompact = variant === 'compact';

  const [view, setView] = useState<ForecastView>('curve');
  const [corridor, setCorridor] = useState<ExportCorridor>('all');
  const [produceFilter, setProduceFilter] = useState<ProduceFilter>('all');
  const [containerWidth, setContainerWidth] = useState<number>(580);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ produce: ProduceKey; monthIndex: number } | null>(
    null
  );

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const syncCurveHoverRef = useRef<((monthIdx: number | null) => void) | null>(null);

  // Compute corridor-adjusted 2027 demand model
  const model = useMemo(() => {
    const profile = CORRIDOR_PROFILES[corridor];

    const months: ComputedMonth[] = BASE_PROJECTIONS_2027.map((row) => {
      const mFactor = profile.monthMultipliers[row.monthIndex] ?? 1;
      const tropical = Math.max(
        4,
        Math.round(row.tropicalMt * profile.share * profile.categoryBias.tropical * mFactor)
      );
      const orchard = Math.max(
        4,
        Math.round(row.orchardMt * profile.share * profile.categoryBias.orchard * mFactor)
      );
      const vegetables = Math.max(
        6,
        Math.round(row.vegetablesMt * profile.share * profile.categoryBias.vegetables * mFactor)
      );
      const roots = Math.max(
        6,
        Math.round(row.rootsMt * profile.share * profile.categoryBias.roots * mFactor)
      );

      const values: Record<ProduceKey, number> = {
        tropical,
        orchard,
        vegetables,
        roots,
      };
      const totalMt = tropical + orchard + vegetables + roots;
      const lowMt = Math.round(totalMt * (1 - row.uncertaintyPct));
      const highMt = Math.round(totalMt * (1 + row.uncertaintyPct));

      const selectedMt = produceFilter === 'all' ? totalMt : values[produceFilter];
      const selectedLowMt = Math.round(selectedMt * (1 - row.uncertaintyPct));
      const selectedHighMt = Math.round(selectedMt * (1 + row.uncertaintyPct));

      return {
        monthIndex: row.monthIndex,
        values,
        totalMt,
        lowMt,
        highMt,
        selectedMt,
        selectedLowMt,
        selectedHighMt,
        uncertaintyPct: row.uncertaintyPct,
        milestoneKey: row.milestoneKey,
      };
    });

    const totalAnnualMt = months.reduce((sum, m) => sum + m.selectedMt, 0);

    let peakMonth = months[0];
    for (const m of months) {
      if (m.selectedMt > peakMonth.selectedMt) {
        peakMonth = m;
      }
    }

    // Dominant produce category inside the peak month
    let peakDriver: ProduceKey = produceFilter === 'all' ? 'tropical' : produceFilter;
    if (produceFilter === 'all') {
      let bestVal = -1;
      for (const key of PRODUCE_KEYS) {
        if (peakMonth.values[key] > bestVal) {
          bestVal = peakMonth.values[key];
          peakDriver = key;
        }
      }
    }

    // Peak window (contiguous high-demand band >= 88% of peak month)
    const peakThreshold = peakMonth.selectedMt * 0.88;
    let peakStartIdx = peakMonth.monthIndex;
    let peakEndIdx = peakMonth.monthIndex;
    while (peakStartIdx > 0 && months[peakStartIdx - 1].selectedMt >= peakThreshold) {
      peakStartIdx -= 1;
    }
    while (peakEndIdx < 11 && months[peakEndIdx + 1].selectedMt >= peakThreshold) {
      peakEndIdx += 1;
    }

    const preBookMonthIdx = (peakStartIdx + 11) % 12;

    // Matrix heatmap cells normalized per commodity so buyers see each produce's true harvest peak
    const cells: HeatmapCell[] = [];
    for (const key of PRODUCE_KEYS) {
      const maxForProduce = Math.max(...months.map((m) => m.values[key]), 1);
      for (const m of months) {
        const mt = m.values[key];
        const indexScore = Math.round((mt / maxForProduce) * 100);
        cells.push({
          produce: key,
          monthIndex: m.monthIndex,
          mt,
          indexScore,
          tier: classifyTier(indexScore),
          preBookMonthIndex: (m.monthIndex + 11) % 12,
        });
      }
    }

    return {
      months,
      cells,
      totalAnnualMt,
      peakMonth,
      peakDriver,
      peakStartIdx,
      peakEndIdx,
      preBookMonthIdx,
      yoyGrowthPct: profile.yoyGrowthPct,
    };
  }, [corridor, produceFilter]);

  // Responsive SVG width observer
  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) return;

    const updateWidth = () => {
      const next = Math.max(280, Math.floor(node.getBoundingClientRect().width));
      setContainerWidth(next);
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Reset hover pointers when switching view mode
  useEffect(() => {
    setHoveredMonth(null);
    setHoveredCell(null);
  }, [view]);

  const chartHeight =
    view === 'curve'
      ? isCompact
        ? containerWidth < 460
          ? 218
          : 248
        : containerWidth < 460
          ? 246
          : 296
      : containerWidth < 460
        ? 212
        : isCompact
          ? 224
          : 252;

  // Render D3 visualization inside SVG
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const width = containerWidth;
    const height = chartHeight;
    const isNarrow = width < 460;

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', width)
      .attr('height', height);

    const palette = isDark
      ? {
          grid: '#252A33',
          axis: '#343B46',
          axisText: '#9CA3AF',
          labelStrong: '#F7F7F4',
          totalStroke: '#F7F7F4',
          bandFill: '#D69E56',
          bandOpacity: 0.16,
          peakFill: 'rgba(242, 183, 102, 0.085)',
          peakStroke: 'rgba(242, 183, 102, 0.42)',
          crosshair: '#D69E56',
          nodeRing: '#13161B',
          calloutBg: '#1D222A',
          calloutBorder: '#D69E56',
          calloutText: '#F2C98A',
          cellStroke: '#13161B',
          cellHighlight: '#F2B766',
        }
      : {
          grid: '#E6E4DC',
          axis: '#CFCBC0',
          axisText: '#5A606D',
          labelStrong: '#121417',
          totalStroke: '#121417',
          bandFill: '#9A5B13',
          bandOpacity: 0.12,
          peakFill: 'rgba(154, 91, 19, 0.065)',
          peakStroke: 'rgba(154, 91, 19, 0.34)',
          crosshair: '#9A5B13',
          nodeRing: '#FFFFFF',
          calloutBg: '#FCFBF8',
          calloutBorder: '#9A5B13',
          calloutText: '#7D470C',
          cellStroke: '#FAF9F5',
          cellHighlight: '#121417',
        };

    const seriesColor = (key: ProduceKey) =>
      isDark ? PRODUCE_META[key].colorDark : PRODUCE_META[key].colorLight;

    const defs = svg.append('defs');

    if (view === 'curve') {
      const margin = {
        top: 28,
        right: isNarrow ? 14 : 22,
        bottom: 30,
        left: isNarrow ? 40 : 48,
      };
      const innerW = Math.max(120, width - margin.left - margin.right);
      const innerH = Math.max(100, height - margin.top - margin.bottom);

      const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

      const xScale = d3.scaleLinear().domain([0, 11]).range([0, innerW]);
      const maxY =
        d3.max(model.months, (d) =>
          produceFilter === 'all' ? d.highMt : d.selectedHighMt
        ) ?? 100;
      const yScale = d3
        .scaleLinear()
        .domain([0, maxY * 1.12])
        .nice(5)
        .range([innerH, 0]);

      // Peak harvest highlight band
      const bandX0 = Math.max(0, xScale(model.peakStartIdx) - (model.peakStartIdx === model.peakEndIdx ? innerW / 24 : innerW / 32));
      const bandX1 = Math.min(innerW, xScale(model.peakEndIdx) + (model.peakStartIdx === model.peakEndIdx ? innerW / 24 : innerW / 32));
      g.append('rect')
        .attr('x', bandX0)
        .attr('y', 0)
        .attr('width', Math.max(12, bandX1 - bandX0))
        .attr('height', innerH)
        .attr('rx', 3)
        .attr('fill', palette.peakFill)
        .attr('stroke', palette.peakStroke)
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3,3');

      // Horizontal dashed gridlines
      const yTicks = yScale.ticks(isNarrow ? 4 : 5);
      g.append('g')
        .attr('aria-hidden', 'true')
        .selectAll('line')
        .data(yTicks)
        .join('line')
        .attr('x1', 0)
        .attr('x2', innerW)
        .attr('y1', (d) => yScale(d))
        .attr('y2', (d) => yScale(d))
        .attr('stroke', palette.grid)
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', (d) => (d === 0 ? 'none' : '2,3'));

      // Y Axis (metric tonnes)
      const yAxis = d3
        .axisLeft(yScale)
        .tickValues(yTicks)
        .tickSize(0)
        .tickPadding(8)
        .tickFormat((d) => `${Math.round(Number(d))}`);
      const yAxisG = g.append('g').call(yAxis);
      yAxisG.select('.domain').remove();
      yAxisG
        .selectAll('text')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', isNarrow ? '9.5px' : '10.5px');

      // Small unit hint above Y axis
      g.append('text')
        .attr('x', -8)
        .attr('y', -11)
        .attr('text-anchor', 'end')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', '9px')
        .attr('font-weight', 600)
        .text('MT');

      // X Axis (Jan..Dec 2027)
      const xTickIndices = isNarrow ? [0, 2, 4, 6, 8, 10, 11] : d3.range(12);
      const xAxis = d3
        .axisBottom(xScale)
        .tickValues(xTickIndices)
        .tickSize(0)
        .tickPadding(10)
        .tickFormat((d) => copy.shortMonths[Number(d)] ?? '');
      const xAxisG = g
        .append('g')
        .attr('transform', `translate(0,${innerH})`)
        .call(xAxis);
      xAxisG.select('.domain').attr('stroke', palette.axis);
      xAxisG
        .selectAll('text')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', isNarrow ? '9.5px' : '10.5px');

      // Animated clip path for smooth left-to-right curve reveal
      const clipId = `seasonal-clip-${uid}`;
      const clipRect = defs
        .append('clipPath')
        .attr('id', clipId)
        .append('rect')
        .attr('x', 0)
        .attr('y', -margin.top)
        .attr('height', height)
        .attr('width', prefersReducedMotion ? innerW : 0);

      if (!prefersReducedMotion) {
        clipRect
          .transition()
          .duration(640)
          .ease(d3.easeCubicOut)
          .attr('width', innerW);
      }

      const plotLayer = g.append('g').attr('clip-path', `url(#${clipId})`);

      if (produceFilter === 'all') {
        // Forecast confidence band around total projected MT
        const totalBand = d3
          .area<ComputedMonth>()
          .x((d) => xScale(d.monthIndex))
          .y0((d) => yScale(d.lowMt))
          .y1((d) => yScale(d.highMt))
          .curve(d3.curveMonotoneX);

        plotLayer
          .append('path')
          .datum(model.months)
          .attr('fill', palette.bandFill)
          .attr('fill-opacity', palette.bandOpacity)
          .attr('d', totalBand);

        // Stacked smooth areas for the 4 fresh produce categories
        const stackGen = d3
          .stack<ComputedMonth, ProduceKey>()
          .keys(['roots', 'vegetables', 'orchard', 'tropical'])
          .value((d, key) => d.values[key]);

        const stacked = stackGen(model.months);

        const stackArea = d3
          .area<d3.SeriesPoint<ComputedMonth>>()
          .x((d) => xScale(d.data.monthIndex))
          .y0((d) => yScale(d[0]))
          .y1((d) => yScale(d[1]))
          .curve(d3.curveMonotoneX);

        const stackTopLine = d3
          .line<d3.SeriesPoint<ComputedMonth>>()
          .x((d) => xScale(d.data.monthIndex))
          .y((d) => yScale(d[1]))
          .curve(d3.curveMonotoneX);

        stacked.forEach((layer) => {
          const gradId = `seasonal-grad-${layer.key}-${uid}`;
          const col = seriesColor(layer.key);
          const grad = defs
            .append('linearGradient')
            .attr('id', gradId)
            .attr('x1', '0%')
            .attr('y1', '0%')
            .attr('x2', '0%')
            .attr('y2', '100%');
          grad.append('stop').attr('offset', '0%').attr('stop-color', col).attr('stop-opacity', isDark ? 0.56 : 0.44);
          grad.append('stop').attr('offset', '100%').attr('stop-color', col).attr('stop-opacity', isDark ? 0.16 : 0.14);

          plotLayer
            .append('path')
            .datum(layer)
            .attr('fill', `url(#${gradId})`)
            .attr('d', stackArea);

          plotLayer
            .append('path')
            .datum(layer)
            .attr('fill', 'none')
            .attr('stroke', col)
            .attr('stroke-width', 1.4)
            .attr('stroke-opacity', 0.85)
            .attr('d', stackTopLine);
        });

        // Crisp total projected demand headline line
        const totalLine = d3
          .line<ComputedMonth>()
          .x((d) => xScale(d.monthIndex))
          .y((d) => yScale(d.totalMt))
          .curve(d3.curveMonotoneX);

        plotLayer
          .append('path')
          .datum(model.months)
          .attr('fill', 'none')
          .attr('stroke', palette.totalStroke)
          .attr('stroke-width', 2)
          .attr('stroke-dasharray', '4,2.5')
          .attr('stroke-opacity', 0.88)
          .attr('d', totalLine);
      } else {
        const col = seriesColor(produceFilter);
        const gradId = `seasonal-single-${produceFilter}-${uid}`;
        const grad = defs
          .append('linearGradient')
          .attr('id', gradId)
          .attr('x1', '0%')
          .attr('y1', '0%')
          .attr('x2', '0%')
          .attr('y2', '100%');
        grad.append('stop').attr('offset', '0%').attr('stop-color', col).attr('stop-opacity', isDark ? 0.34 : 0.26);
        grad.append('stop').attr('offset', '100%').attr('stop-color', col).attr('stop-opacity', 0.02);

        // Confidence interval band (+/- variance)
        const varianceArea = d3
          .area<ComputedMonth>()
          .x((d) => xScale(d.monthIndex))
          .y0((d) => yScale(d.selectedLowMt))
          .y1((d) => yScale(d.selectedHighMt))
          .curve(d3.curveMonotoneX);

        plotLayer
          .append('path')
          .datum(model.months)
          .attr('fill', col)
          .attr('fill-opacity', isDark ? 0.17 : 0.13)
          .attr('d', varianceArea);

        // Base area under selected produce curve
        const fillArea = d3
          .area<ComputedMonth>()
          .x((d) => xScale(d.monthIndex))
          .y0(innerH)
          .y1((d) => yScale(d.selectedMt))
          .curve(d3.curveMonotoneX);

        plotLayer
          .append('path')
          .datum(model.months)
          .attr('fill', `url(#${gradId})`)
          .attr('d', fillArea);

        // Primary projection curve
        const lineGen = d3
          .line<ComputedMonth>()
          .x((d) => xScale(d.monthIndex))
          .y((d) => yScale(d.selectedMt))
          .curve(d3.curveMonotoneX);

        plotLayer
          .append('path')
          .datum(model.months)
          .attr('fill', 'none')
          .attr('stroke', col)
          .attr('stroke-width', 2.5)
          .attr('d', lineGen);

        // Subtle data dots
        plotLayer
          .selectAll('circle.single-dot')
          .data(model.months)
          .join('circle')
          .attr('class', 'single-dot')
          .attr('cx', (d) => xScale(d.monthIndex))
          .attr('cy', (d) => yScale(d.selectedMt))
          .attr('r', (d) => (d.monthIndex === model.peakMonth.monthIndex ? 4 : 2.5))
          .attr('fill', col)
          .attr('stroke', palette.nodeRing)
          .attr('stroke-width', 1.4);
      }

      // Peak demand callout marker
      const px = xScale(model.peakMonth.monthIndex);
      const py = yScale(model.peakMonth.selectedMt);
      const peakText = copy.peakAnnotation(
        copy.shortMonths[model.peakMonth.monthIndex],
        model.peakMonth.selectedMt
      );

      g.append('circle')
        .attr('cx', px)
        .attr('cy', py)
        .attr('r', 4.5)
        .attr('fill', produceFilter === 'all' ? palette.calloutBorder : seriesColor(produceFilter))
        .attr('stroke', palette.nodeRing)
        .attr('stroke-width', 1.8);

      const estTextW = Math.max(92, peakText.length * 5.9 + 14);
      const pillX = Math.max(0, Math.min(innerW - estTextW, px - estTextW / 2));
      const pillY = -22;

      g.append('line')
        .attr('x1', px)
        .attr('x2', px)
        .attr('y1', pillY + 17)
        .attr('y2', Math.max(pillY + 18, py - 6))
        .attr('stroke', palette.calloutBorder)
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '2,2')
        .attr('opacity', 0.75);

      const badge = g.append('g').attr('transform', `translate(${pillX},${pillY})`);
      badge
        .append('rect')
        .attr('width', estTextW)
        .attr('height', 17)
        .attr('rx', 3)
        .attr('fill', palette.calloutBg)
        .attr('stroke', palette.calloutBorder)
        .attr('stroke-width', 0.9);
      badge
        .append('text')
        .attr('x', estTextW / 2)
        .attr('y', 11.5)
        .attr('text-anchor', 'middle')
        .attr('fill', palette.calloutText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', '9px')
        .attr('font-weight', 700)
        .text(peakText);

      // Lightweight hover focus overlay (synced via ref without re-running entry animations)
      const hoverG = g.append('g').attr('display', 'none').attr('pointer-events', 'none');
      const hoverLine = hoverG
        .append('line')
        .attr('y1', 0)
        .attr('y2', innerH)
        .attr('stroke', palette.crosshair)
        .attr('stroke-width', 1.2)
        .attr('stroke-dasharray', '3,2');

      const hoverBandDotHigh = hoverG
        .append('circle')
        .attr('r', 2.5)
        .attr('fill', palette.crosshair)
        .attr('opacity', 0.7);
      const hoverBandDotLow = hoverG
        .append('circle')
        .attr('r', 2.5)
        .attr('fill', palette.crosshair)
        .attr('opacity', 0.7);

      const hoverMainDot = hoverG
        .append('circle')
        .attr('r', 5)
        .attr('fill', produceFilter === 'all' ? palette.totalStroke : seriesColor(produceFilter))
        .attr('stroke', palette.nodeRing)
        .attr('stroke-width', 2);

      syncCurveHoverRef.current = (monthIdx) => {
        if (monthIdx === null || !model.months[monthIdx]) {
          hoverG.attr('display', 'none');
          return;
        }
        const pt = model.months[monthIdx];
        const cx = xScale(pt.monthIndex);
        hoverG.attr('display', null);
        hoverLine.attr('x1', cx).attr('x2', cx);
        hoverMainDot.attr('cx', cx).attr('cy', yScale(pt.selectedMt));
        hoverBandDotHigh.attr('cx', cx).attr('cy', yScale(pt.selectedHighMt));
        hoverBandDotLow.attr('cx', cx).attr('cy', yScale(pt.selectedLowMt));
      };

      // Interactive transparent hit overlay
      g.append('rect')
        .attr('x', 0)
        .attr('y', 0)
        .attr('width', innerW)
        .attr('height', innerH)
        .attr('fill', 'transparent')
        .style('cursor', 'crosshair')
        .on('pointermove pointerdown', (event: PointerEvent) => {
          const [mx] = d3.pointer(event);
          const idx = Math.max(0, Math.min(11, Math.round(xScale.invert(mx))));
          setHoveredMonth(idx);
        })
        .on('pointerleave', () => {
          setHoveredMonth(null);
        });
    } else {
      syncCurveHoverRef.current = null;

      // Seasonal Order Planning Matrix (4 produce categories x 12 months)
      const labelColW = isNarrow ? 96 : 126;
      const margin = {
        top: 26,
        right: isNarrow ? 8 : 12,
        bottom: 12,
        left: labelColW,
      };
      const innerW = Math.max(150, width - margin.left - margin.right);
      const innerH = Math.max(120, height - margin.top - margin.bottom);

      const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

      const xBand = d3
        .scaleBand<number>()
        .domain(d3.range(12))
        .range([0, innerW])
        .padding(isNarrow ? 0.08 : 0.1);

      const yBand = d3
        .scaleBand<ProduceKey>()
        .domain(PRODUCE_KEYS)
        .range([0, innerH])
        .padding(0.16);

      // Editorial botanical-to-amber demand intensity scale
      const colorScale = isDark
        ? d3
            .scaleLinear<string>()
            .domain([25, 55, 78, 100])
            .range(['#1F242C', '#1D4D37', '#2E8B5B', '#D69E56'])
            .clamp(true)
        : d3
            .scaleLinear<string>()
            .domain([25, 55, 78, 100])
            .range(['#E9E7DF', '#B8D8C6', '#2D7D53', '#B8711A'])
            .clamp(true);

      // Month column headers along top
      g.append('g')
        .selectAll('text.month-head')
        .data(d3.range(12))
        .join('text')
        .attr('class', 'month-head')
        .attr('x', (m) => (xBand(m) ?? 0) + xBand.bandwidth() / 2)
        .attr('y', -9)
        .attr('text-anchor', 'middle')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', isNarrow ? '8.5px' : '10px')
        .attr('font-weight', 600)
        .text((m) =>
          isNarrow ? copy.shortMonths[m].slice(0, 2) : copy.shortMonths[m]
        );

      // Produce row labels along left
      const rowLabels = g
        .append('g')
        .selectAll('g.row-label')
        .data(PRODUCE_KEYS)
        .join('g')
        .attr('class', 'row-label')
        .attr('transform', (key) => `translate(-10,${(yBand(key) ?? 0) + yBand.bandwidth() / 2})`);

      rowLabels
        .append('circle')
        .attr('cx', -(labelColW - 15))
        .attr('cy', 0)
        .attr('r', 3)
        .attr('fill', (key) => seriesColor(key));

      rowLabels
        .append('text')
        .attr('x', 0)
        .attr('y', 3.5)
        .attr('text-anchor', 'end')
        .attr('fill', palette.labelStrong)
        .attr('font-size', isNarrow ? '9.5px' : '10.5px')
        .attr('font-weight', 600)
        .text((key) => copy.produce[key].shortLabel);

      // Cells
      const cellGroups = g
        .selectAll<SVGGElement, HeatmapCell>('g.heat-cell')
        .data(model.cells)
        .join('g')
        .attr('class', 'heat-cell')
        .attr(
          'transform',
          (d) => `translate(${xBand(d.monthIndex) ?? 0},${yBand(d.produce) ?? 0})`
        )
        .style('cursor', 'pointer')
        .on('pointerenter pointerdown', (_event, d) => {
          setHoveredCell({ produce: d.produce, monthIndex: d.monthIndex });
        })
        .on('pointerleave', () => {
          setHoveredCell(null);
        });

      const rects = cellGroups
        .append('rect')
        .attr('class', 'cell-bg')
        .attr('width', xBand.bandwidth())
        .attr('height', yBand.bandwidth())
        .attr('rx', 4)
        .attr('fill', (d) => colorScale(d.indexScore))
        .attr('stroke', palette.cellStroke)
        .attr('stroke-width', 1);

      if (!prefersReducedMotion) {
        rects
          .attr('opacity', 0)
          .transition()
          .duration(280)
          .delay((d) => d.monthIndex * 18 + PRODUCE_KEYS.indexOf(d.produce) * 32)
          .ease(d3.easeCubicOut)
          .attr('opacity', (d) =>
            produceFilter === 'all' || produceFilter === d.produce ? 1 : 0.34
          );
      } else {
        rects.attr('opacity', (d) =>
          produceFilter === 'all' || produceFilter === d.produce ? 1 : 0.34
        );
      }

      // Peak month subtle top-right indicator dot
      cellGroups
        .filter((d) => d.tier === 'peak')
        .append('circle')
        .attr('cx', xBand.bandwidth() - 5)
        .attr('cy', 5)
        .attr('r', isNarrow ? 1.8 : 2.2)
        .attr('fill', isDark ? '#121417' : '#FFFFFF')
        .attr('opacity', 0.9)
        .attr('pointer-events', 'none');

      // Tonnage numerals inside cells when width allows clean readability
      if (xBand.bandwidth() >= 26) {
        cellGroups
          .append('text')
          .attr('x', xBand.bandwidth() / 2)
          .attr('y', yBand.bandwidth() / 2 + 3.5)
          .attr('text-anchor', 'middle')
          .attr('font-family', 'var(--font-mono)')
          .attr('font-size', xBand.bandwidth() >= 38 ? '10px' : '8.5px')
          .attr('font-weight', (d) => (d.tier === 'peak' ? 700 : 600))
          .attr('pointer-events', 'none')
          .attr('fill', (d) => {
            if (isDark) {
              return d.indexScore >= 82 ? '#121417' : d.indexScore >= 46 ? '#F7F7F4' : '#9CA3AF';
            }
            return d.indexScore >= 66 ? '#FFFFFF' : '#1F242C';
          })
          .attr('opacity', (d) =>
            produceFilter === 'all' || produceFilter === d.produce ? 1 : 0.4
          )
          .text((d) => `${d.mt}`);
      }
    }
  }, [
    chartHeight,
    containerWidth,
    copy,
    isDark,
    model,
    prefersReducedMotion,
    produceFilter,
    uid,
    view,
  ]);

  // Separate lightweight hover sync so entry animations never restart
  useEffect(() => {
    if (view === 'curve') {
      syncCurveHoverRef.current?.(hoveredMonth);
      return;
    }

    const svgEl = svgRef.current;
    if (!svgEl) return;
    const svg = d3.select(svgEl);
    const activeStroke = isDark ? '#F2B766' : '#121417';
    const baseStroke = isDark ? '#13161B' : '#FAF9F5';

    svg.selectAll<SVGGElement, HeatmapCell>('g.heat-cell').each(function (d) {
      const isMatch =
        hoveredCell !== null &&
        hoveredCell.produce === d.produce &&
        hoveredCell.monthIndex === d.monthIndex;
      const inFilter = produceFilter === 'all' || produceFilter === d.produce;
      d3.select(this)
        .select('rect.cell-bg')
        .attr('stroke', isMatch ? activeStroke : baseStroke)
        .attr('stroke-width', isMatch ? 2 : 1)
        .attr('opacity', hoveredCell ? (isMatch ? 1 : inFilter ? 0.65 : 0.25) : inFilter ? 1 : 0.34);
    });
  }, [hoveredCell, hoveredMonth, isDark, produceFilter, view]);

  const activeMonthPoint =
    hoveredMonth !== null ? model.months[hoveredMonth] ?? null : null;

  const activeMatrixCell = useMemo(() => {
    if (!hoveredCell) return null;
    return (
      model.cells.find(
        (c) => c.produce === hoveredCell.produce && c.monthIndex === hoveredCell.monthIndex
      ) ?? null
    );
  }, [hoveredCell, model.cells]);

  const handleSvgKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (view === 'curve') {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setHoveredMonth((prev) => (prev === null ? 0 : Math.min(11, prev + 1)));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setHoveredMonth((prev) => (prev === null ? 11 : Math.max(0, prev - 1)));
      } else if (event.key === 'Escape') {
        setHoveredMonth(null);
      }
      return;
    }

    if (
      event.key === 'ArrowRight' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown'
    ) {
      event.preventDefault();
      setHoveredCell((prev) => {
        const curRow = prev ? PRODUCE_KEYS.indexOf(prev.produce) : 0;
        const curCol = prev ? prev.monthIndex : 0;
        if (!prev) return { produce: PRODUCE_KEYS[0], monthIndex: 0 };
        if (event.key === 'ArrowRight') {
          return { produce: PRODUCE_KEYS[curRow], monthIndex: (curCol + 1) % 12 };
        }
        if (event.key === 'ArrowLeft') {
          return { produce: PRODUCE_KEYS[curRow], monthIndex: (curCol + 11) % 12 };
        }
        if (event.key === 'ArrowDown') {
          return {
            produce: PRODUCE_KEYS[(curRow + 1) % PRODUCE_KEYS.length],
            monthIndex: curCol,
          };
        }
        return {
          produce: PRODUCE_KEYS[(curRow - 1 + PRODUCE_KEYS.length) % PRODUCE_KEYS.length],
          monthIndex: curCol,
        };
      });
    } else if (event.key === 'Escape') {
      setHoveredCell(null);
    }
  };

  const peakDriverMeta = PRODUCE_META[model.peakDriver];
  const peakDriverLabel = copy.produce[model.peakDriver].shortLabel;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`print-avoid-break rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#13161B] space-y-3.5 ${
        isCompact ? 'p-4' : 'p-5 sm:p-6 space-y-4'
      }`}
    >
      {/* Header + Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766]">
              <CalendarRange className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
            className="font-mono text-[10.5px] text-[#525866] dark:text-[#9CA3AF] tabular-nums shrink-0"
          >
            {copy.horizonBadge}
          </span>
        </div>

        {/* Segmented View Toggle + Corridor Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#E6E5DE] dark:border-[#242830] print:hidden">
          <div
            role="group"
            aria-label={copy.viewGroupAria}
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#DFDDD5] dark:border-[#2D323B]"
          >
            <button
              type="button"
              onClick={() => setView('curve')}
              aria-pressed={view === 'curve'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] rounded-xs text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                view === 'curve'
                  ? 'bg-white dark:bg-[#262B34] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                  : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
              }`}
            >
              <TrendingUp
                className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                aria-hidden="true"
              />
              <span>{copy.viewCurve}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('calendar')}
              aria-pressed={view === 'calendar'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] rounded-xs text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                view === 'calendar'
                  ? 'bg-white dark:bg-[#262B34] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                  : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
              }`}
            >
              <Grid3x3
                className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                aria-hidden="true"
              />
              <span>{copy.viewCalendar}</span>
            </button>
          </div>

          <div
            role="group"
            aria-label={copy.corridorGroupAria}
            className="inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#DFDDD5] dark:border-[#2D323B]"
          >
            {CORRIDOR_KEYS.map((lane) => {
              const active = corridor === lane;
              return (
                <button
                  key={lane}
                  type="button"
                  onClick={() => setCorridor(lane)}
                  aria-pressed={active}
                  className={`px-2 py-1 min-h-[28px] rounded-xs text-[10.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    active
                      ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                      : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                  }`}
                >
                  {copy.corridors[lane]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Column Tabular KPI Strip */}
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-y border-[#E6E5DE] dark:border-[#242830]">
        <div>
          <dt className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">{copy.kpiTotalLabel}</dt>
          <dd
            dir="ltr"
            className="font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5"
          >
            {model.totalAnnualMt.toLocaleString('en-US')} {copy.unitMt}
          </dd>
          <dd className="text-[10.5px] text-[#1E6B43] dark:text-[#5BD68D] font-medium mt-0.5">
            {copy.kpiTotalSub(model.yoyGrowthPct.toFixed(1))}
          </dd>
        </div>

        <div className="sm:border-s sm:border-[#E6E5DE] dark:sm:border-[#242830] sm:ps-3">
          <dt className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">{copy.kpiPeakLabel}</dt>
          <dd
            dir="ltr"
            className="font-mono text-base sm:text-lg font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums mt-0.5"
          >
            {copy.shortMonths[model.peakMonth.monthIndex]} · {model.peakMonth.selectedMt}{' '}
            {copy.unitMt}
          </dd>
          <dd className="text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] mt-0.5 truncate">
            {copy.kpiPeakSub(peakDriverLabel)}
          </dd>
        </div>

        <div className="sm:border-s sm:border-[#E6E5DE] dark:sm:border-[#242830] sm:ps-3">
          <dt className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">{copy.kpiBookingLabel}</dt>
          <dd
            dir="ltr"
            className="font-mono text-base sm:text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums mt-0.5"
          >
            {copy.kpiBookingValue(
              copy.shortMonths[model.preBookMonthIdx],
              peakDriverMeta.leadDaysPeak
            )}
          </dd>
          <dd className="text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] mt-0.5 truncate">
            {copy.kpiBookingSub}
          </dd>
        </div>
      </dl>

      {/* Interactive Produce Category Spotlight / Legend Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div
          role="group"
          aria-label={copy.produceGroupAria}
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => setProduceFilter('all')}
            aria-pressed={produceFilter === 'all'}
            className={`px-2 py-1 rounded-xs border text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              produceFilter === 'all'
                ? 'bg-[#121417] dark:bg-[#F7F7F4] text-white dark:text-[#121417] border-[#121417] dark:border-[#F7F7F4]'
                : 'bg-white dark:bg-[#161A20] text-[#525866] dark:text-[#A5ACB8] border-[#DFDDD5] dark:border-[#2C313A] hover:border-[#9A5B13]'
            }`}
          >
            {copy.allProduceLabel}
          </button>
          {PRODUCE_KEYS.map((key) => {
            const active = produceFilter === key;
            const swatchClass =
              key === 'tropical'
                ? 'bg-[#B46914] dark:bg-[#F2B766]'
                : key === 'orchard'
                  ? 'bg-[#1E6B43] dark:bg-[#5BD68D]'
                  : key === 'vegetables'
                    ? 'bg-[#1D6B78] dark:bg-[#5CC5D4]'
                    : 'bg-[#8C4930] dark:bg-[#E1997C]';
            return (
              <button
                key={key}
                type="button"
                onClick={() => setProduceFilter((prev) => (prev === key ? 'all' : key))}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-xs border text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  active
                    ? 'bg-white dark:bg-[#232830] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13] dark:border-[#D69E56] font-semibold shadow-2xs'
                    : 'bg-white/70 dark:bg-[#161A20] text-[#525866] dark:text-[#A5ACB8] border-[#DFDDD5] dark:border-[#2C313A] hover:border-[#9A5B13]'
                }`}
              >
                <span aria-hidden="true" className={`w-2 h-2 rounded-xs shrink-0 ${swatchClass}`} />
                <span>{copy.produce[key].shortLabel}</span>
              </button>
            );
          })}
        </div>

        {view === 'curve' ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
            {produceFilter === 'all' && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="w-3.5 h-0 border-t-2 border-dashed border-[#121417] dark:border-[#F7F7F4]"
                />
                <span>{copy.legendTotalLine}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="w-3 h-2 rounded-xs bg-[#9A5B13]/20 dark:bg-[#D69E56]/25 border border-[#9A5B13]/40 dark:border-[#D69E56]/45"
              />
              <span>{copy.legendBand}</span>
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-[10px] text-[#525866] dark:text-[#9CA3AF]">
            <span>{copy.matrixScaleLow}</span>
            <span aria-hidden="true" className="inline-flex items-center gap-0.5">
              <span className="w-3 h-2 rounded-xs bg-[#E9E7DF] dark:bg-[#1F242C] border border-[#D4D1C7] dark:border-[#2E3440]" />
              <span className="w-3 h-2 rounded-xs bg-[#B8D8C6] dark:bg-[#1D4D37]" />
              <span className="w-3 h-2 rounded-xs bg-[#2D7D53] dark:bg-[#2E8B5B]" />
              <span className="w-3 h-2 rounded-xs bg-[#B8711A] dark:bg-[#D69E56]" />
            </span>
            <span>{copy.matrixScalePeak}</span>
          </div>
        )}
      </div>

      {/* Live Inspection Readout Bar */}
      <div
        role="status"
        aria-live="polite"
        className="min-h-[40px] rounded-md border border-[#E6E5DE] dark:border-[#242830] bg-white dark:bg-[#161A20] px-3 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] print:hidden"
      >
        {view === 'curve' && activeMonthPoint ? (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-mono font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums whitespace-nowrap">
                {copy.fullMonths[activeMonthPoint.monthIndex]}
              </span>
              {activeMonthPoint.milestoneKey && (
                <span className="text-[10.5px] text-[#9A5B13] dark:text-[#F2B766] font-medium truncate">
                  · {copy.milestones[activeMonthPoint.milestoneKey]}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5 font-mono tabular-nums">
              {produceFilter === 'all' ? (
                <>
                  {PRODUCE_KEYS.map((key) => {
                    const txtColor =
                      key === 'tropical'
                        ? 'text-[#9A5B13] dark:text-[#F2B766]'
                        : key === 'orchard'
                          ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                          : key === 'vegetables'
                            ? 'text-[#1D6B78] dark:text-[#5CC5D4]'
                            : 'text-[#8C4930] dark:text-[#E1997C]';
                    return (
                      <span key={key} className={`${txtColor} text-[10.5px]`}>
                        <span className="font-sans text-[#525866] dark:text-[#A5ACB8] me-1">
                          {copy.produce[key].shortLabel}:
                        </span>
                        <span dir="ltr">{activeMonthPoint.values[key]}</span>
                      </span>
                    );
                  })}
                  <span className="font-bold text-[#121417] dark:text-[#F7F7F4]">
                    <span className="font-sans font-medium text-[#525866] dark:text-[#A5ACB8] me-1">
                      {copy.readoutTotal}:
                    </span>
                    <span dir="ltr">
                      {activeMonthPoint.totalMt} {copy.unitMt}
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <span className="font-bold text-[#121417] dark:text-[#F7F7F4]">
                    <span dir="ltr">
                      {activeMonthPoint.selectedMt} {copy.unitMt}
                    </span>
                  </span>
                  <span className="text-[#525866] dark:text-[#A5ACB8] text-[10.5px]">
                    <span className="font-sans me-1">{copy.readoutRange}:</span>
                    <span dir="ltr">
                      {activeMonthPoint.selectedLowMt}–{activeMonthPoint.selectedHighMt}{' '}
                      {copy.unitMt}
                    </span>
                  </span>
                  <span className="text-[#1E6B43] dark:text-[#5BD68D] text-[10.5px]">
                    <span className="font-sans text-[#525866] dark:text-[#A5ACB8] me-1">
                      {copy.readoutShare}:
                    </span>
                    <span dir="ltr">
                      {Math.round((activeMonthPoint.selectedMt / activeMonthPoint.totalMt) * 100)}%
                    </span>
                  </span>
                  <span className="text-[#9A5B13] dark:text-[#F2B766] text-[10.5px] font-sans font-medium">
                    {copy.freightLabels[PRODUCE_META[produceFilter].freightCode]} ·{' '}
                    <span dir="ltr" className="font-mono">
                      {PRODUCE_META[produceFilter].tempSpec}
                    </span>
                  </span>
                </>
              )}
            </div>
          </>
        ) : view === 'calendar' && activeMatrixCell ? (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                {copy.produce[activeMatrixCell.produce].label}
              </span>
              <span className="font-mono text-[#9A5B13] dark:text-[#F2B766] font-bold whitespace-nowrap">
                · {copy.fullMonths[activeMatrixCell.monthIndex]}
              </span>
              <span className="text-[10.5px] text-[#525866] dark:text-[#A5ACB8]">
                ({copy.tierLabels[activeMatrixCell.tier]})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-0.5 font-mono text-[10.5px] tabular-nums">
              <span className="font-bold text-[#121417] dark:text-[#F7F7F4]">
                <span dir="ltr">
                  {activeMatrixCell.mt} {copy.unitMt}
                </span>
              </span>
              <span className="text-[#1E6B43] dark:text-[#5BD68D]">
                <span className="font-sans text-[#525866] dark:text-[#A5ACB8] me-1">
                  {copy.readoutDemandIndex}:
                </span>
                <span dir="ltr">{activeMatrixCell.indexScore}/100</span>
              </span>
              <span className="text-[#9A5B13] dark:text-[#F2B766]">
                <span className="font-sans text-[#525866] dark:text-[#A5ACB8] me-1">
                  {copy.readoutPreBook}:
                </span>
                <span>{copy.shortMonths[activeMatrixCell.preBookMonthIndex]}</span>
              </span>
              <span className="text-[#525866] dark:text-[#A5ACB8]">
                <span className="font-sans me-1">{copy.readoutLead}:</span>
                <span dir="ltr">
                  {activeMatrixCell.tier === 'peak' || activeMatrixCell.tier === 'high'
                    ? PRODUCE_META[activeMatrixCell.produce].leadDaysPeak
                    : PRODUCE_META[activeMatrixCell.produce].leadDaysNormal}
                </span>
              </span>
              <span className="hidden md:inline text-[#525866] dark:text-[#A5ACB8] font-sans">
                {copy.freightLabels[PRODUCE_META[activeMatrixCell.produce].freightCode]} ·{' '}
                <span dir="ltr" className="font-mono">
                  {PRODUCE_META[activeMatrixCell.produce].tempSpec}
                </span>
              </span>
            </div>
          </>
        ) : (
          <span className="text-[#525866] dark:text-[#9CA3AF]">
            {view === 'curve' ? copy.hintCurve : copy.hintCalendar}
          </span>
        )}
      </div>

      {/* Responsive D3.js SVG Viewport */}
      <div
        ref={wrapperRef}
        dir="ltr"
        className="w-full overflow-hidden rounded-md border border-[#E6E5DE] dark:border-[#242830] bg-white dark:bg-[#121519] pt-2 pb-1 px-1"
      >
        <svg
          ref={svgRef}
          role="img"
          tabIndex={0}
          onKeyDown={handleSvgKeyDown}
          aria-label={view === 'curve' ? copy.ariaCurve : copy.ariaCalendar}
          className="block w-full select-none touch-pan-y rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        />
      </div>

      {/* Methodology Footnote & Action CTA */}
      <div className="pt-2.5 border-t border-[#E6E5DE] dark:border-[#242830] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <p className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] leading-relaxed max-w-xl">
          {copy.methodology}
        </p>
        {onPlanOrder && (
          <button
            type="button"
            onClick={onPlanOrder}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 min-h-[32px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] print:hidden self-start sm:self-auto"
          >
            <span>{copy.planOrderCta}</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
