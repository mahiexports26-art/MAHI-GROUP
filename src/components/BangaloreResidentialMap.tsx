import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  ArrowUpRight,
  Building2,
  Check,
  Compass,
  Copy,
  Layers,
  MapPin,
  MessageSquare,
  RotateCcw,
  Star,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CATALOG_ITEMS,
  CatalogItem,
  DivisionId,
  REAL_ESTATE_BDM_CONTACT,
} from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { EstimateRangeInr, formatEstimateRange } from '../utils/currency';

export type ResidentialSegment = 'all' | 'villas' | 'apartments' | 'plotted' | 'estates';
type OverlayMetric = 'occupancy' | 'amenity';

interface AmenityCategoryScore {
  key: 'security' | 'green' | 'transit' | 'clubhouse' | 'infra' | 'water' | 'walkability';
  score: number; // out of 5.0
}

export interface BangaloreResidentialProject {
  id: string;
  referenceCode: string;
  catalogItemId?: string;
  title: string;
  shortLabel: string;
  district: string;
  corridor: string;
  segment: Exclude<ResidentialSegment, 'all'>;
  coords: [number, number]; // [lon, lat]
  coordDisplay: string;
  occupancyPct: number;
  occupiedUnits: number;
  totalUnits: number;
  unitNoun: 'units' | 'villas' | 'plots' | 'lots';
  amenityRating: number; // out of 5.0
  auditCount: number;
  amenityBreakdown: AmenityCategoryScore[];
  configuration: string;
  approvals: string;
  handoverStatus: string;
  airportDriveMins: number;
  estimateRangeInr: EstimateRangeInr;
  highlights: string[];
  labelDx: number;
  labelDy: number;
  labelAnchor: 'start' | 'end' | 'middle';
  zoomScale: number;
}

const BANGALORE_RESIDENTIAL_PROJECTS: BangaloreResidentialProject[] = [
  {
    id: 'blr-res-nandi',
    referenceCode: 'ME-RE-212',
    catalogItemId: 're-devanahalli-nandi-farmland',
    title: 'Nandi Foothills Managed Farm Estates',
    shortLabel: 'Nandi Foothills',
    district: 'Nandi Hills Belt',
    corridor: 'North Bangalore Rural',
    segment: 'estates',
    coords: [77.676, 13.346],
    coordDisplay: '13.346°N, 77.676°E',
    occupancyPct: 75,
    occupiedUnits: 18,
    totalUnits: 24,
    unitNoun: 'lots',
    amenityRating: 4.4,
    auditCount: 19,
    amenityBreakdown: [
      { key: 'green', score: 4.9 },
      { key: 'water', score: 4.6 },
      { key: 'security', score: 4.3 },
      { key: 'transit', score: 3.9 },
    ],
    configuration: '1.5 – 3.0 Acre Freehold Orchards',
    approvals: 'Verified RTC / Pahani · Freehold Sale Deed',
    handoverStatus: '6 Acreage Lots Available',
    airportDriveMins: 18,
    estimateRangeInr: { minInr: 18_500_000, maxInr: 39_000_000, unitKey: 'outrightValue' },
    highlights: [
      'Mature coconut, mango & silver oak plantation',
      'Automated drip irrigation & yielding borewells',
      '24/7 caretaker supervision & dry-stone perimeter',
    ],
    labelDx: -14,
    labelDy: 4,
    labelAnchor: 'end',
    zoomScale: 2.3,
  },
  {
    id: 'blr-res-devanahalli',
    referenceCode: 'ME-RE-218',
    title: 'Devanahalli Courtyard Townhomes',
    shortLabel: 'Devanahalli',
    district: 'Devanahalli NH-44',
    corridor: 'Airport Growth Corridor',
    segment: 'villas',
    coords: [77.704, 13.248],
    coordDisplay: '13.248°N, 77.704°E',
    occupancyPct: 88,
    occupiedUnits: 44,
    totalUnits: 50,
    unitNoun: 'villas',
    amenityRating: 4.7,
    auditCount: 38,
    amenityBreakdown: [
      { key: 'security', score: 4.8 },
      { key: 'transit', score: 4.8 },
      { key: 'clubhouse', score: 4.7 },
      { key: 'green', score: 4.5 },
    ],
    configuration: '3 & 4-BHK Triplexes · 2,950 – 3,600 sq ft',
    approvals: 'RERA Registered · BIAPPA & A-Khata',
    handoverStatus: '6 Ready-to-Move Townhomes',
    airportDriveMins: 8,
    estimateRangeInr: { minInr: 24_000_000, maxInr: 34_500_000, unitKey: 'outrightValue' },
    highlights: [
      '8 mins to Kempegowda Intl. Airport Terminal 2',
      'Rooftop solar microgrid & heated lap pool',
      'Direct ramp access to STRR & BB Road (NH-44)',
    ],
    labelDx: 16,
    labelDy: -4,
    labelAnchor: 'start',
    zoomScale: 2.5,
  },
  {
    id: 'blr-res-aerospace',
    referenceCode: 'ME-RE-206',
    catalogItemId: 're-devanahalli-villa-plots',
    title: 'Aerospace Park Gated Villa Plots',
    shortLabel: 'Aerospace Park',
    district: 'KIADB Bagalur Zone',
    corridor: 'Aerospace & ITIR Belt',
    segment: 'plotted',
    coords: [77.734, 13.162],
    coordDisplay: '13.162°N, 77.734°E',
    occupancyPct: 84,
    occupiedUnits: 74,
    totalUnits: 88,
    unitNoun: 'plots',
    amenityRating: 4.6,
    auditCount: 54,
    amenityBreakdown: [
      { key: 'infra', score: 4.8 },
      { key: 'security', score: 4.7 },
      { key: 'green', score: 4.5 },
      { key: 'transit', score: 4.4 },
    ],
    configuration: '30×40 & 40×60 Plots · 1,200 – 2,400 sq ft',
    approvals: 'RERA Registered · BIAPPA & A-Khata',
    handoverStatus: '14 Corner & Park-Facing Plots',
    airportDriveMins: 12,
    estimateRangeInr: { minInr: 6_800_000, maxInr: 14_500_000, unitKey: 'outrightValue' },
    highlights: [
      '40 ft asphalt roads, underground BESCOM & STP',
      'Adjacent to KIADB Aerospace SEZ & Shell Tech',
      'Bank-approved layout ready for registration',
    ],
    labelDx: 16,
    labelDy: 4,
    labelAnchor: 'start',
    zoomScale: 2.5,
  },
  {
    id: 'blr-res-yelahanka',
    referenceCode: 'ME-RE-224',
    title: 'Yelahanka Canopy Enclave',
    shortLabel: 'Yelahanka',
    district: 'Yelahanka New Town',
    corridor: 'North Bangalore',
    segment: 'apartments',
    coords: [77.584, 13.108],
    coordDisplay: '13.108°N, 77.584°E',
    occupancyPct: 81,
    occupiedUnits: 78,
    totalUnits: 96,
    unitNoun: 'units',
    amenityRating: 4.5,
    auditCount: 62,
    amenityBreakdown: [
      { key: 'green', score: 4.8 },
      { key: 'clubhouse', score: 4.6 },
      { key: 'security', score: 4.5 },
      { key: 'transit', score: 4.2 },
    ],
    configuration: '2 & 3-BHK Residences · 1,520 – 2,180 sq ft',
    approvals: 'RERA Registered · BBMP A-Khata · OC Received',
    handoverStatus: '18 Advisory Inventory Units',
    airportDriveMins: 24,
    estimateRangeInr: { minInr: 14_500_000, maxInr: 22_000_000, unitKey: 'outrightValue' },
    highlights: [
      '68% open landscaped acreage with jogging trails',
      'Rainwater harvesting lakelet & solar common lighting',
      'International schools & rail hub within 4 km',
    ],
    labelDx: -15,
    labelDy: 4,
    labelAnchor: 'end',
    zoomScale: 2.5,
  },
  {
    id: 'blr-res-hebbal',
    referenceCode: 'ME-RE-221',
    title: 'Hebbal Lakefront Sky Suites',
    shortLabel: 'Hebbal Lake',
    district: 'Hebbal – ORR Junction',
    corridor: 'North-Central Bangalore',
    segment: 'apartments',
    coords: [77.601, 13.046],
    coordDisplay: '13.046°N, 77.601°E',
    occupancyPct: 95,
    occupiedUnits: 114,
    totalUnits: 120,
    unitNoun: 'units',
    amenityRating: 4.8,
    auditCount: 91,
    amenityBreakdown: [
      { key: 'transit', score: 4.9 },
      { key: 'clubhouse', score: 4.9 },
      { key: 'security', score: 4.8 },
      { key: 'green', score: 4.6 },
    ],
    configuration: '3 & 4-BHK Sky Suites · 2,400 – 3,450 sq ft',
    approvals: 'BBMP A-Khata · LEED Gold Pre-Certified',
    handoverStatus: '6 High-Floor Units Remaining',
    airportDriveMins: 28,
    estimateRangeInr: { minInr: 29_000_000, maxInr: 46_000_000, unitKey: 'outrightValue' },
    highlights: [
      'Unobstructed Hebbal Lake views from level 14+',
      'Executive sky lounge & resident co-working deck',
      '5 mins to Manyata Tech Park & upcoming Airport Metro',
    ],
    labelDx: 15,
    labelDy: -6,
    labelAnchor: 'start',
    zoomScale: 2.6,
  },
  {
    id: 'blr-res-arborstone',
    referenceCode: 'ME-RE-214',
    catalogItemId: 're-limestone-villas',
    title: 'Arborstone Private Residences',
    shortLabel: 'Sadashivanagar',
    district: 'Westside Diplomatic Enclave',
    corridor: 'Central-West Bangalore',
    segment: 'villas',
    coords: [77.568, 13.008],
    coordDisplay: '13.008°N, 77.568°E',
    occupancyPct: 92,
    occupiedUnits: 22,
    totalUnits: 24,
    unitNoun: 'villas',
    amenityRating: 4.9,
    auditCount: 27,
    amenityBreakdown: [
      { key: 'clubhouse', score: 5.0 },
      { key: 'security', score: 4.9 },
      { key: 'green', score: 4.8 },
      { key: 'transit', score: 4.8 },
    ],
    configuration: '4-BHK Courtyard Villas · 5,800 sq ft',
    approvals: 'BBMP A-Khata · OC Issued · Audited Title',
    handoverStatus: '2 Private Villas Remaining',
    airportDriveMins: 34,
    estimateRangeInr: { minInr: 115_000_000, maxInr: 145_000_000, unitKey: 'outrightValue' },
    highlights: [
      'Italian travertine facade & double-glazed glass',
      '3-car enclosed stone driveway with EV chargers',
      'Private landscaped courtyard & staff wing',
    ],
    labelDx: -15,
    labelDy: 5,
    labelAnchor: 'end',
    zoomScale: 2.6,
  },
  {
    id: 'blr-res-indiranagar',
    referenceCode: 'ME-RE-233',
    title: 'Indiranagar Heritage Lofts',
    shortLabel: 'Indiranagar',
    district: '100 ft Road Precinct',
    corridor: 'Central-East Bangalore',
    segment: 'apartments',
    coords: [77.641, 12.978],
    coordDisplay: '12.978°N, 77.641°E',
    occupancyPct: 97,
    occupiedUnits: 29,
    totalUnits: 30,
    unitNoun: 'units',
    amenityRating: 4.8,
    auditCount: 41,
    amenityBreakdown: [
      { key: 'walkability', score: 5.0 },
      { key: 'transit', score: 4.9 },
      { key: 'security', score: 4.7 },
      { key: 'green', score: 4.4 },
    ],
    configuration: '3-BHK Boutique Duplex Lofts · 3,100 sq ft',
    approvals: 'BBMP A-Khata · Clear Single-Owner Title',
    handoverStatus: '1 Terrace Penthouse Available',
    airportDriveMins: 42,
    estimateRangeInr: { minInr: 48_000_000, maxInr: 68_000_000, unitKey: 'outrightValue' },
    highlights: [
      'Private elevator foyer & double-height deck',
      '400m to Indiranagar Metro & prime dining corridor',
      'Proven corporate & diplomat leasing demand',
    ],
    labelDx: 0,
    labelDy: 24,
    labelAnchor: 'middle',
    zoomScale: 2.7,
  },
  {
    id: 'blr-res-whitefield',
    referenceCode: 'ME-RE-229',
    title: 'Whitefield Pavilion Residences',
    shortLabel: 'Whitefield',
    district: 'ITPL Tech Corridor',
    corridor: 'East Bangalore',
    segment: 'apartments',
    coords: [77.748, 12.982],
    coordDisplay: '12.982°N, 77.748°E',
    occupancyPct: 91,
    occupiedUnits: 146,
    totalUnits: 160,
    unitNoun: 'units',
    amenityRating: 4.7,
    auditCount: 112,
    amenityBreakdown: [
      { key: 'transit', score: 4.8 },
      { key: 'clubhouse', score: 4.8 },
      { key: 'security', score: 4.7 },
      { key: 'green', score: 4.4 },
    ],
    configuration: '3-BHK Executive Suites · 1,880 – 2,640 sq ft',
    approvals: 'RERA Registered · BBMP A-Khata · OC Received',
    handoverStatus: '14 Resale & Advisory Units',
    airportDriveMins: 44,
    estimateRangeInr: { minInr: 19_500_000, maxInr: 32_000_000, unitKey: 'outrightValue' },
    highlights: [
      '600m walk to Purple Line Metro station',
      'Wellness spa, squash court & Olympic lap pool',
      'Strong 4.6% gross corporate rental yield track',
    ],
    labelDx: 15,
    labelDy: 4,
    labelAnchor: 'start',
    zoomScale: 2.5,
  },
  {
    id: 'blr-res-sarjapur',
    referenceCode: 'ME-RE-237',
    title: 'Sarjapur Oakwood Villa Plots',
    shortLabel: 'Sarjapur Rd',
    district: 'Sarjapur – ORR Belt',
    corridor: 'South-East Bangalore',
    segment: 'plotted',
    coords: [77.712, 12.905],
    coordDisplay: '12.905°N, 77.712°E',
    occupancyPct: 78,
    occupiedUnits: 56,
    totalUnits: 72,
    unitNoun: 'plots',
    amenityRating: 4.3,
    auditCount: 33,
    amenityBreakdown: [
      { key: 'green', score: 4.6 },
      { key: 'infra', score: 4.4 },
      { key: 'security', score: 4.4 },
      { key: 'transit', score: 3.9 },
    ],
    configuration: '1,500 – 2,400 sq ft Gated Villa Plots',
    approvals: 'RERA Registered · BMRDA Approved · E-Khata',
    handoverStatus: '16 Ready Villa Plots',
    airportDriveMins: 56,
    estimateRangeInr: { minInr: 9_200_000, maxInr: 17_800_000, unitKey: 'outrightValue' },
    highlights: [
      'Avenue-planted boulevards & pocket parks',
      'Resident clubhouse, tennis court & children play area',
      'Direct link to Bellandur & ORR tech campuses',
    ],
    labelDx: -15,
    labelDy: 5,
    labelAnchor: 'end',
    zoomScale: 2.4,
  },
];

// Soft Greater Bangalore Metropolitan Region outer silhouette (GeoJSON lon/lat ring)
const BMR_OUTER_RING: [number, number][] = [
  [77.52, 13.26],
  [77.58, 13.34],
  [77.67, 13.385],
  [77.76, 13.34],
  [77.81, 13.23],
  [77.815, 13.09],
  [77.795, 12.95],
  [77.745, 12.875],
  [77.63, 12.865],
  [77.525, 12.91],
  [77.495, 13.02],
  [77.505, 13.15],
  [77.52, 13.26],
];

// Inner BBMP Urban Core contour
const BBMP_CORE_RING: [number, number][] = [
  [77.535, 13.095],
  [77.595, 13.135],
  [77.665, 13.105],
  [77.735, 13.055],
  [77.768, 12.985],
  [77.728, 12.912],
  [77.638, 12.898],
  [77.552, 12.928],
  [77.526, 13.008],
  [77.535, 13.095],
];

// Key Bangalore water bodies for authentic geographic orientation
const BANGALORE_LAKES: Array<{ id: string; label: string; coords: [number, number][] }> = [
  {
    id: 'hebbal-lake',
    label: 'Hebbal Lake',
    coords: [
      [77.581, 13.047],
      [77.591, 13.051],
      [77.594, 13.044],
      [77.586, 13.039],
      [77.579, 13.043],
      [77.581, 13.047],
    ],
  },
  {
    id: 'yelahanka-lake',
    label: 'Yelahanka Lake',
    coords: [
      [77.596, 13.109],
      [77.606, 13.112],
      [77.608, 13.102],
      [77.598, 13.099],
      [77.596, 13.109],
    ],
  },
  {
    id: 'bellandur-lake',
    label: 'Bellandur Lake',
    coords: [
      [77.656, 12.939],
      [77.680, 12.942],
      [77.685, 12.931],
      [77.664, 12.928],
      [77.654, 12.933],
      [77.656, 12.939],
    ],
  },
  {
    id: 'ulsoor-lake',
    label: 'Ulsoor Lake',
    coords: [
      [77.615, 12.986],
      [77.624, 12.987],
      [77.625, 12.980],
      [77.616, 12.979],
      [77.615, 12.986],
    ],
  },
  {
    id: 'varthur-lake',
    label: 'Varthur Lake',
    coords: [
      [77.734, 12.952],
      [77.749, 12.954],
      [77.752, 12.943],
      [77.736, 12.941],
      [77.734, 12.952],
    ],
  },
];

// Key Bangalore arterial corridors & metro spines
const BANGALORE_CORRIDORS: Array<{
  id: string;
  label: string;
  kind: 'highway' | 'ring' | 'metro';
  coords: [number, number][];
}> = [
  {
    id: 'nh44',
    label: 'NH-44 Airport Exp.',
    kind: 'highway',
    coords: [
      [77.592, 12.976],
      [77.596, 13.046],
      [77.608, 13.105],
      [77.648, 13.168],
      [77.688, 13.215],
      [77.704, 13.248],
      [77.688, 13.318],
      [77.676, 13.368],
    ],
  },
  {
    id: 'orr',
    label: 'Outer Ring Road',
    kind: 'ring',
    coords: [
      [77.532, 12.955],
      [77.542, 13.025],
      [77.596, 13.046],
      [77.652, 13.032],
      [77.694, 12.996],
      [77.698, 12.936],
      [77.638, 12.912],
      [77.562, 12.914],
      [77.532, 12.955],
    ],
  },
  {
    id: 'strr',
    label: 'STRR Growth Ring',
    kind: 'ring',
    coords: [
      [77.528, 13.238],
      [77.618, 13.266],
      [77.704, 13.248],
      [77.775, 13.225],
      [77.798, 13.128],
      [77.785, 13.015],
    ],
  },
  {
    id: 'purple-metro',
    label: 'Namma Metro Purple',
    kind: 'metro',
    coords: [
      [77.545, 12.968],
      [77.606, 12.975],
      [77.641, 12.978],
      [77.692, 12.992],
      [77.748, 12.982],
    ],
  },
  {
    id: 'sarjapur-rd',
    label: 'Sarjapur Road',
    kind: 'highway',
    coords: [
      [77.624, 12.935],
      [77.668, 12.922],
      [77.712, 12.905],
      [77.768, 12.885],
    ],
  },
  {
    id: 'bagalur-link',
    label: 'Aerospace Link',
    kind: 'highway',
    coords: [
      [77.584, 13.108],
      [77.655, 13.138],
      [77.734, 13.162],
      [77.706, 13.198],
    ],
  },
];

const KIA_AIRPORT_COORDS: [number, number] = [77.706, 13.198];
const CBD_COORDS: [number, number] = [77.606, 12.975];

const SVG_WIDTH = 780;
const SVG_HEIGHT = 480;

interface MapCopy {
  kicker: string;
  headline: string;
  subtitle: string;
  avgOccupancy: string;
  avgAmenity: string;
  activeSites: string;
  metricLabel: string;
  metricOccupancy: string;
  metricAmenity: string;
  corridorsBtn: string;
  segments: Record<ResidentialSegment, string>;
  legendHigh: string;
  legendStrong: string;
  legendActive: string;
  legendAmenityTop: string;
  legendAmenityHigh: string;
  legendAmenityGood: string;
  occupancyLabel: string;
  amenityRatingLabel: string;
  amenityBreakdownTitle: string;
  amenityKeys: Record<AmenityCategoryScore['key'], string>;
  indicativeValue: string;
  configuration: string;
  approvals: string;
  airportDrive: (mins: number) => string;
  auditsLabel: (count: number) => string;
  occupiedOf: (occ: number, total: number, noun: BangaloreResidentialProject['unitNoun']) => string;
  scheduleVisitCta: string;
  liveChatCta: string;
  viewCatalogCta: string;
  copyRef: string;
  copied: string;
  clickHint: string;
  quickIndexHeading: string;
  zoomIn: string;
  zoomOut: string;
  resetView: string;
  advisorLine: string;
}

const COPY: Record<Language, MapCopy> = {
  en: {
    kicker: 'Bangalore Residential Advisory Map · D3.js Interactive Overlay',
    headline: 'Current Residential Projects & Micro-Market Ratings',
    subtitle:
      'Click any plotted Bangalore project to inspect live occupancy ratios, audited amenity ratings, airport drive times, and indicative pricing.',
    avgOccupancy: 'Avg. Occupancy',
    avgAmenity: 'Avg. Amenity',
    activeSites: 'Plotted Sites',
    metricLabel: 'Overlay Metric',
    metricOccupancy: 'Occupancy %',
    metricAmenity: 'Amenity Rating',
    corridorsBtn: 'Zones & Rings',
    segments: {
      all: 'All',
      villas: 'Villas',
      apartments: 'Suites',
      plotted: 'Plots',
      estates: 'Estates',
    },
    legendHigh: '90%+ High',
    legendStrong: '80–89% Strong',
    legendActive: '<80% Active',
    legendAmenityTop: '4.8–5.0 Premier',
    legendAmenityHigh: '4.5–4.7 High',
    legendAmenityGood: '<4.5 Quality',
    occupancyLabel: 'Occupancy Rate',
    amenityRatingLabel: 'Amenity Rating',
    amenityBreakdownTitle: 'Audited Amenity Dimensions',
    amenityKeys: {
      security: '24/7 Security & Gating',
      green: 'Green Cover & Open Space',
      transit: 'Metro & Airport Access',
      clubhouse: 'Clubhouse & Wellness',
      infra: 'Civic Roads & Utilities',
      water: 'Water & Drip Network',
      walkability: 'Walkability & Dining',
    },
    indicativeValue: 'Indicative Value',
    configuration: 'Configuration',
    approvals: 'Approvals',
    airportDrive: (mins) => `${mins} mins to BLR Airport`,
    auditsLabel: (count) => `${count} site audits`,
    occupiedOf: (occ, total, noun) => `${occ} of ${total} ${noun} occupied`,
    scheduleVisitCta: 'Schedule Site Visit',
    liveChatCta: 'Live Chat',
    viewCatalogCta: 'View Listings',
    copyRef: 'Copy Ref',
    copied: 'Copied',
    clickHint: 'Click any marker · Drag to pan · Scroll to zoom',
    quickIndexHeading: 'Compare Plotted Projects',
    zoomIn: 'Zoom in map',
    zoomOut: 'Zoom out map',
    resetView: 'Reset Bangalore map view',
    advisorLine: 'Advisory Lead',
  },
  hi: {
    kicker: 'बेंगलुरु आवासीय परामर्श मानचित्र · D3.js इंटरैक्टिव ओवरले',
    headline: 'वर्तमान आवासीय परियोजनाएँ एवं सुविधा रेटिंग',
    subtitle:
      'कब्ज़ा प्रतिशत (ऑक्यूपेंसी), ऑडिट की गई सुविधा रेटिंग, एयरपोर्ट दूरी और अनुमानित मूल्य देखने के लिए किसी भी प्रोजेक्ट पर क्लिक करें।',
    avgOccupancy: 'औसत ऑक्यूपेंसी',
    avgAmenity: 'औसत सुविधा',
    activeSites: 'सक्रिय साइटें',
    metricLabel: 'ओवरले मीट्रिक',
    metricOccupancy: 'ऑक्यूपेंसी %',
    metricAmenity: 'सुविधा रेटिंग',
    corridorsBtn: 'ज़ोन व रिंग',
    segments: {
      all: 'सभी',
      villas: 'विला',
      apartments: 'सूट्स',
      plotted: 'प्लॉट',
      estates: 'एस्टेट',
    },
    legendHigh: '90%+ उच्च',
    legendStrong: '80–89% मजबूत',
    legendActive: '<80% सक्रिय',
    legendAmenityTop: '4.8–5.0 प्रीमियर',
    legendAmenityHigh: '4.5–4.7 उच्च',
    legendAmenityGood: '<4.5 गुणवत्ता',
    occupancyLabel: 'ऑक्यूपेंसी दर',
    amenityRatingLabel: 'सुविधा रेटिंग',
    amenityBreakdownTitle: 'सुविधा मूल्यांकन विवरण',
    amenityKeys: {
      security: '24/7 सुरक्षा और गेटिंग',
      green: 'हरियाली और खुला क्षेत्र',
      transit: 'मेट्रो व एयरपोर्ट कनेक्टिविटी',
      clubhouse: 'क्लबहाउस व वेलनेस',
      infra: 'सड़कें और नागरिक सुविधाएँ',
      water: 'जल व ड्रिप नेटवर्क',
      walkability: 'वॉकेबिलिटी व डाइनिंग',
    },
    indicativeValue: 'अनुमानित मूल्य',
    configuration: 'विन्यास',
    approvals: 'स्वीकृतियाँ',
    airportDrive: (mins) => `BLR एयरपोर्ट ${mins} मिनट`,
    auditsLabel: (count) => `${count} साइट ऑडिट`,
    occupiedOf: (occ, total) => `${total} में से ${occ} आवंटित`,
    scheduleVisitCta: 'साइट विज़िट बुक करें',
    liveChatCta: 'लाइव चैट',
    viewCatalogCta: 'सूची देखें',
    copyRef: 'संदर्भ कॉपी',
    copied: 'कॉपी हुआ',
    clickHint: 'किसी भी पिन पर क्लिक करें · ज़ूम व पैन करें',
    quickIndexHeading: 'परियोजनाओं की तुलना',
    zoomIn: 'ज़ूम इन',
    zoomOut: 'ज़ूम आउट',
    resetView: 'दृश्य रीसेट करें',
    advisorLine: 'परामर्श प्रमुख',
  },
  ar: {
    kicker: 'خريطة الاستشارات السكنية في بنغالور · طبقة D3.js تفاعلية',
    headline: 'المشاريع السكنية الحالية وتقييمات المرافق',
    subtitle:
      'انقر على أي مشروع في بنغالور لاستعراض نسبة الإشغال وتقييم المرافق المعتمد والمسافة إلى المطار والقيمة التقديرية.',
    avgOccupancy: 'متوسط الإشغال',
    avgAmenity: 'متوسط المرافق',
    activeSites: 'المواقع المعروضة',
    metricLabel: 'مقياس الطبقة',
    metricOccupancy: 'نسبة الإشغال %',
    metricAmenity: 'تقييم المرافق',
    corridorsBtn: 'النطاقات والطرق',
    segments: {
      all: 'الكل',
      villas: 'فلل',
      apartments: 'شقق',
      plotted: 'أراضٍ',
      estates: 'مزارع',
    },
    legendHigh: '90%+ مرتفع',
    legendStrong: '80–89% قوي',
    legendActive: '<80% نشط',
    legendAmenityTop: '4.8–5.0 ممتاز',
    legendAmenityHigh: '4.5–4.7 مرتفع',
    legendAmenityGood: '<4.5 جيد',
    occupancyLabel: 'نسبة الإشغال',
    amenityRatingLabel: 'تقييم المرافق',
    amenityBreakdownTitle: 'تفصيل تقييم المرافق المعتمد',
    amenityKeys: {
      security: 'الأمن والبوابات 24/7',
      green: 'المساحات الخضراء',
      transit: 'المترو والوصول للمطار',
      clubhouse: 'النادي الصحي والترفيه',
      infra: 'البنية التحتية والطرق',
      water: 'المياه وشبكة الري',
      walkability: 'المشي والمطاعم',
    },
    indicativeValue: 'القيمة التقديرية',
    configuration: 'المواصفات',
    approvals: 'التراخيص',
    airportDrive: (mins) => `${mins} دقيقة إلى مطار بنغالور`,
    auditsLabel: (count) => `${count} مراجعات ميدانية`,
    occupiedOf: (occ, total) => `${occ} من ${total} مشغول`,
    scheduleVisitCta: 'حجز زيارة ميدانية',
    liveChatCta: 'محادثة مباشرة',
    viewCatalogCta: 'عرض القائمة',
    copyRef: 'نسخ المرجع',
    copied: 'تم النسخ',
    clickHint: 'انقر على أي موقع · اسحب للتحريك · مرّر للتكبير',
    quickIndexHeading: 'مقارنة المشاريع المعروضة',
    zoomIn: 'تكبير الخريطة',
    zoomOut: 'تصغير الخريطة',
    resetView: 'إعادة ضبط الخريطة',
    advisorLine: 'مسؤول الاستشارات',
  },
};

function getMetricColor(project: BangaloreResidentialProject, metric: OverlayMetric): string {
  if (metric === 'occupancy') {
    if (project.occupancyPct >= 90) return '#1E6B43';
    if (project.occupancyPct >= 80) return '#B87324';
    return '#3B82F6';
  }
  if (project.amenityRating >= 4.8) return '#1E6B43';
  if (project.amenityRating >= 4.5) return '#B87324';
  return '#3B82F6';
}

function getMetricColorDark(project: BangaloreResidentialProject, metric: OverlayMetric): string {
  if (metric === 'occupancy') {
    if (project.occupancyPct >= 90) return '#5BD68D';
    if (project.occupancyPct >= 80) return '#F2B766';
    return '#60A5FA';
  }
  if (project.amenityRating >= 4.8) return '#5BD68D';
  if (project.amenityRating >= 4.5) return '#F2B766';
  return '#60A5FA';
}

function getMetricFraction(project: BangaloreResidentialProject, metric: OverlayMetric): number {
  if (metric === 'occupancy') {
    return Math.max(0.05, Math.min(1, project.occupancyPct / 100));
  }
  return Math.max(0.05, Math.min(1, project.amenityRating / 5));
}

function D3OccupancyDonut({
  pct,
  color,
  size = 64,
}: {
  pct: number;
  color: string;
  size?: number;
}) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const radius = size / 2;
  const inner = radius - 6;
  const outer = radius - 1.5;

  const trackD = useMemo(() => {
    const gen = d3.arc<unknown>().innerRadius(inner).outerRadius(outer).startAngle(0).endAngle(Math.PI * 2);
    return gen({}) ?? '';
  }, [inner, outer]);

  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    const targetEnd = (Math.max(0, Math.min(100, pct)) / 100) * Math.PI * 2;
    const gen = d3
      .arc<number>()
      .innerRadius(inner)
      .outerRadius(outer)
      .cornerRadius(3)
      .startAngle(0)
      .endAngle((angle) => angle);

    const sel = d3.select(el);
    sel.interrupt();
    if (prefersReducedMotion) {
      sel.attr('d', gen(targetEnd) ?? '');
      return;
    }
    const prevAngle = Number(el.getAttribute('data-angle') ?? '0');
    const interp = d3.interpolateNumber(Number.isFinite(prevAngle) ? prevAngle : 0, targetEnd);
    sel
      .transition()
      .duration(480)
      .ease(d3.easeCubicOut)
      .attrTween('d', () => (t) => gen(interp(t)) ?? '')
      .on('end', () => {
        el.setAttribute('data-angle', String(targetEnd));
      });
  }, [pct, inner, outer, prefersReducedMotion]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className="shrink-0"
    >
      <g transform={`translate(${radius}, ${radius})`}>
        <path
          d={trackD}
          className="fill-[#E5E3DB] dark:fill-[#262B34]"
        />
        <path ref={pathRef} fill={color} />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-[#121417] dark:fill-[#F7F7F4] font-mono text-[12px] font-bold tabular-nums"
        >
          {pct}%
        </text>
      </g>
    </svg>
  );
}

interface BangaloreResidentialMapProps {
  variant?: 'full' | 'compact';
  onInquireDivision: (division: DivisionId) => void;
  onInquireItem?: (item: CatalogItem) => void;
  onSelectCatalog?: () => void;
  onOpenLiveChat?: (division: DivisionId) => void;
}

export function BangaloreResidentialMap({
  variant = 'full',
  onInquireDivision,
  onInquireItem,
  onSelectCatalog,
  onOpenLiveChat,
}: BangaloreResidentialMapProps) {
  const { language } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY[language] ?? COPY.en;
  const uid = useId().replace(/:/g, '');

  const [segment, setSegment] = useState<ResidentialSegment>('all');
  const [metric, setMetric] = useState<OverlayMetric>('occupancy');
  const [showOverlayZones, setShowOverlayZones] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('blr-res-aerospace');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoomK, setZoomK] = useState(1);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const arcsGroupRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const visibleProjects = useMemo(() => {
    if (segment === 'all') return BANGALORE_RESIDENTIAL_PROJECTS;
    return BANGALORE_RESIDENTIAL_PROJECTS.filter((p) => p.segment === segment);
  }, [segment]);

  const activeProject = useMemo(() => {
    return (
      visibleProjects.find((p) => p.id === selectedId) ??
      BANGALORE_RESIDENTIAL_PROJECTS.find((p) => p.id === selectedId) ??
      visibleProjects[0] ??
      BANGALORE_RESIDENTIAL_PROJECTS[0]
    );
  }, [selectedId, visibleProjects]);

  useEffect(() => {
    if (visibleProjects.length > 0 && !visibleProjects.some((p) => p.id === selectedId)) {
      setSelectedId(visibleProjects[0].id);
    }
  }, [visibleProjects, selectedId]);

  const summaryStats = useMemo(() => {
    const list = visibleProjects.length > 0 ? visibleProjects : BANGALORE_RESIDENTIAL_PROJECTS;
    const avgOcc = Math.round(d3.mean(list, (d) => d.occupancyPct) ?? 0);
    const avgAmenity = (d3.mean(list, (d) => d.amenityRating) ?? 0).toFixed(1);
    return { avgOcc, avgAmenity, count: list.length };
  }, [visibleProjects]);

  const segmentCounts = useMemo(() => {
    const counts: Record<ResidentialSegment, number> = {
      all: BANGALORE_RESIDENTIAL_PROJECTS.length,
      villas: 0,
      apartments: 0,
      plotted: 0,
      estates: 0,
    };
    for (const p of BANGALORE_RESIDENTIAL_PROJECTS) {
      counts[p.segment] += 1;
    }
    return counts;
  }, []);

  // GeoMercator projection fitted cleanly to Greater Bangalore bounding box
  const projection = useMemo(() => {
    const boundsFeature: GeoJSON.Feature<GeoJSON.Polygon> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [BMR_OUTER_RING],
      },
    };
    return d3
      .geoMercator()
      .fitExtent(
        [
          [56, 30],
          [SVG_WIDTH - 56, SVG_HEIGHT - 30],
        ],
        boundsFeature
      );
  }, []);

  const geoPath = useMemo(() => d3.geoPath(projection), [projection]);

  const bmrOuterPath = useMemo(
    () =>
      geoPath({
        type: 'Polygon',
        coordinates: [BMR_OUTER_RING],
      }) ?? '',
    [geoPath]
  );

  const bbmpCorePath = useMemo(
    () =>
      geoPath({
        type: 'Polygon',
        coordinates: [BBMP_CORE_RING],
      }) ?? '',
    [geoPath]
  );

  const lakePaths = useMemo(
    () =>
      BANGALORE_LAKES.map((lake) => ({
        ...lake,
        d:
          geoPath({
            type: 'Polygon',
            coordinates: [lake.coords],
          }) ?? '',
      })),
    [geoPath]
  );

  const corridorPaths = useMemo(
    () =>
      BANGALORE_CORRIDORS.map((c) => ({
        ...c,
        d:
          geoPath({
            type: 'LineString',
            coordinates: c.coords,
          }) ?? '',
      })),
    [geoPath]
  );

  const graticuleLines = useMemo(() => {
    const lats = [12.9, 13.0, 13.1, 13.2, 13.3];
    const lons = [77.5, 77.6, 77.7, 77.8];
    const horizontal = lats.map((lat) => {
      const pt = projection([77.49, lat]);
      return {
        label: `${lat.toFixed(1)}°N`,
        y: pt ? pt[1] : 0,
      };
    });
    const vertical = lons.map((lon) => {
      const pt = projection([lon, 12.86]);
      return {
        label: `${lon.toFixed(1)}°E`,
        x: pt ? pt[0] : 0,
      };
    });
    return { horizontal, vertical };
  }, [projection]);

  const catchmentScale = useMemo(
    () => d3.scaleSqrt().domain([20, 160]).range([24, 48]),
    []
  );

  const projectedProjects = useMemo(() => {
    const visibleIds = new Set(visibleProjects.map((p) => p.id));
    return BANGALORE_RESIDENTIAL_PROJECTS.map((project) => {
      const pt = projection(project.coords) ?? [SVG_WIDTH / 2, SVG_HEIGHT / 2];
      return {
        project,
        x: pt[0],
        y: pt[1],
        catchmentR: catchmentScale(project.totalUnits),
        isVisible: visibleIds.has(project.id),
      };
    });
  }, [projection, catchmentScale, visibleProjects]);

  const airportPt = useMemo(
    () => projection(KIA_AIRPORT_COORDS) ?? [520, 175],
    [projection]
  );
  const cbdPt = useMemo(
    () => projection(CBD_COORDS) ?? [350, 360],
    [projection]
  );

  // Set up D3 zoom & pan once (decoupled from hover/arc tweens)
  useEffect(() => {
    const svgEl = svgRef.current;
    const layerEl = zoomLayerRef.current;
    if (!svgEl || !layerEl) return;

    const behavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 3.8])
      .translateExtent([
        [-60, -40],
        [SVG_WIDTH + 60, SVG_HEIGHT + 40],
      ])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        d3.select(layerEl).attr('transform', event.transform.toString());
        setZoomK(event.transform.k);
      });

    zoomBehaviorRef.current = behavior;
    const svgSel = d3.select(svgEl);
    svgSel.call(behavior);
    // Avoid hijacking page scroll unless user intentionally zooms via buttons/double-click/pinch
    svgSel.on('wheel.zoom', null);

    return () => {
      svgSel.on('.zoom', null);
    };
  }, []);

  // Imperative D3 arc tween for each project's outer radial gauge ring (only re-runs on metric/reducedMotion change)
  useEffect(() => {
    const groupEl = arcsGroupRef.current;
    if (!groupEl) return;

    const arcGen = d3
      .arc<{ endAngle: number }>()
      .innerRadius(12)
      .outerRadius(15.5)
      .cornerRadius(2)
      .startAngle(0)
      .endAngle((d) => d.endAngle);

    const projectsById = new Map(
      BANGALORE_RESIDENTIAL_PROJECTS.map((project) => [project.id, project])
    );
    const pathElements = Array.from(
      groupEl.querySelectorAll<SVGPathElement>('path.res-metric-arc')
    );

    pathElements.forEach((pathEl) => {
      const projectId = pathEl.getAttribute('data-project-id');
      const project = projectId ? projectsById.get(projectId) : undefined;
      if (!project) return;

      const targetAngle = getMetricFraction(project, metric) * Math.PI * 2;
      const sel = d3.select(pathEl);
      sel.interrupt();

      if (prefersReducedMotion) {
        sel.attr('d', arcGen({ endAngle: targetAngle }) ?? '');
        pathEl.setAttribute('data-end-angle', String(targetAngle));
        return;
      }

      const prevAngle = Number(pathEl.getAttribute('data-end-angle') ?? '0');
      const interp = d3.interpolateNumber(
        Number.isFinite(prevAngle) ? prevAngle : 0,
        targetAngle
      );

      sel
        .transition()
        .duration(520)
        .ease(d3.easeCubicOut)
        .attrTween('d', () => (t) => arcGen({ endAngle: interp(t) }) ?? '')
        .on('end', () => {
          pathEl.setAttribute('data-end-angle', String(targetAngle));
        });
    });

    return () => {
      pathElements.forEach((pathEl) => {
        d3.select(pathEl).interrupt();
      });
    };
  }, [metric, prefersReducedMotion]);

  const flyToProject = useCallback(
    (projectId: string | 'reset') => {
      const svgEl = svgRef.current;
      const behavior = zoomBehaviorRef.current;
      if (!svgEl || !behavior) return;

      let targetTransform = d3.zoomIdentity;
      if (projectId !== 'reset') {
        const match = projectedProjects.find((p) => p.project.id === projectId);
        if (match) {
          const k = Math.min(2.3, match.project.zoomScale * 0.86);
          const tx = SVG_WIDTH / 2 - match.x * k;
          const ty = SVG_HEIGHT / 2 - match.y * k;
          targetTransform = d3.zoomIdentity.translate(tx, ty).scale(k);
        }
      }

      const sel = d3.select(svgEl);
      if (prefersReducedMotion) {
        sel.call(behavior.transform, targetTransform);
      } else {
        sel.transition().duration(460).ease(d3.easeCubicOut).call(behavior.transform, targetTransform);
      }
    },
    [projectedProjects, prefersReducedMotion]
  );

  const handleSelectProject = useCallback(
    (projectId: string, shouldFocusCamera = false) => {
      setSelectedId(projectId);
      if (shouldFocusCamera) {
        flyToProject(projectId);
      }
    },
    [flyToProject]
  );

  const handleZoomStep = (factor: number) => {
    const svgEl = svgRef.current;
    const behavior = zoomBehaviorRef.current;
    if (!svgEl || !behavior) return;
    const sel = d3.select(svgEl);
    if (prefersReducedMotion) {
      sel.call(behavior.scaleBy, factor);
    } else {
      sel.transition().duration(240).ease(d3.easeCubicOut).call(behavior.scaleBy, factor);
    }
  };

  const handleCopyRef = (code: string) => {
    const markCopied = () => {
      setCopiedRef(code);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedRef((prev) => (prev === code ? null : prev));
        copyTimerRef.current = null;
      }, 2100);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(markCopied)
        .catch(() => {
          const ta = document.createElement('textarea');
          ta.value = code;
          ta.setAttribute('readonly', '');
          ta.className = 'fixed -top-[9999px] -left-[9999px] opacity-0';
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
            markCopied();
          } finally {
            document.body.removeChild(ta);
          }
        });
    } else {
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.setAttribute('readonly', '');
      ta.className = 'fixed -top-[9999px] -left-[9999px] opacity-0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        markCopied();
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleInquireActive = () => {
    if (activeProject.catalogItemId && onInquireItem) {
      const match = CATALOG_ITEMS.find((item) => item.id === activeProject.catalogItemId);
      if (match) {
        onInquireItem(match);
        return;
      }
    }
    onInquireDivision('real-estate');
  };

  const invScale = 1 / Math.sqrt(Math.max(1, zoomK));
  const isCompact = variant === 'compact';

  const activeMetricColor = getMetricColor(activeProject, metric);
  const fullStars = Math.floor(activeProject.amenityRating);
  const hasHalfStar = activeProject.amenityRating - fullStars >= 0.35;

  return (
    <div
      id={isCompact ? undefined : 'bangalore-residential-map'}
      className={`${
        isCompact
          ? 'space-y-4'
          : 'pt-5 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-4'
      }`}
    >
      {/* Header Row with Quiet Unboxed Summary KPIs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766] mb-1">
            <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.kicker}</span>
          </div>
          <h4
            className={`font-display font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance ${
              isCompact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
            }`}
          >
            {copy.headline}
          </h4>
          {!isCompact && (
            <p className="text-xs text-[#4B515C] dark:text-[#B4BCC8] mt-1 leading-relaxed">
              {copy.subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs shrink-0">
          <div>
            <span className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] block">
              {copy.activeSites}
            </span>
            <span
              dir="ltr"
              className="font-mono text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
            >
              {summaryStats.count}
            </span>
          </div>
          <span aria-hidden="true" className="h-6 w-px bg-[#E3E2DC] dark:bg-[#2A2E35]" />
          <div>
            <span className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] block">
              {copy.avgOccupancy}
            </span>
            <span
              dir="ltr"
              className="font-mono text-sm font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
            >
              {summaryStats.avgOcc}%
            </span>
          </div>
          <span aria-hidden="true" className="h-6 w-px bg-[#E3E2DC] dark:bg-[#2A2E35]" />
          <div>
            <span className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF] block">
              {copy.avgAmenity}
            </span>
            <span
              dir="ltr"
              className="font-mono text-sm font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums"
            >
              {summaryStats.avgAmenity} / 5.0
            </span>
          </div>
        </div>
      </div>

      {/* Controls Toolbar: Segment Filter + Metric Overlay Switch + Zone Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div
          role="group"
          aria-label="Filter Bangalore residential projects by type"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-[#EFECE4] dark:bg-[#171B21] border border-[#E3E2DC] dark:border-[#2A2E35]"
        >
          {(['all', 'villas', 'apartments', 'plotted', 'estates'] as ResidentialSegment[]).map(
            (segKey) => {
              const active = segment === segKey;
              return (
                <button
                  key={segKey}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSegment(segKey)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    active
                      ? 'bg-[#121417] text-white dark:bg-[#D69E56] dark:text-[#121417]'
                      : 'text-[#4B515C] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                  }`}
                >
                  <span>{copy.segments[segKey]}</span>
                  <span
                    dir="ltr"
                    className={`font-mono text-[10px] tabular-nums ${
                      active
                        ? 'text-[#F2C98A] dark:text-[#121417]/80'
                        : 'text-[#6B7280] dark:text-[#8E95A2]'
                    }`}
                  >
                    {segmentCounts[segKey]}
                  </span>
                </button>
              );
            }
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={copy.metricLabel}
            className="inline-flex items-center gap-1 p-1 rounded-md bg-[#EFECE4] dark:bg-[#171B21] border border-[#E3E2DC] dark:border-[#2A2E35]"
          >
            <button
              type="button"
              aria-pressed={metric === 'occupancy'}
              onClick={() => setMetric('occupancy')}
              className={`px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                metric === 'occupancy'
                  ? 'bg-white dark:bg-[#242A33] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                  : 'text-[#525866] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
              }`}
            >
              {copy.metricOccupancy}
            </button>
            <button
              type="button"
              aria-pressed={metric === 'amenity'}
              onClick={() => setMetric('amenity')}
              className={`px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                metric === 'amenity'
                  ? 'bg-white dark:bg-[#242A33] text-[#121417] dark:text-[#F7F7F4] shadow-2xs'
                  : 'text-[#525866] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
              }`}
            >
              {copy.metricAmenity}
            </button>
          </div>

          <button
            type="button"
            aria-pressed={showOverlayZones}
            onClick={() => setShowOverlayZones((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              showOverlayZones
                ? 'bg-[#FAF7F0] dark:bg-[#221C13] border-[#9A5B13]/60 dark:border-[#D69E56]/60 text-[#121417] dark:text-[#F2C98A]'
                : 'bg-white dark:bg-[#16191D] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#9CA3AF]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            <span>{copy.corridorsBtn}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Interactive D3 Bangalore Map Viewport + Click-to-View Project Inspector */}
      <div
        className={`grid grid-cols-1 gap-4 items-stretch ${
          isCompact ? '' : 'lg:grid-cols-12'
        }`}
      >
        {/* D3 Interactive SVG Map */}
        <div
          dir="ltr"
          className={`relative rounded-lg border border-[#D9D6CC] dark:border-[#2A2E35] bg-[#10141A] overflow-hidden flex flex-col justify-between ${
            isCompact ? '' : 'lg:col-span-7'
          }`}
        >
          {/* Floating Map Zoom Controls */}
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 print:hidden">
            <button
              type="button"
              onClick={() => handleZoomStep(1.4)}
              aria-label={copy.zoomIn}
              title={copy.zoomIn}
              className="w-8 h-8 rounded bg-[#161C24]/95 border border-white/15 hover:border-[#D69E56] text-[#F7F7F4] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(0.72)}
              aria-label={copy.zoomOut}
              title={copy.zoomOut}
              className="w-8 h-8 rounded bg-[#161C24]/95 border border-white/15 hover:border-[#D69E56] text-[#F7F7F4] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => flyToProject('reset')}
              aria-label={copy.resetView}
              title={copy.resetView}
              className="w-8 h-8 rounded bg-[#161C24]/95 border border-white/15 hover:border-[#D69E56] text-[#F2C98A] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Quiet Top-Left Cartographic Scale Label (unboxed) */}
          <div className="pointer-events-none absolute top-3 left-3.5 z-10 text-[10px] font-mono text-[#CBD1DB]/85 tracking-wide">
            <span className="text-[#F2C98A] font-semibold">BENGALURU</span>
            <span aria-hidden="true" className="mx-1.5 text-white/30">
              ·
            </span>
            <span className="tabular-nums">12.9°–13.4°N, 77.5°–77.8°E</span>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            role="img"
            aria-label="Interactive D3.js map of Mahi Group residential advisory projects in Bangalore"
            className={`w-full block select-none cursor-grab active:cursor-grabbing ${
              isCompact ? 'h-[310px] sm:h-[360px]' : 'h-[340px] sm:h-[430px] lg:h-full lg:min-h-[450px]'
            }`}
          >
            <defs>
              <radialGradient id={`blr-bg-${uid}`} cx="50%" cy="48%" r="65%">
                <stop offset="0%" stopColor="#1B222D" />
                <stop offset="100%" stopColor="#0D1117" />
              </radialGradient>
              <radialGradient id={`blr-core-${uid}`} cx="50%" cy="55%" r="55%">
                <stop offset="0%" stopColor="#D69E56" stopOpacity="0.11" />
                <stop offset="100%" stopColor="#D69E56" stopOpacity="0.01" />
              </radialGradient>
            </defs>

            <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill={`url(#blr-bg-${uid})`} />

            <g ref={zoomLayerRef}>
              {/* Subtle Coordinate Graticule */}
              <g aria-hidden="true">
                {graticuleLines.horizontal.map((line) => (
                  <g key={line.label}>
                    <line
                      x1={0}
                      x2={SVG_WIDTH}
                      y1={line.y}
                      y2={line.y}
                      stroke="#FFFFFF"
                      strokeOpacity={0.055}
                      strokeWidth={0.75 / Math.max(1, zoomK * 0.6)}
                    />
                    <text
                      x={10}
                      y={line.y - 3}
                      fill="#94A3B8"
                      fillOpacity={0.45}
                      fontSize={8.5 * invScale}
                      fontFamily="monospace"
                    >
                      {line.label}
                    </text>
                  </g>
                ))}
                {graticuleLines.vertical.map((line) => (
                  <g key={line.label}>
                    <line
                      x1={line.x}
                      x2={line.x}
                      y1={0}
                      y2={SVG_HEIGHT}
                      stroke="#FFFFFF"
                      strokeOpacity={0.055}
                      strokeWidth={0.75 / Math.max(1, zoomK * 0.6)}
                    />
                    <text
                      x={line.x + 4}
                      y={SVG_HEIGHT - 8}
                      fill="#94A3B8"
                      fillOpacity={0.45}
                      fontSize={8.5 * invScale}
                      fontFamily="monospace"
                    >
                      {line.label}
                    </text>
                  </g>
                ))}
              </g>

              {/* Greater Bangalore Outer Silhouette */}
              <path
                d={bmrOuterPath}
                fill="#18202B"
                fillOpacity={0.72}
                stroke="#D69E56"
                strokeOpacity={0.22}
                strokeWidth={1.1}
                strokeDasharray="4 4"
              />

              {/* Inner BBMP Urban Core Contour */}
              {showOverlayZones && (
                <path
                  d={bbmpCorePath}
                  fill={`url(#blr-core-${uid})`}
                  stroke="#E5E7EB"
                  strokeOpacity={0.14}
                  strokeWidth={1}
                />
              )}

              {/* Iconic Bangalore Lakes */}
              <g aria-hidden="true">
                {lakePaths.map((lake) => (
                  <path
                    key={lake.id}
                    d={lake.d}
                    fill="#38BDF8"
                    fillOpacity={0.18}
                    stroke="#7DD3FC"
                    strokeOpacity={0.34}
                    strokeWidth={0.8}
                  />
                ))}
              </g>

              {/* Road Corridors & Metro Spine */}
              {showOverlayZones && (
                <g aria-hidden="true">
                  {corridorPaths.map((c) => (
                    <path
                      key={c.id}
                      d={c.d}
                      fill="none"
                      stroke={
                        c.kind === 'metro'
                          ? '#A78BFA'
                          : c.kind === 'ring'
                            ? '#D69E56'
                            : '#94A3B8'
                      }
                      strokeOpacity={c.kind === 'metro' ? 0.55 : c.kind === 'ring' ? 0.36 : 0.32}
                      strokeWidth={c.kind === 'highway' ? 1.6 : c.kind === 'metro' ? 1.5 : 1.15}
                      strokeDasharray={
                        c.kind === 'ring'
                          ? '5 4'
                          : c.kind === 'metro'
                            ? '2 3'
                            : undefined
                      }
                      strokeLinecap="round"
                    />
                  ))}
                </g>
              )}

              {/* Geographic Reference Landmarks: KIA Airport & MG Road CBD */}
              <g aria-hidden="true" transform={`translate(${airportPt[0]}, ${airportPt[1]}) scale(${invScale})`}>
                <line x1={-6} y1={0} x2={6} y2={0} stroke="#CBD5E1" strokeOpacity={0.65} strokeWidth={1.3} />
                <line x1={0} y1={-6} x2={0} y2={6} stroke="#CBD5E1" strokeOpacity={0.65} strokeWidth={1.3} />
                <circle r={3} fill="none" stroke="#CBD5E1" strokeOpacity={0.55} strokeWidth={0.9} />
                <text
                  x={-9}
                  y={-7}
                  textAnchor="end"
                  fill="#CBD5E1"
                  fillOpacity={0.72}
                  fontSize={8}
                  fontFamily="monospace"
                >
                  BLR Airport
                </text>
              </g>

              <g aria-hidden="true" transform={`translate(${cbdPt[0]}, ${cbdPt[1]}) scale(${invScale})`}>
                <rect
                  x={-2.5}
                  y={-2.5}
                  width={5}
                  height={5}
                  fill="none"
                  stroke="#94A3B8"
                  strokeOpacity={0.6}
                  strokeWidth={0.9}
                  transform="rotate(45)"
                />
                <text
                  x={0}
                  y={11}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fillOpacity={0.65}
                  fontSize={7.5}
                  fontFamily="monospace"
                >
                  CBD
                </text>
              </g>

              {/* Soft Catchment Radius Halos (scaleSqrt by project unit count) */}
              {showOverlayZones && (
                <g aria-hidden="true">
                  {projectedProjects.map(({ project, x, y, catchmentR, isVisible }) => {
                    const isSelected = activeProject.id === project.id;
                    const color = getMetricColorDark(project, metric);
                    return (
                      <circle
                        key={`halo-${project.id}`}
                        cx={x}
                        cy={y}
                        r={isSelected ? catchmentR * 1.16 : catchmentR}
                        fill={color}
                        fillOpacity={!isVisible ? 0.01 : isSelected ? 0.16 : 0.06}
                        stroke={color}
                        strokeOpacity={!isVisible ? 0.04 : isSelected ? 0.45 : 0.18}
                        strokeWidth={isSelected ? 1.1 : 0.65}
                        className="transition-all duration-300"
                      />
                    );
                  })}
                </g>
              )}

              {/* Imperative D3 Radial Metric Arc Layer */}
              <g ref={arcsGroupRef} aria-hidden="true">
                {projectedProjects.map(({ project, x, y, isVisible }) => {
                  const color = getMetricColorDark(project, metric);
                  return (
                    <g
                      key={`arc-wrap-${project.id}`}
                      transform={`translate(${x}, ${y}) scale(${invScale})`}
                      opacity={isVisible ? 1 : 0.18}
                    >
                      <circle
                        r={13.75}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={0.14}
                        strokeWidth={3.2}
                      />
                      <path
                        className="res-metric-arc"
                        data-project-id={project.id}
                        fill={color}
                      />
                    </g>
                  );
                })}
              </g>

              {/* Interactive Project Nodes */}
              <g>
                {projectedProjects.map(({ project, x, y, isVisible }) => {
                  const isSelected = activeProject.id === project.id;
                  const isHovered = hoveredId === project.id;
                  const accent = getMetricColorDark(project, metric);
                  const badgeValue =
                    metric === 'occupancy'
                      ? `${project.occupancyPct}%`
                      : `${project.amenityRating.toFixed(1)}`;

                  return (
                    <g
                      key={project.id}
                      role="button"
                      tabIndex={isVisible ? 0 : -1}
                      aria-pressed={isSelected}
                      aria-label={`${project.title}, ${project.district}. Occupancy ${project.occupancyPct}%, Amenity rating ${project.amenityRating.toFixed(1)} out of 5.`}
                      transform={`translate(${x}, ${y}) scale(${invScale})`}
                      opacity={isVisible ? 1 : 0.22}
                      onClick={() => handleSelectProject(project.id, false)}
                      onDoubleClick={() => handleSelectProject(project.id, true)}
                      onMouseEnter={() => setHoveredId(project.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === project.id ? null : prev))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectProject(project.id, false);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {/* Accessible 40px+ hit area */}
                      <circle r={20} fill="transparent" />

                      {/* Selection focus ring */}
                      {(isSelected || isHovered) && (
                        <circle
                          r={19}
                          fill="none"
                          stroke={isSelected ? '#F2C98A' : '#FFFFFF'}
                          strokeOpacity={isSelected ? 0.92 : 0.45}
                          strokeWidth={isSelected ? 1.8 : 1}
                        />
                      )}

                      {/* Core node disk */}
                      <circle
                        r={10.5}
                        fill={isSelected ? '#F7F7F4' : '#121720'}
                        stroke={accent}
                        strokeWidth={isSelected ? 2.1 : 1.5}
                      />

                      {/* Live numeric value inside node */}
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isSelected ? '#121417' : '#F7F7F4'}
                        fontSize={metric === 'occupancy' ? 6.8 : 7.4}
                        fontWeight={700}
                        fontFamily="monospace"
                      >
                        {badgeValue}
                      </text>

                      {/* Crisp neighborhood caption */}
                      <g
                        transform={`translate(${project.labelDx}, ${project.labelDy})`}
                        className="pointer-events-none"
                      >
                        <text
                          textAnchor={project.labelAnchor}
                          fill={isSelected ? '#FCE3B8' : '#E5E7EB'}
                          fontSize={isSelected ? 9.8 : 8.9}
                          fontWeight={isSelected ? 700 : 500}
                          stroke="#0D1117"
                          strokeWidth={2.8}
                          paintOrder="stroke"
                        >
                          {project.shortLabel}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>

          {/* Bottom Integrated Legend Bar (unboxed metadata with quiet separators) */}
          <div className="px-3.5 py-2.5 bg-[#0C1016] border-t border-white/10 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[10.5px] text-[#CBD1DB]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="w-2.5 h-[3px] rounded-full bg-[#5BD68D]" />
                <span>{metric === 'occupancy' ? copy.legendHigh : copy.legendAmenityTop}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="w-2.5 h-[3px] rounded-full bg-[#F2B766]" />
                <span>{metric === 'occupancy' ? copy.legendStrong : copy.legendAmenityHigh}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="w-2.5 h-[3px] rounded-full bg-[#60A5FA]" />
                <span>{metric === 'occupancy' ? copy.legendActive : copy.legendAmenityGood}</span>
              </span>
            </div>
            <span className="text-[10px] text-[#94A3B8] hidden sm:inline">
              {copy.clickHint}
            </span>
          </div>
        </div>

        {/* Click-to-View Project Details Inspector */}
        <div
          className={`rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#16191D] p-5 flex flex-col justify-between gap-4 ${
            isCompact ? '' : 'lg:col-span-5'
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeProject.id}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {/* Project Identity Header (zero pills, clean inline metadata) */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleCopyRef(activeProject.referenceCode)}
                      title={`${copy.copyRef} ${activeProject.referenceCode}`}
                      className="inline-flex items-center gap-1 font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                    >
                      <span dir="ltr">{activeProject.referenceCode}</span>
                      {copiedRef === activeProject.referenceCode ? (
                        <Check className="w-3 h-3 text-[#1E6B43] dark:text-[#5BD68D] print:hidden" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-75 print:hidden" aria-hidden="true" />
                      )}
                      {copiedRef === activeProject.referenceCode && (
                        <span className="font-sans text-[10px] text-[#1E6B43] dark:text-[#5BD68D] print:hidden">
                          {copy.copied}
                        </span>
                      )}
                    </button>
                    <span aria-hidden="true" className="text-[#9CA3AF]">
                      ·
                    </span>
                    <span className="text-[#525866] dark:text-[#B4BCC8] truncate">
                      {copy.segments[activeProject.segment]}
                    </span>
                  </div>
                  <span
                    dir="ltr"
                    className="font-mono text-[10px] text-[#6B7280] dark:text-[#8E95A2] tabular-nums shrink-0"
                  >
                    {activeProject.coordDisplay}
                  </span>
                </div>

                <h5 className="font-display text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                  {activeProject.title}
                </h5>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#525866] dark:text-[#A8AFB9]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{activeProject.district}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.airportDrive(activeProject.airportDriveMins)}</span>
                </div>
              </div>

              {/* Dual Primary Metrics: D3 Radial Occupancy Gauge + Amenity Rating */}
              <div className="grid grid-cols-2 gap-3 py-3.5 border-y border-[#EBEAE4] dark:border-[#262B34]">
                <div className="flex items-center gap-3 min-w-0">
                  <D3OccupancyDonut
                    pct={activeProject.occupancyPct}
                    color={activeMetricColor}
                    size={58}
                  />
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                      {copy.occupancyLabel}
                    </div>
                    <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mt-0.5 leading-snug tabular-nums">
                      {copy.occupiedOf(
                        activeProject.occupiedUnits,
                        activeProject.totalUnits,
                        activeProject.unitNoun
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-center ps-3 border-s border-[#EBEAE4] dark:border-[#262B34] min-w-0">
                  <div className="text-[10.5px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                    {copy.amenityRatingLabel}
                  </div>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span
                      dir="ltr"
                      className="font-mono text-xl font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                    >
                      {activeProject.amenityRating.toFixed(1)}
                    </span>
                    <span dir="ltr" className="font-mono text-xs text-[#6B7280] dark:text-[#8E95A2]">
                      / 5.0
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 mt-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((starIdx) => {
                      const filled = starIdx < fullStars;
                      const half = !filled && starIdx === fullStars && hasHalfStar;
                      return (
                        <Star
                          key={starIdx}
                          className={`w-3.5 h-3.5 ${
                            filled
                              ? 'text-[#B87324] fill-[#B87324] dark:text-[#F2B766] dark:fill-[#F2B766]'
                              : half
                                ? 'text-[#B87324] fill-[#B87324]/45 dark:text-[#F2B766] dark:fill-[#F2B766]/45'
                                : 'text-[#D4D2C9] dark:text-[#343942]'
                          }`}
                        />
                      );
                    })}
                    <span className="ms-1 text-[10px] text-[#6B7280] dark:text-[#8E95A2] tabular-nums">
                      ({copy.auditsLabel(activeProject.auditCount)})
                    </span>
                  </div>
                </div>
              </div>

              {/* 4-Dimension Audited Amenity Breakdown (inline SVG proportional bars — zero inline styles) */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {copy.amenityBreakdownTitle}
                </div>
                <div className="space-y-2">
                  {activeProject.amenityBreakdown.map((dim) => {
                    const barPct = Math.max(8, Math.min(100, (dim.score / 5) * 100));
                    const barColor =
                      dim.score >= 4.8
                        ? '#1E6B43'
                        : dim.score >= 4.5
                          ? '#9A5B13'
                          : '#3B82F6';
                    return (
                      <div key={dim.key} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-[11px]">
                          <span className="text-[#4B515C] dark:text-[#CBD1DB] truncate">
                            {copy.amenityKeys[dim.key]}
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums shrink-0"
                          >
                            {dim.score.toFixed(1)}
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 100 4"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className="w-full h-[5px] block rounded-full overflow-hidden"
                        >
                          <rect
                            x={0}
                            y={0}
                            width={100}
                            height={4}
                            className="fill-[#EAE8E0] dark:fill-[#252A33]"
                          />
                          <rect
                            x={0}
                            y={0}
                            width={barPct}
                            height={4}
                            rx={2}
                            fill={barColor}
                          />
                        </svg>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Key Specifications & Indicative Value */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-[#EBEAE4] dark:border-[#262B34] text-xs">
                <div>
                  <dt className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
                    {copy.configuration}
                  </dt>
                  <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] mt-0.5 leading-snug">
                    {activeProject.configuration}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
                    {copy.indicativeValue} ({currency})
                  </dt>
                  <dd
                    dir="ltr"
                    className="font-mono font-bold text-[#9A5B13] dark:text-[#F2B766] mt-0.5 tabular-nums"
                  >
                    {formatEstimateRange(activeProject.estimateRangeInr, currency)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[10.5px] text-[#525866] dark:text-[#9CA3AF]">
                    {copy.approvals}
                  </dt>
                  <dd className="text-[11.5px] text-[#4B515C] dark:text-[#CBD1DB] mt-0.5">
                    {activeProject.approvals} ·{' '}
                    <span className="font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                      {activeProject.handoverStatus}
                    </span>
                  </dd>
                </div>
              </dl>

              {/* Concise Project Highlights */}
              <ul className="space-y-1 text-[11.5px] text-[#4B515C] dark:text-[#CBD1DB]">
                {activeProject.highlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-1.5">
                    <Check
                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          {/* Footer Action Row */}
          <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#262B34] space-y-2.5 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleInquireActive}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[38px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span>{copy.scheduleVisitCta}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              {onOpenLiveChat && (
                <button
                  type="button"
                  onClick={() => onOpenLiveChat('real-estate')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[38px] rounded-md border border-[#9A5B13]/50 bg-[#FAF7F0] dark:bg-[#221C13] hover:border-[#9A5B13] text-[#121417] dark:text-[#F2C98A] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                  <span>{copy.liveChatCta}</span>
                </button>
              )}

              {onSelectCatalog && (
                <button
                  type="button"
                  onClick={onSelectCatalog}
                  className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-[#525866] dark:text-[#CBD1DB] hover:text-[#9A5B13] dark:hover:text-[#F2B766] underline underline-offset-4 px-1 py-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.viewCatalogCta}</span>
                </button>
              )}
            </div>
            <div className="text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                {copy.advisorLine}:{' '}
                <span className="font-semibold text-[#121417] dark:text-[#E5E7EB]">
                  {REAL_ESTATE_BDM_CONTACT.name}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <a
                href={REAL_ESTATE_BDM_CONTACT.phoneHref}
                dir="ltr"
                className="font-mono hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
              >
                {REAL_ESTATE_BDM_CONTACT.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Synchronized Quick-Compare Project Strip (keyboard accessible jump + camera focus) */}
      <div className="space-y-1.5 print:hidden">
        <div className="text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF]">
          {copy.quickIndexHeading}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {visibleProjects.map((project) => {
            const isSelected = activeProject.id === project.id;
            return (
              <button
                key={`idx-${project.id}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectProject(project.id, true)}
                onMouseEnter={() => setHoveredId(project.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === project.id ? null : prev))}
                className={`text-start px-3 py-2 rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  isSelected
                    ? 'bg-[#121417] dark:bg-[#231D14] text-white dark:text-[#F7F7F4] border-[#9A5B13] dark:border-[#D69E56]'
                    : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/70'
                }`}
              >
                <div className="text-[11px] font-semibold truncate">{project.shortLabel}</div>
                <div
                  dir="ltr"
                  className={`mt-0.5 flex items-center gap-1.5 font-mono text-[10px] tabular-nums ${
                    isSelected ? 'text-[#E5E7EB]' : 'text-[#525866] dark:text-[#A8AFB9]'
                  }`}
                >
                  <span
                    className={
                      project.occupancyPct >= 90
                        ? isSelected
                          ? 'text-[#6EE7A8] font-semibold'
                          : 'text-[#1E6B43] dark:text-[#5BD68D] font-semibold'
                        : isSelected
                          ? 'text-[#F2C98A] font-semibold'
                          : 'text-[#9A5B13] dark:text-[#F2B766] font-semibold'
                    }
                  >
                    {project.occupancyPct}%
                  </span>
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                  <span>{project.amenityRating.toFixed(1)}/5</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screen-reader announcement for copied reference codes */}
      <span className="sr-only" role="status" aria-live="polite">
        {copiedRef ? `${copy.copied} ${copiedRef}` : ''}
      </span>
    </div>
  );
}
