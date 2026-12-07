import { PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CatalogItem } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  buildCameraAnglesForCar,
  CarCameraHotspot,
} from './Car360CameraModal';

interface CarDetail360ViewerProps {
  item: CatalogItem;
  onOpenTheater360?: () => void;
}

type SpinLighting = 'studio' | 'golden' | 'night';

const LIGHTING_FILTER: Record<SpinLighting, string> = {
  studio: 'contrast(1.04) saturate(1.05) brightness(1.0)',
  golden: 'contrast(1.06) saturate(1.18) sepia(0.14) brightness(1.03)',
  night: 'contrast(1.14) saturate(0.92) brightness(0.84)',
};

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function getHeadingLabel(deg: number, language: 'en' | 'hi' | 'ar'): string {
  const d = normalizeDeg(deg);
  const dirs =
    language === 'hi'
      ? ['सामने', 'सामने-दाएँ', 'दाएँ', 'पीछे-दाएँ', 'पीछे', 'पीछे-बाएँ', 'बाएँ', 'सामने-बाएँ']
      : language === 'ar'
        ? ['أمام', 'أمام يمين', 'يمين', 'خلف يمين', 'خلف', 'خلف يسار', 'يسار', 'أمام يسار']
        : ['Front', 'Front-Right', 'Right Side', 'Rear-Right', 'Rear', 'Rear-Left', 'Left Side', 'Front-Left'];
  const idx = Math.round(d / 45) % 8;
  return dirs[idx];
}

/**
 * Embedded interactive 360° panoramic vehicle showcase rendered directly inside
 * the Consultation/Portfolio car specification detail modal.
 * Supports smooth pointer drag-to-orbit, live 0°–359° scrubber slider, auto-spin,
 * multi-channel camera angle switcher, studio lighting grades, zoom, and projected
 * interactive inspection hotspots.
 */
export function CarDetail360Viewer({ item, onOpenTheater360 }: CarDetail360ViewerProps) {
  const { language } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const angles = useMemo(() => buildCameraAnglesForCar(item), [item]);

  const [angleIndex, setAngleIndex] = useState(0);
  const [yawDeg, setYawDeg] = useState<number>(angles[0]?.defaultYaw ?? 0);
  const [zoom, setZoom] = useState(1);
  const [isAutoSpinning, setIsAutoSpinning] = useState(!prefersReducedMotion);
  const [lighting, setLighting] = useState<SpinLighting>('studio');
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; startYaw: number } | null>(null);

  const activeAngle = angles[angleIndex] ?? angles[0];

  useEffect(() => {
    setAngleIndex(0);
    setYawDeg(angles[0]?.defaultYaw ?? 0);
    setZoom(1);
    setActiveHotspotId(null);
    setIsAutoSpinning(!prefersReducedMotion);
  }, [item.id, angles, prefersReducedMotion]);

  // Smooth auto-orbit around the active camera angle
  useEffect(() => {
    if (!isAutoSpinning || isDragging || prefersReducedMotion) return;
    let rafId = 0;
    let last = performance.now();
    const degPerSec = 16;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      setYawDeg((prev) => normalizeDeg(prev + degPerSec * dt));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoSpinning, isDragging, prefersReducedMotion]);

  const selectAngle = (idx: number) => {
    const safeIdx = ((idx % angles.length) + angles.length) % angles.length;
    setAngleIndex(safeIdx);
    setYawDeg(angles[safeIdx]?.defaultYaw ?? 0);
    setActiveHotspotId(null);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setIsAutoSpinning(false);
    dragStartRef.current = { x: e.clientX, startYaw: yawDeg };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const width = stageRef.current?.clientWidth || 640;
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaDeg = -(deltaX / width) * 210;
    setYawDeg(normalizeDeg(dragStartRef.current.startYaw + deltaDeg));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleReset = () => {
    setYawDeg(activeAngle.defaultYaw);
    setZoom(1);
    setLighting('studio');
    setActiveHotspotId(null);
  };

  // Seamless 3-panel mirrored horizontal sweep: shifts from 0% to -33.333% as yaw spans 0..360
  const shiftPct = (normalizeDeg(yawDeg) / 360) * 33.3333;

  const visibleHotspots = useMemo(() => {
    return activeAngle.hotspots
      .map((hs) => {
        let diff = normalizeDeg(hs.yawDeg) - normalizeDeg(yawDeg);
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        const xPct = 50 + (diff / 110) * 50;
        return { hs, xPct, inView: Math.abs(diff) <= 58 };
      })
      .filter((entry) => entry.inView);
  }, [activeAngle.hotspots, yawDeg]);

  const activeHotspot: CarCameraHotspot | null = useMemo(
    () => activeAngle.hotspots.find((h) => h.id === activeHotspotId) ?? null,
    [activeAngle.hotspots, activeHotspotId]
  );

  const heading = getHeadingLabel(yawDeg, language);
  const roundedYaw = Math.round(normalizeDeg(yawDeg));

  const copy =
    language === 'hi'
      ? {
          dragHint: '360° घुमाने के लिए ड्रैग करें या नीचे स्लाइडर चलाएँ',
          play: 'घुमाएँ',
          pause: 'रोकें',
          theater: 'फुल 360° थिएटर',
          reset: 'रीसेट',
          studio: 'स्टूडियो',
          golden: 'गोल्डन',
          night: 'नाइट',
          switchCam: 'इस कैमरे पर जाएँ',
        }
      : language === 'ar'
        ? {
            dragHint: 'اسحب للتدوير 360° أو حرّك شريط الزاوية بالأسفل',
            play: 'تدوير',
            pause: 'إيقاف',
            theater: 'عرض 360° كامل',
            reset: 'إعادة ضبط',
            studio: 'استوديو',
            golden: 'ذهبي',
            night: 'ليلي',
            switchCam: 'الانتقال للكاميرا',
          }
        : {
            dragHint: 'Drag horizontally or scrub slider to rotate 360°',
            play: 'Auto-Rotate',
            pause: 'Pause',
            theater: 'Full 360° Theater',
            reset: 'Reset',
            studio: 'Studio',
            golden: 'Golden',
            night: 'Night',
            switchCam: 'Switch camera',
          };

  return (
    <div dir="ltr" className="bg-[#0F1216] text-[#F7F7F4] border-b border-[#2A2E35] select-none">
      {/* Main Interactive 360° Panoramic Stage */}
      <div
        ref={stageRef}
        role="region"
        aria-label={`${item.title} interactive 360 degree vehicle view`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            setIsAutoSpinning(false);
            setYawDeg((prev) => normalizeDeg(prev + 12));
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setIsAutoSpinning(false);
            setYawDeg((prev) => normalizeDeg(prev - 12));
          } else if (e.key === ' ') {
            e.preventDefault();
            setIsAutoSpinning((prev) => !prev);
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden bg-[#0B0D10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D69E56] ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Seamless 3-panel mirrored turntable track */}
        <div
          className="absolute inset-y-0 left-0 flex h-full w-[300%] will-change-transform"
          style={{
            transform: `translate3d(-${shiftPct}%, 0, 0) scale(${zoom})`,
            transformOrigin: `${shiftPct + 16.6667}% 50%`,
            filter: LIGHTING_FILTER[lighting],
            transition: isDragging ? 'none' : 'filter 240ms ease',
          }}
        >
          <img
            src={activeAngle.image}
            alt={`${item.title} — ${activeAngle.title}`}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-1/3 h-full object-cover pointer-events-none"
          />
          <img
            src={activeAngle.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-1/3 h-full object-cover -scale-x-100 pointer-events-none"
          />
          <img
            src={activeAngle.image}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-1/3 h-full object-cover pointer-events-none"
          />
        </div>

        {/* Measured Contrast Scrims */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 via-black/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
        />

        {/* Top Telemetry Bar (clean unboxed text with separators) */}
        <div className="absolute top-3 inset-x-3 sm:inset-x-4 z-10 flex items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#121417]/80 border border-white/15 backdrop-blur-xs">
            <Compass className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
            <span className="font-mono font-bold text-[#F2C98A] tabular-nums">{roundedYaw}°</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="font-medium text-white">{heading}</span>
            <span aria-hidden="true" className="hidden sm:inline text-white/40">·</span>
            <span className="hidden sm:inline font-mono text-[#CBD1DB]">{activeAngle.code}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {onOpenTheater360 && (
              <button
                type="button"
                onClick={onOpenTheater360}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] rounded bg-[#121417]/85 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 hover:border-[#D69E56] text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
              >
                <Maximize2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{copy.theater}</span>
              </button>
            )}
          </div>
        </div>

        {/* Left / Right Camera Angle Arrows */}
        <button
          type="button"
          onClick={() => selectAngle(angleIndex - 1)}
          aria-label="Previous camera angle"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#121417]/75 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => selectAngle(angleIndex + 1)}
          aria-label="Next camera angle"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#121417]/75 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Projected Interactive Inspection Hotspots */}
        {visibleHotspots.map(({ hs, xPct }) => {
          const isSelected = activeHotspotId === hs.id;
          return (
            <button
              key={hs.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsAutoSpinning(false);
                setActiveHotspotId(isSelected ? null : hs.id);
              }}
              aria-label={`Inspect ${hs.label}`}
              aria-expanded={isSelected}
              style={{ left: `${xPct}%`, top: `${hs.yPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-mono font-bold transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isSelected
                  ? 'bg-[#D69E56] border-white text-[#121417] scale-115 shadow-lg'
                  : 'bg-[#121417]/85 border-[#D69E56] text-[#F2C98A] hover:scale-110'
              }`}
            >
              +
            </button>
          );
        })}

        {/* Active Hotspot Detail Overlay */}
        {activeHotspot && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-11 left-3 right-3 sm:left-4 sm:right-auto sm:max-w-sm z-20 rounded-md bg-[#121417]/95 border border-[#D69E56]/70 px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-[#F2C98A]">{activeHotspot.label}</div>
                <p className="mt-0.5 text-[11px] text-[#E2E5EA] leading-relaxed">
                  {activeHotspot.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveHotspotId(null)}
                aria-label="Dismiss hotspot note"
                className="text-[#A1A7B3] hover:text-white text-xs px-1 cursor-pointer"
              >
                ×
              </button>
            </div>
            {typeof activeHotspot.targetAngleIndex === 'number' && (
              <button
                type="button"
                onClick={() => selectAngle(activeHotspot.targetAngleIndex!)}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#D69E56] hover:text-white cursor-pointer"
              >
                <span>{copy.switchCam}</span>
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Bottom Caption & Drag Cue */}
        <div className="pointer-events-none absolute bottom-2.5 inset-x-3 sm:inset-x-4 z-10 flex items-end justify-between gap-3 text-[11px]">
          <div className="min-w-0">
            <div className="font-semibold text-white truncate">{activeAngle.title}</div>
            <div className="text-[#CBD1DB] truncate hidden sm:block">{activeAngle.caption}</div>
          </div>
          <span className="text-[#D6DBE3] text-[10px] shrink-0 hidden md:inline">
            {copy.dragHint}
          </span>
        </div>
      </div>

      {/* 360° Degree Scrubber & Inline Controls Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#14171C] space-y-3">
        {/* Interactive Degree Dial Slider */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsAutoSpinning((prev) => !prev)}
            aria-pressed={isAutoSpinning}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56] ${
              isAutoSpinning
                ? 'bg-[#D69E56] text-[#121417] border-[#D69E56]'
                : 'bg-[#1D2128] text-[#F7F7F4] border-[#2E3440] hover:border-[#D69E56]'
            }`}
          >
            {isAutoSpinning ? (
              <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
            )}
            <span>{isAutoSpinning ? copy.pause : copy.play}</span>
          </button>

          <div className="flex-1 flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10px] text-[#A1A7B3] tabular-nums shrink-0">0°</span>
            <input
              type="range"
              min={0}
              max={359}
              step={1}
              value={roundedYaw}
              aria-label="360 degree rotation angle"
              onChange={(e) => {
                setIsAutoSpinning(false);
                setYawDeg(Number(e.target.value));
              }}
              className="w-full h-1.5 accent-[#D69E56] cursor-pointer"
            />
            <span className="font-mono text-[10px] text-[#A1A7B3] tabular-nums shrink-0">360°</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              disabled={zoom <= 1}
              aria-label="Zoom out 360 view"
              className="w-7 h-7 rounded bg-[#1D2128] border border-[#2E3440] hover:border-[#D69E56] text-[#DCE0E8] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span className="w-9 text-center font-mono text-[10px] text-[#CBD1DB] tabular-nums">
              {zoom.toFixed(1)}×
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
              disabled={zoom >= 2.25}
              aria-label="Zoom in 360 view"
              className="w-7 h-7 rounded bg-[#1D2128] border border-[#2E3440] hover:border-[#D69E56] text-[#DCE0E8] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={copy.reset}
              title={copy.reset}
              className="w-7 h-7 rounded bg-[#1D2128] border border-[#2E3440] hover:border-[#D69E56] text-[#D69E56] inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Camera Angle Channels + Studio Lighting Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#242933]">
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
            {angles.map((angle, idx) => {
              const active = idx === angleIndex;
              return (
                <button
                  key={angle.id}
                  type="button"
                  onClick={() => selectAngle(idx)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#262016] border-[#D69E56] text-[#F2C98A] font-semibold'
                      : 'bg-[#1A1E24] border-[#2A2E35] text-[#C7CCD6] hover:text-white hover:border-[#D69E56]/60'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">{angle.code}</span>
                  <span>{angle.title.replace(/\s*360°.*/, '')}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-0.5 p-0.5 rounded bg-[#0F1216] border border-[#2A2E35] shrink-0">
            {(['studio', 'golden', 'night'] as SpinLighting[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setLighting(mode)}
                aria-pressed={lighting === mode}
                className={`px-2 py-1 rounded text-[10px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  lighting === mode
                    ? 'bg-[#272D37] text-[#F2C98A]'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                {copy[mode]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
