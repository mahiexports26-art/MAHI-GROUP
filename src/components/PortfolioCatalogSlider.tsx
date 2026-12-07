import {
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CatalogItem } from '../data/enterpriseData';
import { CatalogCardTilt } from './CatalogCardTilt';

interface PortfolioCatalogSliderProps {
  items: CatalogItem[];
  resetKey: string;
  language: 'en' | 'hi' | 'ar';
  renderCard: (item: CatalogItem, cardKey: string, extraClassName?: string) => ReactNode;
}

/**
 * Responsive horizontal snap-scroll catalog slider with:
 * - Floating & toolbar Prev / Next controls
 * - Touch swipe + desktop mouse drag-to-slide
 * - Keyboard ArrowLeft / ArrowRight navigation
 * - Smart pagination (direct dot buttons when <= 12 items, or interactive scrubber slider for larger sets)
 * - Optional Auto-Slide toggle (pauses automatically on hover/focus/drag & respects prefers-reduced-motion)
 */
export function PortfolioCatalogSlider({
  items,
  resetKey,
  language,
  renderCard,
}: PortfolioCatalogSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const [isAutoSliding, setIsAutoSliding] = useState(false);
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);

  const total = items.length;
  const maxStartIndex = Math.max(0, total - visibleCount);

  // Determine how many cards fit per viewport breakpoint
  const updateVisibleCount = useCallback(() => {
    const w = window.innerWidth;
    if (w >= 1024) setVisibleCount(3);
    else if (w >= 768) setVisibleCount(2);
    else setVisibleCount(1);
  }, []);

  useEffect(() => {
    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, [updateVisibleCount]);

  // Reset scroll to first slide whenever filter / sort / search changes
  useEffect(() => {
    setActiveIndex(0);
    setIsAutoSliding(false);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [resetKey]);

  const getStepWidth = useCallback((): number => {
    const el = trackRef.current;
    if (!el) return 360;
    const firstSlide = el.firstElementChild as HTMLElement | null;
    if (!firstSlide) return el.clientWidth;
    const style = window.getComputedStyle(el);
    const gap = parseFloat(style.columnGap || style.gap || '24') || 24;
    return firstSlide.getBoundingClientRect().width + gap;
  }, []);

  const scrollToIndex = useCallback(
    (targetIdx: number, instant = false) => {
      const el = trackRef.current;
      if (!el) return;
      const clamped = Math.min(maxStartIndex, Math.max(0, targetIdx));
      const step = getStepWidth();
      el.scrollTo({
        left: clamped * step,
        behavior: instant || prefersReducedMotion ? 'auto' : 'smooth',
      });
      setActiveIndex(clamped);
    },
    [getStepWidth, maxStartIndex, prefersReducedMotion]
  );

  // Sync activeIndex while the user swipes or scrolls natively
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let rafId = 0;

    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const step = getStepWidth();
        if (step <= 0) return;
        const idx = Math.round(el.scrollLeft / step);
        setActiveIndex(Math.min(maxStartIndex, Math.max(0, idx)));
      });
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [getStepWidth, maxStartIndex]);

  // Optional auto-slide
  useEffect(() => {
    if (!isAutoSliding || isPausedByHover || isDragging || prefersReducedMotion || maxStartIndex === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = prev >= maxStartIndex ? 0 : prev + 1;
        const el = trackRef.current;
        if (el) {
          el.scrollTo({ left: next * getStepWidth(), behavior: 'smooth' });
        }
        return next;
      });
    }, 3800);
    return () => window.clearInterval(timer);
  }, [isAutoSliding, isPausedByHover, isDragging, prefersReducedMotion, maxStartIndex, getStepWidth]);

  // Desktop mouse drag-to-slide (does not steal clicks from buttons/links/checkboxes)
  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a, input, label, select')) return;
    const el = trackRef.current;
    if (!el) return;
    dragStateRef.current = {
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStateRef.current) return;
    const el = trackRef.current;
    if (!el) return;
    const delta = e.clientX - dragStateRef.current.startX;
    if (Math.abs(delta) > 6) {
      dragStateRef.current.moved = true;
    }
    el.scrollLeft = dragStateRef.current.startScrollLeft - delta;
  };

  const endMouseDrag = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStateRef.current = null;
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToIndex(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToIndex(activeIndex - 1);
    }
  };

  const canPrev = activeIndex > 0;
  const canNext = activeIndex < maxStartIndex;
  const showingStart = total === 0 ? 0 : activeIndex + 1;
  const showingEnd = Math.min(total, activeIndex + visibleCount);

  const copy =
    language === 'hi'
      ? {
          prev: 'पिछला आइटम',
          next: 'अगला आइटम',
          auto: 'ऑटो-स्लाइड',
          pause: 'रोकें',
          showing: (s: number, e: number, t: number) => `${s}–${e} / ${t} आइटम`,
          hint: 'स्लाइड करने के लिए स्वाइप करें या तीर दबाएँ',
        }
      : language === 'ar'
        ? {
            prev: 'السابق',
            next: 'التالي',
            auto: 'تمرير تلقائي',
            pause: 'إيقاف',
            showing: (s: number, e: number, t: number) => `${s}–${e} من ${t}`,
            hint: 'اسحب أو استخدم الأسهم للتنقل في الكتالوج',
          }
        : {
            prev: 'Previous items',
            next: 'Next items',
            auto: 'Auto-Slide',
            pause: 'Pause',
            showing: (s: number, e: number, t: number) => `Showing ${s}–${e} of ${t}`,
            hint: 'Drag, swipe, or use arrows to browse',
          };

  return (
    <div
      dir="ltr"
      onMouseEnter={() => setIsPausedByHover(true)}
      onMouseLeave={() => {
        setIsPausedByHover(false);
        endMouseDrag();
      }}
      onFocusCapture={() => setIsPausedByHover(true)}
      onBlurCapture={() => setIsPausedByHover(false)}
      onKeyDown={handleKeyDown}
      className="relative space-y-4"
    >
      {/* Slider Viewport + Floating Side Chevron Buttons */}
      <div className="relative group/slider">
        {maxStartIndex > 0 && (
          <>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={!canPrev}
              aria-label={copy.prev}
              className="hidden lg:inline-flex print:hidden items-center justify-center absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white dark:bg-[#1A1E25] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] shadow-lg hover:bg-[#121417] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] hover:border-[#121417] dark:hover:border-[#D69E56] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={!canNext}
              aria-label={copy.next}
              className="hidden lg:inline-flex print:hidden items-center justify-center absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white dark:bg-[#1A1E25] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] shadow-lg hover:bg-[#121417] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] hover:border-[#121417] dark:hover:border-[#D69E56] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}

        <div
          ref={trackRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Portfolio catalog slider"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={endMouseDrag}
          className={`print-catalog-grid flex items-stretch gap-5 sm:gap-6 overflow-x-auto pb-5 pt-3 px-1.5 -mx-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-lg ${
            isDragging
              ? 'cursor-grabbing select-none snap-none'
              : 'cursor-grab snap-x snap-mandatory'
          }`}
        >
          {items.map((item) => (
            <div
              key={`slide-${item.id}`}
              className="snap-start shrink-0 w-[86%] sm:w-[72%] md:w-[calc(50%-12px)] lg:w-[calc(33.3333%-16px)] flex hover:z-10 focus-within:z-10"
            >
              <CatalogCardTilt maxTiltDeg={3.2} hoverScale={1.018} hoverLiftPx={3}>
                {renderCard(
                  item,
                  `portfolio-slider-${item.id}`,
                  'w-full h-full group-hover/tilt:border-[#9A5B13]/65 dark:group-hover/tilt:border-[#D69E56]/65 transition-colors duration-200'
                )}
              </CatalogCardTilt>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Slider Navigation, Counter & Scrubber */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E3E2DC] dark:border-[#2A2E35] print:hidden">
        <div className="flex items-center gap-2.5 text-xs text-[#525866] dark:text-[#B4BCC8]">
          <span className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
            {copy.showing(showingStart, showingEnd, total)}
          </span>
          <span aria-hidden="true" className="hidden md:inline">
            ·
          </span>
          <span className="hidden md:inline text-[11px]">{copy.hint}</span>
        </div>

        {/* Interactive Scrubber or Dots */}
        {maxStartIndex > 0 && (
          <div className="flex items-center justify-center flex-1 max-w-xs mx-auto sm:mx-2 w-full">
            {maxStartIndex <= 10 ? (
              <div className="inline-flex items-center gap-1.5" role="group" aria-label="Slide pagination">
                {Array.from({ length: maxStartIndex + 1 }, (_, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => scrollToIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      aria-current={active ? 'true' : undefined}
                      className={`h-2 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        active
                          ? 'w-7 bg-[#9A5B13] dark:bg-[#D69E56]'
                          : 'w-2 bg-[#CFCBC1] dark:bg-[#3A404B] hover:bg-[#9A5B13]/60'
                      }`}
                    />
                  );
                })}
              </div>
            ) : (
              <input
                type="range"
                min={0}
                max={maxStartIndex}
                step={1}
                value={activeIndex}
                onChange={(e) => scrollToIndex(Number(e.target.value))}
                aria-label="Scroll catalog slider"
                className="w-full h-1.5 accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer"
              />
            )}
          </div>
        )}

        {/* Prev / Next + Auto-Slide Controls */}
        <div className="flex items-center justify-end gap-2 shrink-0">
          {!prefersReducedMotion && maxStartIndex > 0 && (
            <button
              type="button"
              onClick={() => setIsAutoSliding((prev) => !prev)}
              aria-pressed={isAutoSliding}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                isAutoSliding
                  ? 'bg-[#9A5B13] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#9A5B13] dark:border-[#D69E56]'
                  : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
              }`}
            >
              {isAutoSliding ? (
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{isAutoSliding ? copy.pause : copy.auto}</span>
            </button>
          )}

          {maxStartIndex > 0 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollToIndex(activeIndex - 1)}
                disabled={!canPrev}
                aria-label={copy.prev}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIndex + 1)}
                disabled={!canNext}
                aria-label={copy.next}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
