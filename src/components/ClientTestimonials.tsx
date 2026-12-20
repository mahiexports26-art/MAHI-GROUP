import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
  Star,
} from 'lucide-react';
import { DivisionId } from '../data/enterpriseData';
import { ClientTestimonialStory, useLanguage } from '../i18n/LanguageContext';
import { ReadingTimeBadge } from './ReadingTimeBadge';

type TestimonialFilter = 'all' | DivisionId;

interface ClientTestimonialsProps {
  onInquireDivision?: (division: DivisionId) => void;
}

const AUTO_ADVANCE_MS = 6500;
const FILTER_ORDER: TestimonialFilter[] = [
  'all',
  'exports',
  'manpower',
  'real-estate',
  'premium-cars',
];

function getInitials(fullName: string): string {
  const cleaned = fullName
    .replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.|डॉ\.|د\.)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ClientTestimonials({ onInquireDivision }: ClientTestimonialsProps) {
  const { t, language } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = language === 'ar';

  const [activeFilter, setActiveFilter] = useState<TestimonialFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isAutoPlayEnabled, setIsAutoPlayEnabled] = useState(true);
  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false);

  const stories = t.clientTestimonials.stories;

  const filteredStories = useMemo<ClientTestimonialStory[]>(() => {
    if (activeFilter === 'all') return stories;
    return stories.filter((story) => story.division === activeFilter);
  }, [activeFilter, stories]);

  const safeIndex =
    filteredStories.length > 0 ? activeIndex % filteredStories.length : 0;
  const currentStory = filteredStories[safeIndex] ?? stories[0];

  const handleSelectFilter = (nextFilter: TestimonialFilter) => {
    setActiveFilter(nextFilter);
    setDirection(1);
    setActiveIndex(0);
  };

  const handleNext = useCallback(() => {
    if (filteredStories.length <= 1) return;
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % filteredStories.length);
  }, [filteredStories.length]);

  const handlePrev = useCallback(() => {
    if (filteredStories.length <= 1) return;
    setDirection(-1);
    setActiveIndex((prev) =>
      (prev - 1 + filteredStories.length) % filteredStories.length
    );
  }, [filteredStories.length]);

  const handleSelectIndex = (targetIdx: number) => {
    if (targetIdx === safeIndex) return;
    setDirection(targetIdx > safeIndex ? 1 : -1);
    setActiveIndex(targetIdx);
  };

  const isPlaying =
    isAutoPlayEnabled &&
    !isPausedByInteraction &&
    !prefersReducedMotion &&
    filteredStories.length > 1;

  useEffect(() => {
    if (!isPlaying) return;
    const timerId = window.setInterval(() => {
      handleNext();
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timerId);
  }, [isPlaying, handleNext]);

  const getTabLabel = (filter: TestimonialFilter): string => {
    if (filter === 'all') {
      return `${t.clientTestimonials.allDivisionsLabel} (${stories.length})`;
    }
    return t.catalog.filters[filter];
  };

  const formatCounterNumber = (num: number): string =>
    String(num).padStart(2, '0');

  const slideOffsetX = prefersReducedMotion ? 0 : (isRtl ? -28 : 28) * direction;

  return (
    <section
      id="client-testimonials"
      aria-labelledby="client-testimonials-heading"
      className="py-7 sm:py-9 lg:py-12 bg-[#F7F7F4] border-b border-[#E3E2DC]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Section Header + Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <p className="text-xs font-medium text-[#9A5B13] tracking-wide">
                {t.clientTestimonials.kicker}
              </p>
              <ReadingTimeBadge
                sectionId="client-testimonials"
                seedText={`${t.clientTestimonials.headline} ${t.clientTestimonials.subtext}`}
              />
            </div>
            <h2
              id="client-testimonials-heading"
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] text-balance mb-3"
            >
              {t.clientTestimonials.headline}
            </h2>
            <p className="text-sm sm:text-base text-[#4B515C] leading-relaxed">
              {t.clientTestimonials.subtext}
            </p>
          </div>

          <div className="flex flex-col lg:items-end gap-2.5 shrink-0">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs text-[#525866]">
              <span
                className="inline-flex items-center gap-0.5"
                aria-label="5 out of 5 stars"
              >
                {[0, 1, 2, 3, 4].map((starIndex) => (
                  <Star
                    key={starIndex}
                    className="w-3.5 h-3.5 fill-[#9A5B13] text-[#9A5B13]"
                    aria-hidden="true"
                  />
                ))}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#121417] tabular-nums">
                {t.clientTestimonials.aggregateLabel}
              </span>
            </div>

            <div
              role="tablist"
              aria-label={t.clientTestimonials.filterAria}
              className="flex sm:inline-flex items-center gap-1 p-1 bg-[#EBEAE4] rounded-lg overflow-x-auto w-full sm:w-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {FILTER_ORDER.map((filterId) => {
                const isActive = activeFilter === filterId;
                return (
                  <button
                    key={filterId}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectFilter(filterId)}
                    className={`relative px-3 py-2 min-h-[40px] sm:min-h-[38px] text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isActive
                        ? 'text-[#121417]'
                        : 'text-[#525866] hover:text-[#121417]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="client-testimonials-filter-pill"
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-0 bg-white rounded-md shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{getTabLabel(filterId)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Carousel Frame */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={t.clientTestimonials.headline}
          onMouseEnter={() => setIsPausedByInteraction(true)}
          onMouseLeave={() => setIsPausedByInteraction(false)}
          onFocusCapture={() => setIsPausedByInteraction(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPausedByInteraction(false);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              if (isRtl) handlePrev();
              else handleNext();
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              if (isRtl) handleNext();
              else handlePrev();
            }
          }}
          className="bg-white border border-[#E3E2DC] rounded-xl overflow-hidden"
        >
          {/* Top Progress Bar (transform-only GPU animation) */}
          <div className="h-[2px] w-full bg-[#EBEAE4] overflow-hidden" aria-hidden="true">
            {isPlaying ? (
              <motion.div
                key={`${currentStory.id}-${activeFilter}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: AUTO_ADVANCE_MS / 1000, ease: 'linear' }}
                style={{ transformOrigin: isRtl ? 'right center' : 'left center' }}
                className="h-full w-full bg-[#9A5B13]"
              />
            ) : (
              <div
                style={{
                  transform: `scaleX(${
                    filteredStories.length > 0
                      ? (safeIndex + 1) / filteredStories.length
                      : 1
                  })`,
                  transformOrigin: isRtl ? 'right center' : 'left center',
                }}
                className="h-full w-full bg-[#9A5B13]/65 transition-transform duration-200"
              />
            )}
          </div>

          {/* Active Slide Content */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={`${activeFilter}-${currentStory.id}`}
              initial={{ opacity: 0, x: slideOffsetX }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -slideOffsetX }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-live="polite"
              className="grid grid-cols-1 lg:grid-cols-12"
            >
              {/* Left Narrative Column */}
              <div className="lg:col-span-8 p-4 sm:p-8 lg:p-10 flex flex-col justify-between">
                <div>
                  {/* Unboxed Metadata Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866]">
                      <span
                        className="inline-flex items-center gap-0.5"
                        aria-label={`${currentStory.rating} out of 5 stars`}
                      >
                        {Array.from({ length: currentStory.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-4 h-4 fill-[#9A5B13] text-[#9A5B13]"
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <span className="font-mono font-semibold text-[#121417] tabular-nums">
                        {currentStory.rating.toFixed(1)} / 5
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#9A5B13]">
                        {currentStory.divisionLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{currentStory.verifiedDate}</span>
                    </div>

                    <div className="font-mono text-xs font-medium text-[#525866] tabular-nums">
                      {formatCounterNumber(safeIndex + 1)} /{' '}
                      {formatCounterNumber(filteredStories.length)}
                    </div>
                  </div>

                  {/* Quote Headline & Narrative */}
                  <div className="space-y-4">
                    <Quote
                      className="w-7 h-7 text-[#9A5B13]/40"
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#121417] text-balance leading-snug">
                      {currentStory.headline}
                    </h3>
                    <blockquote className="text-sm sm:text-base text-[#373D47] leading-relaxed max-w-3xl">
                      “{currentStory.quote}”
                    </blockquote>
                  </div>
                </div>

                {/* Author Attribution */}
                <footer className="mt-8 pt-5 border-t border-[#E3E2DC] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      aria-hidden="true"
                      className="w-11 h-11 rounded-full bg-[#121417] text-[#F5EFE6] font-display font-semibold text-sm flex items-center justify-center shrink-0 tracking-wide"
                    >
                      {getInitials(currentStory.clientName)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#121417] truncate">
                        {currentStory.clientName}
                      </div>
                      <div className="text-xs text-[#525866] leading-snug">
                        <span>{currentStory.clientRole}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-medium text-[#121417]">
                          {currentStory.organization}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{currentStory.location}</span>
                      </div>
                    </div>
                  </div>
                </footer>
              </div>

              {/* Right Outcome Summary Column */}
              <div className="lg:col-span-4 bg-[#FCFBF8] border-t lg:border-t-0 lg:border-s border-[#E3E2DC] p-4 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6">
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.clientTestimonials.verifiedOutcomeLabel}</span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs text-[#525866]">
                      {t.clientTestimonials.impactLabel}
                    </div>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#121417] tracking-tight tabular-nums leading-snug">
                      {currentStory.impactMetric}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E3E2DC] space-y-1.5">
                    <div className="text-xs text-[#525866]">
                      {t.clientTestimonials.timelineLabel}
                    </div>
                    <div className="text-sm font-medium text-[#121417] tabular-nums">
                      {currentStory.timeframe}
                    </div>
                  </div>
                </div>

                {onInquireDivision && (
                  <button
                    type="button"
                    onClick={() => onInquireDivision(currentStory.division)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] bg-[#121417] text-white hover:bg-[#9A5B13] text-xs sm:text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
                  >
                    <span className="truncate">
                      {t.clientTestimonials.consultCtaPrefix} {currentStory.divisionLabel}
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </motion.article>
          </AnimatePresence>

          {/* Carousel Controls Bar */}
          <div className="border-t border-[#E3E2DC] bg-[#FCFBF8] px-4 sm:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Story Selector Indicators */}
            <div className="flex items-center gap-2 overflow-x-auto max-w-full py-1">
              {filteredStories.map((story, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => handleSelectIndex(idx)}
                    aria-label={`${t.clientTestimonials.storySelectAriaPrefix} ${idx + 1}: ${story.clientName}, ${story.organization}`}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`group flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-md text-xs transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isSelected
                        ? 'bg-white text-[#121417] font-semibold border border-[#E3E2DC]'
                        : 'text-[#525866] hover:text-[#121417] border border-transparent'
                    }`}
                  >
                    <span className="font-mono tabular-nums text-[11px] text-[#9A5B13]">
                      {formatCounterNumber(idx + 1)}
                    </span>
                    <span className="hidden md:inline max-w-[130px] truncate">
                      {story.organization}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Playback & Prev/Next Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {filteredStories.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsAutoPlayEnabled((prev) => !prev)}
                    aria-label={
                      isAutoPlayEnabled
                        ? t.clientTestimonials.pauseAria
                        : t.clientTestimonials.playAria
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E3E2DC] bg-white hover:border-[#9A5B13]/60 text-xs font-medium text-[#525866] hover:text-[#121417] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    {isAutoPlayEnabled ? (
                      <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {isAutoPlayEnabled
                        ? t.clientTestimonials.autoAdvanceLabel
                        : t.clientTestimonials.pausedLabel}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label={t.clientTestimonials.prevAria}
                      className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#E3E2DC] bg-white hover:border-[#9A5B13]/60 text-[#121417] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      {isRtl ? (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label={t.clientTestimonials.nextAria}
                      className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#E3E2DC] bg-white hover:border-[#9A5B13]/60 text-[#121417] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      {isRtl ? (
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
