import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  Clock,
  Download,
  Factory,
  FileJson,
  FileSpreadsheet,
  FileText,
  HardHat,
  Info,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import {
  CurrencyCode,
  convertFromInr,
  formatCompactAxisValue,
  formatConvertedValue,
  formatCurrencyFromInr,
} from '../utils/currency';
import {
  downloadManpowerRoiReportCsv,
  downloadManpowerRoiReportJson,
  downloadManpowerRoiReportPdf,
  RoiReportPayload,
} from '../utils/roiReportExport';
import { CurrencyToggle } from './CurrencyToggle';
import { RoiRetainedValueD3Chart } from './RoiRetainedValueD3Chart';

interface ManpowerRoiCalculatorProps {
  onRequestQuote: () => void;
}

type CrewTier = 'facility' | 'mep' | 'engineering';
type IndustrySector = 'construction' | 'manufacturing' | 'logistics' | 'facility';
type ProjectionModel = 'aggressive' | 'conservative';
type MarketScenario = 'optimistic' | 'baseline' | 'stress-test';
type ChartView = 'cumulative' | 'breakdown';
type HorizonMonths = 6 | 12 | 24;

interface MarketScenarioProfile {
  attritionDelta: number;
  targetRetentionPct: number;
  recommendedModel: ProjectionModel;
  recruitmentCostMultiplier: number;
  downtimeCostMultiplier: number;
  daysSavedBonus: number;
}

const MARKET_SCENARIO_PROFILES: Record<MarketScenario, MarketScenarioProfile> = {
  optimistic: {
    attritionDelta: -6,
    targetRetentionPct: 94,
    recommendedModel: 'aggressive',
    recruitmentCostMultiplier: 0.9,
    downtimeCostMultiplier: 0.85,
    daysSavedBonus: 4,
  },
  baseline: {
    attritionDelta: 0,
    targetRetentionPct: 88,
    recommendedModel: 'aggressive',
    recruitmentCostMultiplier: 1.0,
    downtimeCostMultiplier: 1.0,
    daysSavedBonus: 0,
  },
  'stress-test': {
    attritionDelta: 10,
    targetRetentionPct: 76,
    recommendedModel: 'conservative',
    recruitmentCostMultiplier: 1.24,
    downtimeCostMultiplier: 1.32,
    daysSavedBonus: -3,
  },
};

interface ProjectionModelProfile {
  recruitmentMultiplier: number;
  complianceMultiplier: number;
  upfrontSpikeMultiplier: number;
  downtimeCostMultiplier: number;
  daysSavedBonus: number;
  turnoverDropBonus: number;
  mahiAttritionEfficiency: number;
}

const PROJECTION_PROFILES: Record<ProjectionModel, ProjectionModelProfile> = {
  aggressive: {
    recruitmentMultiplier: 1.24,
    complianceMultiplier: 1.04,
    upfrontSpikeMultiplier: 1.35,
    downtimeCostMultiplier: 1.22,
    daysSavedBonus: 7,
    turnoverDropBonus: 2,
    mahiAttritionEfficiency: 1,
  },
  conservative: {
    recruitmentMultiplier: 0.86,
    complianceMultiplier: 1.18,
    upfrontSpikeMultiplier: 0.82,
    downtimeCostMultiplier: 0.88,
    daysSavedBonus: 0,
    turnoverDropBonus: 9,
    mahiAttritionEfficiency: 1.14,
  },
};

interface TierModel {
  monthlyBaseInrPerWorker: number;
  monthlyRecruitmentSavedPerWorker: number;
  monthlyComplianceAttritionSavedPerWorker: number;
  daysSaved: number;
  turnoverDropPercent: number;
}

interface IndustryProfile {
  costMultiplier: number;
  defaultAttritionPct: number;
  vacancyDowntimeMultiplier: number;
  statutoryRiskMultiplier: number;
  daysSavedBonus: number;
  turnoverDropBonus: number;
}

const TIER_MODELS: Record<CrewTier, TierModel> = {
  facility: {
    monthlyBaseInrPerWorker: 22_000,
    monthlyRecruitmentSavedPerWorker: 2_400,
    monthlyComplianceAttritionSavedPerWorker: 1_800,
    daysSaved: 18,
    turnoverDropPercent: 28,
  },
  mep: {
    monthlyBaseInrPerWorker: 32_000,
    monthlyRecruitmentSavedPerWorker: 3_800,
    monthlyComplianceAttritionSavedPerWorker: 2_700,
    daysSaved: 22,
    turnoverDropPercent: 34,
  },
  engineering: {
    monthlyBaseInrPerWorker: 54_000,
    monthlyRecruitmentSavedPerWorker: 6_200,
    monthlyComplianceAttritionSavedPerWorker: 4_300,
    daysSaved: 28,
    turnoverDropPercent: 38,
  },
};

const INDUSTRY_PROFILES: Record<IndustrySector, IndustryProfile> = {
  construction: {
    costMultiplier: 1.12,
    defaultAttritionPct: 28,
    vacancyDowntimeMultiplier: 1.22,
    statutoryRiskMultiplier: 1.18,
    daysSavedBonus: 4,
    turnoverDropBonus: 6,
  },
  manufacturing: {
    costMultiplier: 1.08,
    defaultAttritionPct: 24,
    vacancyDowntimeMultiplier: 1.28,
    statutoryRiskMultiplier: 1.14,
    daysSavedBonus: 3,
    turnoverDropBonus: 5,
  },
  logistics: {
    costMultiplier: 0.96,
    defaultAttritionPct: 32,
    vacancyDowntimeMultiplier: 1.16,
    statutoryRiskMultiplier: 1.05,
    daysSavedBonus: 5,
    turnoverDropBonus: 7,
  },
  facility: {
    costMultiplier: 0.92,
    defaultAttritionPct: 34,
    vacancyDowntimeMultiplier: 1.06,
    statutoryRiskMultiplier: 1.1,
    daysSavedBonus: 2,
    turnoverDropBonus: 8,
  },
};

const INDUSTRY_ORDER: { id: IndustrySector; Icon: typeof HardHat }[] = [
  { id: 'construction', Icon: HardHat },
  { id: 'manufacturing', Icon: Factory },
  { id: 'logistics', Icon: Truck },
  { id: 'facility', Icon: Building2 },
];

const HEADCOUNT_PRESETS = [25, 50, 100, 250, 500];
const HORIZON_OPTIONS: HorizonMonths[] = [6, 12, 24];

const DEFAULT_SIMULATION_STATE = {
  marketScenario: 'baseline' as MarketScenario,
  projectionModel: 'aggressive' as ProjectionModel,
  industry: 'construction' as IndustrySector,
  tier: 'mep' as CrewTier,
  headcount: 75,
  attritionPct: INDUSTRY_PROFILES.construction.defaultAttritionPct,
  retentionPct: 88,
  horizonMonths: 12 as HorizonMonths,
};

const PDF_ENGLISH_LABELS = {
  marketScenarios: {
    optimistic: 'Optimistic',
    baseline: 'Baseline',
    'stress-test': 'Stress-Test',
  } as Record<MarketScenario, string>,
  projectionModels: {
    aggressive: {
      label: 'Aggressive Recruitment',
      note: 'Rapid ramp-up & max sourcing leverage',
    },
    conservative: {
      label: 'Conservative Retention',
      note: 'Phased stability & compliance buffer',
    },
  } as Record<ProjectionModel, { label: string; note: string }>,
  industries: {
    construction: 'MEP & Construction',
    manufacturing: 'Manufacturing & CNC',
    logistics: '3PL & Warehousing',
    facility: 'Corporate Facilities',
  } as Record<IndustrySector, string>,
  tiers: {
    facility: 'Facility & Logistics',
    mep: 'MEP & Technical',
    engineering: 'Engineering & Site Lead',
  } as Record<CrewTier, string>,
  pillars: [
    'Sourcing & Testing',
    'Attrition Re-Hiring',
    'PF/ESIC Compliance',
    'Vacancy Downtime',
  ],
};

function formatCompactChartAxis(convertedValue: number, currency: CurrencyCode): string {
  return formatCompactAxisValue(convertedValue, currency);
}

interface ChartTooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: {
    rawConventionalInr?: number;
    rawMahiInr?: number;
    rawNetSavingsInr?: number;
  };
}

interface CustomChartTooltipProps {
  active?: boolean;
  payload?: readonly ChartTooltipEntry[];
  label?: string | number;
  currency: CurrencyCode;
  isDark: boolean;
}

function RoiChartTooltip({ active, payload, label, currency, isDark }: CustomChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div
      dir="ltr"
      className={`rounded-lg border px-3.5 py-2.5 text-xs shadow-xl ${
        isDark
          ? 'bg-[#121417]/95 border-[#D69E56]/50 text-[#F7F7F4]'
          : 'bg-white/95 border-[#D9D8D0] text-[#121417]'
      }`}
    >
      <div className="font-mono font-bold text-[#9A5B13] dark:text-[#F2B766] mb-1.5">{label}</div>
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = Number(entry.value ?? 0);
          const formatted = formatConvertedValue(val, currency);

          return (
            <div key={`${entry.dataKey ?? idx}`} className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] opacity-90">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color ?? '#9A5B13' }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono font-semibold tabular-nums">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface RoiVariableTooltipProps {
  title: string;
  body: string;
  impactText: string;
  align?: 'start' | 'end';
}

function RoiVariableTooltip({
  title,
  body,
  impactText,
  align = 'start',
}: RoiVariableTooltipProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tooltipId = useId();
  const prefersReducedMotion = useReducedMotion();

  const isOpen = isHovered || isPinned || isFocused;

  useEffect(() => {
    if (!isPinned) return;
    const handleOutside = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsPinned(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [isPinned]);

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        onClick={() => setIsPinned((prev) => !prev)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setIsPinned(false);
            setIsHovered(false);
            setIsFocused(false);
          }
        }}
        aria-label={title}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? tooltipId : undefined}
        className={`w-4 h-4 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
          isOpen
            ? 'text-[#9A5B13] dark:text-[#F2B766] bg-[#9A5B13]/12 dark:bg-[#D69E56]/20'
            : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
        }`}
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={tooltipId}
            role="tooltip"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.15, ease: [0.16, 1, 0.3, 1] }}
            className={`dark-keep-bg dark-keep-text absolute bottom-full mb-2 z-30 w-64 sm:w-72 rounded-lg bg-[#121417]/98 dark:bg-[#1A1F27]/98 text-[#F7F7F4] border border-[#9A5B13]/75 dark:border-[#D69E56]/75 p-3 shadow-2xl pointer-events-auto ${
              align === 'end' ? 'end-0' : 'start-0'
            }`}
          >
            <div className="text-[11px] font-semibold text-[#F2B766] mb-1">{title}</div>
            <p className="text-[11px] text-[#E2E5EA] leading-relaxed">{body}</p>
            <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] font-mono text-[#5BD68D] tabular-nums">
              {impactText}
            </div>
            <span
              aria-hidden="true"
              className={`absolute -bottom-[4.5px] w-2 h-2 rotate-45 bg-[#121417]/98 dark:bg-[#1A1F27]/98 border-b border-r border-[#9A5B13]/75 dark:border-[#D69E56]/75 ${
                align === 'end' ? 'end-2' : 'start-2'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ManpowerRoiCalculator({ onRequestQuote }: ManpowerRoiCalculatorProps) {
  const { language, t } = useLanguage();
  const { currency } = useCurrency();
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = language === 'ar';

  const [marketScenario, setMarketScenario] = useState<MarketScenario>(
    DEFAULT_SIMULATION_STATE.marketScenario
  );
  const [projectionModel, setProjectionModel] = useState<ProjectionModel>(
    DEFAULT_SIMULATION_STATE.projectionModel
  );
  const [industry, setIndustry] = useState<IndustrySector>(DEFAULT_SIMULATION_STATE.industry);
  const [tier, setTier] = useState<CrewTier>(DEFAULT_SIMULATION_STATE.tier);
  const [headcount, setHeadcount] = useState<number>(DEFAULT_SIMULATION_STATE.headcount);
  const [attritionPct, setAttritionPct] = useState<number>(DEFAULT_SIMULATION_STATE.attritionPct);
  const [retentionPct, setRetentionPct] = useState<number>(DEFAULT_SIMULATION_STATE.retentionPct);
  const [horizonMonths, setHorizonMonths] = useState<HorizonMonths>(
    DEFAULT_SIMULATION_STATE.horizonMonths
  );
  const [chartView, setChartView] = useState<ChartView>('cumulative');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [reportDownloaded, setReportDownloaded] = useState<'pdf' | 'csv' | 'json' | null>(null);
  const [justReset, setJustReset] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  const roiCopy = t.divisions.roiCalculator;

  const isModified =
    marketScenario !== DEFAULT_SIMULATION_STATE.marketScenario ||
    projectionModel !== DEFAULT_SIMULATION_STATE.projectionModel ||
    industry !== DEFAULT_SIMULATION_STATE.industry ||
    tier !== DEFAULT_SIMULATION_STATE.tier ||
    headcount !== DEFAULT_SIMULATION_STATE.headcount ||
    attritionPct !== DEFAULT_SIMULATION_STATE.attritionPct ||
    retentionPct !== DEFAULT_SIMULATION_STATE.retentionPct ||
    horizonMonths !== DEFAULT_SIMULATION_STATE.horizonMonths;

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  useEffect(() => {
    if (!reportDownloaded) return;
    const timer = window.setTimeout(() => setReportDownloaded(null), 2600);
    return () => window.clearTimeout(timer);
  }, [reportDownloaded]);

  useEffect(() => {
    if (!justReset) return;
    const timer = window.setTimeout(() => setJustReset(false), 1800);
    return () => window.clearTimeout(timer);
  }, [justReset]);

  const handleSelectIndustry = (nextIndustry: IndustrySector) => {
    setIndustry(nextIndustry);
    const scenarioDelta = MARKET_SCENARIO_PROFILES[marketScenario].attritionDelta;
    setAttritionPct(
      Math.min(45, Math.max(10, INDUSTRY_PROFILES[nextIndustry].defaultAttritionPct + scenarioDelta))
    );
  };

  const handleSelectMarketScenario = (nextScenario: MarketScenario) => {
    setMarketScenario(nextScenario);
    const profile = MARKET_SCENARIO_PROFILES[nextScenario];
    const baseAttrition = INDUSTRY_PROFILES[industry].defaultAttritionPct;
    setAttritionPct(Math.min(45, Math.max(10, baseAttrition + profile.attritionDelta)));
    setRetentionPct(profile.targetRetentionPct);
    setProjectionModel(profile.recommendedModel);
  };

  const handleResetSimulation = () => {
    setMarketScenario(DEFAULT_SIMULATION_STATE.marketScenario);
    setProjectionModel(DEFAULT_SIMULATION_STATE.projectionModel);
    setIndustry(DEFAULT_SIMULATION_STATE.industry);
    setTier(DEFAULT_SIMULATION_STATE.tier);
    setHeadcount(DEFAULT_SIMULATION_STATE.headcount);
    setAttritionPct(DEFAULT_SIMULATION_STATE.attritionPct);
    setRetentionPct(DEFAULT_SIMULATION_STATE.retentionPct);
    setHorizonMonths(DEFAULT_SIMULATION_STATE.horizonMonths);
    setExportMenuOpen(false);
    setJustReset(true);
  };

  const simulation = useMemo(() => {
    const tierModel = TIER_MODELS[tier];
    const indProfile = INDUSTRY_PROFILES[industry];
    const projProfile = PROJECTION_PROFILES[projectionModel];
    const scenarioProfile = MARKET_SCENARIO_PROFILES[marketScenario];
    const attritionFactor = 0.72 + (attritionPct / 100) * 1.35;
    const retentionFactor = 0.68 + ((retentionPct - 60) / 38) * 0.64;

    const monthlyRecruitmentSavedInr = Math.round(
      headcount *
        tierModel.monthlyRecruitmentSavedPerWorker *
        indProfile.costMultiplier *
        projProfile.recruitmentMultiplier *
        scenarioProfile.recruitmentCostMultiplier *
        (0.85 + attritionPct / 140)
    );

    const monthlyComplianceSavedInr = Math.round(
      headcount *
        tierModel.monthlyComplianceAttritionSavedPerWorker *
        indProfile.statutoryRiskMultiplier *
        projProfile.complianceMultiplier *
        attritionFactor *
        retentionFactor
    );

    const totalMonthlySavingsInr = monthlyRecruitmentSavedInr + monthlyComplianceSavedInr;
    const totalAnnualSavingsInr = totalMonthlySavingsInr * 12;
    const horizonNetSavingsInr = totalMonthlySavingsInr * horizonMonths;

    // Base monthly operating payroll & conventional hiring costs
    const mahiMonthlyOperatingCostInr = Math.round(
      headcount * tierModel.monthlyBaseInrPerWorker * indProfile.costMultiplier
    );

    const roiEfficiencyPct = Math.round(
      (totalMonthlySavingsInr / Math.max(1, mahiMonthlyOperatingCostInr)) * 100
    );

    const daysSaved = Math.max(
      7,
      tierModel.daysSaved +
        indProfile.daysSavedBonus +
        projProfile.daysSavedBonus +
        scenarioProfile.daysSavedBonus
    );
    const turnoverDropPercent = Math.min(
      64,
      Math.max(
        12,
        Math.round(
          tierModel.turnoverDropPercent +
            indProfile.turnoverDropBonus +
            projProfile.turnoverDropBonus +
            (retentionPct - 85) * 0.85
        )
      )
    );

    const recruitmentSharePct = Math.round(
      (monthlyRecruitmentSavedInr / Math.max(1, totalMonthlySavingsInr)) * 100
    );
    const complianceSharePct = 100 - recruitmentSharePct;

    // Build month-by-month cumulative timeline data for Recharts ComposedChart
    const timelineSeries = Array.from({ length: horizonMonths }, (_, idx) => {
      const m = idx + 1;
      // Aggressive Recruitment front-loads mobilization/lag savings in M1–M3; Conservative Retention compounds smoothly
      const rampFactor =
        projectionModel === 'aggressive'
          ? m <= 3
            ? 1.12
            : 1
          : Math.min(1, 0.78 + m * 0.06);
      const upfrontLagSpikeInr =
        m <= 2
          ? Math.round(
              headcount *
                3_400 *
                indProfile.vacancyDowntimeMultiplier *
                projProfile.upfrontSpikeMultiplier *
                scenarioProfile.downtimeCostMultiplier
            )
          : 0;
      const convCumInr =
        Math.round(
          (mahiMonthlyOperatingCostInr + totalMonthlySavingsInr * rampFactor) * m
        ) + upfrontLagSpikeInr;
      const mahiCumInr = mahiMonthlyOperatingCostInr * m;
      const netCumSavingsInr = Math.max(0, convCumInr - mahiCumInr);

      return {
        monthLabel: `M${m}`,
        conventionalCost: convertFromInr(convCumInr, currency),
        mahiCost: convertFromInr(mahiCumInr, currency),
        netSavings: convertFromInr(netCumSavingsInr, currency),
        conventionalInr: convCumInr,
        mahiInr: mahiCumInr,
        netSavingsInr: netCumSavingsInr,
      };
    });

    // Annual cost pillars comparison for Recharts BarChart
    const convSourcingAnnualInr = Math.round(
      headcount *
        tierModel.monthlyRecruitmentSavedPerWorker *
        12 *
        1.45 *
        indProfile.costMultiplier *
        projProfile.recruitmentMultiplier *
        scenarioProfile.recruitmentCostMultiplier
    );
    const mahiSourcingAnnualInr = Math.max(
      0,
      convSourcingAnnualInr - monthlyRecruitmentSavedInr * 12
    );

    const convAttritionAnnualInr = Math.round(
      headcount *
        (attritionPct / 100) *
        tierModel.monthlyBaseInrPerWorker *
        0.95 *
        projProfile.mahiAttritionEfficiency
    );
    const mahiAttritionAnnualInr = Math.round(
      convAttritionAnnualInr * (1 - turnoverDropPercent / 100)
    );

    const convComplianceAnnualInr = Math.round(
      headcount *
        1_650 *
        12 *
        indProfile.statutoryRiskMultiplier *
        projProfile.complianceMultiplier
    );
    const mahiComplianceAnnualInr = Math.round(convComplianceAnnualInr * 0.42);

    const convDowntimeAnnualInr = Math.round(
      headcount *
        1_900 *
        12 *
        indProfile.vacancyDowntimeMultiplier *
        projProfile.downtimeCostMultiplier *
        scenarioProfile.downtimeCostMultiplier
    );
    const mahiDowntimeAnnualInr = Math.max(
      0,
      Math.round(convDowntimeAnnualInr * Math.max(0.14, 0.36 - (retentionPct - 60) * 0.005))
    );

    const pillarData = [
      {
        pillar: roiCopy.pillarSourcing,
        conventionalCost: convertFromInr(convSourcingAnnualInr, currency),
        mahiCost: convertFromInr(mahiSourcingAnnualInr, currency),
        conventionalInr: convSourcingAnnualInr,
        mahiInr: mahiSourcingAnnualInr,
      },
      {
        pillar: roiCopy.pillarAttrition,
        conventionalCost: convertFromInr(convAttritionAnnualInr, currency),
        mahiCost: convertFromInr(mahiAttritionAnnualInr, currency),
        conventionalInr: convAttritionAnnualInr,
        mahiInr: mahiAttritionAnnualInr,
      },
      {
        pillar: roiCopy.pillarCompliance,
        conventionalCost: convertFromInr(convComplianceAnnualInr, currency),
        mahiCost: convertFromInr(mahiComplianceAnnualInr, currency),
        conventionalInr: convComplianceAnnualInr,
        mahiInr: mahiComplianceAnnualInr,
      },
      {
        pillar: roiCopy.pillarDowntime,
        conventionalCost: convertFromInr(convDowntimeAnnualInr, currency),
        mahiCost: convertFromInr(mahiDowntimeAnnualInr, currency),
        conventionalInr: convDowntimeAnnualInr,
        mahiInr: mahiDowntimeAnnualInr,
      },
    ];

    return {
      monthlyRecruitmentSavedInr,
      monthlyComplianceSavedInr,
      totalMonthlySavingsInr,
      totalAnnualSavingsInr,
      horizonNetSavingsInr,
      roiEfficiencyPct,
      daysSaved,
      turnoverDropPercent,
      recruitmentSharePct,
      complianceSharePct,
      timelineSeries,
      pillarData,
    };
  }, [
    marketScenario,
    projectionModel,
    industry,
    tier,
    headcount,
    attritionPct,
    retentionPct,
    horizonMonths,
    currency,
    roiCopy,
  ]);

  const axisTickColor = isDark ? '#B4BCC8' : '#525866';
  const gridStrokeColor = isDark ? '#2A2E35' : '#E3E2DC';
  const conventionalColor = isDark ? '#9CA3AF' : '#525866';
  const mahiColor = isDark ? '#F2B766' : '#9A5B13';
  const savingsColor = isDark ? '#5BD68D' : '#1E6B43';

  const handleExportReport = (format: 'pdf' | 'csv' | 'json') => {
    const basePayload: RoiReportPayload = {
      generatedAtIso: new Date().toISOString(),
      currency: currency,
      marketScenarioLabel:
        format === 'pdf'
          ? PDF_ENGLISH_LABELS.marketScenarios[marketScenario]
          : roiCopy.whatIfScenarios[marketScenario].label,
      projectionModelLabel:
        format === 'pdf'
          ? PDF_ENGLISH_LABELS.projectionModels[projectionModel].label
          : roiCopy.projectionModels[projectionModel].label,
      projectionModelNote:
        format === 'pdf'
          ? PDF_ENGLISH_LABELS.projectionModels[projectionModel].note
          : roiCopy.projectionModels[projectionModel].note,
      industryLabel:
        format === 'pdf'
          ? PDF_ENGLISH_LABELS.industries[industry]
          : roiCopy.industries[industry].label,
      tierLabel:
        format === 'pdf' ? PDF_ENGLISH_LABELS.tiers[tier] : roiCopy.tiers[tier].label,
      headcount,
      attritionPct,
      retentionPct,
      horizonMonths,
      monthlyRecruitmentSavedInr: simulation.monthlyRecruitmentSavedInr,
      monthlyComplianceSavedInr: simulation.monthlyComplianceSavedInr,
      totalMonthlySavingsInr: simulation.totalMonthlySavingsInr,
      totalAnnualSavingsInr: simulation.totalAnnualSavingsInr,
      horizonNetSavingsInr: simulation.horizonNetSavingsInr,
      roiEfficiencyPct: simulation.roiEfficiencyPct,
      daysSaved: simulation.daysSaved,
      turnoverDropPercent: simulation.turnoverDropPercent,
      recruitmentSharePct: simulation.recruitmentSharePct,
      complianceSharePct: simulation.complianceSharePct,
      timelineSeries: simulation.timelineSeries,
      pillarData:
        format === 'pdf'
          ? simulation.pillarData.map((row, idx) => ({
              ...row,
              pillar: PDF_ENGLISH_LABELS.pillars[idx] ?? row.pillar,
            }))
          : simulation.pillarData,
    };

    if (format === 'pdf') {
      downloadManpowerRoiReportPdf(basePayload);
    } else if (format === 'csv') {
      downloadManpowerRoiReportCsv(basePayload);
    } else {
      downloadManpowerRoiReportJson(basePayload);
    }
    setExportMenuOpen(false);
    setReportDownloaded(format);
  };

  return (
    <div
      id="manpower-roi-calculator"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mt-8 scroll-mt-20 bg-[#F7F7F4] dark:bg-[#13161B] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-5 sm:p-7"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
        <div className="max-w-2xl">
          <div className="group inline-flex items-center gap-2 text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide mb-1.5">
            <Calculator
              className="w-4 h-4 shrink-0 transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none"
              aria-hidden="true"
            />
            <span>{roiCopy.kicker}</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight text-balance">
            {roiCopy.title}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
            {roiCopy.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <CurrencyToggle layoutId="manpower-roi-currency-pill" compact />

          <button
            type="button"
            onClick={handleResetSimulation}
            disabled={!isModified && !justReset}
            title={roiCopy.resetSimulationLabel}
            className={`group inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              justReset
                ? 'bg-[#F3F9F5] dark:bg-[#14261C] text-[#1E6B43] dark:text-[#5BD68D] border-[#1E6B43]/40 dark:border-[#5BD68D]/45 cursor-default'
                : isModified
                  ? 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] cursor-pointer'
                  : 'bg-[#F2F1EC]/70 dark:bg-[#111418] text-[#7A808C] dark:text-[#6B7280] border-[#E3E2DC] dark:border-[#242830] cursor-not-allowed opacity-70'
            }`}
          >
            {justReset ? (
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <RotateCcw
                className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 transition-transform duration-200 ease-out group-hover:-rotate-45 motion-reduce:transition-none"
                aria-hidden="true"
              />
            )}
            <span>
              {justReset ? roiCopy.resetConfirmedLabel : roiCopy.resetSimulationLabel}
            </span>
          </button>

          {/* Download Report Menu (PDF / CSV / JSON) */}
          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={exportMenuOpen}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              {reportDownloaded ? (
                <Check
                  className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Download
                  className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>
                {reportDownloaded ? roiCopy.reportDownloadedLabel : roiCopy.downloadReportLabel}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                  exportMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {exportMenuOpen && (
                <motion.div
                  role="menu"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 0.14,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="absolute end-0 top-full mt-1.5 z-40 w-56 rounded-lg bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] shadow-xl p-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExportReport('pdf')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-start text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:bg-[#FAF7F0] dark:hover:bg-[#221D15] transition-colors cursor-pointer"
                  >
                    <FileText
                      className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{roiCopy.downloadPdfOption}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExportReport('csv')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-start text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:bg-[#FAF7F0] dark:hover:bg-[#221D15] transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet
                      className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{roiCopy.downloadCsvOption}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExportReport('json')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-start text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:bg-[#FAF7F0] dark:hover:bg-[#221D15] transition-colors cursor-pointer"
                  >
                    <FileJson
                      className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{roiCopy.downloadJsonOption}</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={onRequestQuote}
            className="group inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white dark:text-[#121417] bg-[#121417] dark:bg-[#D69E56] hover:bg-[#272B30] dark:hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
          >
            <span>{roiCopy.ctaLabel}</span>
            <ArrowRight
              className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover:scale-[1.18] group-hover:translate-x-0.5 motion-reduce:transition-none rtl:rotate-180"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Interactive Simulation Grid */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Industry-Specific Variables & Workforce Controls (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-5 flex flex-col justify-between space-y-4">
          {/* -1. What-If Market Scenario Selector */}
          <div className="space-y-2 pb-4 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                <span>{roiCopy.whatIfLabel}</span>
                <RoiVariableTooltip
                  title={roiCopy.tooltips.whatIf.title}
                  body={roiCopy.tooltips.whatIf.body}
                  impactText={`${roiCopy.whatIfScenarios[marketScenario].label} · ${attritionPct}% / ${retentionPct}%`}
                />
              </div>
              <span className="text-[10px] font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                {roiCopy.whatIfScenarios[marketScenario].label}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label={roiCopy.whatIfLabel}
              className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#F2F1EC] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]"
            >
              {(
                [
                  { id: 'optimistic', Icon: Sparkles },
                  { id: 'baseline', Icon: SlidersHorizontal },
                  { id: 'stress-test', Icon: AlertTriangle },
                ] as const
              ).map(({ id, Icon }) => {
                const active = marketScenario === id;
                const copy = roiCopy.whatIfScenarios[id];
                const activeIconColor =
                  id === 'optimistic'
                    ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                    : id === 'stress-test'
                      ? 'text-[#B45309] dark:text-[#F59E0B]'
                      : 'text-[#9A5B13] dark:text-[#F2B766]';

                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleSelectMarketScenario(id)}
                    className={`relative text-start p-2 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'text-[#121417] dark:text-[#F7F7F4]'
                        : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="manpower-roi-scenario-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-md bg-white dark:bg-[#221D15] border border-[#9A5B13] dark:border-[#D69E56] shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-1.5">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? activeIconColor : 'text-[#525866] dark:text-[#9CA3AF]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-semibold truncate">{copy.label}</span>
                    </div>
                    <div className="relative z-10 text-[10px] text-[#525866] dark:text-[#A8AFB9] mt-0.5 line-clamp-1">
                      {copy.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 0. Projection Model Switcher */}
          <div className="space-y-2 pb-4 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
              <span>{roiCopy.projectionModelLabel}</span>
              <RoiVariableTooltip
                title={roiCopy.tooltips.projectionModel.title}
                body={roiCopy.tooltips.projectionModel.body}
                impactText={`${roiCopy.projectionModels[projectionModel].label} · ${simulation.recruitmentSharePct}% / ${simulation.complianceSharePct}%`}
              />
            </div>
            <div
              role="radiogroup"
              aria-label={roiCopy.projectionModelLabel}
              className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#F2F1EC] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]"
            >
              {(
                [
                  { id: 'aggressive', Icon: Zap },
                  { id: 'conservative', Icon: ShieldCheck },
                ] as const
              ).map(({ id, Icon }) => {
                const active = projectionModel === id;
                const copy = roiCopy.projectionModels[id];
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setProjectionModel(id)}
                    className={`relative text-start p-2.5 rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'text-[#121417] dark:text-[#F7F7F4]'
                        : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="manpower-roi-projection-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 rounded-md bg-white dark:bg-[#221D15] border border-[#9A5B13] dark:border-[#D69E56] shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <div className="relative z-10 flex items-center gap-1.5">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? 'text-[#9A5B13] dark:text-[#F2B766]'
                            : 'text-[#525866] dark:text-[#9CA3AF]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-semibold truncate">{copy.label}</span>
                    </div>
                    <div className="relative z-10 text-[10px] text-[#525866] dark:text-[#A8AFB9] mt-0.5 line-clamp-1">
                      {copy.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Industry Sector Selector */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
              <span>{roiCopy.industryLabel}</span>
              <RoiVariableTooltip
                title={roiCopy.tooltips.industry.title}
                body={roiCopy.tooltips.industry.body}
                impactText={`${roiCopy.industries[industry].label} · ${formatCurrencyFromInr(simulation.totalAnnualSavingsInr, currency)}`}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {INDUSTRY_ORDER.map(({ id, Icon }) => {
                const active = industry === id;
                const copy = roiCopy.industries[id];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectIndustry(id)}
                    className={`text-start p-2.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'bg-[#FAF7F0] dark:bg-[#221D15] border-[#9A5B13] dark:border-[#D69E56]'
                        : 'bg-[#F7F7F4] dark:bg-[#111418] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/60'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? 'text-[#9A5B13] dark:text-[#F2B766]'
                            : 'text-[#525866] dark:text-[#9CA3AF]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                        {copy.label}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#525866] dark:text-[#A8AFB9] mt-1 line-clamp-1">
                      {copy.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Workforce Size Slider & Presets */}
          <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <div className="inline-flex items-center gap-1.5">
                <label
                  htmlFor="manpower-headcount-slider"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                >
                  <Users className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>{roiCopy.headcountLabel}</span>
                </label>
                <RoiVariableTooltip
                  title={roiCopy.tooltips.headcount.title}
                  body={roiCopy.tooltips.headcount.body}
                  impactText={`${headcount} ${roiCopy.personnelUnit} · ${formatCurrencyFromInr(simulation.monthlyRecruitmentSavedInr, currency)}/mo`}
                />
              </div>
              <div className="font-mono text-base font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                {headcount}{' '}
                <span className="text-[11px] font-medium text-[#525866] dark:text-[#A8AFB9]">
                  {roiCopy.personnelUnit}
                </span>
              </div>
            </div>

            <input
              id="manpower-headcount-slider"
              type="range"
              min={10}
              max={500}
              step={5}
              value={headcount}
              onChange={(e) => setHeadcount(Number(e.target.value))}
              className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {HEADCOUNT_PRESETS.map((preset) => {
                const isSelected = headcount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHeadcount(preset)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1 text-[11px] font-mono font-semibold rounded border transition-colors cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                        : 'bg-[#F7F7F4] dark:bg-[#111418] text-[#525866] dark:text-[#CBD1DB] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Attrition & Target Retention Range Sliders */}
          <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="inline-flex items-center gap-1">
                  <label
                    htmlFor="manpower-attrition-slider"
                    className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]"
                  >
                    {roiCopy.attritionLabel}
                  </label>
                  <RoiVariableTooltip
                    title={roiCopy.tooltips.attrition.title}
                    body={roiCopy.tooltips.attrition.body}
                    impactText={`${attritionPct}% → -${simulation.turnoverDropPercent}% · ${formatCurrencyFromInr(simulation.monthlyComplianceSavedInr, currency)}/mo`}
                  />
                </div>
                <span className="font-mono text-xs font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                  {attritionPct}%
                </span>
              </div>
              <input
                id="manpower-attrition-slider"
                type="range"
                min={10}
                max={45}
                step={1}
                value={attritionPct}
                onChange={(e) => setAttritionPct(Number(e.target.value))}
                className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="inline-flex items-center gap-1">
                  <label
                    htmlFor="manpower-retention-slider"
                    className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]"
                  >
                    {roiCopy.retentionLabel}
                  </label>
                  <RoiVariableTooltip
                    title={roiCopy.tooltips.retention.title}
                    body={roiCopy.tooltips.retention.body}
                    impactText={`${retentionPct}% → -${simulation.turnoverDropPercent}% churn · ${formatCurrencyFromInr(simulation.monthlyComplianceSavedInr, currency)}/mo`}
                    align="end"
                  />
                </div>
                <span className="font-mono text-xs font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums">
                  {retentionPct}%
                </span>
              </div>
              <input
                id="manpower-retention-slider"
                type="range"
                min={60}
                max={98}
                step={1}
                value={retentionPct}
                onChange={(e) => setRetentionPct(Number(e.target.value))}
                className="w-full accent-[#1E6B43] dark:accent-[#5BD68D] cursor-pointer"
              />
            </div>
          </div>

          {/* 4. Projection Horizon Selector */}
          <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                <span>{roiCopy.horizonLabel}</span>
                <RoiVariableTooltip
                  title={roiCopy.tooltips.horizon.title}
                  body={roiCopy.tooltips.horizon.body}
                  impactText={`${horizonMonths} ${roiCopy.monthsUnit}: ${formatCurrencyFromInr(simulation.horizonNetSavingsInr, currency)}`}
                />
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                {horizonMonths} {roiCopy.monthsUnit}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {HORIZON_OPTIONS.map((months) => {
                const active = horizonMonths === months;
                return (
                  <button
                    key={months}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setHorizonMonths(months)}
                    className={`py-1.5 rounded border text-[11px] font-mono font-semibold transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                      active
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                        : 'bg-[#F7F7F4] dark:bg-[#111418] text-[#525866] dark:text-[#CBD1DB] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]'
                    }`}
                  >
                    {months}M
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Crew Skill Tier Selector */}
          <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
              <span>{roiCopy.tierLabel}</span>
              <RoiVariableTooltip
                title={roiCopy.tooltips.tier.title}
                body={roiCopy.tooltips.tier.body}
                impactText={`${roiCopy.tiers[tier].label} · ${simulation.daysSaved} ${roiCopy.daysUnit}`}
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['facility', 'mep', 'engineering'] as CrewTier[]).map((tierKey) => {
                const active = tier === tierKey;
                const tierCopy = roiCopy.tiers[tierKey];
                return (
                  <button
                    key={tierKey}
                    type="button"
                    onClick={() => setTier(tierKey)}
                    aria-pressed={active}
                    className={`text-start px-2.5 py-2 rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FAF7F0] dark:bg-[#221D15] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4]'
                        : 'bg-[#F7F7F4] dark:bg-[#111418] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#CBD1DB] hover:border-[#9A5B13]/60'
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                      {tierCopy.label}
                    </div>
                    <div className="text-[10px] text-[#525866] dark:text-[#A8AFB9] mt-0.5 line-clamp-1">
                      {tierCopy.note}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: KPI Strip & Interactive Recharts Visualizations (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-5 flex flex-col justify-between space-y-5">
          {/* KPI Output Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#FAF7F0] dark:bg-[#221D15] border border-[#9A5B13]/40 dark:border-[#D69E56]/45 rounded-lg p-3.5">
              <div className="text-[10px] font-medium text-[#9A5B13] dark:text-[#F2B766]">
                {roiCopy.annualSavingsLabel}
              </div>
              <div
                dir="ltr"
                className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
              >
                {formatCurrencyFromInr(simulation.totalAnnualSavingsInr, currency)}
              </div>
              <div
                dir="ltr"
                className="mt-0.5 font-mono text-[10px] text-[#525866] dark:text-[#CBD1DB] tabular-nums"
              >
                {horizonMonths} {roiCopy.monthsUnit}:{' '}
                {formatCurrencyFromInr(simulation.horizonNetSavingsInr, currency)}
              </div>
            </div>

            <div className="bg-[#F7F7F4] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-3.5">
              <div className="text-[10px] font-medium text-[#525866] dark:text-[#A8AFB9]">
                {roiCopy.monthlySavingsLabel}
              </div>
              <div
                dir="ltr"
                className="mt-1 font-mono text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
              >
                {formatCurrencyFromInr(simulation.totalMonthlySavingsInr, currency)}
              </div>
              <div className="mt-0.5 text-[10px] text-[#1E6B43] dark:text-[#5BD68D] inline-flex items-center gap-1 font-semibold">
                <TrendingDown className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>-{simulation.turnoverDropPercent}%</span>
              </div>
            </div>

            <div className="bg-[#F7F7F4] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-3.5">
              <div className="text-[10px] font-medium text-[#525866] dark:text-[#A8AFB9]">
                {roiCopy.netRoiLabel}
              </div>
              <div
                dir="ltr"
                className="mt-1 font-mono text-lg font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
              >
                +{simulation.roiEfficiencyPct}%
              </div>
              <div className="mt-0.5 text-[10px] text-[#525866] dark:text-[#A8AFB9] truncate">
                {`${simulation.recruitmentSharePct}% / ${simulation.complianceSharePct}%`}
              </div>
            </div>

            <div className="bg-[#F7F7F4] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-3.5">
              <div className="text-[10px] font-medium text-[#525866] dark:text-[#A8AFB9]">
                {roiCopy.daysSavedLabel}
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                {simulation.daysSaved}{' '}
                <span className="text-[11px] font-sans font-medium text-[#525866] dark:text-[#A8AFB9]">
                  {roiCopy.daysUnit}
                </span>
              </div>
              <div className="mt-0.5 text-[10px] text-[#525866] dark:text-[#A8AFB9] inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>48-Hr SLA</span>
              </div>
            </div>
          </div>

          {/* Interactive Recharts Chart Card */}
          <div className="rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#111418] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] inline-flex items-center gap-1.5">
                {chartView === 'cumulative' ? (
                  <TrendingUp className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                ) : (
                  <BarChart3 className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                )}
                <span>
                  {chartView === 'cumulative'
                    ? roiCopy.chartCumulativeTitle
                    : roiCopy.chartBreakdownTitle}
                </span>
              </div>

              <div
                role="tablist"
                aria-label={roiCopy.breakdownTitle}
                className="inline-flex items-center p-0.5 rounded-md bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartView === 'cumulative'}
                  onClick={() => setChartView('cumulative')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartView === 'cumulative'
                      ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                      : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {roiCopy.chartTabCumulative}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartView === 'breakdown'}
                  onClick={() => setChartView('breakdown')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartView === 'breakdown'
                      ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                      : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {roiCopy.chartTabBreakdown}
                </button>
              </div>
            </div>

            <div dir="ltr" className="w-full h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                {chartView === 'cumulative' ? (
                  <ComposedChart
                    data={simulation.timelineSeries}
                    margin={{ top: 8, right: 12, left: 4, bottom: 2 }}
                  >
                    <defs>
                      <linearGradient id="mahiRoiSavingsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={savingsColor} stopOpacity={0.34} />
                        <stop offset="95%" stopColor={savingsColor} stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="monthLabel"
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(val: number) => formatCompactChartAxis(val, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip
                      content={(props) => (
                        <RoiChartTooltip
                          active={props.active}
                          payload={props.payload as readonly ChartTooltipEntry[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                        />
                      )}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                      iconType="circle"
                    />
                    <Area
                      type="monotone"
                      dataKey="netSavings"
                      name={roiCopy.seriesNetSavings}
                      stroke={savingsColor}
                      strokeWidth={2}
                      fill="url(#mahiRoiSavingsGradient)"
                    />
                    <Line
                      type="monotone"
                      dataKey="conventionalCost"
                      name={roiCopy.seriesConventional}
                      stroke={conventionalColor}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="mahiCost"
                      name={roiCopy.seriesMahiTurnkey}
                      stroke={mahiColor}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </ComposedChart>
                ) : (
                  <BarChart
                    data={simulation.pillarData}
                    margin={{ top: 8, right: 12, left: 4, bottom: 2 }}
                    barGap={6}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="pillar"
                      tick={{ fill: axisTickColor, fontSize: 10.5 }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(val: number) => formatCompactChartAxis(val, currency)}
                      tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={68}
                    />
                    <Tooltip
                      content={(props) => (
                        <RoiChartTooltip
                          active={props.active}
                          payload={props.payload as readonly ChartTooltipEntry[] | undefined}
                          label={props.label}
                          currency={currency}
                          isDark={isDark}
                        />
                      )}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
                      iconType="rect"
                    />
                    <Bar
                      dataKey="conventionalCost"
                      name={roiCopy.seriesConventional}
                      fill={conventionalColor}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                    />
                    <Bar
                      dataKey="mahiCost"
                      name={roiCopy.seriesMahiTurnkey}
                      fill={mahiColor}
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5-Year Retained Investment Value D3.js Line Chart */}
          <RoiRetainedValueD3Chart
            projectionModel={projectionModel}
            totalAnnualSavingsInr={simulation.totalAnnualSavingsInr}
            retentionPct={retentionPct}
            attritionPct={attritionPct}
            currency={currency}
            isDark={isDark}
            title={roiCopy.retainedValueTitle}
            subtitle={roiCopy.retainedValueSubtitle}
            year5Label={roiCopy.retainedValueYear5Label}
            yearPrefix={roiCopy.retainedValueYearPrefix}
            crossHint={roiCopy.retainedValueCrossHint}
            aggressiveLabel={roiCopy.projectionModels.aggressive.label}
            conservativeLabel={roiCopy.projectionModels.conservative.label}
          />

          {/* Benchmark Footnote */}
          <div className="pt-2 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex items-center gap-2 text-xs text-[#525866] dark:text-[#CBD1DB]">
            <ShieldCheck className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            <span>{roiCopy.benchmarkNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
