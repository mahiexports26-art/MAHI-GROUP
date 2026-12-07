import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Info,
  Maximize2,
  Minimize2,
  Pause,
  Phone,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CatalogItem, PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import { CatalogItem3DViewport } from './CatalogItem3DViewport';

interface Car360CameraModalProps {
  item: CatalogItem | null;
  onClose: () => void;
  onInspectSpecs: (item: CatalogItem) => void;
  onInquireItem: (item: CatalogItem) => void;
}

type StudioGrade = 'studio' | 'sunset' | 'night';
type ViewTab = 'video360' | 'model3d';

export interface CarCameraHotspot {
  id: string;
  yawDeg: number; // 0..359
  yPct: number; // 24..74
  label: string;
  detail: string;
  targetAngleIndex?: number;
}

export interface CarCameraAngle {
  id: string;
  code: string;
  title: string;
  caption: string;
  image: string;
  defaultYaw: number;
  durationSec: number;
  hotspots: CarCameraHotspot[];
}

interface ModalCopy {
  kicker: string;
  videoTab: string;
  modelTab: string;
  playVideo: string;
  pauseVideo: string;
  loopAll: string;
  lockAngle: string;
  resetCam: string;
  zoomIn: string;
  zoomOut: string;
  expand: string;
  minimize: string;
  closeAria: string;
  dragHint: string;
  cameraAngles: string;
  lightingLabel: string;
  studioLight: string;
  sunsetLight: string;
  nightLight: string;
  speedLabel: string;
  fullSpecs: string;
  bookAction: string;
  switchAngleAction: string;
  prevAngle: string;
  nextAngle: string;
  radarLabel: string;
  views: [string, string, string, string]; // Front, Right, Rear, Left
  deskCallPrefix: string;
}

const COPY_BY_LANGUAGE: Record<'en' | 'hi' | 'ar', ModalCopy> = {
  en: {
    kicker: '360° Camera Video',
    videoTab: '360° Camera Video',
    modelTab: '3D Model',
    playVideo: 'Play 360° video',
    pauseVideo: 'Pause 360° video',
    loopAll: 'Auto-Sequence',
    lockAngle: 'Single Cam',
    resetCam: 'Reset angle',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    expand: 'Expand theater',
    minimize: 'Restore window',
    closeAria: 'Close 360° car camera video',
    dragHint: 'Drag horizontally or press ← / → to steer 360° camera · Scroll to zoom',
    cameraAngles: 'Camera Channels',
    lightingLabel: 'Grade',
    studioLight: 'Studio',
    sunsetLight: 'Golden',
    nightLight: 'Night',
    speedLabel: 'Speed',
    fullSpecs: 'Full Specs',
    bookAction: 'Reserve / Test Drive',
    switchAngleAction: 'Switch to camera',
    prevAngle: 'Previous camera angle',
    nextAngle: 'Next camera angle',
    radarLabel: 'Surround FOV',
    views: ['Front', 'Right Side', 'Rear', 'Left Side'],
    deskCallPrefix: 'Cars Desk',
  },
  hi: {
    kicker: '360° कैमरा वीडियो',
    videoTab: '360° कैमरा वीडियो',
    modelTab: '3D मॉडल',
    playVideo: '360° वीडियो चलाएँ',
    pauseVideo: '360° वीडियो रोकें',
    loopAll: 'ऑटो-सीक्वेंस',
    lockAngle: 'सिंगल कैम',
    resetCam: 'एंगल रीसेट',
    zoomIn: 'ज़ूम इन',
    zoomOut: 'ज़ूम आउट',
    expand: 'बड़ा करें',
    minimize: 'छोटा करें',
    closeAria: '360° कार कैमरा वीडियो बंद करें',
    dragHint: '360° कैमरा घुमाने के लिए ड्रैग करें या ← / → दबाएँ · ज़ूम के लिए स्क्रॉल करें',
    cameraAngles: 'कैमरा चैनल',
    lightingLabel: 'ग्रेड',
    studioLight: 'स्टूडियो',
    sunsetLight: 'गोल्डन',
    nightLight: 'नाइट',
    speedLabel: 'गति',
    fullSpecs: 'पूर्ण विवरण',
    bookAction: 'बुक / टेस्ट ड्राइव',
    switchAngleAction: 'कैमरा बदलें',
    prevAngle: 'पिछला कैमरा',
    nextAngle: 'अगला कैमरा',
    radarLabel: 'सराउंड FOV',
    views: ['सामने', 'दाएँ', 'पीछे', 'बाएँ'],
    deskCallPrefix: 'कार्स डेस्क',
  },
  ar: {
    kicker: 'فيديو كاميرا 360°',
    videoTab: 'فيديو كاميرا 360°',
    modelTab: 'نموذج 3D',
    playVideo: 'تشغيل فيديو 360°',
    pauseVideo: 'إيقاف الفيديو مؤقتاً',
    loopAll: 'تسلسل تلقائي',
    lockAngle: 'كاميرا واحدة',
    resetCam: 'إعادة الزاوية',
    zoomIn: 'تكبير',
    zoomOut: 'تصغير',
    expand: 'توسيع العرض',
    minimize: 'تصغير العرض',
    closeAria: 'إغلاق فيديو كاميرا السيارة 360°',
    dragHint: 'اسحب أفقياً أو استخدم ← / → لتوجيه كاميرا 360° · مرّر للتكبير',
    cameraAngles: 'قنوات الكاميرا',
    lightingLabel: 'الإضاءة',
    studioLight: 'استوديو',
    sunsetLight: 'ذهبي',
    nightLight: 'ليلي',
    speedLabel: 'السرعة',
    fullSpecs: 'المواصفات الكاملة',
    bookAction: 'حجز / تجربة قيادة',
    switchAngleAction: 'الانتقال للكاميرا',
    prevAngle: 'الكاميرا السابقة',
    nextAngle: 'الكاميرا التالية',
    radarLabel: 'زاوية المحيط',
    views: ['الأمام', 'اليمين', 'الخلف', 'اليسار'],
    deskCallPrefix: 'مكتب السيارات',
  },
};

const IMG = {
  coastal: '/src/assets/images/moving_cars_coastal_highway_1795887546529.jpg',
  convoy: '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
  saloonWhite: '/src/assets/images/car_luxury_saloon_white_1795528037352.jpg',
  ghostShowroom: '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
  suvFleet: '/src/assets/images/car_luxury_suv_fleet_row_1795529448622.jpg',
  rangeRover: '/src/assets/images/car_range_rover_estate_1795528037538.jpg',
  landCruiser: '/src/assets/images/car_import_land_cruiser_cbu_1795530663105.jpg',
  sportCoupe: '/src/assets/images/car_sport_coupe_gallery_1795528037780.jpg',
  porscheCoupe: '/src/assets/images/car_import_porsche_coupe_gallery_1795530663494.jpg',
  carrier: '/src/assets/images/car_import_transport_carrier_1795528365855.jpg',
  airFreight: '/src/assets/images/flight_luxury_car_airfreight_1795721599529.jpg',
  indianSuv: '/src/assets/images/car_indian_executive_suv_fleet_1795530667087.jpg',
  indianMpv: '/src/assets/images/car_indian_mpv_innova_campus_1795530691109.jpg',
  divisionCars: '/src/assets/images/division_cars_1795516597169.jpg',
  showcaseSuv: '/src/assets/images/showcase_suv_luxury_1795516598452.jpg',
};

export function buildCameraAnglesForCar(item: CatalogItem): CarCameraAngle[] {
  const spec0 = item.specs[0] ? `${item.specs[0].label}: ${item.specs[0].value}` : item.subtitle;
  const spec1 = item.specs[1] ? `${item.specs[1].label}: ${item.specs[1].value}` : item.availability;
  const spec2 = item.specs[2] ? `${item.specs[2].label}: ${item.specs[2].value}` : item.referenceCode;
  const highlight0 = item.highlights[0] ?? 'Inspected multi-point showroom condition';
  const highlight1 = item.highlights[1] ?? 'Direct concierge transfer & RTO documentation';

  const id = item.id;
  const isLogistics = id === 'pc-import-transport' || id === 'pc-air-freight-vehicle';
  const isCoupe = id === 'pc-aston-dbs' || id === 'pc-import-amg-gt';
  const isSuv =
    id === 'pc-flagship-suv' ||
    id === 'pc-maybach-gls600' ||
    id === 'pc-import-range-rover' ||
    id === 'pc-indian-suv-q7';
  const isFleetOrMpv = id === 'pc-corporate-convoy' || id === 'pc-indian-vellfire-superb';

  if (isLogistics) {
    return [
      {
        id: 'primary-bay',
        code: 'CAM 01',
        title: 'Primary Loading & Ramp 360°',
        caption: `${item.title} · Zero-mileage inspection bay`,
        image: item.image,
        defaultYaw: 32,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-spec',
            yawDeg: 58,
            yPct: 48,
            label: 'Dispatch Specification',
            detail: spec0,
          },
          {
            id: 'h-carrier',
            yawDeg: 195,
            yPct: 54,
            label: 'Switch to Carrier Bay',
            detail: highlight0,
            targetAngleIndex: 1,
          },
        ],
      },
      {
        id: 'enclosed-carrier',
        code: 'CAM 02',
        title: 'Enclosed Carrier Sweep',
        caption: 'Air-ride hydraulic liftgate & GPS-tracked transit',
        image: id === 'pc-air-freight-vehicle' ? IMG.carrier : IMG.airFreight,
        defaultYaw: 110,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-transit',
            yawDeg: 128,
            yPct: 46,
            label: 'Transit Protocol',
            detail: spec1,
          },
          {
            id: 'h-convoy',
            yawDeg: 260,
            yPct: 58,
            label: 'View Handover Fleet',
            detail: highlight1,
            targetAngleIndex: 2,
          },
        ],
      },
      {
        id: 'cbu-inspection',
        code: 'CAM 03',
        title: 'Showroom Receiving Walkaround',
        caption: 'Customs clearance & paint-depth PDI documentation',
        image: IMG.ghostShowroom,
        defaultYaw: 72,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-pdi',
            yawDeg: 92,
            yPct: 50,
            label: 'Verification & Duty Desk',
            detail: spec2,
          },
        ],
      },
      {
        id: 'highway-escort',
        code: 'CAM 04',
        title: 'Final Mile Delivery Cam',
        caption: 'White-glove doorstep handover across India & UAE',
        image: IMG.convoy,
        defaultYaw: 15,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-loop',
            yawDeg: 45,
            yPct: 52,
            label: 'Return to Loading Bay',
            detail: 'Restart full 360° logistics sweep',
            targetAngleIndex: 0,
          },
        ],
      },
    ];
  }

  if (isCoupe) {
    return [
      {
        id: 'turntable',
        code: 'CAM 01',
        title: 'Exterior 360° Turntable',
        caption: `${item.title} · Low-angle studio sweep`,
        image: item.image,
        defaultYaw: 28,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-aero',
            yawDeg: 52,
            yPct: 50,
            label: 'Powertrain & Chassis',
            detail: spec0,
          },
          {
            id: 'h-coastal',
            yawDeg: 210,
            yPct: 44,
            label: 'Launch Rolling Chase Cam',
            detail: highlight0,
            targetAngleIndex: 1,
          },
        ],
      },
      {
        id: 'rolling-coastal',
        code: 'CAM 02',
        title: 'Rolling Coastal Highway Cam',
        caption: 'Dynamic side-profile chase video sweep',
        image: IMG.coastal,
        defaultYaw: 95,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-perf',
            yawDeg: 118,
            yPct: 54,
            label: 'Driving Spec',
            detail: spec1,
          },
          {
            id: 'h-gallery',
            yawDeg: 280,
            yPct: 48,
            label: 'Rear 3/4 Gallery Angle',
            detail: highlight1,
            targetAngleIndex: 2,
          },
        ],
      },
      {
        id: 'gallery-coupe',
        code: 'CAM 03',
        title: 'Gallery Profile & Wheel Inspection',
        caption: 'Ceramic brakes, forged alloy & sculpted flank view',
        image: id === 'pc-import-amg-gt' ? IMG.sportCoupe : IMG.porscheCoupe,
        defaultYaw: 140,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-trim',
            yawDeg: 162,
            yPct: 56,
            label: 'Allocation Details',
            detail: spec2,
          },
        ],
      },
      {
        id: 'delivery-prep',
        code: 'CAM 04',
        title: 'Enclosed Dispatch & Showroom',
        caption: 'Air-freight & enclosed CBU carrier readiness',
        image: IMG.carrier,
        defaultYaw: 18,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-back',
            yawDeg: 40,
            yPct: 50,
            label: 'Back to Studio Orbit',
            detail: 'Switch to main 360° turntable',
            targetAngleIndex: 0,
          },
        ],
      },
    ];
  }

  if (isSuv) {
    return [
      {
        id: 'turntable',
        code: 'CAM 01',
        title: 'Exterior 360° Turntable',
        caption: `${item.title} · Full-perimeter surround scan`,
        image: item.image,
        defaultYaw: 24,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-spec0',
            yawDeg: 48,
            yPct: 49,
            label: 'Flagship SUV Spec',
            detail: spec0,
          },
          {
            id: 'h-estate',
            yawDeg: 205,
            yPct: 54,
            label: 'Jump to Estate Walkaround',
            detail: highlight0,
            targetAngleIndex: 1,
          },
        ],
      },
      {
        id: 'estate-angle',
        code: 'CAM 02',
        title: 'Estate & Side-Stance Cam',
        caption: 'Air-suspension ride height & executive glasshouse',
        image: item.image === IMG.rangeRover ? IMG.landCruiser : IMG.rangeRover,
        defaultYaw: 88,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-cabin',
            yawDeg: 112,
            yPct: 45,
            label: 'Cabin & Configuration',
            detail: spec1,
          },
          {
            id: 'h-road',
            yawDeg: 265,
            yPct: 56,
            label: 'Watch Rolling Highway Cam',
            detail: highlight1,
            targetAngleIndex: 2,
          },
        ],
      },
      {
        id: 'rolling-road',
        code: 'CAM 03',
        title: 'Expressway Rolling Chase',
        caption: 'High-speed stability & active surround visibility',
        image: IMG.coastal,
        defaultYaw: 150,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-reg',
            yawDeg: 175,
            yPct: 52,
            label: 'Registration & Status',
            detail: spec2,
          },
        ],
      },
      {
        id: 'fleet-row',
        code: 'CAM 04',
        title: 'Showroom Lineup & Convoy',
        caption: 'Ready-for-inspection executive SUV bay',
        image: id === 'pc-indian-suv-q7' ? IMG.suvFleet : IMG.indianSuv,
        defaultYaw: 30,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-back',
            yawDeg: 55,
            yPct: 50,
            label: 'Back to Primary Orbit',
            detail: 'Return to primary 360° camera',
            targetAngleIndex: 0,
          },
        ],
      },
    ];
  }

  if (isFleetOrMpv) {
    return [
      {
        id: 'turntable',
        code: 'CAM 01',
        title: 'Fleet Lineup 360° Sweep',
        caption: `${item.title} · Matched executive bay`,
        image: item.image,
        defaultYaw: 20,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-spec0',
            yawDeg: 46,
            yPct: 48,
            label: 'Fleet Composition',
            detail: spec0,
          },
          {
            id: 'h-convoy',
            yawDeg: 198,
            yPct: 55,
            label: 'Expressway Convoy Cam',
            detail: highlight0,
            targetAngleIndex: 1,
          },
        ],
      },
      {
        id: 'expressway-convoy',
        code: 'CAM 02',
        title: 'Expressway Convoy Cam',
        caption: 'Synchronized boardroom & VIP airport transfer sweep',
        image: IMG.convoy,
        defaultYaw: 96,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-spec1',
            yawDeg: 124,
            yPct: 52,
            label: 'Deployment Terms',
            detail: spec1,
          },
        ],
      },
      {
        id: 'lounge-mpv',
        code: 'CAM 03',
        title: 'Executive Arrival Zone',
        caption: 'Chauffeur-driven lounge boarding angle',
        image: item.image === IMG.indianMpv ? IMG.suvFleet : IMG.indianMpv,
        defaultYaw: 145,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-spec2',
            yawDeg: 170,
            yPct: 48,
            label: 'Specification Note',
            detail: spec2,
          },
        ],
      },
      {
        id: 'saloon-pair',
        code: 'CAM 04',
        title: 'Flagship Saloon Companion',
        caption: 'Paired luxury sedan reception overview',
        image: IMG.saloonWhite,
        defaultYaw: 34,
        durationSec: 12,
        hotspots: [
          {
            id: 'h-reset',
            yawDeg: 62,
            yPct: 52,
            label: 'Back to Lineup 360°',
            detail: 'Restart fleet surround video',
            targetAngleIndex: 0,
          },
        ],
      },
    ];
  }

  // Flagship Executive Sedans & Maybach Limousines
  return [
    {
      id: 'turntable',
      code: 'CAM 01',
      title: 'Exterior 360° Turntable',
      caption: `${item.title} · Full-body showroom orbit`,
      image: item.image,
      defaultYaw: 25,
      durationSec: 12,
      hotspots: [
        {
          id: 'h-powertrain',
          yawDeg: 50,
          yPct: 50,
          label: 'Executive Powertrain',
          detail: spec0,
        },
        {
          id: 'h-profile',
          yawDeg: 205,
          yPct: 47,
          label: 'Switch to Side & Lounge Cam',
          detail: highlight0,
          targetAngleIndex: 1,
        },
      ],
    },
    {
      id: 'chauffeur-gallery',
      code: 'CAM 02',
      title: 'Chauffeur & Side-Line Cam',
      caption: 'Extended wheelbase rear lounge door & finish sweep',
      image: item.image === IMG.ghostShowroom ? IMG.saloonWhite : IMG.ghostShowroom,
      defaultYaw: 92,
      durationSec: 12,
      hotspots: [
        {
          id: 'h-lounge',
          yawDeg: 118,
          yPct: 48,
          label: 'Rear Cabin Package',
          detail: spec1,
        },
        {
          id: 'h-drive',
          yawDeg: 270,
          yPct: 56,
          label: 'Launch Rolling Chase Cam',
          detail: highlight1,
          targetAngleIndex: 2,
        },
      ],
    },
    {
      id: 'rolling-highway',
      code: 'CAM 03',
      title: 'Rolling Coastal Chase',
      caption: 'Cinematic motion sweep along open highway',
      image: IMG.coastal,
      defaultYaw: 142,
      durationSec: 12,
      hotspots: [
        {
          id: 'h-docs',
          yawDeg: 168,
          yPct: 52,
          label: 'Verification & Trim',
          detail: spec2,
        },
      ],
    },
    {
      id: 'convoy-view',
      code: 'CAM 04',
      title: 'VIP Arrival & Fleet Cam',
      caption: 'Flagship presence alongside Mahi Group executive fleet',
      image: item.image === IMG.divisionCars ? IMG.convoy : IMG.divisionCars,
      defaultYaw: 28,
      durationSec: 12,
      hotspots: [
        {
          id: 'h-back',
          yawDeg: 56,
          yPct: 50,
          label: 'Back to Showroom Orbit',
          detail: 'Return to primary 360° camera',
          targetAngleIndex: 0,
        },
      ],
    },
  ];
}

function normalizeYaw(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function shortestYawDelta(targetDeg: number, currentDeg: number): number {
  let d = normalizeYaw(targetDeg) - normalizeYaw(currentDeg);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function Car360CameraModal({
  item,
  onClose,
  onInspectSpecs,
  onInquireItem,
}: Car360CameraModalProps) {
  const { language, t } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();

  const isRtl = language === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';
  const copy = COPY_BY_LANGUAGE[language] ?? COPY_BY_LANGUAGE.en;

  const angles = useMemo(() => (item ? buildCameraAnglesForCar(item) : []), [item]);
  const totalDurationSec = useMemo(
    () => angles.reduce((acc, a) => acc + a.durationSec, 0),
    [angles]
  );

  const [viewTab, setViewTab] = useState<ViewTab>('video360');
  const [angleIndex, setAngleIndex] = useState(0);
  const [angleElapsedSec, setAngleElapsedSec] = useState(0);
  const [yaw, setYaw] = useState(25);
  const [pitch, setPitch] = useState(0); // -10..10
  const [zoom, setZoom] = useState(1.12);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoSequence, setAutoSequence] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.5 | 1 | 1.8>(1);
  const [lighting, setLighting] = useState<StudioGrade>('studio');
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    velocityX: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0, velocityX: 0 });
  const angleIndexRef = useRef(angleIndex);
  angleIndexRef.current = angleIndex;

  // Reset state whenever a new car is opened
  useEffect(() => {
    if (!item) return;
    const built = buildCameraAnglesForCar(item);
    setViewTab('video360');
    setAngleIndex(0);
    setAngleElapsedSec(0);
    setYaw(built[0]?.defaultYaw ?? 25);
    setPitch(0);
    setZoom(1.12);
    setIsPlaying(!prefersReducedMotion);
    setAutoSequence(true);
    setPlaybackSpeed(1);
    setLighting('studio');
    setIsExpanded(false);
    setActiveHotspotId(null);
  }, [item, prefersReducedMotion]);

  // Body scroll lock while open
  useEffect(() => {
    if (!item) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [item]);

  const selectAngle = useCallback(
    (nextIdx: number) => {
      if (angles.length === 0) return;
      const wrapped = ((nextIdx % angles.length) + angles.length) % angles.length;
      setAngleIndex(wrapped);
      setAngleElapsedSec(0);
      setYaw(angles[wrapped].defaultYaw);
      setPitch(0);
      setActiveHotspotId(null);
    },
    [angles]
  );

  // Keyboard shortcuts
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (viewTab !== 'video360') {
        return;
      } else if (event.key === ' ') {
        event.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setYaw((prev) => normalizeYaw(prev + 12));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setYaw((prev) => normalizeYaw(prev - 12));
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setZoom((prev) => Math.min(1.9, Number((prev + 0.12).toFixed(2))));
      } else if (event.key === '-') {
        event.preventDefault();
        setZoom((prev) => Math.max(1.05, Number((prev - 0.12).toFixed(2))));
      } else if (event.key >= '1' && event.key <= '4') {
        const idx = Number(event.key) - 1;
        if (idx < angles.length) {
          selectAngle(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, viewTab, angles.length, onClose, selectAngle]);

  // Continuous 360° camera video rAF engine + drag inertia
  useEffect(() => {
    if (!item || viewTab !== 'video360') return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;

      const drag = dragStateRef.current;
      if (!drag.active) {
        if (Math.abs(drag.velocityX) > 0.05) {
          setYaw((prev) => normalizeYaw(prev - drag.velocityX * dt * 24));
          drag.velocityX *= Math.pow(0.06, dt);
        } else if (isPlaying) {
          // 1 full 360° orbit per 12s chapter at 1x speed (30 deg/sec)
          const degPerSec = 30 * playbackSpeed;
          setYaw((prev) => normalizeYaw(prev + degPerSec * dt));

          const curAngle = angles[angleIndexRef.current];
          const chapDur = curAngle?.durationSec ?? 12;
          setAngleElapsedSec((prev) => {
            const next = prev + dt * playbackSpeed;
            if (next >= chapDur) {
              if (autoSequence && angles.length > 1) {
                const nextIdx = (angleIndexRef.current + 1) % angles.length;
                setAngleIndex(nextIdx);
                setActiveHotspotId(null);
                return 0;
              }
              return next % chapDur;
            }
            return next;
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [item, viewTab, isPlaying, playbackSpeed, autoSequence, angles]);

  if (!item || angles.length === 0 || typeof document === 'undefined') {
    return null;
  }

  const currentAngle = angles[angleIndex] ?? angles[0];
  const roundedYaw = Math.round(normalizeYaw(yaw)) % 360;
  const headingLabel =
    roundedYaw >= 315 || roundedYaw < 45
      ? copy.views[0]
      : roundedYaw < 135
        ? copy.views[1]
        : roundedYaw < 225
          ? copy.views[2]
          : copy.views[3];

  const completedPriorSec = angles
    .slice(0, angleIndex)
    .reduce((acc, a) => acc + a.durationSec, 0);
  const globalElapsedSec = Math.min(totalDurationSec, completedPriorSec + angleElapsedSec);
  const timelinePct = totalDurationSec > 0 ? (globalElapsedSec / totalDurationSec) * 100 : 0;

  // Seamless 3-panel mirrored strip horizontal offset (0% to -66.6667%)
  const yawFraction = normalizeYaw(yaw) / 360;
  const stripTranslatePct = -(yawFraction * 66.6667);

  // Subtle camera dolly breathing during playback for realistic video depth
  const kenBurnsBoost =
    isPlaying && !prefersReducedMotion
      ? Math.sin((angleElapsedSec / currentAngle.durationSec) * Math.PI * 2) * 0.025
      : 0;
  const effectiveZoom = zoom + kenBurnsBoost;

  const filterClass =
    lighting === 'sunset'
      ? 'sepia-[0.22] saturate-[1.24] brightness-[0.98] contrast-[1.07]'
      : lighting === 'night'
        ? 'brightness-[0.76] contrast-[1.18] saturate-[0.94] hue-rotate-[-10deg]'
        : 'contrast-[1.04] saturate-[1.06]';

  const overlayTintClass =
    lighting === 'sunset'
      ? 'bg-gradient-to-tr from-[#5C2B07]/30 via-transparent to-[#F2B766]/20'
      : lighting === 'night'
        ? 'bg-gradient-to-b from-[#071124]/45 via-[#0B1528]/20 to-[#06090F]/55'
        : 'bg-gradient-to-t from-black/55 via-transparent to-black/30';

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      velocityX: 0,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.velocityX = dx;

    setYaw((prev) => normalizeYaw(prev - dx * 0.34));
    setPitch((prev) => Math.max(-10, Math.min(10, prev + dy * 0.08)));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (drag.pointerId !== event.pointerId) return;
    drag.active = false;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Math.max(1.05, Math.min(1.9, Number((prev + delta).toFixed(2)))));
  };

  const handleScrubTimeline = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = isRtl
      ? (rect.right - event.clientX) / Math.max(1, rect.width)
      : (event.clientX - rect.left) / Math.max(1, rect.width);
    const clampedRatio = Math.max(0, Math.min(0.999, ratio));
    const targetGlobalSec = clampedRatio * totalDurationSec;

    let acc = 0;
    for (let i = 0; i < angles.length; i += 1) {
      const dur = angles[i].durationSec;
      if (targetGlobalSec <= acc + dur || i === angles.length - 1) {
        const localSec = Math.max(0, targetGlobalSec - acc);
        setAngleIndex(i);
        setAngleElapsedSec(localSec);
        setYaw(normalizeYaw(angles[i].defaultYaw + (localSec / dur) * 360));
        setActiveHotspotId(null);
        break;
      }
      acc += dur;
    }
  };

  const activeHotspot =
    currentAngle.hotspots.find((h) => h.id === activeHotspotId) ?? null;

  const priceDisplay = item.estimateRangeInr
    ? formatEstimateRange(item.estimateRangeInr, currency)
    : null;
  const priceUnit = item.estimateRangeInr
    ? t.currency.units[item.estimateRangeInr.unitKey]
    : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-360-video-title"
      dir={dir}
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-[3px] print:hidden ${
        isExpanded ? 'p-1.5 sm:p-3' : 'p-2.5 sm:p-5'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full flex flex-col rounded-xl overflow-hidden bg-[#0E1116] text-[#F7F7F4] border border-[#D69E56]/45 shadow-2xl transition-[max-width,height] duration-200 ${
          isExpanded
            ? 'max-w-[1440px] h-[95dvh]'
            : 'max-w-5xl max-h-[93dvh]'
        }`}
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-5 py-3 bg-[#090B0E] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-medium text-[#F2B766]">
              <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{copy.kicker}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="font-mono tabular-nums text-[#CBD1DB] shrink-0">
                {item.referenceCode}
              </span>
            </div>
            <h2
              id="car-360-video-title"
              className="font-display text-sm sm:text-base font-bold text-white tracking-tight truncate mt-0.5"
            >
              {item.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Segmented Switch: 360° Camera Video vs 3D Model */}
            <div
              role="tablist"
              aria-label="Vehicle viewer mode"
              className="hidden sm:inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/8 border border-white/12"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewTab === 'video360'}
                onClick={() => setViewTab('video360')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  viewTab === 'video360'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#CBD1DB] hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.videoTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewTab === 'model3d'}
                onClick={() => setViewTab('model3d')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  viewTab === 'model3d'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#CBD1DB] hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.modelTab}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={isExpanded ? copy.minimize : copy.expand}
              title={isExpanded ? copy.minimize : copy.expand}
              className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-md border border-white/12 bg-white/5 hover:bg-white/12 text-[#CBD1DB] hover:text-white transition-colors cursor-pointer"
            >
              {isExpanded ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeAria}
              className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-white/12 bg-white/5 hover:bg-white/15 text-[#CBD1DB] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="sm:hidden px-3 py-2 bg-[#0B0E12] border-b border-white/10 flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewTab('video360')}
            className={`flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
              viewTab === 'video360'
                ? 'bg-[#D69E56] text-[#121417]'
                : 'bg-white/6 text-[#CBD1DB]'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.videoTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('model3d')}
            className={`flex-1 min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
              viewTab === 'model3d'
                ? 'bg-[#D69E56] text-[#121417]'
                : 'bg-white/6 text-[#CBD1DB]'
            }`}
          >
            <Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.modelTab}</span>
          </button>
        </div>

        {/* Main Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
          {viewTab === 'model3d' ? (
            <div className="p-4 bg-[#0B0E12] flex-1 flex flex-col justify-center min-h-[360px]">
              <CatalogItem3DViewport item={item} />
            </div>
          ) : (
            <>
              {/* Interactive 360° Camera Video Stage */}
              <div
                ref={viewportRef}
                dir="ltr"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
                className={`relative w-full overflow-hidden bg-black select-none touch-none ${
                  isExpanded
                    ? 'flex-1 min-h-[340px]'
                    : 'h-[48vh] min-h-[300px] max-h-[480px]'
                } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
              >
                {/* 3-Panel Mirrored Seamless 360° Panoramic Strip */}
                <div
                  style={{
                    transform: `translate3d(${stripTranslatePct}%, ${pitch * 0.45}%, 0) scale(${effectiveZoom})`,
                    transformOrigin: 'center center',
                  }}
                  className={`absolute inset-y-0 left-0 w-[300%] flex will-change-transform transition-[filter] duration-300 ${filterClass}`}
                >
                  {[0, 1, 2].map((panel) => (
                    <div key={`${currentAngle.id}-p-${panel}`} className="w-1/3 h-full relative shrink-0">
                      <img
                        src={currentAngle.image}
                        alt={`${item.title} — ${currentAngle.title}`}
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover object-center ${
                          panel === 1 ? '-scale-x-100' : ''
                        }`}
                      />
                    </div>
                  ))}
                </div>

                {/* Lighting Grade & Legibility Scrim */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${overlayTintClass}`}
                />

                {/* Top-Left Camera Channel & Heading Readout */}
                <div className="pointer-events-none absolute top-3 start-3 z-20 flex flex-wrap items-center gap-2 text-[11px] font-mono text-white">
                  <span className="px-2.5 py-1 rounded bg-black/70 backdrop-blur-sm border border-white/15 tabular-nums">
                    {currentAngle.code} · {String(roundedYaw).padStart(3, '0')}° · {headingLabel}
                  </span>
                  <span className="hidden md:inline px-2.5 py-1 rounded bg-black/60 backdrop-blur-sm border border-white/12 text-[#F2B766]">
                    {currentAngle.title}
                  </span>
                </div>

                {/* Top-Right Compact Zoom & Studio Lighting Controls */}
                <div className="absolute top-3 end-3 z-20 flex items-center gap-1.5">
                  <div className="hidden sm:inline-flex items-center rounded bg-black/70 backdrop-blur-sm border border-white/15 p-0.5">
                    {(
                      [
                        { id: 'studio', label: copy.studioLight, Icon: Sun },
                        { id: 'sunset', label: copy.sunsetLight, Icon: Sunset },
                        { id: 'night', label: copy.nightLight, Icon: Moon },
                      ] as const
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLighting(id)}
                        title={`${copy.lightingLabel}: ${label}`}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          lighting === id
                            ? 'bg-[#D69E56] text-[#121417] font-semibold'
                            : 'text-[#DCE0E8] hover:text-white'
                        }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center rounded bg-black/70 backdrop-blur-sm border border-white/15">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((prev) => Math.max(1.05, Number((prev - 0.14).toFixed(2))))
                      }
                      aria-label={copy.zoomOut}
                      className="w-8 h-8 inline-flex items-center justify-center text-white/85 hover:text-[#F2B766] cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span className="px-1 font-mono text-[10px] tabular-nums text-white/90">
                      {zoom.toFixed(1)}×
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((prev) => Math.min(1.9, Number((prev + 0.14).toFixed(2))))
                      }
                      aria-label={copy.zoomIn}
                      className="w-8 h-8 inline-flex items-center justify-center text-white/85 hover:text-[#F2B766] cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setYaw(currentAngle.defaultYaw);
                        setPitch(0);
                        setZoom(1.12);
                      }}
                      aria-label={copy.resetCam}
                      title={copy.resetCam}
                      className="w-8 h-8 border-s border-white/15 inline-flex items-center justify-center text-white/85 hover:text-[#F2B766] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Previous / Next Angle Side Arrows */}
                <button
                  type="button"
                  onClick={() => selectAngle(angleIndex - 1)}
                  aria-label={copy.prevAngle}
                  className="absolute start-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => selectAngle(angleIndex + 1)}
                  aria-label={copy.nextAngle}
                  className="absolute end-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>

                {/* Projected Interactive Camera Hotspots */}
                {currentAngle.hotspots.map((spot) => {
                  const delta = shortestYawDelta(spot.yawDeg, yaw);
                  if (Math.abs(delta) > 68) return null;
                  const xPct = 50 + (delta / 68) * 42;
                  const isSelected = activeHotspotId === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() =>
                        setActiveHotspotId((prev) => (prev === spot.id ? null : spot.id))
                      }
                      style={{ left: `${xPct}%`, top: `${spot.yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold backdrop-blur-md shadow-lg transition-transform duration-150 cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#D69E56] text-[#121417] border-white scale-105'
                          : 'bg-black/72 text-white border-[#D69E56]/70 hover:bg-[#D69E56] hover:text-[#121417]'
                      }`}
                    >
                      <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{spot.label}</span>
                    </button>
                  );
                })}

                {/* Active Hotspot Detail Callout */}
                {activeHotspot && (
                  <div
                    dir={dir}
                    className="absolute bottom-14 start-3 sm:start-4 z-30 max-w-xs rounded-lg bg-[#0E1116]/95 backdrop-blur-md border border-[#D69E56]/60 p-3 shadow-2xl"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-[#F2B766]">{activeHotspot.label}</div>
                      <button
                        type="button"
                        onClick={() => setActiveHotspotId(null)}
                        aria-label="Close hotspot detail"
                        className="text-white/60 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-[#E2E5EA] leading-relaxed">
                      {activeHotspot.detail}
                    </p>
                    {activeHotspot.targetAngleIndex !== undefined && (
                      <button
                        type="button"
                        onClick={() => selectAngle(activeHotspot.targetAngleIndex!)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#F2B766] hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          {copy.switchAngleAction}:{' '}
                          {angles[activeHotspot.targetAngleIndex]?.code}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {/* Top-Down Surround Vehicle FOV Radar (Bottom-End) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:flex absolute bottom-3 end-3 z-20 flex-col items-center gap-1 p-2 rounded-lg bg-black/72 backdrop-blur-sm border border-white/15"
                >
                  <svg viewBox="0 0 64 64" className="w-12 h-12">
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                    {/* Rotating Camera FOV Cone */}
                    <g transform={`rotate(${roundedYaw} 32 32)`}>
                      <path
                        d="M32 32 L18 8 A27 27 0 0 1 46 8 Z"
                        fill="rgba(214,158,86,0.34)"
                        stroke="#F2B766"
                        strokeWidth="1"
                      />
                      <circle cx="32" cy="6" r="2.2" fill="#F2B766" />
                    </g>
                    {/* Minimal Top-Down Car Silhouette */}
                    <rect
                      x="25.5"
                      y="19"
                      width="13"
                      height="26"
                      rx="4"
                      fill="#161B22"
                      stroke="#E2E5EA"
                      strokeWidth="1.2"
                    />
                    <rect x="27.5" y="24" width="9" height="14" rx="2" fill="#D69E56" opacity="0.45" />
                  </svg>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-[#CBD1DB]">
                    {copy.radarLabel}
                  </span>
                </div>

                {/* Bottom Caption & Drag Instruction */}
                <div className="pointer-events-none absolute bottom-3 start-3 z-20 max-w-[calc(100%-6.5rem)]">
                  <div className="text-xs font-medium text-white drop-shadow">
                    {currentAngle.caption}
                  </div>
                  <div className="mt-0.5 text-[10px] text-white/75 flex items-center gap-1.5">
                    <Compass className="w-3 h-3 text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span className="truncate">{copy.dragHint}</span>
                  </div>
                </div>
              </div>

              {/* Video Scrub Timeline & Playback Transport Controls */}
              <div className="px-4 sm:px-5 py-3 bg-[#10141B] border-t border-white/10 space-y-2.5 shrink-0">
                {/* Interactive Scrub Bar with Chapter Ticks */}
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[11px] tabular-nums text-[#F2B766] shrink-0">
                    {formatTimecode(globalElapsedSec)}
                  </span>
                  <div
                    role="slider"
                    tabIndex={0}
                    aria-label="360° camera video timeline"
                    aria-valuemin={0}
                    aria-valuemax={totalDurationSec}
                    aria-valuenow={Math.round(globalElapsedSec)}
                    onClick={handleScrubTimeline}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        setYaw((prev) => normalizeYaw(prev + 15));
                      } else if (e.key === 'ArrowLeft') {
                        setYaw((prev) => normalizeYaw(prev - 15));
                      }
                    }}
                    className="relative flex-1 h-2.5 rounded-full bg-white/12 cursor-pointer overflow-hidden group"
                  >
                    <div
                      style={{ width: `${timelinePct}%` }}
                      className="h-full bg-gradient-to-r from-[#9A5B13] via-[#D69E56] to-[#F2B766] transition-[width] duration-75"
                    />
                    {angles.slice(1).map((ang, idx) => {
                      const pct = ((idx + 1) / angles.length) * 100;
                      return (
                        <span
                          key={`tick-${ang.id}`}
                          aria-hidden="true"
                          style={{ insetInlineStart: `${pct}%` }}
                          className="absolute inset-y-0 w-[1.5px] bg-[#090B0E]/80"
                        />
                      );
                    })}
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-[#A8AFB9] shrink-0">
                    {formatTimecode(totalDurationSec)}
                  </span>
                </div>

                {/* Transport Buttons Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsPlaying((prev) => !prev)}
                      aria-label={isPlaying ? copy.pauseVideo : copy.playVideo}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                      )}
                      <span>{isPlaying ? copy.pauseVideo : copy.playVideo}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAutoSequence((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-md border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        autoSequence
                          ? 'border-[#D69E56]/60 bg-[#D69E56]/15 text-[#F2B766]'
                          : 'border-white/15 bg-white/5 text-[#CBD1DB] hover:text-white'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{autoSequence ? copy.loopAll : copy.lockAngle}</span>
                    </button>
                  </div>

                  {/* Playback Speed Selector */}
                  <div className="flex items-center gap-1 text-[11px]">
                    <span className="text-[#9AA2B0] me-1">{copy.speedLabel}:</span>
                    {([0.5, 1, 1.8] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`px-2 py-1 rounded font-mono tabular-nums text-[11px] transition-colors cursor-pointer ${
                          playbackSpeed === spd
                            ? 'bg-white text-[#121417] font-bold'
                            : 'bg-white/6 text-[#CBD1DB] hover:bg-white/14'
                        }`}
                      >
                        {spd}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4 Camera Channel Selector Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {angles.map((ang, idx) => {
                    const isCurrent = idx === angleIndex;
                    return (
                      <button
                        key={ang.id}
                        type="button"
                        onClick={() => selectAngle(idx)}
                        className={`group flex items-center gap-2.5 p-1.5 rounded-lg border text-start transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#1D222B] border-[#D69E56] text-white'
                            : 'bg-[#0B0E13] border-white/10 text-[#B4BCC8] hover:border-white/30 hover:text-white'
                        }`}
                      >
                        <span className="w-12 h-9 rounded overflow-hidden bg-black shrink-0 border border-white/10">
                          <img
                            src={ang.image}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span
                            className={`block font-mono text-[9.5px] font-semibold ${
                              isCurrent ? 'text-[#F2B766]' : 'text-[#8E96A4]'
                            }`}
                          >
                            {ang.code} · {ang.durationSec}s
                          </span>
                          <span className="block text-[11px] font-semibold truncate mt-0.5">
                            {ang.title}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer with Live Price, Direct Cars Desk Call & Actions */}
        <div className="px-4 sm:px-5 py-3 bg-[#090B0E] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {priceDisplay && (
              <div>
                <span className="font-mono font-bold text-[#F2B766] tabular-nums">
                  {priceDisplay}
                </span>
                {priceUnit && (
                  <span className="text-[#A8AFB9] ms-1.5 text-[11px]">{priceUnit}</span>
                )}
              </div>
            )}
            <a
              href={PREMIUM_CARS_CONTACT.phoneHref}
              className="inline-flex items-center gap-1.5 text-[#CBD1DB] hover:text-[#F2B766] transition-colors whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
              <span>{copy.deskCallPrefix}:</span>
              <span className="font-semibold text-white">{PREMIUM_CARS_CONTACT.name}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span dir="ltr" className="font-mono tabular-nums">
                {PREMIUM_CARS_CONTACT.phoneDisplay}
              </span>
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const chosen = item;
                onClose();
                onInspectSpecs(chosen);
              }}
              className="px-3.5 py-2 min-h-[38px] rounded-md border border-white/20 hover:border-[#D69E56] text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {copy.fullSpecs}
            </button>
            <button
              type="button"
              onClick={() => {
                const chosen = item;
                onClose();
                onInquireItem(chosen);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{copy.bookAction}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
