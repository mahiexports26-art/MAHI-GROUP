import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Download, Lock, Presentation } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { HERO_KPI_METRICS } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { downloadPremiumBrochurePdf } from '../utils/brochurePdf';
import { useScrollRevealObserver } from '../utils/useScrollRevealObserver';
import { BrandHighlightText } from './BrandHighlightText';
import { PlayStoreAppBadge } from './PlayStoreAppBadge';
import { IosAppStoreBadge } from './IosAppStoreBadge';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onPrimaryAction: () => void;
  onExploreDivisions: () => void;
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
  durationMs?: number;
  inView?: boolean;
}

function HeroKpiCounter({
  value,
  delayMs = 0,
  durationMs = 1350,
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
  const [currentValue, setCurrentValue] = useState<number>(() =>
    prefersReducedMotion || !parsed ? (parsed?.target ?? 0) : 0,
  );
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (!parsed) return;
    if (prefersReducedMotion) {
      setCurrentValue(parsed.target);
      return;
    }
    if (!isInView || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;

    let frameId = 0;
    let delayTimer = 0;

    const startAnimation = () => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        // Smooth quartic ease-out for luxury deceleration
        const eased = 1 - Math.pow(1 - progress, 4);
        const nextVal = parsed.target * eased;
        setCurrentValue(
          parsed.decimals > 0
            ? Number(nextVal.toFixed(parsed.decimals))
            : Math.round(nextVal),
        );

        if (progress < 1) {
          frameId = requestAnimationFrame(tick);
        } else {
          setCurrentValue(parsed.target);
        }
      };
      frameId = requestAnimationFrame(tick);
    };

    if (delayMs > 0) {
      delayTimer = window.setTimeout(startAnimation, delayMs);
    } else {
      startAnimation();
    }

    return () => {
      if (delayTimer) window.clearTimeout(delayTimer);
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [delayMs, durationMs, isInView, parsed, prefersReducedMotion]);

  if (!parsed) {
    return (
      <span ref={observerRef} dir="ltr" className="inline-block">
        {value}
      </span>
    );
  }

  const formattedNumber = currentValue.toLocaleString('en-US', {
    useGrouping: parsed.useGrouping,
    minimumFractionDigits: parsed.decimals,
    maximumFractionDigits: parsed.decimals,
  });

  return (
    <span ref={observerRef} aria-label={value} dir="ltr" className="inline-block tabular-nums">
      <span aria-hidden="true">
        {parsed.prefix}
        {formattedNumber}
        {parsed.suffix}
      </span>
    </span>
  );
}

export function HeroSection({
  onPrimaryAction,
  onExploreDivisions,
  onOpenServicesPdf,
  onOpenClientPortal,
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { t, language } = useLanguage();
  const { isDark } = useTheme();
  const [heroBgIndex, setHeroBgIndex] = useState(0);
  const { ref: kpiStripRef, isInView: kpiStripInView } =
    useScrollRevealObserver<HTMLDivElement>({
      threshold: 0.14,
      rootMargin: '0px 0px -36px 0px',
    });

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
      className="relative overflow-hidden pt-4 pb-8 sm:pt-5 sm:pb-10 lg:pt-6 lg:pb-12"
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

      <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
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
            className="w-full max-h-[220px] sm:max-h-[290px] lg:max-h-[340px] object-cover object-center block"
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
              className="font-display text-[clamp(2.15rem,3.8vw,3.35rem)] font-bold leading-[1.08] tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance mb-3"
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
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreDivisions}
                className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] text-sm font-medium text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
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

        {/* Full-Width 4-Column KPI Strip directly below Hero (IntersectionObserver Triggered) */}
        <div
          ref={kpiStripRef}
          className="mt-6 sm:mt-8 pt-5 border-t border-[#E3E2DC] dark:border-[#2A2E35] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5"
        >
          {HERO_KPI_METRICS.map((metric, idx) => {
            const localizedKpi = t.hero.kpis[idx] ?? metric;
            return (
              <motion.div
                key={metric.label}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 20, scale: 0.97 }
                }
                animate={
                  prefersReducedMotion || kpiStripInView
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 20, scale: 0.97 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.54, delay: idx * 0.08, ease: EASE_OUT_EXPO }
                }
                className="print-avoid-break space-y-1 bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] border-t-2 border-t-[#9A5B13]/75 hover:border-[#9A5B13] hover:-translate-y-0.5 hover:shadow-lg rounded-lg p-4 transition-all duration-300"
              >
                <div className="font-mono text-2xl sm:text-[28px] font-medium tracking-tight text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                  <HeroKpiCounter
                    value={localizedKpi.value}
                    delayMs={idx * 95}
                    durationMs={1350}
                    inView={kpiStripInView}
                  />
                </div>
                <div className="text-sm font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {localizedKpi.label}
                </div>
                <p className="text-xs leading-relaxed text-[#525866] dark:text-[#A8AFB9]">
                  {localizedKpi.detail}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
