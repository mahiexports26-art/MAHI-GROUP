import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  Clock,
  Compass,
  Mail,
  MapPin,
  Phone,
  Plane,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  DIRECTOR_CONTACT,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  OFFICE_LOCATION,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

export type HubKey = 'bangalore' | 'dubai' | 'london';
export type MapFocus = 'all' | HubKey;

interface OperationsD3MapProps {
  activeFocus: MapFocus;
  onSelectFocus: (focus: MapFocus) => void;
}

interface HubPhoneEntry {
  display: string;
  href: string;
  deskType: 'primary' | 'secondary';
}

interface HubMeta {
  key: HubKey;
  code: string;
  countryIso: string;
  coords: [number, number]; // [lon, lat]
  coordLabel: string;
  address: string;
  timeZone: string;
  openHour: number;
  closeHour: number;
  phones: HubPhoneEntry[];
  email: string;
  zoomScale: number;
  labelOffset: [number, number];
}

const MAP_WIDTH = 960;
const MAP_HEIGHT = 440;

const HUB_LIST: HubMeta[] = [
  {
    key: 'bangalore',
    code: 'BLR · IND',
    countryIso: '356',
    coords: [77.5946, 12.9716],
    coordLabel: '12.97° N, 77.59° E',
    address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
    timeZone: 'Asia/Kolkata',
    openHour: 9.5,
    closeHour: 19,
    phones: [
      {
        display: DIRECTOR_CONTACT.phoneDisplay,
        href: DIRECTOR_CONTACT.phoneHref,
        deskType: 'primary',
      },
      {
        display: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
        href: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
        deskType: 'secondary',
      },
    ],
    email: EXPORTS_CONTACT.email,
    zoomScale: 3.1,
    labelOffset: [0, 22],
  },
  {
    key: 'dubai',
    code: 'DXB · UAE',
    countryIso: '784',
    coords: [55.3188, 25.2712],
    coordLabel: '25.27° N, 55.32° E',
    address: `${DUBAI_OFFICE_CONTACT.company}, ${DUBAI_OFFICE_CONTACT.poBox}, ${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.cityCountry}`,
    timeZone: 'Asia/Dubai',
    openHour: 9,
    closeHour: 18.5,
    phones: [
      {
        display: DUBAI_OFFICE_CONTACT.phoneDisplay,
        href: DUBAI_OFFICE_CONTACT.phoneHref,
        deskType: 'primary',
      },
    ],
    email: DUBAI_OFFICE_CONTACT.email,
    zoomScale: 3.4,
    labelOffset: [0, -18],
  },
  {
    key: 'london',
    code: 'LHR · UK',
    countryIso: '826',
    coords: [-0.1276, 51.5072],
    coordLabel: '51.51° N, 0.13° W',
    address: 'London Heathrow Air-Freight & Perishable Gateway, TW6, United Kingdom',
    timeZone: 'Europe/London',
    openHour: 8,
    closeHour: 17.5,
    phones: [
      {
        display: DIRECTOR_CONTACT.secondaryPhoneDisplay,
        href: DIRECTOR_CONTACT.secondaryPhoneHref,
        deskType: 'primary',
      },
      {
        display: DIRECTOR_CONTACT.phoneDisplay,
        href: DIRECTOR_CONTACT.phoneHref,
        deskType: 'secondary',
      },
    ],
    email: EXPORTS_CONTACT.email,
    zoomScale: 3.3,
    labelOffset: [0, -18],
  },
];

const CORRIDOR_LEGS: { id: string; from: HubKey; to: HubKey; primary: boolean }[] = [
  { id: 'blr-dxb', from: 'bangalore', to: 'dubai', primary: true },
  { id: 'dxb-lhr', from: 'dubai', to: 'london', primary: true },
  { id: 'blr-lhr', from: 'bangalore', to: 'london', primary: false },
];

function getOfficeStatusSnapshot(now: Date, timeZone: string, openHour: number, closeHour: number) {
  const localTime = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const decimalHour = hour + minute / 60;
  const isOpen = weekday !== 'Sun' && decimalHour >= openHour && decimalHour < closeHour;

  return { localTime, isOpen };
}

export function OperationsD3Map({ activeFocus, onSelectFocus }: OperationsD3MapProps) {
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const svgRef = useRef<SVGSVGElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [hoveredHub, setHoveredHub] = useState<HubKey | null>(null);
  const [popoverHubKey, setPopoverHubKey] = useState<HubKey | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const projection = useMemo(
    () =>
      d3
        .geoNaturalEarth1()
        .scale(175)
        .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 14]),
    [],
  );

  const pathGenerator = useMemo(() => d3.geoPath(projection), [projection]);

  const worldFeatures = useMemo(() => {
    const topology = countriesAtlas as unknown as Topology;
    const countriesObject = topology.objects.countries as GeometryCollection;
    const geo = feature(topology, countriesObject);
    return geo.features;
  }, []);

  const graticulePath = useMemo(() => {
    return pathGenerator(d3.geoGraticule10()) ?? '';
  }, [pathGenerator]);

  const spherePath = useMemo(() => {
    return pathGenerator({ type: 'Sphere' }) ?? '';
  }, [pathGenerator]);

  const projectedHubs = useMemo(() => {
    return HUB_LIST.map((hub) => {
      const point = projection(hub.coords) ?? [MAP_WIDTH / 2, MAP_HEIGHT / 2];
      return { ...hub, x: point[0], y: point[1] };
    });
  }, [projection]);

  const corridorPaths = useMemo(() => {
    const hubMap = new Map(projectedHubs.map((h) => [h.key, h]));
    return CORRIDOR_LEGS.map((leg) => {
      const a = hubMap.get(leg.from)!;
      const b = hubMap.get(leg.to)!;
      const interpolator = d3.geoInterpolate(a.coords, b.coords);
      const samples = d3.range(0, 41).map((step) => interpolator(step / 40));
      const d =
        pathGenerator({
          type: 'LineString',
          coordinates: samples,
        }) ?? '';
      const midLonLat = interpolator(0.5);
      const midPoint = projection(midLonLat) ?? [(a.x + b.x) / 2, (a.y + b.y) / 2];
      return { ...leg, d, midPoint };
    });
  }, [projectedHubs, pathGenerator, projection]);

  const getFocusTransform = useCallback(
    (focus: MapFocus) => {
      if (focus === 'all') {
        const london = projectedHubs.find((h) => h.key === 'london')!;
        const bangalore = projectedHubs.find((h) => h.key === 'bangalore')!;
        const centerX = (london.x + bangalore.x) / 2 - 12;
        const centerY = (london.y + bangalore.y) / 2 + 8;
        const scale = 2.05;
        return d3.zoomIdentity
          .translate(MAP_WIDTH / 2 - centerX * scale, MAP_HEIGHT / 2 - centerY * scale)
          .scale(scale);
      }

      const target = projectedHubs.find((h) => h.key === focus) ?? projectedHubs[0];
      const scale = target.zoomScale;
      // Offset marker toward lower-middle so the anchored popover has ample headroom above it
      const offsetX = MAP_WIDTH * 0.52;
      const offsetY = MAP_HEIGHT * 0.7;
      return d3.zoomIdentity
        .translate(offsetX - target.x * scale, offsetY - target.y * scale)
        .scale(scale);
    },
    [projectedHubs],
  );

  const [zoomScale, setZoomScale] = useState<number>(2.1);
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(() =>
    getFocusTransform(activeFocus),
  );
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
  });

  // Update local clock every 30s for live office open/after-hours status inside popover
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Observe stage container size to anchor the interactive popover accurately over any viewport width
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateSize());
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Initialize D3 Zoom & Pan
  useEffect(() => {
    const svgEl = svgRef.current;
    const layerEl = zoomLayerRef.current;
    if (!svgEl || !layerEl) return;

    const svgSelection = d3.select(svgEl);
    const layerSelection = d3.select(layerEl);

    const zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 5.5])
      .translateExtent([
        [-60, -40],
        [MAP_WIDTH + 60, MAP_HEIGHT + 40],
      ])
      .on('zoom', (event) => {
        layerSelection.attr('transform', event.transform.toString());
        setZoomScale(Number(event.transform.k.toFixed(2)));
        setZoomTransform(event.transform);
      });

    zoomBehaviorRef.current = zoomBehavior;
    svgSelection.call(zoomBehavior);
    svgSelection.on('dblclick.zoom', null);

    const initialTransform = getFocusTransform(activeFocus);
    svgSelection.call(zoomBehavior.transform, initialTransform);

    return () => {
      svgSelection.on('.zoom', null);
    };
    // Only bind D3 zoom once on mount; focus changes handled in dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync popover visibility when activeFocus changes externally (top tabs or bottom hub cards)
  const prevFocusRef = useRef<MapFocus>(activeFocus);
  useEffect(() => {
    if (activeFocus !== prevFocusRef.current) {
      prevFocusRef.current = activeFocus;
      setPopoverHubKey(activeFocus === 'all' ? null : activeFocus);
    }
  }, [activeFocus]);

  // Animate D3 camera transition whenever activeFocus changes
  useEffect(() => {
    const svgEl = svgRef.current;
    const zoomBehavior = zoomBehaviorRef.current;
    if (!svgEl || !zoomBehavior) return;

    const targetTransform = getFocusTransform(activeFocus);
    const duration = prefersReducedMotion ? 0 : 720;

    d3.select(svgEl)
      .transition()
      .duration(duration)
      .ease(d3.easeCubicInOut)
      .call(zoomBehavior.transform, targetTransform);
  }, [activeFocus, getFocusTransform, prefersReducedMotion]);

  // Close popover on Escape
  useEffect(() => {
    if (!popoverHubKey) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverHubKey(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [popoverHubKey]);

  const handleMarkerClick = (hubKey: HubKey) => {
    if (activeFocus !== hubKey) {
      prevFocusRef.current = hubKey;
      onSelectFocus(hubKey);
      setPopoverHubKey(hubKey);
    } else {
      setPopoverHubKey((prev) => (prev === hubKey ? null : hubKey));
    }
  };

  const handleManualZoom = (factor: number) => {
    const svgEl = svgRef.current;
    const zoomBehavior = zoomBehaviorRef.current;
    if (!svgEl || !zoomBehavior) return;

    d3.select(svgEl)
      .transition()
      .duration(prefersReducedMotion ? 0 : 280)
      .ease(d3.easeCubicOut)
      .call(zoomBehavior.scaleBy, factor);
  };

  const handleResetView = () => {
    setPopoverHubKey(null);
    onSelectFocus('all');
    const svgEl = svgRef.current;
    const zoomBehavior = zoomBehaviorRef.current;
    if (!svgEl || !zoomBehavior) return;

    const targetTransform = getFocusTransform('all');
    d3.select(svgEl)
      .transition()
      .duration(prefersReducedMotion ? 0 : 650)
      .ease(d3.easeCubicInOut)
      .call(zoomBehavior.transform, targetTransform);
  };

  const displayedHubKey: HubKey =
    hoveredHub ?? popoverHubKey ?? (activeFocus === 'all' ? 'bangalore' : activeFocus);
  const displayedHub = HUB_LIST.find((h) => h.key === displayedHubKey) ?? HUB_LIST[0];
  const displayedCopy = t.vegCerts.operationsMap.hubs[displayedHubKey];

  const activePopoverHub = popoverHubKey
    ? projectedHubs.find((h) => h.key === popoverHubKey) ?? null
    : null;

  // Map SVG coordinates to pixel coordinates inside stageRef container
  const popoverGeometry = useMemo(() => {
    if (!activePopoverHub || stageSize.width <= 0 || stageSize.height <= 0) {
      return null;
    }

    const fitScale = Math.min(stageSize.width / MAP_WIDTH, stageSize.height / MAP_HEIGHT);
    const svgOffsetX = (stageSize.width - MAP_WIDTH * fitScale) / 2;
    const svgOffsetY = (stageSize.height - MAP_HEIGHT * fitScale) / 2;

    const [tx, ty] = zoomTransform.apply([activePopoverHub.x, activePopoverHub.y]);
    const markerX = svgOffsetX + tx * fitScale;
    const markerY = svgOffsetY + ty * fitScale;

    const popoverWidth = Math.min(316, Math.max(248, stageSize.width - 24));
    const halfWidth = popoverWidth / 2;
    const clampedCenterX = Math.min(
      Math.max(markerX, halfWidth + 12),
      Math.max(halfWidth + 12, stageSize.width - halfWidth - 12),
    );

    const placeAbove = markerY > 245;
    const arrowOffset = Math.min(
      Math.max(markerX - (clampedCenterX - halfWidth), 20),
      popoverWidth - 20,
    );

    return {
      popoverWidth,
      left: clampedCenterX - halfWidth,
      placeAbove,
      top: placeAbove
        ? undefined
        : Math.min(Math.max(markerY + 16, 12), Math.max(12, stageSize.height - 255)),
      bottom: placeAbove
        ? Math.min(Math.max(stageSize.height - markerY + 16, 12), Math.max(12, stageSize.height - 275))
        : undefined,
      arrowOffset,
    };
  }, [activePopoverHub, stageSize, zoomTransform]);

  const activeIsoSet = new Set(
    activeFocus === 'all'
      ? HUB_LIST.map((h) => h.countryIso)
      : [HUB_LIST.find((h) => h.key === activeFocus)?.countryIso ?? '356'],
  );

  // Keep strokes and marker labels crisp across zoom levels
  const invScale = 1 / Math.max(1, Math.pow(zoomScale, 0.55));

  return (
    <div className="relative bg-[#0E1116] text-[#F7F7F4] dark-keep-bg dark-keep-text border-b border-[#E3E2DC] overflow-hidden">
      {/* Subtle Top Controls Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#12151B]/90 border-b border-white/10 dark-keep-bg">
        <div
          role="tablist"
          aria-label={t.vegCerts.operationsMap.headline}
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFocus === 'all'}
            onClick={() => {
              setPopoverHubKey(null);
              onSelectFocus('all');
            }}
            className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeFocus === 'all'
                ? 'text-[#121417] dark-keep-text'
                : 'bg-white/5 text-[#D2D6DE] hover:bg-white/10 hover:text-white border border-white/10'
            }`}
          >
            {activeFocus === 'all' && (
              <motion.span
                layoutId="operations-map-sliding-pill"
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-md bg-[#D69E56] dark-keep-bg"
                aria-hidden="true"
              />
            )}
            <Compass className="relative z-10 w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10">{t.vegCerts.operationsMap.allCorridors}</span>
          </button>

          {HUB_LIST.map((hub) => {
            const isSelected = activeFocus === hub.key;
            const hubTitle = t.vegCerts.operationsMap.hubs[hub.key].title;
            return (
              <button
                key={hub.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleMarkerClick(hub.key)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'text-[#121417] font-semibold dark-keep-text'
                    : 'bg-white/5 text-[#D2D6DE] hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="operations-map-sliding-pill"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-md bg-[#D69E56] dark-keep-bg"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`relative z-10 w-1.5 h-1.5 rounded-full ${
                    isSelected ? 'bg-[#121417]' : 'bg-[#D69E56]'
                  }`}
                />
                <span className="relative z-10">{hubTitle}</span>
                <span className="relative z-10 hidden sm:inline font-mono text-[10px] opacity-75">
                  ({hub.code.split(' · ')[0]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Map Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <span className="hidden lg:inline text-[11px] text-[#9AA2B1] mr-2">
            {t.vegCerts.operationsMap.interactiveHint}
          </span>
          <div className="inline-flex items-center gap-1 bg-white/5 border border-white/10 rounded-md p-0.5">
            <button
              type="button"
              onClick={() => handleManualZoom(1.35)}
              aria-label={t.vegCerts.operationsMap.zoomIn}
              title={t.vegCerts.operationsMap.zoomIn}
              className="w-8 h-8 inline-flex items-center justify-center rounded text-[#E2E4E9] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleManualZoom(0.74)}
              aria-label={t.vegCerts.operationsMap.zoomOut}
              title={t.vegCerts.operationsMap.zoomOut}
              className="w-8 h-8 inline-flex items-center justify-center rounded text-[#E2E4E9] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label={t.vegCerts.operationsMap.resetView}
              title={t.vegCerts.operationsMap.resetView}
              className="w-8 h-8 inline-flex items-center justify-center rounded text-[#E2E4E9] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* D3 GeoNaturalEarth1 Interactive SVG Stage (always LTR geometric coordinates) */}
      <div
        ref={stageRef}
        dir="ltr"
        className="relative w-full aspect-[16/10] sm:aspect-[21/9] min-h-[320px] sm:min-h-[400px] bg-[#0B0E13] dark-keep-bg"
      >
        {/* Radial Atmospheric Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 62% 38%, rgba(214,158,86,0.11) 0%, rgba(11,14,19,0) 62%)',
          }}
        />

        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={t.vegCerts.operationsMap.mapAlt}
          onClick={() => setPopoverHubKey(null)}
          className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
        >
          <defs>
            <radialGradient id="hubHaloGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D69E56" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#D69E56" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="corridorArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F2B766" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#D69E56" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#5BD68D" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          <g ref={zoomLayerRef}>
            {/* Ocean Sphere */}
            <path
              d={spherePath}
              fill="#0E1218"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={0.8 * invScale}
            />

            {/* Lat/Lng Graticule */}
            <path
              d={graticulePath}
              fill="none"
              stroke="rgba(255,255,255,0.045)"
              strokeWidth={0.55 * invScale}
            />

            {/* World Countries */}
            <g>
              {worldFeatures.map((countryFeat, idx) => {
                const isoId = String(countryFeat.id ?? idx);
                const isOperatingCountry = HUB_LIST.some((h) => h.countryIso === isoId);
                const isFocusedCountry = activeIsoSet.has(isoId);

                const d = pathGenerator(countryFeat) ?? '';
                if (!d) return null;

                return (
                  <path
                    key={`${isoId}-${idx}`}
                    d={d}
                    fill={
                      isFocusedCountry
                        ? 'rgba(214, 158, 86, 0.28)'
                        : isOperatingCountry
                          ? 'rgba(214, 158, 86, 0.14)'
                          : '#181D25'
                    }
                    stroke={
                      isFocusedCountry
                        ? '#D69E56'
                        : isOperatingCountry
                          ? 'rgba(214, 158, 86, 0.45)'
                          : '#272E3A'
                    }
                    strokeWidth={(isFocusedCountry ? 1.15 : 0.6) * invScale}
                    className={
                      isOperatingCountry
                        ? 'transition-colors duration-300 cursor-pointer'
                        : 'transition-colors duration-300'
                    }
                    onClick={
                      isOperatingCountry
                        ? (e) => {
                            e.stopPropagation();
                            const matched = HUB_LIST.find((h) => h.countryIso === isoId);
                            if (matched) handleMarkerClick(matched.key);
                          }
                        : undefined
                    }
                  />
                );
              })}
            </g>

            {/* Great-Circle Air & Cold-Chain Corridor Arcs */}
            <g>
              {corridorPaths.map((arc) => {
                const isHighlighted =
                  activeFocus === 'all' || activeFocus === arc.from || activeFocus === arc.to;
                return (
                  <g key={arc.id}>
                    <path
                      d={arc.d}
                      fill="none"
                      stroke={arc.primary ? 'url(#corridorArcGrad)' : 'rgba(214,158,86,0.35)'}
                      strokeWidth={(isHighlighted ? (arc.primary ? 2.1 : 1.15) : 0.9) * invScale}
                      strokeDasharray={
                        arc.primary
                          ? `${6 * invScale} ${4 * invScale}`
                          : `${3 * invScale} ${4 * invScale}`
                      }
                      strokeLinecap="round"
                      opacity={isHighlighted ? 0.95 : 0.28}
                    />
                  </g>
                );
              })}
            </g>

            {/* Interactive Global Hub Pins */}
            <g>
              {projectedHubs.map((hub) => {
                const isActive =
                  activeFocus === hub.key || hoveredHub === hub.key || popoverHubKey === hub.key;
                const isEmphasized = activeFocus === 'all' || isActive;
                const hubLabel = t.vegCerts.operationsMap.hubs[hub.key].title;

                return (
                  <g
                    key={hub.key}
                    transform={`translate(${hub.x}, ${hub.y}) scale(${invScale})`}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-expanded={popoverHubKey === hub.key}
                    aria-label={`${hubLabel} (${hub.code})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMarkerClick(hub.key);
                    }}
                    onMouseEnter={() => setHoveredHub(hub.key)}
                    onMouseLeave={() => setHoveredHub(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        handleMarkerClick(hub.key);
                      }
                    }}
                  >
                    {/* Pulse Halo */}
                    <circle
                      r={isActive ? 22 : 14}
                      fill="url(#hubHaloGradient)"
                      opacity={isEmphasized ? 1 : 0.35}
                    />
                    {isActive && !prefersReducedMotion && (
                      <circle
                        r={12}
                        fill="none"
                        stroke="#D69E56"
                        strokeWidth={1.3}
                        opacity={0.7}
                      >
                        <animate
                          attributeName="r"
                          values="8;21"
                          dur="2.2s"
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0.8;0"
                          dur="2.2s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}

                    {/* Outer Ring */}
                    <circle
                      r={isActive ? 7.5 : 5.5}
                      fill="#121417"
                      stroke={isActive ? '#F2B766' : '#D69E56'}
                      strokeWidth={isActive ? 2.4 : 1.75}
                    />
                    {/* Inner Core Dot */}
                    <circle r={isActive ? 3.2 : 2.2} fill={isActive ? '#5BD68D' : '#F2B766'} />

                    {/* Crisp Marker Label */}
                    <g transform={`translate(${hub.labelOffset[0]}, ${hub.labelOffset[1]})`}>
                      <rect
                        x={-48}
                        y={-11}
                        width={96}
                        height={21}
                        rx={4}
                        fill={isActive ? '#D69E56' : 'rgba(18, 20, 23, 0.92)'}
                        stroke={isActive ? '#F2B766' : 'rgba(214, 158, 86, 0.45)'}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        y={-0.5}
                        fontSize={9.5}
                        fontWeight={700}
                        fontFamily="JetBrains Mono, monospace"
                        fill={isActive ? '#121417' : '#F7F7F4'}
                      >
                        {hub.code}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {/* Interactive Marker-Anchored Popover (Operational Hours & Local Contact Numbers) */}
        <AnimatePresence>
          {activePopoverHub && popoverGeometry && (
            <motion.div
              key={activePopoverHub.key}
              role="dialog"
              aria-label={`${t.vegCerts.operationsMap.hubs[activePopoverHub.key].title} — ${t.vegCerts.operationsMap.hoursLabel}`}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: popoverGeometry.placeAbove ? 6 : -6, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: popoverGeometry.placeAbove ? 6 : -6, scale: 0.97 }
              }
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: `${popoverGeometry.popoverWidth}px`,
                left: `${popoverGeometry.left}px`,
                top: popoverGeometry.top !== undefined ? `${popoverGeometry.top}px` : undefined,
                bottom:
                  popoverGeometry.bottom !== undefined ? `${popoverGeometry.bottom}px` : undefined,
              }}
              className="hidden md:block absolute z-20 rounded-xl bg-[#121417]/96 backdrop-blur-md border border-[#D69E56]/55 p-4 shadow-2xl dark-keep-bg dark-keep-text"
            >
              {/* Directional Caret Pointing to Marker */}
              <div
                aria-hidden="true"
                style={{ left: `${popoverGeometry.arrowOffset}px` }}
                className={`absolute -translate-x-1/2 w-3 h-3 rotate-45 bg-[#121417] border-[#D69E56]/55 ${
                  popoverGeometry.placeAbove
                    ? '-bottom-[7px] border-r border-b'
                    : '-top-[7px] border-l border-t'
                }`}
              />

              {(() => {
                const hubCopy = t.vegCerts.operationsMap.hubs[activePopoverHub.key];
                const status = getOfficeStatusSnapshot(
                  now,
                  activePopoverHub.timeZone,
                  activePopoverHub.openHour,
                  activePopoverHub.closeHour,
                );

                return (
                  <div dir={language === 'ar' ? 'rtl' : 'ltr'} className="space-y-3">
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9AA2B1]">
                          <span className="font-mono font-semibold text-[#D69E56]">
                            {activePopoverHub.code}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#E2E4E9]">
                            {status.localTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-medium ${
                              status.isOpen ? 'text-[#5BD68D]' : 'text-[#9AA2B1]'
                            }`}
                          >
                            {status.isOpen
                              ? t.vegCerts.operationsMap.openNowLabel
                              : t.vegCerts.operationsMap.afterHoursLabel}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-white mt-0.5 truncate">
                          {hubCopy.title}
                        </h4>
                        <p className="text-[11px] text-[#D69E56] font-medium truncate">
                          {hubCopy.role}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPopoverHubKey(null)}
                        aria-label={t.vegCerts.operationsMap.closePopover}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-white/10 bg-white/5 hover:bg-white/15 text-[#D2D6DE] hover:text-white transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Operational Hours */}
                    <div className="pt-2.5 border-t border-white/10 space-y-1">
                      <div className="text-[10px] font-medium text-[#9AA2B1] uppercase tracking-wider">
                        {t.vegCerts.operationsMap.hoursLabel}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-medium text-white tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
                        <span>{hubCopy.hours}</span>
                      </div>
                    </div>

                    {/* Local Contact Numbers */}
                    <div className="pt-2.5 border-t border-white/10 space-y-1.5">
                      <div className="text-[10px] font-medium text-[#9AA2B1] uppercase tracking-wider">
                        {t.vegCerts.operationsMap.localContactsLabel}
                      </div>
                      <div className="space-y-1.5">
                        {activePopoverHub.phones.map((phone) => (
                          <div
                            key={phone.href}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="text-[11px] text-[#9AA2B1]">
                              {phone.deskType === 'primary'
                                ? t.vegCerts.operationsMap.primaryLineLabel
                                : t.vegCerts.operationsMap.secondaryLineLabel}
                            </span>
                            <a
                              href={phone.href}
                              dir="ltr"
                              className="inline-flex items-center gap-1.5 font-mono font-semibold text-white hover:text-[#D69E56] transition-colors tabular-nums"
                            >
                              <Phone
                                className="w-3 h-3 text-[#D69E56] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{phone.display}</span>
                            </a>
                          </div>
                        ))}
                      </div>

                      <a
                        href={`mailto:${activePopoverHub.email}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#C8CDD6] hover:text-white transition-colors pt-0.5 truncate max-w-full"
                      >
                        <Mail className="w-3 h-3 text-[#D69E56] shrink-0" aria-hidden="true" />
                        <span className="truncate">{activePopoverHub.email}</span>
                      </a>
                    </div>

                    {/* Office Location Footer */}
                    <div className="pt-2 border-t border-white/10 flex items-start gap-2 text-[11px] text-[#9AA2B1]">
                      <MapPin
                        className="w-3.5 h-3.5 text-[#D69E56] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="leading-snug">{activePopoverHub.address}</span>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom-Left Active Hub Summary Card (shown when marker popover is closed on desktop) */}
        {!activePopoverHub && (
          <div className="hidden md:block absolute bottom-4 start-4 z-10 w-[340px] max-w-[calc(100%-2rem)] rounded-lg bg-[#121417]/92 backdrop-blur-md border border-white/15 p-4 shadow-2xl dark-keep-bg dark-keep-text">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#D69E56]">
                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{t.vegCerts.operationsMap.selectedHubBadge}</span>
              </span>
              <span className="font-mono text-[10px] text-[#9AA2B1] tabular-nums">
                {displayedHub.coordLabel}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2 mb-1">
              <h4 className="font-display text-base font-bold text-white">{displayedCopy.title}</h4>
              <span className="font-mono text-[11px] font-semibold text-[#5BD68D]">
                {displayedHub.code}
              </span>
            </div>
            <p className="text-xs text-[#D69E56] font-medium mb-2.5">{displayedCopy.role}</p>

            <div className="space-y-1.5 text-[11px] text-[#C8CDD6] border-t border-white/10 pt-2.5">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D69E56] shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-snug">{displayedHub.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{displayedCopy.hours}</span>
              </div>
              <div className="flex items-center gap-2">
                <Plane className="w-3.5 h-3.5 text-[#5BD68D] shrink-0" aria-hidden="true" />
                <span>{displayedCopy.transit}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                {displayedHub.phones.map((phone) => (
                  <a
                    key={phone.href}
                    href={phone.href}
                    dir="ltr"
                    className="inline-flex items-center gap-1 font-mono font-semibold text-white hover:text-[#D69E56] transition-colors tabular-nums"
                  >
                    <Phone className="w-3 h-3 text-[#D69E56]" aria-hidden="true" />
                    <span>{phone.display}</span>
                  </a>
                ))}
                <a
                  href={`mailto:${displayedHub.email}`}
                  className="inline-flex items-center gap-1 font-mono text-[#C8CDD6] hover:text-white transition-colors truncate"
                >
                  <Mail className="w-3 h-3 text-[#D69E56]" aria-hidden="true" />
                  <span className="truncate">{displayedHub.email}</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Interactive Popover / Hub Inspector Strip (updates cleanly on marker tap <md) */}
      <div className="md:hidden px-4 py-4 bg-[#12151B] border-t border-white/10 space-y-2.5 dark-keep-bg dark-keep-text">
        {(() => {
          const mobileHub = activePopoverHub ?? displayedHub;
          const mobileCopy = t.vegCerts.operationsMap.hubs[mobileHub.key];
          const status = getOfficeStatusSnapshot(
            now,
            mobileHub.timeZone,
            mobileHub.openHour,
            mobileHub.closeHour,
          );

          return (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs font-semibold text-[#5BD68D] shrink-0">
                    {mobileHub.code}
                  </span>
                  <h4 className="font-display text-sm font-bold text-white truncate">
                    {mobileCopy.title}
                  </h4>
                  <span className="font-mono text-[11px] text-[#9AA2B1] tabular-nums shrink-0">
                    · {status.localTime}
                  </span>
                </div>
                {activePopoverHub ? (
                  <button
                    type="button"
                    onClick={() => setPopoverHubKey(null)}
                    aria-label={t.vegCerts.operationsMap.closePopover}
                    className="w-7 h-7 inline-flex items-center justify-center rounded border border-white/10 bg-white/5 text-[#D2D6DE]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="font-mono text-[10px] text-[#9AA2B1] tabular-nums">
                    {mobileHub.coordLabel}
                  </span>
                )}
              </div>

              <p className="text-xs text-[#D69E56] font-medium">{mobileCopy.role}</p>
              <p className="text-[11px] text-[#C8CDD6] leading-snug">{mobileHub.address}</p>

              <div className="flex items-center gap-2 text-[11px] text-white pt-1 border-t border-white/10">
                <Clock className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
                <span className="tabular-nums">{mobileCopy.hours}</span>
                <span aria-hidden="true" className="text-[#9AA2B1]">
                  ·
                </span>
                <span className={status.isOpen ? 'text-[#5BD68D]' : 'text-[#9AA2B1]'}>
                  {status.isOpen
                    ? t.vegCerts.operationsMap.openNowLabel
                    : t.vegCerts.operationsMap.afterHoursLabel}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
                {mobileHub.phones.map((phone) => (
                  <a
                    key={phone.href}
                    href={phone.href}
                    dir="ltr"
                    className="inline-flex items-center gap-1 font-mono font-semibold text-white tabular-nums"
                  >
                    <Phone className="w-3 h-3 text-[#D69E56]" aria-hidden="true" />
                    <span>{phone.display}</span>
                  </a>
                ))}
                <span className="inline-flex items-center gap-1 text-[#5BD68D]">
                  <Plane className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{mobileCopy.transit}</span>
                </span>
              </div>
            </>
          );
        })()}
      </div>
    </div>
  );
}
