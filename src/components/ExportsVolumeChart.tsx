import { useId, useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useReducedMotion } from 'motion/react';
import { BarChart3, Globe, Package, Ship, TrendingUp } from 'lucide-react';
import { useCurrency } from '../currency/CurrencyContext';
import { Language, useLanguage } from '../i18n/LanguageContext';
import {
  convertFromInr,
  formatCompactAxisValue,
  formatConvertedValue,
} from '../utils/currency';

type ChartMetric = 'volume' | 'shipments' | 'value';
type TradeCorridor = 'all' | 'dubai' | 'uk-eu' | 'gcc-asia';

interface RawMonthPoint {
  month: string;
  shortMonth: string;
  seasonNote?: string;
  produceMt: number;
  dryFruitsMt: number;
  seaContainers: number;
  airConsignments: number;
  valueInr: number;
}

/**
 * Indicative trailing 12-month cargo throughput across Mahi Group &
 * Najmat Group LLC (Dubai) corridors (Dec 2025 – Nov 2026).
 * Reflects spring Alphonso mango / grape air-freight surges and Q4 festive dry-fruit peaks.
 */
const BASE_MONTHLY_EXPORTS: RawMonthPoint[] = [
  {
    month: 'Dec 2025',
    shortMonth: 'Dec',
    produceMt: 196,
    dryFruitsMt: 112,
    seaContainers: 14,
    airConsignments: 11,
    valueInr: 42_500_000,
  },
  {
    month: 'Jan 2026',
    shortMonth: 'Jan',
    produceMt: 210,
    dryFruitsMt: 118,
    seaContainers: 15,
    airConsignments: 12,
    valueInr: 45_200_000,
  },
  {
    month: 'Feb 2026',
    shortMonth: 'Feb',
    produceMt: 224,
    dryFruitsMt: 124,
    seaContainers: 16,
    airConsignments: 13,
    valueInr: 48_100_000,
  },
  {
    month: 'Mar 2026',
    shortMonth: 'Mar',
    seasonNote: 'Grape & Pomegranate Dispatch',
    produceMt: 248,
    dryFruitsMt: 131,
    seaContainers: 18,
    airConsignments: 14,
    valueInr: 52_800_000,
  },
  {
    month: 'Apr 2026',
    shortMonth: 'Apr',
    seasonNote: 'Alphonso Mango Season Open',
    produceMt: 282,
    dryFruitsMt: 136,
    seaContainers: 19,
    airConsignments: 18,
    valueInr: 59_400_000,
  },
  {
    month: 'May 2026',
    shortMonth: 'May',
    seasonNote: 'Peak Mango Air-Freight',
    produceMt: 308,
    dryFruitsMt: 140,
    seaContainers: 21,
    airConsignments: 21,
    valueInr: 64_900_000,
  },
  {
    month: 'Jun 2026',
    shortMonth: 'Jun',
    produceMt: 294,
    dryFruitsMt: 146,
    seaContainers: 21,
    airConsignments: 17,
    valueInr: 62_100_000,
  },
  {
    month: 'Jul 2026',
    shortMonth: 'Jul',
    produceMt: 286,
    dryFruitsMt: 154,
    seaContainers: 22,
    airConsignments: 16,
    valueInr: 63_400_000,
  },
  {
    month: 'Aug 2026',
    shortMonth: 'Aug',
    produceMt: 302,
    dryFruitsMt: 164,
    seaContainers: 23,
    airConsignments: 18,
    valueInr: 67_800_000,
  },
  {
    month: 'Sep 2026',
    shortMonth: 'Sep',
    produceMt: 318,
    dryFruitsMt: 178,
    seaContainers: 25,
    airConsignments: 19,
    valueInr: 72_600_000,
  },
  {
    month: 'Oct 2026',
    shortMonth: 'Oct',
    seasonNote: 'Festive Dry Fruits & Dates',
    produceMt: 330,
    dryFruitsMt: 196,
    seaContainers: 27,
    airConsignments: 21,
    valueInr: 78_900_000,
  },
  {
    month: 'Nov 2026',
    shortMonth: 'Nov',
    seasonNote: 'Q4 Retail Cold-Chain Peak',
    produceMt: 342,
    dryFruitsMt: 208,
    seaContainers: 29,
    airConsignments: 23,
    valueInr: 83_400_000,
  },
];

const CORRIDOR_WEIGHTS: Record<TradeCorridor, { factor: number; dryFruitBias: number; sla: string }> = {
  all: { factor: 1, dryFruitBias: 1, sla: '98.6%' },
  dubai: { factor: 0.48, dryFruitBias: 1.15, sla: '99.1%' },
  'uk-eu': { factor: 0.31, dryFruitBias: 0.84, sla: '98.2%' },
  'gcc-asia': { factor: 0.21, dryFruitBias: 0.92, sla: '98.4%' },
};

interface ComputedPoint {
  month: string;
  shortMonth: string;
  seasonNote?: string;
  produceMt: number;
  dryFruitsMt: number;
  totalMt: number;
  seaContainers: number;
  airConsignments: number;
  totalShipments: number;
  valueConverted: number;
  valueInr: number;
  momPct: number | null;
}

interface CopyBundle {
  kicker: string;
  title: string;
  subtitle: string;
  metrics: {
    volume: string;
    shipments: string;
    value: string;
  };
  corridors: {
    all: string;
    dubai: string;
    'uk-eu': string;
    'gcc-asia': string;
  };
  kpis: {
    totalVolume: string;
    totalShipments: string;
    totalValue: string;
    growth: string;
    peakMonth: string;
    sla: string;
  };
  series: {
    produce: string;
    dryFruits: string;
    totalMt: string;
    sea: string;
    air: string;
    totalShipments: string;
    value: string;
  };
  unitMt: string;
  unitShipments: string;
  momLabel: string;
  footnote: string;
}

const COPY: Record<Language, CopyBundle> = {
  en: {
    kicker: 'TRAILING 12-MONTH PERFORMANCE · DEC 2025 – NOV 2026',
    title: 'Cargo Shipments & Export Volume Growth',
    subtitle:
      'Monthly cold-chain produce dispatches, imported dry-fruit consignments, and corridor trade volume.',
    metrics: {
      volume: 'Volume (MT)',
      shipments: 'Shipments',
      value: 'Trade Value',
    },
    corridors: {
      all: 'All Corridors',
      dubai: 'Dubai · UAE',
      'uk-eu': 'UK · Europe',
      'gcc-asia': 'GCC · Asia',
    },
    kpis: {
      totalVolume: '12-Mo Export Volume',
      totalShipments: '12-Mo Cargo Dispatches',
      totalValue: '12-Mo Trade Value',
      growth: '12-Mo Growth',
      peakMonth: 'Peak Month',
      sla: 'Cold-Chain On-Time SLA',
    },
    series: {
      produce: 'Fresh Produce & Fruits',
      dryFruits: 'Dry Fruits & Dates',
      totalMt: 'Total Tonnage',
      sea: 'Sea Reefer Containers',
      air: 'Air-Freight Consignments',
      totalShipments: 'Total Dispatches',
      value: 'Monthly Trade Value',
    },
    unitMt: 'MT',
    unitShipments: 'loads',
    momLabel: 'vs prev. mo',
    footnote:
      'Indicative trailing 12-month throughput combining India packhouse exports & Najmat Group LLC (Dubai) trade lanes.',
  },
  hi: {
    kicker: 'पिछले 12 माह का प्रदर्शन · दिसं 2025 – नवं 2026',
    title: 'कार्गो शिपमेंट और निर्यात मात्रा वृद्धि',
    subtitle:
      'मासिक कोल्ड-चेन उत्पाद डिस्पैच, आयातित ड्राई फ्रूट्स खेप और अंतरराष्ट्रीय कॉरिडोर व्यापार मात्रा।',
    metrics: {
      volume: 'मात्रा (MT)',
      shipments: 'शिपमेंट',
      value: 'व्यापार मूल्य',
    },
    corridors: {
      all: 'सभी कॉरिडोर',
      dubai: 'दुबई · UAE',
      'uk-eu': 'UK · यूरोप',
      'gcc-asia': 'GCC · एशिया',
    },
    kpis: {
      totalVolume: '12-माह निर्यात मात्रा',
      totalShipments: '12-माह कुल शिपमेंट',
      totalValue: '12-माह व्यापार मूल्य',
      growth: '12-माह वृद्धि',
      peakMonth: 'शीर्ष महीना',
      sla: 'समय पर कोल्ड-चेन SLA',
    },
    series: {
      produce: 'ताज़ा फल व सब्ज़ियाँ',
      dryFruits: 'ड्राई फ्रूट्स व खजूर',
      totalMt: 'कुल टन भार',
      sea: 'सी रीफ़र कंटेनर',
      air: 'एयर-फ़्रेट खेप',
      totalShipments: 'कुल डिस्पैच',
      value: 'मासिक व्यापार मूल्य',
    },
    unitMt: 'MT',
    unitShipments: 'खेप',
    momLabel: 'पिछले माह से',
    footnote:
      'भारत पैकहाउस निर्यात और नजमत ग्रुप LLC (दुबई) ट्रेड लेन का सांकेतिक 12-मासिक प्रदर्शन।',
  },
  ar: {
    kicker: 'أداء آخر 12 شهرًا · ديسمبر 2025 – نوفمبر 2026',
    title: 'نمو شحنات البضائع وحجم الصادرات',
    subtitle:
      'الشحنات الشهرية المبردة للمنتجات الطازجة والمكسرات والفواكه المجففة عبر الممرات التجارية.',
    metrics: {
      volume: 'الحجم (طن)',
      shipments: 'الشحنات',
      value: 'قيمة التجارة',
    },
    corridors: {
      all: 'جميع الممرات',
      dubai: 'دبي · الإمارات',
      'uk-eu': 'بريطانيا · أوروبا',
      'gcc-asia': 'الخليج · آسيا',
    },
    kpis: {
      totalVolume: 'إجمالي الحجم (12 شهرًا)',
      totalShipments: 'إجمالي الشحنات',
      totalValue: 'قيمة التجارة (12 شهرًا)',
      growth: 'النمو خلال 12 شهرًا',
      peakMonth: 'شهر الذروة',
      sla: 'التزام سلسلة التبريد',
    },
    series: {
      produce: 'خضروات وفواكه طازجة',
      dryFruits: 'فواكه مجففة وتمور',
      totalMt: 'إجمالي الحمولة',
      sea: 'حاويات بحرية مبردة',
      air: 'شحنات جوية',
      totalShipments: 'إجمالي الإرساليات',
      value: 'القيمة التجارية الشهرية',
    },
    unitMt: 'MT',
    unitShipments: 'شحنة',
    momLabel: 'عن الشهر السابق',
    footnote:
      'بيانات استرشادية لآخر 12 شهرًا تشمل صادرات الهند وممرات شركة نجمة جروب (دبي).',
  },
};

interface ExportsVolumeChartProps {
  variant?: 'full' | 'compact';
}

export function ExportsVolumeChart({ variant = 'full' }: ExportsVolumeChartProps) {
  const { language } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const copy = COPY[language] ?? COPY.en;
  const isCompact = variant === 'compact';

  const [metric, setMetric] = useState<ChartMetric>('volume');
  const [corridor, setCorridor] = useState<TradeCorridor>('all');

  const data: ComputedPoint[] = useMemo(() => {
    const weights = CORRIDOR_WEIGHTS[corridor];
    const scaled = BASE_MONTHLY_EXPORTS.map((row) => {
      const produceMt = Math.round(row.produceMt * weights.factor);
      const dryFruitsMt = Math.round(row.dryFruitsMt * weights.factor * weights.dryFruitBias);
      const totalMt = produceMt + dryFruitsMt;
      const seaContainers = Math.max(2, Math.round(row.seaContainers * weights.factor));
      const airConsignments = Math.max(2, Math.round(row.airConsignments * weights.factor));
      const totalShipments = seaContainers + airConsignments;
      const valueInr = Math.round(row.valueInr * weights.factor);
      const valueConverted = convertFromInr(valueInr, currency);
      return {
        month: row.month,
        shortMonth: row.shortMonth,
        seasonNote: row.seasonNote,
        produceMt,
        dryFruitsMt,
        totalMt,
        seaContainers,
        airConsignments,
        totalShipments,
        valueInr,
        valueConverted,
        momPct: null as number | null,
      };
    });

    for (let i = 1; i < scaled.length; i += 1) {
      const prev = scaled[i - 1];
      const curr = scaled[i];
      const prevVal =
        metric === 'volume'
          ? prev.totalMt
          : metric === 'shipments'
            ? prev.totalShipments
            : prev.valueInr;
      const currVal =
        metric === 'volume'
          ? curr.totalMt
          : metric === 'shipments'
            ? curr.totalShipments
            : curr.valueInr;
      curr.momPct = prevVal > 0 ? ((currVal - prevVal) / prevVal) * 100 : null;
    }

    return scaled;
  }, [corridor, currency, metric]);

  const summary = useMemo(() => {
    const first = data[0];
    const last = data[data.length - 1];
    const totalMt = data.reduce((sum, d) => sum + d.totalMt, 0);
    const totalShipments = data.reduce((sum, d) => sum + d.totalShipments, 0);
    const totalValueConverted = data.reduce((sum, d) => sum + d.valueConverted, 0);

    const getVal = (pt: ComputedPoint) =>
      metric === 'volume'
        ? pt.totalMt
        : metric === 'shipments'
          ? pt.totalShipments
          : pt.valueInr;

    const growthPct =
      first && last && getVal(first) > 0
        ? ((getVal(last) - getVal(first)) / getVal(first)) * 100
        : 0;

    let peak = data[0];
    for (const pt of data) {
      if (getVal(pt) > getVal(peak)) peak = pt;
    }

    return {
      totalMt,
      totalShipments,
      totalValueConverted,
      growthPct,
      peak,
      sla: CORRIDOR_WEIGHTS[corridor].sla,
    };
  }, [data, metric, corridor]);

  const primaryTotalLabel =
    metric === 'volume'
      ? copy.kpis.totalVolume
      : metric === 'shipments'
        ? copy.kpis.totalShipments
        : copy.kpis.totalValue;

  const primaryTotalValue =
    metric === 'volume'
      ? `${summary.totalMt.toLocaleString('en-US')} ${copy.unitMt}`
      : metric === 'shipments'
        ? `${summary.totalShipments.toLocaleString('en-US')} ${copy.unitShipments}`
        : formatConvertedValue(summary.totalValueConverted, currency);

  const peakValueText =
    metric === 'volume'
      ? `${summary.peak.totalMt} ${copy.unitMt}`
      : metric === 'shipments'
        ? `${summary.peak.totalShipments} ${copy.unitShipments}`
        : formatConvertedValue(summary.peak.valueConverted, currency);

  const produceGradId = `exp-produce-${uid}`;
  const dryGradId = `exp-dry-${uid}`;
  const valGradId = `exp-val-${uid}`;

  return (
    <div
      className={`rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FCFBF8] dark:bg-[#16191D] overflow-hidden ${
        isCompact ? 'p-4 space-y-3.5' : 'p-5 sm:p-7 space-y-5'
      }`}
    >
      {/* Header + Metric Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono font-semibold tracking-wider text-[#9A5B13] dark:text-[#F2B766] uppercase">
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </div>
          <h3
            className={`font-display font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight mt-0.5 ${
              isCompact ? 'text-sm sm:text-base' : 'text-xl sm:text-2xl'
            }`}
          >
            {copy.title}
          </h3>
          {!isCompact && (
            <p className="text-xs sm:text-sm text-[#525866] dark:text-[#B4BCC8] mt-1 max-w-2xl">
              {copy.subtitle}
            </p>
          )}
        </div>

        {/* Metric toggle */}
        <div
          role="tablist"
          aria-label="Select export chart metric"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-[#EBEAE4] dark:bg-[#101317] border border-[#DFDDD5] dark:border-[#2A2E35] self-start lg:self-auto"
        >
          {(
            [
              { id: 'volume', label: copy.metrics.volume, Icon: Package },
              { id: 'shipments', label: copy.metrics.shipments, Icon: Ship },
              { id: 'value', label: `${copy.metrics.value} (${currency})`, Icon: Globe },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = metric === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMetric(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                    : 'text-[#525866] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                }`}
              >
                <Icon
                  className={`w-3 h-3 shrink-0 ${
                    active ? 'text-[#9A5B13] dark:text-[#F2B766]' : 'opacity-70'
                  }`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Corridor Filter (Full variant) */}
      {!isCompact && (
        <div
          role="group"
          aria-label="Filter export corridor"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(['all', 'dubai', 'uk-eu', 'gcc-asia'] as const).map((lane) => {
            const active = corridor === lane;
            return (
              <button
                key={lane}
                type="button"
                aria-pressed={active}
                onClick={() => setCorridor(lane)}
                className={`px-3 py-1.5 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#121417] text-white border-[#121417] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#D69E56]'
                    : 'bg-white dark:bg-[#121519] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#2E3440] hover:border-[#9A5B13]'
                }`}
              >
                {copy.corridors[lane]}
              </button>
            );
          })}
        </div>
      )}

      {/* Clean Border-Separated KPI Summary Row */}
      <div
        className={`grid ${
          isCompact ? 'grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'
        } divide-x divide-[#E3E2DC] dark:divide-[#2A2E35] rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#121519]`}
      >
        <div className={isCompact ? 'px-3 py-2.5' : 'px-4 py-3'}>
          <p className="text-[10px] sm:text-[11px] text-[#525866] dark:text-[#9CA3AF] truncate">
            {primaryTotalLabel}
          </p>
          <p
            dir="ltr"
            className={`font-mono font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5 ${
              isCompact ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
            }`}
          >
            {primaryTotalValue}
          </p>
        </div>

        <div className={isCompact ? 'px-3 py-2.5' : 'px-4 py-3'}>
          <p className="text-[10px] sm:text-[11px] text-[#525866] dark:text-[#9CA3AF] truncate">
            {copy.kpis.growth}
          </p>
          <p
            dir="ltr"
            className={`inline-flex items-center gap-1 font-mono font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums mt-0.5 ${
              isCompact ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>+{summary.growthPct.toFixed(1)}%</span>
          </p>
        </div>

        <div className={isCompact ? 'px-3 py-2.5' : 'px-4 py-3 border-t lg:border-t-0 border-[#E3E2DC] dark:border-[#2A2E35]'}>
          <p className="text-[10px] sm:text-[11px] text-[#525866] dark:text-[#9CA3AF] truncate">
            {copy.kpis.peakMonth}
          </p>
          <p
            dir="ltr"
            className={`font-mono font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums mt-0.5 ${
              isCompact ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
            }`}
          >
            {summary.peak.shortMonth} · {peakValueText}
          </p>
        </div>

        {!isCompact && (
          <div className="px-4 py-3 border-t lg:border-t-0 border-[#E3E2DC] dark:border-[#2A2E35]">
            <p className="text-[10px] sm:text-[11px] text-[#525866] dark:text-[#9CA3AF] truncate">
              {copy.kpis.sla}
            </p>
            <p
              dir="ltr"
              className="font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5"
            >
              {summary.sla}
            </p>
          </div>
        )}
      </div>

      {/* Interactive Recharts Canvas */}
      <div
        dir="ltr"
        className={`w-full rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#121519] pt-4 pe-3 pb-2 ps-1 ${
          isCompact ? 'h-[215px]' : 'h-[290px] sm:h-[320px]'
        }`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 12, left: isCompact ? 0 : 8, bottom: 2 }}
          >
            <defs>
              <linearGradient id={produceGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1E6B43" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#1E6B43" stopOpacity={0.03} />
              </linearGradient>
              <linearGradient id={dryGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D69E56" stopOpacity={0.42} />
                <stop offset="95%" stopColor="#D69E56" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id={valGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#9A5B13" stopOpacity={0.34} />
                <stop offset="95%" stopColor="#9A5B13" stopOpacity={0.03} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#D9D8D0"
              strokeOpacity={0.6}
            />
            <XAxis
              dataKey="shortMonth"
              tickLine={false}
              axisLine={{ stroke: '#D9D8D0' }}
              tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'ui-monospace, monospace' }}
              dy={4}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={metric === 'value' ? 58 : 42}
              tick={{ fill: '#6B7280', fontSize: 10.5, fontFamily: 'ui-monospace, monospace' }}
              tickFormatter={(val: number) =>
                metric === 'value'
                  ? formatCompactAxisValue(val, currency)
                  : `${Math.round(val)}`
              }
            />

            <Tooltip
              cursor={{ stroke: '#9A5B13', strokeWidth: 1, strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const point = payload[0]?.payload as ComputedPoint | undefined;
                if (!point) return null;

                return (
                  <div className="dark-keep-bg dark-keep-text rounded-md bg-[#121417] text-white border border-[#D69E56]/45 px-3.5 py-2.5 shadow-xl text-xs min-w-[205px] space-y-1.5">
                    <div className="flex items-center justify-between gap-3 border-b border-white/12 pb-1.5">
                      <span className="font-display font-bold text-white">{point.month}</span>
                      {point.momPct !== null && (
                        <span
                          className={`font-mono text-[10px] font-semibold tabular-nums ${
                            point.momPct >= 0 ? 'text-[#5BD68D]' : 'text-[#FDBA74]'
                          }`}
                        >
                          {point.momPct >= 0 ? '+' : ''}
                          {point.momPct.toFixed(1)}% {copy.momLabel}
                        </span>
                      )}
                    </div>

                    {metric === 'volume' && (
                      <div className="space-y-1 font-mono text-[11px] tabular-nums">
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 font-sans text-[#CBD5E1]">
                            <span className="w-2 h-2 rounded-xs bg-[#1E6B43]" />
                            {copy.series.produce}
                          </span>
                          <span className="font-semibold text-white">{point.produceMt} MT</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 font-sans text-[#CBD5E1]">
                            <span className="w-2 h-2 rounded-xs bg-[#D69E56]" />
                            {copy.series.dryFruits}
                          </span>
                          <span className="font-semibold text-white">{point.dryFruitsMt} MT</span>
                        </div>
                        <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
                          <span className="font-sans font-semibold text-[#F2C98A]">
                            {copy.series.totalMt}
                          </span>
                          <span className="font-bold text-[#F2C98A]">{point.totalMt} MT</span>
                        </div>
                      </div>
                    )}

                    {metric === 'shipments' && (
                      <div className="space-y-1 font-mono text-[11px] tabular-nums">
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 font-sans text-[#CBD5E1]">
                            <span className="w-2 h-2 rounded-xs bg-[#121417] ring-1 ring-[#9CA3AF]" />
                            {copy.series.sea}
                          </span>
                          <span className="font-semibold text-white">{point.seaContainers}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 font-sans text-[#CBD5E1]">
                            <span className="w-2 h-2 rounded-xs bg-[#D69E56]" />
                            {copy.series.air}
                          </span>
                          <span className="font-semibold text-white">{point.airConsignments}</span>
                        </div>
                        <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
                          <span className="font-sans font-semibold text-[#5BD68D]">
                            {copy.series.totalShipments}
                          </span>
                          <span className="font-bold text-[#5BD68D]">{point.totalShipments}</span>
                        </div>
                      </div>
                    )}

                    {metric === 'value' && (
                      <div className="space-y-1 font-mono text-[11px] tabular-nums">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-sans text-[#CBD5E1]">{copy.series.value}</span>
                          <span className="font-bold text-[#F2C98A]">
                            {formatConvertedValue(point.valueConverted, currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 text-[10px] text-[#9CA3AF]">
                          <span className="font-sans">{copy.series.totalMt}</span>
                          <span>
                            {point.totalMt} MT · {point.totalShipments} {copy.unitShipments}
                          </span>
                        </div>
                      </div>
                    )}

                    {point.seasonNote && (
                      <p className="text-[10px] text-[#D69E56] pt-1 border-t border-white/10">
                        {point.seasonNote}
                      </p>
                    )}
                  </div>
                );
              }}
            />

            {metric === 'volume' && (
              <>
                <Area
                  type="monotone"
                  dataKey="produceMt"
                  stackId="tonnage"
                  stroke="#1E6B43"
                  strokeWidth={2}
                  fill={`url(#${produceGradId})`}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={550}
                />
                <Area
                  type="monotone"
                  dataKey="dryFruitsMt"
                  stackId="tonnage"
                  stroke="#9A5B13"
                  strokeWidth={2}
                  fill={`url(#${dryGradId})`}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={620}
                />
              </>
            )}

            {metric === 'shipments' && (
              <>
                <Bar
                  dataKey="seaContainers"
                  stackId="loads"
                  fill="#272D36"
                  radius={[0, 0, 2, 2]}
                  maxBarSize={26}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={500}
                />
                <Bar
                  dataKey="airConsignments"
                  stackId="loads"
                  fill="#D69E56"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={580}
                />
                <Line
                  type="monotone"
                  dataKey="totalShipments"
                  stroke="#1E6B43"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#1E6B43', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: '#1E6B43', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={650}
                />
              </>
            )}

            {metric === 'value' && (
              <Area
                type="monotone"
                dataKey="valueConverted"
                stroke="#9A5B13"
                strokeWidth={2.2}
                fill={`url(#${valGradId})`}
                dot={{ r: 2.5, fill: '#9A5B13', strokeWidth: 0 }}
                activeDot={{ r: 4.5, fill: '#D69E56', stroke: '#121417', strokeWidth: 1.5 }}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={550}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Inline Legend & Footnote */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866] dark:text-[#9CA3AF]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {metric === 'volume' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1E6B43]" aria-hidden="true" />
                <span>{copy.series.produce}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D69E56] border border-[#9A5B13]/40" aria-hidden="true" />
                <span>{copy.series.dryFruits}</span>
              </span>
            </>
          )}
          {metric === 'shipments' && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#272D36]" aria-hidden="true" />
                <span>{copy.series.sea}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D69E56]" aria-hidden="true" />
                <span>{copy.series.air}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#1E6B43]" aria-hidden="true" />
                <span>{copy.series.totalShipments}</span>
              </span>
            </>
          )}
          {metric === 'value' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#9A5B13]" aria-hidden="true" />
              <span>
                {copy.series.value} ({currency})
              </span>
            </span>
          )}
        </div>
        {!isCompact && <span className="text-[10.5px] opacity-85">{copy.footnote}</span>}
      </div>
    </div>
  );
}
