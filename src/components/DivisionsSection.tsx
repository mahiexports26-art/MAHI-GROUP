import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Building2,
  Calculator,
  CarFront,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Globe,
  Home,
  Layers,
  LayoutGrid,
  Mail,
  MessageCircle,
  MessageSquare,
  Pause,
  Phone,
  Play,
  Presentation,
  Scale,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ADVISORY_AND_RENTAL_PACKAGES,
  CatalogItem,
  DIVISIONS,
  DIVISION_SERVICE_OFFERINGS,
  DivisionId,
  OPERATION_VIDEOS,
  ServiceSector,
} from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import { CarBookingTarget } from '../utils/carBookingTypes';
import { LazyImage } from '../utils/useLazyImage';
import { BangaloreResidentialMap } from './BangaloreResidentialMap';
import { CurrencyToggle } from './CurrencyToggle';
import { DivisionTiltCard } from './DivisionTiltCard';
import { ExportLogisticsCalculator } from './ExportLogisticsCalculator';
import { ExportsSeasonalDemandChart } from './ExportsSeasonalDemandChart';
import { ExportsVolumeChart } from './ExportsVolumeChart';
import { ManpowerCostBenefitChart } from './ManpowerCostBenefitChart';
import { PREMIUM_CARS_COMPARE_COPY } from './premiumCarsCompareCopy';
import { PREMIUM_CARS_PRICE_ALERT_COPY } from './premiumCarsPriceAlertCopy';
import { PriceDropAlertButtonBadge } from './PriceDropAlertButtonBadge';
import { ManpowerRoiCalculator } from './ManpowerRoiCalculator';
import { ReadingTimeBadge } from './ReadingTimeBadge';
import { ResilientImage } from './ResilientImage';

const DIVISION_ICONS: Record<DivisionId, LucideIcon> = {
  manpower: Users,
  'real-estate': Building2,
  'premium-cars': CarFront,
  exports: Globe,
};

interface DivisionVisualHighlight {
  src: string;
  alt: string;
  label: string;
}

const DIVISION_VISUAL_HIGHLIGHTS: Partial<Record<DivisionId, DivisionVisualHighlight[]>> = {
  'real-estate': [
    {
      src: '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
      alt: 'Modern glass commercial towers and landscaped corporate campus plaza',
      label: 'Commercial Campus & Office Towers',
    },
    {
      src: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
      alt: 'Gated luxury residential villas with manicured palm avenues',
      label: 'Gated Luxury Villas & Estate Plots',
    },
  ],
  'premium-cars': [
    {
      src: '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
      alt: 'Executive luxury black sedans and SUVs cruising illuminated expressway',
      label: 'Executive Fleet in Motion',
    },
    {
      src: '/src/assets/images/moving_cars_coastal_highway_1795887546529.jpg',
      alt: 'Flagship white luxury saloon and grand tourer on dusk highway overpass',
      label: 'Chauffeur & Grand Tourer Delivery',
    },
  ],
  exports: [
    {
      src: '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
      alt: 'Refrigerated cold-chain export delivery trucks cruising airport freight highway',
      label: 'Cold-Chain Export Delivery Fleet',
    },
    {
      src: '/src/assets/images/moving_export_goods_port_cargo_1795887547915.jpg',
      alt: 'Organized export shipping containers and palletized agricultural goods at freight hub',
      label: 'Containerized Goods & Port Dispatch',
    },
  ],
};

const CARD_ZOOM_GLOW_BASE =
  'relative z-0 hover:z-10 transition-[border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

const CARD_GOLD_BORDER_GLOW =
  'hover:border-[#9A5B13]/90 dark:hover:border-[#F2B766]/85 hover:shadow-[0_0_0_1px_rgba(154,91,19,0.28),0_16px_36px_-12px_rgba(154,91,19,0.32)] dark:hover:shadow-[0_0_0_1px_rgba(242,183,102,0.38),0_18px_40px_-12px_rgba(214,158,86,0.32)]';

interface DivisionsSectionProps {
  focusedDivision?: DivisionId | null;
  forceExpandRoi?: boolean;
  onSelectDivisionForCatalog: (division: DivisionId) => void;
  onInquireDivision: (division: DivisionId) => void;
  onInquireItem?: (item: CatalogItem) => void;
  onBookCarPackage?: (target: CarBookingTarget) => void;
  onOpenLiveChat?: (division: DivisionId) => void;
  onOpenServicesPdf?: (initialDivision?: DivisionId) => void;
  onOpenVehicleCompare?: (presetIds?: string[]) => void;
  comparedVehicleCount?: number;
  onOpenPriceDropAlerts?: (presetVehicleId?: string) => void;
  hasActivePriceAlert?: boolean;
  newPriceReductionCount?: number;
}

export function DivisionsSection({
  focusedDivision,
  forceExpandRoi = false,
  onSelectDivisionForCatalog,
  onInquireDivision,
  onInquireItem,
  onBookCarPackage,
  onOpenLiveChat,
  onOpenServicesPdf,
  onOpenVehicleCompare,
  comparedVehicleCount = 0,
  onOpenPriceDropAlerts,
  hasActivePriceAlert = false,
  newPriceReductionCount = 0,
}: DivisionsSectionProps) {
  const [activeId, setActiveId] = useState<DivisionId>('manpower');
  const [sectorFilter, setSectorFilter] = useState<'all' | ServiceSector>('all');
  const [scopeToActiveDivision, setScopeToActiveDivision] = useState(false);
  const [activeCarReelIndex, setActiveCarReelIndex] = useState(0);
  const [showRoiCalculator, setShowRoiCalculator] = useState(true);
  const [autoRotateDivisions, setAutoRotateDivisions] = useState(true);
  const [isBentoPaused, setIsBentoPaused] = useState(false);
  const [offeringsMotionMode, setOfferingsMotionMode] = useState<'moving' | 'grid'>('moving');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (focusedDivision) {
      setActiveId(focusedDivision);
    }
  }, [focusedDivision]);

  useEffect(() => {
    if (forceExpandRoi) {
      setShowRoiCalculator(true);
    }
  }, [forceExpandRoi]);

  useEffect(() => {
    if (!autoRotateDivisions || isBentoPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const currentIdx = DIVISIONS.findIndex((d) => d.id === prev);
        const nextIdx = (currentIdx + 1) % DIVISIONS.length;
        return DIVISIONS[nextIdx].id;
      });
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoRotateDivisions, isBentoPaused, prefersReducedMotion]);

  const { t, language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const { currency } = useCurrency();
  const realEstatePackages = ADVISORY_AND_RENTAL_PACKAGES.filter(
    (pkg) => pkg.category === 'real-estate-advisory'
  );
  const realEstateMarqueeItems = [...realEstatePackages, ...realEstatePackages];
  const vehicleRentalPackages = ADVISORY_AND_RENTAL_PACKAGES.filter(
    (pkg) => pkg.category === 'vehicle-rental'
  );
  const vehicleRentalMarqueeItems = [
    ...vehicleRentalPackages,
    ...vehicleRentalPackages,
  ];
  const operatingMarqueeDivisions = [...DIVISIONS, ...DIVISIONS];
  const activeDivision = DIVISIONS.find((d) => d.id === activeId) ?? DIVISIONS[0];
  const localizedActiveDivision = t.divisions.items[activeDivision.id];
  const carReels = OPERATION_VIDEOS.filter((video) => video.inquiryTarget === 'premium-cars');
  const activeCarReel = carReels[activeCarReelIndex] ?? carReels[0];
  const rawDivisionHighlights = DIVISION_VISUAL_HIGHLIGHTS[activeDivision.id];
  const divisionHighlights =
    activeDivision.id === 'real-estate' && rawDivisionHighlights && sectorFilter !== 'all'
      ? [rawDivisionHighlights[sectorFilter === 'commercial' ? 0 : 1]].filter(Boolean)
      : rawDivisionHighlights;

  const divisionScopedOfferings = scopeToActiveDivision
    ? DIVISION_SERVICE_OFFERINGS.filter((offering) => offering.division === activeId)
    : DIVISION_SERVICE_OFFERINGS;
  const commercialCount = divisionScopedOfferings.filter(
    (offering) => offering.sector === 'commercial'
  ).length;
  const residentialCount = divisionScopedOfferings.filter(
    (offering) => offering.sector === 'residential'
  ).length;
  const filteredOfferings = divisionScopedOfferings.filter(
    (offering) => sectorFilter === 'all' || offering.sector === sectorFilter
  );

  const handleInspectOfferingDivision = (division: DivisionId) => {
    setActiveId(division);
    const target = document.getElementById('divisions-spotlight');
    target?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  };

  return (
    <section
      id="divisions"
      className="py-8 sm:py-10 lg:py-12 bg-white border-y border-[#E3E2DC]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <p className="text-xs font-medium text-[#9A5B13] tracking-wide">
                {t.divisions.kicker}
              </p>
              <ReadingTimeBadge
                sectionId="divisions"
                seedText={`${t.divisions.headline} ${t.divisions.helper} ${localizedActiveDivision.summary}`}
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] text-balance">
              {t.divisions.headline}
            </h2>
          </div>

          <div className="flex flex-col md:items-end gap-3 max-w-md">
            <p className="text-sm text-[#525866] leading-relaxed md:text-end">
              {t.divisions.helper}
            </p>
            {onOpenServicesPdf && (
              <button
                type="button"
                onClick={() => onOpenServicesPdf()}
                className="print:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] w-fit text-xs sm:text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] border border-[#9A5B13]/40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
              >
                <Presentation className="w-4 h-4 text-[#F2B766] dark:text-[#121417] shrink-0" aria-hidden="true" />
                <span>
                  {language === 'hi'
                    ? 'सेवा सारांश PDF डाउनलोड करें'
                    : language === 'ar'
                      ? 'تحميل ملخص الخدمات PDF'
                      : 'Services Summary PDF'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Continuous Moving Service Operating Strip */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#9A5B13] dark:text-[#F2B766]">
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? 'सेवा प्रभाग · निरंतर संचालन'
                  : language === 'ar'
                    ? 'الأقسام التشغيلية · حركة مستمرة'
                    : 'Operating Verticals · Continuous Cycle'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setAutoRotateDivisions((prev) => !prev)}
              aria-pressed={!autoRotateDivisions}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#E3E2DC] dark:border-[#343942] bg-[#F7F7F4] dark:bg-[#16191D] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              {autoRotateDivisions ? (
                <>
                  <Pause className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>{language === 'hi' ? 'रोकें' : language === 'ar' ? 'إيقاف' : 'Pause Auto-Cycle'}</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>{language === 'hi' ? 'चलाएं' : language === 'ar' ? 'تشغيل' : 'Resume Auto-Cycle'}</span>
                </>
              )}
            </button>
          </div>

          <div
            dir="ltr"
            aria-label={t.divisions.kicker}
            className="relative overflow-hidden rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#111418] py-3.5 group"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 z-10 bg-gradient-to-r from-[#FAF9F5] dark:from-[#111418] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 z-10 bg-gradient-to-l from-[#FAF9F5] dark:from-[#111418] to-transparent"
            />
            <div
              className={`flex w-max animate-operating-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] ${
                !autoRotateDivisions ? '[animation-play-state:paused]' : ''
              }`}
            >
              {[0, 1].map((dup) => (
                <div
                  key={`operating-strip-${dup}`}
                  aria-hidden={dup === 1 ? true : undefined}
                  className="flex items-stretch gap-3 px-1.5 shrink-0"
                >
                  {operatingMarqueeDivisions.map((division, idx) => {
                    const isSelected = division.id === activeId;
                    const loc = t.divisions.items[division.id];
                    const DivisionIcon = DIVISION_ICONS[division.id];
                    return (
                      <DivisionTiltCard
                        key={`op-chip-${dup}-${idx}-${division.id}`}
                        as="button"
                        type="button"
                        dir={dir}
                        tabIndex={dup === 1 || idx >= DIVISIONS.length ? -1 : undefined}
                        onClick={() => setActiveId(division.id)}
                        maxTilt={4.2}
                        hoverScale={1.028}
                        hoverLiftY={-2}
                        sheenOpacity={0.14}
                        className={`group/chip inline-flex items-center gap-3 px-4 py-2.5 rounded-md border text-start shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${CARD_ZOOM_GLOW_BASE} ${
                          isSelected
                            ? 'dark-keep-bg dark-keep-text bg-[#121417] text-[#F7F7F4] border-[#D69E56] shadow-[0_0_0_1px_rgba(214,158,86,0.35),0_8px_20px_-10px_rgba(214,158,86,0.45)] hover:border-[#F2C98A] hover:shadow-[0_0_0_1px_rgba(242,201,138,0.55),0_12px_26px_-10px_rgba(214,158,86,0.55)]'
                            : `bg-white dark:bg-[#181C22] text-[#121417] dark:text-[#F7F7F4] border-[#E3E2DC] dark:border-[#2E343E] ${CARD_GOLD_BORDER_GLOW}`
                        }`}
                      >
                        <span
                          className={`mahi-division-tilt-depth-sm relative z-10 w-7 h-7 rounded flex items-center justify-center shrink-0 border transition-transform duration-300 ease-out group-hover/chip:scale-110 motion-reduce:transition-none motion-reduce:group-hover/chip:scale-100 ${
                            isSelected
                              ? 'bg-[#D69E56]/20 border-[#D69E56]/60 text-[#F2C98A]'
                              : 'bg-[#FAF7F0] dark:bg-[#231E16] border-[#9A5B13]/30 text-[#9A5B13] dark:text-[#F2C98A] group-hover/chip:border-[#9A5B13]/70 dark:group-hover/chip:border-[#F2B766]/70'
                          }`}
                        >
                          <DivisionIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <span className="mahi-division-tilt-depth-sm relative z-10 leading-tight whitespace-nowrap">
                          <span className="block font-display text-xs font-bold">
                            <span
                              className={`font-mono me-1.5 ${
                                isSelected ? 'text-[#F2C98A]' : 'text-[#9A5B13] dark:text-[#F2C98A]'
                              }`}
                            >
                              {division.index}.
                            </span>
                            {loc.name}
                          </span>
                          <span
                            className={`block text-[10px] mt-0.5 ${
                              isSelected
                                ? 'text-[#D6DCE5]'
                                : 'text-[#525866] dark:text-[#A8AFB9]'
                            }`}
                          >
                            {loc.coverage} · {loc.guarantee}
                          </span>
                        </span>
                        <ArrowUpRight
                          className={`mahi-division-tilt-depth-md relative z-10 w-3.5 h-3.5 shrink-0 transition-transform duration-300 ease-out group-hover/chip:translate-x-0.5 group-hover/chip:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover/chip:translate-x-0 motion-reduce:group-hover/chip:translate-y-0 ${
                            isSelected ? 'text-[#F2C98A]' : 'text-[#9A5B13] dark:text-[#F2C98A]'
                          }`}
                          aria-hidden="true"
                        />
                      </DivisionTiltCard>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Asymmetric Bento Layout: Left Interactive Selector Index (5 cols) + Right Featured Spotlight (7 cols) */}
        <div
          onMouseEnter={() => setIsBentoPaused(true)}
          onMouseLeave={() => setIsBentoPaused(false)}
          onFocusCapture={() => setIsBentoPaused(true)}
          onBlurCapture={() => setIsBentoPaused(false)}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          <div className="lg:col-span-5 flex flex-col gap-3">
            {DIVISIONS.map((division) => {
              const isSelected = division.id === activeId;
              const loc = t.divisions.items[division.id];
              const DivisionIcon = DIVISION_ICONS[division.id];
              return (
                <DivisionTiltCard
                  key={division.id}
                  as="button"
                  type="button"
                  onClick={() => setActiveId(division.id)}
                  ariaPressed={isSelected}
                  maxTilt={5.5}
                  hoverScale={1.026}
                  hoverLiftY={-4}
                  sheenOpacity={0.18}
                  className={`group text-start p-5 sm:p-6 rounded-lg border cursor-pointer flex-1 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${CARD_ZOOM_GLOW_BASE} ${CARD_GOLD_BORDER_GLOW} ${
                    isSelected
                      ? 'bg-white dark:bg-[#191D24] border-[#9A5B13]/65 dark:border-[#D69E56]/70 border-s-4 border-s-[#9A5B13] dark:border-s-[#D69E56] shadow-[0_0_0_1px_rgba(154,91,19,0.18),0_10px_26px_-14px_rgba(154,91,19,0.28)] dark:shadow-[0_0_0_1px_rgba(214,158,86,0.22),0_12px_28px_-14px_rgba(214,158,86,0.25)]'
                      : 'bg-[#F7F7F4] dark:bg-[#14171C] hover:bg-white dark:hover:bg-[#191D24] border-[#E3E2DC] dark:border-[#2A2E35] border-s-4 border-s-transparent hover:border-s-[#9A5B13]/75 dark:hover:border-s-[#D69E56]/75'
                  }`}
                >
                  <div className="mahi-division-tilt-depth-sm relative z-10">
                    <div className="flex items-center justify-between gap-4 mb-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`mahi-division-tilt-depth-md w-8 h-8 rounded-md border flex items-center justify-center shrink-0 transition-all duration-300 ease-out motion-reduce:transition-none group-hover:scale-110 motion-reduce:group-hover:scale-100 ${
                            isSelected
                              ? 'bg-[#FAF7F0] border-[#9A5B13]/45 text-[#9A5B13]'
                              : 'bg-white border-[#E3E2DC] text-[#525866] group-hover:border-[#9A5B13]/55 group-hover:text-[#9A5B13]'
                          }`}
                        >
                          <DivisionIcon
                            className="w-4 h-4 transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-110 motion-reduce:group-hover:scale-100"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="font-mono text-xs font-medium text-[#9A5B13] tabular-nums">
                          {division.index}. {loc.shortName}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-[#525866] group-hover:text-[#9A5B13] transition-colors">
                        {isSelected ? t.divisions.selectedLabel : t.divisions.inspectLabel}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-[#121417] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors mb-2">
                      {loc.name}
                    </h3>
                    <p className="text-sm text-[#4B515C] leading-relaxed">
                      {loc.headline}
                    </p>
                  </div>

                  <div className="mahi-division-tilt-depth-sm relative z-10 mt-4 pt-3 border-t border-[#EBEAE4] text-xs text-[#525866] flex items-center justify-between gap-2">
                    <span>{loc.guarantee}</span>
                    <ArrowUpRight
                      className={`mahi-division-tilt-depth-md w-4 h-4 shrink-0 transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-[1.15] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:group-hover:scale-100 ${
                        isSelected
                          ? 'text-[#121417] translate-x-0.5 -translate-y-0.5'
                          : 'text-[#848A96] group-hover:text-[#9A5B13]'
                      }`}
                    />
                  </div>

                  {isSelected && autoRotateDivisions && !isBentoPaused && !prefersReducedMotion && (
                    <span className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden z-10">
                      <span
                        key={`progress-${activeId}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#9A5B13] via-[#D69E56] to-[#F2C98A] animate-operating-progress"
                      />
                    </span>
                  )}
                </DivisionTiltCard>
              );
            })}
          </div>

          <motion.div
            id="divisions-spotlight"
            key={activeDivision.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0.4, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="group/spotlight lg:col-span-7 border border-[#E3E2DC] dark:border-[#2A2E35] border-t-2 border-t-[#9A5B13]/80 rounded-lg bg-white shadow-sm hover:border-[#9A5B13]/80 dark:hover:border-[#D69E56]/80 hover:shadow-[0_0_0_1px_rgba(154,91,19,0.22),0_20px_48px_-16px_rgba(154,91,19,0.24)] dark:hover:shadow-[0_0_0_1px_rgba(242,183,102,0.30),0_22px_52px_-16px_rgba(214,158,86,0.26)] transition-[border-color,box-shadow] duration-300 ease-out overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[16/9] sm:aspect-[16/8] w-full bg-[#EBEAE4] relative overflow-hidden">
                <div className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/spotlight:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover/spotlight:scale-100">
                  <ResilientImage
                    src={activeDivision.image}
                    alt={activeDivision.imageAlt}
                    division={activeDivision.id}
                    fallbackLabel={activeDivision.name}
                    className="w-full h-full object-cover animate-kenburns-slow"
                  />
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#525866] mb-3">
                  {(() => {
                    const ActiveIcon = DIVISION_ICONS[activeDivision.id];
                    return (
                      <span className="group/icon w-7 h-7 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/30 flex items-center justify-center text-[#9A5B13] transition-transform duration-300 ease-out hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100">
                        <ActiveIcon
                          className="w-3.5 h-3.5 transition-transform duration-300 ease-out group-hover/icon:scale-110 motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      </span>
                    );
                  })()}
                  <span className="font-mono font-medium text-[#9A5B13]">
                    {activeDivision.index}. {localizedActiveDivision.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{localizedActiveDivision.coverage}</span>
                </div>

                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] tracking-tight mb-3">
                  {localizedActiveDivision.headline}
                </h3>

                <p className="text-sm sm:text-base text-[#4B515C] leading-relaxed mb-6">
                  {localizedActiveDivision.summary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#E3E2DC]">
                  {localizedActiveDivision.capabilities.map((cap) => (
                    <div key={cap} className="group flex items-start gap-2.5 text-sm text-[#121417]">
                      <span className="w-5 h-5 rounded-sm bg-[#FAF7F0] border border-[#9A5B13]/25 flex items-center justify-center shrink-0 mt-0.5 transition-all duration-200 ease-out group-hover:scale-110 group-hover:border-[#9A5B13]/60 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                        <Check
                          className="w-3.5 h-3.5 text-[#9A5B13] transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      </span>
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>

                {divisionHighlights && divisionHighlights.length > 0 && (
                  <div className="mt-6 pt-5 border-t border-[#E3E2DC] grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {divisionHighlights.map((highlight, idx) => (
                      <DivisionTiltCard
                        key={highlight.src}
                        as="div"
                        maxTilt={4.8}
                        hoverScale={1.028}
                        hoverLiftY={-3}
                        sheenOpacity={0.15}
                        className="group/hl space-y-1.5 rounded-md"
                      >
                        <div className="relative z-10 aspect-[16/9] rounded-md overflow-hidden border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#EBEAE4] transition-[border-color,box-shadow] duration-300 ease-out group-hover/hl:border-[#9A5B13]/85 dark:group-hover/hl:border-[#F2B766]/80 group-hover/hl:shadow-[0_0_0_1px_rgba(154,91,19,0.24),0_14px_28px_-12px_rgba(154,91,19,0.34)] dark:group-hover/hl:shadow-[0_0_0_1px_rgba(242,183,102,0.32),0_16px_30px_-12px_rgba(214,158,86,0.28)]">
                          <div className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/hl:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover/hl:scale-100">
                            <ResilientImage
                              src={highlight.src}
                              alt={highlight.alt}
                              division={activeDivision.id}
                              fallbackLabel={highlight.label}
                              className={`w-full h-full object-cover ${
                                idx % 2 === 0 ? 'animate-kenburns-slow' : 'animate-kenburns-reverse'
                              }`}
                            />
                          </div>
                        </div>
                        <div className="relative z-10 text-xs font-medium text-[#525866] group-hover/hl:text-[#9A5B13] dark:group-hover/hl:text-[#F2B766] transition-colors">
                          {highlight.label}
                        </div>
                      </DivisionTiltCard>
                    ))}
                  </div>
                )}

                {activeDivision.id === 'manpower' && (
                  <div className="mt-6 pt-5 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
                    <ManpowerCostBenefitChart
                      onOpenCalculator={() => {
                        setShowRoiCalculator(true);
                        window.setTimeout(() => {
                          document
                            .getElementById('manpower-roi-calculator')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 80);
                      }}
                      onRequestQuote={() => onInquireDivision('manpower')}
                    />
                  </div>
                )}

                {activeDivision.id === 'real-estate' && (
                  <div className="mt-6 pt-5 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
                    <BangaloreResidentialMap
                      variant="compact"
                      onInquireDivision={onInquireDivision}
                      onInquireItem={onInquireItem}
                      onSelectCatalog={() => onSelectDivisionForCatalog('real-estate')}
                      onOpenLiveChat={onOpenLiveChat}
                    />
                  </div>
                )}

                {activeDivision.id === 'premium-cars' && activeCarReel && (
                  <div className="mt-6 pt-5 border-t border-[#E3E2DC] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#121417]">
                        Premium Cars Desk Videos ({carReels.length} Reels)
                      </span>
                      <span className="text-xs font-mono text-[#9A5B13]">
                        {activeCarReel.duration} · MP4
                      </span>
                    </div>

                    <div className="aspect-[16/9] rounded-md overflow-hidden border border-[#E3E2DC] bg-[#121417]">
                      <video
                        key={activeCarReel.videoSrc}
                        src={activeCarReel.videoSrc}
                        poster={activeCarReel.posterSrc}
                        controls
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {carReels.map((reel, idx) => {
                        const selected = idx === activeCarReelIndex;
                        return (
                          <button
                            key={reel.id}
                            type="button"
                            onClick={() => setActiveCarReelIndex(idx)}
                            className={`group text-left px-2.5 py-2 rounded-md border text-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
                              selected
                                ? 'bg-[#121417] text-white border-[#121417]'
                                : 'bg-[#F7F7F4] text-[#121417] border-[#E3E2DC] hover:border-[#9A5B13]'
                            }`}
                          >
                            <Play
                              className="w-3 h-3 shrink-0 text-[#9A5B13] transition-transform duration-200 ease-out group-hover:scale-125 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium">{reel.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeDivision.id === 'exports' && (
                  <div className="mt-6 pt-5 border-t border-[#E3E2DC] space-y-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#121417]">
                          {t.vegCerts.operationsMap.headline}
                        </span>
                        <span className="text-xs font-mono text-[#9A5B13]">
                          INDIA · DXB · LHR
                        </span>
                      </div>

                      <div className="group/map aspect-[16/9] rounded-md overflow-hidden border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#EBEAE4] transition-[border-color,box-shadow] duration-300 ease-out hover:border-[#9A5B13]/80 dark:hover:border-[#F2B766]/80 hover:shadow-[0_0_0_1px_rgba(154,91,19,0.22),0_12px_26px_-12px_rgba(154,91,19,0.3)]">
                        <LazyImage
                          src="/src/assets/images/export_corridor_map_india_1795888091105.jpg"
                          alt={t.vegCerts.operationsMap.mapAlt}
                          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/map:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover/map:scale-100"
                        />
                      </div>
                    </div>

                    <ExportLogisticsCalculator
                      variant="compact"
                      onRequestQuote={() => onInquireDivision('exports')}
                    />

                    <ExportsSeasonalDemandChart
                      variant="compact"
                      onPlanOrder={() => onInquireDivision('exports')}
                    />

                    <ExportsVolumeChart variant="compact" />
                  </div>
                )}

                {(activeDivision.contactPerson ||
                  (activeDivision.additionalContacts &&
                    activeDivision.additionalContacts.length > 0)) && (
                  <div className="mt-5 pt-4 border-t border-[#E3E2DC] space-y-3">
                    {[
                      ...(activeDivision.contactPerson ? [activeDivision.contactPerson] : []),
                      ...(activeDivision.additionalContacts ?? []),
                    ].map((contact) => {
                      const whatsappUrl = 'whatsappUrl' in contact ? contact.whatsappUrl : undefined;
                      return (
                        <div
                          key={`${contact.role}-${contact.name}`}
                          className="flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="text-xs text-[#525866]">
                            <span className="font-medium text-[#9A5B13]">{contact.role}: </span>
                            <span className="font-semibold text-[#121417]">{contact.name}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <a
                              href={`mailto:${contact.email}`}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#525866] hover:text-[#9A5B13] transition-colors"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                              <span>{contact.email}</span>
                            </a>
                            {contact.phoneDisplay && contact.phoneHref && (
                              <a
                                href={contact.phoneHref}
                                className="group inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
                              >
                                <Phone
                                  className="w-3.5 h-3.5 text-[#9A5B13] transition-transform duration-200 ease-out group-hover:scale-[1.18] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                                  aria-hidden="true"
                                />
                                <span>{contact.phoneDisplay}</span>
                              </a>
                            )}
                            {whatsappUrl && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                              >
                                <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>{t.teamDirectory.whatsappAction}</span>
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                            {onOpenLiveChat && (
                              <button
                                type="button"
                                onClick={() => onOpenLiveChat(activeDivision.id)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <MessageSquare className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                                <span>{t.footer.liveChat}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 sm:px-8 bg-[#F7F7F4] border-t border-[#E3E2DC] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectDivisionForCatalog(activeDivision.id)}
                  className="group inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                >
                  <span>{localizedActiveDivision.actionLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 ease-out group-hover:scale-[1.18] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                </button>

                {activeDivision.id === 'premium-cars' && onOpenVehicleCompare && (
                  <button
                    type="button"
                    onClick={() => onOpenVehicleCompare()}
                    className="print:hidden inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-[#FAF7F0] dark:bg-[#221E17] border border-[#9A5B13]/55 dark:border-[#D69E56]/65 hover:border-[#9A5B13] dark:hover:border-[#F2B766] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {(PREMIUM_CARS_COMPARE_COPY[language] ?? PREMIUM_CARS_COMPARE_COPY.en).triggerLabel}
                    </span>
                    {comparedVehicleCount > 0 && (
                      <span className="font-mono tabular-nums text-[11px]">
                        ({comparedVehicleCount})
                      </span>
                    )}
                  </button>
                )}

                {activeDivision.id === 'premium-cars' && onOpenPriceDropAlerts && (
                  <button
                    type="button"
                    onClick={() => onOpenPriceDropAlerts()}
                    aria-label={
                      newPriceReductionCount > 0
                        ? `${
                            hasActivePriceAlert
                              ? (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                                  .triggerActiveLabel
                              : (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                                  .triggerLabel
                          } — ${(PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en).priceDropBadgeAria(newPriceReductionCount)}`
                        : undefined
                    }
                    className={`relative print:hidden inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-md border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      newPriceReductionCount > 0
                        ? 'text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2A1517] border-[#DC2626]/65 dark:border-[#F87171]/60 shadow-[0_0_18px_-4px_rgba(220,38,38,0.4)] dark:shadow-[0_0_20px_-4px_rgba(248,113,113,0.42)]'
                        : hasActivePriceAlert
                          ? 'text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0F9F4] dark:bg-[#13261C] border-[#1E6B43]/55 dark:border-[#5BD68D]/55'
                          : 'text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                    }`}
                  >
                    {hasActivePriceAlert ? (
                      <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Bell
                        className={`w-3.5 h-3.5 shrink-0 ${
                          newPriceReductionCount > 0
                            ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                            : 'text-[#9A5B13] dark:text-[#F2B766]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {hasActivePriceAlert
                        ? (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                            .triggerActiveLabel
                        : (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                            .triggerLabel}
                    </span>
                    <PriceDropAlertButtonBadge count={newPriceReductionCount} />
                  </button>
                )}

                {onOpenServicesPdf && (
                  <button
                    type="button"
                    onClick={() => onOpenServicesPdf(activeDivision.id)}
                    className="print:hidden inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <Presentation className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi'
                        ? `${localizedActiveDivision.shortName} PDF`
                        : language === 'ar'
                          ? `ملخص ${localizedActiveDivision.shortName} PDF`
                          : `Export ${localizedActiveDivision.shortName} PDF`}
                    </span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onInquireDivision(activeDivision.id)}
                className="text-xs font-semibold text-[#121417] hover:text-[#9A5B13] underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm py-1"
              >
                {t.divisions.requestProposalPrefix} {localizedActiveDivision.shortName}{' '}
                {t.divisions.requestProposalSuffix}
              </button>
            </div>
          </motion.div>
        </div>

        {/* Real Estate Advisory Packages & Premium Vehicle Rentals with Dynamic INR/USD Toggle */}
        <div
          id="advisory-rental-pricing"
          className="mt-8 pt-7 border-t border-[#E3E2DC]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#9A5B13] tracking-wide mb-1">
                {t.currency.pricingShowcaseKicker}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] tracking-tight">
                {t.currency.pricingShowcaseTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#4B515C] mt-1 leading-relaxed">
                {t.currency.pricingShowcaseSubtitle}
              </p>
            </div>

            <CurrencyToggle layoutId="divisions-currency-toggle" showRateHint />
          </div>

          <div className="space-y-6">
            {/* Group 1: Real Estate Advisory Packages — Continuous Sliding Marquee */}
            <div className="rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#121519] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
                <div className="inline-flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                  <h4 className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4]">
                    {t.currency.realEstateGroupTitle}
                  </h4>
                  <span className="font-mono text-[11px] font-medium text-[#525866] dark:text-[#B4BCC8] tabular-nums">
                    ({realEstatePackages.length})
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                  {currency}
                </span>
              </div>

              <div
                dir="ltr"
                aria-label={t.currency.realEstateGroupTitle}
                className="relative overflow-hidden rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#EFECE4]/70 dark:bg-[#0D1014] py-5 group"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-12 z-10 bg-gradient-to-r from-[#EFECE4] dark:from-[#0D1014] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-12 z-10 bg-gradient-to-l from-[#EFECE4] dark:from-[#0D1014] to-transparent"
                />

                <div className="flex w-max animate-advisory-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
                  {[0, 1].map((dup) => (
                    <div
                      key={`re-advisory-track-${dup}`}
                      aria-hidden={dup === 1 ? true : undefined}
                      className="flex items-stretch gap-4 px-2 shrink-0"
                    >
                      {realEstateMarqueeItems.map((pkg, idx) => (
                        <DivisionTiltCard
                          key={`re-advisory-${dup}-${idx}-${pkg.id}`}
                          as="article"
                          dir={dir}
                          maxTilt={4.6}
                          hoverScale={1.022}
                          hoverLiftY={-4}
                          sheenOpacity={0.15}
                          className={`w-[300px] sm:w-[360px] shrink-0 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#16191D] p-5 flex flex-col justify-between gap-4 shadow-sm ${CARD_ZOOM_GLOW_BASE} ${CARD_GOLD_BORDER_GLOW}`}
                        >
                          <div className="mahi-division-tilt-depth-sm relative z-10 min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                              <span className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                                {pkg.referenceCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{pkg.tierLabel}</span>
                            </div>
                            <h5 className="font-display text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                              {pkg.title}
                            </h5>
                            <p className="text-xs text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed">
                              {pkg.scopeSummary}
                            </p>
                            {pkg.highlights.length > 0 && (
                              <ul className="space-y-1 pt-1">
                                {pkg.highlights.map((hl) => (
                                  <li
                                    key={hl}
                                    className="flex items-start gap-1.5 text-[11px] text-[#4B515C] dark:text-[#CBD1DB]"
                                  >
                                    <Check
                                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span>{hl}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="relative z-10 pt-3 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex items-end justify-between gap-3">
                            <div>
                              <div className="text-[10px] font-medium text-[#525866] dark:text-[#B4BCC8]">
                                {t.currency.packageEstimateLabel}
                              </div>
                              <div
                                dir="ltr"
                                className="font-mono text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums whitespace-nowrap"
                              >
                                {formatEstimateRange(pkg.estimateRangeInr, currency)}
                              </div>
                              <div className="text-[10px] text-[#9A5B13] dark:text-[#F2B766]">
                                {t.currency.units[pkg.estimateRangeInr.unitKey]}
                              </div>
                            </div>

                            <button
                              type="button"
                              tabIndex={dup === 1 || idx >= realEstatePackages.length ? -1 : undefined}
                              onClick={() => onInquireDivision(pkg.division)}
                              className="inline-flex items-center gap-1 px-3 py-2 min-h-[34px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                            >
                              <span>{t.currency.bookPackageCta}</span>
                              <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                            </button>
                          </div>
                        </DivisionTiltCard>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive D3.js Bangalore Residential Advisory Map Overlay */}
              <BangaloreResidentialMap
                variant="full"
                onInquireDivision={onInquireDivision}
                onInquireItem={onInquireItem}
                onSelectCatalog={() => onSelectDivisionForCatalog('real-estate')}
                onOpenLiveChat={onOpenLiveChat}
              />
            </div>

            {/* Group 2: Premium Vehicle Rentals — Continuous Reverse Sliding Marquee */}
            <div className="rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#121519] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
                <div className="inline-flex items-center gap-2">
                  <CarFront className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                  <h4 className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4]">
                    {t.currency.vehicleRentalGroupTitle}
                  </h4>
                  <span className="font-mono text-[11px] font-medium text-[#525866] dark:text-[#B4BCC8] tabular-nums">
                    ({vehicleRentalPackages.length})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {onOpenVehicleCompare && (
                    <button
                      type="button"
                      onClick={() => onOpenVehicleCompare()}
                      className="print:hidden inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-white dark:bg-[#16191D] border border-[#9A5B13]/45 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#F2B766] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Scale className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {(PREMIUM_CARS_COMPARE_COPY[language] ?? PREMIUM_CARS_COMPARE_COPY.en).triggerLabel}
                      </span>
                    </button>
                  )}
                  {onOpenPriceDropAlerts && (
                    <button
                      type="button"
                      onClick={() => onOpenPriceDropAlerts()}
                      aria-label={
                        newPriceReductionCount > 0
                          ? `${
                              hasActivePriceAlert
                                ? (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                                    .triggerActiveLabel
                                : (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                                    .triggerLabel
                            } — ${(PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en).priceDropBadgeAria(newPriceReductionCount)}`
                          : undefined
                      }
                      className={`relative print:hidden inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] text-[11px] font-semibold rounded-md border transition-all duration-200 whitespace-nowrap cursor-pointer ${
                        newPriceReductionCount > 0
                          ? 'text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2A1517] border-[#DC2626]/65 dark:border-[#F87171]/60 shadow-[0_0_16px_-4px_rgba(220,38,38,0.4)] dark:shadow-[0_0_18px_-4px_rgba(248,113,113,0.42)]'
                          : hasActivePriceAlert
                            ? 'text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0F9F4] dark:bg-[#13261C] border-[#1E6B43]/50'
                            : 'text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                      }`}
                    >
                      {hasActivePriceAlert ? (
                        <BellRing className="w-3 h-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <Bell
                          className={`w-3 h-3 shrink-0 ${
                            newPriceReductionCount > 0
                              ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                              : 'text-[#9A5B13] dark:text-[#F2B766]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {hasActivePriceAlert
                          ? (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                              .triggerActiveLabel
                          : (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                              .triggerLabel}
                      </span>
                      <PriceDropAlertButtonBadge count={newPriceReductionCount} />
                    </button>
                  )}
                  <span className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                    {currency}
                  </span>
                </div>
              </div>

              <div
                dir="ltr"
                aria-label={t.currency.vehicleRentalGroupTitle}
                className="relative overflow-hidden rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#EFECE4]/70 dark:bg-[#0D1014] py-5 group"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-12 z-10 bg-gradient-to-r from-[#EFECE4] dark:from-[#0D1014] to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-12 z-10 bg-gradient-to-l from-[#EFECE4] dark:from-[#0D1014] to-transparent"
                />

                <div className="flex w-max animate-advisory-marquee-reverse group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
                  {[0, 1].map((dup) => (
                    <div
                      key={`rental-track-${dup}`}
                      aria-hidden={dup === 1 ? true : undefined}
                      className="flex items-stretch gap-4 px-2 shrink-0"
                    >
                      {vehicleRentalMarqueeItems.map((pkg, idx) => (
                        <DivisionTiltCard
                          key={`rental-${dup}-${idx}-${pkg.id}`}
                          as="article"
                          dir={dir}
                          maxTilt={4.6}
                          hoverScale={1.022}
                          hoverLiftY={-4}
                          sheenOpacity={0.15}
                          className={`w-[300px] sm:w-[350px] shrink-0 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#16191D] p-4 flex flex-col justify-between gap-3 shadow-sm ${CARD_ZOOM_GLOW_BASE} ${CARD_GOLD_BORDER_GLOW}`}
                        >
                          <div className="mahi-division-tilt-depth-sm relative z-10 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                              <span className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                                {pkg.referenceCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{pkg.tierLabel}</span>
                            </div>
                            <h5 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                              {pkg.title}
                            </h5>
                            <p className="text-xs text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed">
                              {pkg.scopeSummary}
                            </p>
                          </div>

                          <div className="relative z-10 pt-3 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex items-end justify-between gap-2">
                            <div>
                              <div className="text-[10px] font-medium text-[#525866] dark:text-[#B4BCC8]">
                                {t.currency.rentalRateLabel}
                              </div>
                              <div
                                dir="ltr"
                                className="font-mono text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums whitespace-nowrap"
                              >
                                {formatEstimateRange(pkg.estimateRangeInr, currency)}
                              </div>
                              <div className="text-[10px] text-[#9A5B13] dark:text-[#F2B766]">
                                {t.currency.units[pkg.estimateRangeInr.unitKey]}
                              </div>
                            </div>

                            <button
                              type="button"
                              tabIndex={dup === 1 || idx >= vehicleRentalPackages.length ? -1 : undefined}
                              onClick={() => {
                                if (onBookCarPackage) {
                                  const isMonthly = pkg.estimateRangeInr.unitKey === 'monthlyRental';
                                  const dailyRate = isMonthly
                                    ? Math.round(pkg.estimateRangeInr.minInr / 20)
                                    : pkg.estimateRangeInr.minInr;
                                  onBookCarPackage({
                                    id: pkg.id,
                                    referenceCode: pkg.referenceCode,
                                    title: pkg.title,
                                    subtitle: pkg.tierLabel,
                                    vehiclePriceInr: isMonthly ? 32_000_000 : 18_500_000,
                                    dailyRentalInr: dailyRate,
                                    isRentalPackage: true,
                                  });
                                } else {
                                  onInquireDivision(pkg.division);
                                }
                              }}
                              title="Book Now — Pay via Card or UPI"
                              className="dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md bg-[#9A5B13] hover:bg-[#7E490D] text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                            >
                              <CreditCard className="w-3 h-3 text-[#FCE3B8] shrink-0" aria-hidden="true" />
                              <span>{t.currency.bookPackageCta}</span>
                            </button>
                          </div>
                        </DivisionTiltCard>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Commercial & Residential Service Offerings Filtering Sub-Menu */}
        <div
          id="divisions-sector-filter"
          className="mt-8 pt-7 border-t border-[#E3E2DC]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-[#9A5B13] tracking-wide mb-1.5">
                {t.divisions.segmentFilter.menuLabel}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] tracking-tight">
                {t.divisions.segmentFilter.sectionTitle}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Segmented Filter Sub-Menu */}
              <div
                role="tablist"
                aria-label={t.divisions.segmentFilter.menuLabel}
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md border border-[#E3E2DC] bg-[#F7F7F4]"
              >
                {(
                  [
                    {
                      id: 'all' as const,
                      label: t.divisions.segmentFilter.all,
                      count: divisionScopedOfferings.length,
                      Icon: Layers,
                    },
                    {
                      id: 'commercial' as const,
                      label: t.divisions.segmentFilter.commercial,
                      count: commercialCount,
                      Icon: Building2,
                    },
                    {
                      id: 'residential' as const,
                      label: t.divisions.segmentFilter.residential,
                      count: residentialCount,
                      Icon: Home,
                    },
                  ] as const
                ).map(({ id, label, count, Icon }) => {
                  const selected = sectorFilter === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setSectorFilter(id)}
                      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        selected
                          ? 'bg-[#121417] text-white shadow-xs'
                          : 'bg-transparent text-[#4B515C] hover:text-[#121417] hover:bg-white'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          selected ? 'text-[#E5B06B]' : 'text-[#9A5B13]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{label}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          selected ? 'opacity-90' : 'text-[#525866]'
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Scope Toggle: Active Division vs All Divisions */}
              <button
                type="button"
                aria-pressed={scopeToActiveDivision}
                onClick={() => setScopeToActiveDivision((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  scopeToActiveDivision
                    ? 'bg-[#FAF7F0] border-[#9A5B13] text-[#121417]'
                    : 'bg-white border-[#E3E2DC] text-[#4B515C] hover:border-[#9A5B13] hover:text-[#121417]'
                }`}
              >
                <span>
                  {scopeToActiveDivision
                    ? `${t.divisions.segmentFilter.focusActiveDivision}: ${localizedActiveDivision.shortName}`
                    : t.divisions.segmentFilter.allDivisionsScope}
                </span>
              </button>

              {/* Moving Marquee vs Static Grid Switch */}
              <button
                type="button"
                aria-pressed={offeringsMotionMode === 'moving'}
                onClick={() =>
                  setOfferingsMotionMode((prev) => (prev === 'moving' ? 'grid' : 'moving'))
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#9A5B13]/45 bg-[#FAF7F0] hover:border-[#9A5B13] text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {offeringsMotionMode === 'moving' ? (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                    <span>{language === 'hi' ? 'ग्रिड व्यू' : language === 'ar' ? 'عرض شبكة' : 'Grid View'}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                    <span>{language === 'hi' ? 'मूविंग रील' : language === 'ar' ? 'شريط متحرك' : 'Moving Reel'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div
            aria-live="polite"
            className="text-xs font-medium text-[#525866] mb-5 tabular-nums"
          >
            {t.divisions.segmentFilter.showingPrefix} {filteredOfferings.length}{' '}
            {t.divisions.segmentFilter.offeringsSuffix}
            {scopeToActiveDivision ? ` · ${localizedActiveDivision.name}` : ''}
          </div>

          {offeringsMotionMode === 'moving' && filteredOfferings.length > 0 ? (
            (() => {
              const repeatedOfferings =
                filteredOfferings.length >= 4
                  ? filteredOfferings
                  : Array.from(
                      { length: Math.ceil(4 / filteredOfferings.length) },
                      () => filteredOfferings
                    ).flat();

              return (
                <div
                  dir="ltr"
                  aria-label={t.divisions.segmentFilter.sectionTitle}
                  className="relative overflow-hidden rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#0F1216] py-6 group"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-14 z-10 bg-gradient-to-r from-[#FAF9F5] dark:from-[#0F1216] to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-14 z-10 bg-gradient-to-l from-[#FAF9F5] dark:from-[#0F1216] to-transparent"
                  />

                  <div className="flex w-max animate-service-offerings-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
                    {[0, 1].map((dup) => (
                      <div
                        key={`offerings-track-${dup}`}
                        aria-hidden={dup === 1 ? true : undefined}
                        className="flex items-stretch gap-5 px-2.5 shrink-0"
                      >
                        {repeatedOfferings.map((offering, idx) => {
                          const divisionMeta = t.divisions.items[offering.division];
                          const SectorIcon = offering.sector === 'commercial' ? Building2 : Home;
                          const DivisionIcon = DIVISION_ICONS[offering.division];
                          const sectorLabel =
                            offering.sector === 'commercial'
                              ? t.divisions.segmentFilter.commercialLabel
                              : t.divisions.segmentFilter.residentialLabel;
                          const isDuplicateInteractive =
                            dup === 1 || idx >= filteredOfferings.length;

                          return (
                            <DivisionTiltCard
                              key={`offering-slide-${dup}-${idx}-${offering.id}`}
                              as="article"
                              dir={dir}
                              maxTilt={4.6}
                              hoverScale={1.022}
                              hoverLiftY={-4}
                              sheenOpacity={0.15}
                              className={`w-[310px] sm:w-[370px] shrink-0 border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg bg-white dark:bg-[#16191D] p-5 flex flex-col justify-between shadow-sm ${CARD_ZOOM_GLOW_BASE} ${CARD_GOLD_BORDER_GLOW}`}
                            >
                              <div className="mahi-division-tilt-depth-sm relative z-10">
                                <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-[#E3E2DC]">
                                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B515C] min-w-0">
                                    <SectorIcon
                                      className="w-3.5 h-3.5 text-[#9A5B13] shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="font-semibold text-[#121417] truncate">
                                      {sectorLabel}
                                    </span>
                                    <span aria-hidden="true" className="text-[#848A96]">
                                      ·
                                    </span>
                                    <DivisionIcon
                                      className="w-3.5 h-3.5 text-[#525866] shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="truncate">{divisionMeta.shortName}</span>
                                  </div>
                                  <span className="font-mono text-[11px] font-medium text-[#9A5B13] tabular-nums shrink-0">
                                    {offering.referenceCode}
                                  </span>
                                </div>

                                <h4 className="font-display text-base sm:text-lg font-semibold text-[#121417] leading-snug mb-1.5">
                                  {offering.title}
                                </h4>

                                <p className="text-xs font-medium text-[#9A5B13] mb-3">
                                  {offering.scope}
                                </p>

                                <p className="text-sm text-[#4B515C] leading-relaxed mb-4">
                                  {offering.summary}
                                </p>

                                {offering.packageEstimateInr && (
                                  <div className="mb-3 px-3 py-2 rounded bg-[#F7F7F4] border border-[#E3E2DC] flex items-center justify-between gap-2 text-xs">
                                    <span className="text-[#525866]">
                                      {offering.division === 'premium-cars'
                                        ? t.currency.rentalRateLabel
                                        : t.currency.packageEstimateLabel}
                                    </span>
                                    <span dir="ltr" className="font-mono font-bold text-[#9A5B13] tabular-nums">
                                      {formatEstimateRange(offering.packageEstimateInr, currency)}
                                    </span>
                                  </div>
                                )}

                                <ul className="space-y-1.5 mb-4">
                                  {offering.deliverables.map((item) => (
                                    <li
                                      key={item}
                                      className="flex items-start gap-2 text-xs text-[#121417] leading-relaxed"
                                    >
                                      <Check
                                        className="w-3.5 h-3.5 text-[#9A5B13] shrink-0 mt-0.5"
                                        aria-hidden="true"
                                      />
                                      <span>{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="relative z-10 pt-3.5 border-t border-[#E3E2DC] flex items-center justify-between gap-3">
                                <button
                                  type="button"
                                  tabIndex={isDuplicateInteractive ? -1 : undefined}
                                  onClick={() => onInquireDivision(offering.division)}
                                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#121417] hover:bg-[#272B30] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                                >
                                  <span>{t.divisions.segmentFilter.requestProposal}</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>

                                <button
                                  type="button"
                                  tabIndex={isDuplicateInteractive ? -1 : undefined}
                                  onClick={() => handleInspectOfferingDivision(offering.division)}
                                  className="text-xs font-semibold text-[#121417] hover:text-[#9A5B13] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
                                >
                                  {t.divisions.segmentFilter.inspectDivision}
                                </button>
                              </div>
                            </DivisionTiltCard>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()
          ) : (
            <motion.div
              layout={!prefersReducedMotion}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              <AnimatePresence mode="popLayout" initial={false}>
              {filteredOfferings.map((offering) => {
                const divisionMeta = t.divisions.items[offering.division];
                const SectorIcon = offering.sector === 'commercial' ? Building2 : Home;
                const DivisionIcon = DIVISION_ICONS[offering.division];
                const sectorLabel =
                  offering.sector === 'commercial'
                    ? t.divisions.segmentFilter.commercialLabel
                    : t.divisions.segmentFilter.residentialLabel;

                return (
                  <motion.article
                    key={offering.id}
                    layout={!prefersReducedMotion}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.24,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="flex hover:z-10 relative"
                  >
                    <DivisionTiltCard
                      as="div"
                      maxTilt={5.2}
                      hoverScale={1.025}
                      hoverLiftY={-4}
                      sheenOpacity={0.16}
                      className={`group relative w-full h-full border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg bg-[#F7F7F4] dark:bg-[#16191D] hover:bg-white dark:hover:bg-[#1A1E25] p-5 flex flex-col justify-between transition-[border-color,box-shadow,background-color] duration-300 ease-out motion-reduce:transition-none ${CARD_GOLD_BORDER_GLOW}`}
                    >
                      <div className="mahi-division-tilt-depth-sm relative z-10">
                        {/* Metadata line: zero pill badges, typographic dot separators */}
                        <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-[#E3E2DC]">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B515C] min-w-0">
                            <SectorIcon
                              className="w-3.5 h-3.5 text-[#9A5B13] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-[#121417] truncate">
                              {sectorLabel}
                            </span>
                            <span aria-hidden="true" className="text-[#848A96]">
                              ·
                            </span>
                            <DivisionIcon
                              className="w-3.5 h-3.5 text-[#525866] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">{divisionMeta.shortName}</span>
                          </div>
                          <span className="font-mono text-[11px] font-medium text-[#9A5B13] tabular-nums shrink-0">
                            {offering.referenceCode}
                          </span>
                        </div>

                        <h4 className="font-display text-base sm:text-lg font-semibold text-[#121417] leading-snug mb-1.5">
                          {offering.title}
                        </h4>

                        <p className="text-xs font-medium text-[#9A5B13] mb-3">
                          {offering.scope}
                        </p>

                        <p className="text-sm text-[#4B515C] leading-relaxed mb-4">
                          {offering.summary}
                        </p>

                        {offering.packageEstimateInr && (
                          <div className="mb-3 px-3 py-2 rounded bg-white border border-[#E3E2DC] flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#525866]">
                              {offering.division === 'premium-cars'
                                ? t.currency.rentalRateLabel
                                : t.currency.packageEstimateLabel}
                            </span>
                            <span dir="ltr" className="font-mono font-bold text-[#9A5B13] tabular-nums">
                              {formatEstimateRange(offering.packageEstimateInr, currency)}
                            </span>
                          </div>
                        )}

                        <ul className="space-y-1.5 mb-4">
                          {offering.deliverables.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs text-[#121417] leading-relaxed"
                            >
                              <Check
                                className="w-3.5 h-3.5 text-[#9A5B13] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="relative z-10 pt-3.5 border-t border-[#E3E2DC] flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onInquireDivision(offering.division)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#121417] hover:bg-[#272B30] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <span>{t.divisions.segmentFilter.requestProposal}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleInspectOfferingDivision(offering.division)}
                          className="text-xs font-semibold text-[#121417] hover:text-[#9A5B13] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
                        >
                          {t.divisions.segmentFilter.inspectDivision}
                        </button>
                      </div>
                    </DivisionTiltCard>
                  </motion.article>
                );
              })}
              </AnimatePresence>
            </motion.div>
          )}
        </div>

        {/* Collapsible Manpower ROI Calculator to keep section compact */}
        <div
          id={showRoiCalculator ? undefined : 'manpower-roi-calculator'}
          className="mt-7 pt-6 border-t border-[#E3E2DC]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F5] border border-[#E3E2DC] rounded-lg px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/40 flex items-center justify-center text-[#9A5B13] shrink-0">
                <Calculator className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <div className="font-display text-sm font-bold text-[#121417]">
                  {t.footer.quickLinks.roiCalculator}
                </div>
                <div className="text-xs text-[#525866]">
                  Estimate trade mobilization headcount, statutory savings & deployment timelines
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowRoiCalculator((prev) => !prev)}
              aria-expanded={showRoiCalculator}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[36px] rounded-md border border-[#9A5B13]/55 bg-white hover:bg-[#121417] hover:text-white text-xs font-semibold text-[#121417] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{showRoiCalculator ? 'Hide ROI Calculator' : 'Open ROI Calculator'}</span>
              {showRoiCalculator ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {showRoiCalculator && (
            <ManpowerRoiCalculator onRequestQuote={() => onInquireDivision('manpower')} />
          )}
        </div>
      </div>
    </section>
  );
}
