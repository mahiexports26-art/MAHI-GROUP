import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Maximize2,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CatalogItem } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { ResilientImage } from './ResilientImage';

interface CatalogItemImageMagnifierProps {
  item: CatalogItem;
  onOpenFullscreen: () => void;
}

interface MagnifierCopy {
  idleHint: string;
  zoomedHint: string;
  loupeHint: string;
  loupeLabel: string;
  loupeActiveAria: string;
  loupeInactiveAria: string;
  zoomInAria: string;
  zoomOutAria: string;
  resetAria: string;
  resetLabel: string;
  stageAria: string;
}

const COPY_BY_LANGUAGE: Record<'en' | 'hi' | 'ar', MagnifierCopy> = {
  en: {
    idleHint: 'Click to magnify · Pinch to zoom',
    zoomedHint: 'Drag to pan · Click to cycle zoom',
    loupeHint: 'Move cursor to inspect · Click to zoom',
    loupeLabel: 'Loupe',
    loupeActiveAria: 'Disable precision loupe magnifier',
    loupeInactiveAria: 'Enable precision loupe magnifier',
    zoomInAria: 'Zoom in image',
    zoomOutAria: 'Zoom out image',
    resetAria: 'Reset image zoom to 1x',
    resetLabel: 'Reset',
    stageAria: 'Interactive zoomable image. Click or press Enter to magnify, drag or use arrow keys to pan, pinch to zoom.',
  },
  hi: {
    idleHint: 'बड़ा करने के लिए क्लिक करें · ज़ूम के लिए पिंच करें',
    zoomedHint: 'पैन करने के लिए ड्रैग करें · ज़ूम बदलने हेतु क्लिक करें',
    loupeHint: 'विवरण देखने के लिए कर्सर घुमाएँ · ज़ूम हेतु क्लिक करें',
    loupeLabel: 'लूप',
    loupeActiveAria: 'लूप मैग्निफ़ायर बंद करें',
    loupeInactiveAria: 'लूप मैग्निफ़ायर चालू करें',
    zoomInAria: 'छवि ज़ूम इन करें',
    zoomOutAria: 'छवि ज़ूम आउट करें',
    resetAria: 'छवि ज़ूम रीसेट करें',
    resetLabel: 'रीसेट',
    stageAria: 'इंटरैक्टिव ज़ूम छवि। बड़ा करने के लिए क्लिक या Enter दबाएँ, पैन करने के लिए ड्रैग करें, ज़ूम करने के लिए पिंच करें।',
  },
  ar: {
    idleHint: 'انقر للتكبير · قرّب بإصبعين للزوم',
    zoomedHint: 'اسحب للتحريك · انقر لتغيير مستوى التكبير',
    loupeHint: 'حرّك المؤشر للفحص · انقر للتكبير',
    loupeLabel: 'عدسة',
    loupeActiveAria: 'إيقاف العدسة المكبرة',
    loupeInactiveAria: 'تفعيل العدسة المكبرة',
    zoomInAria: 'تكبير الصورة',
    zoomOutAria: 'تصغير الصورة',
    resetAria: 'إعادة ضبط التكبير',
    resetLabel: 'إعادة',
    stageAria: 'صورة تفاعلية قابلة للتكبير. انقر أو اضغط Enter للتكبير، اسحب للتحريك، وقرّب بإصبعين للزوم.',
  },
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const CLICK_ZOOM_STEPS = [1, 2, 3.2] as const;
const BUTTON_ZOOM_STEP = 0.5;
const LOUPE_ZOOM = 2.6;
const LOUPE_SIZE_PX = 148;

interface PointerPoint {
  x: number;
  y: number;
}

export function CatalogItemImageMagnifier({
  item,
  onOpenFullscreen,
}: CatalogItemImageMagnifierProps) {
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY_BY_LANGUAGE[language] ?? COPY_BY_LANGUAGE.en;
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);
  const [loupeEnabled, setLoupeEnabled] = useState(false);
  const [loupePos, setLoupePos] = useState<{
    x: number;
    y: number;
    pctX: number;
    pctY: number;
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const pointersRef = useRef<Map<number, PointerPoint>>(new Map());
  const pinchStateRef = useRef<{
    initialDistance: number;
    initialZoom: number;
    initialPan: { x: number; y: number };
    initialMidX: number;
    initialMidY: number;
  } | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const movedDuringGestureRef = useRef(false);
  const lastTouchTapRef = useRef<number>(0);

  const clampPan = useCallback((nextX: number, nextY: number, targetZoom: number) => {
    if (targetZoom <= 1.001) return { x: 0, y: 0 };
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const maxX = ((targetZoom - 1) * el.clientWidth) / 2;
    const maxY = ((targetZoom - 1) * el.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  }, []);

  /**
   * Zoom smoothly toward a specific client coordinate (focal point stays locked under cursor/fingers).
   */
  const zoomToPoint = useCallback(
    (targetZoomRaw: number, clientX?: number, clientY?: number) => {
      const targetZoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Number(targetZoomRaw.toFixed(2)))
      );
      const prevZoom = zoomRef.current;
      const prevPan = panRef.current;

      if (targetZoom <= 1.001) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }

      const el = stageRef.current;
      if (!el || clientX === undefined || clientY === undefined) {
        const ratio = targetZoom / prevZoom;
        setZoom(targetZoom);
        setPan(clampPan(prevPan.x * ratio, prevPan.y * ratio, targetZoom));
        return;
      }

      const rect = el.getBoundingClientRect();
      const offsetX = clientX - (rect.left + rect.width / 2);
      const offsetY = clientY - (rect.top + rect.height / 2);

      const scaleFactor = targetZoom / prevZoom;
      const nextX = offsetX - (offsetX - prevPan.x) * scaleFactor;
      const nextY = offsetY - (offsetY - prevPan.y) * scaleFactor;

      setZoom(targetZoom);
      setPan(clampPan(nextX, nextY, targetZoom));
    },
    [clampPan]
  );

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsInteracting(false);
    pinchStateRef.current = null;
    dragStateRef.current = null;
  }, []);

  // Reset zoom/loupe whenever the inspected catalog item changes
  useEffect(() => {
    resetZoom();
    setLoupeEnabled(false);
    setLoupePos(null);
  }, [item.id, resetZoom]);

  // Re-clamp pan if container resizes while zoomed
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (zoomRef.current > 1) {
        setPan((prev) => clampPan(prev.x, prev.y, zoomRef.current));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [clampPan]);

  // Non-passive wheel listener for smooth trackpad pinch (ctrlKey) & wheel zoom when already zoomed
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleNativeWheel = (event: WheelEvent) => {
      const isTrackpadPinch = event.ctrlKey || event.metaKey;
      const shouldIntercept = isTrackpadPinch || zoomRef.current > 1;
      if (!shouldIntercept) return;

      event.preventDefault();
      event.stopPropagation();

      const sensitivity = isTrackpadPinch ? -0.014 : -0.0028;
      const delta = event.deltaY * sensitivity;
      const nextZoom = zoomRef.current * Math.exp(delta);
      zoomToPoint(nextZoom, event.clientX, event.clientY);
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleNativeWheel);
  }, [zoomToPoint]);

  const cycleClickZoom = useCallback(
    (clientX?: number, clientY?: number) => {
      const current = zoomRef.current;
      let nextStep: number = CLICK_ZOOM_STEPS[0];
      if (current < 1.5) {
        nextStep = CLICK_ZOOM_STEPS[1];
      } else if (current < 2.8) {
        nextStep = CLICK_ZOOM_STEPS[2];
      } else {
        nextStep = CLICK_ZOOM_STEPS[0];
      }
      if (nextStep > 1) {
        setLoupePos(null);
      }
      zoomToPoint(nextStep, clientX, clientY);
    },
    [zoomToPoint]
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;

    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    // Two-finger pinch gesture starts immediately
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      pinchStateRef.current = {
        initialDistance: Math.max(10, dist),
        initialZoom: zoomRef.current,
        initialPan: { ...panRef.current },
        initialMidX: midX,
        initialMidY: midY,
      };
      dragStateRef.current = null;
      movedDuringGestureRef.current = true;
      setIsInteracting(true);
      setLoupePos(null);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
      return;
    }

    // Single-pointer drag when already magnified
    if (pointersRef.current.size === 1) {
      movedDuringGestureRef.current = false;
      if (zoomRef.current > 1) {
        dragStateRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          originX: panRef.current.x,
          originY: panRef.current.y,
        };
        setIsInteracting(true);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors
        }
      }
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    // Active two-finger pinch-to-zoom + simultaneous two-finger pan
    if (pointersRef.current.size >= 2 && pinchStateRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      const pinch = pinchStateRef.current;
      const rawZoom = pinch.initialZoom * (dist / pinch.initialDistance);
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(rawZoom.toFixed(2))));

      const el = stageRef.current;
      if (el && nextZoom > 1) {
        const rect = el.getBoundingClientRect();
        const anchorX = pinch.initialMidX - (rect.left + rect.width / 2);
        const anchorY = pinch.initialMidY - (rect.top + rect.height / 2);
        const scaleRatio = nextZoom / pinch.initialZoom;
        const panShiftX = midX - pinch.initialMidX;
        const panShiftY = midY - pinch.initialMidY;

        const nextX = anchorX - (anchorX - pinch.initialPan.x) * scaleRatio + panShiftX;
        const nextY = anchorY - (anchorY - pinch.initialPan.y) * scaleRatio + panShiftY;
        setZoom(nextZoom);
        setPan(clampPan(nextX, nextY, nextZoom));
      } else {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
      return;
    }

    // Active single-pointer drag panning
    const drag = dragStateRef.current;
    if (drag && drag.pointerId === event.pointerId && zoomRef.current > 1) {
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 6) {
        movedDuringGestureRef.current = true;
      }
      setPan(clampPan(drag.originX + dx, drag.originY + dy, zoomRef.current));
      return;
    }

    // Hover precision loupe position (mouse only, when at 1x)
    if (loupeEnabled && zoomRef.current <= 1 && event.pointerType === 'mouse') {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const relX = event.clientX - rect.left;
      const relY = event.clientY - rect.top;
      if (relX >= 0 && relY >= 0 && relX <= rect.width && relY <= rect.height) {
        setLoupePos({
          x: relX,
          y: relY,
          pctX: (relX / rect.width) * 100,
          pctY: (relY / rect.height) * 100,
        });
      }
    }
  };

  const handlePointerUpOrCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release errors
      }
    }

    // If lifting from a 2-finger pinch down to 1 finger, transition smoothly to pan
    if (pinchStateRef.current && pointersRef.current.size < 2) {
      pinchStateRef.current = null;
      if (pointersRef.current.size === 1 && zoomRef.current > 1) {
        const [remainingId, remainingPt] = Array.from(pointersRef.current.entries())[0];
        dragStateRef.current = {
          pointerId: remainingId,
          startX: remainingPt.x,
          startY: remainingPt.y,
          originX: panRef.current.x,
          originY: panRef.current.y,
        };
        return;
      }
    }

    if (dragStateRef.current?.pointerId === event.pointerId) {
      dragStateRef.current = null;
    }

    if (pointersRef.current.size === 0) {
      setIsInteracting(false);
    }

    // Quick touch double-tap toggle (also works alongside single click)
    if (event.pointerType === 'touch' && !movedDuringGestureRef.current && event.type === 'pointerup') {
      const now = Date.now();
      if (now - lastTouchTapRef.current < 280) {
        lastTouchTapRef.current = 0;
        movedDuringGestureRef.current = true;
        cycleClickZoom(event.clientX, event.clientY);
      } else {
        lastTouchTapRef.current = now;
      }
    }
  };

  const handleStageClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    if (movedDuringGestureRef.current) {
      movedDuringGestureRef.current = false;
      return;
    }
    cycleClickZoom(event.clientX, event.clientY);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      cycleClickZoom();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomToPoint(zoomRef.current + BUTTON_ZOOM_STEP);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomToPoint(zoomRef.current - BUTTON_ZOOM_STEP);
    } else if (event.key === '0') {
      event.preventDefault();
      resetZoom();
    } else if (zoomRef.current > 1) {
      const step = 44;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setPan((prev) => clampPan(prev.x + step, prev.y, zoomRef.current));
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setPan((prev) => clampPan(prev.x - step, prev.y, zoomRef.current));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setPan((prev) => clampPan(prev.x, prev.y + step, zoomRef.current));
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setPan((prev) => clampPan(prev.x, prev.y - step, zoomRef.current));
      }
    }
  };

  const isZoomed = zoom > 1.01;
  const cursorClass = isZoomed
    ? isInteracting
      ? 'cursor-grabbing'
      : 'cursor-grab'
    : loupeEnabled
      ? 'cursor-crosshair'
      : 'cursor-zoom-in';

  const statusHint = isZoomed
    ? copy.zoomedHint
    : loupeEnabled
      ? copy.loupeHint
      : copy.idleHint;

  return (
    <div
      ref={stageRef}
      dir={dir}
      role="application"
      tabIndex={0}
      aria-label={`${item.title}. ${copy.stageAria}`}
      onClick={handleStageClick}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onPointerLeave={() => setLoupePos(null)}
      className={`group relative w-full aspect-[16/9] bg-[#0F1217] overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] ${cursorClass} ${
        isZoomed ? 'touch-none' : 'touch-pan-y'
      }`}
    >
      {/* Zoomable & Pannable Image Layer */}
      <div
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transition:
            isInteracting || prefersReducedMotion
              ? 'none'
              : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="w-full h-full will-change-transform origin-center"
      >
        <ResilientImage
          src={item.image}
          alt={item.imageAlt}
          division={item.division}
          fallbackLabel={item.title}
          className="w-full h-full object-cover pointer-events-none"
        />
      </div>

      {/* Subtle Bottom Edge Scrim for Control Legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/25 to-transparent"
      />

      {/* Precision Hover Loupe Lens (Desktop, when enabled at 1x) */}
      {loupeEnabled && !isZoomed && loupePos && (
        <div
          aria-hidden="true"
          style={{
            width: `${LOUPE_SIZE_PX}px`,
            height: `${LOUPE_SIZE_PX}px`,
            left: `${loupePos.x - LOUPE_SIZE_PX / 2}px`,
            top: `${loupePos.y - LOUPE_SIZE_PX / 2}px`,
            backgroundImage: `url("${item.image}")`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${(stageRef.current?.clientWidth ?? 640) * LOUPE_ZOOM}px ${(stageRef.current?.clientHeight ?? 360) * LOUPE_ZOOM}px`,
            backgroundPosition: `${LOUPE_SIZE_PX / 2 - loupePos.x * LOUPE_ZOOM}px ${LOUPE_SIZE_PX / 2 - loupePos.y * LOUPE_ZOOM}px`,
          }}
          className="pointer-events-none hidden sm:block absolute z-20 rounded-full border-2 border-[#D69E56] shadow-[0_14px_34px_rgba(0,0,0,0.65)] ring-1 ring-white/40 bg-[#0B0D10]"
        >
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full border border-[#F2B766]/80" />
          </span>
          <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-black/75 font-mono text-[9px] font-bold text-[#F2B766] tabular-nums">
            {LOUPE_ZOOM.toFixed(1)}×
          </span>
        </div>
      )}

      {/* Top-End Compact Zoom & Loupe Controls */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="dark-keep-bg dark-keep-text absolute top-2.5 end-2.5 z-30 inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#121417]/88 backdrop-blur-sm border border-white/15 shadow-lg text-[#F7F7F4]"
      >
        <button
          type="button"
          onClick={() => zoomToPoint(zoom - BUTTON_ZOOM_STEP)}
          disabled={zoom <= MIN_ZOOM}
          aria-label={copy.zoomOutAria}
          title={copy.zoomOutAria}
          className="w-8 h-8 inline-flex items-center justify-center rounded hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D69E56]"
        >
          <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <span
          aria-live="polite"
          className="min-w-[40px] px-1 text-center font-mono text-[11px] font-semibold tabular-nums text-[#F2B766]"
        >
          {zoom.toFixed(1)}×
        </span>

        <button
          type="button"
          onClick={() => zoomToPoint(zoom + BUTTON_ZOOM_STEP)}
          disabled={zoom >= MAX_ZOOM}
          aria-label={copy.zoomInAria}
          title={copy.zoomInAria}
          className="w-8 h-8 inline-flex items-center justify-center rounded hover:bg-white/12 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D69E56]"
        >
          <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        {isZoomed && (
          <button
            type="button"
            onClick={resetZoom}
            aria-label={copy.resetAria}
            title={copy.resetAria}
            className="h-8 px-2 border-s border-white/15 inline-flex items-center gap-1 rounded-e text-[11px] font-medium text-[#E6E8EC] hover:text-[#F2B766] hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D69E56]"
          >
            <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="hidden min-[440px]:inline">{copy.resetLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (isZoomed) {
              resetZoom();
              setLoupeEnabled(true);
            } else {
              setLoupeEnabled((prev) => !prev);
              setLoupePos(null);
            }
          }}
          aria-pressed={loupeEnabled && !isZoomed}
          aria-label={loupeEnabled && !isZoomed ? copy.loupeActiveAria : copy.loupeInactiveAria}
          title={loupeEnabled && !isZoomed ? copy.loupeActiveAria : copy.loupeInactiveAria}
          className={`hidden sm:inline-flex h-8 px-2 border-s border-white/15 items-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D69E56] ${
            loupeEnabled && !isZoomed
              ? 'bg-[#D69E56] text-[#121417] rounded-e'
              : 'text-[#E6E8EC] hover:text-[#F2B766] hover:bg-white/10'
          }`}
        >
          <Search className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{copy.loupeLabel}</span>
        </button>
      </div>

      {/* Bottom-Start Quiet Interaction Hint */}
      <div className="pointer-events-none absolute bottom-2.5 start-3 z-20 max-w-[calc(100%-10rem)]">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] truncate">
          <ZoomIn className="w-3 h-3 text-[#F2B766] shrink-0" aria-hidden="true" />
          <span className="truncate">{statusHint}</span>
        </span>
      </div>

      {/* Bottom-End Fullscreen Lightbox Trigger */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenFullscreen();
        }}
        aria-label={`${item.title} — ${t.catalog.lightbox.openGalleryLabel}`}
        className="dark-keep-bg dark-keep-text absolute bottom-2.5 end-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-md bg-[#121417]/90 hover:bg-[#9A5B13] text-[#F7F7F4] text-xs font-medium border border-white/15 shadow-md transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
      >
        <Maximize2 className="w-3.5 h-3.5 text-[#D69E56] group-hover:text-white shrink-0" aria-hidden="true" />
        <span>{t.catalog.lightbox.viewFullscreen}</span>
      </button>
    </div>
  );
}
