import { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useReducedMotion } from 'motion/react';
import { ArrowUpRight, BarChart3, Calculator, TrendingUp } from 'lucide-react';
import { useCurrency } from '../currency/CurrencyContext';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import {
  CURRENCY_META,
  convertFromInr,
  formatCompactAxisValue,
  formatCurrencyFromInr,
} from '../utils/currency';

type ChartView = 'trajectory' | 'breakdown';
type HeadcountOption = 25 | 50 | 100 | 200;

const HEADCOUNT_OPTIONS: HeadcountOption[] = [25, 50, 100, 200];
const HORIZON_MONTHS = 24;

// Monthly per-worker INR benchmarks aligned with Mahi Group ISO 9001 trade deployments
const VETTED_UPFRONT_INR = 22_000; // Trade testing, safety cert, medical, PPE, statutory setup
const NON_VETTED_UPFRONT_INR = 4_500;

const VETTED_MONTHLY_INR = {
  payroll: 34_000,
  turnover: 1_100, // ~9% annual churn
  rework: 950, // ~2.5% quality rework drag
  downtime: 450, // 99.1% shift attendance
  safety: 500, // ISO 9001 zero lost-time provision
};

const NON_VETTED_MONTHLY_INR = {
  payroll: 29_500,
  turnover: 4_900, // ~38% annual churn
  rework: 5_200, // ~14% defect & rework drag
  downtime: 4_100, // 89% shift attendance
  safety: 3_100, // Incident & statutory compliance exposure
};

interface MonthlyPoint {
  month: number;
  vettedCumInr: number;
  nonVettedCumInr: number;
  netSavingsInr: number; // positive when vetted is cheaper
  vettedMonthlyInr: number;
  nonVettedMonthlyInr: number;
}

type PillarKey = 'payroll' | 'turnover' | 'rework' | 'downtime' | 'safety';

interface BreakdownItem {
  key: PillarKey;
  vettedInr: number;
  nonVettedInr: number;
  deltaPct: number;
}

interface CopySchema {
  kicker: string;
  heading: string;
  subtitle: string;
  crewLabel: string;
  crewUnit: string;
  tabTrajectory: string;
  tabBreakdown: string;
  tabGroupAria: string;
  crewGroupAria: string;
  kpiSavingsLabel: string;
  kpiSavingsSub: string;
  kpiBreakevenLabel: string;
  kpiBreakevenValue: (m: string) => string;
  kpiBreakevenSub: string;
  kpiReductionLabel: string;
  kpiReductionSub: string;
  legendVetted: string;
  legendNonVetted: string;
  legendSavingsBand: string;
  breakEvenCallout: (m: string) => string;
  monthAxisLabel: string;
  monthPrefix: (m: number) => string;
  tooltipVetted: string;
  tooltipNonVetted: string;
  tooltipNetSavings: string;
  tooltipUpfrontDelta: string;
  tooltipDelta: string;
  tooltipHint: string;
  pillars: Record<PillarKey, { label: string; shortLabel: string; note: string }>;
  methodology: string;
  openCalculatorCta: string;
  requestQuoteCta: string;
  chartAriaTrajectory: string;
  chartAriaBreakdown: string;
}

const COPY: Record<Language, CopySchema> = {
  en: {
    kicker: 'Cost-Benefit Analysis · D3 Model',
    heading: 'Vetted vs. Non-Vetted Industrial Manpower ROI',
    subtitle: '24-month total cost of ownership including payroll, churn, rework, downtime & safety exposure.',
    crewLabel: 'Crew size',
    crewUnit: 'staff',
    tabTrajectory: '24-Mo Cumulative',
    tabBreakdown: 'Cost Drivers',
    tabGroupAria: 'Cost-benefit chart view',
    crewGroupAria: 'Select industrial workforce headcount',
    kpiSavingsLabel: '24-Mo Net Savings',
    kpiSavingsSub: 'Vetted vs. non-vetted total spend',
    kpiBreakevenLabel: 'Break-Even Point',
    kpiBreakevenValue: (m) => `Month ${m}`,
    kpiBreakevenSub: 'Upfront vetting fee payback',
    kpiReductionLabel: 'Total Cost Reduction',
    kpiReductionSub: '99.1% vs. 89% shift attendance',
    legendVetted: 'Vetted (Mahi ISO 9001)',
    legendNonVetted: 'Non-Vetted Labor',
    legendSavingsBand: 'Cumulative Net Savings',
    breakEvenCallout: (m) => `Break-even · Mo ${m}`,
    monthAxisLabel: 'Contract Month',
    monthPrefix: (m) => (m === 0 ? 'Start (Mo 0)' : `Month ${m}`),
    tooltipVetted: 'Vetted Cumulative',
    tooltipNonVetted: 'Non-Vetted Cumulative',
    tooltipNetSavings: 'Net Savings',
    tooltipUpfrontDelta: 'Upfront Vetting Delta',
    tooltipDelta: 'Difference',
    tooltipHint: 'Hover or use arrow keys across months to inspect exact figures.',
    pillars: {
      payroll: {
        label: 'Payroll & Statutory',
        shortLabel: 'Payroll',
        note: 'Includes upfront testing & EPF/ESIC compliance',
      },
      turnover: {
        label: 'Turnover & Re-Hiring',
        shortLabel: 'Turnover',
        note: '9% vetted vs. 38% non-vetted annual churn',
      },
      rework: {
        label: 'Rework & Defects',
        shortLabel: 'Rework',
        note: '2.5% vs. 14% schedule & material loss',
      },
      downtime: {
        label: 'Downtime & Absence',
        shortLabel: 'Downtime',
        note: '99.1% vs. 89% verified daily attendance',
      },
      safety: {
        label: 'Safety & Compliance',
        shortLabel: 'Safety Risk',
        note: 'Incident & statutory penalty exposure',
      },
    },
    methodology:
      'Indicative 24-month benchmark reflecting trade-tested onboarding, 99.1% shift attendance, 9% vs. 38% annual churn & ISO 9001 safety compliance.',
    openCalculatorCta: 'Full ROI Calculator',
    requestQuoteCta: 'Request Workforce Quote',
    chartAriaTrajectory:
      'D3 line and area chart comparing 24-month cumulative cost of vetted versus non-vetted industrial manpower',
    chartAriaBreakdown:
      'D3 grouped bar chart comparing 24-month cost drivers between vetted and non-vetted industrial manpower',
  },
  hi: {
    kicker: 'लागत-लाभ विश्लेषण · D3 मॉडल',
    heading: 'सत्यापित बनाम असत्यापित औद्योगिक मैनपावर ROI',
    subtitle: 'वेतन, कर्मचारी बदलाव, रीवर्क, डाउनटाइम और सुरक्षा जोखिम सहित 24-माह की कुल लागत।',
    crewLabel: 'टीम आकार',
    crewUnit: 'कर्मी',
    tabTrajectory: '24-माह कुल लागत',
    tabBreakdown: 'लागत विभाजन',
    tabGroupAria: 'लागत-लाभ चार्ट दृश्य',
    crewGroupAria: 'कर्मचारियों की संख्या चुनें',
    kpiSavingsLabel: '24-माह शुद्ध बचत',
    kpiSavingsSub: 'सत्यापित बनाम असत्यापित कुल खर्च',
    kpiBreakevenLabel: 'ब्रेक-ईवन बिंदु',
    kpiBreakevenValue: (m) => `माह ${m}`,
    kpiBreakevenSub: 'प्रारंभिक जांच लागत की वसूली',
    kpiReductionLabel: 'कुल लागत में कमी',
    kpiReductionSub: '99.1% बनाम 89% शिफ्ट उपस्थिति',
    legendVetted: 'सत्यापित (माही ISO 9001)',
    legendNonVetted: 'असत्यापित श्रम',
    legendSavingsBand: 'संचयी शुद्ध बचत',
    breakEvenCallout: (m) => `ब्रेक-ईवन · माह ${m}`,
    monthAxisLabel: 'अनुबंध माह',
    monthPrefix: (m) => (m === 0 ? 'प्रारंभ (माह 0)' : `माह ${m}`),
    tooltipVetted: 'सत्यापित कुल लागत',
    tooltipNonVetted: 'असत्यापित कुल लागत',
    tooltipNetSavings: 'शुद्ध बचत',
    tooltipUpfrontDelta: 'प्रारंभिक निवेश अंतर',
    tooltipDelta: 'अंतर',
    tooltipHint: 'सटीक आँकड़े देखने के लिए चार्ट पर होवर करें या एरो कुंजी दबाएँ।',
    pillars: {
      payroll: {
        label: 'वेतन व वैधानिक',
        shortLabel: 'वेतन',
        note: 'ट्रेड टेस्टिंग व EPF/ESIC अनुपालन सहित',
      },
      turnover: {
        label: 'छँटनी व पुनः भर्ती',
        shortLabel: 'टर्नओवर',
        note: '9% बनाम 38% वार्षिक कर्मचारी बदलाव',
      },
      rework: {
        label: 'रीवर्क व दोष',
        shortLabel: 'रीवर्क',
        note: '2.5% बनाम 14% गुणवत्ता हानि',
      },
      downtime: {
        label: 'डाउनटाइम व अनुपस्थिति',
        shortLabel: 'डाउनटाइम',
        note: '99.1% बनाम 89% दैनिक उपस्थिति',
      },
      safety: {
        label: 'सुरक्षा व अनुपालन',
        shortLabel: 'सुरक्षा',
        note: 'दुर्घटना व जुर्माना जोखिम',
      },
    },
    methodology:
      '24-माह का सांकेतिक बेंचमार्क: ट्रेड-टेस्टेड ऑनबोर्डिंग, 99.1% उपस्थिति, 9% बनाम 38% वार्षिक बदलाव व ISO 9001 अनुपालन पर आधारित।',
    openCalculatorCta: 'पूर्ण ROI कैलकुलेटर',
    requestQuoteCta: 'कोटेशन माँगें',
    chartAriaTrajectory:
      'सत्यापित बनाम असत्यापित औद्योगिक मैनपावर की 24-माह संचयी लागत दर्शाने वाला D3 चार्ट',
    chartAriaBreakdown:
      'सत्यापित बनाम असत्यापित मैनपावर के लागत घटकों की तुलना करने वाला D3 बार चार्ट',
  },
  ar: {
    kicker: 'تحليل التكلفة والعائد · نموذج D3',
    heading: 'العائد بين العمالة الصناعية المعتمدة وغير المعتمدة',
    subtitle: 'التكلفة الإجمالية لمدة 24 شهراً شاملة الرواتب والدوران وإعادة العمل والتوقف ومخاطر السلامة.',
    crewLabel: 'حجم الفريق',
    crewUnit: 'عامل',
    tabTrajectory: 'التراكمي 24 شهراً',
    tabBreakdown: 'عناصر التكلفة',
    tabGroupAria: 'عرض مخطط التكلفة والعائد',
    crewGroupAria: 'اختر حجم القوى العاملة الصناعية',
    kpiSavingsLabel: 'صافي الوفر (24 شهراً)',
    kpiSavingsSub: 'العمالة المعتمدة مقابل غير المعتمدة',
    kpiBreakevenLabel: 'نقطة التعادل',
    kpiBreakevenValue: (m) => `الشهر ${m}`,
    kpiBreakevenSub: 'استرداد تكلفة الفحص المبدئي',
    kpiReductionLabel: 'خفض التكلفة الكلية',
    kpiReductionSub: 'حضور 99.1% مقابل 89%',
    legendVetted: 'عمالة معتمدة (ماهي ISO 9001)',
    legendNonVetted: 'عمالة غير معتمدة',
    legendSavingsBand: 'صافي الوفر التراكمي',
    breakEvenCallout: (m) => `التعادل · ش ${m}`,
    monthAxisLabel: 'شهر العقد',
    monthPrefix: (m) => (m === 0 ? 'البداية (0)' : `الشهر ${m}`),
    tooltipVetted: 'التراكمي المعتمد',
    tooltipNonVetted: 'التراكمي غير المعتمد',
    tooltipNetSavings: 'صافي الوفر',
    tooltipUpfrontDelta: 'فارق التجهيز المبدئي',
    tooltipDelta: 'الفرق',
    tooltipHint: 'مرّر المؤشر أو استخدم الأسهم لاستعراض أرقام كل شهر.',
    pillars: {
      payroll: {
        label: 'الرواتب والامتثال',
        shortLabel: 'الرواتب',
        note: 'تشمل الفحص المهني والتسجيل النظامي',
      },
      turnover: {
        label: 'الدوران وإعادة التوظيف',
        shortLabel: 'الدوران',
        note: '9% مقابل 38% معدل تسرب سنوي',
      },
      rework: {
        label: 'إعادة العمل والعيوب',
        shortLabel: 'إعادة العمل',
        note: '2.5% مقابل 14% فاقد جودة',
      },
      downtime: {
        label: 'التوقف والغياب',
        shortLabel: 'التوقف',
        note: 'حضور يومي 99.1% مقابل 89%',
      },
      safety: {
        label: 'مخاطر السلامة',
        shortLabel: 'السلامة',
        note: 'مخاطر الحوادث والغرامات النظامية',
      },
    },
    methodology:
      'مؤشر تقديري لمدة 24 شهراً يعكس الاختبار المهني وحضور 99.1% ومعدل دوران 9% مقابل 38% والامتثال لمعيار ISO 9001.',
    openCalculatorCta: 'حاسبة العائد الكاملة',
    requestQuoteCta: 'طلب عرض أسعار',
    chartAriaTrajectory:
      'مخطط D3 يقارن التكلفة التراكمية لمدة 24 شهراً للعمالة المعتمدة مقابل غير المعتمدة',
    chartAriaBreakdown:
      'مخطط أعمدة D3 يقارن عناصر التكلفة بين العمالة المعتمدة وغير المعتمدة',
  },
};

function getHiddenDragRamp(month: number): number {
  if (month <= 0) return 0;
  if (month === 1) return 0.55;
  if (month === 2) return 0.78;
  if (month === 3) return 0.95;
  return 1;
}

function buildModel(headcount: number) {
  const vettedMonthlyPerWorker =
    VETTED_MONTHLY_INR.payroll +
    VETTED_MONTHLY_INR.turnover +
    VETTED_MONTHLY_INR.rework +
    VETTED_MONTHLY_INR.downtime +
    VETTED_MONTHLY_INR.safety;

  const nonVettedHiddenPerWorker =
    NON_VETTED_MONTHLY_INR.turnover +
    NON_VETTED_MONTHLY_INR.rework +
    NON_VETTED_MONTHLY_INR.downtime +
    NON_VETTED_MONTHLY_INR.safety;

  const points: MonthlyPoint[] = [];
  let vettedCum = VETTED_UPFRONT_INR * headcount;
  let nonVettedCum = NON_VETTED_UPFRONT_INR * headcount;

  points.push({
    month: 0,
    vettedCumInr: vettedCum,
    nonVettedCumInr: nonVettedCum,
    netSavingsInr: nonVettedCum - vettedCum,
    vettedMonthlyInr: vettedCum,
    nonVettedMonthlyInr: nonVettedCum,
  });

  let totalRampFactor = 0;
  for (let m = 1; m <= HORIZON_MONTHS; m += 1) {
    const ramp = getHiddenDragRamp(m);
    totalRampFactor += ramp;
    const vMo = vettedMonthlyPerWorker * headcount;
    const nvMo = (NON_VETTED_MONTHLY_INR.payroll + nonVettedHiddenPerWorker * ramp) * headcount;
    vettedCum += vMo;
    nonVettedCum += nvMo;
    points.push({
      month: m,
      vettedCumInr: vettedCum,
      nonVettedCumInr: nonVettedCum,
      netSavingsInr: nonVettedCum - vettedCum,
      vettedMonthlyInr: vMo,
      nonVettedMonthlyInr: nvMo,
    });
  }

  // Compute exact interpolated break-even month where nonVettedCum crosses above vettedCum
  let breakEvenMonth = 3.1;
  let breakEvenCostInr = points[3]?.vettedCumInr ?? 0;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    if (prev.netSavingsInr <= 0 && curr.netSavingsInr > 0) {
      const span = curr.netSavingsInr - prev.netSavingsInr;
      const t = span > 0 ? -prev.netSavingsInr / span : 0;
      breakEvenMonth = prev.month + t;
      breakEvenCostInr = prev.vettedCumInr + (curr.vettedCumInr - prev.vettedCumInr) * t;
      break;
    }
  }

  const finalPoint = points[points.length - 1];
  const totalSavingsInr = finalPoint.netSavingsInr;
  const costReductionPct =
    finalPoint.nonVettedCumInr > 0
      ? (totalSavingsInr / finalPoint.nonVettedCumInr) * 100
      : 0;

  const breakdown: BreakdownItem[] = (
    ['payroll', 'turnover', 'rework', 'downtime', 'safety'] as PillarKey[]
  ).map((key) => {
    const vettedInr =
      (key === 'payroll' ? VETTED_UPFRONT_INR : 0) * headcount +
      VETTED_MONTHLY_INR[key] * HORIZON_MONTHS * headcount;
    const nonVettedInr =
      key === 'payroll'
        ? (NON_VETTED_UPFRONT_INR + NON_VETTED_MONTHLY_INR.payroll * HORIZON_MONTHS) * headcount
        : NON_VETTED_MONTHLY_INR[key] * totalRampFactor * headcount;
    const deltaPct = nonVettedInr > 0 ? ((vettedInr - nonVettedInr) / nonVettedInr) * 100 : 0;
    return { key, vettedInr, nonVettedInr, deltaPct };
  });

  return {
    points,
    breakEvenMonth,
    breakEvenCostInr,
    totalSavingsInr,
    costReductionPct,
    breakdown,
  };
}

interface ManpowerCostBenefitChartProps {
  onOpenCalculator?: () => void;
  onRequestQuote?: () => void;
}

export function ManpowerCostBenefitChart({
  onOpenCalculator,
  onRequestQuote,
}: ManpowerCostBenefitChartProps) {
  const { language } = useLanguage();
  const { currency } = useCurrency();
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const isRtl = language === 'ar';
  const copy = COPY[language] ?? COPY.en;

  const [view, setView] = useState<ChartView>('trajectory');
  const [headcount, setHeadcount] = useState<HeadcountOption>(50);
  const [containerWidth, setContainerWidth] = useState<number>(600);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [hoveredPillar, setHoveredPillar] = useState<PillarKey | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const syncTrajectoryHoverRef = useRef<((month: number | null) => void) | null>(null);

  const model = useMemo(() => buildModel(headcount), [headcount]);
  const breakEvenLabel = model.breakEvenMonth.toFixed(1);

  // Observe container width for fluid responsive SVG sizing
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

  // Reset hover selection when switching chart mode
  useEffect(() => {
    setHoveredMonth(null);
    setHoveredPillar(null);
  }, [view]);

  const chartHeight = containerWidth < 460 ? 236 : 276;

  // Render D3 chart declaratively inside SVG
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const width = containerWidth;
    const height = chartHeight;
    const isNarrow = width < 460;

    const palette = isDark
      ? {
          grid: '#252A33',
          axis: '#353B46',
          axisText: '#9CA3AF',
          vetted: '#5BD68D',
          vettedFillTop: 'rgba(91, 214, 141, 0.22)',
          vettedFillBottom: 'rgba(91, 214, 141, 0.03)',
          nonVetted: '#D69E56',
          nonVettedBar: '#A1743B',
          upfrontFill: 'rgba(214, 158, 86, 0.16)',
          calloutText: '#F2C98A',
          calloutBg: '#1C1914',
          calloutStroke: 'rgba(214, 158, 86, 0.55)',
          markerRing: '#12151A',
          crosshair: 'rgba(247, 247, 244, 0.28)',
        }
      : {
          grid: '#E8E7E0',
          axis: '#D4D2C9',
          axisText: '#4B515C',
          vetted: '#1E6B43',
          vettedFillTop: 'rgba(30, 107, 67, 0.18)',
          vettedFillBottom: 'rgba(30, 107, 67, 0.02)',
          nonVetted: '#9A5B13',
          nonVettedBar: '#B87A32',
          upfrontFill: 'rgba(154, 91, 19, 0.14)',
          calloutText: '#7C470B',
          calloutBg: '#FAF7F0',
          calloutStroke: 'rgba(154, 91, 19, 0.45)',
          markerRing: '#FFFFFF',
          crosshair: 'rgba(18, 20, 23, 0.24)',
        };

    svg.attr('viewBox', `0 0 ${width} ${height}`).attr('height', height);
    syncTrajectoryHoverRef.current = null;

    if (view === 'trajectory') {
      const margin = {
        top: 28,
        right: isNarrow ? 14 : 24,
        bottom: 36,
        left: isNarrow ? 54 : 66,
      };
      const innerW = Math.max(120, width - margin.left - margin.right);
      const innerH = Math.max(100, height - margin.top - margin.bottom);

      const defs = svg.append('defs');

      const savingsGrad = defs
        .append('linearGradient')
        .attr('id', `savings-grad-${uid}`)
        .attr('x1', '0%')
        .attr('y1', '0%')
        .attr('x2', '100%')
        .attr('y2', '0%');
      savingsGrad.append('stop').attr('offset', '0%').attr('stop-color', palette.vettedFillBottom);
      savingsGrad.append('stop').attr('offset', '100%').attr('stop-color', palette.vettedFillTop);

      const xScale = d3.scaleLinear().domain([0, HORIZON_MONTHS]).range([0, innerW]);

      const maxValInr =
        d3.max(model.points, (d) => Math.max(d.nonVettedCumInr, d.vettedCumInr)) ?? 1;
      const yScale = d3
        .scaleLinear()
        .domain([0, maxValInr * 1.09])
        .nice(5)
        .range([innerH, 0]);

      const breakX = xScale(model.breakEvenMonth);
      const breakY = yScale(model.breakEvenCostInr);

      // Clip paths to separate pre-breakeven upfront delta vs post-breakeven net savings ribbon
      defs
        .append('clipPath')
        .attr('id', `clip-post-${uid}`)
        .append('rect')
        .attr('x', breakX)
        .attr('y', 0)
        .attr('width', Math.max(0, innerW - breakX))
        .attr('height', innerH);

      defs
        .append('clipPath')
        .attr('id', `clip-pre-${uid}`)
        .append('rect')
        .attr('x', 0)
        .attr('y', 0)
        .attr('width', Math.max(0, breakX))
        .attr('height', innerH);

      const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

      // Horizontal hairline gridlines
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

      // Shaded area between curves
      const betweenArea = d3
        .area<MonthlyPoint>()
        .x((d) => xScale(d.month))
        .y0((d) => yScale(d.vettedCumInr))
        .y1((d) => yScale(d.nonVettedCumInr))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(model.points)
        .attr('clip-path', `url(#clip-pre-${uid})`)
        .attr('fill', palette.upfrontFill)
        .attr('d', betweenArea)
        .attr('opacity', prefersReducedMotion ? 1 : 0)
        .transition()
        .duration(prefersReducedMotion ? 0 : 480)
        .attr('opacity', 1);

      g.append('path')
        .datum(model.points)
        .attr('clip-path', `url(#clip-post-${uid})`)
        .attr('fill', `url(#savings-grad-${uid})`)
        .attr('d', betweenArea)
        .attr('opacity', prefersReducedMotion ? 1 : 0)
        .transition()
        .duration(prefersReducedMotion ? 0 : 600)
        .delay(prefersReducedMotion ? 0 : 120)
        .attr('opacity', 1);

      // Axes
      const xTickValues = isNarrow ? [0, 6, 12, 18, 24] : [0, 3, 6, 9, 12, 15, 18, 21, 24];
      const xAxis = d3
        .axisBottom(xScale)
        .tickValues(xTickValues)
        .tickSize(4)
        .tickPadding(8)
        .tickFormat((d) => `M${Number(d)}`);

      const xAxisG = g
        .append('g')
        .attr('transform', `translate(0,${innerH})`)
        .call(xAxis);
      xAxisG.select('.domain').attr('stroke', palette.axis);
      xAxisG.selectAll('.tick line').attr('stroke', palette.axis);
      xAxisG
        .selectAll('text')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', isNarrow ? '10px' : '10.5px');

      const yAxis = d3
        .axisLeft(yScale)
        .tickValues(yTicks)
        .tickSize(0)
        .tickPadding(8)
        .tickFormat((d) => formatCompactAxisValue(convertFromInr(Number(d), currency), currency));

      const yAxisG = g.append('g').call(yAxis);
      yAxisG.select('.domain').remove();
      yAxisG
        .selectAll('text')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', isNarrow ? '9.5px' : '10.5px');

      // Line generators
      const nonVettedLine = d3
        .line<MonthlyPoint>()
        .x((d) => xScale(d.month))
        .y((d) => yScale(d.nonVettedCumInr))
        .curve(d3.curveMonotoneX);

      const vettedLine = d3
        .line<MonthlyPoint>()
        .x((d) => xScale(d.month))
        .y((d) => yScale(d.vettedCumInr))
        .curve(d3.curveMonotoneX);

      const nvPath = g
        .append('path')
        .datum(model.points)
        .attr('fill', 'none')
        .attr('stroke', palette.nonVetted)
        .attr('stroke-width', 2.25)
        .attr('stroke-dasharray', '5,3.5')
        .attr('stroke-linecap', 'round')
        .attr('d', nonVettedLine);

      if (!prefersReducedMotion) {
        nvPath
          .attr('opacity', 0)
          .transition()
          .duration(460)
          .ease(d3.easeCubicOut)
          .attr('opacity', 1);
      }

      const vPath = g
        .append('path')
        .datum(model.points)
        .attr('fill', 'none')
        .attr('stroke', palette.vetted)
        .attr('stroke-width', 2.6)
        .attr('stroke-linecap', 'round')
        .attr('d', vettedLine);

      if (!prefersReducedMotion) {
        const totalLen = vPath.node()?.getTotalLength() ?? 0;
        if (totalLen > 0) {
          vPath
            .attr('stroke-dasharray', `${totalLen} ${totalLen}`)
            .attr('stroke-dashoffset', totalLen)
            .transition()
            .duration(680)
            .ease(d3.easeCubicOut)
            .attr('stroke-dashoffset', 0)
            .on('end', () => {
              vPath.attr('stroke-dasharray', null);
            });
        }
      }

      // Break-even guide line & crossover marker
      const breakGroup = g.append('g').attr('aria-hidden', 'true');
      breakGroup
        .append('line')
        .attr('x1', breakX)
        .attr('x2', breakX)
        .attr('y1', -4)
        .attr('y2', innerH)
        .attr('stroke', palette.nonVetted)
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '3,3')
        .attr('opacity', 0.72);

      breakGroup
        .append('circle')
        .attr('cx', breakX)
        .attr('cy', breakY)
        .attr('r', 5)
        .attr('fill', palette.nonVetted)
        .attr('stroke', palette.markerRing)
        .attr('stroke-width', 2);

      const labelText = copy.breakEvenCallout(breakEvenLabel);
      const pillW = Math.max(96, labelText.length * 6.4 + 14);
      const pillX = Math.min(Math.max(0, breakX - 10), innerW - pillW);
      breakGroup
        .append('rect')
        .attr('x', pillX)
        .attr('y', -22)
        .attr('width', pillW)
        .attr('height', 18)
        .attr('rx', 3)
        .attr('fill', palette.calloutBg)
        .attr('stroke', palette.calloutStroke)
        .attr('stroke-width', 1);

      breakGroup
        .append('text')
        .attr('x', pillX + pillW / 2)
        .attr('y', -10)
        .attr('text-anchor', 'middle')
        .attr('fill', palette.calloutText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', '9.5px')
        .attr('font-weight', 600)
        .text(labelText);

      // End-of-horizon anchor dots (Month 24)
      const last = model.points[model.points.length - 1];
      g.append('circle')
        .attr('cx', xScale(last.month))
        .attr('cy', yScale(last.nonVettedCumInr))
        .attr('r', 3.5)
        .attr('fill', palette.nonVetted);

      g.append('circle')
        .attr('cx', xScale(last.month))
        .attr('cy', yScale(last.vettedCumInr))
        .attr('r', 3.5)
        .attr('fill', palette.vetted);

      // Active hover crosshair & highlighted dots
      const activeLayer = g.append('g').attr('class', 'pointer-events-none');
      const focusLine = activeLayer
        .append('line')
        .attr('y1', 0)
        .attr('y2', innerH)
        .attr('stroke', palette.crosshair)
        .attr('stroke-width', 1.25)
        .style('opacity', 0);

      const focusDotNv = activeLayer
        .append('circle')
        .attr('r', 5)
        .attr('fill', palette.nonVetted)
        .attr('stroke', palette.markerRing)
        .attr('stroke-width', 2)
        .style('opacity', 0);

      const focusDotV = activeLayer
        .append('circle')
        .attr('r', 5)
        .attr('fill', palette.vetted)
        .attr('stroke', palette.markerRing)
        .attr('stroke-width', 2)
        .style('opacity', 0);

      const syncHoverVisual = (month: number | null) => {
        if (month === null || !model.points[month]) {
          focusLine.style('opacity', 0);
          focusDotNv.style('opacity', 0);
          focusDotV.style('opacity', 0);
          return;
        }
        const pt = model.points[month];
        const px = xScale(pt.month);
        focusLine.attr('x1', px).attr('x2', px).style('opacity', 1);
        focusDotNv.attr('cx', px).attr('cy', yScale(pt.nonVettedCumInr)).style('opacity', 1);
        focusDotV.attr('cx', px).attr('cy', yScale(pt.vettedCumInr)).style('opacity', 1);
      };

      syncTrajectoryHoverRef.current = syncHoverVisual;

      // Transparent interaction overlay using d3.bisector
      const bisect = d3.bisector<MonthlyPoint, number>((d) => d.month).center;
      g.append('rect')
        .attr('width', innerW)
        .attr('height', innerH)
        .attr('fill', 'transparent')
        .style('cursor', 'crosshair')
        .on('pointermove pointerdown', (event: PointerEvent) => {
          const [mx] = d3.pointer(event);
          const rawMonth = xScale.invert(mx);
          const idx = Math.max(0, Math.min(HORIZON_MONTHS, bisect(model.points, rawMonth)));
          syncHoverVisual(idx);
          setHoveredMonth((prev) => (prev === idx ? prev : idx));
        })
        .on('pointerleave', () => {
          syncHoverVisual(null);
          setHoveredMonth(null);
        });
    } else {
      // Grouped Bar Chart for 24-Month Cost Drivers
      const margin = {
        top: 18,
        right: isNarrow ? 10 : 20,
        bottom: 42,
        left: isNarrow ? 54 : 66,
      };
      const innerW = Math.max(120, width - margin.left - margin.right);
      const innerH = Math.max(100, height - margin.top - margin.bottom);

      const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

      const x0 = d3
        .scaleBand<PillarKey>()
        .domain(model.breakdown.map((d) => d.key))
        .range([0, innerW])
        .paddingInner(isNarrow ? 0.24 : 0.3)
        .paddingOuter(0.12);

      const x1 = d3
        .scaleBand<'nonVetted' | 'vetted'>()
        .domain(['nonVetted', 'vetted'])
        .range([0, x0.bandwidth()])
        .padding(0.12);

      const maxBarInr =
        d3.max(model.breakdown, (d) => Math.max(d.nonVettedInr, d.vettedInr)) ?? 1;
      const yScale = d3
        .scaleLinear()
        .domain([0, maxBarInr * 1.12])
        .nice(5)
        .range([innerH, 0]);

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

      const yAxis = d3
        .axisLeft(yScale)
        .tickValues(yTicks)
        .tickSize(0)
        .tickPadding(8)
        .tickFormat((d) => formatCompactAxisValue(convertFromInr(Number(d), currency), currency));

      const yAxisG = g.append('g').call(yAxis);
      yAxisG.select('.domain').remove();
      yAxisG
        .selectAll('text')
        .attr('fill', palette.axisText)
        .attr('font-family', 'var(--font-mono)')
        .attr('font-size', isNarrow ? '9.5px' : '10.5px');

      const xAxis = d3
        .axisBottom(x0)
        .tickSize(0)
        .tickPadding(10)
        .tickFormat((key) => copy.pillars[key].shortLabel);

      const xAxisG = g
        .append('g')
        .attr('transform', `translate(0,${innerH})`)
        .call(xAxis);
      xAxisG.select('.domain').attr('stroke', palette.axis);
      xAxisG
        .selectAll('text')
        .attr('fill', palette.axisText)
        .attr('font-size', isNarrow ? '9.5px' : '11px')
        .attr('font-weight', 500);

      const groups = g
        .selectAll('g.pillar-group')
        .data(model.breakdown)
        .join('g')
        .attr('class', 'pillar-group')
        .attr('transform', (d) => `translate(${x0(d.key) ?? 0},0)`)
        .style('cursor', 'pointer')
        .on('pointerenter pointerdown', (_event, d) => {
          setHoveredPillar(d.key);
        })
        .on('pointerleave', () => {
          setHoveredPillar(null);
        });

      // Invisible hit target per pillar column
      groups
        .append('rect')
        .attr('x', -4)
        .attr('y', 0)
        .attr('width', x0.bandwidth() + 8)
        .attr('height', innerH)
        .attr('rx', 4)
        .attr('fill', (d) =>
          hoveredPillar === d.key
            ? isDark
              ? 'rgba(255,255,255,0.04)'
              : 'rgba(18,20,23,0.035)'
            : 'transparent'
        );

      const barSeries: Array<{
        id: 'nonVetted' | 'vetted';
        getValue: (d: BreakdownItem) => number;
        fill: string;
      }> = [
        { id: 'nonVetted', getValue: (d) => d.nonVettedInr, fill: palette.nonVettedBar },
        { id: 'vetted', getValue: (d) => d.vettedInr, fill: palette.vetted },
      ];

      barSeries.forEach((series, sIdx) => {
        const rects = groups
          .append('rect')
          .attr('x', x1(series.id) ?? 0)
          .attr('width', x1.bandwidth())
          .attr('rx', 2.5)
          .attr('fill', series.fill)
          .attr('opacity', (d) => (hoveredPillar && hoveredPillar !== d.key ? 0.48 : 0.96));

        if (prefersReducedMotion) {
          rects
            .attr('y', (d) => yScale(series.getValue(d)))
            .attr('height', (d) => Math.max(2, innerH - yScale(series.getValue(d))));
        } else {
          rects
            .attr('y', innerH)
            .attr('height', 0)
            .transition()
            .duration(440)
            .delay((_d, i) => i * 45 + sIdx * 55)
            .ease(d3.easeCubicOut)
            .attr('y', (d) => yScale(series.getValue(d)))
            .attr('height', (d) => Math.max(2, innerH - yScale(series.getValue(d))));
        }
      });

      // Percentage delta label directly above each pair on non-tiny screens
      if (width >= 390) {
        groups
          .append('text')
          .attr('x', x0.bandwidth() / 2)
          .attr('y', (d) => yScale(Math.max(d.nonVettedInr, d.vettedInr)) - 6)
          .attr('text-anchor', 'middle')
          .attr('font-family', 'var(--font-mono)')
          .attr('font-size', isNarrow ? '8.5px' : '9.5px')
          .attr('font-weight', 600)
          .attr('fill', (d) => (d.deltaPct <= 0 ? palette.vetted : palette.nonVetted))
          .text((d) => `${d.deltaPct > 0 ? '+' : ''}${Math.round(d.deltaPct)}%`);
      }
    }
  }, [
    breakEvenLabel,
    chartHeight,
    containerWidth,
    copy,
    currency,
    isDark,
    model,
    prefersReducedMotion,
    uid,
    view,
  ]);

  // Separate lightweight effect to update active hover visuals without re-running entry animations
  useEffect(() => {
    if (view === 'trajectory') {
      syncTrajectoryHoverRef.current?.(hoveredMonth);
      return;
    }

    const svgEl = svgRef.current;
    if (!svgEl) return;
    const svg = d3.select(svgEl);

    svg
      .selectAll<SVGGElement, BreakdownItem>('g.pillar-group')
      .each(function (d) {
        const group = d3.select(this);
        const isMatch = hoveredPillar === d.key;
        group
          .select('rect')
          .attr(
            'fill',
            isMatch
              ? isDark
                ? 'rgba(255,255,255,0.045)'
                : 'rgba(18,20,23,0.04)'
              : 'transparent'
          );
        group
          .selectAll('rect')
          .filter((_datum, idx) => idx > 0)
          .attr('opacity', hoveredPillar && !isMatch ? 0.45 : 0.96);
      });
  }, [hoveredMonth, hoveredPillar, isDark, view]);

  const activePoint =
    hoveredMonth !== null ? model.points[hoveredMonth] ?? null : null;
  const activePillarItem =
    hoveredPillar !== null
      ? model.breakdown.find((item) => item.key === hoveredPillar) ?? null
      : null;

  const handleSvgKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (view === 'trajectory') {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setHoveredMonth((prev) => (prev === null ? 3 : Math.min(HORIZON_MONTHS, prev + 1)));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setHoveredMonth((prev) => (prev === null ? 24 : Math.max(0, prev - 1)));
      } else if (event.key === 'Escape') {
        setHoveredMonth(null);
      }
    } else {
      const keys = model.breakdown.map((b) => b.key);
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setHoveredPillar((prev) => {
          const idx = prev ? keys.indexOf(prev) : -1;
          return keys[(idx + 1) % keys.length];
        });
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setHoveredPillar((prev) => {
          const idx = prev ? keys.indexOf(prev) : 0;
          return keys[(idx - 1 + keys.length) % keys.length];
        });
      } else if (event.key === 'Escape') {
        setHoveredPillar(null);
      }
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="print-avoid-break rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#13161B] p-4 sm:p-5 space-y-4"
    >
      {/* Header + Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766]">
              {copy.kicker}
            </div>
            <h4 className="font-display text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight mt-0.5 text-balance">
              {copy.heading}
            </h4>
            <p className="text-xs text-[#525866] dark:text-[#A5ACB8] mt-0.5 leading-relaxed">
              {copy.subtitle}
            </p>
          </div>
          <span
            dir="ltr"
            className="font-mono text-[10.5px] text-[#525866] dark:text-[#9CA3AF] tabular-nums shrink-0"
          >
            {CURRENCY_META[currency].shortLabel} · {CURRENCY_META[currency].rateLabel}
          </span>
        </div>

        {/* Segmented Chart View + Headcount Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#E6E5DE] dark:border-[#242830] print:hidden">
          <div
            role="group"
            aria-label={copy.tabGroupAria}
            className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#DFDDD5] dark:border-[#2D323B]"
          >
            <button
              type="button"
              onClick={() => setView('trajectory')}
              aria-pressed={view === 'trajectory'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] rounded-xs text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                view === 'trajectory'
                  ? 'bg-white dark:bg-[#262B34] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                  : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
              <span>{copy.tabTrajectory}</span>
            </button>
            <button
              type="button"
              onClick={() => setView('breakdown')}
              aria-pressed={view === 'breakdown'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] rounded-xs text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                view === 'breakdown'
                  ? 'bg-white dark:bg-[#262B34] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                  : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>{copy.tabBreakdown}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#525866] dark:text-[#A5ACB8] whitespace-nowrap">
              {copy.crewLabel}:
            </span>
            <div
              role="group"
              aria-label={copy.crewGroupAria}
              className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#DFDDD5] dark:border-[#2D323B]"
            >
              {HEADCOUNT_OPTIONS.map((count) => {
                const active = headcount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setHeadcount(count)}
                    aria-pressed={active}
                    className={`px-2 py-1 min-h-[28px] rounded-xs font-mono text-[11px] font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#525866] dark:text-[#A5ACB8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 3-Column Tabular KPI Strip (clean hairline divider, zero pill clutter) */}
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-3 border-y border-[#E6E5DE] dark:border-[#242830]">
        <div>
          <dt className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">
            {copy.kpiSavingsLabel}
          </dt>
          <dd
            dir="ltr"
            className="font-mono text-base sm:text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums mt-0.5"
          >
            {formatCurrencyFromInr(model.totalSavingsInr, currency)}
          </dd>
          <dd className="text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] mt-0.5">
            {headcount} {copy.crewUnit} · {copy.kpiSavingsSub}
          </dd>
        </div>

        <div className="sm:border-s sm:border-[#E6E5DE] dark:sm:border-[#242830] sm:ps-3">
          <dt className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">
            {copy.kpiBreakevenLabel}
          </dt>
          <dd className="font-mono text-base sm:text-lg font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums mt-0.5">
            {copy.kpiBreakevenValue(breakEvenLabel)}
          </dd>
          <dd className="text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] mt-0.5">
            {copy.kpiBreakevenSub}
          </dd>
        </div>

        <div className="sm:border-s sm:border-[#E6E5DE] dark:sm:border-[#242830] sm:ps-3">
          <dt className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">
            {copy.kpiReductionLabel}
          </dt>
          <dd
            dir="ltr"
            className="font-mono text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5"
          >
            −{model.costReductionPct.toFixed(1)}%
          </dd>
          <dd className="text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] mt-0.5">
            {copy.kpiReductionSub}
          </dd>
        </div>
      </dl>

      {/* Inline Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866] dark:text-[#A5ACB8]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              aria-hidden="true"
              className="w-3.5 h-[2.5px] rounded-full bg-[#1E6B43] dark:bg-[#5BD68D]"
            />
            <span className="font-medium text-[#121417] dark:text-[#F7F7F4]">
              {copy.legendVetted}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              aria-hidden="true"
              className={
                view === 'trajectory'
                  ? 'w-3.5 h-0 border-t-2 border-dashed border-[#9A5B13] dark:border-[#D69E56]'
                  : 'w-3 h-2.5 rounded-xs bg-[#B87A32] dark:bg-[#A1743B]'
              }
            />
            <span>{copy.legendNonVetted}</span>
          </span>
          {view === 'trajectory' && (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                aria-hidden="true"
                className="w-3 h-2.5 rounded-xs bg-[#1E6B43]/20 dark:bg-[#5BD68D]/25 border border-[#1E6B43]/40 dark:border-[#5BD68D]/40"
              />
              <span>{copy.legendSavingsBand}</span>
            </span>
          )}
        </div>
      </div>

      {/* Live Inspection Readout Bar (avoids occluded mobile hover tooltips while staying super crisp) */}
      <div
        role="status"
        aria-live="polite"
        className="min-h-[38px] rounded-md border border-[#E6E5DE] dark:border-[#242830] bg-white dark:bg-[#161A20] px-3 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] print:hidden"
      >
        {view === 'trajectory' && activePoint ? (
          <>
            <span className="font-mono font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums whitespace-nowrap">
              {copy.monthPrefix(activePoint.month)}
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 tabular-nums font-mono">
              <span className="text-[#9A5B13] dark:text-[#F2B766]">
                <span className="font-sans text-[#525866] dark:text-[#A5ACB8] me-1">
                  {copy.tooltipNonVetted}:
                </span>
                <span dir="ltr">{formatCurrencyFromInr(activePoint.nonVettedCumInr, currency)}</span>
              </span>
              <span className="text-[#1E6B43] dark:text-[#5BD68D]">
                <span className="font-sans text-[#525866] dark:text-[#A5ACB8] me-1">
                  {copy.tooltipVetted}:
                </span>
                <span dir="ltr">{formatCurrencyFromInr(activePoint.vettedCumInr, currency)}</span>
              </span>
              <span
                className={`font-bold ${
                  activePoint.netSavingsInr >= 0
                    ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                    : 'text-[#9A5B13] dark:text-[#F2B766]'
                }`}
              >
                <span className="font-sans font-medium me-1">
                  {activePoint.netSavingsInr >= 0
                    ? copy.tooltipNetSavings
                    : copy.tooltipUpfrontDelta}
                  :
                </span>
                <span dir="ltr">
                  {activePoint.netSavingsInr >= 0 ? '+' : '−'}
                  {formatCurrencyFromInr(Math.abs(activePoint.netSavingsInr), currency)}
                </span>
              </span>
            </div>
          </>
        ) : view === 'breakdown' && activePillarItem ? (
          <>
            <div className="min-w-0 flex items-center gap-2">
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                {copy.pillars[activePillarItem.key].label}
              </span>
              <span aria-hidden="true" className="text-[#9CA3AF] hidden sm:inline">
                ·
              </span>
              <span className="text-[#525866] dark:text-[#A5ACB8] truncate hidden sm:inline">
                {copy.pillars[activePillarItem.key].note}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 tabular-nums font-mono">
              <span className="text-[#9A5B13] dark:text-[#F2B766]">
                <span dir="ltr">
                  {formatCurrencyFromInr(activePillarItem.nonVettedInr, currency)}
                </span>
              </span>
              <span className="text-[#1E6B43] dark:text-[#5BD68D]">
                <span dir="ltr">{formatCurrencyFromInr(activePillarItem.vettedInr, currency)}</span>
              </span>
              <span
                dir="ltr"
                className={`font-bold ${
                  activePillarItem.deltaPct <= 0
                    ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                    : 'text-[#9A5B13] dark:text-[#F2B766]'
                }`}
              >
                {activePillarItem.deltaPct > 0 ? '+' : ''}
                {activePillarItem.deltaPct.toFixed(0)}%
              </span>
            </div>
          </>
        ) : (
          <span className="text-[#525866] dark:text-[#9CA3AF]">{copy.tooltipHint}</span>
        )}
      </div>

      {/* Responsive D3.js SVG Viewport */}
      <div ref={wrapperRef} dir="ltr" className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          role="img"
          tabIndex={0}
          onKeyDown={handleSvgKeyDown}
          aria-label={view === 'trajectory' ? copy.chartAriaTrajectory : copy.chartAriaBreakdown}
          className="block w-full select-none touch-pan-y rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        />
      </div>

      {/* Methodology Footnote & Action Row */}
      <div className="pt-2.5 border-t border-[#E6E5DE] dark:border-[#242830] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <p className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] leading-relaxed max-w-xl">
          {copy.methodology}
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
          {onOpenCalculator && (
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-md border border-[#D9D8D0] dark:border-[#323740] bg-white dark:bg-[#181C22] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Calculator className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>{copy.openCalculatorCta}</span>
            </button>
          )}
          {onRequestQuote && (
            <button
              type="button"
              onClick={onRequestQuote}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[32px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <span>{copy.requestQuoteCta}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
