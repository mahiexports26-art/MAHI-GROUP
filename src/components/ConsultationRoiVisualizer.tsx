import { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck2,
  Layers,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CatalogItem } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import {
  CURRENCY_META,
  CurrencyCode,
  convertFromInr,
  formatCurrencyFromInr,
} from '../utils/currency';
import { CurrencyToggle } from './CurrencyToggle';

export type RoiTrack = 'manpower' | 'real-estate' | 'combined';
type ChartViewMode = 'trajectory' | 'drivers' | 'sensitivity';
type ScenarioKey = 'conservative' | 'base' | 'growth';
type ManpowerSector = 'construction' | 'manufacturing' | 'logistics' | 'facility';
type ManpowerCorridor = 'india' | 'gcc';
type ManpowerHorizonMonths = 12 | 24 | 36 | 60;
type RealEstateAsset = 'airport-land' | 'villa-plots' | 'commercial-lease' | 'industrial-park';
type RealEstateHorizonYears = 3 | 5 | 7 | 10;
type FinancingMode = 'cash' | 'ltv50' | 'ltv70';
type BlendedHorizonYears = 3 | 5 | 7;

export interface RoiProjectionSnapshot {
  track: RoiTrack;
  trackLabel: string;
  headlineMetric: string;
  roiPctLabel: string;
  criteriaSummary: string;
  briefText: string;
  currency: CurrencyCode;
  scenarioLabel?: string;
  metrics?: {
    label: string;
    value: string;
    sublabel?: string;
    emphasis?: 'positive' | 'gold' | 'neutral';
  }[];
  chartTitle?: string;
  chartBars?: { label: string; value: number; formatted: string }[];
  ledgerHeaders?: string[];
  ledgerRows?: string[][];
}

interface ConsultationRoiVisualizerProps {
  activeDivision: string;
  preselectedItem: CatalogItem | null;
  onAttachProjection: (snapshot: RoiProjectionSnapshot) => void;
  onLiveSnapshotChange?: (snapshot: RoiProjectionSnapshot) => void;
}

interface ManpowerSectorProfile {
  label: string;
  monthlyPayrollPerWorkerInr: number;
  monthlySourcingSavedInr: number;
  monthlyComplianceSavedInr: number;
  vacancyDowntimeFactor: number;
  baseDaysSaved: number;
  baseTurnoverDropPct: number;
  defaultAttritionPct: number;
}

const MANPOWER_SECTORS: Record<ManpowerSector, ManpowerSectorProfile> = {
  construction: {
    label: 'MEP & Construction',
    monthlyPayrollPerWorkerInr: 34_000,
    monthlySourcingSavedInr: 4_100,
    monthlyComplianceSavedInr: 2_950,
    vacancyDowntimeFactor: 1.24,
    baseDaysSaved: 24,
    baseTurnoverDropPct: 36,
    defaultAttritionPct: 28,
  },
  manufacturing: {
    label: 'Industrial Manufacturing',
    monthlyPayrollPerWorkerInr: 31_000,
    monthlySourcingSavedInr: 3_600,
    monthlyComplianceSavedInr: 2_650,
    vacancyDowntimeFactor: 1.28,
    baseDaysSaved: 21,
    baseTurnoverDropPct: 33,
    defaultAttritionPct: 24,
  },
  logistics: {
    label: '3PL & Warehousing',
    monthlyPayrollPerWorkerInr: 26_500,
    monthlySourcingSavedInr: 3_150,
    monthlyComplianceSavedInr: 2_200,
    vacancyDowntimeFactor: 1.16,
    baseDaysSaved: 19,
    baseTurnoverDropPct: 38,
    defaultAttritionPct: 32,
  },
  facility: {
    label: 'Corporate Facilities',
    monthlyPayrollPerWorkerInr: 24_000,
    monthlySourcingSavedInr: 2_750,
    monthlyComplianceSavedInr: 2_100,
    vacancyDowntimeFactor: 1.08,
    baseDaysSaved: 16,
    baseTurnoverDropPct: 40,
    defaultAttritionPct: 34,
  },
};

const MANPOWER_CORRIDORS: Record<
  ManpowerCorridor,
  {
    label: string;
    costMultiplier: number;
    savingsMultiplier: number;
    setupBufferMonths: number;
    daysBonus: number;
  }
> = {
  india: {
    label: 'Bengaluru & Pan-India',
    costMultiplier: 1.0,
    savingsMultiplier: 1.0,
    setupBufferMonths: 0.35,
    daysBonus: 0,
  },
  gcc: {
    label: 'Dubai & GCC Turnkey',
    costMultiplier: 1.85,
    savingsMultiplier: 1.98,
    setupBufferMonths: 0.55,
    daysBonus: 11,
  },
};

interface RealEstateAssetProfile {
  label: string;
  corridorHint: string;
  baseAppreciationPct: number;
  baseGrossYieldPct: number;
  operatingExpensePct: number;
  advisoryDiscountPct: number;
}

const REAL_ESTATE_ASSETS: Record<RealEstateAsset, RealEstateAssetProfile> = {
  'airport-land': {
    label: 'NH-44 Airport Corridor Land',
    corridorHint: 'North Bengaluru appreciation play',
    baseAppreciationPct: 14.5,
    baseGrossYieldPct: 1.8,
    operatingExpensePct: 0.45,
    advisoryDiscountPct: 4.5,
  },
  'villa-plots': {
    label: 'Aerospace Park Villa Plots',
    corridorHint: 'Gated residential land parcels',
    baseAppreciationPct: 12.8,
    baseGrossYieldPct: 2.2,
    operatingExpensePct: 0.55,
    advisoryDiscountPct: 3.8,
  },
  'commercial-lease': {
    label: 'Grade-A Commercial Floors',
    corridorHint: 'Bengaluru & Dubai leased offices',
    baseAppreciationPct: 8.6,
    baseGrossYieldPct: 8.4,
    operatingExpensePct: 1.35,
    advisoryDiscountPct: 3.2,
  },
  'industrial-park': {
    label: 'Industrial Logistics Park',
    corridorHint: 'Pre-leased warehousing & hubs',
    baseAppreciationPct: 9.8,
    baseGrossYieldPct: 9.2,
    operatingExpensePct: 1.25,
    advisoryDiscountPct: 3.6,
  },
};

const FINANCING_MODES: Record<
  FinancingMode,
  { label: string; equityRatio: number; debtRatePct: number; shortLabel: string }
> = {
  cash: {
    label: 'All-Cash Equity',
    shortLabel: '100% Cash',
    equityRatio: 1.0,
    debtRatePct: 0,
  },
  ltv50: {
    label: '50% Financed',
    shortLabel: '50% LTV',
    equityRatio: 0.5,
    debtRatePct: 8.75,
  },
  ltv70: {
    label: '70% Financed',
    shortLabel: '70% LTV',
    equityRatio: 0.3,
    debtRatePct: 9.15,
  },
};

const SCENARIO_MULTIPLIERS: Record<
  ScenarioKey,
  {
    manpowerSavings: number;
    appreciationDelta: number;
    yieldDelta: number;
    occupancyFactor: number;
  }
> = {
  conservative: {
    manpowerSavings: 0.82,
    appreciationDelta: -2.8,
    yieldDelta: -1.1,
    occupancyFactor: 0.88,
  },
  base: {
    manpowerSavings: 1.0,
    appreciationDelta: 0,
    yieldDelta: 0,
    occupancyFactor: 0.94,
  },
  growth: {
    manpowerSavings: 1.22,
    appreciationDelta: 2.6,
    yieldDelta: 1.0,
    occupancyFactor: 0.98,
  },
};

const HEADCOUNT_PRESETS = [25, 50, 100, 200, 400];
const MANPOWER_HORIZONS: ManpowerHorizonMonths[] = [12, 24, 36, 60];
const CAPITAL_PRESETS_INR = [7_500_000, 20_000_000, 50_000_000, 120_000_000, 250_000_000];
const REAL_ESTATE_HORIZONS: RealEstateHorizonYears[] = [3, 5, 7, 10];
const BLENDED_HORIZONS: BlendedHorizonYears[] = [3, 5, 7];

const DEFAULT_STATE = {
  manpowerSector: 'construction' as ManpowerSector,
  manpowerCorridor: 'india' as ManpowerCorridor,
  headcount: 80,
  manpowerHorizon: 24 as ManpowerHorizonMonths,
  attritionPct: 28,
  realEstateAsset: 'airport-land' as RealEstateAsset,
  capitalInr: 50_000_000,
  realEstateHorizon: 5 as RealEstateHorizonYears,
  financing: 'cash' as FinancingMode,
  blendedHorizon: 5 as BlendedHorizonYears,
  scenario: 'base' as ScenarioKey,
};

interface CopyBundle {
  kicker: string;
  title: string;
  subtitle: string;
  reset: string;
  resetDone: string;
  exportCsv: string;
  exported: string;
  attachBrief: string;
  attachedBrief: string;
  tracks: Record<RoiTrack, string>;
  views: Record<ChartViewMode, string>;
  scenarios: Record<ScenarioKey, string>;
  criteriaHeading: string;
  scenarioLabel: string;
  sectorLabel: string;
  corridorLabel: string;
  headcountLabel: string;
  personnelUnit: string;
  horizonLabel: string;
  attritionLabel: string;
  assetClassLabel: string;
  capitalLabel: string;
  holdingPeriodLabel: string;
  financingLabel: string;
  monthsShort: string;
  yearsShort: string;
  showLedger: string;
  hideLedger: string;
  disclaimer: string;
  syncListingBtn: string;
  syncedListingLabel: string;
  activeListingNote: string;
  kpis: {
    mpNetSavings: string;
    mpRoi: string;
    mpPayback: string;
    mpDaysSaved: string;
    reTotalValue: string;
    reNetGain: string;
    reTotalRoi: string;
    reNetYield: string;
    blNetGain: string;
    blWeightedRoi: string;
    blManpowerGain: string;
    blRealEstateGain: string;
  };
}

const COPY: Record<Language, CopyBundle> = {
  en: {
    kicker: 'Advisory ROI Forecast Model',
    title: 'Projected ROI for Manpower Mobilization & Real Estate',
    subtitle:
      'Adjust headcount, deployment corridor, property allocation, leverage, and horizon to model returns in real time, then attach your forecast directly to the inquiry brief.',
    reset: 'Reset',
    resetDone: 'Reset',
    exportCsv: 'Export CSV',
    exported: 'CSV Saved',
    attachBrief: 'Attach Projection to Brief',
    attachedBrief: 'Attached to Inquiry Brief',
    tracks: {
      manpower: 'Manpower Mobilization',
      'real-estate': 'Real Estate Investment',
      combined: 'Blended Portfolio',
    },
    views: {
      trajectory: 'Cumulative Trajectory',
      drivers: 'Return Drivers',
      sensitivity: 'ROI % Sensitivity',
    },
    scenarios: {
      conservative: 'Conservative',
      base: 'Base Case',
      growth: 'High-Growth',
    },
    criteriaHeading: 'Model Criteria',
    scenarioLabel: 'Market Scenario',
    sectorLabel: 'Trade & Sector Profile',
    corridorLabel: 'Deployment Corridor',
    headcountLabel: 'Mobilized Headcount',
    personnelUnit: 'personnel',
    horizonLabel: 'Contract Horizon',
    attritionLabel: 'Baseline Annual Attrition',
    assetClassLabel: 'Asset Class & Corridor',
    capitalLabel: 'Total Property Value',
    holdingPeriodLabel: 'Holding Period',
    financingLabel: 'Capital Structure',
    monthsShort: 'mo',
    yearsShort: 'yrs',
    showLedger: 'Show Projection Schedule',
    hideLedger: 'Hide Projection Schedule',
    disclaimer:
      'Indicative planning projections modeled from Mahi Group operational benchmarks in Bengaluru and Dubai corridors. Final returns are subject to statutory terms, market yields, and formal due diligence.',
    syncListingBtn: 'Sync Listing Benchmark',
    syncedListingLabel: 'Benchmark Applied',
    activeListingNote: 'Selected catalog listing',
    kpis: {
      mpNetSavings: 'Cumulative Net Savings',
      mpRoi: 'Projected Efficiency ROI',
      mpPayback: 'Mobilization Breakeven',
      mpDaysSaved: 'Mobilization Speed Gain',
      reTotalValue: 'Projected Equity + Cash',
      reNetGain: 'Net Investment Gain',
      reTotalRoi: 'Total Return on Equity',
      reNetYield: 'Avg. Net Annual Yield',
      blNetGain: 'Combined Net Gain',
      blWeightedRoi: 'Blended Return Rate',
      blManpowerGain: 'Manpower Net Savings',
      blRealEstateGain: 'Real Estate Net Gain',
    },
  },
  hi: {
    kicker: 'सलाहकार ROI पूर्वानुमान मॉडल',
    title: 'मैनपावर मोबिलाइज़ेशन और रियल एस्टेट का अनुमानित ROI',
    subtitle:
      'हेडकाउंट, कॉरिडोर, प्रॉपर्टी निवेश, फ़ाइनेंसिंग और अवधि बदलकर लाइव रिटर्न देखें और सीधे अपनी पूछताछ में जोड़ें।',
    reset: 'रीसेट',
    resetDone: 'रीसेट हुआ',
    exportCsv: 'CSV निर्यात',
    exported: 'CSV सहेजा गया',
    attachBrief: 'प्रोजेक्शन ब्रीफ में जोड़ें',
    attachedBrief: 'पूछताछ में जोड़ा गया',
    tracks: {
      manpower: 'मैनपावर मोबिलाइज़ेशन',
      'real-estate': 'रियल एस्टेट निवेश',
      combined: 'संयुक्त पोर्टफोलियो',
    },
    views: {
      trajectory: 'संचयी प्रवृत्ति',
      drivers: 'रिटर्न घटक',
      sensitivity: 'ROI % संवेदनशीलता',
    },
    scenarios: {
      conservative: 'सुरक्षित',
      base: 'आधार स्थिति',
      growth: 'उच्च वृद्धि',
    },
    criteriaHeading: 'मॉडल मानदंड',
    scenarioLabel: 'बाज़ार परिदृश्य',
    sectorLabel: 'सेक्टर और ट्रेड',
    corridorLabel: 'तैनाती कॉरिडोर',
    headcountLabel: 'कुल कार्यबल',
    personnelUnit: 'कर्मी',
    horizonLabel: 'अनुबंध अवधि',
    attritionLabel: 'वार्षिक एट्रिशन दर',
    assetClassLabel: 'संपत्ति वर्ग और कॉरिडोर',
    capitalLabel: 'कुल संपत्ति मूल्य',
    holdingPeriodLabel: 'निवेश अवधि',
    financingLabel: 'पूंजी संरचना',
    monthsShort: 'माह',
    yearsShort: 'वर्ष',
    showLedger: 'प्रोजेक्शन तालिका देखें',
    hideLedger: 'प्रोजेक्शन तालिका छिपाएं',
    disclaimer:
      'ये बेंगलुरु और दुबई कॉरिडोर के बेंचमार्क पर आधारित संकेतात्मक अनुमान हैं। अंतिम रिटर्न बाज़ार स्थितियों और औपचारिक जांच के अधीन हैं।',
    syncListingBtn: 'लिस्टिंग बेंचमार्क लागू करें',
    syncedListingLabel: 'लागू किया गया',
    activeListingNote: 'चयनित कैटलॉग आइटम',
    kpis: {
      mpNetSavings: 'कुल शुद्ध बचत',
      mpRoi: 'अनुमानित ROI',
      mpPayback: 'ब्रेकइवन अवधि',
      mpDaysSaved: 'समय की बचत',
      reTotalValue: 'अनुमानित इक्विटी + नकद',
      reNetGain: 'शुद्ध निवेश लाभ',
      reTotalRoi: 'कुल इक्विटी रिटर्न',
      reNetYield: 'औसत वार्षिक यील्ड',
      blNetGain: 'संयुक्त शुद्ध लाभ',
      blWeightedRoi: 'संयुक्त रिटर्न दर',
      blManpowerGain: 'मैनपावर शुद्ध बचत',
      blRealEstateGain: 'रियल एस्टेट शुद्ध लाभ',
    },
  },
  ar: {
    kicker: 'نموذج توقعات العائد الاستشاري',
    title: 'العائد المتوقع لتعبئة القوى العاملة والاستثمار العقاري',
    subtitle:
      'اضبط حجم الفريق ومسار التشغيل وقيمة العقار والتمويل والأفق الزمني لاستعراض العائد فورياً وإرفاقه مباشرة بطلب الاستشارة.',
    reset: 'إعادة ضبط',
    resetDone: 'تم الضبط',
    exportCsv: 'تصدير CSV',
    exported: 'تم الحفظ',
    attachBrief: 'إرفاق التوقع بالطلب',
    attachedBrief: 'تم الإرفاق بالطلب',
    tracks: {
      manpower: 'تعبئة القوى العاملة',
      'real-estate': 'الاستثمار العقاري',
      combined: 'محفظة مدمجة',
    },
    views: {
      trajectory: 'المسار التراكمي',
      drivers: 'محركات العائد',
      sensitivity: 'حساسية العائد %',
    },
    scenarios: {
      conservative: 'متحفظ',
      base: 'الأساسي',
      growth: 'نمو مرتفع',
    },
    criteriaHeading: 'معايير النموذج',
    scenarioLabel: 'سيناريو السوق',
    sectorLabel: 'القطاع والتخصص',
    corridorLabel: 'مسار التشغيل',
    headcountLabel: 'عدد الكوادر',
    personnelUnit: 'فرد',
    horizonLabel: 'مدة العقد',
    attritionLabel: 'معدل الدوران السنوي',
    assetClassLabel: 'فئة الأصل العقاري',
    capitalLabel: 'إجمالي قيمة العقار',
    holdingPeriodLabel: 'فترة الاحتفاظ',
    financingLabel: 'هيكل رأس المال',
    monthsShort: 'شهر',
    yearsShort: 'سنة',
    showLedger: 'عرض جدول التوقعات',
    hideLedger: 'إخفاء جدول التوقعات',
    disclaimer:
      'توقعات تخطيط استرشادية مبنية على مؤشرات مجموعة ماهي في بنغالورو ودبي. تخضع العوائد الفعلية لظروف السوق والتدقيق الرسمي.',
    syncListingBtn: 'تطبيق مؤشر العقار/الخدمة',
    syncedListingLabel: 'تم التطبيق',
    activeListingNote: 'العنصر المحدد من الكتالوج',
    kpis: {
      mpNetSavings: 'صافي الوفورات التراكمية',
      mpRoi: 'العائد التشغيلي المتوقع',
      mpPayback: 'نقطة التعادل',
      mpDaysSaved: 'تسريع التعبئة',
      reTotalValue: 'القيمة الصافية + التدفقات',
      reNetGain: 'صافي ربح الاستثمار',
      reTotalRoi: 'إجمالي العائد على الملكية',
      reNetYield: 'متوسط العائد السنوي',
      blNetGain: 'إجمالي الربح المدمج',
      blWeightedRoi: 'معدل العائد المرجّح',
      blManpowerGain: 'وفورات القوى العاملة',
      blRealEstateGain: 'أرباح العقارات',
    },
  },
};

function formatCompactAxis(convertedValue: number, currency: CurrencyCode): string {
  const abs = Math.abs(convertedValue);
  const sign = convertedValue < 0 ? '-' : '';
  const meta = CURRENCY_META[currency];

  if (currency === 'INR') {
    if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(1)}Cr`;
    if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(abs >= 1_000_000 ? 0 : 1)}L`;
    if (abs >= 1_000) return `${sign}₹${Math.round(abs / 1_000)}K`;
    return `${sign}₹${Math.round(abs)}`;
  }

  const prefix = meta.prefixCodeInFormat ? `${meta.symbol} ` : meta.symbol;
  if (abs >= 1_000_000) return `${sign}${prefix}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}${prefix}${Math.round(abs / 1_000)}K`;
  return `${sign}${prefix}${Math.round(abs)}`;
}

function formatTooltipCurrency(convertedValue: number, currency: CurrencyCode): string {
  const abs = Math.abs(convertedValue);
  const sign = convertedValue < 0 ? '-' : '';
  const meta = CURRENCY_META[currency];

  if (currency === 'INR') {
    if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(1)} L`;
    return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
  }

  const prefix = meta.prefixCodeInFormat ? `${meta.symbol} ` : meta.symbol;
  if (abs >= 1_000_000) return `${sign}${prefix}${(abs / 1_000_000).toFixed(2)}M`;
  return `${sign}${prefix}${Math.round(abs).toLocaleString('en-US')}`;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
  label?: string | number;
  currency: CurrencyCode;
  isDark: boolean;
  valueMode: 'currency' | 'percent';
}

function DeskRoiTooltip({
  active,
  payload,
  label,
  currency,
  isDark,
  valueMode,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      dir="ltr"
      className={`rounded-md border px-3.5 py-2.5 text-xs shadow-lg ${
        isDark
          ? 'bg-[#121417]/95 border-[#D69E56]/55 text-[#F7F7F4]'
          : 'bg-white/98 border-[#D9D8D0] text-[#121417]'
      }`}
    >
      <div className="font-mono font-bold text-[#9A5B13] dark:text-[#F2B766] mb-1.5 pb-1 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
        {label}
      </div>
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const numeric = Number(entry.value ?? 0);
          const display =
            valueMode === 'percent'
              ? `${numeric >= 0 ? '+' : ''}${numeric.toFixed(1)}%`
              : formatTooltipCurrency(numeric, currency);
          return (
            <div
              key={`${String(entry.dataKey ?? idx)}-${idx}`}
              className="flex items-center justify-between gap-5"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] opacity-90">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: entry.color ?? '#9A5B13' }}
                  aria-hidden="true"
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono font-semibold tabular-nums">{display}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function computeManpowerModel(params: {
  sector: ManpowerSector;
  corridor: ManpowerCorridor;
  headcount: number;
  horizonMonths: number;
  attritionPct: number;
  scenario: ScenarioKey;
}) {
  const sec = MANPOWER_SECTORS[params.sector];
  const cor = MANPOWER_CORRIDORS[params.corridor];
  const scen = SCENARIO_MULTIPLIERS[params.scenario];

  const attritionFactor = 0.72 + (params.attritionPct / 100) * 1.45;
  const monthlyMahiPayrollInr = Math.round(
    params.headcount * sec.monthlyPayrollPerWorkerInr * cor.costMultiplier
  );

  const monthlySourcingSavedInr = Math.round(
    params.headcount *
      sec.monthlySourcingSavedInr *
      cor.savingsMultiplier *
      scen.manpowerSavings *
      (0.84 + params.attritionPct / 130)
  );
  const monthlyComplianceSavedInr = Math.round(
    params.headcount *
      sec.monthlyComplianceSavedInr *
      cor.savingsMultiplier *
      scen.manpowerSavings *
      attritionFactor
  );
  const monthlyDowntimeSavedInr = Math.round(
    params.headcount *
      1_850 *
      sec.vacancyDowntimeFactor *
      cor.savingsMultiplier *
      scen.manpowerSavings
  );
  const monthlyAttritionSavedInr = Math.round(
    (params.headcount *
      (params.attritionPct / 100) *
      sec.monthlyPayrollPerWorkerInr *
      cor.costMultiplier *
      0.85 *
      (sec.baseTurnoverDropPct / 100) *
      scen.manpowerSavings) /
      12
  );

  const grossMonthlySavingsInr =
    monthlySourcingSavedInr +
    monthlyComplianceSavedInr +
    monthlyDowntimeSavedInr +
    monthlyAttritionSavedInr;

  const setupFeeInr = Math.round(monthlyMahiPayrollInr * cor.setupBufferMonths * 0.28);
  const totalNetSavingsInr = Math.max(0, grossMonthlySavingsInr * params.horizonMonths - setupFeeInr);
  const totalMahiSpendInr = monthlyMahiPayrollInr * params.horizonMonths + setupFeeInr;
  const totalConventionalSpendInr = totalMahiSpendInr + totalNetSavingsInr;

  const roiPct = (totalNetSavingsInr / Math.max(1, totalMahiSpendInr)) * 100;
  const paybackMonths = Math.max(
    1,
    Math.min(params.horizonMonths, Number((setupFeeInr / Math.max(1, grossMonthlySavingsInr) + 1.1).toFixed(1)))
  );
  const daysSaved = Math.round(
    sec.baseDaysSaved + cor.daysBonus + (params.scenario === 'growth' ? 5 : params.scenario === 'conservative' ? -3 : 0)
  );

  return {
    monthlyMahiPayrollInr,
    grossMonthlySavingsInr,
    setupFeeInr,
    totalNetSavingsInr,
    totalMahiSpendInr,
    totalConventionalSpendInr,
    roiPct,
    paybackMonths,
    daysSaved,
    pillarsAnnualInr: {
      sourcing: monthlySourcingSavedInr * 12,
      attrition: monthlyAttritionSavedInr * 12,
      compliance: monthlyComplianceSavedInr * 12,
      downtime: monthlyDowntimeSavedInr * 12,
    },
  };
}

function computeRealEstateSeries(params: {
  asset: RealEstateAsset;
  capitalInr: number;
  horizonYears: number;
  financing: FinancingMode;
  scenario: ScenarioKey;
}) {
  const assetProfile = REAL_ESTATE_ASSETS[params.asset];
  const fin = FINANCING_MODES[params.financing];
  const scen = SCENARIO_MULTIPLIERS[params.scenario];

  const appreciationRate = Math.max(3.5, assetProfile.baseAppreciationPct + scen.appreciationDelta) / 100;
  const grossYieldRate = Math.max(0.8, assetProfile.baseGrossYieldPct + scen.yieldDelta) / 100;
  const opexRate = assetProfile.operatingExpensePct / 100;

  const initialEquityInr = Math.round(params.capitalInr * fin.equityRatio);
  const initialDebtInr = Math.round(params.capitalInr * (1 - fin.equityRatio));
  // Advisory sourcing edge captured at acquisition
  const dayOneAdvisoryEdgeInr = Math.round(params.capitalInr * (assetProfile.advisoryDiscountPct / 100));

  const annualPrincipalPaydown = initialDebtInr > 0 ? initialDebtInr / Math.max(12, params.horizonYears + 5) : 0;

  let cumulativeNetRentInr = 0;
  let cumulativeDebtServiceInr = 0;
  let cumulativeOpexInr = 0;
  let remainingDebtInr = initialDebtInr;

  const rows: {
    year: number;
    label: string;
    propertyValueInr: number;
    equityValueInr: number;
    totalWealthInr: number;
    netGainInr: number;
    annualAppreciationInr: number;
    annualNetRentInr: number;
    annualInterestInr: number;
    cumulativeRentInr: number;
    roiPct: number;
  }[] = [];

  let prevPropertyVal = params.capitalInr;

  for (let yr = 1; yr <= params.horizonYears; yr++) {
    const propertyValueInr = Math.round(
      (params.capitalInr + dayOneAdvisoryEdgeInr * (yr === 1 ? 0.5 : 1)) *
        Math.pow(1 + appreciationRate, yr)
    );
    const annualAppreciationInr = Math.max(0, propertyValueInr - prevPropertyVal);
    prevPropertyVal = propertyValueInr;

    const grossRent = Math.round(propertyValueInr * grossYieldRate * scen.occupancyFactor);
    const annualOpex = Math.round(propertyValueInr * opexRate);
    const annualInterest = Math.round(remainingDebtInr * (fin.debtRatePct / 100));
    remainingDebtInr = Math.max(0, Math.round(remainingDebtInr - annualPrincipalPaydown));

    const annualNetRentInr = grossRent - annualOpex;
    cumulativeNetRentInr += annualNetRentInr;
    cumulativeOpexInr += annualOpex;
    cumulativeDebtServiceInr += annualInterest;

    const equityValueInr = Math.max(0, propertyValueInr - remainingDebtInr);
    const totalWealthInr = equityValueInr + cumulativeNetRentInr - cumulativeDebtServiceInr;
    const netGainInr = totalWealthInr - initialEquityInr;
    const roiPct = (netGainInr / Math.max(1, initialEquityInr)) * 100;

    rows.push({
      year: yr,
      label: `Yr ${yr}`,
      propertyValueInr,
      equityValueInr,
      totalWealthInr,
      netGainInr,
      annualAppreciationInr,
      annualNetRentInr,
      annualInterestInr: annualInterest,
      cumulativeRentInr: cumulativeNetRentInr,
      roiPct,
    });
  }

  const finalRow = rows[rows.length - 1];
  const multiple = finalRow.totalWealthInr / Math.max(1, initialEquityInr);
  const cagrPct =
    multiple > 0 ? (Math.pow(multiple, 1 / params.horizonYears) - 1) * 100 : 0;
  const avgNetYieldPct =
    ((cumulativeNetRentInr / params.horizonYears) / Math.max(1, params.capitalInr)) * 100;

  return {
    initialEquityInr,
    initialDebtInr,
    dayOneAdvisoryEdgeInr,
    cumulativeNetRentInr,
    cumulativeDebtServiceInr,
    cumulativeOpexInr,
    finalRow,
    multiple,
    cagrPct,
    avgNetYieldPct,
    rows,
  };
}

export function ConsultationRoiVisualizer({
  activeDivision,
  preselectedItem,
  onAttachProjection,
  onLiveSnapshotChange,
}: ConsultationRoiVisualizerProps) {
  const { language } = useLanguage();
  const { currency } = useCurrency();
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const gradientPrefix = useId().replace(/:/g, '');
  const copy = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';

  const [track, setTrack] = useState<RoiTrack>(() => {
    if (activeDivision === 'real-estate') return 'real-estate';
    if (activeDivision === 'multi-division') return 'combined';
    return 'manpower';
  });
  const [chartView, setChartView] = useState<ChartViewMode>('trajectory');
  const [scenario, setScenario] = useState<ScenarioKey>(DEFAULT_STATE.scenario);

  // Manpower criteria
  const [manpowerSector, setManpowerSector] = useState<ManpowerSector>(DEFAULT_STATE.manpowerSector);
  const [manpowerCorridor, setManpowerCorridor] = useState<ManpowerCorridor>(
    DEFAULT_STATE.manpowerCorridor
  );
  const [headcount, setHeadcount] = useState<number>(DEFAULT_STATE.headcount);
  const [manpowerHorizon, setManpowerHorizon] = useState<ManpowerHorizonMonths>(
    DEFAULT_STATE.manpowerHorizon
  );
  const [attritionPct, setAttritionPct] = useState<number>(DEFAULT_STATE.attritionPct);

  // Real Estate criteria
  const [realEstateAsset, setRealEstateAsset] = useState<RealEstateAsset>(
    DEFAULT_STATE.realEstateAsset
  );
  const [capitalInr, setCapitalInr] = useState<number>(DEFAULT_STATE.capitalInr);
  const [realEstateHorizon, setRealEstateHorizon] = useState<RealEstateHorizonYears>(
    DEFAULT_STATE.realEstateHorizon
  );
  const [financing, setFinancing] = useState<FinancingMode>(DEFAULT_STATE.financing);

  // Blended criteria
  const [blendedHorizon, setBlendedHorizon] = useState<BlendedHorizonYears>(
    DEFAULT_STATE.blendedHorizon
  );

  // UI feedback states
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [justAttached, setJustAttached] = useState(false);
  const [justExported, setJustExported] = useState(false);
  const [justReset, setJustReset] = useState(false);
  const [syncedListingCode, setSyncedListingCode] = useState<string | null>(null);

  // Synchronize default track when ConsultationDesk division selector changes
  useEffect(() => {
    if (activeDivision === 'manpower') {
      setTrack('manpower');
    } else if (activeDivision === 'real-estate') {
      setTrack('real-estate');
    } else if (activeDivision === 'multi-division') {
      setTrack('combined');
    }
  }, [activeDivision]);

  useEffect(() => {
    if (!justAttached) return;
    const t = window.setTimeout(() => setJustAttached(false), 2600);
    return () => window.clearTimeout(t);
  }, [justAttached]);

  useEffect(() => {
    if (!justExported) return;
    const t = window.setTimeout(() => setJustExported(false), 2200);
    return () => window.clearTimeout(t);
  }, [justExported]);

  useEffect(() => {
    if (!justReset) return;
    const t = window.setTimeout(() => setJustReset(false), 1800);
    return () => window.clearTimeout(t);
  }, [justReset]);

  const canSyncPreselectedItem =
    preselectedItem &&
    (preselectedItem.division === 'manpower' || preselectedItem.division === 'real-estate') &&
    Boolean(preselectedItem.estimateRangeInr);

  const handleSyncPreselectedItem = () => {
    if (!preselectedItem?.estimateRangeInr) return;
    const midInr = Math.round(
      (preselectedItem.estimateRangeInr.minInr + preselectedItem.estimateRangeInr.maxInr) / 2
    );

    if (preselectedItem.division === 'real-estate') {
      setTrack('real-estate');
      const clampedCapital = Math.min(300_000_000, Math.max(5_000_000, Math.round(midInr / 500_000) * 500_000));
      setCapitalInr(clampedCapital);
      const titleLower = preselectedItem.title.toLowerCase();
      if (titleLower.includes('villa') || titleLower.includes('plot')) {
        setRealEstateAsset('villa-plots');
      } else if (titleLower.includes('warehouse') || titleLower.includes('industrial') || titleLower.includes('logistics')) {
        setRealEstateAsset('industrial-park');
      } else if (titleLower.includes('office') || titleLower.includes('lease') || titleLower.includes('floor')) {
        setRealEstateAsset('commercial-lease');
      } else {
        setRealEstateAsset('airport-land');
      }
      setSyncedListingCode(preselectedItem.referenceCode);
    } else if (preselectedItem.division === 'manpower') {
      setTrack('manpower');
      const titleLower = preselectedItem.title.toLowerCase();
      let nextSec: ManpowerSector = 'construction';
      if (titleLower.includes('factory') || titleLower.includes('cnc') || titleLower.includes('manufacturing')) {
        nextSec = 'manufacturing';
      } else if (titleLower.includes('warehouse') || titleLower.includes('logistics') || titleLower.includes('fleet')) {
        nextSec = 'logistics';
      } else if (titleLower.includes('facility') || titleLower.includes('security') || titleLower.includes('campus')) {
        nextSec = 'facility';
      }
      setManpowerSector(nextSec);
      setAttritionPct(MANPOWER_SECTORS[nextSec].defaultAttritionPct);
      const inferredHeadcount = Math.min(
        500,
        Math.max(15, Math.round(midInr / MANPOWER_SECTORS[nextSec].monthlyPayrollPerWorkerInr / 5) * 5)
      );
      setHeadcount(inferredHeadcount);
      setSyncedListingCode(preselectedItem.referenceCode);
    }
  };

  const isModified =
    scenario !== DEFAULT_STATE.scenario ||
    manpowerSector !== DEFAULT_STATE.manpowerSector ||
    manpowerCorridor !== DEFAULT_STATE.manpowerCorridor ||
    headcount !== DEFAULT_STATE.headcount ||
    manpowerHorizon !== DEFAULT_STATE.manpowerHorizon ||
    attritionPct !== DEFAULT_STATE.attritionPct ||
    realEstateAsset !== DEFAULT_STATE.realEstateAsset ||
    capitalInr !== DEFAULT_STATE.capitalInr ||
    realEstateHorizon !== DEFAULT_STATE.realEstateHorizon ||
    financing !== DEFAULT_STATE.financing ||
    blendedHorizon !== DEFAULT_STATE.blendedHorizon;

  const handleReset = () => {
    setScenario(DEFAULT_STATE.scenario);
    setManpowerSector(DEFAULT_STATE.manpowerSector);
    setManpowerCorridor(DEFAULT_STATE.manpowerCorridor);
    setHeadcount(DEFAULT_STATE.headcount);
    setManpowerHorizon(DEFAULT_STATE.manpowerHorizon);
    setAttritionPct(DEFAULT_STATE.attritionPct);
    setRealEstateAsset(DEFAULT_STATE.realEstateAsset);
    setCapitalInr(DEFAULT_STATE.capitalInr);
    setRealEstateHorizon(DEFAULT_STATE.realEstateHorizon);
    setFinancing(DEFAULT_STATE.financing);
    setBlendedHorizon(DEFAULT_STATE.blendedHorizon);
    setSyncedListingCode(null);
    setJustReset(true);
  };

  // Compute Manpower series & metrics
  const manpowerData = useMemo(() => {
    const summary = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: manpowerHorizon,
      attritionPct,
      scenario,
    });

    const cons = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: manpowerHorizon,
      attritionPct,
      scenario: 'conservative',
    });
    const base = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: manpowerHorizon,
      attritionPct,
      scenario: 'base',
    });
    const growth = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: manpowerHorizon,
      attritionPct,
      scenario: 'growth',
    });

    const stepMonths = manpowerHorizon === 12 ? 1 : manpowerHorizon === 24 ? 2 : manpowerHorizon === 36 ? 3 : 6;
    const trajectory: {
      period: string;
      conventional: number;
      mahi: number;
      netSavings: number;
      conventionalInr: number;
      mahiInr: number;
      netSavingsInr: number;
      roiPct: number;
    }[] = [];

    const sensitivity: {
      period: string;
      conservative: number;
      base: number;
      growth: number;
    }[] = [];

    for (let m = stepMonths; m <= manpowerHorizon; m += stepMonths) {
      const ramp = Math.min(1, 0.72 + (m / Math.max(6, manpowerHorizon * 0.25)) * 0.28);
      const mahiCumInr = summary.monthlyMahiPayrollInr * m + summary.setupFeeInr;
      const netCumInr = Math.round(summary.grossMonthlySavingsInr * m * ramp - summary.setupFeeInr);
      const convCumInr = mahiCumInr + Math.max(0, netCumInr);
      const roiPct = Number(((netCumInr / Math.max(1, mahiCumInr)) * 100).toFixed(1));

      const label = manpowerHorizon >= 36 && m % 12 === 0 ? `Yr ${m / 12}` : `M${m}`;
      trajectory.push({
        period: label,
        conventional: convertFromInr(convCumInr, currency),
        mahi: convertFromInr(mahiCumInr, currency),
        netSavings: convertFromInr(Math.max(0, netCumInr), currency),
        conventionalInr: convCumInr,
        mahiInr: mahiCumInr,
        netSavingsInr: netCumInr,
        roiPct,
      });

      const consNet = cons.grossMonthlySavingsInr * m * ramp - cons.setupFeeInr;
      const baseNet = base.grossMonthlySavingsInr * m * ramp - base.setupFeeInr;
      const growthNet = growth.grossMonthlySavingsInr * m * ramp - growth.setupFeeInr;
      const denom = Math.max(1, mahiCumInr);
      sensitivity.push({
        period: label,
        conservative: Number(((consNet / denom) * 100).toFixed(1)),
        base: Number(((baseNet / denom) * 100).toFixed(1)),
        growth: Number(((growthNet / denom) * 100).toFixed(1)),
      });
    }

    const scaleYears = manpowerHorizon / 12;
    const drivers = [
      {
        name: 'Sourcing & Testing',
        conventional: convertFromInr(Math.round(summary.pillarsAnnualInr.sourcing * 1.48 * scaleYears), currency),
        mahi: convertFromInr(Math.round(summary.pillarsAnnualInr.sourcing * 0.48 * scaleYears), currency),
        saved: convertFromInr(Math.round(summary.pillarsAnnualInr.sourcing * scaleYears), currency),
      },
      {
        name: 'Attrition Re-Hire',
        conventional: convertFromInr(Math.round(summary.pillarsAnnualInr.attrition * 1.72 * scaleYears), currency),
        mahi: convertFromInr(Math.round(summary.pillarsAnnualInr.attrition * 0.72 * scaleYears), currency),
        saved: convertFromInr(Math.round(summary.pillarsAnnualInr.attrition * scaleYears), currency),
      },
      {
        name: 'Statutory & Visa',
        conventional: convertFromInr(Math.round(summary.pillarsAnnualInr.compliance * 1.56 * scaleYears), currency),
        mahi: convertFromInr(Math.round(summary.pillarsAnnualInr.compliance * 0.56 * scaleYears), currency),
        saved: convertFromInr(Math.round(summary.pillarsAnnualInr.compliance * scaleYears), currency),
      },
      {
        name: 'Downtime Avoided',
        conventional: convertFromInr(Math.round(summary.pillarsAnnualInr.downtime * 1.38 * scaleYears), currency),
        mahi: convertFromInr(Math.round(summary.pillarsAnnualInr.downtime * 0.38 * scaleYears), currency),
        saved: convertFromInr(Math.round(summary.pillarsAnnualInr.downtime * scaleYears), currency),
      },
    ];

    return { summary, trajectory, drivers, sensitivity };
  }, [manpowerSector, manpowerCorridor, headcount, manpowerHorizon, attritionPct, scenario, currency]);

  // Compute Real Estate series & metrics
  const realEstateData = useMemo(() => {
    const active = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: realEstateHorizon,
      financing,
      scenario,
    });
    const cons = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: realEstateHorizon,
      financing,
      scenario: 'conservative',
    });
    const base = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: realEstateHorizon,
      financing,
      scenario: 'base',
    });
    const growth = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: realEstateHorizon,
      financing,
      scenario: 'growth',
    });

    const initialEquityConverted = convertFromInr(active.initialEquityInr, currency);

    const trajectory = active.rows.map((row) => ({
      period: row.label,
      equityValue: convertFromInr(row.equityValueInr, currency),
      totalWealth: convertFromInr(row.totalWealthInr, currency),
      cumulativeRent: convertFromInr(row.cumulativeRentInr, currency),
      initialEquity: initialEquityConverted,
      raw: row,
    }));

    const drivers = active.rows.map((row) => ({
      name: row.label,
      appreciation: convertFromInr(row.annualAppreciationInr, currency),
      netRent: convertFromInr(row.annualNetRentInr, currency),
      interestCost: convertFromInr(row.annualInterestInr, currency),
    }));

    const sensitivity = active.rows.map((row, idx) => ({
      period: row.label,
      conservative: Number(cons.rows[idx].roiPct.toFixed(1)),
      base: Number(base.rows[idx].roiPct.toFixed(1)),
      growth: Number(growth.rows[idx].roiPct.toFixed(1)),
    }));

    return { active, initialEquityConverted, trajectory, drivers, sensitivity };
  }, [realEstateAsset, capitalInr, realEstateHorizon, financing, scenario, currency]);

  // Compute Blended Portfolio comparison
  const blendedData = useMemo(() => {
    const mp = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: blendedHorizon * 12,
      attritionPct,
      scenario,
    });
    const re = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: blendedHorizon,
      financing,
      scenario,
    });

    const mpCons = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: blendedHorizon * 12,
      attritionPct,
      scenario: 'conservative',
    });
    const mpBase = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: blendedHorizon * 12,
      attritionPct,
      scenario: 'base',
    });
    const mpGrowth = computeManpowerModel({
      sector: manpowerSector,
      corridor: manpowerCorridor,
      headcount,
      horizonMonths: blendedHorizon * 12,
      attritionPct,
      scenario: 'growth',
    });

    const reCons = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: blendedHorizon,
      financing,
      scenario: 'conservative',
    });
    const reBase = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: blendedHorizon,
      financing,
      scenario: 'base',
    });
    const reGrowth = computeRealEstateSeries({
      asset: realEstateAsset,
      capitalInr,
      horizonYears: blendedHorizon,
      financing,
      scenario: 'growth',
    });

    const trajectory = re.rows.map((row, idx) => {
      const yr = idx + 1;
      const mpGainInr = Math.max(0, Math.round(mp.grossMonthlySavingsInr * yr * 12 - mp.setupFeeInr));
      const reGainInr = Math.max(0, row.netGainInr);
      const totalGainInr = mpGainInr + reGainInr;
      const deployedInr = re.initialEquityInr + mp.monthlyMahiPayrollInr * yr * 12 + mp.setupFeeInr;
      return {
        period: `Yr ${yr}`,
        manpowerGain: convertFromInr(mpGainInr, currency),
        realEstateGain: convertFromInr(reGainInr, currency),
        combinedGain: convertFromInr(totalGainInr, currency),
        mpGainInr,
        reGainInr,
        totalGainInr,
        weightedRoiPct: Number(((totalGainInr / Math.max(1, deployedInr)) * 100).toFixed(1)),
      };
    });

    const drivers = re.rows.map((row, idx) => {
      const yr = idx + 1;
      const annualMpInr = Math.round(
        mp.grossMonthlySavingsInr * 12 - (yr === 1 ? mp.setupFeeInr : 0)
      );
      const annualReInr = Math.max(
        0,
        row.annualAppreciationInr + row.annualNetRentInr - row.annualInterestInr
      );
      return {
        name: `Yr ${yr}`,
        manpowerAnnual: convertFromInr(Math.max(0, annualMpInr), currency),
        realEstateAnnual: convertFromInr(annualReInr, currency),
      };
    });

    const sensitivity = re.rows.map((_, idx) => {
      const yr = idx + 1;
      const denom = Math.max(1, re.initialEquityInr + mp.monthlyMahiPayrollInr * yr * 12 + mp.setupFeeInr);
      const cGain = (mpCons.grossMonthlySavingsInr * yr * 12 - mpCons.setupFeeInr) + reCons.rows[idx].netGainInr;
      const bGain = (mpBase.grossMonthlySavingsInr * yr * 12 - mpBase.setupFeeInr) + reBase.rows[idx].netGainInr;
      const gGain = (mpGrowth.grossMonthlySavingsInr * yr * 12 - mpGrowth.setupFeeInr) + reGrowth.rows[idx].netGainInr;
      return {
        period: `Yr ${yr}`,
        conservative: Number(((cGain / denom) * 100).toFixed(1)),
        base: Number(((bGain / denom) * 100).toFixed(1)),
        growth: Number(((gGain / denom) * 100).toFixed(1)),
      };
    });

    const combinedNetGainInr = mp.totalNetSavingsInr + re.finalRow.netGainInr;
    const totalDeployedInr = mp.totalMahiSpendInr + re.initialEquityInr;
    const weightedRoiPct = (combinedNetGainInr / Math.max(1, totalDeployedInr)) * 100;

    return {
      mp,
      re,
      combinedNetGainInr,
      totalDeployedInr,
      weightedRoiPct,
      trajectory,
      drivers,
      sensitivity,
    };
  }, [
    manpowerSector,
    manpowerCorridor,
    headcount,
    attritionPct,
    realEstateAsset,
    capitalInr,
    financing,
    blendedHorizon,
    scenario,
    currency,
  ]);

  // Colors aligned strictly with Mahi Group obsidian / antique-gold / emerald visual language
  const axisTickColor = isDark ? '#A8AFB9' : '#4B515C';
  const gridStrokeColor = isDark ? '#262B33' : '#E3E2DC';
  const goldColor = isDark ? '#E5B06B' : '#9A5B13';
  const emeraldColor = isDark ? '#5BD68D' : '#1E6B43';
  const slateColor = isDark ? '#9CA3AF' : '#525866';
  const blueColor = isDark ? '#60A5FA' : '#2563EB';
  const amberAlertColor = isDark ? '#F59E0B' : '#B45309';

  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = 'Mahi-Group-ROI-Projection.csv';

    if (track === 'manpower') {
      headers = [
        'Period',
        `Conventional Cost (${currency})`,
        `Mahi Turnkey Cost (${currency})`,
        `Cumulative Net Savings (${currency})`,
        'Efficiency ROI (%)',
      ];
      rows = manpowerData.trajectory.map((r) => [
        r.period,
        r.conventional,
        r.mahi,
        r.netSavings,
        `${r.roiPct}%`,
      ]);
      filename = `Mahi-Manpower-ROI-${headcount}pax-${manpowerHorizon}m-${currency}.csv`;
    } else if (track === 'real-estate') {
      headers = [
        'Year',
        `Property Value (${currency})`,
        `Net Equity Value (${currency})`,
        `Cumulative Net Rental (${currency})`,
        `Projected Total Value (${currency})`,
        `Net Gain (${currency})`,
        'Return on Equity (%)',
      ];
      rows = realEstateData.active.rows.map((r) => [
        r.label,
        convertFromInr(r.propertyValueInr, currency),
        convertFromInr(r.equityValueInr, currency),
        convertFromInr(r.cumulativeRentInr, currency),
        convertFromInr(r.totalWealthInr, currency),
        convertFromInr(r.netGainInr, currency),
        `${r.roiPct.toFixed(1)}%`,
      ]);
      filename = `Mahi-RealEstate-ROI-${realEstateAsset}-${realEstateHorizon}yr-${currency}.csv`;
    } else {
      headers = [
        'Year',
        `Manpower Net Savings (${currency})`,
        `Real Estate Net Gain (${currency})`,
        `Combined Net Gain (${currency})`,
        'Blended Return Rate (%)',
      ];
      rows = blendedData.trajectory.map((r) => [
        r.period,
        r.manpowerGain,
        r.realEstateGain,
        r.combinedGain,
        `${r.weightedRoiPct}%`,
      ]);
      filename = `Mahi-Blended-ROI-${blendedHorizon}yr-${currency}.csv`;
    }

    const csvString = [headers, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([`\uFEFF${csvString}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setJustExported(true);
  };

  const currentSnapshot = useMemo<RoiProjectionSnapshot>(() => {
    const formatCompactConverted = (val: number) => {
      const prefix = CURRENCY_META[currency].code;
      const abs = Math.abs(val);
      const sign = val < 0 ? '-' : '';
      if (abs >= 1_000_000_000) return `${sign}${prefix} ${(abs / 1_000_000_000).toFixed(1)}B`;
      if (abs >= 1_000_000) return `${sign}${prefix} ${(abs / 1_000_000).toFixed(1)}M`;
      if (abs >= 1_000) return `${sign}${prefix} ${(abs / 1_000).toFixed(0)}k`;
      return `${sign}${prefix} ${Math.round(abs)}`;
    };

    const pickSampled = <T,>(arr: T[], maxCount: number): T[] => {
      if (arr.length <= maxCount) return arr;
      const out: T[] = [];
      const step = (arr.length - 1) / (maxCount - 1);
      for (let i = 0; i < maxCount; i++) {
        out.push(arr[Math.round(i * step)]);
      }
      return out;
    };

    if (track === 'manpower') {
      const savingsText = formatCurrencyFromInr(manpowerData.summary.totalNetSavingsInr, currency);
      const roiLabel = `+${manpowerData.summary.roiPct.toFixed(1)}% ROI`;
      const criteria = `${headcount} personnel · ${MANPOWER_SECTORS[manpowerSector].label} · ${MANPOWER_CORRIDORS[manpowerCorridor].label} · ${manpowerHorizon} mo (${copy.scenarios[scenario]})`;
      const sampled = pickSampled(manpowerData.trajectory, 6);
      return {
        track: 'manpower',
        trackLabel: 'Manpower Mobilization',
        scenarioLabel: copy.scenarios[scenario],
        headlineMetric: savingsText,
        roiPctLabel: roiLabel,
        criteriaSummary: criteria,
        currency,
        briefText: `[Projected ROI Attached — Manpower Mobilization | ${currency}]\nCriteria: ${criteria}\nBaseline Attrition: ${attritionPct}%\nProjected Cumulative Net Savings: ${savingsText} (${roiLabel})\nEstimated Breakeven: Month ${manpowerData.summary.paybackMonths} · Speed Gain: ${manpowerData.summary.daysSaved} days faster`,
        metrics: [
          {
            label: 'Cumulative Net Savings',
            value: savingsText,
            sublabel: `${manpowerHorizon}-month horizon`,
            emphasis: 'positive',
          },
          {
            label: 'Projected ROI',
            value: `+${manpowerData.summary.roiPct.toFixed(1)}%`,
            sublabel: `${copy.scenarios[scenario]} scenario`,
            emphasis: 'gold',
          },
          {
            label: 'Estimated Breakeven',
            value: `Month ${manpowerData.summary.paybackMonths}`,
            sublabel: `Baseline attrition ${attritionPct}%`,
          },
          {
            label: 'Mobilization Speed Gain',
            value: `${manpowerData.summary.daysSaved} Days`,
            sublabel: `${headcount} certified personnel`,
          },
        ],
        chartTitle: `CUMULATIVE NET SAVINGS TRAJECTORY (${currency})`,
        chartBars: sampled.map((r) => ({
          label: r.period,
          value: Math.max(0, r.netSavings),
          formatted: formatCompactConverted(r.netSavings),
        })),
        ledgerHeaders: [
          'Period',
          `Conventional (${currency})`,
          `Mahi Managed (${currency})`,
          `Net Savings (${currency})`,
          'ROI %',
        ],
        ledgerRows: sampled.map((r) => [
          r.period,
          formatCompactConverted(r.conventional),
          formatCompactConverted(r.mahi),
          formatCompactConverted(r.netSavings),
          `${r.roiPct}%`,
        ]),
      };
    }

    if (track === 'real-estate') {
      const gainText = formatCurrencyFromInr(realEstateData.active.finalRow.netGainInr, currency);
      const totalValText = formatCurrencyFromInr(realEstateData.active.finalRow.totalWealthInr, currency);
      const equityText = formatCurrencyFromInr(realEstateData.active.initialEquityInr, currency);
      const capText = formatCurrencyFromInr(capitalInr, currency);
      const roiLabel = `+${realEstateData.active.finalRow.roiPct.toFixed(1)}% ROE (${realEstateData.active.cagrPct.toFixed(1)}% CAGR)`;
      const criteria = `${REAL_ESTATE_ASSETS[realEstateAsset].label} · ${capText} · ${FINANCING_MODES[financing].shortLabel} · ${realEstateHorizon} yrs (${copy.scenarios[scenario]})`;
      const sampled = pickSampled(realEstateData.active.rows, 6);
      return {
        track: 'real-estate',
        trackLabel: 'Real Estate Investment',
        scenarioLabel: copy.scenarios[scenario],
        headlineMetric: gainText,
        roiPctLabel: roiLabel,
        criteriaSummary: criteria,
        currency,
        briefText: `[Projected ROI Attached — Real Estate Investment | ${currency}]\nCriteria: ${criteria}\nInitial Equity Deployed: ${equityText}\nProjected Total Value: ${totalValText} · Net Gain: ${gainText}\nReturn Profile: ${roiLabel} · Avg Net Yield: ${realEstateData.active.avgNetYieldPct.toFixed(1)}%/yr`,
        metrics: [
          {
            label: 'Projected Net Gain',
            value: gainText,
            sublabel: `${realEstateHorizon}-year hold`,
            emphasis: 'positive',
          },
          {
            label: 'Return on Equity',
            value: `+${realEstateData.active.finalRow.roiPct.toFixed(1)}%`,
            sublabel: `${realEstateData.active.cagrPct.toFixed(1)}% CAGR`,
            emphasis: 'gold',
          },
          {
            label: 'Initial Equity',
            value: equityText,
            sublabel: FINANCING_MODES[financing].shortLabel,
          },
          {
            label: 'Total Projected Value',
            value: totalValText,
            sublabel: `Avg yield ${realEstateData.active.avgNetYieldPct.toFixed(1)}%/yr`,
          },
        ],
        chartTitle: `PROJECTED TOTAL WEALTH BY YEAR (${currency})`,
        chartBars: sampled.map((r) => ({
          label: r.label,
          value: Math.max(0, convertFromInr(r.totalWealthInr, currency)),
          formatted: formatCurrencyFromInr(r.totalWealthInr, currency),
        })),
        ledgerHeaders: [
          'Year',
          `Property Value`,
          `Cum. Rental`,
          `Net Gain`,
          'ROE %',
        ],
        ledgerRows: sampled.map((r) => [
          r.label,
          formatCurrencyFromInr(r.propertyValueInr, currency),
          formatCurrencyFromInr(r.cumulativeRentInr, currency),
          formatCurrencyFromInr(r.netGainInr, currency),
          `${r.roiPct.toFixed(1)}%`,
        ]),
      };
    }

    const gainText = formatCurrencyFromInr(blendedData.combinedNetGainInr, currency);
    const mpText = formatCurrencyFromInr(blendedData.mp.totalNetSavingsInr, currency);
    const reText = formatCurrencyFromInr(blendedData.re.finalRow.netGainInr, currency);
    const roiLabel = `+${blendedData.weightedRoiPct.toFixed(1)}% Blended ROI`;
    const criteria = `${headcount} personnel (${MANPOWER_SECTORS[manpowerSector].label}) + ${formatCurrencyFromInr(capitalInr, currency)} (${REAL_ESTATE_ASSETS[realEstateAsset].label}) · ${blendedHorizon} yrs (${copy.scenarios[scenario]})`;
    const sampled = pickSampled(blendedData.trajectory, 6);
    return {
      track: 'combined',
      trackLabel: 'Blended Multi-Division Portfolio',
      scenarioLabel: copy.scenarios[scenario],
      headlineMetric: gainText,
      roiPctLabel: roiLabel,
      criteriaSummary: criteria,
      currency,
      briefText: `[Projected ROI Attached — Blended Portfolio | ${currency}]\nCriteria: ${criteria}\nManpower Net Savings: ${mpText}\nReal Estate Net Gain: ${reText}\nCombined Projected Net Gain: ${gainText} (${roiLabel})`,
      metrics: [
        {
          label: 'Combined Net Gain',
          value: gainText,
          sublabel: `${blendedHorizon}-year blended`,
          emphasis: 'positive',
        },
        {
          label: 'Blended ROI',
          value: `+${blendedData.weightedRoiPct.toFixed(1)}%`,
          sublabel: `${copy.scenarios[scenario]} scenario`,
          emphasis: 'gold',
        },
        {
          label: 'Manpower Savings',
          value: mpText,
          sublabel: `${headcount} personnel`,
        },
        {
          label: 'Real Estate Gain',
          value: reText,
          sublabel: REAL_ESTATE_ASSETS[realEstateAsset].label,
        },
      ],
      chartTitle: `COMBINED PORTFOLIO NET GAIN (${currency})`,
      chartBars: sampled.map((r) => ({
        label: r.period,
        value: Math.max(0, r.combinedGain),
        formatted: formatCompactConverted(r.combinedGain),
      })),
      ledgerHeaders: [
        'Year',
        `Manpower (${currency})`,
        `Real Estate (${currency})`,
        `Combined (${currency})`,
        'Blended %',
      ],
      ledgerRows: sampled.map((r) => [
        r.period,
        formatCompactConverted(r.manpowerGain),
        formatCompactConverted(r.realEstateGain),
        formatCompactConverted(r.combinedGain),
        `${r.weightedRoiPct}%`,
      ]),
    };
  }, [
    track,
    currency,
    headcount,
    manpowerSector,
    manpowerCorridor,
    manpowerHorizon,
    attritionPct,
    scenario,
    copy.scenarios,
    manpowerData,
    realEstateData,
    realEstateAsset,
    capitalInr,
    financing,
    realEstateHorizon,
    blendedData,
    blendedHorizon,
  ]);

  useEffect(() => {
    onLiveSnapshotChange?.(currentSnapshot);
  }, [currentSnapshot, onLiveSnapshotChange]);

  const handleAttachToBrief = () => {
    onAttachProjection(currentSnapshot);
    setJustAttached(true);
  };

  const trackLabelIcon = (tKey: RoiTrack) => {
    if (tKey === 'manpower') return Users;
    if (tKey === 'real-estate') return Building2;
    return Layers;
  };

  return (
    <div
      id="consultation-roi-visualizer"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mt-10 scroll-mt-24 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#F7F7F4] dark:bg-[#111418] p-5 sm:p-7 lg:p-8"
    >
      {/* Top Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5 pb-6 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide">
            {copy.kicker}
            <span aria-hidden="true"> · </span>
            <span className="font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
              {CURRENCY_META[currency].rateLabel}
            </span>
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance">
            {copy.title}
          </h3>
          <p className="text-xs sm:text-sm text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <CurrencyToggle layoutId="consultation-roi-currency-toggle" compact />
          <button
            type="button"
            onClick={handleReset}
            disabled={!isModified && !justReset}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              justReset
                ? 'bg-[#EEF6F1] dark:bg-[#13261C] text-[#1E6B43] dark:text-[#5BD68D] border-[#1E6B43]/40 dark:border-[#5BD68D]/40'
                : isModified
                  ? 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] cursor-pointer'
                  : 'bg-transparent text-[#7A808C] dark:text-[#6B7280] border-[#E3E2DC] dark:border-[#242830] cursor-not-allowed opacity-70'
            }`}
          >
            {justReset ? (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            )}
            <span>{justReset ? copy.resetDone : copy.reset}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
          >
            {justExported ? (
              <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            )}
            <span>{justExported ? copy.exported : copy.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Track Switcher + Active Preselected Item Sync Bar */}
      <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="ROI projection track"
          className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-md bg-[#ECEBE5] dark:bg-[#0B0D10] border border-[#E3E2DC] dark:border-[#262B33]"
        >
          {(['manpower', 'real-estate', 'combined'] as RoiTrack[]).map((tKey) => {
            const active = track === tKey;
            const Icon = trackLabelIcon(tKey);
            return (
              <button
                key={tKey}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTrack(tKey)}
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  active
                    ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                    : 'text-[#4B515C] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.tracks[tKey]}</span>
              </button>
            );
          })}
        </div>

        {canSyncPreselectedItem && preselectedItem && (
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 text-xs text-[#4B515C] dark:text-[#CBD1DB]">
            <span className="truncate max-w-[300px]">
              {copy.activeListingNote}:{' '}
              <span className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                {preselectedItem.referenceCode}
              </span>
            </span>
            <button
              type="button"
              onClick={handleSyncPreselectedItem}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border border-[#9A5B13]/60 dark:border-[#D69E56]/60 bg-white dark:bg-[#16191D] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              {syncedListingCode === preselectedItem.referenceCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]" aria-hidden="true" />
                  <span>{copy.syncedListingLabel}</span>
                </>
              ) : (
                <>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>{copy.syncListingBtn}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Main Split Workspace: Left Criteria Controls (4 cols) + Right KPI & Recharts Viewport (8 cols) */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pt-6 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
        {/* Left Criteria Column */}
        <div className="lg:col-span-4 space-y-5 lg:pe-6 lg:border-e lg:border-[#E3E2DC] dark:lg:border-[#2A2E35]">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
              {copy.criteriaHeading}
            </h4>
            <span className="text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
              {copy.scenarios[scenario]}
            </span>
          </div>

          {/* Scenario Segmented Selector (Shared across all tracks) */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
              {copy.scenarioLabel}
            </span>
            <div
              role="radiogroup"
              aria-label={copy.scenarioLabel}
              className="grid grid-cols-3 gap-1 p-1 rounded-md bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35]"
            >
              {(['conservative', 'base', 'growth'] as ScenarioKey[]).map((key) => {
                const active = scenario === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setScenario(key)}
                    className={`px-2 py-1.5 min-h-[36px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'bg-[#9A5B13] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#4B515C] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {copy.scenarios[key]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manpower Controls */}
          {(track === 'manpower' || track === 'combined') && (
            <div className="space-y-4 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
              {track === 'combined' && (
                <div className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                  {copy.tracks.manpower}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="desk-roi-sector"
                  className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                >
                  {copy.sectorLabel}
                </label>
                <select
                  id="desk-roi-sector"
                  value={manpowerSector}
                  onChange={(e) => {
                    const next = e.target.value as ManpowerSector;
                    setManpowerSector(next);
                    setAttritionPct(MANPOWER_SECTORS[next].defaultAttritionPct);
                  }}
                  className="w-full px-3 py-2 min-h-[40px] text-xs font-medium rounded-md bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                >
                  {(Object.keys(MANPOWER_SECTORS) as ManpowerSector[]).map((key) => (
                    <option key={key} value={key}>
                      {MANPOWER_SECTORS[key].label}
                    </option>
                  ))}
                </select>
              </div>

              {track === 'manpower' && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    {copy.corridorLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(MANPOWER_CORRIDORS) as ManpowerCorridor[]).map((key) => {
                      const active = manpowerCorridor === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setManpowerCorridor(key)}
                          aria-pressed={active}
                          className={`px-2.5 py-2 min-h-[40px] rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            active
                              ? 'bg-[#121417] dark:bg-[#221D15] text-white dark:text-[#F2B766] border-[#121417] dark:border-[#D69E56]'
                              : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                          }`}
                        >
                          {MANPOWER_CORRIDORS[key].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="desk-roi-headcount"
                    className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                  >
                    {copy.headcountLabel}
                  </label>
                  <span className="font-mono text-sm font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                    {headcount}{' '}
                    <span className="font-sans text-[11px] font-normal text-[#525866] dark:text-[#A8AFB9]">
                      {copy.personnelUnit}
                    </span>
                  </span>
                </div>
                <input
                  id="desk-roi-headcount"
                  type="range"
                  min={15}
                  max={500}
                  step={5}
                  value={headcount}
                  onChange={(e) => setHeadcount(Number(e.target.value))}
                  className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer h-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {HEADCOUNT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setHeadcount(preset)}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors tabular-nums cursor-pointer ${
                        headcount === preset
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                          : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {track === 'manpower' && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="desk-roi-attrition"
                        className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                      >
                        {copy.attritionLabel}
                      </label>
                      <span className="font-mono text-xs font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                        {attritionPct}%
                      </span>
                    </div>
                    <input
                      id="desk-roi-attrition"
                      type="range"
                      min={12}
                      max={42}
                      step={1}
                      value={attritionPct}
                      onChange={(e) => setAttritionPct(Number(e.target.value))}
                      className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer h-2"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.horizonLabel}
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {MANPOWER_HORIZONS.map((m) => {
                        const active = manpowerHorizon === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setManpowerHorizon(m)}
                            aria-pressed={active}
                            className={`py-2 min-h-[38px] rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                                : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                            }`}
                          >
                            {m} {copy.monthsShort}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Real Estate Controls */}
          {(track === 'real-estate' || track === 'combined') && (
            <div className="space-y-4 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
              {track === 'combined' && (
                <div className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                  {copy.tracks['real-estate']}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="desk-roi-asset"
                  className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                >
                  {copy.assetClassLabel}
                </label>
                <select
                  id="desk-roi-asset"
                  value={realEstateAsset}
                  onChange={(e) => setRealEstateAsset(e.target.value as RealEstateAsset)}
                  className="w-full px-3 py-2 min-h-[40px] text-xs font-medium rounded-md bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13]"
                >
                  {(Object.keys(REAL_ESTATE_ASSETS) as RealEstateAsset[]).map((key) => (
                    <option key={key} value={key}>
                      {REAL_ESTATE_ASSETS[key].label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                  {REAL_ESTATE_ASSETS[realEstateAsset].corridorHint}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="desk-roi-capital"
                    className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                  >
                    {copy.capitalLabel}
                  </label>
                  <span
                    dir="ltr"
                    className="font-mono text-sm font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums"
                  >
                    {formatCurrencyFromInr(capitalInr, currency)}
                  </span>
                </div>
                <input
                  id="desk-roi-capital"
                  type="range"
                  min={5_000_000}
                  max={300_000_000}
                  step={2_500_000}
                  value={capitalInr}
                  onChange={(e) => setCapitalInr(Number(e.target.value))}
                  className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer h-2"
                />
                <div className="flex flex-wrap gap-1.5">
                  {CAPITAL_PRESETS_INR.map((presetInr) => (
                    <button
                      key={presetInr}
                      type="button"
                      onClick={() => setCapitalInr(presetInr)}
                      dir="ltr"
                      className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border transition-colors tabular-nums whitespace-nowrap cursor-pointer ${
                        capitalInr === presetInr
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                          : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                      }`}
                    >
                      {formatCurrencyFromInr(presetInr, currency)}
                    </button>
                  ))}
                </div>
              </div>

              {track === 'real-estate' && (
                <>
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.financingLabel}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(FINANCING_MODES) as FinancingMode[]).map((key) => {
                        const active = financing === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFinancing(key)}
                            aria-pressed={active}
                            className={`px-2 py-2 min-h-[38px] rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                              active
                                ? 'bg-[#121417] dark:bg-[#221D15] text-white dark:text-[#F2B766] border-[#121417] dark:border-[#D69E56]'
                                : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                            }`}
                          >
                            {FINANCING_MODES[key].shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.holdingPeriodLabel}
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {REAL_ESTATE_HORIZONS.map((yr) => {
                        const active = realEstateHorizon === yr;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setRealEstateHorizon(yr)}
                            aria-pressed={active}
                            className={`py-2 min-h-[38px] rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                                : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                            }`}
                          >
                            {yr} {copy.yearsShort}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Unified Horizon for Blended Track */}
          {track === 'combined' && (
            <div className="space-y-1.5 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
              <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                {copy.holdingPeriodLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {BLENDED_HORIZONS.map((yr) => {
                  const active = blendedHorizon === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setBlendedHorizon(yr)}
                      aria-pressed={active}
                      className={`py-2 min-h-[38px] rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                          : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13]'
                      }`}
                    >
                      {yr} {copy.yearsShort}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Analytics & Recharts Column */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* 4-Column Hairline-Divided KPI Strip (zero nested card clutter) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E3E2DC] dark:divide-[#2A2E35] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-md bg-white dark:bg-[#16191D]">
            {track === 'manpower' && (
              <>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.mpNetSavings}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                  >
                    {formatCurrencyFromInr(manpowerData.summary.totalNetSavingsInr, currency)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                    {manpowerHorizon} {copy.monthsShort} · {headcount} pax
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.mpRoi}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums"
                  >
                    +{manpowerData.summary.roiPct.toFixed(1)}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    vs. direct hiring
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.mpPayback}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                  >
                    M{manpowerData.summary.paybackMonths}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    net savings positive
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.mpDaysSaved}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                  >
                    {manpowerData.summary.daysSaved} days
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    faster ramp-up
                  </div>
                </div>
              </>
            )}

            {track === 'real-estate' && (
              <>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.reTotalValue}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                  >
                    {formatCurrencyFromInr(realEstateData.active.finalRow.totalWealthInr, currency)}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums"
                  >
                    {realEstateData.active.multiple.toFixed(2)}× equity multiple
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.reNetGain}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                  >
                    {formatCurrencyFromInr(realEstateData.active.finalRow.netGainInr, currency)}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums"
                  >
                    on {formatCurrencyFromInr(realEstateData.active.initialEquityInr, currency)} equity
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.reTotalRoi}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums"
                  >
                    +{realEstateData.active.finalRow.roiPct.toFixed(1)}%
                  </div>
                  <div
                    dir="ltr"
                    className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums"
                  >
                    {realEstateData.active.cagrPct.toFixed(1)}% CAGR
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.reNetYield}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                  >
                    {realEstateData.active.avgNetYieldPct.toFixed(1)}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {realEstateHorizon} {copy.yearsShort} horizon
                  </div>
                </div>
              </>
            )}

            {track === 'combined' && (
              <>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.blNetGain}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                  >
                    {formatCurrencyFromInr(blendedData.combinedNetGainInr, currency)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                    {blendedHorizon} {copy.yearsShort} total
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.blWeightedRoi}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums"
                  >
                    +{blendedData.weightedRoiPct.toFixed(1)}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    weighted across desks
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.blManpowerGain}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                  >
                    {formatCurrencyFromInr(blendedData.mp.totalNetSavingsInr, currency)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                    +{blendedData.mp.roiPct.toFixed(1)}% efficiency
                  </div>
                </div>
                <div className="p-3.5 sm:p-4">
                  <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                    {copy.kpis.blRealEstateGain}
                  </div>
                  <div
                    dir="ltr"
                    className="mt-1 font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                  >
                    {formatCurrencyFromInr(blendedData.re.finalRow.netGainInr, currency)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                    +{blendedData.re.finalRow.roiPct.toFixed(1)}% ROE
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Chart Header & View Mode Tabs */}
          <div className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-md p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                {chartView === 'drivers' ? (
                  <BarChart3 className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                ) : (
                  <TrendingUp className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copy.tracks[track]} · {copy.views[chartView]}
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Chart view mode"
                className="inline-flex items-center p-0.5 rounded-md bg-[#F2F1EC] dark:bg-[#0F1216] border border-[#E3E2DC] dark:border-[#262B33]"
              >
                {(['trajectory', 'drivers', 'sensitivity'] as ChartViewMode[]).map((mode) => {
                  const active = chartView === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setChartView(mode)}
                      className={`px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        active
                          ? 'bg-white dark:bg-[#221D15] text-[#121417] dark:text-[#F2B766] border border-[#D9D8D0] dark:border-[#D69E56]/70'
                          : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white border border-transparent'
                      }`}
                    >
                      {copy.views[mode]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recharts Responsive Viewport */}
            <div dir="ltr" className="w-full h-[300px] sm:h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                {/* 1. MANPOWER CHARTS */}
                {track === 'manpower' && chartView === 'trajectory' ? (
                  <ComposedChart
                    data={manpowerData.trajectory}
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id={`${gradientPrefix}-mp-savings`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={emeraldColor} stopOpacity={0.32} />
                        <stop offset="95%" stopColor={emeraldColor} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactAxis(v, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={66}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="currency"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" />
                    <Area
                      type="monotone"
                      dataKey="netSavings"
                      name="Cumulative Net Savings"
                      stroke={emeraldColor}
                      strokeWidth={2.2}
                      fill={`url(#${gradientPrefix}-mp-savings)`}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Line
                      type="monotone"
                      dataKey="conventional"
                      name="Conventional Direct Cost"
                      stroke={slateColor}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Line
                      type="monotone"
                      dataKey="mahi"
                      name="Mahi Turnkey Cost"
                      stroke={goldColor}
                      strokeWidth={2.4}
                      dot={false}
                      activeDot={{ r: 5 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </ComposedChart>
                ) : track === 'manpower' && chartView === 'drivers' ? (
                  <BarChart
                    data={manpowerData.drivers}
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axisTickColor, fontSize: 11 }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactAxis(v, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={66}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="currency"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" />
                    <Bar
                      dataKey="conventional"
                      name="Conventional Cost"
                      fill={slateColor}
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Bar
                      dataKey="mahi"
                      name="Mahi Turnkey Cost"
                      fill={goldColor}
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Bar
                      dataKey="saved"
                      name="Net Pillar Savings"
                      fill={emeraldColor}
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </BarChart>
                ) : track === 'real-estate' && chartView === 'trajectory' ? (
                  <ComposedChart
                    data={realEstateData.trajectory}
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id={`${gradientPrefix}-re-wealth`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={goldColor} stopOpacity={0.34} />
                        <stop offset="95%" stopColor={goldColor} stopOpacity={0.03} />
                      </linearGradient>
                      <linearGradient id={`${gradientPrefix}-re-rent`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={emeraldColor} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={emeraldColor} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactAxis(v, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={66}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="currency"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" />
                    <ReferenceLine
                      y={realEstateData.initialEquityConverted}
                      stroke={slateColor}
                      strokeDasharray="4 4"
                      label={{
                        value: 'Initial Equity',
                        position: 'insideTopRight',
                        fill: axisTickColor,
                        fontSize: 10,
                        fontFamily: 'JetBrains Mono',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="totalWealth"
                      name="Projected Equity + Cashflow"
                      stroke={goldColor}
                      strokeWidth={2.5}
                      fill={`url(#${gradientPrefix}-re-wealth)`}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Line
                      type="monotone"
                      dataKey="equityValue"
                      name="Net Property Equity"
                      stroke={blueColor}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativeRent"
                      name="Cumulative Net Rental"
                      stroke={emeraldColor}
                      strokeWidth={2}
                      fill={`url(#${gradientPrefix}-re-rent)`}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </ComposedChart>
                ) : track === 'real-estate' && chartView === 'drivers' ? (
                  <BarChart
                    data={realEstateData.drivers}
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactAxis(v, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={66}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="currency"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" />
                    <Bar
                      dataKey="appreciation"
                      name="Annual Appreciation"
                      stackId="inflows"
                      fill={goldColor}
                      radius={[0, 0, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Bar
                      dataKey="netRent"
                      name="Annual Net Rental"
                      stackId="inflows"
                      fill={emeraldColor}
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    {financing !== 'cash' && (
                      <Bar
                        dataKey="interestCost"
                        name="Annual Debt Interest"
                        fill={amberAlertColor}
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={!prefersReducedMotion}
                      />
                    )}
                  </BarChart>
                ) : track === 'combined' && chartView === 'trajectory' ? (
                  <ComposedChart
                    data={blendedData.trajectory}
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id={`${gradientPrefix}-bl-mp`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={emeraldColor} stopOpacity={0.36} />
                        <stop offset="95%" stopColor={emeraldColor} stopOpacity={0.04} />
                      </linearGradient>
                      <linearGradient id={`${gradientPrefix}-bl-re`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={goldColor} stopOpacity={0.36} />
                        <stop offset="95%" stopColor={goldColor} stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactAxis(v, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={66}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="currency"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" />
                    <Area
                      type="monotone"
                      dataKey="manpowerGain"
                      name="Manpower Net Savings"
                      stackId="total"
                      stroke={emeraldColor}
                      strokeWidth={2}
                      fill={`url(#${gradientPrefix}-bl-mp)`}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Area
                      type="monotone"
                      dataKey="realEstateGain"
                      name="Real Estate Net Gain"
                      stackId="total"
                      stroke={goldColor}
                      strokeWidth={2}
                      fill={`url(#${gradientPrefix}-bl-re)`}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Line
                      type="monotone"
                      dataKey="combinedGain"
                      name="Combined Cumulative Gain"
                      stroke={blueColor}
                      strokeWidth={2.2}
                      dot={{ r: 3.5 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </ComposedChart>
                ) : track === 'combined' && chartView === 'drivers' ? (
                  <BarChart
                    data={blendedData.drivers}
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => formatCompactAxis(v, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={66}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="currency"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" />
                    <Bar
                      dataKey="manpowerAnnual"
                      name="Annual Manpower Savings"
                      fill={emeraldColor}
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Bar
                      dataKey="realEstateAnnual"
                      name="Annual Real Estate Net Return"
                      fill={goldColor}
                      radius={[3, 3, 0, 0]}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </BarChart>
                ) : (
                  /* SENSITIVITY BANDS (Shared ROI % LineChart across all 3 tracks) */
                  <LineChart
                    data={
                      track === 'manpower'
                        ? manpowerData.sensitivity
                        : track === 'real-estate'
                          ? realEstateData.sensitivity
                          : blendedData.sensitivity
                    }
                    margin={{ top: 10, right: 14, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="period"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => `${v}%`}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={54}
                    />
                    <Tooltip
                      content={(props) => (
                        <DeskRoiTooltip
                          active={props.active}
                          payload={props.payload as readonly TooltipPayloadItem[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                          valueMode="percent"
                        />
                      )}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="line" />
                    <ReferenceLine y={0} stroke={gridStrokeColor} />
                    <Line
                      type="monotone"
                      dataKey="growth"
                      name={`${copy.scenarios.growth} ROI %`}
                      stroke={emeraldColor}
                      strokeWidth={scenario === 'growth' ? 2.8 : 1.8}
                      strokeDasharray={scenario === 'growth' ? undefined : '4 3'}
                      dot={{ r: scenario === 'growth' ? 3.5 : 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Line
                      type="monotone"
                      dataKey="base"
                      name={`${copy.scenarios.base} ROI %`}
                      stroke={goldColor}
                      strokeWidth={scenario === 'base' ? 2.8 : 1.8}
                      strokeDasharray={scenario === 'base' ? undefined : '4 3'}
                      dot={{ r: scenario === 'base' ? 3.5 : 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                    <Line
                      type="monotone"
                      dataKey="conservative"
                      name={`${copy.scenarios.conservative} ROI %`}
                      stroke={slateColor}
                      strokeWidth={scenario === 'conservative' ? 2.8 : 1.8}
                      strokeDasharray={scenario === 'conservative' ? undefined : '5 4'}
                      dot={{ r: scenario === 'conservative' ? 3.5 : 2 }}
                      isAnimationActive={!prefersReducedMotion}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Collapsible Compact Projection Ledger */}
          <div>
            <button
              type="button"
              onClick={() => setLedgerOpen((prev) => !prev)}
              aria-expanded={ledgerOpen}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B515C] dark:text-[#CBD1DB] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
            >
              {ledgerOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{ledgerOpen ? copy.hideLedger : copy.showLedger}</span>
            </button>

            {ledgerOpen && (
              <div className="mt-2 overflow-x-auto rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#16191D]">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#A8AFB9] bg-[#FAF9F5] dark:bg-[#111418]">
                      <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">Period</th>
                      {track === 'manpower' && (
                        <>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Conventional</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Mahi Turnkey</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Net Savings</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">ROI %</th>
                        </>
                      )}
                      {track === 'real-estate' && (
                        <>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Asset Value</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Cum. Net Rent</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Total Value</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">ROE %</th>
                        </>
                      )}
                      {track === 'combined' && (
                        <>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Manpower Savings</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Real Estate Gain</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Combined Gain</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap">Blended ROI</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBEAE4] dark:divide-[#242830]">
                    {track === 'manpower' &&
                      manpowerData.trajectory.map((r) => (
                        <tr
                          key={r.period}
                          className="h-[38px] hover:bg-[#FAF7F0] dark:hover:bg-[#1E2229] transition-colors"
                        >
                          <td className="px-3 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                            {r.period}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono tabular-nums text-[#4B515C] dark:text-[#CBD1DB] whitespace-nowrap">
                            {formatCurrencyFromInr(r.conventionalInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono tabular-nums text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                            {formatCurrencyFromInr(r.mahiInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono font-semibold tabular-nums text-[#1E6B43] dark:text-[#5BD68D] whitespace-nowrap">
                            {formatCurrencyFromInr(Math.max(0, r.netSavingsInr), currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono font-semibold tabular-nums text-[#9A5B13] dark:text-[#F2B766] whitespace-nowrap">
                            +{r.roiPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}

                    {track === 'real-estate' &&
                      realEstateData.active.rows.map((r) => (
                        <tr
                          key={r.label}
                          className="h-[38px] hover:bg-[#FAF7F0] dark:hover:bg-[#1E2229] transition-colors"
                        >
                          <td className="px-3 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                            {r.label}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono tabular-nums text-[#4B515C] dark:text-[#CBD1DB] whitespace-nowrap">
                            {formatCurrencyFromInr(r.propertyValueInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono tabular-nums text-[#1E6B43] dark:text-[#5BD68D] whitespace-nowrap">
                            {formatCurrencyFromInr(r.cumulativeRentInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                            {formatCurrencyFromInr(r.totalWealthInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono font-semibold tabular-nums text-[#9A5B13] dark:text-[#F2B766] whitespace-nowrap">
                            +{r.roiPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}

                    {track === 'combined' &&
                      blendedData.trajectory.map((r) => (
                        <tr
                          key={r.period}
                          className="h-[38px] hover:bg-[#FAF7F0] dark:hover:bg-[#1E2229] transition-colors"
                        >
                          <td className="px-3 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                            {r.period}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono tabular-nums text-[#1E6B43] dark:text-[#5BD68D] whitespace-nowrap">
                            {formatCurrencyFromInr(r.mpGainInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono tabular-nums text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                            {formatCurrencyFromInr(r.reGainInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono font-semibold tabular-nums text-[#1E6B43] dark:text-[#5BD68D] whitespace-nowrap">
                            {formatCurrencyFromInr(r.totalGainInr, currency)}
                          </td>
                          <td dir="ltr" className="px-3 text-end font-mono font-semibold tabular-nums text-[#9A5B13] dark:text-[#F2B766] whitespace-nowrap">
                            +{r.weightedRoiPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Footer Disclaimer + One-Click Attach CTA */}
          <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] leading-relaxed max-w-xl">
              {copy.disclaimer}
            </p>
            <button
              type="button"
              onClick={handleAttachToBrief}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                justAttached
                  ? 'bg-[#1E6B43] dark:bg-[#2F9E62] text-white'
                  : 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B]'
              }`}
            >
              {justAttached ? (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{justAttached ? copy.attachedBrief : copy.attachBrief}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
