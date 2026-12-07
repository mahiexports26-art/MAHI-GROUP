import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CatalogItem } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useCurrency } from '../currency/CurrencyContext';
import { formatEstimateRange } from '../utils/currency';
import { ResilientImage } from './ResilientImage';

interface CatalogLightboxModalProps {
  items: CatalogItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onInspectSpecs: (item: CatalogItem) => void;
  onInquireItem: (item: CatalogItem) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

export function CatalogLightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
  onInspectSpecs,
  onInquireItem,
}: CatalogLightboxModalProps) {
  const { language, t } = useLanguage();
  const { currency } = useCurrency();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null,
  );
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    distance: number;
    zoom: number;
    pan: { x: number; y: number };
    midX: number;
    midY: number;
  } | null>(null);
  const didMoveRef = useRef(false);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const isOpen = activeIndex !== null && items.length > 0 && Boolean(items[activeIndex]);
  const currentItem = isOpen ? items[activeIndex] : null;

  const resetTransform = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    dragStartRef.current = null;
    pinchStartRef.current = null;
    pointersRef.current.clear();
  }, []);

  // Reset zoom & pan whenever active slide changes or modal opens/closes
  useEffect(() => {
    resetTransform();
  }, [activeIndex, isOpen, resetTransform]);

  // Lock page scroll while lightbox is active
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Scroll active thumbnail into view smoothly
  useEffect(() => {
    if (activeIndex === null) return;
    const activeThumb = thumbRefs.current[activeIndex];
    if (activeThumb) {
      activeThumb.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  }, [activeIndex, prefersReducedMotion]);

  const goPrev = useCallback(() => {
    if (activeIndex === null || items.length <= 1) return;
    const prevIdx = (activeIndex - 1 + items.length) % items.length;
    onChangeIndex(prevIdx);
  }, [activeIndex, items.length, onChangeIndex]);

  const goNext = useCallback(() => {
    if (activeIndex === null || items.length <= 1) return;
    const nextIdx = (activeIndex + 1) % items.length;
    onChangeIndex(nextIdx);
  }, [activeIndex, items.length, onChangeIndex]);

  const clampPan = useCallback((nextX: number, nextY: number, targetZoom: number) => {
    if (targetZoom <= 1) return { x: 0, y: 0 };
    const stageEl = stageRef.current;
    const maxW = stageEl ? stageEl.clientWidth * 0.42 * (targetZoom - 1) : 260;
    const maxH = stageEl ? stageEl.clientHeight * 0.42 * (targetZoom - 1) : 180;
    return {
      x: Math.max(-maxW, Math.min(maxW, nextX)),
      y: Math.max(-maxH, Math.min(maxH, nextY)),
    };
  }, []);

  const handleZoomChange = useCallback(
    (delta: number) => {
      setZoom((prev) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))));
        if (next <= 1) {
          setPan({ x: 0, y: 0 });
        } else {
          setPan((currPan) => clampPan(currPan.x, currPan.y, next));
        }
        return next;
      });
    },
    [clampPan],
  );

  // Keyboard navigation & zoom shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (isRtl) {
          goNext();
        } else {
          goPrev();
        }
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (isRtl) {
          goPrev();
        } else {
          goNext();
        }
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        handleZoomChange(ZOOM_STEP);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        handleZoomChange(-ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        resetTransform();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, isRtl, goPrev, goNext, handleZoomChange, resetTransform, onClose]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const distance = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      pinchStartRef.current = {
        distance,
        zoom,
        pan: { ...pan },
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      dragStartRef.current = null;
      didMoveRef.current = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures
      }
      return;
    }

    if (zoom <= 1) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture failures
    }
    didMoveRef.current = false;
    setIsDragging(true);
    dragStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    if (pointersRef.current.size >= 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const pinch = pinchStartRef.current;
      const nextZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Number((pinch.zoom * (dist / pinch.distance)).toFixed(2))),
      );
      if (nextZoom <= 1) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else {
        const shiftX = midX - pinch.midX;
        const shiftY = midY - pinch.midY;
        const scaleRatio = nextZoom / pinch.zoom;
        setZoom(nextZoom);
        setPan(
          clampPan(pinch.pan.x * scaleRatio + shiftX, pinch.pan.y * scaleRatio + shiftY, nextZoom),
        );
      }
      return;
    }

    if (!isDragging || !dragStartRef.current || zoom <= 1) return;
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didMoveRef.current = true;
    }
    setPan(clampPan(dragStartRef.current.originX + dx, dragStartRef.current.originY + dy, zoom));
  };

  const handlePointerUp = (event?: ReactPointerEvent<HTMLDivElement>) => {
    if (event) {
      pointersRef.current.delete(event.pointerId);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // Ignore release failures
        }
      }
    } else {
      pointersRef.current.clear();
    }

    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleStageClick = (clientX?: number, clientY?: number) => {
    if (didMoveRef.current) {
      didMoveRef.current = false;
      return;
    }
    const nextZoom = zoom < 1.5 ? 2 : zoom < 2.8 ? 3.2 : 1;
    if (nextZoom === 1) {
      resetTransform();
      return;
    }
    const stageEl = stageRef.current;
    if (stageEl && clientX !== undefined && clientY !== undefined) {
      const rect = stageEl.getBoundingClientRect();
      const offsetX = clientX - (rect.left + rect.width / 2);
      const offsetY = clientY - (rect.top + rect.height / 2);
      const ratio = nextZoom / zoom;
      const nextX = offsetX - (offsetX - pan.x) * ratio;
      const nextY = offsetY - (offsetY - pan.y) * ratio;
      setZoom(nextZoom);
      setPan(clampPan(nextX, nextY, nextZoom));
    } else {
      setZoom(nextZoom);
    }
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    const delta = event.deltaY < 0 ? 0.25 : -0.25;
    handleZoomChange(delta);
  };

  return (
    <AnimatePresence>
      {isOpen && currentItem && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${currentItem.title} — ${t.catalog.lightbox.openGalleryLabel}`}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex flex-col bg-[#0B0D10]/96 backdrop-blur-md text-[#F7F7F4] dark-keep-bg dark-keep-text select-none print:hidden"
          onClick={onClose}
        >
          {/* Top Toolbar */}
          <header
            className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#121417]/90 dark-keep-bg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-xs min-w-0">
              <span className="font-mono text-[#D69E56] font-semibold tabular-nums shrink-0">
                {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
              </span>
              <span className="text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="text-[#D69E56] font-medium truncate">
                {currentItem.divisionLabel}
              </span>
              <span className="hidden sm:inline text-white/30" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline font-mono text-[#B0B6C2] tabular-nums">
                {currentItem.referenceCode}
              </span>
            </div>

            {/* Zoom & Close Controls */}
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center gap-1 bg-white/5 border border-white/10 rounded-md p-1">
                <button
                  type="button"
                  onClick={() => handleZoomChange(-ZOOM_STEP)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label={t.catalog.lightbox.zoomOut}
                  title={t.catalog.lightbox.zoomOut}
                  className="w-8 h-8 inline-flex items-center justify-center rounded text-[#E2E4E9] hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-2 font-mono text-xs font-semibold tabular-nums text-[#F7F7F4] min-w-[48px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleZoomChange(ZOOM_STEP)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label={t.catalog.lightbox.zoomIn}
                  title={t.catalog.lightbox.zoomIn}
                  className="w-8 h-8 inline-flex items-center justify-center rounded text-[#E2E4E9] hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={resetTransform}
                  disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
                  aria-label={t.catalog.lightbox.resetZoom}
                  title={t.catalog.lightbox.resetZoom}
                  className="w-8 h-8 inline-flex items-center justify-center rounded text-[#E2E4E9] hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.catalog.lightbox.closeGallery}
                title={t.catalog.lightbox.closeGallery}
                className="w-10 h-10 inline-flex items-center justify-center rounded-md bg-white/5 border border-white/10 text-white hover:bg-white/15 hover:border-[#D69E56]/60 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Main Interactive Viewport */}
          <div
            ref={stageRef}
            className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden px-4 sm:px-16 py-4"
            onClick={onClose}
            onWheel={handleWheel}
          >
            {/* Prev Button */}
            {items.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label={t.catalog.lightbox.previousItem}
                className="absolute start-3 sm:start-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#16191D]/90 border border-white/15 text-white hover:border-[#D69E56] hover:text-[#D69E56] inline-flex items-center justify-center shadow-lg transition-colors cursor-pointer dark-keep-bg"
              >
                {isRtl ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
              </button>
            )}

            {/* Next Button */}
            {items.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label={t.catalog.lightbox.nextItem}
                className="absolute end-3 sm:end-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#16191D]/90 border border-white/15 text-white hover:border-[#D69E56] hover:text-[#D69E56] inline-flex items-center justify-center shadow-lg transition-colors cursor-pointer dark-keep-bg"
              >
                {isRtl ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
              </button>
            )}

            {/* Zoomable / Pannable Image Frame */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentItem.id}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleStageClick(e.clientX, e.clientY);
                }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`relative max-w-5xl max-h-full w-full h-full flex items-center justify-center touch-none ${
                  zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
                }`}
              >
                <div
                  style={{
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                    transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className="relative max-w-full max-h-full rounded-lg overflow-hidden border border-white/15 bg-[#16191D] shadow-2xl dark-keep-bg"
                >
                  <ResilientImage
                    src={currentItem.image}
                    alt={currentItem.imageAlt}
                    division={currentItem.division}
                    fallbackLabel={currentItem.title}
                    className="max-h-[58vh] sm:max-h-[64vh] w-auto max-w-full object-contain pointer-events-none select-none"
                  />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Subtle Zoom Hint Pill */}
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 border border-white/10 text-[11px] text-[#C8CDD6]">
              <Maximize2 className="w-3 h-3 text-[#D69E56]" aria-hidden="true" />
              <span>{t.catalog.lightbox.panHint}</span>
            </div>
          </div>

          {/* Footer Info & Thumbnails */}
          <footer
            className="border-t border-white/10 bg-[#121417]/95 px-4 sm:px-6 py-4 space-y-3.5 dark-keep-bg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#B0B6C2] mb-0.5">
                  <span className="font-semibold text-[#D69E56]">{currentItem.locationOrScope}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{currentItem.priceOrRate}</span>
                  {currentItem.estimateRangeInr && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono font-semibold text-[#F2B766] tabular-nums">
                        {formatEstimateRange(currentItem.estimateRangeInr, currency)}
                      </span>
                    </>
                  )}
                  {currentItem.rentalEstimateInr && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr" className="font-mono font-semibold text-[#5BD68D] tabular-nums">
                        {formatEstimateRange(currentItem.rentalEstimateInr, currency)}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{currentItem.availability}</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-white truncate">
                  {currentItem.title}
                </h3>
                <p className="text-xs text-[#B0B6C2] truncate">{currentItem.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const target = currentItem;
                    onClose();
                    onInspectSpecs(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-medium text-[#E2E4E9] bg-white/5 border border-white/15 hover:border-[#D69E56] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-[#D69E56]" />
                  <span>{t.catalog.inspectSpecs}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = currentItem;
                    onClose();
                    onInquireItem(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold text-[#121417] bg-[#D69E56] hover:bg-[#E5B06B] rounded-md transition-colors cursor-pointer whitespace-nowrap dark-keep-bg dark-keep-text"
                >
                  <span>{currentItem.actionLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Thumbnail Strip */}
            {items.length > 1 && (
              <div className="max-w-[1280px] mx-auto flex items-center gap-2 overflow-x-auto pb-1 pt-0.5">
                {items.map((thumb, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <button
                      key={thumb.id}
                      ref={(el) => {
                        thumbRefs.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => onChangeIndex(idx)}
                      aria-label={`${thumb.title} (${idx + 1})`}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`relative w-16 h-11 rounded overflow-hidden shrink-0 border transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-[#D69E56] ring-2 ring-[#D69E56]/55 opacity-100 scale-105'
                          : 'border-white/15 opacity-55 hover:opacity-90'
                      }`}
                    >
                      <ResilientImage
                        src={thumb.image}
                        alt={thumb.title}
                        division={thumb.division}
                        fallbackLabel={thumb.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
