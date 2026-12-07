import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  MapPin,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Sun,
  Sunrise,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CatalogItem, REAL_ESTATE_CONTACT } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import { CatalogItem3DViewport } from './CatalogItem3DViewport';

interface RealEstateWalkthroughModalProps {
  item: CatalogItem | null;
  onClose: () => void;
  onInspectSpecs: (item: CatalogItem) => void;
  onInquireItem: (item: CatalogItem) => void;
}

type LightingPreset = 'daylight' | 'golden' | 'twilight';
type TourMode = 'panorama' | 'model3d';

interface WalkthroughHotspot {
  id: string;
  label: string;
  detail: string;
  metric?: string;
  /** Horizontal yaw angle in degrees (0..360) */
  yaw: number;
  /** Vertical pitch offset in % (-28..28, 0 = horizon) */
  pitchPct: number;
  /** Optional index of another stop to teleport to */
  targetStopIndex?: number;
}

interface WalkthroughStop {
  id: string;
  name: string;
  zoneTag: string;
  caption: string;
  image: string;
  initialYaw: number;
  /** Coordinates on the mini-map diagram (0..100) */
  mapX: number;
  mapY: number;
  hotspots: WalkthroughHotspot[];
}

interface ModalCopy {
  kicker: string;
  modePanorama: string;
  modeModel3d: string;
  dragHint: string;
  autoPanOn: string;
  autoPanPaused: string;
  resetView: string;
  daylight: string;
  golden: string;
  twilight: string;
  stopsLabel: string;
  miniMapTitle: string;
  goToZone: string;
  prevStop: string;
  nextStop: string;
  inspectSpecs: string;
  bookVisit: string;
  closeAria: string;
  simulatedNote: string;
  headingLabel: string;
  zoomInAria: string;
  zoomOutAria: string;
  fullscreenAria: string;
  cardinals: readonly [string, string, string, string, string, string, string, string];
}

const COPY: Record<'en' | 'hi' | 'ar', ModalCopy> = {
  en: {
    kicker: 'Simulated Interactive 360° Virtual Walkthrough',
    modePanorama: '360° Tour',
    modeModel3d: '3D Model',
    dragHint: 'Drag to look 360° · Scroll to zoom · Click pins for details',
    autoPanOn: 'Auto-Pan',
    autoPanPaused: 'Paused',
    resetView: 'Reset View',
    daylight: 'Daylight',
    golden: 'Golden Hour',
    twilight: 'Twilight',
    stopsLabel: 'Tour Stops',
    miniMapTitle: 'Site Map',
    goToZone: 'Move to stop',
    prevStop: 'Previous stop',
    nextStop: 'Next stop',
    inspectSpecs: 'Full Specs',
    bookVisit: 'Schedule Site Visit',
    closeAria: 'Close virtual walkthrough modal',
    simulatedNote: 'Simulated panoramic preview · On-site inspection arranged on request',
    headingLabel: 'HDG',
    zoomInAria: 'Zoom in',
    zoomOutAria: 'Zoom out',
    fullscreenAria: 'Toggle expanded viewport',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
  hi: {
    kicker: 'सिम्युलेटेड इंटरैक्टिव 360° वर्चुअल वॉकथ्रू',
    modePanorama: '360° टूर',
    modeModel3d: '3D मॉडल',
    dragHint: '360° देखने के लिए ड्रैग करें · ज़ूम के लिए स्क्रॉल करें · विवरण के लिए पिन क्लिक करें',
    autoPanOn: 'ऑटो-पैन',
    autoPanPaused: 'रुका हुआ',
    resetView: 'रीसेट',
    daylight: 'दिन',
    golden: 'गोल्डन आवर',
    twilight: 'संध्या',
    stopsLabel: 'टूर स्टॉप',
    miniMapTitle: 'साइट मैप',
    goToZone: 'इस ज़ोन में जाएँ',
    prevStop: 'पिछला स्टॉप',
    nextStop: 'अगला स्टॉप',
    inspectSpecs: 'पूरे विनिर्देश',
    bookVisit: 'साइट विज़िट बुक करें',
    closeAria: 'वर्चुअल वॉकथ्रू बंद करें',
    simulatedNote: 'सिम्युलेटेड पैनोरमिक प्रीव्यू · अनुरोध पर प्रत्यक्ष साइट विज़िट उपलब्ध',
    headingLabel: 'दिशा',
    zoomInAria: 'ज़ूम इन',
    zoomOutAria: 'ज़ूम आउट',
    fullscreenAria: 'विस्तारित व्यू टॉगल करें',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
  ar: {
    kicker: 'جولة افتراضية تفاعلية محاكاة 360°',
    modePanorama: 'جولة 360°',
    modeModel3d: 'نموذج 3D',
    dragHint: 'اسحب للالتفاف 360° · مرّر للتكبير · انقر على النقاط للتفاصيل',
    autoPanOn: 'تدوير تلقائي',
    autoPanPaused: 'متوقف',
    resetView: 'إعادة ضبط',
    daylight: 'نهار',
    golden: 'ساعة ذهبية',
    twilight: 'غسق',
    stopsLabel: 'محطات الجولة',
    miniMapTitle: 'مخطط الموقع',
    goToZone: 'انتقل للمحطة',
    prevStop: 'المحطة السابقة',
    nextStop: 'المحطة التالية',
    inspectSpecs: 'المواصفات الكاملة',
    bookVisit: 'حجز زيارة ميدانية',
    closeAria: 'إغلاق الجولة الافتراضية',
    simulatedNote: 'معاينة بانورامية محاكاة · تتوفر معاينة ميدانية مباشرة عند الطلب',
    headingLabel: 'اتجاه',
    zoomInAria: 'تكبير',
    zoomOutAria: 'تصغير',
    fullscreenAria: 'تبديل العرض الموسّع',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
};

function normalizeYaw(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function shortestYawDelta(targetYaw: number, currentYaw: number): number {
  let diff = normalizeYaw(targetYaw) - normalizeYaw(currentYaw);
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

function buildStopsForProperty(item: CatalogItem): WalkthroughStop[] {
  const key = `${item.id} ${item.title} ${item.subtitle}`.toLowerCase();
  const s0 = item.specs[0];
  const s1 = item.specs[1];
  const s2 = item.specs[2];
  const s3 = item.specs[3];

  // Villa / Private Residence
  if (key.includes('villa') && !key.includes('plot') && !key.includes('layout')) {
    return [
      {
        id: 'facade',
        name: 'Arrival Court & Facade',
        zoneTag: 'Zone 01 · Entry',
        caption: 'Double-glazed architectural limestone facade with private EV-ready stone driveway.',
        image: item.image,
        initialYaw: 25,
        mapX: 22,
        mapY: 74,
        hotspots: [
          {
            id: 'hs-1',
            label: s2?.label ?? 'Exterior Finishes',
            detail: s2?.value ?? 'Italian Travertine & Double-Glazed Facade',
            metric: 'Architectural Grade',
            yaw: 22,
            pitchPct: -4,
          },
          {
            id: 'hs-2',
            label: 'Private Courtyard Access',
            detail: 'Step inside toward the landscaped courtyard garden and indoor-outdoor living pavilion.',
            yaw: 112,
            pitchPct: 6,
            targetStopIndex: 1,
          },
          {
            id: 'hs-3',
            label: s0?.label ?? 'Built-Up Extent',
            detail: s0?.value ?? item.priceOrRate,
            metric: item.availability,
            yaw: 258,
            pitchPct: -6,
          },
        ],
      },
      {
        id: 'courtyard',
        name: 'Courtyard & Villa Cluster',
        zoneTag: 'Zone 02 · Grounds',
        caption: 'Walled landscaped greenery with automated irrigation and quiet diplomatic enclave views.',
        image: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
        initialYaw: 70,
        mapX: 52,
        mapY: 50,
        hotspots: [
          {
            id: 'hs-c1',
            label: s1?.label ?? 'Residence Layout',
            detail: s1?.value ?? '4 En-Suite Bedrooms + Study + Staff Wing',
            yaw: 65,
            pitchPct: -2,
          },
          {
            id: 'hs-c2',
            label: 'Private Boulevard Approach',
            detail: 'Inspect gated avenue widths, stone-curbed drainage, and neighborhood setting.',
            yaw: 185,
            pitchPct: 8,
            targetStopIndex: 2,
          },
          {
            id: 'hs-c3',
            label: 'Back to Main Entry',
            detail: 'Return to the arrival portico and facade perspective.',
            yaw: 315,
            pitchPct: 4,
            targetStopIndex: 0,
          },
        ],
      },
      {
        id: 'avenue',
        name: 'Enclave Avenue & Plots',
        zoneTag: 'Zone 03 · Perimeter',
        caption: 'Wide blacktop internal drives with underground utilities and 24/7 perimeter monitoring.',
        image: '/src/assets/images/realestate_devanahalli_villa_plots_1795721367251.jpg',
        initialYaw: 145,
        mapX: 78,
        mapY: 62,
        hotspots: [
          {
            id: 'hs-a1',
            label: s3?.label ?? 'Handover & OC',
            detail: s3?.value ?? 'Completed · Occupation Certificate Issued',
            metric: 'Verified Title',
            yaw: 142,
            pitchPct: -3,
          },
          {
            id: 'hs-a2',
            label: 'City Corridor Panorama',
            detail: 'View broader connectivity toward the business district skyline.',
            yaw: 245,
            pitchPct: -8,
            targetStopIndex: 3,
          },
        ],
      },
      {
        id: 'skyline',
        name: 'Corridor & Skyline Horizon',
        zoneTag: 'Zone 04 · Outlook',
        caption: `Elevated orientation across ${item.locationOrScope} with clear title dossier ready.`,
        image: '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
        initialYaw: 210,
        mapX: 54,
        mapY: 22,
        hotspots: [
          {
            id: 'hs-s1',
            label: 'Legal & Registration',
            detail: item.highlights[2] ?? 'Independent title audit ready for immediate registration.',
            yaw: 205,
            pitchPct: 0,
          },
          {
            id: 'hs-s2',
            label: 'Return to Arrival Court',
            detail: 'Restart 360° walkthrough from the residence entry.',
            yaw: 340,
            pitchPct: 6,
            targetStopIndex: 0,
          },
        ],
      },
    ];
  }

  // Commercial Corporate Floor / Tower
  if (key.includes('corporate') || key.includes('annex') || key.includes('crest')) {
    return [
      {
        id: 'exterior',
        name: 'Tower Facade & Portico',
        zoneTag: 'Zone 01 · Exterior',
        caption: 'Glass and limestone Grade-A curtain wall with dedicated executive drop-off lobby.',
        image: item.image,
        initialYaw: 30,
        mapX: 26,
        mapY: 72,
        hotspots: [
          {
            id: 'hs-ce1',
            label: s1?.label ?? 'Building Grade',
            detail: s1?.value ?? 'LEED Gold Certified · 24/7 DG Backup',
            metric: 'Grade-A',
            yaw: 28,
            pitchPct: -10,
          },
          {
            id: 'hs-ce2',
            label: 'CBD Skyline & Approach',
            detail: 'Pan to the surrounding commercial corridor and rapid transit frontage.',
            yaw: 132,
            pitchPct: -2,
            targetStopIndex: 1,
          },
          {
            id: 'hs-ce3',
            label: s0?.label ?? 'Carpet Area',
            detail: s0?.value ?? '24,500 sq ft Contiguous Floorplate',
            yaw: 282,
            pitchPct: 4,
          },
        ],
      },
      {
        id: 'skyline',
        name: 'Business Corridor Panorama',
        zoneTag: 'Zone 02 · Horizon',
        caption: 'Panoramic CBD orientation highlighting neighboring enterprise towers and road links.',
        image: '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
        initialYaw: 95,
        mapX: 52,
        mapY: 32,
        hotspots: [
          {
            id: 'hs-cs1',
            label: 'Floorplate Specification',
            detail: item.highlights[0] ?? 'Column-free corner floorplate with 4.1m clearance.',
            metric: '4.1m Clear',
            yaw: 96,
            pitchPct: -4,
          },
          {
            id: 'hs-cs2',
            label: 'Campus & Parking Wing',
            detail: 'Inspect dedicated covered bay circulation and multi-tenant block.',
            yaw: 215,
            pitchPct: 7,
            targetStopIndex: 2,
          },
        ],
      },
      {
        id: 'campus',
        name: 'Enterprise Campus & Access',
        zoneTag: 'Zone 03 · Mobility',
        caption: 'Direct arterial driveway serving private elevator cores and 38 covered parking bays.',
        image: '/src/assets/images/hero_mahi_enterprise_1795516596064.jpg',
        initialYaw: 170,
        mapX: 76,
        mapY: 66,
        hotspots: [
          {
            id: 'hs-cc1',
            label: s2?.label ?? 'Parking Allocation',
            detail: s2?.value ?? '38 Dedicated Covered Bays',
            yaw: 168,
            pitchPct: 5,
          },
          {
            id: 'hs-cc2',
            label: 'Highway Link & Expansion',
            detail: 'Review arterial corridor connectivity to airport and ring road.',
            yaw: 280,
            pitchPct: 0,
            targetStopIndex: 3,
          },
        ],
      },
      {
        id: 'corridor',
        name: 'Airport Highway Link',
        zoneTag: 'Zone 04 · Connectivity',
        caption: 'Dual-carriageway access connecting the corporate annex to Bangalore growth corridors.',
        image: '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg',
        initialYaw: 240,
        mapX: 46,
        mapY: 82,
        hotspots: [
          {
            id: 'hs-cl1',
            label: s3?.label ?? 'Tenure Options',
            detail: s3?.value ?? '5+4 Year Corporate Lease or Outright Sale',
            yaw: 242,
            pitchPct: -2,
          },
          {
            id: 'hs-cl2',
            label: 'Return to Tower Facade',
            detail: 'Jump back to the main limestone & glass entry.',
            yaw: 40,
            pitchPct: 2,
            targetStopIndex: 0,
          },
        ],
      },
    ];
  }

  // Warehouse / Industrial Logistics Hub or Industrial Land
  if (key.includes('logistics') || key.includes('warehouse') || key.includes('industrial')) {
    return [
      {
        id: 'primary',
        name: 'Primary Site Panorama',
        zoneTag: 'Zone 01 · Main View',
        caption: item.subtitle,
        image: item.image,
        initialYaw: 35,
        mapX: 25,
        mapY: 68,
        hotspots: [
          {
            id: 'hs-i1',
            label: s0?.label ?? 'Total Area',
            detail: s0?.value ?? item.priceOrRate,
            metric: item.referenceCode,
            yaw: 32,
            pitchPct: -2,
          },
          {
            id: 'hs-i2',
            label: 'Freight & Dock Terminal',
            detail: 'Inspect multi-axle apron turning radius and dock infrastructure.',
            yaw: 130,
            pitchPct: 5,
            targetStopIndex: 1,
          },
          {
            id: 'hs-i3',
            label: s1?.label ?? 'Conversion / Clear Height',
            detail: s1?.value ?? item.availability,
            yaw: 270,
            pitchPct: -6,
          },
        ],
      },
      {
        id: 'terminal',
        name: 'Freight Yard & Apron',
        zoneTag: 'Zone 02 · Operations',
        caption: 'Heavy-load turning yard designed for 40-ft container and multi-axle dispatch.',
        image: '/src/assets/images/exports_logistics_terminal_1795528038226.jpg',
        initialYaw: 115,
        mapX: 54,
        mapY: 42,
        hotspots: [
          {
            id: 'hs-it1',
            label: s2?.label ?? 'Access & Loading',
            detail: s2?.value ?? 'Direct multi-axle freight movement',
            yaw: 112,
            pitchPct: 2,
          },
          {
            id: 'hs-it2',
            label: 'Boundary & Leveled Parcel',
            detail: 'Review compacted perimeter terrain and precast boundary wall.',
            yaw: 225,
            pitchPct: 6,
            targetStopIndex: 2,
          },
        ],
      },
      {
        id: 'parcel',
        name: 'Boundary Wall & Utilities',
        zoneTag: 'Zone 03 · Perimeter',
        caption: 'Single-owner demarcated industrial layout with 3-phase power and zero waterlogging.',
        image:
          item.image === '/src/assets/images/realestate_devanahalli_industrial_land_1795721367632.jpg'
            ? '/src/assets/images/hero_mahi_enterprise_1795516596064.jpg'
            : '/src/assets/images/realestate_devanahalli_industrial_land_1795721367632.jpg',
        initialYaw: 195,
        mapX: 78,
        mapY: 66,
        hotspots: [
          {
            id: 'hs-ip1',
            label: s3?.label ?? 'Power & Utilities',
            detail: s3?.value ?? 'Dedicated industrial power & security boundary',
            yaw: 192,
            pitchPct: -3,
          },
          {
            id: 'hs-ip2',
            label: 'Highway Frontage Corridor',
            detail: 'View link road toward NH-44 / STRR freight network.',
            yaw: 310,
            pitchPct: 0,
            targetStopIndex: 3,
          },
        ],
      },
      {
        id: 'highway',
        name: 'Expressway Link Approach',
        zoneTag: 'Zone 04 · Corridor',
        caption: `Direct arterial connectivity from ${item.locationOrScope}.`,
        image: '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg',
        initialYaw: 270,
        mapX: 48,
        mapY: 22,
        hotspots: [
          {
            id: 'hs-ih1',
            label: 'Title & Clearance',
            detail: item.highlights[2] ?? 'Clear revenue records ready for institutional due diligence.',
            yaw: 268,
            pitchPct: 0,
          },
          {
            id: 'hs-ih2',
            label: 'Back to Primary Panorama',
            detail: 'Return to Zone 01 main view.',
            yaw: 65,
            pitchPct: 5,
            targetStopIndex: 0,
          },
        ],
      },
    ];
  }

  // Farmland / Orchard
  if (key.includes('farm') || key.includes('orchard') || key.includes('nandi')) {
    return [
      {
        id: 'orchard',
        name: 'Coconut & Mango Grove',
        zoneTag: 'Zone 01 · Orchard',
        caption: 'Mature plantation rows framed by Nandi Hills foothills with automated drip lines.',
        image: item.image,
        initialYaw: 20,
        mapX: 28,
        mapY: 64,
        hotspots: [
          {
            id: 'hs-f1',
            label: s1?.label ?? 'Plantation Mix',
            detail: s1?.value ?? 'Mature Coconut Palms, Mango & Silver Oak',
            metric: 'Freehold',
            yaw: 18,
            pitchPct: -4,
          },
          {
            id: 'hs-f2',
            label: 'Demarcated Boundary Lots',
            detail: 'Survey adjacent estate access roads and stone-fenced lot lines.',
            yaw: 135,
            pitchPct: 6,
            targetStopIndex: 1,
          },
          {
            id: 'hs-f3',
            label: s2?.label ?? 'Water & Irrigation',
            detail: s2?.value ?? 'Yielding Borewells & Automated Drip Network',
            yaw: 262,
            pitchPct: 8,
          },
        ],
      },
      {
        id: 'roads',
        name: 'Internal Estate Roads',
        zoneTag: 'Zone 02 · Access',
        caption: 'Demarcated freehold 1.5 to 3.0 acre lots with dry-stone fencing and caretaker gate.',
        image: '/src/assets/images/realestate_devanahalli_villa_plots_1795721367251.jpg',
        initialYaw: 110,
        mapX: 60,
        mapY: 48,
        hotspots: [
          {
            id: 'hs-fr1',
            label: s0?.label ?? 'Lot Sizes',
            detail: s0?.value ?? '1.5 Acres to 3.0 Acres Freehold',
            yaw: 108,
            pitchPct: 2,
          },
          {
            id: 'hs-fr2',
            label: 'Retreat Villa Concept',
            detail: 'Preview architectural farmhouse scale suitable for estate acreage.',
            yaw: 225,
            pitchPct: -2,
            targetStopIndex: 2,
          },
        ],
      },
      {
        id: 'retreat',
        name: 'Weekend Estate Setting',
        zoneTag: 'Zone 03 · Lifestyle',
        caption: 'Peaceful countryside retreat ambience just 18 minutes off the airport expressway.',
        image: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
        initialYaw: 190,
        mapX: 74,
        mapY: 74,
        hotspots: [
          {
            id: 'hs-fv1',
            label: 'Managed Supervision',
            detail: item.highlights[1] ?? '24/7 caretaker supervision and drip irrigation installed.',
            yaw: 188,
            pitchPct: -3,
          },
          {
            id: 'hs-fv2',
            label: 'Highway Approach',
            detail: 'Check approach route back to BB Road (NH-44).',
            yaw: 315,
            pitchPct: 4,
            targetStopIndex: 3,
          },
        ],
      },
      {
        id: 'approach',
        name: 'Airport Highway Approach',
        zoneTag: 'Zone 04 · Connectivity',
        caption: s3?.value ?? '18 Mins from Airport Highway & BB Road',
        image: '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg',
        initialYaw: 275,
        mapX: 44,
        mapY: 24,
        hotspots: [
          {
            id: 'hs-fa1',
            label: 'RTC / Pahani Verified',
            detail: item.highlights[2] ?? 'Clear agricultural sale deed and family-tree verification.',
            yaw: 274,
            pitchPct: 0,
          },
          {
            id: 'hs-fa2',
            label: 'Return to Orchard',
            detail: 'Jump back to Zone 01 coconut & mango grove.',
            yaw: 55,
            pitchPct: 4,
            targetStopIndex: 0,
          },
        ],
      },
    ];
  }

  // Default: Highway Commercial Land & Gated Villa Plots
  return [
    {
      id: 'frontage',
      name: 'Main Frontage & Entry',
      zoneTag: 'Zone 01 · Frontage',
      caption: item.subtitle,
      image: item.image,
      initialYaw: 28,
      mapX: 24,
      mapY: 70,
      hotspots: [
        {
          id: 'hs-l1',
          label: s0?.label ?? 'Land Extent',
          detail: s0?.value ?? item.priceOrRate,
          metric: item.referenceCode,
          yaw: 26,
          pitchPct: -2,
        },
        {
          id: 'hs-l2',
          label: 'Internal Roads & Layout',
          detail: 'Move deeper into the demarcated parcel and boundary lines.',
          yaw: 132,
          pitchPct: 6,
          targetStopIndex: 1,
        },
        {
          id: 'hs-l3',
          label: s1?.label ?? 'Approvals & Frontage',
          detail: s1?.value ?? item.availability,
          yaw: 268,
          pitchPct: -4,
        },
      ],
    },
    {
      id: 'layout',
      name: 'Demarcated Layout & Roads',
      zoneTag: 'Zone 02 · Interior',
      caption: 'Level surveyed ground with clear stone curbing, underground utilities, and drainage.',
      image:
        item.image === '/src/assets/images/realestate_devanahalli_villa_plots_1795721367251.jpg'
          ? '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg'
          : '/src/assets/images/realestate_devanahalli_villa_plots_1795721367251.jpg',
      initialYaw: 118,
      mapX: 55,
      mapY: 48,
      hotspots: [
        {
          id: 'hs-ll1',
          label: s2?.label ?? 'Zoning & Infrastructure',
          detail: s2?.value ?? 'BIAPPA & A-Khata Cleared',
          yaw: 115,
          pitchPct: 2,
        },
        {
          id: 'hs-ll2',
          label: 'Perimeter Boundary Survey',
          detail: 'Inspect level terrain and contiguous boundary wall alignment.',
          yaw: 228,
          pitchPct: 5,
          targetStopIndex: 2,
        },
      ],
    },
    {
      id: 'boundary',
      name: 'Boundary & Surrounding Belt',
      zoneTag: 'Zone 03 · Perimeter',
      caption: 'Contiguous compound demarcation with clean revenue sketch and survey verification.',
      image: '/src/assets/images/realestate_devanahalli_industrial_land_1795721367632.jpg',
      initialYaw: 205,
      mapX: 78,
      mapY: 66,
      hotspots: [
        {
          id: 'hs-lb1',
          label: s3?.label ?? 'Title & Connectivity',
          detail: s3?.value ?? item.availability,
          yaw: 204,
          pitchPct: -2,
        },
        {
          id: 'hs-lb2',
          label: 'Growth Corridor Outlook',
          detail: 'Explore regional airport & commercial development horizon.',
          yaw: 315,
          pitchPct: -5,
          targetStopIndex: 3,
        },
      ],
    },
    {
      id: 'horizon',
      name: 'Development Corridor Horizon',
      zoneTag: 'Zone 04 · Outlook',
      caption: `${item.locationOrScope} · ${item.highlights[0] ?? ''}`,
      image: '/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg',
      initialYaw: 290,
      mapX: 48,
      mapY: 22,
      hotspots: [
        {
          id: 'hs-lh1',
          label: 'Dossier Ready',
          detail: item.highlights[2] ?? 'Complete legal title dossier and boundary sketch ready.',
          yaw: 288,
          pitchPct: 0,
        },
        {
          id: 'hs-lh2',
          label: 'Back to Main Frontage',
          detail: 'Restart 360° tour at the primary approach.',
          yaw: 65,
          pitchPct: 4,
          targetStopIndex: 0,
        },
      ],
    },
  ];
}

const LIGHTING_FILTER: Record<LightingPreset, string> = {
  daylight: 'brightness(1.03) contrast(1.04) saturate(1.06)',
  golden: 'brightness(0.98) contrast(1.07) saturate(1.22) sepia(0.18)',
  twilight: 'brightness(0.76) contrast(1.16) saturate(1.12) hue-rotate(-8deg)',
};

export function RealEstateWalkthroughModal({
  item,
  onClose,
  onInspectSpecs,
  onInquireItem,
}: RealEstateWalkthroughModalProps) {
  const { language, t } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const copy = COPY[language] ?? COPY.en;

  const stops = useMemo(() => (item ? buildStopsForProperty(item) : []), [item]);

  const [tourMode, setTourMode] = useState<TourMode>('panorama');
  const [stopIndex, setStopIndex] = useState(0);
  const [yaw, setYaw] = useState(25);
  const [pitch, setPitch] = useState(0); // -14..14
  const [zoom, setZoom] = useState(1.18); // 1.05..1.85
  const [autoPan, setAutoPan] = useState(true);
  const [lighting, setLighting] = useState<LightingPreset>('daylight');
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [transitioning, setTransitioning] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    velocityX: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    velocityX: 0,
    moved: false,
  });

  // Reset modal state when opening a new property
  useEffect(() => {
    if (!item) return;
    const initialStops = buildStopsForProperty(item);
    setTourMode('panorama');
    setStopIndex(0);
    setYaw(initialStops[0]?.initialYaw ?? 25);
    setPitch(0);
    setZoom(1.18);
    setAutoPan(!prefersReducedMotion);
    setLighting('daylight');
    setActiveHotspotId(null);
    setExpanded(false);
    setTransitioning(false);
  }, [item, prefersReducedMotion]);

  const jumpToStop = useCallback(
    (nextIdx: number) => {
      if (stops.length === 0) return;
      const wrapped = ((nextIdx % stops.length) + stops.length) % stops.length;
      setActiveHotspotId(null);
      if (prefersReducedMotion) {
        setStopIndex(wrapped);
        setYaw(stops[wrapped].initialYaw);
        setPitch(0);
        return;
      }
      setTransitioning(true);
      window.setTimeout(() => {
        setStopIndex(wrapped);
        setYaw(stops[wrapped].initialYaw);
        setPitch(0);
        setTransitioning(false);
      }, 170);
    },
    [stops, prefersReducedMotion]
  );

  // Keyboard navigation: Escape closes, arrows pan 360°, +/- zoom
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (activeHotspotId) {
          setActiveHotspotId(null);
        } else {
          onClose();
        }
        return;
      }
      if (tourMode !== 'panorama') return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setAutoPan(false);
        setYaw((prev) => normalizeYaw(prev + 12));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setAutoPan(false);
        setYaw((prev) => normalizeYaw(prev - 12));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setPitch((prev) => Math.max(-14, prev - 3));
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setPitch((prev) => Math.min(14, prev + 3));
      } else if (event.key === '+' || event.key === '=') {
        setZoom((prev) => Math.min(1.85, Number((prev + 0.14).toFixed(2))));
      } else if (event.key === '-') {
        setZoom((prev) => Math.max(1.05, Number((prev - 0.14).toFixed(2))));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, tourMode, activeHotspotId, onClose]);

  // Smooth auto-pan & drag inertia loop
  useEffect(() => {
    if (!item || tourMode !== 'panorama') return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragRef.current.active) {
        if (Math.abs(dragRef.current.velocityX) > 0.08) {
          const delta = dragRef.current.velocityX;
          dragRef.current.velocityX *= 0.91;
          setYaw((prev) => normalizeYaw(prev - delta));
        } else if (autoPan && !prefersReducedMotion && !activeHotspotId) {
          setYaw((prev) => normalizeYaw(prev + dt * 7.5));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [item, tourMode, autoPan, prefersReducedMotion, activeHotspotId]);

  if (!item || typeof document === 'undefined') {
    return null;
  }

  const activeStop = stops[stopIndex] ?? stops[0];
  const roundedYaw = Math.round(normalizeYaw(yaw)) % 360;
  const cardinal = copy.cardinals[Math.round(roundedYaw / 45) % 8];
  const activeHotspot =
    activeStop?.hotspots.find((hs) => hs.id === activeHotspotId) ?? null;

  // Seamless 360° background offset (one full mirrored cycle = 200% track width)
  // Using 3 adjacent panels (normal, mirrored, normal) guarantees zero hard seam when wrapping 0° ↔ 360°
  const yawFraction = normalizeYaw(yaw) / 360; // 0..1
  const stripTranslatePct = -(yawFraction * 66.6667); // loops cleanly across 2 panels of a 3-panel strip
  const pitchTranslatePct = -pitch * 0.48;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, a')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      velocityX: 0,
      moved: false,
    };
    setIsDragging(true);
    setAutoPan(false);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
    if (
      Math.abs(event.clientX - dragRef.current.startX) > 4 ||
      Math.abs(event.clientY - dragRef.current.startY) > 4
    ) {
      dragRef.current.moved = true;
    }

    const yawStep = (dx / Math.max(360, stageRef.current?.clientWidth ?? 800)) * 185;
    dragRef.current.velocityX = yawStep * 0.85;
    setYaw((prev) => normalizeYaw(prev - yawStep));
    setPitch((prev) => Math.max(-14, Math.min(14, prev - dy * 0.06)));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId !== event.pointerId) return;
    if (!dragRef.current.moved) {
      setActiveHotspotId(null);
    }
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (tourMode !== 'panorama') return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.08 : -0.08;
    setZoom((prev) => Math.max(1.05, Math.min(1.85, Number((prev + delta).toFixed(2)))));
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="walkthrough-modal-title"
      dir={dir}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/82 backdrop-blur-[3px] print:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`dark-keep-bg dark-keep-text bg-[#0F1216] text-[#F7F7F4] border border-[#D69E56]/45 rounded-xl w-full flex flex-col shadow-2xl overflow-hidden transition-[max-width,max-height] duration-200 ${
          expanded ? 'max-w-[96vw] max-h-[96vh]' : 'max-w-5xl max-h-[92vh]'
        }`}
      >
        {/* Top Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#12161C] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#F2B766]">
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.kicker}</span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="font-mono text-[#CBD1DB] tabular-nums">{item.referenceCode}</span>
            </div>
            <h3
              id="walkthrough-modal-title"
              className="font-display text-base sm:text-lg font-bold text-white tracking-tight truncate mt-0.5"
            >
              {item.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Mode Switcher: 360° Panorama Tour vs 3D Scale Model */}
            <div
              role="tablist"
              aria-label="Walkthrough view mode"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0A0C0F] border border-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tourMode === 'panorama'}
                onClick={() => setTourMode('panorama')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tourMode === 'panorama'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#CBD1DB] hover:text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.modePanorama}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tourMode === 'model3d'}
                onClick={() => setTourMode('model3d')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[30px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  tourMode === 'model3d'
                    ? 'bg-[#D69E56] text-[#121417]'
                    : 'text-[#CBD1DB] hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.modeModel3d}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={copy.fullscreenAria}
              title={copy.fullscreenAria}
              className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-md text-[#CBD1DB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeAria}
              className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#CBD1DB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Interactive Viewport */}
        {tourMode === 'model3d' ? (
          <div className="flex-1 overflow-y-auto bg-[#0B0D10]">
            <CatalogItem3DViewport item={item} />
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* 360° Panorama Stage */}
            <div
              ref={stageRef}
              dir="ltr"
              tabIndex={0}
              aria-label={`${item.title} — ${activeStop.name} — ${copy.dragHint}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              className={`relative w-full ${
                expanded ? 'h-[58vh] sm:h-[65vh]' : 'h-[320px] sm:h-[430px] lg:h-[470px]'
              } bg-[#07090C] overflow-hidden select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D69E56] ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {/* Seamless 3-Panel Mirrored Panoramic Strip (wraps smoothly across 0°–360°) */}
              <div
                style={{
                  transform: `scale(${zoom}) translate3d(0, ${pitchTranslatePct}%, 0)`,
                  filter: LIGHTING_FILTER[lighting],
                }}
                className={`absolute inset-0 will-change-transform transition-opacity duration-200 ${
                  transitioning ? 'opacity-25' : 'opacity-100'
                }`}
              >
                <div
                  style={{
                    transform: `translate3d(${stripTranslatePct}%, 0, 0)`,
                  }}
                  className="flex h-full w-[300%] will-change-transform"
                >
                  {[0, 1, 2].map((panelIdx) => (
                    <div key={`${activeStop.id}-${panelIdx}`} className="w-1/3 h-full shrink-0 overflow-hidden">
                      <img
                        src={activeStop.image}
                        alt={panelIdx === 0 ? `${item.title} — ${activeStop.name}` : ''}
                        aria-hidden={panelIdx > 0 ? true : undefined}
                        draggable={false}
                        className={`w-full h-full object-cover object-center block pointer-events-none ${
                          panelIdx === 1 ? '-scale-x-100' : ''
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Subtle Golden Hour / Twilight Atmospheric Vignette */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${
                  lighting === 'twilight'
                    ? 'bg-gradient-to-t from-[#081020]/70 via-transparent to-[#0B1528]/45'
                    : lighting === 'golden'
                      ? 'bg-gradient-to-t from-[#1A1208]/55 via-[#D69E56]/8 to-[#1A1208]/25'
                      : 'bg-gradient-to-t from-black/55 via-transparent to-black/25'
                }`}
              />

              {/* Subtle Center 360° Horizon Reticle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"
              />

              {/* Projected Interactive Spatial Hotspots */}
              {activeStop.hotspots.map((hs) => {
                const delta = shortestYawDelta(hs.yaw, yaw);
                const fovHalf = 68 / Math.max(1, zoom * 0.85);
                if (Math.abs(delta) > fovHalf) return null;
                const leftPct = 50 + (delta / fovHalf) * 46;
                const topPct = 50 + hs.pitchPct - pitch * 0.9;
                const isSelected = activeHotspotId === hs.id;
                const isNav = hs.targetStopIndex !== undefined;

                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAutoPan(false);
                      setActiveHotspotId(isSelected ? null : hs.id);
                    }}
                    style={{
                      left: `${leftPct}%`,
                      top: `${Math.max(16, Math.min(82, topPct))}%`,
                    }}
                    aria-label={hs.label}
                    aria-expanded={isSelected}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold shadow-xl backdrop-blur-md transition-transform duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isSelected
                        ? 'bg-[#D69E56] text-[#121417] border-white scale-105'
                        : isNav
                          ? 'bg-[#121417]/90 hover:bg-[#D69E56] text-[#F7F7F4] hover:text-[#121417] border-[#D69E56]/85'
                          : 'bg-[#121417]/88 hover:bg-[#1E242D] text-[#F7F7F4] border-white/35 hover:border-[#D69E56]'
                    }`}
                  >
                    {isNav ? (
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <MapPin
                        className={`w-3 h-3 shrink-0 ${
                          isSelected ? 'text-[#121417]' : 'text-[#F2B766]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{hs.label}</span>
                  </button>
                );
              })}

              {/* Selected Hotspot Callout Card */}
              {activeHotspot && (
                <div
                  dir={dir}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-14 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-30 rounded-lg bg-[#12161C]/96 border border-[#D69E56]/70 p-3.5 shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {activeHotspot.metric && (
                        <div className="font-mono text-[10px] font-semibold text-[#F2B766] uppercase tracking-wider mb-0.5">
                          {activeHotspot.metric}
                        </div>
                      )}
                      <div className="font-display text-sm font-bold text-white leading-snug">
                        {activeHotspot.label}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveHotspotId(null)}
                      aria-label="Dismiss detail"
                      className="w-6 h-6 inline-flex items-center justify-center rounded text-[#A8AFB9] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-[#DCE0E8] leading-relaxed mt-1.5">
                    {activeHotspot.detail}
                  </p>
                  {activeHotspot.targetStopIndex !== undefined && (
                    <button
                      type="button"
                      onClick={() => jumpToStop(activeHotspot.targetStopIndex!)}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <span>{copy.goToZone}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {/* Top-Left: Active Zone & Compass Readout */}
              <div
                dir={dir}
                className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 pointer-events-none"
              >
                <div className="px-3 py-1.5 rounded-md bg-[#0C0F14]/82 border border-white/15 backdrop-blur-md">
                  <div className="font-mono text-[10px] font-semibold text-[#F2B766] tracking-wide">
                    {activeStop.zoneTag}
                  </div>
                  <div className="font-display text-xs sm:text-sm font-bold text-white leading-tight">
                    {activeStop.name}
                  </div>
                </div>

                <div
                  dir="ltr"
                  className="px-2.5 py-1.5 rounded-md bg-[#0C0F14]/82 border border-white/15 backdrop-blur-md inline-flex items-center gap-2 font-mono text-[11px] text-[#E2E5EA] tabular-nums"
                >
                  <Compass
                    style={{ transform: `rotate(${-roundedYaw}deg)` }}
                    className="w-3.5 h-3.5 text-[#F2B766] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {copy.headingLabel} {String(roundedYaw).padStart(3, '0')}° {cardinal}
                  </span>
                </div>
              </div>

              {/* Top-Right: Interactive Mini-Map Radar */}
              <div className="hidden md:block absolute top-3 right-3 z-20 w-36 rounded-lg bg-[#0C0F14]/85 border border-white/15 backdrop-blur-md p-2">
                <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider text-[#CBD1DB] mb-1.5 px-0.5">
                  <span>{copy.miniMapTitle}</span>
                  <span className="text-[#F2B766] tabular-nums">
                    {stopIndex + 1}/{stops.length}
                  </span>
                </div>
                <div className="relative h-20 rounded bg-[#141922] border border-white/10 overflow-hidden">
                  {/* Subtle grid lines */}
                  <svg viewBox="0 0 100 100" className="w-full h-full block" aria-hidden="true">
                    <path
                      d="M 25 0 V 100 M 50 0 V 100 M 75 0 V 100 M 0 33 H 100 M 0 66 H 100"
                      stroke="rgba(255,255,255,0.06)"
                      strokeWidth="0.8"
                    />
                    {/* Connecting walk path */}
                    <polyline
                      fill="none"
                      stroke="rgba(214,158,86,0.45)"
                      strokeWidth="1.4"
                      strokeDasharray="3 2"
                      points={stops.map((s) => `${s.mapX},${s.mapY}`).join(' ')}
                    />
                    {/* Active yaw field-of-view cone */}
                    <g
                      transform={`translate(${activeStop.mapX}, ${activeStop.mapY}) rotate(${roundedYaw - 90})`}
                    >
                      <path
                        d="M 0 0 L 22 -11 A 24 24 0 0 1 22 11 Z"
                        fill="rgba(242,183,102,0.28)"
                      />
                    </g>
                  </svg>
                  {stops.map((s, idx) => {
                    const current = idx === stopIndex;
                    return (
                      <button
                        key={`map-dot-${s.id}`}
                        type="button"
                        onClick={() => jumpToStop(idx)}
                        title={s.name}
                        aria-label={s.name}
                        style={{ left: `${s.mapX}%`, top: `${s.mapY}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all cursor-pointer ${
                          current
                            ? 'w-3.5 h-3.5 bg-[#F2B766] border-2 border-white shadow-md'
                            : 'w-2.5 h-2.5 bg-white/60 hover:bg-[#F2B766] border border-[#0C0F14]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Left / Right Stop Arrows */}
              <button
                type="button"
                onClick={() => jumpToStop(stopIndex - 1)}
                aria-label={copy.prevStop}
                title={copy.prevStop}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md bg-[#0C0F14]/78 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => jumpToStop(stopIndex + 1)}
                aria-label={copy.nextStop}
                title={copy.nextStop}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md bg-[#0C0F14]/78 hover:bg-[#D69E56] text-white hover:text-[#121417] border border-white/20 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>

              {/* Bottom Overlay Controls Bar */}
              <div
                dir={dir}
                className="absolute bottom-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
              >
                <span className="hidden lg:inline-block px-2.5 py-1 rounded bg-[#0C0F14]/78 border border-white/12 text-[11px] text-[#DCE0E8] backdrop-blur-sm">
                  {copy.dragHint}
                </span>

                <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 mx-auto lg:mx-0">
                  <button
                    type="button"
                    onClick={() => setAutoPan((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold border backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap ${
                      autoPan && !prefersReducedMotion
                        ? 'bg-[#D69E56] text-[#121417] border-[#D69E56]'
                        : 'bg-[#0C0F14]/82 text-[#E2E5EA] border-white/20 hover:border-[#D69E56]'
                    }`}
                  >
                    {autoPan && !prefersReducedMotion ? (
                      <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{autoPan && !prefersReducedMotion ? copy.autoPanOn : copy.autoPanPaused}</span>
                  </button>

                  <div className="inline-flex items-center rounded-md bg-[#0C0F14]/82 border border-white/20 backdrop-blur-md overflow-hidden">
                    {(
                      [
                        { id: 'daylight' as const, label: copy.daylight, Icon: Sun },
                        { id: 'golden' as const, label: copy.golden, Icon: Sunrise },
                        { id: 'twilight' as const, label: copy.twilight, Icon: Moon },
                      ] as const
                    ).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLighting(id)}
                        title={label}
                        aria-label={label}
                        aria-pressed={lighting === id}
                        className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          lighting === id
                            ? 'bg-white/20 text-[#F2B766]'
                            : 'text-[#CBD1DB] hover:text-white'
                        }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center rounded-md bg-[#0C0F14]/82 border border-white/20 backdrop-blur-md overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((prev) => Math.max(1.05, Number((prev - 0.14).toFixed(2))))
                      }
                      aria-label={copy.zoomOutAria}
                      className="px-2 py-1.5 text-[#CBD1DB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <span
                      dir="ltr"
                      className="px-1.5 font-mono text-[10px] text-[#E2E5EA] tabular-nums"
                    >
                      {zoom.toFixed(1)}×
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((prev) => Math.min(1.85, Number((prev + 0.14).toFixed(2))))
                      }
                      aria-label={copy.zoomInAria}
                      className="px-2 py-1.5 text-[#CBD1DB] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setYaw(activeStop.initialYaw);
                      setPitch(0);
                      setZoom(1.18);
                      setActiveHotspotId(null);
                    }}
                    title={copy.resetView}
                    aria-label={copy.resetView}
                    className="inline-flex items-center justify-center px-2 py-1.5 rounded-md bg-[#0C0F14]/82 hover:bg-white/15 text-[#E2E5EA] border border-white/20 backdrop-blur-md transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Thumbnail Stop Strip */}
            <div className="px-4 sm:px-6 py-3 bg-[#12161C] border-t border-white/10 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <p className="text-xs text-[#DCE0E8] truncate">{activeStop.caption}</p>
                <span className="text-[10.5px] text-[#8E95A2] whitespace-nowrap shrink-0">
                  {copy.simulatedNote}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {stops.map((stop, idx) => {
                  const selected = idx === stopIndex;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onClick={() => jumpToStop(idx)}
                      className={`group flex items-center gap-2.5 p-1.5 rounded-lg border text-start transition-colors cursor-pointer min-w-0 ${
                        selected
                          ? 'bg-[#211C14] border-[#D69E56] text-white'
                          : 'bg-[#0B0D11] border-white/12 text-[#CBD1DB] hover:border-[#D69E56]/55 hover:text-white'
                      }`}
                    >
                      <div className="w-12 h-9 rounded overflow-hidden shrink-0 bg-[#1B2028]">
                        <img
                          src={stop.image}
                          alt={stop.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-[9.5px] text-[#F2B766] tabular-nums">
                          0{idx + 1}
                        </div>
                        <div className="text-[11px] font-semibold truncate leading-tight">
                          {stop.name}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#0A0C10] border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs min-w-0">
            {item.estimateRangeInr ? (
              <div>
                <span dir="ltr" className="font-mono font-bold text-[#F2B766] tabular-nums">
                  {formatEstimateRange(item.estimateRangeInr, currency)}
                </span>{' '}
                <span className="text-[11px] text-[#A8AFB9]">
                  · {t.currency.units[item.estimateRangeInr.unitKey]}
                </span>
              </div>
            ) : (
              <span className="font-medium text-[#F7F7F4]">{item.priceOrRate}</span>
            )}
            <a
              href={REAL_ESTATE_CONTACT.phoneHref}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#CBD1DB] hover:text-[#F2B766] transition-colors tabular-nums"
            >
              <Phone className="w-3 h-3 text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>
                {REAL_ESTATE_CONTACT.name}: {REAL_ESTATE_CONTACT.phoneDisplay}
              </span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const chosen = item;
                onClose();
                onInspectSpecs(chosen);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-md bg-[#171B22] hover:bg-[#222833] text-[#F7F7F4] border border-white/15 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>{copy.inspectSpecs}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const chosen = item;
                onClose();
                onInquireItem(chosen);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[36px] rounded-md bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.bookVisit}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
