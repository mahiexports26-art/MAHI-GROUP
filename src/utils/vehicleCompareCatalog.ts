import { CATALOG_ITEMS, CatalogItem, PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { CarBookingTarget, computeClientBookingPricingInr } from './carBookingTypes';
import { EstimateRangeInr, EstimateUnitKey } from './currency';
import { StoredVehicleSaleRecord } from './vehicleSalesStore';

export type ComparableVehicleSource = 'showroom' | 'catalog' | 'uploaded';

export interface ComparableVehicle {
  id: string;
  referenceCode: string;
  source: ComparableVehicleSource;
  title: string;
  shortTitle: string;
  make: string;
  year: number;
  subtitle: string;
  bodyStyle: string;
  image: string;
  imageAlt: string;
  location: string;
  availability: string;
  soldOut?: boolean;
  /** Primary comparison price in INR (min of range for catalog items) */
  priceInr: number;
  /** Optional upper range bound in INR for indicative catalog ranges */
  priceMaxInr?: number;
  priceUnitKey: EstimateUnitKey;
  /** Optional daily or monthly rental range in INR */
  rentalRangeInr?: EstimateRangeInr;
  /** Indicative daily chauffeur rate in INR (used for booking modal) */
  dailyRentalInr: number;
  /** Refundable token hold in INR */
  tokenHoldInr: number;
  /** Core spec: Horsepower (numeric for comparison bar & leader calc) */
  horsepower: number;
  horsepowerNote: string;
  torqueLabel: string;
  zeroToHundred: string;
  /** Core spec: Transmission */
  transmission: string;
  transmissionType: string;
  /** Core spec: Seating capacity */
  seatingCapacity: number;
  seatingLayout: string;
  /** Complementary automotive specs */
  engine: string;
  drivetrain: string;
  fuelType: string;
  mileage: string;
  exteriorNote: string;
  highlights: string[];
  catalogItem?: CatalogItem;
  bookingTarget: CarBookingTarget;
}

export interface VehiclePresetGroup {
  id: string;
  labelEn: string;
  labelHi: string;
  labelAr: string;
  vehicleIds: string[];
}

export const SHOWROOM_SEED_VEHICLES: StoredVehicleSaleRecord[] = [
  {
    id: 'vs-seed-rolls-royce-ghost',
    referenceCode: 'MAHI-VS-104',
    title: 'Rolls-Royce Ghost Extended Wheelbase',
    make: 'Rolls-Royce',
    year: 2024,
    bodyStyle: 'Executive Sedan',
    priceInr: 79_500_000,
    status: 'in-showroom',
    mileage: '3,200 km',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    engineSpec: '6.75L Twin-Turbo V12 · 563 hp',
    exteriorColor: 'Obsidian Black / Silver Satin',
    interiorTrim: 'Grace White Bespoke Hide',
    location: 'Bangalore Showroom · KA-01',
    description:
      'Single-custodian extended wheelbase Ghost verified through Mahi Group’s 180-point mechanical, paint-depth, and OBD diagnostic audit. Complete Starlight headliner, rear theatre configuration, and enclosed hydraulic carrier delivery pan-India.',
    highlights: [
      '180-point paint-depth & OBD dossier certified',
      'Starlight Headliner & Rear Lounge Seating',
      'Full authorized service history & ceramic coat',
      'Enclosed hydraulic carrier dispatch available',
    ],
    contactName: PREMIUM_CARS_CONTACT.name,
    contactPhone: PREMIUM_CARS_CONTACT.phoneDisplay,
    createdAt: 1733200000003,
    isUserUploaded: false,
    staticPhotoUrls: [
      '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
      '/src/assets/images/car_luxury_saloon_white_1795528037352.jpg',
      '/src/assets/images/car_luxury_suv_fleet_row_1795529448622.jpg',
    ],
    coverIndex: 0,
  },
  {
    id: 'vs-seed-range-rover-lwb',
    referenceCode: 'MAHI-VS-108',
    title: 'Range Rover Autobiography LWB',
    make: 'Land Rover',
    year: 2024,
    bodyStyle: 'Luxury SUV',
    priceInr: 34_200_000,
    status: 'ready-delivery',
    mileage: '6,850 km',
    fuelType: 'Hybrid',
    transmission: 'Automatic',
    engineSpec: '4.4L Twin-Turbo V8 MHEV · 523 hp',
    exteriorColor: 'Santorini Black Metallic',
    interiorTrim: 'Caraway Semi-Aniline Leather',
    location: 'Bangalore & Pan-India RTO',
    description:
      'Long-wheelbase Autobiography executive SUV with SV Bespoke 23-inch forged alloys, Meridian Signature 35-speaker audio, executive class rear seats with deployable tables, and active air suspension.',
    highlights: [
      'Zero accident / original factory paint verified',
      'Meridian Signature 35-speaker reference audio',
      'Executive Class Comfort Plus rear cabin',
      'Corporate lease & pan-India RTO transfer ready',
    ],
    contactName: PREMIUM_CARS_CONTACT.name,
    contactPhone: PREMIUM_CARS_CONTACT.phoneDisplay,
    createdAt: 1733200000002,
    isUserUploaded: false,
    staticPhotoUrls: [
      '/src/assets/images/car_range_rover_estate_1795528037538.jpg',
      '/src/assets/images/car_import_land_cruiser_cbu_1795530663105.jpg',
      '/src/assets/images/car_indian_executive_suv_fleet_1795530667087.jpg',
    ],
    coverIndex: 0,
  },
  {
    id: 'vs-seed-porsche-911-gts',
    referenceCode: 'MAHI-VS-112',
    title: 'Porsche 911 Carrera GTS CBU',
    make: 'Porsche',
    year: 2024,
    bodyStyle: 'Performance Coupe',
    priceInr: 26_800_000,
    status: 'import-bay',
    mileage: '1,940 km',
    fuelType: 'Petrol',
    transmission: 'PDK / DCT',
    engineSpec: '3.0L Twin-Turbo Flat-6 · 473 hp',
    exteriorColor: 'Chalk / GT Silver Trim',
    interiorTrim: 'Black Race-Tex & Carbon',
    location: 'Dubai CBU / Bangalore Delivery',
    description:
      'Direct CBU-sourced 911 Carrera GTS featuring Sport Chrono package, center-lock forged wheels, front-axle lift system, and carbon-ceramic braking. Customs homologation managed door-to-door via Mahi Automotive desk.',
    highlights: [
      'Front-axle lift & PASM Sport suspension',
      'Full customs & port clearance documentation',
      'PPF full-body gloss armor applied from new',
      'Direct air-freight or enclosed sea transit option',
    ],
    contactName: PREMIUM_CARS_CONTACT.name,
    contactPhone: PREMIUM_CARS_CONTACT.phoneDisplay,
    createdAt: 1733200000001,
    isUserUploaded: false,
    staticPhotoUrls: [
      '/src/assets/images/car_import_porsche_coupe_gallery_1795530663494.jpg',
      '/src/assets/images/car_sport_coupe_gallery_1795528037780.jpg',
    ],
    coverIndex: 0,
  },
];

interface CuratedSpecOverride {
  shortTitle: string;
  make: string;
  year: number;
  bodyStyle: string;
  horsepower: number;
  horsepowerNote: string;
  torqueLabel: string;
  zeroToHundred: string;
  transmission: string;
  transmissionType: string;
  seatingCapacity: number;
  seatingLayout: string;
  engine: string;
  drivetrain: string;
  fuelType: string;
  mileage: string;
  exteriorNote: string;
  dailyRentalInr?: number;
}

/** Curated automotive specs for every actual vehicle across Showroom & Catalog */
const CURATED_SPECS: Record<string, CuratedSpecOverride> = {
  'vs-seed-rolls-royce-ghost': {
    shortTitle: 'Rolls-Royce Ghost EWB',
    make: 'Rolls-Royce',
    year: 2024,
    bodyStyle: 'Executive Sedan',
    horsepower: 563,
    horsepowerNote: '563 hp @ 5,000 rpm',
    torqueLabel: '850 Nm',
    zeroToHundred: '4.8 s',
    transmission: '8-Speed Satellite-Aided ZF Auto',
    transmissionType: 'Automatic',
    seatingCapacity: 4,
    seatingLayout: '4-Seat Rear Immersive Lounge',
    engine: '6.75L Twin-Turbo V12',
    drivetrain: 'All-Wheel Drive',
    fuelType: 'Petrol',
    mileage: '3,200 km',
    exteriorNote: 'Obsidian Black / Silver Satin',
    dailyRentalInr: 120_000,
  },
  'vs-seed-range-rover-lwb': {
    shortTitle: 'Range Rover Autobiography LWB',
    make: 'Land Rover',
    year: 2024,
    bodyStyle: 'Luxury SUV',
    horsepower: 523,
    horsepowerNote: '523 hp @ 5,500 rpm',
    torqueLabel: '750 Nm',
    zeroToHundred: '4.6 s',
    transmission: '8-Speed ZF Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 5,
    seatingLayout: '5-Seat Executive Class Rear',
    engine: '4.4L Twin-Turbo V8 MHEV',
    drivetrain: 'Intelligent AWD',
    fuelType: 'Hybrid (MHEV)',
    mileage: '6,850 km',
    exteriorNote: 'Santorini Black Metallic',
    dailyRentalInr: 95_000,
  },
  'vs-seed-porsche-911-gts': {
    shortTitle: 'Porsche 911 Carrera GTS',
    make: 'Porsche',
    year: 2024,
    bodyStyle: 'Performance Coupe',
    horsepower: 473,
    horsepowerNote: '473 hp @ 6,500 rpm',
    torqueLabel: '570 Nm',
    zeroToHundred: '3.3 s',
    transmission: '8-Speed PDK Dual-Clutch',
    transmissionType: 'PDK / DCT',
    seatingCapacity: 4,
    seatingLayout: '2+2 Sport Coupe Cabin',
    engine: '3.0L Twin-Turbo Flat-6',
    drivetrain: 'Rear-Wheel Drive',
    fuelType: 'Petrol',
    mileage: '1,940 km',
    exteriorNote: 'Chalk / GT Silver Trim',
    dailyRentalInr: 86_000,
  },
  'pc-flagship-sedan': {
    shortTitle: 'Audi A8 L Technology',
    make: 'Audi',
    year: 2024,
    bodyStyle: 'Executive Sedan',
    horsepower: 340,
    horsepowerNote: '340 hp @ 5,000 rpm',
    torqueLabel: '500 Nm',
    zeroToHundred: '5.7 s',
    transmission: '8-Speed Tiptronic Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 4,
    seatingLayout: '4-Seat Rear Executive Lounge',
    engine: '3.0L V6 TFSI Mild-Hybrid',
    drivetrain: 'Quattro AWD',
    fuelType: 'Petrol (MHEV)',
    mileage: '11,400 km',
    exteriorNote: 'Obsidian Black · Valcona Cognac',
  },
  'pc-flagship-suv': {
    shortTitle: 'Mercedes-Benz GLS 450',
    make: 'Mercedes-Benz',
    year: 2024,
    bodyStyle: 'Luxury SUV',
    horsepower: 375,
    horsepowerNote: '375 hp + EQ Boost',
    torqueLabel: '500 Nm',
    zeroToHundred: '6.1 s',
    transmission: '9G-TRONIC 9-Speed Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 7,
    seatingLayout: '7-Seat Captain Row SUV',
    engine: '3.0L Inline-6 Turbo + 48V',
    drivetrain: '4MATIC AWD',
    fuelType: 'Petrol (MHEV)',
    mileage: '8,900 km',
    exteriorNote: 'Mojave Silver · Full PPF',
  },
  'pc-executive-fleet': {
    shortTitle: 'Mercedes-Benz S450 4MATIC',
    make: 'Mercedes-Benz',
    year: 2025,
    bodyStyle: 'Executive Sedan',
    horsepower: 375,
    horsepowerNote: '375 hp + 48V EQ Boost',
    torqueLabel: '500 Nm',
    zeroToHundred: '5.0 s',
    transmission: '9G-TRONIC 9-Speed Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 5,
    seatingLayout: '5-Seat 43.5° Reclining Rear',
    engine: '3.0L Inline-6 Turbo Mild-Hybrid',
    drivetrain: '4MATIC AWD',
    fuelType: 'Petrol (MHEV)',
    mileage: '4,200 km',
    exteriorNote: 'Obsidian Metallic · Chauffeur Spec',
  },
  'pc-maybach-s680': {
    shortTitle: 'Maybach S680 4MATIC',
    make: 'Mercedes-Maybach',
    year: 2025,
    bodyStyle: 'Ultra-Luxury Saloon',
    horsepower: 621,
    horsepowerNote: '621 hp @ 5,250 rpm',
    torqueLabel: '900 Nm',
    zeroToHundred: '4.5 s',
    transmission: '9G-TRONIC 9-Speed Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 4,
    seatingLayout: '4-Seat First-Class Rear Suite',
    engine: '6.0L Biturbo V12',
    drivetrain: '4MATIC AWD',
    fuelType: 'Petrol',
    mileage: '2,800 km',
    exteriorNote: 'Pearl White · Diplomatic Spec',
  },
  'pc-maybach-gls600': {
    shortTitle: 'Maybach GLS 600',
    make: 'Mercedes-Maybach',
    year: 2024,
    bodyStyle: 'Luxury SUV',
    horsepower: 550,
    horsepowerNote: '550 hp + 21 hp EQ Boost',
    torqueLabel: '730 Nm',
    zeroToHundred: '4.9 s',
    transmission: '9G-TRONIC 9-Speed Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 4,
    seatingLayout: '4-Seat Reclining Lounge SUV',
    engine: '4.0L V8 Biturbo + 48V',
    drivetrain: '4MATIC AWD',
    fuelType: 'Petrol (MHEV)',
    mileage: '6,100 km',
    exteriorNote: 'Obsidian Metallic · Acoustic Glass',
  },
  'pc-aston-dbs': {
    shortTitle: 'Aston Martin DBS Superleggera',
    make: 'Aston Martin',
    year: 2024,
    bodyStyle: 'Performance Coupe',
    horsepower: 715,
    horsepowerNote: '715 bhp @ 6,500 rpm',
    torqueLabel: '900 Nm',
    zeroToHundred: '3.4 s',
    transmission: '8-Speed ZF Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 4,
    seatingLayout: '2+2 Grand Tourer Coupe',
    engine: '5.2L Twin-Turbo V12',
    drivetrain: 'Rear-Wheel Drive',
    fuelType: 'Petrol',
    mileage: '3,400 km',
    exteriorNote: 'Satin Xenon Grey · Carbon Aero',
  },
  'pc-two-tone-limousine': {
    shortTitle: 'Maybach S680 Haute Two-Tone',
    make: 'Mercedes-Maybach',
    year: 2025,
    bodyStyle: 'Ultra-Luxury Saloon',
    horsepower: 621,
    horsepowerNote: '621 hp @ 5,250 rpm',
    torqueLabel: '900 Nm',
    zeroToHundred: '4.5 s',
    transmission: '9G-TRONIC 9-Speed Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 4,
    seatingLayout: '4-Seat Bespoke Rear Suite',
    engine: '6.0L Biturbo V12',
    drivetrain: '4MATIC AWD',
    fuelType: 'Petrol',
    mileage: '1,900 km',
    exteriorNote: 'Obsidian & High-Tech Silver',
  },
  'pc-import-range-rover': {
    shortTitle: 'Range Rover Autobiography CBU',
    make: 'Land Rover',
    year: 2025,
    bodyStyle: 'Imported CBU SUV',
    horsepower: 523,
    horsepowerNote: '523 hp @ 5,500 rpm',
    torqueLabel: '750 Nm',
    zeroToHundred: '4.6 s',
    transmission: '8-Speed ZF Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 5,
    seatingLayout: '5-Seat Executive Class CBU',
    engine: '4.4L Twin-Turbo V8',
    drivetrain: 'All-Wheel Drive (RHD)',
    fuelType: 'Petrol (MHEV)',
    mileage: '1,400 km',
    exteriorNote: 'Santorini Black · UK/UAE CBU',
  },
  'pc-import-amg-gt': {
    shortTitle: 'Mercedes-AMG GT 63 Coupe',
    make: 'Mercedes-AMG',
    year: 2025,
    bodyStyle: 'Performance Coupe',
    horsepower: 577,
    horsepowerNote: '577 hp @ 5,500 rpm',
    torqueLabel: '800 Nm',
    zeroToHundred: '3.2 s',
    transmission: 'AMG SPEEDSHIFT MCT 9-Speed',
    transmissionType: 'Dual-Clutch / Wet Clutch',
    seatingCapacity: 4,
    seatingLayout: '2+2 Performance GT Cabin',
    engine: '4.0L Handcrafted Biturbo V8',
    drivetrain: '4MATIC+ Variable AWD',
    fuelType: 'Petrol',
    mileage: '2,100 km',
    exteriorNote: 'Iridium Silver · Carbon-Ceramic',
  },
  'pc-indian-suv-q7': {
    shortTitle: 'Audi Q7 Technology (IN)',
    make: 'Audi',
    year: 2025,
    bodyStyle: 'Luxury SUV',
    horsepower: 335,
    horsepowerNote: '335 hp @ 5,200 rpm',
    torqueLabel: '500 Nm',
    zeroToHundred: '5.6 s',
    transmission: '8-Speed Tiptronic Automatic',
    transmissionType: 'Automatic',
    seatingCapacity: 7,
    seatingLayout: '7-Seat 3-Row Executive SUV',
    engine: '3.0L V6 TFSI Quattro (BS6-2)',
    drivetrain: 'Quattro AWD',
    fuelType: 'Petrol (MHEV)',
    mileage: '9,500 km',
    exteriorNote: 'Samurai Grey · Indian Spec',
  },
  'pc-indian-vellfire-superb': {
    shortTitle: 'Toyota Vellfire Hybrid Lounge',
    make: 'Toyota',
    year: 2024,
    bodyStyle: 'Luxury MPV',
    horsepower: 190,
    horsepowerNote: '190 hp Combined Hybrid',
    torqueLabel: '240 Nm',
    zeroToHundred: '9.2 s',
    transmission: 'e-CVT Hybrid Automatic',
    transmissionType: 'e-CVT Automatic',
    seatingCapacity: 7,
    seatingLayout: '7-Seat Ottoman Captain Lounge',
    engine: '2.5L Strong Hybrid Inline-4',
    drivetrain: 'E-Four AWD',
    fuelType: 'Strong Hybrid',
    mileage: 'KA-Registered',
    exteriorNote: 'Pearl White · Bangalore Desk',
  },
};

/** Non-vehicle logistics/service lines in the premium-cars catalog */
const EXCLUDED_CATALOG_IDS = new Set([
  'pc-import-transport',
  'pc-corporate-convoy',
  'pc-air-freight-vehicle',
]);

export const DEFAULT_COMPARED_VEHICLE_IDS = [
  'vs-seed-rolls-royce-ghost',
  'vs-seed-range-rover-lwb',
  'vs-seed-porsche-911-gts',
];

export const VEHICLE_COMPARE_PRESETS: VehiclePresetGroup[] = [
  {
    id: 'showroom-trio',
    labelEn: 'Showroom Trio',
    labelHi: 'शोरूम तिकड़ी',
    labelAr: 'ثلاثي المعرض',
    vehicleIds: [
      'vs-seed-rolls-royce-ghost',
      'vs-seed-range-rover-lwb',
      'vs-seed-porsche-911-gts',
    ],
  },
  {
    id: 'flagship-sedans',
    labelEn: 'Flagship Sedans',
    labelHi: 'फ्लैगशिप सेडान',
    labelAr: 'سيدان فاخرة',
    vehicleIds: [
      'vs-seed-rolls-royce-ghost',
      'pc-maybach-s680',
      'pc-executive-fleet',
      'pc-flagship-sedan',
    ],
  },
  {
    id: 'executive-suvs',
    labelEn: 'Executive SUVs (4–7 Seats)',
    labelHi: 'एग्जीक्यूटिव SUV (4–7 सीट)',
    labelAr: 'دفع رباعي (4–7 مقاعد)',
    vehicleIds: [
      'vs-seed-range-rover-lwb',
      'pc-maybach-gls600',
      'pc-flagship-suv',
      'pc-indian-suv-q7',
    ],
  },
  {
    id: 'performance-gt',
    labelEn: 'Performance Coupes',
    labelHi: 'परफॉर्मेंस कूपे',
    labelAr: 'كوبيه رياضية',
    vehicleIds: ['pc-aston-dbs', 'pc-import-amg-gt', 'vs-seed-porsche-911-gts'],
  },
];

function estimateDailyRental(priceInr: number): number {
  return Math.min(Math.max(Math.round((priceInr * 0.0032) / 1000) * 1000, 18_000), 120_000);
}

function parseHorsepower(specText: string, fallback = 380): number {
  const match = specText.match(/(\d{2,4})\s*(?:hp|bhp|ps|whp)/i);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed >= 60 && parsed <= 2000) {
      return parsed;
    }
  }
  return fallback;
}

function defaultSeatingForBodyStyle(bodyStyle: string): { count: number; layout: string } {
  const lower = bodyStyle.toLowerCase();
  if (lower.includes('mpv') || lower.includes('van')) {
    return { count: 7, layout: '7-Seat Captain Lounge' };
  }
  if (lower.includes('coupe') || lower.includes('sport') || lower.includes('gt')) {
    return { count: 4, layout: '2+2 Sport Coupe' };
  }
  if (lower.includes('suv')) {
    return { count: 5, layout: '5-Seat Executive SUV' };
  }
  return { count: 5, layout: '5-Seat Executive Cabin' };
}

function statusToAvailabilityLabel(status: StoredVehicleSaleRecord['status']): string {
  switch (status) {
    case 'in-showroom':
      return 'In Private Showroom';
    case 'ready-delivery':
      return 'Ready for Immediate Delivery';
    case 'import-bay':
      return 'Import Bay · CBU Ready';
    case 'reserved':
      return 'Reserved · Token Hold Active';
    case 'sold':
      return 'Sold Out · Restock Alert Open';
    default:
      return 'Available on Request';
  }
}

export function vehicleSaleRecordToComparable(
  record: StoredVehicleSaleRecord,
  coverUrl: string
): ComparableVehicle {
  const curated = CURATED_SPECS[record.id];
  const hp = curated ? curated.horsepower : parseHorsepower(record.engineSpec, 360);
  const seating = curated
    ? { count: curated.seatingCapacity, layout: curated.seatingLayout }
    : defaultSeatingForBodyStyle(record.bodyStyle);
  const dailyRentalInr = curated?.dailyRentalInr ?? estimateDailyRental(record.priceInr);
  const tokenHoldInr = computeClientBookingPricingInr({
    tier: 'token-hold',
    vehiclePriceInr: record.priceInr,
    dailyRentalInr,
    rentalDays: 1,
    isRentalPackage: false,
  }).totalInr;

  const syntheticCatalogItem: CatalogItem = {
    id: record.id,
    referenceCode: record.referenceCode,
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: `${record.year} ${record.title}`,
    subtitle: `${record.make} · ${record.bodyStyle} · ${record.exteriorColor}`,
    locationOrScope: record.location,
    availability: statusToAvailabilityLabel(record.status),
    soldOut: record.status === 'sold',
    priceOrRate: `${record.mileage} · ${record.fuelType}`,
    estimateRangeInr: { minInr: record.priceInr, maxInr: record.priceInr, unitKey: 'unitPrice' },
    image: coverUrl,
    imageAlt: record.title,
    specs: [
      { label: 'Engine', value: curated?.engine ?? record.engineSpec },
      { label: 'Horsepower', value: `${hp} hp` },
      { label: 'Transmission', value: curated?.transmission ?? record.transmission },
      { label: 'Seating', value: `${seating.count} Seats (${seating.layout})` },
    ],
    highlights: record.highlights,
    actionLabel: 'Request Vehicle Quote',
  };

  return {
    id: record.id,
    referenceCode: record.referenceCode,
    source: record.isUserUploaded ? 'uploaded' : 'showroom',
    title: `${record.year} ${record.title}`,
    shortTitle: curated?.shortTitle ?? record.title,
    make: curated?.make ?? record.make,
    year: record.year,
    subtitle: `${record.bodyStyle} · ${record.exteriorColor}`,
    bodyStyle: curated?.bodyStyle ?? record.bodyStyle,
    image: coverUrl,
    imageAlt: record.title,
    location: record.location,
    availability: statusToAvailabilityLabel(record.status),
    soldOut: record.status === 'sold',
    priceInr: record.priceInr,
    priceUnitKey: 'unitPrice',
    dailyRentalInr,
    tokenHoldInr,
    horsepower: hp,
    horsepowerNote: curated?.horsepowerNote ?? `${hp} hp rated output`,
    torqueLabel: curated?.torqueLabel ?? 'Verified on inspection',
    zeroToHundred: curated?.zeroToHundred ?? '—',
    transmission:
      curated?.transmission ??
      (record.transmission === 'PDK / DCT'
        ? 'Dual-Clutch PDK / DCT'
        : record.transmission === 'Manual'
          ? '6-Speed Manual'
          : '8-Speed Automatic'),
    transmissionType: curated?.transmissionType ?? record.transmission,
    seatingCapacity: seating.count,
    seatingLayout: seating.layout,
    engine: curated?.engine ?? record.engineSpec.replace(/\s*·\s*\d+\s*(?:hp|bhp|ps)/i, ''),
    drivetrain: curated?.drivetrain ?? 'All-Wheel Drive',
    fuelType: curated?.fuelType ?? record.fuelType,
    mileage: record.mileage || 'Verified Odometer',
    exteriorNote: curated?.exteriorNote ?? record.exteriorColor,
    highlights: record.highlights.slice(0, 3),
    catalogItem: syntheticCatalogItem,
    bookingTarget: {
      id: record.id,
      referenceCode: record.referenceCode,
      title: `${record.year} ${record.title}`,
      subtitle: `${record.make} · ${record.bodyStyle} · ${record.location}`,
      location: record.location,
      image: coverUrl,
      imageAlt: record.title,
      vehiclePriceInr: record.priceInr,
      dailyRentalInr,
      isRentalPackage: false,
      inquiryTitle: `${record.year} ${record.title}`,
    },
  };
}

export function isComparableCatalogVehicle(item: CatalogItem): boolean {
  return item.division === 'premium-cars' && !EXCLUDED_CATALOG_IDS.has(item.id);
}

export function catalogItemToComparable(item: CatalogItem): ComparableVehicle {
  const curated = CURATED_SPECS[item.id];
  const minPrice = item.estimateRangeInr?.minInr ?? 15_000_000;
  const maxPrice = item.estimateRangeInr?.maxInr;
  const dailyRentalInr =
    item.rentalEstimateInr?.unitKey === 'dailyRental'
      ? item.rentalEstimateInr.minInr
      : item.rentalEstimateInr?.unitKey === 'monthlyRental'
        ? Math.round(item.rentalEstimateInr.minInr / 20)
        : curated?.dailyRentalInr ?? estimateDailyRental(minPrice);
  const tokenHoldInr = computeClientBookingPricingInr({
    tier: 'token-hold',
    vehiclePriceInr: minPrice,
    dailyRentalInr,
    rentalDays: 1,
    isRentalPackage: false,
  }).totalInr;

  const powertrainSpec = item.specs.find((s) => s.label.toLowerCase().includes('powertrain'))?.value ?? '';
  const hp = curated ? curated.horsepower : parseHorsepower(powertrainSpec, 360);
  const yearMatch = item.title.match(/\b(20\d{2})\b/);
  const year = curated?.year ?? (yearMatch ? Number(yearMatch[1]) : 2024);

  return {
    id: item.id,
    referenceCode: item.referenceCode,
    source: 'catalog',
    title: item.title,
    shortTitle: curated?.shortTitle ?? item.title.replace(/^20\d{2}\s+/, ''),
    make: curated?.make ?? item.title.replace(/^20\d{2}\s+/, '').split(' ')[0] ?? 'Luxury',
    year,
    subtitle: item.subtitle,
    bodyStyle: curated?.bodyStyle ?? 'Luxury Vehicle',
    image: item.image,
    imageAlt: item.imageAlt,
    location: item.locationOrScope,
    availability: item.availability,
    soldOut: item.soldOut,
    priceInr: minPrice,
    priceMaxInr: maxPrice && maxPrice > minPrice ? maxPrice : undefined,
    priceUnitKey: item.estimateRangeInr?.unitKey ?? 'unitPrice',
    rentalRangeInr: item.rentalEstimateInr,
    dailyRentalInr,
    tokenHoldInr,
    horsepower: hp,
    horsepowerNote: curated?.horsepowerNote ?? `${hp} hp`,
    torqueLabel: curated?.torqueLabel ?? '—',
    zeroToHundred: curated?.zeroToHundred ?? '—',
    transmission: curated?.transmission ?? 'Automatic Transmission',
    transmissionType: curated?.transmissionType ?? 'Automatic',
    seatingCapacity: curated?.seatingCapacity ?? 5,
    seatingLayout: curated?.seatingLayout ?? '5-Seat Executive Cabin',
    engine: curated?.engine ?? (powertrainSpec || 'Verified Powertrain'),
    drivetrain: curated?.drivetrain ?? 'All-Wheel Drive',
    fuelType: curated?.fuelType ?? 'Petrol',
    mileage: curated?.mileage ?? item.locationOrScope.split('·')[0]?.trim() ?? 'Verified',
    exteriorNote: curated?.exteriorNote ?? item.subtitle,
    highlights: item.highlights.slice(0, 3),
    catalogItem: item,
    bookingTarget: {
      id: item.id,
      referenceCode: item.referenceCode,
      title: item.title,
      subtitle: item.subtitle,
      location: item.locationOrScope,
      image: item.image,
      imageAlt: item.imageAlt,
      vehiclePriceInr: minPrice,
      dailyRentalInr,
      isRentalPackage: false,
      inquiryTitle: item.title,
    },
  };
}

export function buildBaseComparableVehicles(): ComparableVehicle[] {
  const showroom = SHOWROOM_SEED_VEHICLES.map((rec) =>
    vehicleSaleRecordToComparable(
      rec,
      rec.staticPhotoUrls?.[rec.coverIndex ?? 0] ??
        '/src/assets/images/division_cars_1795516597169.jpg'
    )
  );
  const catalog = CATALOG_ITEMS.filter(isComparableCatalogVehicle).map(catalogItemToComparable);
  return [...showroom, ...catalog];
}

export interface ComparisonLeaders {
  lowestPriceInr: number | null;
  lowestPriceIds: Set<string>;
  highestHp: number;
  highestHpIds: Set<string>;
  maxSeating: number;
  maxSeatingIds: Set<string>;
  fastestZeroToHundredIds: Set<string>;
}

function parseSeconds(raw: string): number | null {
  const m = raw.match(/(\d+(?:\.\d+)?)\s*s/i);
  if (!m) return null;
  const val = Number(m[1]);
  return Number.isFinite(val) ? val : null;
}

export function computeComparisonLeaders(vehicles: ComparableVehicle[]): ComparisonLeaders {
  if (vehicles.length === 0) {
    return {
      lowestPriceInr: null,
      lowestPriceIds: new Set(),
      highestHp: 0,
      highestHpIds: new Set(),
      maxSeating: 0,
      maxSeatingIds: new Set(),
      fastestZeroToHundredIds: new Set(),
    };
  }

  const lowestPriceInr = Math.min(...vehicles.map((v) => v.priceInr));
  const highestHp = Math.max(...vehicles.map((v) => v.horsepower), 1);
  const maxSeating = Math.max(...vehicles.map((v) => v.seatingCapacity), 1);

  const uniquePrices = new Set(vehicles.map((v) => v.priceInr));
  const uniqueHps = new Set(vehicles.map((v) => v.horsepower));
  const uniqueSeats = new Set(vehicles.map((v) => v.seatingCapacity));

  const lowestPriceIds =
    vehicles.length >= 2 && uniquePrices.size > 1
      ? new Set(vehicles.filter((v) => v.priceInr === lowestPriceInr).map((v) => v.id))
      : new Set<string>();

  const highestHpIds =
    vehicles.length >= 2 && uniqueHps.size > 1
      ? new Set(vehicles.filter((v) => v.horsepower === highestHp).map((v) => v.id))
      : new Set<string>();

  const maxSeatingIds =
    vehicles.length >= 2 && uniqueSeats.size > 1
      ? new Set(vehicles.filter((v) => v.seatingCapacity === maxSeating).map((v) => v.id))
      : new Set<string>();

  const sprintEntries = vehicles
    .map((v) => ({ id: v.id, sec: parseSeconds(v.zeroToHundred) }))
    .filter((entry): entry is { id: string; sec: number } => entry.sec !== null);
  const uniqueSprints = new Set(sprintEntries.map((e) => e.sec));
  let fastestZeroToHundredIds = new Set<string>();
  if (sprintEntries.length >= 2 && uniqueSprints.size > 1) {
    const minSec = Math.min(...sprintEntries.map((e) => e.sec));
    fastestZeroToHundredIds = new Set(
      sprintEntries.filter((e) => e.sec === minSec).map((e) => e.id)
    );
  }

  return {
    lowestPriceInr,
    lowestPriceIds,
    highestHp,
    highestHpIds,
    maxSeating,
    maxSeatingIds,
    fastestZeroToHundredIds,
  };
}
