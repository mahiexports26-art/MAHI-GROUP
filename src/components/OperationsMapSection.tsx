import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  Activity,
  ArrowUpRight,
  Clock,
  Compass,
  Globe2,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Navigation,
  Phone,
  RotateCcw,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  MANPOWER_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { InquiryDivision } from './ConsultationDesk';
import {
  AVAILABILITY_COPY,
  AVAILABILITY_TIER_META,
  AvailabilityTier,
  CREW_TIERS,
  CrewSizeTier,
  formatWaitWindow,
  getAvailabilityTierForProfile,
  getEffectiveCapacityPct,
  OperationsMobilizationD3Strip,
  REGIONAL_AVAILABILITY_DATA,
} from './OperationsAvailabilityOverlay';
import { ReadingTimeBadge } from './ReadingTimeBadge';

interface OperationsMapSectionProps {
  onInquireDivision: (division: InquiryDivision) => void;
  onOpenLiveChat: (division?: DivisionId) => void;
}

type MapScope = 'bangalore' | 'beyond';
type DivisionFilter = 'all' | DivisionId;

interface ProjectLocationNode {
  id: string;
  scope: MapScope;
  code: string;
  name: string;
  zoneLabel: string;
  coords: [number, number]; // [lon, lat]
  coordDisplay: string;
  primaryDivision: DivisionId;
  divisions: DivisionId[];
  radiusDeg: number;
  summary: string;
  projects: string[];
  leadName: string;
  leadRole: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  whatsappUrl: string;
  zoomScale: number;
  labelDx?: number;
  labelDy?: number;
  countryIso?: string;
}

const SVG_WIDTH = 860;
const SVG_HEIGHT = 480;

const DIVISION_META: Record<
  DivisionId,
  { label: string; color: string; badgeClass: string }
> = {
  manpower: {
    label: 'Manpower & MEP',
    color: '#60A5FA',
    badgeClass: 'bg-[#1D4ED8]/15 text-[#93C5FD] border-[#60A5FA]/40',
  },
  'real-estate': {
    label: 'Real Estate',
    color: '#D69E56',
    badgeClass: 'bg-[#9A5B13]/20 text-[#F2B766] border-[#D69E56]/45',
  },
  'premium-cars': {
    label: 'Premium Cars',
    color: '#E5E7EB',
    badgeClass: 'bg-white/10 text-[#F7F7F4] border-white/30',
  },
  exports: {
    label: 'Exports & Cold-Chain',
    color: '#5BD68D',
    badgeClass: 'bg-[#126032]/30 text-[#6EE7A8] border-[#5BD68D]/45',
  },
};

const BANGALORE_ARTERIALS: {
  id: string;
  label: string;
  coords: [number, number][];
  dashed?: boolean;
}[] = [
  {
    id: 'nh44',
    label: 'NH-44 (BB Road)',
    coords: [
      [77.592, 13.028],
      [77.612, 13.095],
      [77.648, 13.162],
      [77.674, 13.218],
      [77.710, 13.247],
      [77.728, 13.335],
    ],
  },
  {
    id: 'strr',
    label: 'STRR Logistics Corridor',
    coords: [
      [77.545, 13.255],
      [77.638, 13.268],
      [77.710, 13.247],
      [77.768, 13.275],
      [77.812, 13.205],
      [77.792, 13.112],
    ],
    dashed: true,
  },
  {
    id: 'orr',
    label: 'Outer Ring Road (Hebbal–Whitefield)',
    coords: [
      [77.555, 13.035],
      [77.592, 13.035],
      [77.645, 13.025],
      [77.692, 12.998],
      [77.750, 12.970],
    ],
  },
  {
    id: 'airport-feeder',
    label: 'KIA Aerospace & Cold-Chain Link',
    coords: [
      [77.683, 13.370],
      [77.710, 13.247],
      [77.706, 13.198],
      [77.734, 13.168],
    ],
    dashed: true,
  },
];

const PROJECT_LOCATIONS: ProjectLocationNode[] = [
  // BANGALORE PROJECT LOCATIONS & SERVICE AREAS
  {
    id: 'blr-devanahalli-hq',
    scope: 'bangalore',
    code: 'BLR-01 · HQ',
    name: 'Mahi Group',
    zoneLabel: 'Bangalore Rural Central Dispatch',
    coords: [77.71, 13.247],
    coordDisplay: '13.247° N, 77.710° E',
    primaryDivision: 'manpower',
    divisions: ['manpower', 'real-estate', 'exports', 'premium-cars'],
    radiusDeg: 0.042,
    summary:
      'Registered India Branch Office (BB Road, Devanahalli Town, Bangalore Rural 562110 · GSTIN 29AEOPI0540M) coordinating group leadership, statutory compliance, and pan-India dispatch.',
    projects: [
      'Group Command & Legal Governance Desk',
      'Industrial Manpower Mobilization & Trade Testing',
      'Multi-Division Client Briefings & Contracts',
    ],
    leadName: DIRECTOR_CONTACT.name,
    leadRole: DIRECTOR_CONTACT.role,
    phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
    phoneHref: DIRECTOR_CONTACT.phoneHref,
    email: DIRECTOR_CONTACT.email,
    whatsappUrl: DIRECTOR_CONTACT.whatsappUrl,
    zoomScale: 1.85,
    labelDx: 0,
    labelDy: -18,
  },
  {
    id: 'blr-nh44-corridor',
    scope: 'bangalore',
    code: 'BLR-02 · NH-44',
    name: 'BB Road (NH-44) Commercial Corridor',
    zoneLabel: '8 Mins to KIA Airport',
    coords: [77.674, 13.218],
    coordDisplay: '13.218° N, 77.674° E',
    primaryDivision: 'real-estate',
    divisions: ['real-estate'],
    radiusDeg: 0.036,
    summary:
      'High-visibility 320 ft highway frontage commercial parcels, corporate showrooms, and verified A-Khata investment titles along the North Bangalore airport spine.',
    projects: [
      'NH-44 Airport Corridor Commercial Lands',
      'BIAAPA Approved Showroom & Retail Plots',
      'Mother-Deed Legal Verification & Encumbrance Audits',
    ],
    leadName: REAL_ESTATE_CONTACT.name,
    leadRole: REAL_ESTATE_CONTACT.role,
    phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_CONTACT.phoneHref,
    email: REAL_ESTATE_CONTACT.email,
    whatsappUrl: REAL_ESTATE_CONTACT.whatsappUrl,
    zoomScale: 2.1,
    labelDx: -58,
    labelDy: 16,
  },
  {
    id: 'blr-aerospace-sez',
    scope: 'bangalore',
    code: 'BLR-03 · SEZ',
    name: 'KIADB Aerospace Park & ITIR Zone',
    zoneLabel: 'Aerospace & Defense Growth Belt',
    coords: [77.742, 13.155],
    coordDisplay: '13.155° N, 77.742° E',
    primaryDivision: 'real-estate',
    divisions: ['real-estate', 'manpower'],
    radiusDeg: 0.044,
    summary:
      'Gated luxury plotted residential layouts, institutional R&D campuses, and facility engineering manpower near Shell Technology Centre and Boeing Aerospace corridor.',
    projects: [
      'Aerospace Park Gated Plotted Land Layouts',
      'Commercial Tech Park & Industrial MEP Crews',
      'Developer Joint-Venture & DC Conversion Advisory',
    ],
    leadName: REAL_ESTATE_BDM_CONTACT.name,
    leadRole: `${REAL_ESTATE_BDM_CONTACT.role} · Real Estate`,
    phoneDisplay: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_BDM_CONTACT.phoneHref,
    email: REAL_ESTATE_BDM_CONTACT.email,
    whatsappUrl: REAL_ESTATE_BDM_CONTACT.whatsappUrl,
    zoomScale: 2.05,
    labelDx: 56,
    labelDy: 20,
  },
  {
    id: 'blr-strr-freight',
    scope: 'bangalore',
    code: 'BLR-04 · STRR',
    name: 'STRR Industrial & Logistics Belt',
    zoneLabel: 'Satellite Town Ring Road',
    coords: [77.772, 13.282],
    coordDisplay: '13.282° N, 77.772° E',
    primaryDivision: 'real-estate',
    divisions: ['real-estate', 'manpower'],
    radiusDeg: 0.04,
    summary:
      'Multi-acre industrial and logistics warehousing parcels connecting NH-44, NH-75, and Tumkur Road with turnkey technical workforce staffing.',
    projects: [
      '8-Acre Leveled Logistics & Fulfillment Yards',
      'KIADB Industrial Zoning & Freight Fleet Access',
      '24/7 Site Facility, Electrical & HVAC Teams',
    ],
    leadName: REAL_ESTATE_CONTACT.name,
    leadRole: REAL_ESTATE_CONTACT.role,
    phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_CONTACT.phoneHref,
    email: REAL_ESTATE_CONTACT.email,
    whatsappUrl: REAL_ESTATE_CONTACT.whatsappUrl,
    zoomScale: 2.0,
    labelDx: 50,
    labelDy: -16,
  },
  {
    id: 'blr-kia-cargo',
    scope: 'bangalore',
    code: 'BLR-05 · CARGO',
    name: 'Kempegowda Air Cargo Terminal (BLR)',
    zoneLabel: 'Cold-Chain & CBU Clearance',
    coords: [77.706, 13.198],
    coordDisplay: '13.198° N, 77.706° E',
    primaryDivision: 'exports',
    divisions: ['exports', 'premium-cars'],
    radiusDeg: 0.032,
    summary:
      'APEDA & phytosanitary clearance hub dispatching 4°C–8°C fresh produce to Dubai DXB, Doha & London, plus enclosed luxury vehicle air-freight coordination.',
    projects: [
      'Sub-18 Hr Bangalore-to-Dubai Perishable Air Freight',
      'APEDA, FSSAI & Customs Legal Documentation Desk',
      'Priority Luxury CBU Vehicle Terminal Handling',
    ],
    leadName: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
    leadRole: EXPORTS_LEGAL_ADVISOR_CONTACT.role,
    phoneDisplay: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
    phoneHref: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
    email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
    whatsappUrl: EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl,
    zoomScale: 2.2,
    labelDx: -54,
    labelDy: -16,
  },
  {
    id: 'blr-nandi-orchards',
    scope: 'bangalore',
    code: 'BLR-06 · AGRO',
    name: 'Nandi Hills Agro & Cold-Chain Belt',
    zoneLabel: 'Managed Orchards & Export Farms',
    coords: [77.683, 13.37],
    coordDisplay: '13.370° N, 77.683° E',
    primaryDivision: 'exports',
    divisions: ['exports', 'real-estate'],
    radiusDeg: 0.042,
    summary:
      'Dawn-harvested vine tomatoes, export-grade okra, G4 green chilies, and managed farmland estates pre-cooled within 4 hours of harvest.',
    projects: [
      'Direct Contract Farming & Pre-Cooling Packhouses',
      'Managed Coconut & Orchard Farmland Parcels',
      'Residue-Free GlobalGAP Traceability Lots',
    ],
    leadName: EXPORTS_CONTACT.name,
    leadRole: EXPORTS_CONTACT.role,
    phoneDisplay: EXPORTS_CONTACT.phoneDisplay,
    phoneHref: EXPORTS_CONTACT.phoneHref,
    email: EXPORTS_CONTACT.email,
    whatsappUrl: EXPORTS_CONTACT.whatsappUrl,
    zoomScale: 2.0,
    labelDx: 0,
    labelDy: -18,
  },
  {
    id: 'blr-hebbal-orr',
    scope: 'bangalore',
    code: 'BLR-07 · ORR',
    name: 'Hebbal – Outer Ring Road MEP & Fleet',
    zoneLabel: 'North-Central Corporate Hub',
    coords: [77.592, 13.035],
    coordDisplay: '13.035° N, 77.592° E',
    primaryDivision: 'premium-cars',
    divisions: ['premium-cars', 'manpower'],
    radiusDeg: 0.048,
    summary:
      'KA-registered executive SUVs, 180-point vehicle diagnostics, enclosed carrier staging, and commercial MEP engineering maintenance teams across Hebbal & CBD.',
    projects: [
      'Executive CBU & Indian Hybrid Lounge Fleet Staging',
      'RTO Ownership Transfers & Comprehensive Diagnostics',
      'Hospitality & Corporate Tower MEP Retainers',
    ],
    leadName: PREMIUM_CARS_CONTACT.name,
    leadRole: PREMIUM_CARS_CONTACT.role,
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
    email: PREMIUM_CARS_CONTACT.email,
    whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
    zoomScale: 1.9,
    labelDx: -48,
    labelDy: 18,
  },
  {
    id: 'blr-whitefield',
    scope: 'bangalore',
    code: 'BLR-08 · EAST',
    name: 'Whitefield & ITPB Industrial Corridor',
    zoneLabel: 'East Bangalore Enterprise Zone',
    coords: [77.75, 12.97],
    coordDisplay: '12.970° N, 77.750° E',
    primaryDivision: 'manpower',
    divisions: ['manpower', 'premium-cars', 'real-estate'],
    radiusDeg: 0.046,
    summary:
      'Trade-tested industrial technicians, MEP supervisors, corporate facility operations, and executive chauffeur mobility serving IT campuses and manufacturing plants.',
    projects: [
      '180+ Skilled Welders, Electricians & HVAC Engineers',
      'Zero-Accident Statutory PF/ESIC Compliant Crews',
      'Corporate Fleet & Enclosed Intercity Deliveries',
    ],
    leadName: MANPOWER_CONTACT.name,
    leadRole: MANPOWER_CONTACT.role,
    phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
    phoneHref: MANPOWER_CONTACT.phoneHref,
    email: MANPOWER_CONTACT.email,
    whatsappUrl: MANPOWER_CONTACT.whatsappUrl,
    zoomScale: 1.95,
    labelDx: 48,
    labelDy: 18,
  },

  // BEYOND BANGALORE: INDIA, GCC & EUROPE HUBS
  {
    id: 'beyond-blr',
    scope: 'beyond',
    code: 'BLR · IND',
    name: 'Bangalore Origin & Group HQ',
    zoneLabel: 'India Command & Cold-Chain Air Hub',
    coords: [77.5946, 12.9716],
    coordDisplay: '12.97° N, 77.59° E',
    primaryDivision: 'real-estate',
    divisions: ['manpower', 'real-estate', 'premium-cars', 'exports'],
    radiusDeg: 3.8,
    countryIso: '356',
    summary:
      'India operational headquarters in Devanahalli / North Bangalore anchoring commercial land advisory, industrial manpower testing, and BLR perishable air exports.',
    projects: [
      '420,000+ sq ft Managed North Bangalore Real Estate',
      'APEDA Farm-to-Aircraft 18hr Perishable Corridors',
      'Pan-India Technical Trade Certification & Fleet Hub',
    ],
    leadName: DIRECTOR_CONTACT.name,
    leadRole: DIRECTOR_CONTACT.role,
    phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
    phoneHref: DIRECTOR_CONTACT.phoneHref,
    email: DIRECTOR_CONTACT.exportsEmail,
    whatsappUrl: DIRECTOR_CONTACT.whatsappUrl,
    zoomScale: 2.8,
    labelDx: 0,
    labelDy: 22,
  },
  {
    id: 'beyond-bom',
    scope: 'beyond',
    code: 'BOM · IND',
    name: 'Mumbai & Nhava Sheva Maritime Hub',
    zoneLabel: 'Western India Ports & Car Logistics',
    coords: [72.8777, 19.076],
    coordDisplay: '19.08° N, 72.88° E',
    primaryDivision: 'exports',
    divisions: ['exports', 'premium-cars'],
    radiusDeg: 3.4,
    countryIso: '356',
    summary:
      'Sea-freight customs clearance for bulk dry fruits imports (Iranian pistachios, California almonds, Medjool dates) and enclosed pan-India luxury car carriers.',
    projects: [
      'Nhava Sheva Sea Container Dry Fruit Clearances',
      'Mumbai–Bangalore Enclosed Hydraulic Car Carriers',
      'APEDA Sea-Reefer Produce & Spice Dispatches',
    ],
    leadName: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
    leadRole: EXPORTS_LEGAL_ADVISOR_CONTACT.role,
    phoneDisplay: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
    phoneHref: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
    email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
    whatsappUrl: EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl,
    zoomScale: 2.9,
    labelDx: -56,
    labelDy: -16,
  },
  {
    id: 'beyond-del',
    scope: 'beyond',
    code: 'DEL · IND',
    name: 'Delhi NCR & North India Belt',
    zoneLabel: 'Industrial MEP & Executive Fleet',
    coords: [77.209, 28.6139],
    coordDisplay: '28.61° N, 77.21° E',
    primaryDivision: 'manpower',
    divisions: ['manpower', 'premium-cars'],
    radiusDeg: 3.4,
    countryIso: '356',
    summary:
      'North India industrial staffing mobilization and nationwide luxury automotive acquisition, CBU documentation, and insured door-to-door vehicle transfers.',
    projects: [
      'Infrastructure & Factory Turnkey Manpower Supply',
      'Corporate Executive Fleet Sourcing & RTO Transfers',
      'Northern India Dry Fruits Wholesale Distribution',
    ],
    leadName: MANPOWER_CONTACT.name,
    leadRole: MANPOWER_CONTACT.role,
    phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
    phoneHref: MANPOWER_CONTACT.phoneHref,
    email: MANPOWER_CONTACT.email,
    whatsappUrl: MANPOWER_CONTACT.whatsappUrl,
    zoomScale: 2.9,
    labelDx: 52,
    labelDy: -16,
  },
  {
    id: 'beyond-dxb',
    scope: 'beyond',
    code: 'DXB · UAE',
    name: 'Dubai Head Office · Najmat Group LLC',
    zoneLabel: 'Deira, Dubai · GCC Contracting & Trade',
    coords: [55.3188, 25.2712],
    coordDisplay: '25.27° N, 55.32° E',
    primaryDivision: 'exports',
    divisions: ['manpower', 'exports', 'premium-cars'],
    radiusDeg: 4.2,
    countryIso: '784',
    summary:
      'International Head Office (P.O. Box 112154, Galadhari Building, Next to Deira Metro Station) directing GCC MEPC contracts, Jebel Ali port clearance, and CBU luxury car exports.',
    projects: [
      'MEPC Civil & Electro-Mechanical Contracting (UAE)',
      'Jebel Ali Dry Fruits & Dubai Municipality Produce Hub',
      'Dubai–India Right-Hand Drive CBU Vehicle Sourcing',
    ],
    leadName: DUBAI_OFFICE_CONTACT.contactName,
    leadRole: `Director · ${DUBAI_OFFICE_CONTACT.deskRole}`,
    phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
    phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
    email: DUBAI_OFFICE_CONTACT.email,
    whatsappUrl: DUBAI_OFFICE_CONTACT.whatsappUrl,
    zoomScale: 3.1,
    labelDx: 48,
    labelDy: 18,
  },
  {
    id: 'beyond-doh',
    scope: 'beyond',
    code: 'DOH · QAT',
    name: 'Doha Trade & Perishable Hub',
    zoneLabel: 'Qatar Hospitality & Bulk Supply',
    coords: [51.531, 25.2854],
    coordDisplay: '25.29° N, 51.53° E',
    primaryDivision: 'exports',
    divisions: ['exports', 'manpower'],
    radiusDeg: 3.1,
    countryIso: '634',
    summary:
      'Direct air-freighted Indian fresh fruits, vegetables, and wholesale dry-fruit shipments for Qatari hypermarkets, hospitality chains, and project contractors.',
    projects: [
      'Daily Temperature-Controlled Produce Air Cargo',
      'Institutional Bulk Nut, Date & Spice Procurement',
      'GCC Cross-Border Manpower Mobilization Corridor',
    ],
    leadName: DIRECTOR_CONTACT.name,
    leadRole: DIRECTOR_CONTACT.role,
    phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
    phoneHref: DIRECTOR_CONTACT.phoneHref,
    email: DIRECTOR_CONTACT.exportsEmail,
    whatsappUrl: DIRECTOR_CONTACT.whatsappUrl,
    zoomScale: 3.2,
    labelDx: -50,
    labelDy: -18,
  },
  {
    id: 'beyond-lhr',
    scope: 'beyond',
    code: 'LHR · UK',
    name: 'London Heathrow Gateway',
    zoneLabel: 'UK & European Import/Export Link',
    coords: [-0.1276, 51.5072],
    coordDisplay: '51.51° N, 0.13° W',
    primaryDivision: 'premium-cars',
    divisions: ['premium-cars', 'exports'],
    radiusDeg: 3.8,
    countryIso: '826',
    summary:
      'UK Right-Hand Drive luxury vehicle sourcing (Rolls-Royce, Range Rover, Porsche, Mercedes-AMG) plus compliant UK phytosanitary perishable air imports.',
    projects: [
      'UK CBU Luxury Automotive Inspection & Dispatch',
      'Heathrow Perishable Ethnic Vegetables Air Freight',
      'EU–UK–Dubai Commercial Procurement Partnerships',
    ],
    leadName: PREMIUM_CARS_CONTACT.name,
    leadRole: PREMIUM_CARS_CONTACT.role,
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
    email: PREMIUM_CARS_CONTACT.email,
    whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
    zoomScale: 3.0,
    labelDx: 0,
    labelDy: -18,
  },
];

const GLOBAL_CORRIDORS: {
  id: string;
  from: string;
  to: string;
  division: DivisionId;
}[] = [
  { id: 'blr-dxb', from: 'beyond-blr', to: 'beyond-dxb', division: 'exports' },
  { id: 'dxb-lhr', from: 'beyond-dxb', to: 'beyond-lhr', division: 'premium-cars' },
  { id: 'blr-doh', from: 'beyond-blr', to: 'beyond-doh', division: 'exports' },
  { id: 'blr-bom', from: 'beyond-blr', to: 'beyond-bom', division: 'exports' },
  { id: 'blr-del', from: 'beyond-blr', to: 'beyond-del', division: 'manpower' },
  { id: 'bom-dxb', from: 'beyond-bom', to: 'beyond-dxb', division: 'premium-cars' },
];

export function OperationsMapSection({
  onInquireDivision,
  onOpenLiveChat,
}: OperationsMapSectionProps) {
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();

  const [scope, setScope] = useState<MapScope>('bangalore');
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('blr-devanahalli-hq');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [showAvailabilityLayer, setShowAvailabilityLayer] = useState<boolean>(true);
  const [crewTier, setCrewTier] = useState<CrewSizeTier>('medium');

  const availCopy = AVAILABILITY_COPY[language] ?? AVAILABILITY_COPY.en;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomLayerRef = useRef<SVGGElement | null>(null);
  const availabilityArcLayerRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const scopedLocations = useMemo(() => {
    return PROJECT_LOCATIONS.filter(
      (loc) =>
        loc.scope === scope &&
        (divisionFilter === 'all' || loc.divisions.includes(divisionFilter)),
    );
  }, [scope, divisionFilter]);

  const allScopedLocations = useMemo(
    () => PROJECT_LOCATIONS.filter((loc) => loc.scope === scope),
    [scope],
  );

  // Keep selectedId valid when switching scope or filtering divisions
  useEffect(() => {
    if (!scopedLocations.some((l) => l.id === selectedId)) {
      if (scopedLocations[0]) {
        setSelectedId(scopedLocations[0].id);
      }
    }
  }, [scopedLocations, selectedId]);

  const activeLocation = useMemo(() => {
    return (
      allScopedLocations.find((l) => l.id === (hoveredId ?? selectedId)) ??
      scopedLocations[0] ??
      allScopedLocations[0]
    );
  }, [allScopedLocations, scopedLocations, hoveredId, selectedId]);

  // Dual D3 projections: GeoMercator centered tightly on Greater Bangalore; GeoNaturalEarth1 for global beyond hubs
  const bangaloreProjection = useMemo(
    () =>
      d3
        .geoMercator()
        .center([77.675, 13.175])
        .scale(68000)
        .translate([SVG_WIDTH / 2, SVG_HEIGHT / 2]),
    [],
  );

  const globalProjection = useMemo(
    () =>
      d3
        .geoNaturalEarth1()
        .center([40, 29])
        .scale(345)
        .translate([SVG_WIDTH / 2, SVG_HEIGHT / 2 + 12]),
    [],
  );

  const activeProjection = scope === 'bangalore' ? bangaloreProjection : globalProjection;
  const pathGenerator = useMemo(() => d3.geoPath(activeProjection), [activeProjection]);

  const worldFeatures = useMemo(() => {
    const topology = countriesAtlas as unknown as Topology;
    const countriesObj = topology.objects.countries as GeometryCollection;
    return feature(topology, countriesObj).features;
  }, []);

  const bangaloreGraticule = useMemo(() => {
    const graticule = d3
      .geoGraticule()
      .extent([
        [77.3, 12.75],
        [78.05, 13.55],
      ])
      .step([0.05, 0.05]);
    return d3.geoPath(bangaloreProjection)(graticule()) ?? '';
  }, [bangaloreProjection]);

  const globalGraticule = useMemo(() => {
    return d3.geoPath(globalProjection)(d3.geoGraticule10()) ?? '';
  }, [globalProjection]);

  const projectedNodes = useMemo(() => {
    const geoGen = d3.geoPath(activeProjection);
    const fallbackProfile = REGIONAL_AVAILABILITY_DATA['blr-devanahalli-hq'];
    return allScopedLocations.map((loc) => {
      const pt = activeProjection(loc.coords) ?? [SVG_WIDTH / 2, SVG_HEIGHT / 2];
      const serviceZonePath =
        geoGen(d3.geoCircle().center(loc.coords).radius(loc.radiusDeg)()) ?? '';
      const outerRadius = loc.scope === 'bangalore' ? loc.radiusDeg * 1.48 : loc.radiusDeg * 1.45;
      const isochroneZonePath =
        geoGen(d3.geoCircle().center(loc.coords).radius(outerRadius)()) ?? '';
      const availability = REGIONAL_AVAILABILITY_DATA[loc.id] ?? fallbackProfile;
      const availabilityTier = getAvailabilityTierForProfile(availability, crewTier);
      const effectiveCapacityPct = getEffectiveCapacityPct(availability, crewTier);
      const waitRange = availability.waitDays[crewTier];
      const tierColor = AVAILABILITY_TIER_META[availabilityTier].color;

      return {
        ...loc,
        x: pt[0],
        y: pt[1],
        serviceZonePath,
        isochroneZonePath,
        availability,
        availabilityTier,
        effectiveCapacityPct,
        waitRange,
        tierColor,
      };
    });
  }, [allScopedLocations, activeProjection, crewTier]);

  const countryAvailabilityMap = useMemo(() => {
    const tierRank: Record<AvailabilityTier, number> = {
      immediate: 0,
      standard: 1,
      scheduled: 2,
      advisory: 3,
    };
    const map = new Map<string, AvailabilityTier>();
    for (const node of projectedNodes) {
      if (!node.countryIso) continue;
      const existing = map.get(node.countryIso);
      if (!existing || tierRank[node.availabilityTier] < tierRank[existing]) {
        map.set(node.countryIso, node.availabilityTier);
      }
    }
    return map;
  }, [projectedNodes]);

  const stripItems = useMemo(
    () =>
      scopedLocations.map((loc) => ({
        id: loc.id,
        code: loc.code,
        shortName: loc.name,
        profile:
          REGIONAL_AVAILABILITY_DATA[loc.id] ??
          REGIONAL_AVAILABILITY_DATA['blr-devanahalli-hq'],
      })),
    [scopedLocations],
  );

  const bangaloreHighwayPaths = useMemo(() => {
    const gen = d3.geoPath(bangaloreProjection);
    return BANGALORE_ARTERIALS.map((road) => ({
      ...road,
      d:
        gen({
          type: 'LineString',
          coordinates: road.coords,
        }) ?? '',
    }));
  }, [bangaloreProjection]);

  const beyondCorridorArcs = useMemo(() => {
    const nodeMap = new Map(projectedNodes.map((n) => [n.id, n]));
    const gen = d3.geoPath(globalProjection);
    return GLOBAL_CORRIDORS.map((corridor) => {
      const a = nodeMap.get(corridor.from);
      const b = nodeMap.get(corridor.to);
      if (!a || !b) return null;
      const interp = d3.geoInterpolate(a.coords, b.coords);
      const samples = d3.range(0, 41).map((step) => interp(step / 40));
      return {
        ...corridor,
        d:
          gen({
            type: 'LineString',
            coordinates: samples,
          }) ?? '',
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [projectedNodes, globalProjection]);

  const focusCameraOnNode = useCallback(
    (nodeId: string | 'reset') => {
      const svgEl = svgRef.current;
      const zoomBehavior = zoomBehaviorRef.current;
      if (!svgEl || !zoomBehavior) return;

      let targetTransform = d3.zoomIdentity;
      if (nodeId !== 'reset') {
        const node = projectedNodes.find((n) => n.id === nodeId);
        if (node) {
          const s = node.zoomScale;
          targetTransform = d3.zoomIdentity
            .translate(SVG_WIDTH / 2 - node.x * s, SVG_HEIGHT / 2 - node.y * s)
            .scale(s);
        }
      }

      d3.select(svgEl)
        .transition()
        .duration(prefersReducedMotion ? 0 : 640)
        .ease(d3.easeCubicInOut)
        .call(zoomBehavior.transform, targetTransform);
    },
    [projectedNodes, prefersReducedMotion],
  );

  // Initialize D3 Zoom Behavior
  useEffect(() => {
    const svgEl = svgRef.current;
    const layerEl = zoomLayerRef.current;
    if (!svgEl || !layerEl) return;

    const svgSelection = d3.select(svgEl);
    const layerSelection = d3.select(layerEl);

    const zoomBehavior = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.85, 5])
      .translateExtent([
        [-100, -80],
        [SVG_WIDTH + 100, SVG_HEIGHT + 80],
      ])
      .on('zoom', (event) => {
        layerSelection.attr('transform', event.transform.toString());
        setZoomLevel(Number(event.transform.k.toFixed(2)));
      });

    zoomBehaviorRef.current = zoomBehavior;
    svgSelection.call(zoomBehavior);
    svgSelection.on('dblclick.zoom', null);
    svgSelection.call(zoomBehavior.transform, d3.zoomIdentity);

    return () => {
      svgSelection.on('.zoom', null);
    };
  }, []);

  // Reset D3 camera smoothly when switching between Bangalore and Beyond Global views
  useEffect(() => {
    const svgEl = svgRef.current;
    const zoomBehavior = zoomBehaviorRef.current;
    if (!svgEl || !zoomBehavior) return;

    d3.select(svgEl)
      .transition()
      .duration(prefersReducedMotion ? 0 : 480)
      .ease(d3.easeCubicOut)
      .call(zoomBehavior.transform, d3.zoomIdentity);
  }, [scope, prefersReducedMotion]);

  const handleManualZoom = (factor: number) => {
    const svgEl = svgRef.current;
    const zoomBehavior = zoomBehaviorRef.current;
    if (!svgEl || !zoomBehavior) return;

    d3.select(svgEl)
      .transition()
      .duration(prefersReducedMotion ? 0 : 240)
      .ease(d3.easeCubicOut)
      .call(zoomBehavior.scaleBy, factor);
  };

  const handleSelectNode = (nodeId: string, zoomToNode = true) => {
    setSelectedId(nodeId);
    if (zoomToNode) {
      focusCameraOnNode(nodeId);
    }
  };

  const handleSwitchScope = (nextScope: MapScope) => {
    setScope(nextScope);
    const firstNode = PROJECT_LOCATIONS.find(
      (loc) =>
        loc.scope === nextScope &&
        (divisionFilter === 'all' || loc.divisions.includes(divisionFilter)),
    );
    if (firstNode) {
      setSelectedId(firstNode.id);
    }
  };

  const invScale = 1 / Math.max(1, Math.pow(zoomLevel, 0.58));
  const activeCountryIsos = new Set(
    projectedNodes.map((n) => n.countryIso).filter((c): c is string => Boolean(c)),
  );
  const selectedDivMeta = DIVISION_META[activeLocation.primaryDivision];
  const activeAvailability =
    REGIONAL_AVAILABILITY_DATA[activeLocation.id] ??
    REGIONAL_AVAILABILITY_DATA['blr-devanahalli-hq'];
  const activeAvailTier = getAvailabilityTierForProfile(activeAvailability, crewTier);
  const activeAvailTierMeta = AVAILABILITY_TIER_META[activeAvailTier];
  const activeCapacityPct = getEffectiveCapacityPct(activeAvailability, crewTier);
  const activeWaitRange = activeAvailability.waitDays[crewTier];

  // Imperative D3.js overlay: radial capacity arc gauges (d3.arc) & standby pool radius rings (d3.scaleSqrt)
  useEffect(() => {
    const layerEl = availabilityArcLayerRef.current;
    if (!layerEl) return;

    const container = d3.select(layerEl);
    container.selectAll('*').remove();

    if (!showAvailabilityLayer) return;

    const standbyRadiusScale = d3
      .scaleSqrt()
      .domain([0, scope === 'bangalore' ? 160 : 320])
      .range([15, 29])
      .clamp(true);

    const trackArcGen = d3
      .arc<unknown>()
      .innerRadius(10.5)
      .outerRadius(13.2)
      .startAngle(0)
      .endAngle(Math.PI * 2);

    const valueArcGen = d3
      .arc<number>()
      .innerRadius(10.5)
      .outerRadius(13.2)
      .cornerRadius(2)
      .startAngle(0)
      .endAngle((pct) => (pct / 100) * Math.PI * 2);

    const groups = container
      .selectAll<SVGGElement, (typeof projectedNodes)[number]>('g.avail-gauge')
      .data(projectedNodes, (d) => d.id)
      .join('g')
      .attr('class', 'avail-gauge')
      .attr('transform', (d) => `translate(${d.x}, ${d.y}) scale(${invScale})`)
      .attr('pointer-events', 'none');

    // Proportional dashed standby-crew pool ring
    groups
      .filter((d) => d.availability.standbyCrew > 0)
      .append('circle')
      .attr('class', 'standby-ring')
      .attr('r', (d) => standbyRadiusScale(d.availability.standbyCrew))
      .attr('fill', 'none')
      .attr('stroke', (d) => d.tierColor)
      .attr('stroke-width', 0.75)
      .attr('stroke-opacity', 0.36)
      .attr('stroke-dasharray', '2.5,2.5');

    // Full background track ring
    groups
      .append('path')
      .attr('d', () => trackArcGen({}) ?? '')
      .attr('fill', 'rgba(255,255,255,0.12)');

    // Active radial capacity arc gauge with smooth D3 arc interpolation on crewTier / scope change
    const arcPaths = groups
      .append('path')
      .attr('class', 'capacity-arc')
      .attr('fill', (d) => d.tierColor)
      .attr('fill-opacity', 0.88);

    if (prefersReducedMotion) {
      arcPaths.attr('d', (d) => valueArcGen(d.effectiveCapacityPct) ?? '');
    } else {
      arcPaths
        .attr('d', () => valueArcGen(0) ?? '')
        .transition()
        .duration(420)
        .ease(d3.easeCubicOut)
        .attrTween('d', (d) => {
          const interp = d3.interpolateNumber(0, d.effectiveCapacityPct);
          return (t) => valueArcGen(interp(t)) ?? '';
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefersReducedMotion, projectedNodes, scope, showAvailabilityLayer]);

  // Lightweight sync for zoom inverse-scaling, hover/selection highlight & division filter dimming
  useEffect(() => {
    const layerEl = availabilityArcLayerRef.current;
    if (!layerEl || !showAvailabilityLayer) return;

    d3.select(layerEl)
      .selectAll<SVGGElement, (typeof projectedNodes)[number]>('g.avail-gauge')
      .each(function (d) {
        const matches =
          divisionFilter === 'all' || d.divisions.includes(divisionFilter);
        const isCurrent = d.id === activeLocation.id;
        const g = d3.select(this);
        g.attr('transform', `translate(${d.x}, ${d.y}) scale(${invScale})`).attr(
          'opacity',
          matches ? 1 : 0.18,
        );
        g.select('circle.standby-ring')
          .attr('stroke-width', isCurrent ? 1.25 : 0.72)
          .attr('stroke-opacity', isCurrent ? 0.72 : 0.34);
        g.select('path.capacity-arc').attr('fill-opacity', isCurrent ? 1 : 0.82);
      });
  }, [activeLocation.id, divisionFilter, invScale, projectedNodes, showAvailabilityLayer]);

  return (
    <section
      id="operations-map"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="py-7 sm:py-9 bg-white dark:bg-[#111418] border-b border-[#E3E2DC] dark:border-[#2A2E35] transition-colors duration-200"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide">
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Interactive D3.js Operations Coverage</span>
              </div>
              <ReadingTimeBadge
                sectionId="operations-map"
                seedText="Interactive Operations Map covering Mahi Group, NH-44 BB Road, Aerospace Park SEZ, STRR Logistics Belt, Kempegowda Airport BLR, Nandi Hills, Hebbal ORR, Whitefield, Mumbai, Delhi NCR, Dubai Najmat Group LLC, Doha, and London Heathrow."
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance">
              Project Locations &amp; Service Areas Across Bangalore &amp; Beyond
            </h2>
          </div>

          <p className="text-sm text-[#4B515C] dark:text-[#CBD1DB] max-w-md leading-relaxed">
            Inspect active real estate corridors, cold-chain agricultural zones, technical manpower sites, and luxury automotive staging across North Bangalore, Greater Metro Bengaluru, pan-India, and Dubai–UK hubs.
          </p>
        </div>

        {/* Scope Toggle + Division Filter Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6 pb-5 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
          {/* Map Scope Selector */}
          <div
            role="tablist"
            aria-label="Operations map geographic scope"
            className="inline-flex items-center gap-1 p-1 bg-[#EBEAE4] dark:bg-[#191D23] rounded-lg self-start"
          >
            {(
              [
                {
                  id: 'bangalore' as const,
                  label: 'Bangalore Project Areas (8)',
                  Icon: MapPin,
                },
                {
                  id: 'beyond' as const,
                  label: 'Beyond Bangalore · Global Corridors (6)',
                  Icon: Globe2,
                },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = scope === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchScope(id)}
                  className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    active
                      ? 'text-[#121417] dark:text-[#121417]'
                      : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ops-map-scope-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 rounded-md bg-white dark:bg-[#D69E56] shadow-xs"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Division Filter Pills */}
          <div
            role="group"
            aria-label="Filter map markers by division"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF] me-1">
              <Layers className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
              <span>Service Layer:</span>
            </span>
            <button
              type="button"
              onClick={() => setDivisionFilter('all')}
              aria-pressed={divisionFilter === 'all'}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                divisionFilter === 'all'
                  ? 'bg-[#121417] dark:bg-[#F2B766] text-white dark:text-[#121417] border-[#121417] dark:border-[#F2B766]'
                  : 'bg-[#FAF9F6] dark:bg-[#16191D] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#2E343D] hover:border-[#9A5B13]'
              }`}
            >
              All Divisions
            </button>
            {(Object.keys(DIVISION_META) as DivisionId[]).map((divId) => {
              const meta = DIVISION_META[divId];
              const active = divisionFilter === divId;
              return (
                <button
                  key={divId}
                  type="button"
                  onClick={() => setDivisionFilter(divId)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#121417] dark:bg-[#F2B766] text-white dark:text-[#121417] border-[#121417] dark:border-[#F2B766] font-semibold'
                      : 'bg-[#FAF9F6] dark:bg-[#16191D] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#2E343D] hover:border-[#9A5B13]'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main D3 Map + Interactive Inspector Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Interactive D3 SVG Canvas */}
          <div className="lg:col-span-8 flex flex-col rounded-xl overflow-hidden border border-[#D9D8D0] dark:border-[#2A2E35] bg-[#0B0E13] dark-keep-bg shadow-lg">
            {/* Map Stage Toolbar */}
            <div className="px-4 py-2.5 bg-[#12151B] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#E2E4E9] dark-keep-bg">
              <div className="flex items-center gap-2 font-mono text-[11px] min-w-0">
                <Navigation className="w-3.5 h-3.5 text-[#F2B766] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {scope === 'bangalore'
                    ? 'D3 GeoMercator · Greater Bengaluru & NH-44 Aerospace Grid'
                    : 'D3 GeoNaturalEarth1 · India–GCC–Europe Logistics Corridors'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Availability & Wait-Time D3 Layer Toggle */}
                <button
                  type="button"
                  onClick={() => setShowAvailabilityLayer((prev) => !prev)}
                  aria-pressed={showAvailabilityLayer}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[28px] rounded border text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B766] ${
                    showAvailabilityLayer
                      ? 'bg-[#5BD68D]/15 text-[#6EE7A8] border-[#5BD68D]/50 hover:bg-[#5BD68D]/22'
                      : 'bg-white/5 text-[#CBD1DB] border-white/15 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Activity className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{showAvailabilityLayer ? availCopy.layerOn : availCopy.layerOff}</span>
                </button>

                {/* Crew Batch Size Selector (active when Availability D3 layer is ON) */}
                {showAvailabilityLayer && (
                  <div
                    role="group"
                    aria-label={availCopy.crewAria}
                    className="inline-flex items-center gap-0.5 p-0.5 rounded bg-white/5 border border-white/12"
                  >
                    <span className="hidden md:inline px-1.5 text-[9.5px] font-mono text-[#9AA2B1] uppercase">
                      {availCopy.crewBatchLabel}:
                    </span>
                    {CREW_TIERS.map((tier) => {
                      const active = crewTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setCrewTier(tier)}
                          aria-pressed={active}
                          className={`px-1.5 py-0.5 min-h-[22px] rounded-xs font-mono text-[10px] font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#D69E56] text-[#121417]'
                              : 'text-[#CBD1DB] hover:text-white hover:bg-white/10'
                          }`}
                        >
                          {availCopy.crewTiers[tier]}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <span className="hidden sm:inline font-mono text-[10px] text-[#9AA2B1] mr-1 tabular-nums">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleManualZoom(1.35)}
                    aria-label="Zoom in operations map"
                    title="Zoom In"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-white/5 hover:bg-white/15 border border-white/10 text-white transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualZoom(0.75)}
                    aria-label="Zoom out operations map"
                    title="Zoom Out"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-white/5 hover:bg-white/15 border border-white/10 text-white transition-colors cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => focusCameraOnNode('reset')}
                    aria-label="Reset map zoom view"
                    title="Reset Camera"
                    className="w-7 h-7 inline-flex items-center justify-center rounded bg-white/5 hover:bg-white/15 border border-white/10 text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* D3 Viewport (Always LTR Geometry) */}
            <div dir="ltr" className="relative flex-1 min-h-[340px] sm:min-h-[420px] bg-[#0B0E13]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 52% 46%, rgba(214,158,86,0.11) 0%, rgba(11,14,19,0) 68%)',
                }}
              />

              <svg
                ref={svgRef}
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label={
                  scope === 'bangalore'
                    ? 'Interactive D3.js map of Mahi Group project locations and service areas across Bangalore'
                    : 'Interactive D3.js map of Mahi Group hubs beyond Bangalore across India, Dubai, Doha, and London'
                }
                className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
              >
                <defs>
                  <radialGradient id="opsNodeGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#F2B766" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#F2B766" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <g ref={zoomLayerRef}>
                  {scope === 'beyond' ? (
                    <>
                      {/* World Graticule */}
                      <path
                        d={globalGraticule}
                        fill="none"
                        stroke="rgba(255,255,255,0.05)"
                        strokeWidth={0.55 * invScale}
                      />

                      {/* Countries Layer (Choropleth-tinted by wait-time availability when layer is ON) */}
                      <g>
                        {worldFeatures.map((feat, idx) => {
                          const iso = String(feat.id ?? idx);
                          const isActiveCountry = activeCountryIsos.has(iso);
                          const countryTier = showAvailabilityLayer
                            ? countryAvailabilityMap.get(iso)
                            : undefined;
                          const d = pathGenerator(feat) ?? '';
                          if (!d) return null;
                          return (
                            <path
                              key={`${iso}-${idx}`}
                              d={d}
                              fill={
                                countryTier
                                  ? AVAILABILITY_TIER_META[countryTier].softFill
                                  : isActiveCountry
                                    ? 'rgba(214, 158, 86, 0.20)'
                                    : '#171C24'
                              }
                              stroke={
                                countryTier
                                  ? AVAILABILITY_TIER_META[countryTier].color
                                  : isActiveCountry
                                    ? 'rgba(214, 158, 86, 0.65)'
                                    : '#262D39'
                              }
                              strokeOpacity={countryTier ? 0.58 : 1}
                              strokeWidth={(isActiveCountry ? 0.95 : 0.55) * invScale}
                            />
                          );
                        })}
                      </g>

                      {/* Global Regional Readiness GeoCircle Zones when Availability Layer is active */}
                      {showAvailabilityLayer && (
                        <g>
                          {projectedNodes.map((node) => {
                            const matchesFilter =
                              divisionFilter === 'all' ||
                              node.divisions.includes(divisionFilter);
                            const isSelected = activeLocation.id === node.id;
                            return (
                              <path
                                key={`global-avail-zone-${node.id}`}
                                d={node.isochroneZonePath}
                                fill={node.tierColor}
                                fillOpacity={
                                  !matchesFilter ? 0.015 : isSelected ? 0.22 : 0.09
                                }
                                stroke={node.tierColor}
                                strokeOpacity={
                                  !matchesFilter ? 0.08 : isSelected ? 0.85 : 0.34
                                }
                                strokeWidth={(isSelected ? 1.4 : 0.75) * invScale}
                                strokeDasharray={
                                  isSelected ? undefined : `${3 * invScale} ${3 * invScale}`
                                }
                              />
                            );
                          })}
                        </g>
                      )}

                      {/* Great-Circle Intercontinental Corridors */}
                      <g>
                        {beyondCorridorArcs.map((arc) => {
                          const divColor = DIVISION_META[arc.division].color;
                          const matchesFilter =
                            divisionFilter === 'all' || arc.division === divisionFilter;
                          return (
                            <path
                              key={arc.id}
                              d={arc.d}
                              fill="none"
                              stroke={divColor}
                              strokeWidth={(matchesFilter ? 1.85 : 0.9) * invScale}
                              strokeDasharray={`${5 * invScale} ${4 * invScale}`}
                              strokeLinecap="round"
                              opacity={matchesFilter ? 0.85 : 0.22}
                            />
                          );
                        })}
                      </g>
                    </>
                  ) : (
                    <>
                      {/* Bangalore Coordinate Graticule (0.05 deg precision grid) */}
                      <path
                        d={bangaloreGraticule}
                        fill="none"
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth={0.6 * invScale}
                      />

                      {/* Service Area Coverage & Availability Isochrone Zones via D3 GeoCircle */}
                      <g>
                        {projectedNodes.map((node) => {
                          const matchesFilter =
                            divisionFilter === 'all' ||
                            node.divisions.includes(divisionFilter);
                          const isSelected = activeLocation.id === node.id;
                          const zoneColor = showAvailabilityLayer
                            ? node.tierColor
                            : DIVISION_META[node.primaryDivision].color;
                          return (
                            <g key={`zone-${node.id}`}>
                              {showAvailabilityLayer && (
                                <path
                                  d={node.isochroneZonePath}
                                  fill={node.tierColor}
                                  fillOpacity={
                                    !matchesFilter ? 0.01 : isSelected ? 0.09 : 0.035
                                  }
                                  stroke={node.tierColor}
                                  strokeOpacity={
                                    !matchesFilter ? 0.06 : isSelected ? 0.42 : 0.16
                                  }
                                  strokeWidth={0.65 * invScale}
                                  strokeDasharray={`${2 * invScale} ${3.5 * invScale}`}
                                />
                              )}
                              <path
                                d={node.serviceZonePath}
                                fill={zoneColor}
                                fillOpacity={
                                  !matchesFilter ? 0.02 : isSelected ? 0.2 : 0.085
                                }
                                stroke={zoneColor}
                                strokeOpacity={
                                  !matchesFilter ? 0.1 : isSelected ? 0.8 : 0.34
                                }
                                strokeWidth={(isSelected ? 1.5 : 0.8) * invScale}
                                strokeDasharray={
                                  isSelected ? undefined : `${3 * invScale} ${3 * invScale}`
                                }
                              />
                            </g>
                          );
                        })}
                      </g>

                      {/* Bangalore Arterial Highways & Corridors */}
                      <g>
                        {bangaloreHighwayPaths.map((road) => (
                          <path
                            key={road.id}
                            d={road.d}
                            fill="none"
                            stroke={
                              road.dashed
                                ? 'rgba(91, 214, 141, 0.48)'
                                : 'rgba(214, 158, 86, 0.55)'
                            }
                            strokeWidth={(road.dashed ? 1.5 : 2.2) * invScale}
                            strokeDasharray={
                              road.dashed ? `${5 * invScale} ${4 * invScale}` : undefined
                            }
                            strokeLinecap="round"
                          />
                        ))}
                      </g>
                    </>
                  )}

                  {/* Imperative D3.js Radial Capacity Arc Gauge & Standby Pool Ring Layer */}
                  <g ref={availabilityArcLayerRef} aria-hidden="true" />

                  {/* Interactive Project / Hub Markers */}
                  <g>
                    {projectedNodes.map((node) => {
                      const matchesFilter =
                        divisionFilter === 'all' || node.divisions.includes(divisionFilter);
                      const isSelected = activeLocation.id === node.id;
                      const nodeColor = DIVISION_META[node.primaryDivision].color;

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x}, ${node.y}) scale(${invScale})`}
                          className="cursor-pointer"
                          role="button"
                          tabIndex={0}
                          aria-label={`${node.name} (${node.code})`}
                          aria-pressed={isSelected}
                          opacity={matchesFilter ? 1 : 0.25}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectNode(node.id, true);
                          }}
                          onMouseEnter={() => setHoveredId(node.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectNode(node.id, true);
                            }
                          }}
                        >
                          <circle
                            r={isSelected ? 22 : 13}
                            fill="url(#opsNodeGlow)"
                            opacity={isSelected ? 0.95 : 0.45}
                          />

                          {isSelected && !prefersReducedMotion && (
                            <circle
                              r={10}
                              fill="none"
                              stroke={nodeColor}
                              strokeWidth={1.3}
                              opacity={0.75}
                            >
                              <animate
                                attributeName="r"
                                values="8;20"
                                dur="2s"
                                repeatCount="indefinite"
                              />
                              <animate
                                attributeName="opacity"
                                values="0.85;0"
                                dur="2s"
                                repeatCount="indefinite"
                              />
                            </circle>
                          )}

                          <circle
                            r={isSelected ? 7 : 5}
                            fill="#121417"
                            stroke={isSelected ? '#FFFFFF' : nodeColor}
                            strokeWidth={isSelected ? 2.2 : 1.7}
                          />
                          <circle
                            r={isSelected ? 3.2 : 2.3}
                            fill={nodeColor}
                          />

                          <g
                            transform={`translate(${node.labelDx ?? 0}, ${
                              (node.labelDy ?? -16) +
                              (showAvailabilityLayer
                                ? (node.labelDy ?? -16) < 0
                                  ? -6
                                  : 6
                                : 0)
                            })`}
                          >
                            <rect
                              x={showAvailabilityLayer ? -46 : -44}
                              y={-10}
                              width={showAvailabilityLayer ? 92 : 88}
                              height={showAvailabilityLayer ? 28 : 19}
                              rx={4}
                              fill={
                                isSelected
                                  ? showAvailabilityLayer
                                    ? node.tierColor
                                    : nodeColor
                                  : 'rgba(18, 20, 23, 0.94)'
                              }
                              stroke={
                                isSelected
                                  ? '#FFFFFF'
                                  : showAvailabilityLayer
                                    ? node.tierColor
                                    : 'rgba(255,255,255,0.2)'
                              }
                              strokeOpacity={isSelected ? 1 : showAvailabilityLayer ? 0.6 : 1}
                              strokeWidth={0.9}
                            />
                            <text
                              textAnchor="middle"
                              dominantBaseline="central"
                              y={showAvailabilityLayer ? -2 : -0.5}
                              fontSize={8.5}
                              fontWeight={700}
                              fontFamily="JetBrains Mono, monospace"
                              fill={isSelected ? '#121417' : '#F7F7F4'}
                            >
                              {node.code}
                            </text>
                            {showAvailabilityLayer && (
                              <text
                                textAnchor="middle"
                                dominantBaseline="central"
                                y={10}
                                fontSize={7.8}
                                fontWeight={700}
                                fontFamily="JetBrains Mono, monospace"
                                fill={isSelected ? '#121417' : node.tierColor}
                              >
                                {node.availability.isAdvisoryOnly
                                  ? `${availCopy.advisoryShort} · ${node.effectiveCapacityPct}%`
                                  : `${formatWaitWindow(node.waitRange, 'd')} · ${node.effectiveCapacityPct}%`}
                              </text>
                            )}
                          </g>
                        </g>
                      );
                    })}
                  </g>
                </g>
              </svg>

              {/* Bottom-Left Cartographic Legend */}
              <div className="pointer-events-none hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] px-3 py-1.5 rounded-md bg-[#121417]/92 border border-white/15 text-[10px] text-[#CBD1DB]">
                {showAvailabilityLayer ? (
                  <>
                    {(['immediate', 'standard', 'scheduled', 'advisory'] as AvailabilityTier[]).map(
                      (tier) => (
                        <span key={tier} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <span
                            className={`w-2 h-2 rounded-full ${AVAILABILITY_TIER_META[tier].dotClass}`}
                            aria-hidden="true"
                          />
                          <span>{availCopy.tierLegend[tier]}</span>
                        </span>
                      ),
                    )}
                    <span className="hidden xl:inline text-[#9AA2B1] border-s border-white/15 ps-2.5">
                      {availCopy.arcLegendHint}
                    </span>
                  </>
                ) : (
                  (Object.keys(DIVISION_META) as DivisionId[]).map((divId) => (
                    <span key={divId} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: DIVISION_META[divId].color }}
                      />
                      <span>{DIVISION_META[divId].label}</span>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Synchronized D3.js Regional Wait-Time Dumbbell Comparison Strip */}
            {showAvailabilityLayer && stripItems.length > 0 && (
              <OperationsMobilizationD3Strip
                items={stripItems}
                crewTier={crewTier}
                selectedId={selectedId}
                hoveredId={hoveredId}
                language={language}
                onHover={setHoveredId}
                onSelect={(id) => handleSelectNode(id, true)}
              />
            )}
          </div>

          {/* Right: Active Location Inspector + Quick Pin Switcher */}
          <div className="lg:col-span-4 flex flex-col justify-between bg-[#FCFBF8] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                  {activeLocation.code}
                </span>
                <span className="font-mono text-[11px] text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                  {activeLocation.coordDisplay}
                </span>
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                  {activeLocation.name}
                </h3>
                <p className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mt-0.5">
                  {activeLocation.zoneLabel}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeLocation.divisions.map((divId) => {
                  const meta = DIVISION_META[divId];
                  return (
                    <span
                      key={divId}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#121417] dark:bg-[#0D1014] text-white text-[10px] font-semibold border border-[#2A2E35]"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{meta.label}</span>
                    </span>
                  );
                })}
              </div>

              <p className="text-xs sm:text-sm text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
                {activeLocation.summary}
              </p>

              {/* Regional Service Availability & Manpower Mobilization Forecast Card */}
              <div
                className={`rounded-lg border ${activeAvailTierMeta.borderClass} bg-white dark:bg-[#11151B] p-3.5 space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF]">
                    <Clock className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{availCopy.inspectorTitle}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[10.5px] font-semibold whitespace-nowrap ${activeAvailTierMeta.textClass}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${activeAvailTierMeta.dotClass}`}
                      aria-hidden="true"
                    />
                    <span>{availCopy.tierLabels[activeAvailTier]}</span>
                  </span>
                </div>

                {/* 3-Column Tabular Readout */}
                <dl className="grid grid-cols-3 divide-x divide-[#E6E5DE] dark:divide-[#242830] border-y border-[#E6E5DE] dark:border-[#242830] py-2">
                  <div className="pe-2">
                    <dt className="text-[9.5px] text-[#525866] dark:text-[#9CA3AF] truncate">
                      {availCopy.waitTimeLabel}
                    </dt>
                    <dd
                      dir="ltr"
                      className={`font-mono text-xs sm:text-sm font-bold tabular-nums mt-0.5 ${activeAvailTierMeta.textClass}`}
                    >
                      {activeWaitRange[0]}–{activeWaitRange[1]} {availCopy.daysLabel}
                    </dd>
                  </div>
                  <div className="px-2">
                    <dt className="text-[9.5px] text-[#525866] dark:text-[#9CA3AF] truncate">
                      {availCopy.standbyLabel}
                    </dt>
                    <dd
                      dir="ltr"
                      className="font-mono text-xs sm:text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5"
                    >
                      {activeAvailability.isAdvisoryOnly
                        ? availCopy.advisoryShort
                        : `${activeAvailability.standbyCrew} ${availCopy.vettedUnit}`}
                    </dd>
                  </div>
                  <div className="ps-2">
                    <dt className="text-[9.5px] text-[#525866] dark:text-[#9CA3AF] truncate">
                      {availCopy.bandwidthLabel}
                    </dt>
                    <dd
                      dir="ltr"
                      className="font-mono text-xs sm:text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5"
                    >
                      {activeCapacityPct}%
                    </dd>
                  </div>
                </dl>

                {/* Per-Division Regional Service Matrix */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF]">
                    <span>{availCopy.serviceMatrixLabel}</span>
                    <span dir="ltr">
                      {availCopy.crewBatchLabel}: {availCopy.crewTiers[crewTier]}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(DIVISION_META) as DivisionId[]).map((divId) => {
                      const entry = activeAvailability.services[divId];
                      const statusColor =
                        entry.status === 'open'
                          ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                          : entry.status === 'high-demand'
                            ? 'text-[#9A5B13] dark:text-[#F2B766]'
                            : entry.status === 'scheduled'
                              ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                              : 'text-[#8E95A2] dark:text-[#6B7280]';
                      return (
                        <div
                          key={divId}
                          className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#FAF9F5] dark:bg-[#171B22] border border-[#E6E5DE] dark:border-[#242830] text-[10px]"
                        >
                          <span className="truncate font-medium text-[#121417] dark:text-[#E5E7EB]">
                            {divId === 'manpower'
                              ? 'Manpower'
                              : divId === 'real-estate'
                                ? 'Real Estate'
                                : divId === 'premium-cars'
                                  ? 'Cars'
                                  : 'Exports'}
                          </span>
                          <span className={`font-mono font-semibold shrink-0 ${statusColor}`}>
                            {entry.status === 'unavailable'
                              ? '—'
                              : entry.sla}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Ready Trades + Mobilization Transparency Note */}
                <div className="space-y-1 text-[10.5px] leading-snug text-[#4B515C] dark:text-[#A5ACB8]">
                  <div>
                    <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {availCopy.tradesReadyLabel}:{' '}
                    </span>
                    <span>{activeAvailability.tradesReady.join(' · ')}</span>
                  </div>
                  <p className="text-[10px] text-[#525866] dark:text-[#9CA3AF]">
                    {activeAvailability.note}
                  </p>
                </div>

                {!activeAvailability.isAdvisoryOnly && (
                  <button
                    type="button"
                    onClick={() => onInquireDivision('manpower')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md border border-[#1E6B43]/35 dark:border-[#5BD68D]/40 bg-[#1E6B43]/8 dark:bg-[#5BD68D]/12 hover:bg-[#1E6B43] dark:hover:bg-[#5BD68D] text-[#1E6B43] dark:text-[#5BD68D] hover:text-white dark:hover:text-[#121417] text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{availCopy.bookSlotCta}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Key Active Projects in this Zone */}
              <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF]">
                  Key Projects &amp; Service Offerings
                </div>
                <ul className="space-y-1.5 text-xs text-[#121417] dark:text-[#E5E7EB]">
                  {activeLocation.projects.map((proj) => (
                    <li key={proj} className="flex items-start gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: selectedDivMeta.color }}
                        aria-hidden="true"
                      />
                      <span>{proj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Direct Desk Contact + WhatsApp + Live Chat */}
              <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    {activeLocation.leadName}
                  </span>
                  <span className="text-[#525866] dark:text-[#9CA3AF]">
                    {' '}
                    · {activeLocation.leadRole}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <a
                    href={activeLocation.phoneHref}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                  >
                    <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{activeLocation.phoneDisplay}</span>
                  </a>
                  <a
                    href={`mailto:${activeLocation.email}`}
                    className="inline-flex items-center gap-1.5 font-mono text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white transition-colors truncate"
                  >
                    <Mail className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span className="truncate">{activeLocation.email}</span>
                  </a>
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <a
                    href={activeLocation.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t.teamDirectory.whatsappAction}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenLiveChat(activeLocation.primaryDivision)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white dark:bg-[#111418] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[#121417] dark:text-[#F7F7F4] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{t.footer.liveChat}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInquireDivision(activeLocation.primaryDivision)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] text-white dark:text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer animate-cta-pulse"
                  >
                    <span>Site Brief</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Location Jump Strip */}
            <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF]">
                {scope === 'bangalore'
                  ? `Bangalore Areas (${scopedLocations.length})`
                  : `Beyond Hubs (${scopedLocations.length})`}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {scopedLocations.map((loc) => {
                  const selected = activeLocation.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => handleSelectNode(loc.id, true)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#9A5B13] font-semibold'
                          : 'bg-white dark:bg-[#111418] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#2E343D] hover:border-[#9A5B13]'
                      }`}
                    >
                      {loc.code}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
