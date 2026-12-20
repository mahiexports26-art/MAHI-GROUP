import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DivisionId,
  TRACK_RECORD_STUDIES,
  TRACK_RECORD_SUMMARY_STATS,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useScrollRevealObserver } from '../utils/useScrollRevealObserver';
import { LazyImage } from '../utils/useLazyImage';
import { EngagementTimeline } from './EngagementTimeline';
import { ReadingTimeBadge } from './ReadingTimeBadge';

interface AnimatedCountProps {
  target: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  delayMs?: number;
  inView?: boolean;
}

function AnimatedCount({
  target,
  prefix = '',
  suffix = '',
  durationMs = 1350,
  delayMs = 0,
  inView,
}: AnimatedCountProps) {
  const {
    ref: observerRef,
    isInView: selfInView,
    prefersReducedMotion,
  } = useScrollRevealObserver<HTMLSpanElement>({
    threshold: 0.18,
    rootMargin: '0px 0px -36px 0px',
  });
  const isInView = inView ?? selfInView;
  const [displayValue, setDisplayValue] = useState<number>(() =>
    prefersReducedMotion ? target : 0,
  );
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(target);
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
        setDisplayValue(Math.round(target * eased));

        if (progress < 1) {
          frameId = requestAnimationFrame(tick);
        } else {
          setDisplayValue(target);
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
  }, [delayMs, durationMs, isInView, prefersReducedMotion, target]);

  const formattedFinal = `${prefix}${target.toLocaleString('en-US')}${suffix}`;

  return (
    <span ref={observerRef} aria-label={formattedFinal} dir="ltr" className="inline-block tabular-nums">
      <span aria-hidden="true">
        {prefix}
        {displayValue.toLocaleString('en-US')}
        {suffix}
      </span>
    </span>
  );
}

interface CircularProgressRingProps {
  percentage: number;
  tone: 'gold' | 'emerald';
  completedWord: string;
}

function CircularProgressRing({
  percentage,
  tone,
  completedWord,
}: CircularProgressRingProps) {
  const {
    ref: containerRef,
    isInView,
    prefersReducedMotion,
  } = useScrollRevealObserver<HTMLDivElement>({
    threshold: 0.2,
    rootMargin: '0px 0px -32px 0px',
  });

  const size = 104;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - Math.min(100, Math.max(0, percentage)) / 100);
  const strokeColor = tone === 'emerald' ? '#5BD68D' : '#D69E56';

  return (
    <div
      ref={containerRef}
      className="relative w-[104px] h-[104px] mx-auto flex items-center justify-center shrink-0"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#2A2E35"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: prefersReducedMotion ? targetOffset : circumference }}
          animate={{
            strokeDashoffset:
              prefersReducedMotion || isInView ? targetOffset : circumference,
          }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 1.35, ease: [0.16, 1, 0.3, 1] }
          }
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold text-white leading-none tabular-nums">
          <AnimatedCount target={percentage} suffix="%" durationMs={1350} inView={isInView} />
        </span>
        <span className="mt-1 text-[9px] font-mono uppercase tracking-[0.08em] text-[#A1A7B3]">
          {completedWord}
        </span>
      </div>
    </div>
  );
}

function SlidingProgressBar({
  percentage,
  tone,
}: {
  percentage: number;
  tone: 'gold' | 'emerald';
}) {
  const {
    ref: barRef,
    isInView,
    prefersReducedMotion,
  } = useScrollRevealObserver<HTMLDivElement>({
    threshold: 0.2,
    rootMargin: '0px 0px -24px 0px',
  });
  const clamped = Math.min(100, Math.max(0, percentage));

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="relative w-full h-1.5 rounded-full bg-[#2A2E35] overflow-hidden"
    >
      <motion.div
        initial={{ width: prefersReducedMotion ? `${clamped}%` : '0%' }}
        animate={{ width: prefersReducedMotion || isInView ? `${clamped}%` : '0%' }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 1.25, ease: [0.16, 1, 0.3, 1] }
        }
        className={`relative h-full rounded-full overflow-hidden ${
          tone === 'emerald' ? 'bg-[#5BD68D]' : 'bg-[#D69E56]'
        }`}
      >
        {!prefersReducedMotion && (
          <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-header-line" />
        )}
      </motion.div>
    </div>
  );
}

function parseNumericMetric(rawValue: string): number {
  const digits = Number(rawValue.replace(/,/g, '').trim());
  return Number.isFinite(digits) ? digits : 0;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface TrackRecordStudyCardProps {
  study: (typeof TRACK_RECORD_STUDIES)[number];
  index: number;
  labels: {
    challenge: string;
    execution: string;
    result: string;
  };
}

function TrackRecordStudyCard({ study, index, labels }: TrackRecordStudyCardProps) {
  const { ref, isInView, prefersReducedMotion } = useScrollRevealObserver<HTMLElement>({
    threshold: 0.14,
    rootMargin: '0px 0px -36px 0px',
  });
  const numericMetric = parseNumericMetric(study.metricValue);

  return (
    <motion.article
      ref={ref}
      initial={
        prefersReducedMotion
          ? { opacity: 1, y: 0, scale: 1 }
          : { opacity: 0, y: 22, scale: 0.98 }
      }
      animate={
        prefersReducedMotion || isInView
          ? { opacity: 1, y: 0, scale: 1 }
          : { opacity: 0, y: 22, scale: 0.98 }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.56, delay: index * 0.09, ease: EASE_OUT_EXPO }
      }
      className="bg-[#1A1D21] border border-[#2A2E35] rounded-lg p-6 sm:p-7 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-[#D6DBE3] mb-5">
          <span className="font-medium text-[#D69E56]">{study.divisionLabel}</span>
          <span className="tabular-nums">{study.timeframe}</span>
        </div>

        <div className="pb-5 mb-5 border-b border-[#2A2E35]">
          <div className="font-mono text-3xl sm:text-4xl font-medium text-white tabular-nums tracking-tight">
            <AnimatedCount
              target={numericMetric}
              durationMs={1200}
              delayMs={index * 90 + 60}
              inView={isInView}
            />
          </div>
          <div className="text-xs font-medium text-[#D6DBE3] mt-1">
            {study.metricUnit}
          </div>
        </div>

        <h3 className="font-display text-lg font-semibold text-white leading-snug mb-4">
          {study.title}
        </h3>

        <div className="space-y-3 text-sm text-[#E2E5EA] leading-relaxed tracking-[0.01em]">
          <p>
            <span className="font-medium text-white">{labels.challenge} </span>
            {study.beforeState}
          </p>
          <p>
            <span className="font-medium text-white">{labels.execution} </span>
            {study.intervention}
          </p>
          <p>
            <span className="font-medium text-white">{labels.result} </span>
            {study.outcome}
          </p>
        </div>
      </div>

      <blockquote className="mt-6 pt-5 border-t border-[#2A2E35]">
        <p className="text-sm italic text-[#F1F3F6] leading-relaxed mb-3">
          “{study.quote}”
        </p>
        <footer className="text-xs text-[#C7CCD6]">
          <span className="font-semibold text-white">{study.authorName}</span>
          <span aria-hidden="true"> · </span>
          <span>
            {study.authorRole}, {study.authorOrg}
          </span>
        </footer>
      </blockquote>
    </motion.article>
  );
}

const TRACK_RECORD_BACKDROPS = [
  '/src/assets/images/flight_cargo_widebody_freighter_1795721598776.jpg',
  '/src/assets/images/division_realestate_1795516597239.jpg',
  '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
];

interface TrackRecordSectionProps {
  onStartInquiry?: (division?: DivisionId) => void;
}

export function TrackRecordSection({ onStartInquiry }: TrackRecordSectionProps) {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [bgIndex, setBgIndex] = useState(0);
  const { ref: summaryStripRef, isInView: summaryStripInView } =
    useScrollRevealObserver<HTMLDivElement>({
      threshold: 0.16,
      rootMargin: '0px 0px -40px 0px',
    });

  useEffect(() => {
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % TRACK_RECORD_BACKDROPS.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion]);

  return (
    <section
      id="track-record"
      className="relative overflow-hidden py-7 sm:py-9 bg-[#121417] text-[#F7F7F4]"
    >
      {/* Moving Atmospheric Dark Backdrop */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {TRACK_RECORD_BACKDROPS.map((src, idx) => (
          <LazyImage
            key={src}
            src={src}
            alt=""
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[2000ms] ease-out ${
              idx === bgIndex ? 'opacity-22' : 'opacity-0'
            } ${prefersReducedMotion ? '' : idx % 2 === 0 ? 'animate-kenburns-slow' : 'animate-kenburns-reverse'}`}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(18,20,23,0.92) 0%, rgba(18,20,23,0.78) 50%, rgba(18,20,23,0.94) 100%)',
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 lg:mb-8">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <p className="text-xs font-medium text-[#D69E56] tracking-wide">
                {t.trackRecord.kicker}
              </p>
              <ReadingTimeBadge
                sectionId="track-record"
                variant="onDark"
                seedText={`${t.trackRecord.headline} ${t.trackRecord.subtext}`}
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white text-balance">
              {t.trackRecord.headline}
            </h2>
          </div>

          <p className="text-sm text-[#DCE0E8] max-w-md leading-relaxed tracking-[0.01em]">
            {t.trackRecord.subtext}
          </p>
        </div>

        {/* Scroll-Triggered Count-Up Summary Strip (IntersectionObserver) */}
        <div
          ref={summaryStripRef}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6 py-5 px-5 lg:py-6 lg:px-7 mb-6 bg-[#1A1D21] border border-[#2A2E35] rounded-lg"
        >
          {TRACK_RECORD_SUMMARY_STATS.map((stat, idx) => {
            const loc = t.trackRecord.stats[stat.id];
            return (
              <motion.div
                key={stat.id}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 18, scale: 0.97 }
                }
                animate={
                  prefersReducedMotion || summaryStripInView
                    ? { opacity: 1, y: 0, scale: 1 }
                    : { opacity: 0, y: 18, scale: 0.97 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.52, delay: idx * 0.08, ease: EASE_OUT_EXPO }
                }
                className="space-y-1"
              >
                <div className="font-mono text-2xl sm:text-3xl font-semibold text-white tracking-tight tabular-nums">
                  <AnimatedCount
                    target={stat.target}
                    prefix={stat.prefix}
                    suffix={loc?.suffix ?? stat.suffix}
                    delayMs={idx * 95}
                    durationMs={1350}
                    inView={summaryStripInView}
                  />
                </div>
                <div className="text-sm font-semibold text-[#D69E56]">
                  {loc?.label ?? stat.label}
                </div>
                <p className="text-xs text-[#C7CCD6] leading-relaxed">
                  {loc?.detail ?? stat.detail}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Interactive Engagement Lifecycle Project Timeline */}
        <EngagementTimeline onStartInquiry={onStartInquiry} />

        {/* Ongoing Real Estate & Manpower Mobilization Circular Progress Indicators */}
        <div className="mb-6 bg-[#1A1D21] border border-[#2A2E35] rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 mb-5 border-b border-[#2A2E35]">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#D69E56] mb-1">
                {t.trackRecord.ongoingProgress.kicker}
              </p>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                {t.trackRecord.ongoingProgress.heading}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.trackRecord.ongoingProgress.items.map((project) => (
              <div
                key={project.id}
                className="bg-[#121417]/90 border border-[#2A2E35] hover:border-[#D69E56]/55 hover:-translate-y-0.5 rounded-lg p-5 flex flex-col items-center text-center justify-between transition-all duration-300"
              >
                <div className="w-full space-y-4">
                  <span
                    className={`inline-block text-[10px] font-mono uppercase tracking-[0.08em] ${
                      project.tone === 'emerald' ? 'text-[#5BD68D]' : 'text-[#D69E56]'
                    }`}
                  >
                    {project.category}
                  </span>

                  <CircularProgressRing
                    percentage={project.percentage}
                    tone={project.tone}
                    completedWord={t.trackRecord.ongoingProgress.completedWord}
                  />

                  <div className="space-y-1.5">
                    <h4 className="font-display text-sm font-semibold text-white leading-snug">
                      {project.title}
                    </h4>
                    <p className="text-xs text-[#C7CCD6] leading-relaxed">
                      {project.metricSummary}
                    </p>
                  </div>
                </div>

                <div className="w-full mt-4 pt-3 border-t border-[#2A2E35] space-y-2.5">
                  <SlidingProgressBar percentage={project.percentage} tone={project.tone} />
                  <div className="text-[11px] font-mono text-[#D69E56]">{project.stageLabel}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {TRACK_RECORD_STUDIES.map((study, idx) => (
            <TrackRecordStudyCard
              key={study.id}
              study={study}
              index={idx}
              labels={{
                challenge: t.trackRecord.challenge,
                execution: t.trackRecord.execution,
                result: t.trackRecord.result,
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
