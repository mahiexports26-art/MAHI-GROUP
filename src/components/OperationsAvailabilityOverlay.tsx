import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useReducedMotion } from 'motion/react';
import { Clock, Users } from 'lucide-react';
import { DivisionId } from '../data/enterpriseData';
import { Language } from '../i18n/LanguageContext';

export type CrewSizeTier = 'small' | 'medium' | 'large';
export type AvailabilityTier = 'immediate' | 'standard' | 'scheduled' | 'advisory';
export type DivisionServiceStatus = 'open' | 'high-demand' | 'scheduled' | 'unavailable';

export interface DivisionAvailabilityEntry {
  status: DivisionServiceStatus;
  sla: string;
}

export interface RegionalAvailabilityProfile {
  /** Base percentage of open regional dispatch & technical bandwidth (0..100). */
  baseCapacityPct: number;
  /** Number of pre-vetted, trade-tested personnel ready in or near this zone. */
  standbyCrew: number;
  /** Projected mobilization wait window in calendar days by requested crew batch. */
  waitDays: Record<CrewSizeTier, [number, number]>;
  /** True when the hub coordinates specialist/partner mobilization rather than direct labor bench. */
  isAdvisoryOnly?: boolean;
  /** Top trades ready for mobilization in this zone. */
  tradesReady: string[];
  /** Per-division live service availability summary. */
  services: Record<DivisionId, DivisionAvailabilityEntry>;
  /** Short client-facing transparency note on statutory/visa or dispatch factors. */
  note: string;
}

export const CREW_TIERS: CrewSizeTier[] = ['small', 'medium', 'large'];

export const CAPACITY_MODIFIER_BY_TIER: Record<CrewSizeTier, number> = {
  small: 6,
  medium: 0,
  large: -14,
};

export const AVAILABILITY_TIER_META: Record<
  AvailabilityTier,
  {
    color: string;
    softFill: string;
    borderClass: string;
    textClass: string;
    dotClass: string;
  }
> = {
  immediate: {
    color: '#5BD68D',
    softFill: 'rgba(91, 214, 141, 0.16)',
    borderClass: 'border-[#5BD68D]/45',
    textClass: 'text-[#1E6B43] dark:text-[#5BD68D]',
    dotClass: 'bg-[#5BD68D]',
  },
  standard: {
    color: '#F2B766',
    softFill: 'rgba(242, 183, 102, 0.16)',
    borderClass: 'border-[#F2B766]/45',
    textClass: 'text-[#9A5B13] dark:text-[#F2B766]',
    dotClass: 'bg-[#F2B766]',
  },
  scheduled: {
    color: '#60A5FA',
    softFill: 'rgba(96, 165, 250, 0.16)',
    borderClass: 'border-[#60A5FA]/45',
    textClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    dotClass: 'bg-[#60A5FA]',
  },
  advisory: {
    color: '#94A3B8',
    softFill: 'rgba(148, 163, 184, 0.14)',
    borderClass: 'border-[#94A3B8]/40',
    textClass: 'text-[#4B515C] dark:text-[#94A3B8]',
    dotClass: 'bg-[#94A3B8]',
  },
};

export function getEffectiveCapacityPct(
  profile: RegionalAvailabilityProfile,
  tier: CrewSizeTier
): number {
  const adjusted = profile.baseCapacityPct + CAPACITY_MODIFIER_BY_TIER[tier];
  return Math.max(18, Math.min(98, adjusted));
}

export function getAvailabilityTierForProfile(
  profile: RegionalAvailabilityProfile,
  tier: CrewSizeTier
): AvailabilityTier {
  if (profile.isAdvisoryOnly) return 'advisory';
  const [, maxDays] = profile.waitDays[tier];
  if (maxDays <= 6) return 'immediate';
  if (maxDays <= 14) return 'standard';
  if (maxDays <= 28) return 'scheduled';
  return 'advisory';
}

export function formatWaitWindow(range: [number, number], unitShort: string): string {
  return `${range[0]}–${range[1]}${unitShort}`;
}

/**
 * Operational readiness, standby pool, and projected mobilization wait times
 * keyed to every `ProjectLocationNode.id` in OperationsMapSection.
 */
export const REGIONAL_AVAILABILITY_DATA: Record<string, RegionalAvailabilityProfile> = {
  // BANGALORE ZONES (8)
  'blr-devanahalli-hq': {
    baseCapacityPct: 92,
    standbyCrew: 140,
    waitDays: {
      small: [2, 3],
      medium: [3, 5],
      large: [7, 11],
    },
    tradesReady: ['MEP Electricians', 'HVAC Techs', '6G Welders', 'Site Supervisors'],
    services: {
      manpower: { status: 'open', sla: '48h test' },
      'real-estate': { status: 'open', sla: 'Same-day' },
      'premium-cars': { status: 'open', sla: '24h audit' },
      exports: { status: 'open', sla: 'Daily air' },
    },
    note: 'Central trade-testing & EPF/ESIC onboarding bench on BB Road — fastest mobilization hub.',
  },
  'blr-nh44-corridor': {
    baseCapacityPct: 84,
    standbyCrew: 52,
    waitDays: {
      small: [2, 4],
      medium: [4, 7],
      large: [9, 14],
    },
    tradesReady: ['Civil Finishers', 'Site Safety Officers', 'Security Marshals'],
    services: {
      manpower: { status: 'open', sla: 'Via HQ' },
      'real-estate': { status: 'open', sla: '24h tour' },
      'premium-cars': { status: 'scheduled', sla: 'By appt' },
      exports: { status: 'unavailable', sla: '—' },
    },
    note: 'Dispatched from Devanahalli HQ (8 mins away); commercial land legal audits open daily.',
  },
  'blr-aerospace-sez': {
    baseCapacityPct: 78,
    standbyCrew: 86,
    waitDays: {
      small: [3, 5],
      medium: [5, 8],
      large: [10, 15],
    },
    tradesReady: ['Cleanroom MEP', 'BMS Operators', 'Industrial Electricians'],
    services: {
      manpower: { status: 'open', sla: '3–5d crew' },
      'real-estate': { status: 'high-demand', sla: '48h brief' },
      'premium-cars': { status: 'unavailable', sla: '—' },
      exports: { status: 'unavailable', sla: '—' },
    },
    note: 'SEZ security-clearance badge verification adds 1–2 business days for restricted plants.',
  },
  'blr-strr-freight': {
    baseCapacityPct: 68,
    standbyCrew: 64,
    waitDays: {
      small: [3, 6],
      medium: [6, 10],
      large: [12, 18],
    },
    tradesReady: ['Warehouse Riggers', 'Forklift Ops', 'Utility HVAC'],
    services: {
      manpower: { status: 'high-demand', sla: 'High load' },
      'real-estate': { status: 'open', sla: '48h tour' },
      'premium-cars': { status: 'unavailable', sla: '—' },
      exports: { status: 'scheduled', sla: 'Staging' },
    },
    note: 'Elevated Q4 warehousing uptake along STRR; lock 75+ shift rosters 2 weeks ahead.',
  },
  'blr-kia-cargo': {
    baseCapacityPct: 86,
    standbyCrew: 48,
    waitDays: {
      small: [2, 4],
      medium: [5, 8],
      large: [11, 16],
    },
    tradesReady: ['Cold-Chain QA', 'Cargo Loaders', 'Customs Clerks'],
    services: {
      manpower: { status: 'scheduled', sla: 'Airside' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'open', sla: 'CBU desk' },
      exports: { status: 'open', sla: 'Sub-18h' },
    },
    note: 'BCAS airside pass-holding cold-chain handlers available for perishable ULD turnarounds.',
  },
  'blr-nandi-orchards': {
    baseCapacityPct: 72,
    standbyCrew: 42,
    waitDays: {
      small: [3, 5],
      medium: [6, 10],
      large: [12, 17],
    },
    tradesReady: ['Packhouse Graders', 'Pre-Cooling Techs', 'Estate Caretakers'],
    services: {
      manpower: { status: 'scheduled', sla: 'Seasonal' },
      'real-estate': { status: 'open', sla: 'Site visit' },
      'premium-cars': { status: 'unavailable', sla: '—' },
      exports: { status: 'open', sla: '4h cool' },
    },
    note: 'Peak harvest sorting crews expand rapidly ahead of March–June export produce waves.',
  },
  'blr-hebbal-orr': {
    baseCapacityPct: 80,
    standbyCrew: 74,
    waitDays: {
      small: [2, 5],
      medium: [5, 9],
      large: [10, 15],
    },
    tradesReady: ['Executive Chauffeurs', 'Corporate MEP', 'DG & Chiller Techs'],
    services: {
      manpower: { status: 'open', sla: '3–5d crew' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'open', sla: 'Ready' },
      exports: { status: 'unavailable', sla: '—' },
    },
    note: 'High readiness for protocol-trained chauffeurs and commercial tower MEP retainers.',
  },
  'blr-whitefield': {
    baseCapacityPct: 88,
    standbyCrew: 118,
    waitDays: {
      small: [2, 4],
      medium: [4, 6],
      large: [8, 13],
    },
    tradesReady: ['Industrial Fitters', '6G Welders', 'HT Electricians', 'HVAC'],
    services: {
      manpower: { status: 'open', sla: '48–96h' },
      'real-estate': { status: 'high-demand', sla: '48h brief' },
      'premium-cars': { status: 'open', sla: '24h drop' },
      exports: { status: 'unavailable', sla: '—' },
    },
    note: 'Second-largest vetted bench in Bengaluru covering ITPB, EPIP & Peenya manufacturing.',
  },

  // BEYOND BANGALORE HUBS (6)
  'beyond-blr': {
    baseCapacityPct: 92,
    standbyCrew: 310,
    waitDays: {
      small: [2, 4],
      medium: [4, 6],
      large: [8, 12],
    },
    tradesReady: ['Full Industrial MEP', 'Civil Crews', 'Cold-Chain Ops'],
    services: {
      manpower: { status: 'open', sla: '2–6d' },
      'real-estate': { status: 'open', sla: 'Active' },
      'premium-cars': { status: 'open', sla: 'Active' },
      exports: { status: 'open', sla: 'Daily air' },
    },
    note: 'Primary India mobilization & trade-testing command serving South & Pan-India projects.',
  },
  'beyond-bom': {
    baseCapacityPct: 70,
    standbyCrew: 82,
    waitDays: {
      small: [4, 7],
      medium: [8, 13],
      large: [14, 21],
    },
    tradesReady: ['Port Logistics Crews', 'Reefer Techs', 'Marine Fitters'],
    services: {
      manpower: { status: 'scheduled', sla: 'Partner' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'open', sla: 'Carriers' },
      exports: { status: 'open', sla: 'Weekly sea' },
    },
    note: 'Active western port clearance & enclosed vehicle staging; bulk crews rally from BLR/Pune.',
  },
  'beyond-del': {
    baseCapacityPct: 76,
    standbyCrew: 112,
    waitDays: {
      small: [4, 6],
      medium: [7, 12],
      large: [13, 19],
    },
    tradesReady: ['Turnkey Factory MEP', 'Pipe Fitters', 'HVAC Engineers'],
    services: {
      manpower: { status: 'open', sla: '7–12d' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'open', sla: 'Door-door' },
      exports: { status: 'scheduled', sla: 'Wholesale' },
    },
    note: 'North India industrial mobilization desk covering Noida, Gurugram & Manesar corridors.',
  },
  'beyond-dxb': {
    baseCapacityPct: 74,
    standbyCrew: 125,
    waitDays: {
      small: [5, 9],
      medium: [10, 16],
      large: [18, 26],
    },
    tradesReady: ['MEPC Civil Techs', 'ELV Electricians', 'Chiller HVAC'],
    services: {
      manpower: { status: 'high-demand', sla: '10–16d' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'open', sla: 'CBU export' },
      exports: { status: 'open', sla: 'Jebel Ali' },
    },
    note: 'Najmat Group LLC local UAE-visa bench deploys in 5–9d; cross-border India visa batches take 18–26d.',
  },
  'beyond-doh': {
    baseCapacityPct: 58,
    standbyCrew: 48,
    waitDays: {
      small: [8, 13],
      medium: [14, 21],
      large: [22, 32],
    },
    tradesReady: ['Hospitality MEP', 'HVAC Maintenance', 'Cold-Storage Ops'],
    services: {
      manpower: { status: 'scheduled', sla: '14–21d' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'unavailable', sla: '—' },
      exports: { status: 'open', sla: 'Daily air' },
    },
    note: 'Includes Qatari cross-border GCC work permit processing coordinated via Dubai HQ.',
  },
  'beyond-lhr': {
    baseCapacityPct: 46,
    standbyCrew: 0,
    isAdvisoryOnly: true,
    waitDays: {
      small: [18, 28],
      medium: [24, 38],
      large: [35, 50],
    },
    tradesReady: ['Import QA Auditors', 'CBU Vehicle Inspectors'],
    services: {
      manpower: { status: 'unavailable', sla: 'Advisory' },
      'real-estate': { status: 'unavailable', sla: '—' },
      'premium-cars': { status: 'open', sla: 'RHD CBU' },
      exports: { status: 'open', sla: 'LHR air' },
    },
    note: 'UK & Europe trade/automotive sourcing gateway; direct labor requires UK sponsor license lead times.',
  },
};

export interface AvailabilityCopyBundle {
  layerToggleLabel: string;
  layerOn: string;
  layerOff: string;
  crewBatchLabel: string;
  crewTiers: Record<CrewSizeTier, string>;
  crewAria: string;
  dayUnitShort: string;
  daysLabel: string;
  tierLabels: Record<AvailabilityTier, string>;
  tierLegend: Record<AvailabilityTier, string>;
  arcLegendHint: string;
  inspectorTitle: string;
  waitTimeLabel: string;
  standbyLabel: string;
  bandwidthLabel: string;
  vettedUnit: string;
  advisoryShort: string;
  serviceMatrixLabel: string;
  statusLabels: Record<DivisionServiceStatus, string>;
  tradesReadyLabel: string;
  bookSlotCta: string;
  stripTitle: string;
  stripSubtitle: string;
  stripAxisUnit: string;
  stripClickHint: string;
  stripAria: string;
  avgWaitLabel: string;
  totalStandbyLabel: string;
}

export const AVAILABILITY_COPY: Record<Language, AvailabilityCopyBundle> = {
  en: {
    layerToggleLabel: 'Availability & Wait-Time Layer',
    layerOn: 'Live Layer On',
    layerOff: 'Show Wait Times',
    crewBatchLabel: 'Crew Batch',
    crewTiers: {
      small: '10–25',
      medium: '25–75',
      large: '75+',
    },
    crewAria: 'Select target manpower mobilization crew size',
    dayUnitShort: 'd',
    daysLabel: 'days',
    tierLabels: {
      immediate: 'Immediate Dispatch',
      standard: 'Standard Mobilization',
      scheduled: 'Scheduled Pipeline',
      advisory: 'Advisory / Sponsor Req.',
    },
    tierLegend: {
      immediate: '≤6d Immediate',
      standard: '7–14d Standard',
      scheduled: '15–28d Scheduled',
      advisory: 'Partner / Visa Req.',
    },
    arcLegendHint: 'Ring arc = ready bandwidth %',
    inspectorTitle: 'Availability & Mobilization Forecast',
    waitTimeLabel: 'Est. Wait Time',
    standbyLabel: 'Standby Bench',
    bandwidthLabel: 'Open Capacity',
    vettedUnit: 'vetted',
    advisoryShort: 'Partner',
    serviceMatrixLabel: 'Regional Service Availability',
    statusLabels: {
      open: 'Open',
      'high-demand': 'Busy',
      scheduled: 'Booked',
      unavailable: '—',
    },
    tradesReadyLabel: 'Ready Trades',
    bookSlotCta: 'Reserve Crew Slot',
    stripTitle: 'Projected Manpower Mobilization Wait Times (D3 Range)',
    stripSubtitle: 'Min–max calendar days to site deployment · click any bar to focus map',
    stripAxisUnit: 'Days',
    stripClickHint: 'Select a region to zoom',
    stripAria:
      'Interactive D3 dumbbell range chart comparing projected manpower mobilization wait times in days across active regions',
    avgWaitLabel: 'Median Wait',
    totalStandbyLabel: 'Ready Standby',
  },
  hi: {
    layerToggleLabel: 'उपलब्धता व प्रतीक्षा-समय लेयर',
    layerOn: 'लेयर सक्रिय',
    layerOff: 'प्रतीक्षा समय देखें',
    crewBatchLabel: 'टीम आकार',
    crewTiers: {
      small: '10–25',
      medium: '25–75',
      large: '75+',
    },
    crewAria: 'मैनपावर टीम आकार चुनें',
    dayUnitShort: 'दि',
    daysLabel: 'दिन',
    tierLabels: {
      immediate: 'त्वरित तैनाती',
      standard: 'मानक मोबिलाइज़ेशन',
      scheduled: 'नियोजित पाइपलाइन',
      advisory: 'परामर्श / वीज़ा आवश्यक',
    },
    tierLegend: {
      immediate: '≤6 दिन त्वरित',
      standard: '7–14 दिन मानक',
      scheduled: '15–28 दिन नियोजित',
      advisory: 'पार्टनर / वीज़ा',
    },
    arcLegendHint: 'रिंग आर्क = उपलब्ध क्षमता %',
    inspectorTitle: 'क्षेत्रीय उपलब्धता व प्रतीक्षा पूर्वानुमान',
    waitTimeLabel: 'अनुमानित समय',
    standbyLabel: 'तैयार टीम',
    bandwidthLabel: 'खुली क्षमता',
    vettedUnit: 'सत्यापित',
    advisoryShort: 'पार्टनर',
    serviceMatrixLabel: 'सेवा उपलब्धता स्थिति',
    statusLabels: {
      open: 'उपलब्ध',
      'high-demand': 'व्यस्त',
      scheduled: 'निर्धारित',
      unavailable: '—',
    },
    tradesReadyLabel: 'तैयार ट्रेड',
    bookSlotCta: 'स्लॉट बुक करें',
    stripTitle: 'अनुमानित मैनपावर तैनाती समय (D3 रेंज)',
    stripSubtitle: 'साइट तैनाती के न्यूनतम–अधिकतम दिन · ज़ूम करने के लिए बार पर क्लिक करें',
    stripAxisUnit: 'दिन',
    stripClickHint: 'क्षेत्र चुनें',
    stripAria: 'सभी क्षेत्रों में मैनपावर तैनाती प्रतीक्षा समय की तुलना करने वाला D3 चार्ट',
    avgWaitLabel: 'औसत समय',
    totalStandbyLabel: 'तैयार बल',
  },
  ar: {
    layerToggleLabel: 'طبقة التوفر ومدة الاستقدام',
    layerOn: 'الطبقة مفعّلة',
    layerOff: 'عرض مدد الانتظار',
    crewBatchLabel: 'حجم الفريق',
    crewTiers: {
      small: '10–25',
      medium: '25–75',
      large: '75+',
    },
    crewAria: 'اختر حجم فريق القوى العاملة المطلوب',
    dayUnitShort: 'ي',
    daysLabel: 'يوم',
    tierLabels: {
      immediate: 'تجهيز فوري',
      standard: 'تعبئة قياسية',
      scheduled: 'جدولة مسبقة',
      advisory: 'استشاري / يتطلب تأشيرة',
    },
    tierLegend: {
      immediate: '≤6 أيام فوري',
      standard: '7–14 يوماً قياسي',
      scheduled: '15–28 يوماً مجدول',
      advisory: 'شريك / تأشيرة',
    },
    arcLegendHint: 'قوس الحلقة = السعة المتاحة %',
    inspectorTitle: 'توفر الخدمة وتوقعات مدة التعبئة',
    waitTimeLabel: 'مدة الانتظار',
    standbyLabel: 'الفريق الجاهز',
    bandwidthLabel: 'السعة المتاحة',
    vettedUnit: 'معتمد',
    advisoryShort: 'شريك',
    serviceMatrixLabel: 'توفر الخدمات بالمنطقة',
    statusLabels: {
      open: 'متاح',
      'high-demand': 'مزدحم',
      scheduled: 'مجدول',
      unavailable: '—',
    },
    tradesReadyLabel: 'التخصصات الجاهزة',
    bookSlotCta: 'احجز موعد تعبئة',
    stripTitle: 'مدد انتظار تعبئة القوى العاملة المتوقعة (D3)',
    stripSubtitle: 'الحد الأدنى والأقصى بالأيام · انقر على أي منطقة للتركيز على الخريطة',
    stripAxisUnit: 'أيام',
    stripClickHint: 'اختر منطقة للتركيز',
    stripAria: 'مخطط D3 تفاعلي يقارن مدد انتظار تعبئة القوى العاملة عبر المناطق النشطة',
    avgWaitLabel: 'متوسط الانتظار',
    totalStandbyLabel: 'الرصيد الجاهز',
  },
};

export interface StripRegionItem {
  id: string;
  code: string;
  shortName: string;
  profile: RegionalAvailabilityProfile;
}

interface OperationsMobilizationD3StripProps {
  items: StripRegionItem[];
  crewTier: CrewSizeTier;
  selectedId: string;
  hoveredId: string | null;
  language: Language;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

export function OperationsMobilizationD3Strip({
  items,
  crewTier,
  selectedId,
  hoveredId,
  language,
  onHover,
  onSelect,
}: OperationsMobilizationD3StripProps) {
  const prefersReducedMotion = useReducedMotion();
  const copy = AVAILABILITY_COPY[language] ?? AVAILABILITY_COPY.en;
  const isRtl = language === 'ar';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [width, setWidth] = useState<number>(640);

  // Measure fluid width inside dark map frame
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const measure = () => {
      const next = Math.max(260, Math.floor(node.getBoundingClientRect().width));
      setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(measure);
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const rows = useMemo(() => {
    return items.map((item) => {
      const [minDays, maxDays] = item.profile.waitDays[crewTier];
      const tier = getAvailabilityTierForProfile(item.profile, crewTier);
      const capacityPct = getEffectiveCapacityPct(item.profile, crewTier);
      return {
        ...item,
        minDays,
        maxDays,
        midDays: (minDays + maxDays) / 2,
        tier,
        color: AVAILABILITY_TIER_META[tier].color,
        capacityPct,
      };
    });
  }, [items, crewTier]);

  const summary = useMemo(() => {
    const directRows = rows.filter((r) => !r.profile.isAdvisoryOnly);
    const pool = directRows.length > 0 ? directRows : rows;
    const sortedMids = pool.map((r) => r.midDays).sort((a, b) => a - b);
    const median =
      sortedMids.length > 0
        ? sortedMids[Math.floor(sortedMids.length / 2)]
        : 0;
    const totalStandby = rows.reduce((sum, r) => sum + r.profile.standbyCrew, 0);
    return { median: Math.round(median), totalStandby };
  }, [rows]);

  const rowHeight = 23;
  const topPad = 14;
  const bottomPad = 20;
  const svgHeight = Math.max(88, topPad + bottomPad + rows.length * rowHeight);

  // Render D3 horizontal dumbbell / mobilization range chart
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || rows.length === 0) return;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const isNarrow = width < 440;
    const leftMargin = isNarrow ? 78 : 104;
    const rightMargin = isNarrow ? 58 : 102;
    const innerW = Math.max(100, width - leftMargin - rightMargin);
    const innerH = rows.length * rowHeight;

    svg
      .attr('viewBox', `0 0 ${width} ${svgHeight}`)
      .attr('width', width)
      .attr('height', svgHeight);

    const g = svg.append('g').attr('transform', `translate(${leftMargin},${topPad})`);

    const maxDomainRaw = d3.max(rows, (r) => r.maxDays) ?? 15;
    const xScale = d3
      .scaleLinear()
      .domain([0, Math.max(12, Math.ceil(maxDomainRaw * 1.12))])
      .nice(4)
      .range([0, innerW]);

    const yScale = d3
      .scaleBand<string>()
      .domain(rows.map((r) => r.id))
      .range([0, innerH])
      .paddingInner(0.18);

    // Subtle vertical gridlines
    const xTicks = xScale.ticks(isNarrow ? 4 : 5);
    g.append('g')
      .attr('aria-hidden', 'true')
      .selectAll('line')
      .data(xTicks)
      .join('line')
      .attr('x1', (d) => xScale(d))
      .attr('x2', (d) => xScale(d))
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', 'rgba(255,255,255,0.07)')
      .attr('stroke-dasharray', (d) => (d === 0 ? 'none' : '2,3'));

    // X-axis bottom ticks
    const xAxis = d3
      .axisBottom(xScale)
      .tickValues(xTicks)
      .tickSize(0)
      .tickPadding(6)
      .tickFormat((d) => `${d}d`);
    const xAxisG = g.append('g').attr('transform', `translate(0,${innerH})`).call(xAxis);
    xAxisG.select('.domain').attr('stroke', 'rgba(255,255,255,0.14)');
    xAxisG
      .selectAll('text')
      .attr('fill', '#9AA2B1')
      .attr('font-family', 'JetBrains Mono, ui-monospace, monospace')
      .attr('font-size', '9px');

    const rowG = g
      .selectAll<SVGGElement, (typeof rows)[number]>('g.wait-row')
      .data(rows, (d) => d.id)
      .join('g')
      .attr('class', 'wait-row')
      .attr('transform', (d) => `translate(0,${(yScale(d.id) ?? 0) + yScale.bandwidth() / 2})`)
      .style('cursor', 'pointer')
      .on('pointerenter', (_e, d) => onHover(d.id))
      .on('pointerleave', () => onHover(null))
      .on('click', (_e, d) => onSelect(d.id));

    // Full-row interactive hit background
    rowG
      .append('rect')
      .attr('class', 'row-hit')
      .attr('x', -leftMargin + 4)
      .attr('y', -rowHeight / 2)
      .attr('width', width - 8)
      .attr('height', rowHeight)
      .attr('rx', 3)
      .attr('fill', 'transparent');

    // Left region code label + availability indicator dot
    rowG
      .append('circle')
      .attr('cx', -leftMargin + 12)
      .attr('cy', 0)
      .attr('r', 2.8)
      .attr('fill', (d) => d.color);

    rowG
      .append('text')
      .attr('class', 'row-code')
      .attr('x', -8)
      .attr('y', 3)
      .attr('text-anchor', 'end')
      .attr('font-family', 'JetBrains Mono, ui-monospace, monospace')
      .attr('font-size', isNarrow ? '8.5px' : '9.5px')
      .attr('font-weight', 600)
      .attr('fill', '#D2D6DE')
      .text((d) => d.code);

    // Subtle baseline track from 0 to minDays
    rowG
      .append('line')
      .attr('x1', 0)
      .attr('x2', (d) => xScale(d.minDays))
      .attr('y1', 0)
      .attr('y2', 0)
      .attr('stroke', 'rgba(255,255,255,0.12)')
      .attr('stroke-width', 1.2);

    // Wait-time range capsule bar (minDays -> maxDays)
    const rangeBars = rowG
      .append('rect')
      .attr('class', 'range-bar')
      .attr('y', -3.5)
      .attr('height', 7)
      .attr('rx', 3.5)
      .attr('fill', (d) => d.color)
      .attr('fill-opacity', 0.85);

    if (prefersReducedMotion) {
      rangeBars
        .attr('x', (d) => xScale(d.minDays))
        .attr('width', (d) => Math.max(8, xScale(d.maxDays) - xScale(d.minDays)));
    } else {
      rangeBars
        .attr('x', (d) => xScale(d.minDays))
        .attr('width', 0)
        .transition()
        .duration(360)
        .delay((_d, i) => i * 26)
        .ease(d3.easeCubicOut)
        .attr('width', (d) => Math.max(8, xScale(d.maxDays) - xScale(d.minDays)));
    }

    // Min & max endpoint dots for crisp dumbbell readability
    rowG
      .append('circle')
      .attr('cx', (d) => xScale(d.minDays))
      .attr('cy', 0)
      .attr('r', 3)
      .attr('fill', '#0E1116')
      .attr('stroke', (d) => d.color)
      .attr('stroke-width', 1.6);

    rowG
      .append('circle')
      .attr('cx', (d) => xScale(d.maxDays))
      .attr('cy', 0)
      .attr('r', 3.2)
      .attr('fill', (d) => d.color);

    // Right-side numeric wait window + capacity %
    rowG
      .append('text')
      .attr('class', 'row-val')
      .attr('x', innerW + 8)
      .attr('y', 3)
      .attr('text-anchor', 'start')
      .attr('font-family', 'JetBrains Mono, ui-monospace, monospace')
      .attr('font-size', isNarrow ? '8.5px' : '9.5px')
      .attr('font-weight', 700)
      .attr('fill', (d) => d.color)
      .text((d) =>
        isNarrow
          ? `${d.minDays}–${d.maxDays}d`
          : `${d.minDays}–${d.maxDays}d · ${d.capacityPct}%`
      );
  }, [onHover, onSelect, prefersReducedMotion, rows, svgHeight, width]);

  // Lightweight selection/hover highlight sync (never restarts D3 range bar animation)
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const activeId = hoveredId ?? selectedId;
    d3.select(svgEl)
      .selectAll<SVGGElement, (typeof rows)[number]>('g.wait-row')
      .each(function (d) {
        const isCurrent = d.id === activeId;
        const g = d3.select(this);
        g.select('rect.row-hit').attr(
          'fill',
          isCurrent ? 'rgba(214, 158, 86, 0.14)' : 'transparent'
        );
        g.select('text.row-code')
          .attr('fill', isCurrent ? '#FFFFFF' : '#B4BCC8')
          .attr('font-weight', isCurrent ? 700 : 500);
        g.select('rect.range-bar').attr('fill-opacity', isCurrent ? 1 : 0.62);
      });
  }, [hoveredId, rows, selectedId]);

  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    if (rows.length === 0) return;
    const currentId = hoveredId ?? selectedId;
    const idx = Math.max(
      0,
      rows.findIndex((r) => r.id === currentId)
    );
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = rows[(idx + 1) % rows.length];
      onHover(next.id);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = rows[(idx - 1 + rows.length) % rows.length];
      onHover(prev.id);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const target = rows[idx];
      if (target) onSelect(target.id);
    } else if (event.key === 'Escape') {
      onHover(null);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="bg-[#0F1319] border-t border-white/10 px-4 py-3 space-y-2 dark-keep-bg dark-keep-text"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-[#F7F7F4] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#F2B766] shrink-0" aria-hidden="true" />
            <span className="truncate">{copy.stripTitle}</span>
          </div>
          <p className="text-[10px] text-[#9AA2B1] truncate">{copy.stripSubtitle}</p>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10.5px] tabular-nums shrink-0">
          <span className="text-[#CBD1DB]">
            <span className="font-sans text-[#9AA2B1] me-1">{copy.avgWaitLabel}:</span>
            <span dir="ltr" className="font-bold text-[#F2B766]">
              ~{summary.median}
              {copy.dayUnitShort}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#CBD1DB]">
            <Users className="w-3 h-3 text-[#5BD68D] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[#9AA2B1]">{copy.totalStandbyLabel}:</span>
            <span dir="ltr" className="font-bold text-[#5BD68D]">
              {summary.totalStandby}+
            </span>
          </span>
        </div>
      </div>

      <div ref={containerRef} dir="ltr" className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          role="img"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label={copy.stripAria}
          className="block w-full select-none rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B766]"
        />
      </div>
    </div>
  );
}
