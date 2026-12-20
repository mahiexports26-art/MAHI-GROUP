import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CarFront,
  CheckCircle2,
  Download,
  Globe2,
  Layers,
  Lock,
  Presentation,
  Users,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { type DivisionId, HERO_KPI_METRICS } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { downloadPremiumBrochurePdf } from '../utils/brochurePdf';
import { useScrollRevealObserver } from '../utils/useScrollRevealObserver';
import { BrandHighlightText } from './BrandHighlightText';
import {
  HERO_DIVISION_FILTER_COPY,
  HERO_DIVISION_FILTER_ORDER,
  type HeroDivisionFilterId,
} from './heroDivisionFilterCopy';
import { PlayStoreAppBadge } from './PlayStoreAppBadge';
import { IosAppStoreBadge } from './IosAppStoreBadge';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onPrimaryAction: () => void;
  onExploreDivisions: () => void;
  onSelectDivision?: (division: DivisionId) => void;
  onOpenServicesPdf?: () => void;
  onOpenClientPortal?: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FRONT_PAGE_BANNER = '/assets/aistudio/IMG-20261124-WA9083_8eb5e4e3.jpg';
const HERO_AMBIENT_BACKDROPS = [
  '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
  '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
  '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
  '/src/assets/images/moving_cars_coastal_highway_1795887546529.jpg',
  '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
  '/src/assets/images/moving_export_goods_port_cargo_1795887547915.jpg',
];

interface ParsedKpiValue {
  prefix: string;
  target: number;
  decimals: number;
  useGrouping: boolean;
  suffix: string;
}

function parseHeroKpiValue(raw: string): ParsedKpiValue | null {
  if (/\d\s*[–-]\s*\d|°C/.test(raw)) return null;
  const match = raw.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numText, suffix] = match;
  const normalized = numText.replace(/,/g, '');
  const target = Number(normalized);
  if (!Number.isFinite(target)) return null;
  const dotIdx = normalized.indexOf('.');
  const decimals = dotIdx >= 0 ? normalized.length - dotIdx - 1 : 0;
  return {
    prefix,
    target,
    decimals,
    useGrouping: numText.includes(','),
    suffix,
  };
}

interface HeroKpiCounterProps {
  value: string;
  delayMs?: number;
  inView?: boolean;
}

function HeroKpiCounter({
  value,
  delayMs = 0,
  inView,
}: HeroKpiCounterProps) {
  const {
    ref: observerRef,
    isInView: selfInView,
    prefersReducedMotion,
  } = useScrollRevealObserver<HTMLSpanElement>({
    threshold: 0.16,
    rootMargin: '0px 0px -32px 0px',
  });
  const isInView = inView ?? selfInView;
  const parsed = useMemo(() => parseHeroKpiValue(value), [value]);

  const progress = useMotionValue(prefersReducedMotion || !parsed ? 1 : 0);
  const springProgress = useSpring(progress, {
    stiffness: 68,
    damping: 17,
    mass: 0.95,
    restDelta: 0.0005,
  });

  const [currentValue, setCurrentValue] = useState<number>(() =>
    prefersReducedMotion || !parsed ? (parsed?.target ?? 0) : 0,
  );
  const [hasSettled, setHasSettled] = useState<boolean>(() =>
    Boolean(prefersReducedMotion),
  );
  const hasTriggeredRef = useRef(false);

  // Sync rendered numeric state from damped spring motion value
  useEffect(() => {
    if (!parsed) return;
    if (prefersReducedMotion) {
      progress.jump(1);
      setCurrentValue(parsed.target);
      setHasSettled(true);
      return;
    }

    const unsubscribe = springProgress.on('change', (latest) => {
      const clamped = Math.min(1, Math.max(0, latest));
      const rawVal = parsed.target * clamped;
      const nextVal =
        parsed.decimals > 0
          ? Number(rawVal.toFixed(parsed.decimals))
          : Math.round(rawVal);
      setCurrentValue(nextVal);
      if (clamped >= 0.998) {
        setCurrentValue(parsed.target);
        setHasSettled(true);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [parsed, prefersReducedMotion, progress, springProgress]);

  // Trigger spring count-up once element enters viewport via IntersectionObserver
  useEffect(() => {
    if (!parsed || prefersReducedMotion) return;
    if (!isInView || hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;

    let delayTimer = 0;
    const kickOffSpring = () => {
      progress.set(1);
    };

    if (delayMs > 0) {
      delayTimer = window.setTimeout(kickOffSpring, delayMs);
    } else {
      kickOffSpring();
    }

    return () => {
      if (delayTimer) window.clearTimeout(delayTimer);
    };
  }, [delayMs, isInView, parsed, prefersReducedMotion, progress]);

  if (!parsed) {
    return (
      <motion.span
        ref={observerRef}
        dir="ltr"
        initial={prefersReducedMotion ? false : { opacity: 0.45, scale: 0.95 }}
        animate={
          prefersReducedMotion || isInView
            ? { opacity: 1, scale: 1 }
            : { opacity: 0.45, scale: 0.95 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 320, damping: 24, delay: delayMs / 1000 }
        }
        className="inline-block"
      >
        {value}
      </motion.span>
    );
  }

  const formattedNumber = currentValue.toLocaleString('en-US', {
    useGrouping: parsed.useGrouping,
    minimumFractionDigits: parsed.decimals,
    maximumFractionDigits: parsed.decimals,
  });

  return (
    <motion.span
      ref={observerRef}
      aria-label={value}
      dir="ltr"
      initial={prefersReducedMotion ? false : { opacity: 0.5, y: 4, scale: 0.96 }}
      animate={
        prefersReducedMotion
          ? { opacity: 1, y: 0, scale: 1 }
          : isInView
            ? {
                opacity: 1,
                y: 0,
                scale: hasSettled ? [1, 1.035, 1] : 1,
              }
            : { opacity: 0.5, y: 4, scale: 0.96 }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : hasSettled
            ? { duration: 0.32, ease: EASE_OUT_EXPO }
            : { type: 'spring', stiffness: 280, damping: 22 }
      }
      className="inline-block tabular-nums origin-left rtl:origin-right"
    >
      <span aria-hidden="true">
        {parsed.prefix}
        {formattedNumber}
        {parsed.suffix}
      </span>
    </motion.span>
  );
}

export function HeroSection({
  onPrimaryAction,
  onExploreDivisions,
  onSelectDivision,
  onOpenServicesPdf,
  onOpenClientPortal,
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { t, language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const filterCopy =
    HERO_DIVISION_FILTER_COPY[language] ?? HERO_DIVISION_FILTER_COPY.en;
  const { isDark } = useTheme();
  const [heroBgIndex, setHeroBgIndex] = useState(0);
  const [activeFilter, setActiveFilter] = useState<HeroDivisionFilterId>('all');
  const { ref: kpiStripRef, isInView: kpiStripInView } =
    useScrollRevealObserver<HTMLDivElement>({
      threshold: 0.14,
      rootMargin: '0px 0px -36px 0px',
    });

  const activeKpiList =
    activeFilter === 'all'
      ? HERO_KPI_METRICS.map((metric, idx) => t.hero.kpis[idx] ?? metric)
      : filterCopy.divisionKpis[activeFilter];

  const renderDivisionIcon = (id: HeroDivisionFilterId) => {
    if (id === 'manpower') return <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (id === 'real-estate') {
      return <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    if (id === 'premium-cars') {
      return <CarFront className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    if (id === 'exports') return <Globe2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    return <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  };

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setHeroBgIndex((prev) => (prev + 1) % HERO_AMBIENT_BACKDROPS.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion]);

  const fadeSlideUp = (delay: number, yOffset = 16, duration = 0.5) =>
    prefersReducedMotion
      ? {
          initial: { opacity: 1, y: 0 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0 },
        }
      : {
          initial: { opacity: 0, y: yOffset },
          animate: { opacity: 1, y: 0 },
          transition: { duration, delay, ease: EASE_OUT_EXPO },
        };

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-4 pb-8 sm:pt-5 sm:pb-10 lg:pt-8 lg:pb-14"
    >
      {/* Moving Atmospheric Hero Backdrop */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden print:hidden">
        {HERO_AMBIENT_BACKDROPS.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[1500ms] ease-out ${
              idx === heroBgIndex ? 'opacity-[0.26]' : 'opacity-0'
            } ${prefersReducedMotion ? '' : idx % 2 === 0 ? 'animate-kenburns-slow' : 'animate-kenburns-reverse'}`}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(11,13,16,0.48) 0%, rgba(11,13,16,0.78) 55%, rgba(11,13,16,0.95) 100%)'
              : 'linear-gradient(180deg, rgba(247,247,244,0.42) 0%, rgba(247,247,244,0.84) 52%, rgba(247,247,244,0.96) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Full-Width Front Page Showcase Banner in Obsidian & Brushed Gold Frame */}
        <motion.div
          initial={
            prefersReducedMotion
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 18, scale: 0.985 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.65, delay: 0.04, ease: EASE_OUT_EXPO }
          }
          className="relative rounded-xl overflow-hidden border border-[#9A5B13]/55 hover:border-[#D69E56] bg-[#0B0D10] shadow-[0_24px_64px_-16px_rgba(18,20,23,0.38)] transition-colors duration-300"
        >
          <ResilientImage
            src={FRONT_PAGE_BANNER}
            alt="Mahi Group — Exporters, Premium Cars, and Facility Management"
            division="premium-cars"
            fallbackLabel="Mahi Group"
            eager
            className="w-full max-h-[220px] sm:max-h-[290px] lg:max-h-[380px] xl:max-h-[420px] object-cover object-center block"
          />
          {/* Subtle Luxury Champagne-Gold Sheen Sweep */}
          {!prefersReducedMotion && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#F2B766]/20 to-transparent animate-luxury-sheen"
            />
          )}
        </motion.div>

        {/* Headline, Value Proposition & Primary Actions */}
        <div className="mt-5 sm:mt-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
          <div className="lg:col-span-7">
            <motion.div
              {...fadeSlideUp(0.1, 12, 0.45)}
              className="flex items-center gap-3 mb-4"
            >
              <div className="inline-flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-full overflow-hidden bg-black border-2 border-[#D69E56] shrink-0 mahi-logo-animated mt-0.5 sm:mt-0">
                  <img
                    src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
                    alt="Mahi Enterprises emblem"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-110 mahi-logo-img-animated"
                  />
                </div>
                <div className="flex flex-col">
                  <p className="text-xs font-semibold tracking-wide mahi-logo-text-animated">
                    <BrandHighlightText text={t.nav.brand} />
                  </p>
                  <a
                    href="https://www.mahi-group.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="official-website-blink w-fit font-mono text-xs font-semibold underline underline-offset-2 text-[#9A5B13] dark:text-[#F2B766] transition-colors mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                  >
                    www.mahi-group.com
                  </a>
                  <p className="text-[11px] sm:text-xs font-medium tracking-wide text-[#4B515C] dark:text-[#CBD1DB] mt-0.5">
                    <BrandHighlightText text={t.hero.kickerEntities} />
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.h1
              {...fadeSlideUp(0.16, 18, 0.55)}
              className="font-display text-[clamp(1.75rem,6vw,3.35rem)] lg:text-[clamp(2.5rem,3.6vw,3.65rem)] font-bold leading-[1.08] tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance mb-3"
            >
              <BrandHighlightText text={t.hero.headline} />
            </motion.h1>

            {/* Continuous Moving Header Line */}
            <div
              aria-hidden="true"
              className="relative h-[2px] w-full max-w-md bg-[#E3E2DC] dark:bg-[#2A2E35] rounded-full overflow-hidden mb-4"
            >
              <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#D69E56] to-transparent animate-header-line" />
            </div>

            <motion.p
              {...fadeSlideUp(0.22, 16, 0.5)}
              className="text-base sm:text-[17px] leading-[1.65] text-[#4B515C] dark:text-[#DCE0E8] max-w-[62ch]"
            >
              <BrandHighlightText text={t.hero.description} />
            </motion.p>
          </div>

          <motion.div
            {...fadeSlideUp(0.26, 14, 0.45)}
            className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col lg:items-end justify-between gap-4 print:hidden"
          >
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreDivisions}
                className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3 min-h-[44px] text-sm font-medium text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
              >
                {t.hero.secondaryCta}
              </button>
            </div>

            <div className="flex flex-wrap items-start lg:items-center lg:justify-end gap-3.5">
              <div className="inline-flex flex-col gap-2 w-max">
                <PlayStoreAppBadge variant="compact" className="w-full" />
                <IosAppStoreBadge variant="compact" className="w-full" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void downloadPremiumBrochurePdf();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white underline underline-offset-4 transition-colors cursor-pointer py-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.hero.downloadBrochure}</span>
                </button>
                {onOpenServicesPdf && (
                  <button
                    type="button"
                    onClick={onOpenServicesPdf}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] underline underline-offset-4 transition-colors cursor-pointer py-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
                  >
                    <Presentation className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi'
                        ? 'सेवा डेक (PDF)'
                        : language === 'ar'
                          ? 'عرض الخدمات (PDF)'
                          : 'Services Deck (PDF)'}
                    </span>
                  </button>
                )}
                {onOpenClientPortal && (
                  <button
                    type="button"
                    onClick={onOpenClientPortal}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] underline underline-offset-4 transition-colors cursor-pointer py-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi'
                        ? 'क्लाइंट पोर्टल'
                        : language === 'ar'
                          ? 'بوابة العملاء'
                          : 'Client Portal'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Quick-Filter Division Tab Bar + Featured Statistics & Capabilities Strip */}
        <div
          ref={kpiStripRef}
          dir={dir}
          className="mt-6 sm:mt-8 pt-5 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-4"
        >
          {/* Division Quick-Filter Tab Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] font-semibold text-[#9A5B13] dark:text-[#F2B766]">
              {filterCopy.filterKicker}
            </span>

            <div
              role="tablist"
              aria-label={filterCopy.tabListAriaLabel}
              className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden print:hidden"
            >
              {HERO_DIVISION_FILTER_ORDER.map((tabId) => {
                const isActive = activeFilter === tabId;
                return (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(tabId)}
                    className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-[34px] rounded-md border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isActive
                        ? 'text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                        : 'bg-white dark:bg-[#16191D] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={
                          prefersReducedMotion
                            ? undefined
                            : 'hero-division-quick-filter-bg'
                        }
                        transition={{
                          type: 'spring',
                          stiffness: 440,
                          damping: 32,
                        }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[5px] bg-[#121417] dark:bg-[#D69E56]"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {renderDivisionIcon(tabId)}
                      <span>{filterCopy.tabs[tabId]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Column Featured Statistics Strip (Filtered by Active Tab) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`hero-kpis-${activeFilter}`}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: -8 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.24, ease: EASE_OUT_EXPO }
              }
              className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 xl:gap-6"
            >
              {activeKpiList.map((kpi, idx) => (
                <motion.div
                  key={`${activeFilter}-${kpi.label}`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0, y: 18, scale: 0.97 }
                  }
                  animate={
                    prefersReducedMotion || kpiStripInView
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0, y: 18, scale: 0.97 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          type: 'spring',
                          stiffness: 320,
                          damping: 24,
                          mass: 0.85,
                          delay: idx * 0.07,
                        }
                  }
                  className="print-avoid-break space-y-1.5 bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] border-t-2 border-t-[#9A5B13]/75 hover:border-[#9A5B13] hover:-translate-y-0.5 hover:shadow-lg rounded-lg p-3 sm:p-4 lg:p-5 transition-all duration-300"
                >
                  <div className="font-mono text-xl sm:text-[28px] font-medium tracking-tight text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                    <HeroKpiCounter
                      key={`${activeFilter}-${idx}-${kpi.value}`}
                      value={kpi.value}
                      delayMs={idx * 85}
                      inView={kpiStripInView}
                    />
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                    {kpi.label}
                  </div>
                  <p className="text-[11px] sm:text-xs leading-relaxed text-[#525866] dark:text-[#A8AFB9]">
                    {kpi.detail}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Featured Division Capabilities Bar */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`hero-capabilities-${activeFilter}`}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: -6 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.22, ease: EASE_OUT_EXPO }
              }
              className="rounded-lg bg-white/85 dark:bg-[#16191D]/90 border border-[#E3E2DC] dark:border-[#2A2E35] p-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-[#E3E2DC]/80 dark:border-[#2A2E35]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                      {activeFilter === 'all'
                        ? filterCopy.capabilitiesHeading
                        : t.divisions.items[activeFilter].name}
                    </span>
                    {activeFilter !== 'all' && (
                      <span className="text-[11px] font-medium text-[#1E6B43] dark:text-[#5BD68D]">
                        · {filterCopy.divisionGuaranteeLabel}:{' '}
                        {t.divisions.items[activeFilter].guarantee}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#525866] dark:text-[#A8AFB9] mt-0.5">
                    {activeFilter === 'all'
                      ? filterCopy.allCapabilitiesSubtitle
                      : t.divisions.items[activeFilter].headline}
                  </p>
                </div>

                {activeFilter !== 'all' && onSelectDivision && (
                  <button
                    type="button"
                    onClick={() => onSelectDivision(activeFilter)}
                    className="print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md bg-[#FAF9F6] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <span>
                      {filterCopy.inspectDivisionCtaPrefix}{' '}
                      {filterCopy.tabs[activeFilter]}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>

              {activeFilter === 'all' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(['manpower', 'real-estate', 'premium-cars', 'exports'] as DivisionId[]).map(
                    (divId) => {
                      const divItem = t.divisions.items[divId];
                      return (
                        <button
                          key={divId}
                          type="button"
                          onClick={() => setActiveFilter(divId)}
                          className="group text-start rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F6] dark:bg-[#111418] hover:border-[#9A5B13] dark:hover:border-[#D69E56] px-3 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                            <span className="inline-flex items-center gap-1.5 truncate">
                              {renderDivisionIcon(divId)}
                              <span className="truncate">{divItem.shortName}</span>
                            </span>
                            <ArrowRight
                              className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-1 text-xs font-medium text-[#121417] dark:text-[#F7F7F4] leading-snug">
                            {divItem.capabilities[0]}
                          </p>
                        </button>
                      );
                    },
                  )}
                </div>
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {t.divisions.items[activeFilter].capabilities.map((cap) => (
                    <li
                      key={cap}
                      className="flex items-start gap-2 rounded-md border border-[#E3E2DC]/80 dark:border-[#2A2E35] bg-[#FAF9F6] dark:bg-[#111418] px-3 py-2 text-xs text-[#121417] dark:text-[#F7F7F4] leading-snug"
                    >
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
