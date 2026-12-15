import { EstimateRangeInr } from '../utils/currency';

export type DivisionId = 'manpower' | 'real-estate' | 'premium-cars' | 'exports';
export type CatalogDivision = DivisionId;

export interface KpiMetric {
  value: string;
  label: string;
  detail: string;
}

export function buildWhatsAppUrl(phoneHref: string, message: string): string {
  const digits = phoneHref.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface DivisionContact {
  name: string;
  role: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  whatsappUrl: string;
}

export interface DivisionAdditionalContact {
  name: string;
  role: string;
  email: string;
  phoneDisplay?: string;
  phoneHref?: string;
  whatsappUrl?: string;
}

export interface DivisionInfo {
  id: DivisionId;
  index: string;
  name: string;
  shortName: string;
  headline: string;
  summary: string;
  image: string;
  imageAlt: string;
  capabilities: string[];
  operationalGuarantee: string;
  coverage: string;
  primaryActionLabel: string;
  contactPerson?: DivisionContact;
  additionalContacts?: DivisionAdditionalContact[];
}

export interface CatalogItem {
  id: string;
  referenceCode: string;
  division: CatalogDivision;
  divisionLabel: string;
  title: string;
  subtitle: string;
  locationOrScope: string;
  availability: string;
  soldOut?: boolean;
  priceOrRate: string;
  estimateRangeInr?: EstimateRangeInr;
  rentalEstimateInr?: EstimateRangeInr;
  image: string;
  imageAlt: string;
  specs: { label: string; value: string }[];
  highlights: string[];
  actionLabel: string;
}

export const DIVISION_ESTIMATE_BENCHMARKS: Record<
  DivisionId | 'multi-division' | 'careers',
  EstimateRangeInr | null
> = {
  manpower: { minInr: 850_000, maxInr: 2_500_000, unitKey: 'monthlyContract' },
  'real-estate': { minInr: 6_800_000, maxInr: 350_000_000, unitKey: 'outrightValue' },
  'premium-cars': { minInr: 8_600_000, maxInr: 43_000_000, unitKey: 'unitPrice' },
  exports: { minInr: 420_000, maxInr: 6_500_000, unitKey: 'exportLot' },
  'multi-division': { minInr: 2_500_000, maxInr: 50_000_000, unitKey: 'customScope' },
  careers: null,
};

export interface CaseStudy {
  id: string;
  divisionLabel: string;
  title: string;
  metricValue: string;
  metricUnit: string;
  timeframe: string;
  beforeState: string;
  intervention: string;
  outcome: string;
  quote: string;
  authorName: string;
  authorRole: string;
  authorOrg: string;
}

export type TrustIconKey = 'shield' | 'award' | 'building' | 'car' | 'clock';

export interface TrustIndicator {
  id: string;
  label: string;
  detail: string;
  iconKey: TrustIconKey;
  targetSection: 'divisions' | 'portfolio' | 'track-record';
  targetDivision?: DivisionId;
}

export interface DirectorContact {
  name: string;
  role: string;
  phoneDisplay: string;
  phoneHref: string;
  secondaryPhoneDisplay: string;
  secondaryPhoneHref: string;
  email: string;
  exportsEmail: string;
  whatsappUrl: string;
}

export const DIRECTOR_CONTACT: DirectorContact = {
  name: 'Mohammed Imran',
  role: 'Managing Director',
  phoneDisplay: '+91 7892274749',
  phoneHref: 'tel:+917892274749',
  secondaryPhoneDisplay: '+91 95130 33711',
  secondaryPhoneHref: 'tel:+919513033711',
  email: 'info@mahi-group.com',
  exportsEmail: 'mohd.imran@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+917892274749',
    'Hello Mohammed Imran, I would like to connect with Mahi Group leadership.'
  ),
};

export const MANAGING_DIRECTOR_PROFILE = {
  name: 'Mohammed Imran',
  title: 'Managing Director · Mahi Enterprises & Mahi Group',
  headquarters: 'Bangalore (India) & Najmat Group LLC (Dubai, UAE)',
  headline: 'Built on written accountability, verified quality, and cross-border trust.',
  paragraphs: [
    'At Mahi Group and Mahi Enterprises, our guiding principle has always been straightforward: every client engagement—whether mobilizing a 180-member engineering crew, verifying clear A-Khata and BIAPPA titles on North Bangalore land parcels, clearing an imported luxury vehicle, or dispatching cold-chain fresh produce by air freight—deserves direct leadership oversight.',
    'Operating seamlessly between our India office in Bangalore and our Dubai head office under Najmat Group LLC, we eliminate fragmented intermediaries. Our teams control trade testing, legal title due diligence, 180-point automotive diagnostics, and 4°C–8°C export cold-chain logistics under unified ISO 9001:2015 governance.',
    'Thank you for trusting Mahi Group as your operational partner. My desk and our division leads remain directly reachable to structure transparent, on-schedule execution for your business.',
  ],
};

export const MANPOWER_CONTACT: DivisionContact = {
  name: 'Noor Ur Rahaman',
  role: 'Manpower & Trade Testing Desk',
  phoneDisplay: '+91 95130 33711',
  phoneHref: 'tel:+919513033711',
  email: 'info@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+919513033711',
    'Hello Noor Ur Rahaman, I would like to inquire about Industrial Manpower & Trade Testing with Mahi Group.'
  ),
};

export const CAREERS_CONTACT = {
  name: 'Mahi Group Careers Desk',
  role: 'Recruitment & Technical Testing',
  phoneDisplay: '+91 7892274749',
  phoneHref: 'tel:+917892274749',
  email: 'info@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+917892274749',
    'Hello Mahi Group Careers Desk, I would like to inquire about open career positions.'
  ),
};

export const PREMIUM_CARS_CONTACT: DivisionContact = {
  name: 'Shahid Pasha',
  role: 'Premium Cars Desk',
  phoneDisplay: '+91 77607 03928',
  phoneHref: 'tel:+917760703928',
  email: 'info@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+917760703928',
    'Hello Shahid Pasha, I would like to inquire about Premium Cars & Fleet Logistics with Mahi Group.'
  ),
};

export const EXPORTS_CONTACT: DivisionContact = {
  name: 'Mohammed Imran',
  role: 'Exports Desk',
  phoneDisplay: '+91 7892274749',
  phoneHref: 'tel:+917892274749',
  email: 'mohd.imran@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+917892274749',
    'Hello Mohammed Imran, I would like to inquire about Global Exports & Bulk Dry Fruits Supply with Mahi Group.'
  ),
};

export const REAL_ESTATE_CONTACT: DivisionContact = {
  name: 'Chetan Kumar',
  role: 'Real Estate Advisory Desk',
  phoneDisplay: '+91 96322 47828',
  phoneHref: 'tel:+919632247828',
  email: 'info@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+919632247828',
    'Hello Chetan Kumar, I would like to inquire about Bangalore Real Estate & Land Advisory with Mahi Group.'
  ),
};

export const REAL_ESTATE_BDM_CONTACT: DivisionAdditionalContact & {
  phoneDisplay: string;
  phoneHref: string;
  whatsappUrl: string;
} = {
  name: 'Nishath Sultana',
  role: 'Business Development Manager',
  phoneDisplay: '+91 84317 61023',
  phoneHref: 'tel:+918431761023',
  email: 'info@mahi-group.com',
  whatsappUrl:
    'https://wa.me/918431761023?text=Hello%20Nishath%20Sultana%2C%20I%20would%20like%20to%20inquire%20about%20Real%20Estate%20%26%20Land%20Advisory%20with%20Mahi%20Group.',
};

export const REAL_ESTATE_SALES_HEAD_CONTACT: DivisionAdditionalContact & {
  phoneDisplay: string;
  phoneHref: string;
  whatsappUrl: string;
} = {
  name: 'Manu',
  role: 'Commercial and Land Sales Team Head',
  phoneDisplay: '+91 99457 75198',
  phoneHref: 'tel:+919945775198',
  email: 'info@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+919945775198',
    'Hello Manu, I would like to inquire about Commercial and Land Sales with Mahi Group Real Estate.'
  ),
};

export const EXPORTS_LEGAL_ADVISOR_CONTACT: DivisionAdditionalContact & {
  phoneDisplay: string;
  phoneHref: string;
  whatsappUrl: string;
} = {
  name: 'Sunil G',
  role: 'Export & Import Documentation and Legal Advisor',
  phoneDisplay: '+91 99017 43411',
  phoneHref: 'tel:+919901743411',
  email: 'info@mahi-group.com',
  whatsappUrl:
    'https://wa.me/919901743411?text=Hello%20Sunil%20G%2C%20I%20need%20assistance%20with%20Export%20%26%20Import%20Documentation%20and%20Legal%20Advisory%20with%20Mahi%20Group.',
};

export const OFFICE_LOCATION = {
  line1: 'BB Road, Devanahalli Town',
  line2: 'Bangalore Rural 562110',
  gstNumber: '29AEOPI0540M',
  hours: 'Monday – Saturday · 09:30 to 19:00 IST',
};

export const DUBAI_OFFICE_CONTACT = {
  company: 'Najmat Group LLC',
  poBox: 'P.O. Box 112154',
  addressLine: 'Galadhari Building, Next to Deira Metro Station',
  cityCountry: 'Dubai, UAE',
  contactName: 'Mohammed Noor Ul Haq',
  deskRole: 'MEPC Contracts / Imports',
  phoneDisplay: '+971 55 952 0804',
  phoneHref: 'tel:+971559520804',
  email: 'info@mahi-group.com',
  whatsappUrl: buildWhatsAppUrl(
    'tel:+971559520804',
    'Hello Mohammed Noor Ul Haq, I would like to connect regarding Najmat Group LLC (Dubai) / Global Trade.'
  ),
};

export const WEBSITE_DOMAIN = 'www.mahi-group.com';
export const WEBSITE_URL = 'https://www.mahi-group.com';

export const ISO_CERTIFICATE_DATA = {
  standard: 'ISO 9001:2015',
  documentTitle: 'Certificate of Registration',
  systemName: 'Quality Management System',
  certificateNumber: 'ME-QMS-9001-2026-8412',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group',
  website: WEBSITE_DOMAIN,
  scope:
    'Recruiting, trade-testing, and supply of technical and industrial manpower; global export of fresh fruits and vegetables; import and global supply of dry fruits; real estate advisory; and luxury car sourcing, imports, and enclosed transport transfers.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '15 January 2026',
  validUntil: '14 January 2029',
  accreditationNote: 'Audited & Verified · Triennial Surveillance Cycle',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const QUALITY_APPROVED_CERTIFICATE_DATA = {
  standard: 'QUALITY APPROVED',
  documentTitle: 'Quality Approved Certificate',
  systemName: 'Enterprise Quality Assurance & Export Compliance',
  certificateNumber: 'ME-QA-APP-2026-9940',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group',
  website: WEBSITE_DOMAIN,
  scope:
    'Certified Quality Approved across all operating divisions of Mahi Enterprises: export-quality fresh vegetables and tropical fruits, bulk dry fruits import and global supply, 180-point quality-checked import and Indian premium cars, RERA-verified real estate, and trade-tested industrial manpower.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '01 March 2026',
  validUntil: '28 February 2029',
  accreditationNote: '100% Quality Approved · Multi-Division Audit Verified',
  sealLabel: 'QUALITY APPROVED',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const APPRECIATION_CERTIFICATE_DATA = {
  standard: 'CERTIFICATE OF APPRECIATION',
  documentTitle: 'Certificate of Appreciation',
  systemName: 'Distinguished Trade, Export & Service Recognition',
  certificateNumber: 'ME-COA-2026-3108',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group',
  website: WEBSITE_DOMAIN,
  awardedBy: 'GCC–India Trade Council & Global Supply Partners',
  scope:
    'Proudly presented to Mahi Enterprises in appreciation of exemplary business integrity, timely global exports of fresh vegetables and export-grade fruits, reliable dry fruits import supply, compliant industrial manpower deployment, and verified luxury car imports and transfers across India and Dubai (UAE).',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '15 May 2026',
  validUntil: '2026 Honor Roll · Ongoing Recognition',
  accreditationNote: 'Presented by GCC–India Trade Council & Global Supply Partners',
  sealLabel: 'PROUDLY APPRECIATED',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const QUALITY_AWARD_CERTIFICATE_DATA = {
  standard: 'QUALITY AWARD 2026',
  documentTitle: 'Quality Award Certificate',
  systemName: 'International Quality Excellence & Export Standards Award',
  certificateNumber: 'ME-QAC-AWD-2026-7715',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group',
  website: WEBSITE_DOMAIN,
  awardedBy: 'International Quality & Trade Excellence Board',
  scope:
    'Awarded to Mahi Enterprises for achieving benchmark quality assurance across global exports of fresh vegetables and tropical fruits, bulk dry fruits import supply, 180-point inspected import and Indian luxury vehicles, RERA-verified real estate, and ISO-compliant manpower operations.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '20 June 2026',
  validUntil: '2026–2029 Gold Distinction',
  accreditationNote: 'Awarded for Zero-Defect Cold-Chain, Automotive & Industrial QA',
  sealLabel: 'QUALITY AWARD 2026',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const MANPOWER_APPRECIATION_CERTIFICATE_DATA = {
  standard: 'SAFETY & MANPOWER APPRECIATION',
  documentTitle: 'Certificate of Appreciation',
  systemName: 'Industrial Safety & Zero-Incident Workforce Citation',
  certificateNumber: 'ME-COA-MP-2026-4419',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group',
  website: WEBSITE_DOMAIN,
  awardedBy: 'Indian Industrial Infrastructure & MEP Contractors Forum',
  scope:
    'Proudly presented to Mahi Enterprises in appreciation of 99.1% shift compliance, verified statutory PF/ESIC governance, and zero lost-time safety incidents across 1,850+ trade-tested MEP technicians, civil crews, and facility operators in India and Dubai (UAE).',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '12 July 2026',
  validUntil: '2026 Safety Honor Roll',
  accreditationNote: 'Recognized for Zero Lost-Time Safety & Statutory Compliance',
  sealLabel: 'ZERO-INCIDENT HONOR',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const REALESTATE_AWARD_CERTIFICATE_DATA = {
  standard: 'REALTY TRUST AWARD 2026',
  documentTitle: 'Real Estate Excellence Award',
  systemName: 'Clear-Title Land Advisory & BIAPPA / RERA Compliance Award',
  certificateNumber: 'ME-AWD-RE-2026-5892',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group',
  website: WEBSITE_DOMAIN,
  awardedBy: 'Karnataka Commercial Realty & Infrastructure Guild',
  scope:
    'Conferred upon Mahi Enterprises for exemplary title diligence, 100% A-Khata and RERA compliance, and transparent advisory across North Bangalore NH-44 airport corridor lands, Aerospace Park residential plots, STRR industrial parcels, and Grade-A corporate floors.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '08 August 2026',
  validUntil: '2026–2028 Realty Distinction',
  accreditationNote: 'Awarded for Clear-Title Bangalore Land & RERA Due Diligence',
  sealLabel: 'CLEAR-TITLE AWARD',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const AUTOMOTIVE_AWARD_CERTIFICATE_DATA = {
  standard: 'AUTO CONCIERGE AWARD',
  documentTitle: 'Automotive Excellence Award',
  systemName: '180-Point Luxury Fleet & CBU Import Distinction',
  certificateNumber: 'ME-AWD-PC-2026-6371',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group · Premium Cars Desk',
  website: WEBSITE_DOMAIN,
  awardedBy: 'Indo-Emirates Luxury Mobility & Collector Association',
  scope:
    'Awarded to Mahi Enterprises (Premium Cars Desk) for benchmark 180-point diagnostic inspection, zero-mileage enclosed hydraulic carrier transfers, and transparent UK/UAE CBU import customs clearance and pan-India RTO ownership handovers.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '19 September 2026',
  validUntil: '2026–2028 Gold Mobility Seal',
  accreditationNote: 'Awarded for 180-Point Auto QC & Enclosed Carrier Logistics',
  sealLabel: '180-POINT CERTIFIED',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const GLOBAL_TRADE_APPRECIATION_DATA = {
  standard: 'GLOBAL TRADE APPRECIATION',
  documentTitle: 'Certificate of Appreciation',
  systemName: 'Dubai–India Export & Bulk Dry Fruits Supply Recognition',
  certificateNumber: 'ME-COA-EXP-2026-8150',
  organization: 'Mahi Enterprises',
  groupBrand: 'Mahi Group · Najmat Group LLC',
  website: WEBSITE_DOMAIN,
  awardedBy: 'Dubai Deira Chamber & Global Agro Importers Guild',
  scope:
    'Presented to Mahi Enterprises and Najmat Group LLC (Dubai, UAE) in appreciation of uninterrupted cross-border export of Alphonso mangoes, pomegranates, and fresh vegetables alongside global wholesale import supply of premium almonds, pistachios, cashews, and Medjool dates.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '14 October 2026',
  validUntil: '2026 Global Partner Honor',
  accreditationNote: 'Presented by Dubai Deira Chamber & Global Agro Importers Guild',
  sealLabel: 'GLOBAL PARTNER 2026',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Enterprises',
};

export const MAHI_EXPORTS_ISO_CERTIFICATE_DATA = {
  standard: 'ISO 9001:2015',
  documentTitle: 'Certificate of Registration',
  systemName: 'Export Quality Management System',
  certificateNumber: 'MEX-QMS-9001-2026-6204',
  organization: 'Mahi Exports',
  groupBrand: 'Mahi Group · Mahi Enterprises',
  website: WEBSITE_DOMAIN,
  scope:
    'Global export sourcing, farm-gate grading, hydro-cooling (4°C–8°C), phytosanitary preparation, ventilated export crating, and international air and reefer sea logistics of fresh vegetables, export-quality tropical fruits, and bulk dry fruits import and global supply.',
  indiaAddress: 'BB Road, Devanahalli Town, Bangalore Rural 562110, India',
  gstin: '29AEOPI0540M',
  dubaiAddress:
    'Najmat Group LLC, P.O. Box 112154, Galadhari Building, Next to Deira Metro Station, Dubai, UAE',
  issueDate: '10 February 2026',
  validUntil: '09 February 2029',
  accreditationNote: 'ISO 9001:2015 Certified Export House · Cold-Chain & Global Supply',
  signatoryName: 'Mohammed Imran',
  signatoryTitle: 'Director · Mahi Exports',
  contactEmail: 'mohd.imran@mahi-group.com',
};

export interface VegetableExportCertification {
  id: string;
  category: string;
  title: string;
  shortTitle: string;
  awardBody: string;
  certificateNumber: string;
  issuedDate: string;
  validUntil: string;
  commodities: string;
  corridors: string;
  scope: string;
  highlights: string[];
  sealLabel: string;
}

export const VEGETABLE_EXPORT_CERTIFICATIONS: VegetableExportCertification[] = [
  {
    id: 'cert-apeda-rcmc',
    category: 'Export Authority Registration',
    title: 'APEDA Registered Fresh Vegetable Exporter (RCMC)',
    shortTitle: 'APEDA Export RCMC',
    awardBody: 'Agricultural & Processed Food Products Export Development Authority',
    certificateNumber: 'APEDA/KA/VEG-RCMC-2026-4089',
    issuedDate: '04 February 2026',
    validUntil: '03 February 2031',
    commodities:
      'Vine Tomatoes, Red Onions, Tender Okra, G4 Green Chilies, Bell Peppers & French Beans',
    corridors: 'Kempegowda Air Cargo (BLR) · Dubai (DXB / Jebel Ali) · GCC & Europe',
    scope:
      'Authorized merchant-exporter registration awarded to Mahi Enterprises (Mahi Group · www.mahi-group.com) for procurement, cold-room grading, ventilated export packing, and international air and reefer sea export of fresh vegetables.',
    highlights: [
      'Authorized fresh vegetable export house verified under GSTIN 29AEOPI0540M',
      'Direct packhouse-to-airport cold-chain clearance from Bangalore Rural',
      'Eligible for 20ft/40ft reefer container and daily air-pallet shipments',
    ],
    sealLabel: 'APEDA REGISTERED',
  },
  {
    id: 'cert-gcc-coldchain-award',
    category: 'Awarded Export Excellence',
    title: 'India–GCC Fresh Vegetable Cold-Chain Excellence Award',
    shortTitle: 'GCC Cold-Chain Award',
    awardBody: 'Indo-Gulf Agricultural Trade & Logistics Forum (Dubai Chapter)',
    certificateNumber: 'IGAT-VEG-AWD-2026-0119',
    issuedDate: '18 March 2026',
    validUntil: '2026–2027 Distinction',
    commodities:
      'Assorted Fresh Vegetables, Shallots, Carrots, Washed Ginger, Potatoes & Leafy Greens',
    corridors: 'India Packhouse -> Najmat Group LLC (Dubai, UAE) & GCC Markets',
    scope:
      'Awarded to Mahi Enterprises and Dubai Head Office Najmat Group LLC for maintaining 99.2% cold-chain arrival integrity and sub-4-hour farm-to-chiller dispatch across fresh vegetable consignments to the UAE and GCC.',
    highlights: [
      'Recognized for zero-spoilage temperature-controlled air & sea dispatches',
      'Unified customs & wholesale distribution with Najmat Group LLC, Dubai',
      'Continuous weekly supply capacity exceeding 45 metric tons',
    ],
    sealLabel: 'EXCELLENCE AWARD',
  },
  {
    id: 'cert-phytosanitary-globalgap',
    category: 'Quarantine & MRL Compliance',
    title: 'Phytosanitary & GlobalG.A.P. Vegetable Export Certificate',
    shortTitle: 'Phytosanitary & GlobalG.A.P.',
    awardBody: 'Plant Quarantine & Farm Traceability Inspection Board',
    certificateNumber: 'PPQS-BLR-PHYTO-2026-7734',
    issuedDate: '22 January 2026',
    validUntil: '21 January 2028',
    commodities:
      'Export-Caliber Red Onions (45–65mm), Vine Tomatoes, Capsicums & Green Chilies',
    corridors: 'UAE Municipality · GCC Customs · European Retail MRL Standards',
    scope:
      'Certifies pest-free phytosanitary pre-shipment clearance, laboratory Maximum Residue Limit (MRL) testing, and farm-lot traceability for fresh vegetables graded and packed by Mahi Enterprises.',
    highlights: [
      '100% batch-level pesticide residue & moisture screening before dispatch',
      'Approved for GCC Municipality and European supermarket import entry',
      'Cured bulb sizing and blemish-free manual inspection protocols',
    ],
    sealLabel: 'PHYTO VERIFIED',
  },
  {
    id: 'cert-haccp-packhouse',
    category: 'Food Safety & Packaging Award',
    title: 'HACCP & ISPM-15 Vegetable Packhouse Hygiene Award',
    shortTitle: 'HACCP & ISPM-15 Award',
    awardBody: 'Food Safety & International Export Packaging Council',
    certificateNumber: 'HACCP-VEG-IND-2026-5203',
    issuedDate: '10 April 2026',
    validUntil: '09 April 2029',
    commodities:
      '5-Ply Corrugated Air-Freight Cartons, Leno Mesh Sacks & Food-Grade Crates',
    corridors: 'India Grading Facility · Global Reefer & Air Freight Ports',
    scope:
      'Awarded for stainless-steel gloved vegetable sorting lines, potable chlorinated washing, forced-air pre-cooling (4°C–8°C), and ISPM-15 heat-treated wooden export palletization.',
    highlights: [
      'Forced-air hydro-cooling within 4 hours of harvest at India facility',
      'ISPM-15 heat-treated export pallets and moisture-resistant 5-ply cartons',
      'Gloved stainless-steel QA grading line with lot barcode traceability',
    ],
    sealLabel: 'HACCP CERTIFIED',
  },
];

export const TRUST_INDICATORS: TrustIndicator[] = [
  {
    id: 'iso-certified',
    label: 'ISO 9001 Certified',
    detail: 'Audited safety & statutory compliance',
    iconKey: 'shield',
    targetSection: 'portfolio',
    targetDivision: 'manpower',
  },
  {
    id: 'years-experience',
    label: '14+ Years Operations',
    detail: 'Multi-sector principal track record',
    iconKey: 'award',
    targetSection: 'track-record',
  },
  {
    id: 'rera-verified',
    label: 'RERA-Verified Titles',
    detail: 'Clear legal diligence on every asset',
    iconKey: 'building',
    targetSection: 'portfolio',
    targetDivision: 'real-estate',
  },
  {
    id: 'auto-qc',
    label: '180-Point Auto QC',
    detail: 'Certified odometer & service dossiers',
    iconKey: 'car',
    targetSection: 'portfolio',
    targetDivision: 'premium-cars',
  },
  {
    id: 'rapid-sla',
    label: '48-Hr Deployment SLA',
    detail: 'Standby technical & supervisory pool',
    iconKey: 'clock',
    targetSection: 'divisions',
    targetDivision: 'manpower',
  },
];

export const HERO_IMAGE = '/assets/aistudio/IMG-20261124-WA9083_8eb5e4e3.jpg';

export const HERO_KPI_METRICS: KpiMetric[] = [
  {
    value: '1,850+',
    label: 'Active Workforce Deployed',
    detail: 'Certified technical, MEP, and facility personnel on contract',
  },
  {
    value: '420,000 sq ft',
    label: 'Managed Property Portfolio',
    detail: 'Commercial floors, residential residences, and logistics hubs',
  },
  {
    value: '200+',
    label: 'Vehicles Delivered',
    detail: 'Multi-point inspected luxury sedans and flagship SUVs annually',
  },
  {
    value: '14 Years',
    label: 'Multi-Sector Operations',
    detail: 'Direct execution across staffing, property, and automotive',
  },
];

export const DIVISIONS: DivisionInfo[] = [
  {
    id: 'manpower',
    index: '01',
    name: 'Manpower Solutions',
    shortName: 'Manpower',
    headline: 'Skilled technical teams mobilized with verified compliance.',
    summary:
      'We recruit, trade-test, and deploy certified engineers, MEP technicians, site supervisors, and facility crews on turnkey project contracts or long-term payroll management.',
    image: '/src/assets/images/division_manpower_1795516596577.jpg',
    imageAlt: 'Mahi Enterprises engineering supervisors inspecting structural plans on site',
    capabilities: [
      'MEP, Civil & Industrial Trade Mobilization',
      'Statutory Payroll, PF/ESIC & Safety Compliance',
      'Dedicated Site Supervisors & Shift Rostering',
      '48-Hour Replacement Guarantee on Critical Roles',
    ],
    operationalGuarantee: '100% Trade-Tested & Background Verified',
    coverage: 'Pan-India Industrial Corridors & Metro Hubs',
    primaryActionLabel: 'View Available Crews',
    contactPerson: MANPOWER_CONTACT,
  },
  {
    id: 'real-estate',
    index: '02',
    name: 'Real Estate Advisory',
    shortName: 'Real Estate',
    headline: 'Bangalore land parcels, commercial assets, and vetted holdings.',
    summary:
      'Headquartered in Bangalore, India, we specialize in BIAPPA-approved airport corridor lands, Aerospace Park residential plots, STRR industrial parcels, Nandi foothills farm estates, and Grade-A corporate floors with clear legal due diligence.',
    image: '/src/assets/images/division_realestate_1795516597239.jpg',
    imageAlt: 'Modern glass and limestone mixed-use commercial and residential tower',
    capabilities: [
      'North Bangalore NH-44 Airport Corridor Commercial Lands',
      'BIAPPA & RERA-Approved Residential Villa Plots',
      'STRR Industrial & Logistics Land Parcels (Bangalore)',
      'End-to-End A-Khata, DC Conversion & Title Verification',
    ],
    operationalGuarantee: 'Clear Title, A-Khata & RERA-Verified Inventory',
    coverage: 'Bangalore, NH-44 Corridor & Growth Suburbs',
    primaryActionLabel: 'Explore Bangalore Lands & Properties',
    contactPerson: REAL_ESTATE_CONTACT,
    additionalContacts: [REAL_ESTATE_BDM_CONTACT, REAL_ESTATE_SALES_HEAD_CONTACT],
  },
  {
    id: 'premium-cars',
    index: '03',
    name: 'Premium Cars',
    shortName: 'Premium Cars',
    headline: 'Import & Indian executive cars, customs clearance, and enclosed transfers.',
    summary:
      'We supply both CBU imported luxury cars (UAE, UK & Europe spec) and verified Indian-registered executive SUVs, sedans, and corporate fleets—managing customs clearance, enclosed carrier transport, and pan-India RTO ownership transfers.',
    image: '/src/assets/images/division_cars_1795516597169.jpg',
    imageAlt: 'Obsidian executive luxury sedan inside Mahi Enterprises private showroom',
    capabilities: [
      'CBU Import Cars Sourcing & Port Customs Clearance',
      'Verified Indian-Spec Executive SUVs, MPVs & Sedans',
      'Enclosed Hydraulic Carrier Transport & RTO Transfers',
      '180-Point Mechanical Inspection & Verified Service History',
    ],
    operationalGuarantee: 'Insured Enclosed Transit & Clear Transfer Paperwork',
    coverage: 'Global CBU Imports · Pan-India Domestic Fleet & Delivery',
    primaryActionLabel: 'Browse Cars & Transfers',
    contactPerson: PREMIUM_CARS_CONTACT,
  },
  {
    id: 'exports',
    index: '04',
    name: 'Global Exports & Dry Fruits Import',
    shortName: 'Exports & Imports',
    headline: 'Global supplier of fresh vegetables, export-quality fruits, and imported dry fruits.',
    summary:
      'Operating across India and Najmat Group LLC (Dubai, UAE), we are a global supplier exporting export-quality Alphonso mangoes, pomegranates, grapes, bananas, and fresh vegetables while importing premium almonds, pistachios, cashews, walnuts, and Medjool dates.',
    image: '/src/assets/images/export_fresh_vegetables_crates_1795528159015.jpg',
    imageAlt: 'Farm-fresh export vegetables sorted into ventilated cold-chain crates',
    capabilities: [
      'Export-Quality Fruits: Mangoes, Pomegranates, Grapes & Bananas',
      'Fresh Vegetable Exports: Tomatoes, Onions, Okra & Chilies',
      'Dry Fruits Import: Almonds, Pistachios, Cashews & Medjool Dates',
      'APEDA, Phytosanitary, Dubai Port & Customs Clearance',
    ],
    operationalGuarantee: '4°C–8°C Cold-Chain & Global Supplier Traceability',
    coverage: 'India · Dubai (UAE) · GCC & Europe Freight Corridors',
    primaryActionLabel: 'Browse Exports & Dry Fruits',
    contactPerson: EXPORTS_CONTACT,
    additionalContacts: [EXPORTS_LEGAL_ADVISOR_CONTACT],
  },
];

export type ServiceSector = 'commercial' | 'residential';

export interface DivisionServiceOffering {
  id: string;
  division: DivisionId;
  sector: ServiceSector;
  referenceCode: string;
  title: string;
  scope: string;
  summary: string;
  deliverables: string[];
  packageEstimateInr?: EstimateRangeInr;
}

export interface AdvisoryRentalPackage {
  id: string;
  category: 'real-estate-advisory' | 'vehicle-rental';
  division: DivisionId;
  referenceCode: string;
  title: string;
  tierLabel: string;
  scopeSummary: string;
  estimateRangeInr: EstimateRangeInr;
  highlights: string[];
}

export const ADVISORY_AND_RENTAL_PACKAGES: AdvisoryRentalPackage[] = [
  {
    id: 'pkg-re-land-diligence',
    category: 'real-estate-advisory',
    division: 'real-estate',
    referenceCode: 'ME-RE-PKG1',
    title: 'Land Title Due Diligence & Valuation Mandate',
    tierLabel: 'NH-44 & STRR Land Advisory',
    scopeSummary: '30-year EC audit, DC conversion review, BIAPPA zoning verification & boundary survey.',
    estimateRangeInr: { minInr: 175_000, maxInr: 325_000, unitKey: 'advisoryRetainer' },
    highlights: ['Sub-registrar & A-Khata verification', 'Survey sketch & fair-market yield brief'],
  },
  {
    id: 'pkg-re-corporate-lease',
    category: 'real-estate-advisory',
    division: 'real-estate',
    referenceCode: 'ME-RE-PKG2',
    title: 'Grade-A Corporate & Warehouse Lease Structuring',
    tierLabel: 'Commercial Floor & 3PL Mandate',
    scopeSummary: 'Turnkey floorplate/warehouse sourcing, RERA/Fire NOC checks & commercial term negotiation.',
    estimateRangeInr: { minInr: 450_000, maxInr: 890_000, unitKey: 'advisoryRetainer' },
    highlights: ['5+4 year lease drafting & fit-out SLA', 'Dedicated legal & engineering walk-through'],
  },
  {
    id: 'pkg-re-villa-concierge',
    category: 'real-estate-advisory',
    division: 'real-estate',
    referenceCode: 'ME-RE-PKG3',
    title: 'NRI & Family Office Property Acquisition Suite',
    tierLabel: 'Villas, Plots & Farm Estates',
    scopeSummary: 'End-to-end plot/villa screening, bank loan coordination & registration execution.',
    estimateRangeInr: { minInr: 240_000, maxInr: 520_000, unitKey: 'advisoryRetainer' },
    highlights: ['POA & cross-border KYC coordination', 'Immediate post-registration handover audit'],
  },
  {
    id: 'pkg-car-executive-sedan',
    category: 'vehicle-rental',
    division: 'premium-cars',
    referenceCode: 'ME-VR-301',
    title: 'Executive Flagship Sedan (S-Class / Audi A8 L)',
    tierLabel: 'Chauffeur-Driven Daily Rental',
    scopeSummary: 'Protocol-trained chauffeur, 8 hrs / 80 km city SLA, airport VIP meet & corporate billing.',
    estimateRangeInr: { minInr: 38_000, maxInr: 58_000, unitKey: 'dailyRental' },
    highlights: ['Same-day dispatch in Bangalore & Mumbai', 'Comprehensive passenger & fleet insurance'],
  },
  {
    id: 'pkg-car-flagship-suv',
    category: 'vehicle-rental',
    division: 'premium-cars',
    referenceCode: 'ME-VR-302',
    title: 'Flagship Luxury SUV (GLS 450 / Range Rover)',
    tierLabel: 'VIP Roadshow & Estate Charter',
    scopeSummary: 'Long-wheelbase 7-seat comfort with uniformed chauffeur for diplomatic & board travel.',
    estimateRangeInr: { minInr: 52_000, maxInr: 88_000, unitKey: 'dailyRental' },
    highlights: ['Dedicated backup vehicle standby', 'Flexible multi-city outstation extensions'],
  },
  {
    id: 'pkg-car-corporate-monthly',
    category: 'vehicle-rental',
    division: 'premium-cars',
    referenceCode: 'ME-VR-303',
    title: 'Maybach S680 & Multi-Car Corporate Lease',
    tierLabel: 'Monthly Retainer & Chauffeur Fleet',
    scopeSummary: 'Dedicated ultra-luxury saloon or multi-car executive convoy on all-inclusive monthly SLA.',
    estimateRangeInr: { minInr: 480_000, maxInr: 1_150_000, unitKey: 'monthlyRental' },
    highlights: ['Scheduled preventive servicing & GST invoice', 'Optional bilingual security chauffeur crew'],
  },
];

export const DIVISION_SERVICE_OFFERINGS: DivisionServiceOffering[] = [
  {
    id: 'svc-re-nh44-commercial',
    division: 'real-estate',
    sector: 'commercial',
    referenceCode: 'ME-RE-C01',
    title: 'NH-44 Airport Corridor Commercial Lands & Corporate Floors',
    scope: 'North Bangalore & CBD · 4.5 Acres & Grade-A Leases',
    summary:
      'BIAPPA commercial highway-frontage land parcels, STRR logistics acreage, and warm-shell LEED Gold corporate floorplates ready for immediate fit-out.',
    deliverables: [
      'A-Khata, DC Commercial Conversion & 30-Year EC Verified',
      'Built-to-suit corporate campuses, retail plazas & 3PL parks',
    ],
    packageEstimateInr: { minInr: 250_000, maxInr: 750_000, unitKey: 'advisoryRetainer' },
  },
  {
    id: 'svc-re-villa-residential',
    division: 'real-estate',
    sector: 'residential',
    referenceCode: 'ME-RE-R01',
    title: 'Aerospace Park Villa Plots & Arborstone Private Residences',
    scope: 'North & West Bangalore · RERA & BIAPPA Approved',
    summary:
      'Gated 30×40 and 40×60 villa plots, architectural courtyard residences, and Nandi foothills managed coconut & mango farm estates with bank loan approval.',
    deliverables: [
      'Clear title deed, underground utilities & 24/7 gated security',
      'Instant plot financing & end-to-end sub-registrar transfer',
    ],
    packageEstimateInr: { minInr: 125_000, maxInr: 350_000, unitKey: 'advisoryRetainer' },
  },
  {
    id: 'svc-mp-industrial-commercial',
    division: 'manpower',
    sector: 'commercial',
    referenceCode: 'ME-MP-C02',
    title: 'Industrial MEP, HVAC & 3PL Factory Workforce Mobilization',
    scope: 'IT Parks, Pharma Plants & Manufacturing Hubs',
    summary:
      'Trade-tested engineers, OSHA-certified HVAC technicians, CNC operators, and reach-truck crews deployed on turnkey SLA or three-shift payroll contracts.',
    deliverables: [
      'Full PF, ESIC, labor license & biometric attendance compliance',
      '48-hour standby replacement guarantee on critical plant roles',
    ],
  },
  {
    id: 'svc-mp-estate-residential',
    division: 'manpower',
    sector: 'residential',
    referenceCode: 'ME-MP-R02',
    title: 'Luxury Villa Community Security, Concierge & Estate Care Crews',
    scope: 'Gated Townships, Farm Estates & Private Residences',
    summary:
      'Background-verified residential concierge staff, gate security, clubhouse maintenance technicians, and dedicated estate caretakers for private living.',
    deliverables: [
      'Police-verified personnel with hospitality & emergency drill training',
      'Preventive home electrical, plumbing & landscape upkeep schedules',
    ],
  },
  {
    id: 'svc-pc-corporate-commercial',
    division: 'premium-cars',
    sector: 'commercial',
    referenceCode: 'ME-PC-C03',
    title: 'Executive Corporate Fleet, Chauffeur Rentals & Carrier Logistics',
    scope: 'Boardroom Fleets · Multi-Car Enclosed Transport',
    summary:
      'Chauffeur-spec flagship sedans, multi-unit corporate rentals & leases, CBU port clearance, and insured enclosed hydraulic carrier transport across India.',
    deliverables: [
      '180-point inspection, GST corporate invoicing & fleet registration',
      'Door-to-office enclosed carrier delivery & pan-India RTO transfers',
    ],
    packageEstimateInr: { minInr: 420_000, maxInr: 950_000, unitKey: 'monthlyRental' },
  },
  {
    id: 'svc-pc-family-residential',
    division: 'premium-cars',
    sector: 'residential',
    referenceCode: 'ME-PC-R03',
    title: 'Private Family SUVs, Chauffeur Rentals & Home Concierge Delivery',
    scope: 'Private Buyers & VIP Rentals · Doorstep Home Transfer',
    summary:
      'Curated 7-seat flagship SUVs, grand tourers, and chauffeur-driven VIP rentals delivered directly to your residence with comprehensive insurance.',
    deliverables: [
      'Private residence viewing & verified single-owner service dossier',
      'Zero-hassle home RTO ownership transfer & self-healing PPF',
    ],
    packageEstimateInr: { minInr: 48_000, maxInr: 165_000, unitKey: 'dailyRental' },
  },
  {
    id: 'svc-ex-bulk-commercial',
    division: 'exports',
    sector: 'commercial',
    referenceCode: 'ME-EX-C04',
    title: 'Wholesale Cold-Chain Produce Exports & Bulk Dry Fruits Supply',
    scope: 'GCC Hypermarkets, Hospitality Chains & B2B Importers',
    summary:
      'Containerized reefer shipments of APEDA-certified vegetables, Alphonso mangoes, and wholesale imported pistachios, almonds, cashews, and Medjool dates.',
    deliverables: [
      '4°C–8°C cold-chain telemetry, phytosanitary & Dubai port clearance',
      'Consistent weekly air & sea freight contracts via Najmat Group LLC',
    ],
  },
  {
    id: 'svc-ex-gourmet-residential',
    division: 'exports',
    sector: 'residential',
    referenceCode: 'ME-EX-R04',
    title: 'Curated Family Dry Fruits Hampers & Seasonal Export Fruit Boxes',
    scope: 'Home Delivery · Festive Gifting & Direct Farm Produce',
    summary:
      'Hand-graded Medjool dates, Iranian pistachios, Californian almonds, and export-grade seasonal Alphonso mango cartons packed fresh for households.',
    deliverables: [
      'Vacuum-sealed freshness grading with farm-to-home traceability',
      'Direct residential dispatch across Bangalore, Mumbai & Dubai',
    ],
  },
];

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'mp-mep-crew',
    referenceCode: 'ME-MP-104',
    division: 'manpower',
    divisionLabel: 'Manpower',
    title: 'MEP & HVAC Commissioning Unit',
    subtitle: '24-Member Certified Technical Team',
    locationOrScope: 'Commercial Towers & Pharma Plants',
    availability: 'Mobilizes in 10 Days',
    priceOrRate: 'Custom Contract SLA',
    estimateRangeInr: { minInr: 1_450_000, maxInr: 1_950_000, unitKey: 'monthlyContract' },
    image: '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
    imageAlt: 'Certified electrical and mechanical technicians commissioning industrial unit',
    specs: [
      { label: 'Unit Strength', value: '24 Specialists (2 Lead Engineers, 22 Technicians)' },
      { label: 'Certifications', value: 'OSHA Safety, High-Voltage & Chiller HVAC' },
      { label: 'Deployment Model', value: 'Fixed-Term Project or Annual AMC' },
      { label: 'Compliance', value: 'Full Statutory Payroll & Site Insurance' },
    ],
    highlights: [
      'Pre-vetted team with 5+ years average commercial site experience',
      'Dedicated on-site safety coordinator included in crew allocation',
      'Biometric attendance reporting and weekly progress audits',
    ],
    actionLabel: 'Request Crew Brief',
  },
  {
    id: 'mp-facility-ops',
    referenceCode: 'ME-MP-118',
    division: 'manpower',
    divisionLabel: 'Manpower',
    title: 'Corporate Facility & Security Operations',
    subtitle: '35-Member Managed Campus Workforce',
    locationOrScope: 'IT Parks, Hospitals & Luxury Residences',
    availability: 'Mobilizes in 7 Days',
    priceOrRate: 'Per-Head Monthly Retainer',
    estimateRangeInr: { minInr: 950_000, maxInr: 1_450_000, unitKey: 'monthlyContract' },
    image: '/src/assets/images/hero_mahi_enterprise_1795516596064.jpg',
    imageAlt: 'Corporate campus managed by facility operations personnel',
    specs: [
      { label: 'Unit Strength', value: '15–60 Scalable Shift Personnel' },
      { label: 'Coverage', value: '24/7 Three-Shift Rotation' },
      { label: 'Vetting', value: 'Police Verification & Medical Screening' },
      { label: 'Replacement SLA', value: 'Under 24 Hours Standby Pool' },
    ],
    highlights: [
      'Uniformed front-desk, housekeeping, and access-control teams',
      'Single-invoice monthly billing with zero statutory liability for client',
      'Quarterly hospitality and emergency drill refresher training',
    ],
    actionLabel: 'Request Crew Brief',
  },
  {
    id: 'mp-logistics-team',
    referenceCode: 'ME-MP-129',
    division: 'manpower',
    divisionLabel: 'Manpower',
    title: 'Warehouse & Fleet Logistics Operators',
    subtitle: '40-Member Reach-Truck & Dispatch Crew',
    locationOrScope: '3PL Fulfillment & Manufacturing Hubs',
    availability: 'Immediate Deployment',
    priceOrRate: 'Volume Shift Contract',
    estimateRangeInr: { minInr: 1_150_000, maxInr: 1_650_000, unitKey: 'monthlyContract' },
    image: '/src/assets/images/manpower_warehouse_labor_team_1795528240380.jpg',
    imageAlt: 'Certified warehouse forklift and logistics labor crew staging pallets',
    specs: [
      { label: 'Unit Strength', value: '40 Certified Operators & Supervisors' },
      { label: 'Equipment Skill', value: 'MHE, Forklift & WMS RF Scanners' },
      { label: 'Shift Capacity', value: 'Day & Night High-Throughput Shifts' },
      { label: 'Audit Record', value: '99.4% Attendance Adherence' },
    ],
    highlights: [
      'Licensed heavy forklift and high-bay reach-truck operators',
      'Supervisor-led inventory cycle counting and dispatch accuracy',
      'Zero downtime shift handover protocols',
    ],
    actionLabel: 'Request Crew Brief',
  },
  {
    id: 'mp-civil-labor',
    referenceCode: 'ME-MP-135',
    division: 'manpower',
    divisionLabel: 'Manpower',
    title: 'Industrial Steel & Civil Labor Crew',
    subtitle: '50-Member Structural Fabrication & Rigging Team',
    locationOrScope: 'Industrial Plants, Warehouses & Civil Sites',
    availability: 'Mobilizes in 5 Days',
    priceOrRate: 'Shift / Monthly Contract',
    estimateRangeInr: { minInr: 1_350_000, maxInr: 1_850_000, unitKey: 'monthlyContract' },
    image: '/src/assets/images/manpower_labor_construction_crew_1795528240249.jpg',
    imageAlt: 'Industrial construction labor crew assembling structural steel framework in safety gear',
    specs: [
      { label: 'Unit Strength', value: '50 Certified Riggers, Fitters & Helpers' },
      { label: 'Safety PPE', value: 'Full Harness, Helmet & Reflective Gear Issued' },
      { label: 'Supervision', value: 'Dedicated Site Foreman & Safety Officer' },
      { label: 'Compliance', value: 'PF, ESIC & Labor License Verified' },
    ],
    highlights: [
      'Experienced structural steel bolting, rebar, and concrete civil teams',
      'Daily toolbox safety briefings and zero-incident site compliance',
      'Scalable headcount adjustments within 48 hours of notice',
    ],
    actionLabel: 'Request Crew Brief',
  },
  {
    id: 'mp-factory-operators',
    referenceCode: 'ME-MP-142',
    division: 'manpower',
    divisionLabel: 'Manpower',
    title: 'Factory Production & CNC Line Workers',
    subtitle: '30-Member Skilled Manufacturing Workforce',
    locationOrScope: 'Automotive, CNC & Packaging Plants',
    availability: 'Immediate Deployment',
    priceOrRate: 'Per-Shift Payroll SLA',
    estimateRangeInr: { minInr: 850_000, maxInr: 1_250_000, unitKey: 'monthlyContract' },
    image: '/src/assets/images/manpower_factory_workers_line_1795528240508.jpg',
    imageAlt: 'Industrial factory workers operating precision manufacturing equipment on production floor',
    specs: [
      { label: 'Unit Strength', value: '30 Machine Operators & QA Assistants' },
      { label: 'Skill Trade', value: 'CNC Operation, Assembly & Line Packaging' },
      { label: 'Shift Coverage', value: '3 Rotational Factory Shifts (24x7)' },
      { label: 'Retention', value: '96.5% Annual Workforce Continuity' },
    ],
    highlights: [
      'Trade-tested operators trained in SOP adherence and shop-floor 5S',
      'Full statutory payroll, attendance tracking, and compliance management',
      'Standby trained operator pool to eliminate production line downtime',
    ],
    actionLabel: 'Request Crew Brief',
  },
  {
    id: 're-devanahalli-airport-land',
    referenceCode: 'ME-RE-202',
    division: 'real-estate',
    divisionLabel: 'Real Estate · Bangalore Land',
    title: 'BB Road (NH-44) Airport Corridor Commercial Land',
    subtitle: '4.5 Acres · BIAPPA Approved Highway-Frontage Parcel',
    locationOrScope: 'North Bangalore (8 Mins to KIA Airport)',
    availability: 'Clear Title · Ready for Registration',
    priceOrRate: '4.5 Acres · Outright Sale / JV',
    estimateRangeInr: { minInr: 280_000_000, maxInr: 360_000_000, unitKey: 'outrightValue' },
    image: '/src/assets/images/realestate_devanahalli_highway_land_1795721366769.jpg',
    imageAlt: 'Prime flat commercial land parcel fronting NH-44 highway in North Bangalore',
    specs: [
      { label: 'Land Extent', value: '4.5 Acres (196,020 sq ft) Contiguous' },
      { label: 'Highway Frontage', value: '320 ft Direct BB Road (NH-44) Frontage' },
      { label: 'Approvals & Zoning', value: 'BIAPPA Commercial / Mixed-Use · A-Khata' },
      { label: 'Title Status', value: 'DC Converted · 30-Year EC & Survey Verified' },
    ],
    highlights: [
      'Positioned directly on the Kempegowda International Airport (BLR) growth corridor',
      'Ideal for corporate campuses, hospitality, retail plazas, or Grade-A showrooms',
      'Complete legal title dossier, boundary survey sketch, and immediate registration',
    ],
    actionLabel: 'Schedule Land Inspection',
  },
  {
    id: 're-devanahalli-villa-plots',
    referenceCode: 'ME-RE-206',
    division: 'real-estate',
    divisionLabel: 'Real Estate · Bangalore Land',
    title: 'Aerospace Park Gated Plotted Land Layout',
    subtitle: '30×40 & 40×60 RERA-Approved Residential Villa Plots',
    locationOrScope: 'KIADB Aerospace & ITIR Zone, North Bangalore',
    availability: '14 Corner & Park-Facing Plots',
    priceOrRate: '1,200 – 2,400 sq ft · Immediate Registration',
    estimateRangeInr: { minInr: 6_800_000, maxInr: 14_500_000, unitKey: 'outrightValue' },
    image: '/src/assets/images/realestate_devanahalli_villa_plots_1795721367251.jpg',
    imageAlt: 'Developed gated residential plotted land layout with blacktop roads and demarcated green plots in North Bangalore',
    specs: [
      { label: 'Plot Dimensions', value: '1,200 / 1,500 / 2,400 sq ft Demarcated' },
      { label: 'Statutory Approvals', value: 'RERA Registered · BIAPPA & A-Khata Cleared' },
      { label: 'Civic Infrastructure', value: '40 ft Asphalt Roads, Underground Power & STP' },
      { label: 'Connectivity', value: '12 Mins to Bangalore International Airport' },
    ],
    highlights: [
      'Stone-curbed, numbered plots inside a walled gated community with 24/7 security',
      'Adjacent to KIADB Aerospace SEZ, Shell Technology Centre, and ITIR corridor',
      'Approved by leading nationalized and private banks for instant plot loans',
    ],
    actionLabel: 'Schedule Site Visit',
  },
  {
    id: 're-devanahalli-industrial-land',
    referenceCode: 'ME-RE-210',
    division: 'real-estate',
    divisionLabel: 'Real Estate · Bangalore Land',
    title: 'STRR Doddaballapur Road Industrial & Logistics Land',
    subtitle: '8.2 Acres · Converted Industrial & Warehousing Parcel',
    locationOrScope: 'Satellite Town Ring Road (STRR), North Bangalore',
    availability: 'Ready for Immediate Development',
    priceOrRate: '8.2 Acres · Sale or Built-to-Suit',
    estimateRangeInr: { minInr: 220_000_000, maxInr: 295_000_000, unitKey: 'outrightValue' },
    image: '/src/assets/images/realestate_devanahalli_industrial_land_1795721367632.jpg',
    imageAlt: 'Vast leveled 8-acre industrial and logistics land parcel with precast boundary wall near STRR North Bangalore',
    specs: [
      { label: 'Total Parcel Area', value: '8.2 Acres (357,192 sq ft) Level Terrain' },
      { label: 'Land Conversion', value: 'DC Industrial Converted · Single Owner' },
      { label: 'Approach Road', value: '80 ft Wide Tarred STRR Link Road' },
      { label: 'Utilities & Boundary', value: 'Precast Compound Wall · 3-Phase BESCOM Line' },
    ],
    highlights: [
      'Leveled compacted terrain engineered for 3PL hubs, cold-chain, or manufacturing plants',
      'Seamless multi-axle freight movement connecting NH-44, NH-75, and Tumkur Road',
      'Zero litigation history with clear revenue records and mutation extract',
    ],
    actionLabel: 'Request Land Dossier',
  },
  {
    id: 're-devanahalli-nandi-farmland',
    referenceCode: 'ME-RE-212',
    division: 'real-estate',
    divisionLabel: 'Real Estate · Bangalore Land',
    title: 'Nandi Foothills Managed Farm & Orchard Land',
    subtitle: '1.5 to 3 Acre Coconut & Mango Estate Parcels',
    locationOrScope: 'North Bangalore – Nandi Hills Belt, Bangalore Rural',
    availability: '6 Demarcated Acreage Lots',
    priceOrRate: '65,340+ sq ft · Freehold Title',
    estimateRangeInr: { minInr: 18_500_000, maxInr: 39_000_000, unitKey: 'outrightValue' },
    image: '/src/assets/images/realestate_devanahalli_nandi_farmland_1795721368113.jpg',
    imageAlt: 'Lush managed agricultural orchard farmland with coconut palms and stone boundary fence near Nandi Hills North Bangalore',
    specs: [
      { label: 'Lot Sizes', value: '1.5 Acres to 3.0 Acres Freehold' },
      { label: 'Existing Plantation', value: 'Mature Coconut Palms, Mango & Silver Oak' },
      { label: 'Water & Irrigation', value: 'Yielding Borewells & Automated Drip Network' },
      { label: 'Access & Distance', value: '18 Mins from Airport Highway & BB Road' },
    ],
    highlights: [
      'Scenic Nandi Hills backdrop with fertile red loamy soil and dry-stone fencing',
      '24/7 caretaker supervision, farm road access, and drip irrigation installed',
      'Verified RTC/Pahani, family-tree clearance, and clear agricultural sale deed',
    ],
    actionLabel: 'Schedule Farm Visit',
  },
  {
    id: 're-vista-commercial',
    referenceCode: 'ME-RE-201',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    title: 'The Crest Corporate Annex',
    subtitle: 'Grade-A Warm-Shell Commercial Floor',
    locationOrScope: 'Central Business Corridor',
    availability: 'Ready for Fit-Out',
    priceOrRate: '24,500 sq ft · Lease / Purchase',
    estimateRangeInr: { minInr: 21_000_000, maxInr: 28_500_000, unitKey: 'annualLease' },
    image: '/src/assets/images/division_realestate_1795516597239.jpg',
    imageAlt: 'Modern glass and limestone Grade-A commercial tower exterior',
    specs: [
      { label: 'Carpet Area', value: '24,500 sq ft Contiguous Floorplate' },
      { label: 'Building Grade', value: 'LEED Gold Certified · 24/7 DG Backup' },
      { label: 'Parking Allocation', value: '38 Dedicated Covered Bays' },
      { label: 'Tenure Options', value: '5+4 Year Corporate Lease or Outright Sale' },
    ],
    highlights: [
      'Column-free corner floorplate with 4.1m slab-to-slab clearance',
      'Direct private elevator lobby and executive drop-off portico',
      'Complete fire NOC, occupancy certificate, and clear title dossier',
    ],
    actionLabel: 'Schedule Site Visit',
  },
  {
    id: 're-limestone-villas',
    referenceCode: 'ME-RE-214',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    title: 'Arborstone Private Residences',
    subtitle: '4-Bedroom Architectural Courtyard Villa',
    locationOrScope: 'Westside Diplomatic Enclave',
    availability: '2 Units Remaining',
    priceOrRate: '5,800 sq ft · Private Sale',
    estimateRangeInr: { minInr: 115_000_000, maxInr: 145_000_000, unitKey: 'outrightValue' },
    image: '/src/assets/images/showcase_suv_luxury_1795516598452.jpg',
    imageAlt: 'Minimalist glass and stone luxury residence at twilight',
    specs: [
      { label: 'Built-Up Area', value: '5,800 sq ft on 7,200 sq ft Plot' },
      { label: 'Configuration', value: '4 En-Suite Bedrooms + Study + Staff Wing' },
      { label: 'Finishes', value: 'Italian Travertine, Double-Glazed Facade' },
      { label: 'Handover Status', value: 'Completed · Occupation Certificate Issued' },
    ],
    highlights: [
      'Private landscaped courtyard with automated irrigation and security',
      '3-car enclosed stone driveway with EV charging infrastructure',
      'Independent legal title audit ready for immediate registration',
    ],
    actionLabel: 'Schedule Site Visit',
  },
  {
    id: 're-logistics-park',
    referenceCode: 'ME-RE-226',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    title: 'NH-48 Industrial Logistics Hub',
    subtitle: 'High-Clearance Built-to-Suit Warehouse',
    locationOrScope: 'Expressway Freight Zone',
    availability: 'Available Q1',
    priceOrRate: '68,000 sq ft · Long-Term Lease',
    estimateRangeInr: { minInr: 22_500_000, maxInr: 29_500_000, unitKey: 'annualLease' },
    image: '/src/assets/images/hero_mahi_enterprise_1795516596064.jpg',
    imageAlt: 'Modern industrial and corporate logistics complex',
    specs: [
      { label: 'Floor Area', value: '68,000 sq ft (Divisible to 34,000 sq ft)' },
      { label: 'Clear Height', value: '12m Eave Height · FM2 Laser-Screed Floor' },
      { label: 'Loading Docks', value: '14 Hydraulic Dock Levelers' },
      { label: 'Power Load', value: '450 kVA Dedicated Transformer' },
    ],
    highlights: [
      'Zero-waterlogging elevated plinth with 18m concrete apron',
      'Adjacent mezzanine office block for 40 logistics staff',
      'Direct 4-lane access to primary regional freight corridor',
    ],
    actionLabel: 'Schedule Site Visit',
  },
  {
    id: 'pc-flagship-sedan',
    referenceCode: 'ME-PC-302',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2024 Audi A8 L Technology',
    subtitle: 'Obsidian Black · Long-Wheelbase Executive',
    locationOrScope: '11,400 km · Single Corporate Owner',
    availability: 'In Private Showroom',
    priceOrRate: 'Verified Luxury Sedan',
    estimateRangeInr: { minInr: 11_800_000, maxInr: 13_200_000, unitKey: 'unitPrice' },
    rentalEstimateInr: { minInr: 38_000, maxInr: 52_000, unitKey: 'dailyRental' },
    image: '/src/assets/images/division_cars_1795516597169.jpg',
    imageAlt: '2024 Audi A8 L dark obsidian executive sedan in gallery',
    specs: [
      { label: 'Model Year / Mileage', value: '2024 · 11,400 km Verified' },
      { label: 'Powertrain', value: '3.0L V6 TFSI Mild-Hybrid Quattro AWD' },
      { label: 'Interior Trim', value: 'Valcona Cognac Leather · Rear Executive Lounge' },
      { label: 'Warranty', value: 'Factory Warranty Valid Through 2028' },
    ],
    highlights: [
      '180-point mechanical, diagnostic, and micrometer paint check passed',
      'Authorized dealer service record with zero insurance claims',
      'Includes Bang & Olufsen 3D audio and adaptive air suspension',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-flagship-suv',
    referenceCode: 'ME-PC-309',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2024 Mercedes-Benz GLS 450 4MATIC',
    subtitle: 'Mojave Silver · 7-Seat Flagship SUV',
    locationOrScope: '8,900 km · Complete Service Dossier',
    availability: 'In Private Showroom',
    priceOrRate: 'Verified Flagship SUV',
    estimateRangeInr: { minInr: 12_400_000, maxInr: 13_800_000, unitKey: 'unitPrice' },
    rentalEstimateInr: { minInr: 46_000, maxInr: 64_000, unitKey: 'dailyRental' },
    image: '/src/assets/images/showcase_suv_luxury_1795516598452.jpg',
    imageAlt: 'Champagne silver luxury SUV parked at minimalist residence',
    specs: [
      { label: 'Model Year / Mileage', value: '2024 · 8,900 km Verified' },
      { label: 'Powertrain', value: '3.0L Inline-6 Turbo + EQ Boost AWD' },
      { label: 'Seating', value: '7-Seat Captain Configuration · Panoramic Roof' },
      { label: 'Protection', value: 'Full-Body Self-Healing PPF Applied' },
    ],
    highlights: [
      'Single private owner with factory maintenance package active',
      'AIRMATIC suspension, soft-close doors, and Burmester surround sound',
      'RTO transfer, comprehensive insurance, and enclosed delivery handled',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-executive-fleet',
    referenceCode: 'ME-PC-315',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2025 Mercedes-Benz S-Class S450',
    subtitle: 'Obsidian Metallic · Chauffeur Spec',
    locationOrScope: '4,200 km · Executive Fleet Ready',
    availability: 'Ready for Immediate Delivery',
    priceOrRate: 'Purchase or Corporate Lease',
    estimateRangeInr: { minInr: 16_500_000, maxInr: 18_400_000, unitKey: 'unitPrice' },
    rentalEstimateInr: { minInr: 480_000, maxInr: 640_000, unitKey: 'monthlyRental' },
    image: '/src/assets/images/hero_mahi_enterprise_1795516596064.jpg',
    imageAlt: 'Black Mercedes-Benz S-Class luxury sedan parked at stone portico',
    specs: [
      { label: 'Model Year / Mileage', value: '2025 · 4,200 km Verified' },
      { label: 'Powertrain', value: '3.0L Inline-6 · 9G-TRONIC 4MATIC' },
      { label: 'Rear Package', value: '43.5° Reclining Rear Seats · MBUX Tablets' },
      { label: 'Acquisition', value: 'Outright Transfer or 36-Month Corporate Lease' },
    ],
    highlights: [
      'Unblemished original paintwork verified via ultrasonic thickness gauge',
      'Available with optional vetted executive chauffeur staffing via Mahi Manpower',
      'Immediate inspection slots available at our private gallery',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-maybach-s680',
    referenceCode: 'ME-PC-321',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2025 Mercedes-Maybach S680 4MATIC',
    subtitle: 'Pearl White · V12 Executive Saloon',
    locationOrScope: '2,800 km · Diplomatic & Export Ready',
    availability: 'In Private Showroom',
    priceOrRate: 'Domestic or Export Clearance',
    estimateRangeInr: { minInr: 31_500_000, maxInr: 34_800_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_luxury_saloon_white_1795528037352.jpg',
    imageAlt: 'Pearl white Mercedes-Maybach S680 luxury saloon in private concrete gallery',
    specs: [
      { label: 'Model Year / Mileage', value: '2025 · 2,800 km Verified' },
      { label: 'Powertrain', value: '6.0L Biturbo V12 · 4MATIC AWD' },
      { label: 'Cabin Configuration', value: 'Executive Rear Suite · Champagne Chiller' },
      { label: 'Export / Registration', value: 'Pan-India Transfer or International Port Dispatch' },
    ],
    highlights: [
      '180-point diagnostic, suspension, and original factory paint verification',
      'Complete manufacturer warranty dossier and customs export paperwork ready',
      'Private gallery inspection available by appointment',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-maybach-gls600',
    referenceCode: 'ME-PC-328',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2024 Mercedes-Maybach GLS 600',
    subtitle: 'Obsidian Metallic · 4-Seat Lounge SUV',
    locationOrScope: '6,100 km · Single Corporate Owner',
    availability: 'In Private Showroom',
    priceOrRate: 'Verified Flagship SUV',
    estimateRangeInr: { minInr: 28_500_000, maxInr: 31_500_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_range_rover_estate_1795528037538.jpg',
    imageAlt: 'Dark obsidian flagship luxury SUV outside travertine and glass residence',
    specs: [
      { label: 'Model Year / Mileage', value: '2024 · 6,100 km Verified' },
      { label: 'Powertrain', value: '4.0L V8 Biturbo + 48V Mild Hybrid' },
      { label: 'Suspension', value: 'E-ACTIVE BODY CONTROL · Acoustic Glass' },
      { label: 'Service History', value: '100% Authorized Dealer Maintained' },
    ],
    highlights: [
      'Rear reclining lounge seats with folding tables and Burmester High-End 3D audio',
      'Zero accident or repaint history certified via micrometer scan',
      'Enclosed flatbed delivery across major metro hubs',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-aston-dbs',
    referenceCode: 'ME-PC-334',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2024 Aston Martin DBS Superleggera',
    subtitle: 'Satin Xenon Grey · V12 Grand Tourer',
    locationOrScope: '3,400 km · Collector Grade',
    availability: 'Sold Out · Next Allocation Sourcing',
    soldOut: true,
    priceOrRate: 'Private Treaty / Export Eligible',
    estimateRangeInr: { minInr: 38_500_000, maxInr: 43_000_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_sport_coupe_gallery_1795528037780.jpg',
    imageAlt: 'Matte charcoal exotic grand tourer coupe in architectural showroom',
    specs: [
      { label: 'Model Year / Mileage', value: '2024 · 3,400 km Verified' },
      { label: 'Powertrain', value: '5.2L Twin-Turbo V12 · 715 bhp' },
      { label: 'Exterior Finish', value: 'Factory Satin Xenon Grey + Carbon Aero' },
      { label: 'Documentation', value: 'Full Service Book & Customs Clearance Ready' },
    ],
    highlights: [
      'Bespoke Bridge of Weir leather cabin with carbon-ceramic braking system',
      'Climate-controlled showroom storage with battery tender maintenance',
      'Eligible for domestic registration or international container export',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-import-transport',
    referenceCode: 'ME-PC-340',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: 'Car Import, Enclosed Transport & Ownership Transfers',
    subtitle: 'Global Vehicle Imports · Zero-Mileage Carrier Logistics',
    locationOrScope: 'International Ports & Pan-India Metro Corridors',
    availability: 'Scheduled Weekly Dispatches',
    priceOrRate: 'Door-to-Door Transfer SLA',
    estimateRangeInr: { minInr: 185_000, maxInr: 850_000, unitKey: 'transferFee' },
    image: '/src/assets/images/car_import_transport_carrier_1795528365855.jpg',
    imageAlt: 'Luxury sedan and flagship SUV loading onto enclosed car transport carrier truck',
    specs: [
      { label: 'Import & Customs', value: 'CBU / Carnet Clearance, Homologation & Port Handling' },
      { label: 'Transport Method', value: 'Climate-Safe Enclosed Hydraulic Single & Multi-Car Carriers' },
      { label: 'Transfer Handling', value: 'Inter-State NOC, Hypothecation & RTO Registration Transfer' },
      { label: 'Transit Coverage', value: '100% Comprehensive Marine & Road Transit Insurance' },
    ],
    highlights: [
      'Zero-kilometer-added enclosed hydraulic ramp loading with GPS live tracking',
      'End-to-end customs clearance, port release, and compliance paperwork for imported cars',
      'Dedicated RTO liaison for inter-state re-registration, NOC, and corporate fleet transfers',
    ],
    actionLabel: 'Request Import / Transfer Quote',
  },
  {
    id: 'pc-two-tone-limousine',
    referenceCode: 'ME-PC-346',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: '2025 Mercedes-Maybach S680 Haute Two-Tone',
    subtitle: 'Obsidian & High-Tech Silver · Bespoke Chauffeur',
    locationOrScope: '1,900 km · Bespoke Allocation',
    availability: 'Sold Out · Restock Alert Open',
    soldOut: true,
    priceOrRate: 'Verified Ultra-Luxury Saloon',
    estimateRangeInr: { minInr: 34_500_000, maxInr: 38_000_000, unitKey: 'unitPrice' },
    rentalEstimateInr: { minInr: 115_000, maxInr: 165_000, unitKey: 'dailyRental' },
    image: '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
    imageAlt: 'Two-tone silver and black ultra-luxury flagship limousine in modern showroom',
    specs: [
      { label: 'Model Year / Mileage', value: '2025 · 1,900 km Verified' },
      { label: 'Powertrain', value: '6.0L V12 Biturbo · 4MATIC AWD' },
      { label: 'Interior Finish', value: 'Nappa Exclusive Rear Executive Suite' },
      { label: 'Transfer Option', value: 'Enclosed Carrier Delivery Across India & UAE' },
    ],
    highlights: [
      'Two-tone hand-finished paintwork inspected with zero flaws',
      'Rear calf massage, executive folding tables, and acoustic laminated glass',
      'Immediate enclosed transport transfer handled by Shahid Pasha’s desk',
    ],
    actionLabel: 'Book Private Viewing',
  },
  {
    id: 'pc-corporate-convoy',
    referenceCode: 'ME-PC-352',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    title: 'Executive Convoy & Board Fleet Package',
    subtitle: 'Matched Black Flagship Sedans & Luxury SUVs',
    locationOrScope: '3-to-8 Vehicle Corporate Allocation',
    availability: 'Ready for Immediate Deployment',
    priceOrRate: 'Fleet Acquisition or Lease',
    estimateRangeInr: { minInr: 42_000_000, maxInr: 95_000_000, unitKey: 'outrightValue' },
    rentalEstimateInr: { minInr: 720_000, maxInr: 1_450_000, unitKey: 'monthlyRental' },
    image: '/src/assets/images/car_luxury_suv_fleet_row_1795529448622.jpg',
    imageAlt: 'Three matching black luxury sedans and flagship SUV lined up at corporate headquarters',
    specs: [
      { label: 'Fleet Mix', value: 'S-Class, 7 Series & Range Rover Autobiography' },
      { label: 'Inspection Standard', value: '180-Point Mechanical & Paintwork Dossier' },
      { label: 'Chauffeur Option', value: 'Protocol-Trained Uniformed Chauffeurs Available' },
      { label: 'Logistics', value: 'Synchronized Enclosed Multi-Car Carrier Transfer' },
    ],
    highlights: [
      'Matching obsidian exterior specifications for diplomatic and executive convoys',
      'Unified corporate billing, insurance, and inter-state RTO registration',
      'Rapid nationwide mobilization via enclosed hydraulic carriers',
    ],
    actionLabel: 'Request Fleet Proposal',
  },
  {
    id: 'pc-import-range-rover',
    referenceCode: 'ME-PC-358',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars · Import Car',
    title: '2025 Land Rover Range Rover Autobiography (CBU Import)',
    subtitle: 'Santorini Black · UK / UAE Direct CBU Import Spec',
    locationOrScope: '1,400 km · Port Customs & Homologation Cleared',
    availability: 'Import Bay Ready',
    priceOrRate: 'CBU Import · Landed or Port Clearance',
    estimateRangeInr: { minInr: 34_000_000, maxInr: 39_500_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_import_land_cruiser_cbu_1795530663105.jpg',
    imageAlt: 'Pearl black imported luxury 4x4 flagship SUV inside bright inspection bay',
    specs: [
      { label: 'Import Origin', value: 'UK / Dubai CBU Spec · Right-Hand Drive' },
      { label: 'Powertrain', value: '4.4L Twin-Turbo V8 / 3.0L Ingenium AWD' },
      { label: 'Customs & Duty', value: 'Bill of Entry, Type Approval & ARAI Homologation Cleared' },
      { label: 'Delivery Method', value: 'Enclosed Carrier Transfer to Any Indian Metro' },
    ],
    highlights: [
      'Direct international import sourcing with verified port customs documentation',
      'Executive Class rear seating, Meridian Signature audio & air suspension',
      'Full registration transfer & transit insurance managed via Shahid Pasha',
    ],
    actionLabel: 'Inquire on Import Car',
  },
  {
    id: 'pc-import-amg-gt',
    referenceCode: 'ME-PC-364',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars · Import Car',
    title: '2025 Mercedes-AMG GT 63 Coupe (European Import)',
    subtitle: 'Iridium Silver · CBU Performance Grand Tourer',
    locationOrScope: '2,100 km · Customs Cleared · Collector Grade',
    availability: 'In Private Showroom',
    priceOrRate: 'Imported CBU · Private Treaty',
    estimateRangeInr: { minInr: 29_500_000, maxInr: 34_000_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_import_porsche_coupe_gallery_1795530663494.jpg',
    imageAlt: 'Metallic silver imported European luxury sports coupe inside sunlit showroom gallery',
    specs: [
      { label: 'Import Origin', value: 'Affalterbach European Spec · Direct CBU Import' },
      { label: 'Powertrain', value: '4.0L Handcrafted Biturbo V8 · 4MATIC+' },
      { label: 'Compliance', value: 'Customs Duty Paid · Factory Warranty Active' },
      { label: 'Transport', value: 'Zero-Mileage Hydraulic Flatbed Delivery Included' },
    ],
    highlights: [
      'Clean customs bill of entry and international service provenance dossier',
      'Carbon-ceramic brakes, active rear-axle steering & Nappa sport interior',
      'Available for pan-India RTO registration or UAE export handover',
    ],
    actionLabel: 'Inquire on Import Car',
  },
  {
    id: 'pc-indian-suv-q7',
    referenceCode: 'ME-PC-370',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars · Indian Car',
    title: '2025 Audi Q7 Technology & Executive SUV (Indian Spec)',
    subtitle: 'Samurai Grey · Indian Domestic Registration (BS6-2)',
    locationOrScope: '9,500 km · KA / MH / DL Pan-India Transfer Ready',
    availability: 'Ready for Immediate Delivery',
    priceOrRate: 'Indian Registration · Transfer Included',
    estimateRangeInr: { minInr: 8_600_000, maxInr: 9_800_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_indian_executive_suv_fleet_1795530667087.jpg',
    imageAlt: 'Graphite grey Indian-spec 7-seater luxury executive SUV outside modern Indian corporate office',
    specs: [
      { label: 'Market Spec', value: 'Indian Domestic Spec · BS6 Phase-2 Compliant' },
      { label: 'Powertrain', value: '3.0L V6 TFSI Quattro · 7-Seat Cabin' },
      { label: 'Registration & Tax', value: 'Lifetime State Road Tax Paid · Single Corporate Owner' },
      { label: 'Transfer Support', value: 'Pan-India Inter-State NOC & RTO Ownership Transfer' },
    ],
    highlights: [
      'Tuned for Indian highway and urban ground clearance with full spare wheel',
      '180-point mechanical inspection and authorized Indian dealer service history',
      'Same-week corporate lease or outright ownership handover',
    ],
    actionLabel: 'Inquire on Indian Car',
  },
  {
    id: 'pc-indian-vellfire-superb',
    referenceCode: 'ME-PC-376',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars · Indian Car',
    title: 'Indian Executive Fleet: Toyota Vellfire & Skoda Superb',
    subtitle: 'Bangalore KA-Registered · Hybrid Lounge & Sedan Pair',
    locationOrScope: 'Bangalore & Pan-India · Corporate & Chauffeur Ready',
    availability: 'In Showroom · Immediate Transfer',
    priceOrRate: 'Individual or Paired Fleet Transfer',
    estimateRangeInr: { minInr: 11_200_000, maxInr: 16_800_000, unitKey: 'unitPrice' },
    image: '/src/assets/images/car_indian_mpv_innova_campus_1795530691109.jpg',
    imageAlt: 'Pearl white Indian-market executive MPV and silver luxury sedan outside modern stone office in Bangalore',
    specs: [
      { label: 'Market Spec', value: 'Indian Domestic Spec · E20 / BS6-2 Compliant' },
      { label: 'Powertrain', value: '2.5L Strong Hybrid (Vellfire) & 2.0L TSI (Superb)' },
      { label: 'Registration', value: 'Karnataka (KA) Registered · Clear Insurance & PUC' },
      { label: 'Transfer SLA', value: 'Doorstep RTO Transfer & Enclosed Carrier Delivery' },
    ],
    highlights: [
      'Captain ottoman executive lounge seating ideal for Indian corporate travel',
      'Zero accident claims verified with complete Indian dealership invoices',
      'Optional protocol-trained chauffeur staffing via Mahi Manpower division',
    ],
    actionLabel: 'Inquire on Indian Car',
  },
  {
    id: 'pc-air-freight-vehicle',
    referenceCode: 'ME-PC-382',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars · Air Freight',
    title: 'Air-Freight Vehicle Import & Aviation Ramp Transfer',
    subtitle: 'Priority Main-Deck Freighter Car Transport (UAE / UK / Europe)',
    locationOrScope: 'Dubai DXB · London · Kempegowda BLR Air Cargo',
    availability: 'Express Charter & Scheduled Cargo',
    priceOrRate: 'Door-to-Tarmac Air Transfer SLA',
    estimateRangeInr: { minInr: 950_000, maxInr: 2_450_000, unitKey: 'transferFee' },
    image: '/src/assets/images/flight_luxury_car_airfreight_1795721599529.jpg',
    imageAlt: 'Luxury black flagship SUV secured on aircraft cargo pallet being loaded onto freighter jet',
    specs: [
      { label: 'Aircraft Deck', value: 'Wide-Body Main-Deck Freighter (747F / 777F)' },
      { label: 'Securing Rig', value: 'Dedicated Aviation Pallet & Soft Wheel Straps' },
      { label: 'Customs & Carnet', value: 'Priority Air Waybill, Customs & Carnet Clearance' },
      { label: 'Last-Mile Delivery', value: 'Enclosed Hydraulic Carrier from Airport Apron' },
    ],
    highlights: [
      '48–72 hour express air transport for CBU luxury cars and collector vehicles',
      'Direct airport tarmac offloading onto Mahi Group enclosed flatbed carriers',
      'Coordinated between Najmat Group LLC (Dubai) and Shahid Pasha (India Desk)',
    ],
    actionLabel: 'Request Air-Freight Quote',
  },
  {
    id: 'ex-fresh-veg-crates',
    referenceCode: 'ME-EX-401',
    division: 'exports',
    divisionLabel: 'Exports',
    title: 'Fresh Assorted Vegetables — Export Grade',
    subtitle: 'Tomatoes, Bell Peppers, Red Onions & Greens',
    locationOrScope: 'Air & Reefer Sea Freight · GCC & EU Corridors',
    availability: 'Daily Cold-Chain Dispatch',
    priceOrRate: 'FOB / CIF Container & Air Pallet',
    estimateRangeInr: { minInr: 420_000, maxInr: 1_150_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_fresh_vegetables_crates_1795528159015.jpg',
    imageAlt: 'Farm-fresh tomatoes, bell peppers, red onions, okra, and greens packed in ventilated export crates',
    specs: [
      { label: 'Produce Mix', value: 'Vine Tomatoes, Green Capsicums, Red Onions, Leafy Greens' },
      { label: 'Packaging', value: 'Ventilated Food-Grade Crates · 10 kg / 15 kg Net' },
      { label: 'Cold Chain', value: 'Pre-Cooled 4°C–8°C Controlled Atmosphere' },
      { label: 'Compliance', value: 'APEDA Registered · Phytosanitary Certified' },
    ],
    highlights: [
      'Direct farm-gate sourcing across Karnataka & India agricultural belt',
      'Automated grading, washing, and residue-tested pre-shipment inspection',
      'Rapid airport cold-storage handover via Kempegowda International Cargo',
    ],
    actionLabel: 'Request Export Quote',
  },
  {
    id: 'ex-root-produce',
    referenceCode: 'ME-EX-408',
    division: 'exports',
    divisionLabel: 'Exports',
    title: 'Root & Bulb Vegetables — Bulk Palletized',
    subtitle: 'Red Onions, Golden Potatoes, Carrots & Ginger',
    locationOrScope: '20ft / 40ft Reefer Containers · Global Ports',
    availability: 'Weekly Vessel Sailing',
    priceOrRate: 'Container Load Pricing',
    estimateRangeInr: { minInr: 850_000, maxInr: 1_950_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_root_vegetables_produce_1795528160345.jpg',
    imageAlt: 'Export-grade red onions, golden potatoes, carrots, and ginger in breathable mesh sacks on pallets',
    specs: [
      { label: 'Commodity Range', value: 'Red Onions, Table Potatoes, Fresh Carrots, Washed Ginger' },
      { label: 'Packaging', value: 'Breathable Leno Mesh Sacks · 20 kg / 25 kg' },
      { label: 'Palletization', value: 'ISPM-15 Heat-Treated Export Pallets' },
      { label: 'Lead Time', value: '72 Hours Container Stuffing & Customs Seal' },
    ],
    highlights: [
      'Low-moisture cured bulbs sorted by uniform 45mm–65mm export caliber',
      'Full customs clearance, certificate of origin, and bill of lading handling',
      'Consistent year-round volume contracts for regional wholesale importers',
    ],
    actionLabel: 'Request Export Quote',
  },
  {
    id: 'ex-green-produce',
    referenceCode: 'ME-EX-415',
    division: 'exports',
    divisionLabel: 'Exports',
    title: 'Sorted Green Produce — Cold-Chain Cartons',
    subtitle: 'Okra, French Beans, Cucumbers & Green Chilies',
    locationOrScope: 'Temperature-Controlled Air Cargo',
    availability: 'Ready for Immediate Dispatch',
    priceOrRate: 'Per-Tonnage Export Contract',
    estimateRangeInr: { minInr: 380_000, maxInr: 980_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_green_produce_sorting_1795528159646.jpg',
    imageAlt: 'Fresh green okra, French beans, cucumbers, chilies, and herbs in export cartons on sorting table',
    specs: [
      { label: 'Produce Line', value: 'Tender Okra, French Beans, G4 Green Chilies, Herbs' },
      { label: 'Carton Spec', value: '5-Ply Moisture-Resistant Corrugated Export Boxes' },
      { label: 'Shelf Stability', value: 'Hydro-Cooled Within 4 Hours of Harvest' },
      { label: 'Inspection', value: '100% Manual Trim & Quality Lot Traceability' },
    ],
    highlights: [
      'Hand-selected export grade pods free of blemishes and moisture loss',
      'Custom private-label carton printing available for wholesale buyers',
      'Seamless coordination with Kempegowda International Airport cargo terminal',
    ],
    actionLabel: 'Request Export Quote',
  },
  {
    id: 'ex-coldroom-veg-boxes',
    referenceCode: 'ME-EX-422',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    title: 'Packhouse Fresh Vegetables — Air Freight Cartons',
    subtitle: 'Green Chilies, Okra, Shallots, Coriander & Tomatoes',
    locationOrScope: 'India Packhouse · Daily GCC & EU Flights',
    availability: 'Same-Day Cold-Room Dispatch',
    priceOrRate: 'FOB / CIF Air Cargo Rate',
    estimateRangeInr: { minInr: 450_000, maxInr: 1_250_000, unitKey: 'airFreightLot' },
    image: '/src/assets/images/export_fresh_veg_coldroom_crates_1795529446683.jpg',
    imageAlt: 'Ventilated export cartons filled with green chilies, okra, purple shallots, coriander, and vine tomatoes',
    specs: [
      { label: 'Produce Line', value: 'G4 Chilies, Tender Okra, Shallots, Coriander, Tomatoes' },
      { label: 'Packhouse Standard', value: 'APEDA Certified · Food-Grade Ventilated Cartons' },
      { label: 'Pre-Cooling', value: 'Forced-Air Chilled to 5°C Prior to Palletization' },
      { label: 'Global Supplier', value: 'Direct Wholesale Supply to Dubai, Doha & Europe' },
    ],
    highlights: [
      'Harvested at dawn in Bangalore Rural and packed within 4 hours',
      'Full phytosanitary certification and customs clearance at KIAL cargo',
      'Distributed via Najmat Group LLC (Dubai) and global partner hubs',
    ],
    actionLabel: 'Request Export Quote',
  },
  {
    id: 'ex-qa-packhouse-veg',
    referenceCode: 'ME-EX-429',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    title: 'QA-Graded Vine Tomatoes, Bell Peppers & Cucumbers',
    subtitle: 'Residue-Tested Greenhouse & Farm Produce',
    locationOrScope: 'Reefer Sea & Air Cargo · Global Supplier',
    availability: 'Continuous Weekly Supply',
    priceOrRate: 'Wholesale Export Contract',
    estimateRangeInr: { minInr: 950_000, maxInr: 2_400_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_vegetable_harvest_packing_1795529447916.jpg',
    imageAlt: 'Quality inspectors sorting bright red tomatoes, green bell peppers, and cucumbers on stainless packing line',
    specs: [
      { label: 'Commodity Mix', value: 'Vine Tomatoes, Green Capsicums, English Cucumbers' },
      { label: 'Quality Control', value: '100% Manual Size Grading & Hygiene Inspection' },
      { label: 'Packaging', value: 'Stackable Returnable Crates or 5-Ply Cartons' },
      { label: 'Supply Capacity', value: 'Up to 45 Metric Tons Weekly Export Allocation' },
    ],
    highlights: [
      'Gloved stainless-steel grading line ensuring uniform blemish-free produce',
      'MRL pesticide-residue compliant for UAE, GCC, and European supermarkets',
      'Dedicated cold-chain coordination through Dubai and Indian ports',
    ],
    actionLabel: 'Request Export Quote',
  },
  {
    id: 'ex-dry-fruits-import',
    referenceCode: 'ME-IM-501',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    title: 'Dry Fruits Import — Almonds, Pistachios, Cashews & Walnuts',
    subtitle: 'Global Supplier · Bulk Wholesale & Retail Imports',
    locationOrScope: 'USA, Iran, Vietnam & Dubai Trading Hubs',
    availability: 'In Bonded Warehouse & Ready',
    priceOrRate: 'Container / Tonnage Wholesale',
    estimateRangeInr: { minInr: 1_850_000, maxInr: 6_500_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_dry_fruits_import_bulk_1795529445607.jpg',
    imageAlt: 'Whole almonds, shelled pistachios, cashews, walnuts, and golden raisins in burlap sacks and wooden crates',
    specs: [
      { label: 'Dry Fruit Range', value: 'California Almonds, Pistachios, W180/W240 Cashews, Walnuts, Raisins' },
      { label: 'Global Sourcing', value: 'Direct Global Supplier Network via Dubai (Najmat Group LLC)' },
      { label: 'Packaging', value: '25 kg / 50 kg Vacuum-Sealed Cartons & Jute Sacks' },
      { label: 'Compliance', value: 'FSSAI, Phytosanitary & Customs Import Clearance' },
    ],
    highlights: [
      'Direct origin sourcing eliminating middleman markups for bulk buyers',
      'Moisture-tested, aflatoxin-screened lots stored in temperature-controlled bays',
      'Pan-India wholesale distribution and GCC re-export capability',
    ],
    actionLabel: 'Request Dry Fruits Quote',
  },
  {
    id: 'ex-medjool-dates-global',
    referenceCode: 'ME-IM-508',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    title: 'Imported Medjool Dates, Figs & Jumbo Nuts — Global Supplier',
    subtitle: 'Premium Middle East & Mediterranean Dry Fruit Lots',
    locationOrScope: 'Dubai UAE · India Import & Global Supply',
    availability: 'Ready for Immediate Dispatch',
    priceOrRate: '15 kg Master Cartons / FCL',
    estimateRangeInr: { minInr: 1_450_000, maxInr: 4_800_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_dry_fruits_dates_grading_1795529446463.jpg',
    imageAlt: 'Sorted glossy Medjool dates, jumbo cashews, dried figs, and green pistachios next to wholesale cartons',
    specs: [
      { label: 'Product Selection', value: 'Jumbo Medjool Dates, Turkish Dried Figs, Green Pistachios, Cashews' },
      { label: 'Dubai Hub', value: 'Handled via Najmat Group LLC, Deira, Dubai UAE' },
      { label: 'Carton Weight', value: '5 kg / 10 kg / 15 kg Export-Import Master Cartons' },
      { label: 'Supply Scope', value: 'Global Supplier for Supermarkets, Distributors & Gifting' },
    ],
    highlights: [
      'Hand-sorted jumbo caliber dates and whole-kernel tree nuts with full batch traceability',
      'Seamless air and sea import clearance between Dubai UAE and Indian ports',
      'Custom private-label bulk packaging available for institutional buyers',
    ],
    actionLabel: 'Request Global Supply Quote',
  },
  {
    id: 'ex-fruits-mangoes-pomegranates',
    referenceCode: 'ME-EX-435',
    division: 'exports',
    divisionLabel: 'Exports & Imports · Fruits',
    title: 'Export-Quality Alphonso Mangoes & Bhagwa Pomegranates',
    subtitle: 'Foam-Netted Air Freight Trays · Global Supplier',
    locationOrScope: 'GCC, UK, Europe & Air Cargo Hubs',
    availability: 'Seasonal & Year-Round Packhouse',
    priceOrRate: '3.5 kg / 5 kg Export Fruit Cartons',
    estimateRangeInr: { minInr: 520_000, maxInr: 1_650_000, unitKey: 'airFreightLot' },
    image: '/src/assets/images/export_fruits_mangoes_pomegranates_1795530665166.jpg',
    imageAlt: 'Golden Alphonso mangoes and ruby red pomegranates cushioned in white foam nets inside export cartons',
    specs: [
      { label: 'Fruit Varieties', value: 'GI Alphonso & Kesar Mangoes · Ruby Bhagwa Pomegranates' },
      { label: 'Packing Standard', value: 'Individual Foam-Net Cushioning · 5-Ply Ventilated Cartons' },
      { label: 'Treatment', value: 'Hot-Water / Vapor Heat Treated · Residue Tested' },
      { label: 'Certification', value: 'APEDA, GlobalGAP & Phytosanitary Export Cleared' },
    ],
    highlights: [
      'Hand-picked Grade-A+ export fruit uniform in brix sweetness and color',
      'Direct cold-chain air dispatch from Bangalore & Mumbai to Dubai UAE & EU',
      'Distributed internationally in coordination with Najmat Group LLC (Dubai)',
    ],
    actionLabel: 'Request Fruit Export Quote',
  },
  {
    id: 'ex-fruits-grapes-bananas',
    referenceCode: 'ME-EX-442',
    division: 'exports',
    divisionLabel: 'Exports & Imports · Fruits',
    title: 'Export-Quality Seedless Grapes, Cavendish Bananas & Pineapples',
    subtitle: 'Pre-Cooled Reefer Cartons · Global Fruit Supply',
    locationOrScope: '20ft / 40ft Controlled Reefer Containers & Air',
    availability: 'Weekly Export Allocation',
    priceOrRate: 'FOB / CIF Per-Carton & Container',
    estimateRangeInr: { minInr: 780_000, maxInr: 2_100_000, unitKey: 'exportLot' },
    image: '/src/assets/images/export_fruits_grapes_bananas_crates_1795530665610.jpg',
    imageAlt: 'Fresh green seedless grapes, golden Cavendish bananas, and pineapples in perforated export cartons',
    specs: [
      { label: 'Fruit Selection', value: 'Thompson Seedless Grapes, G9 Cavendish Bananas, Queen Pineapples' },
      { label: 'Carton Spec', value: 'Perforated Telescopic Cartons · 5 kg / 13 kg Net' },
      { label: 'Cold Chain', value: '2°C (Grapes) & 13°C (Bananas) Dedicated Reefer Settings' },
      { label: 'Global Supply', value: 'Direct Wholesale Supply to GCC, Europe & Regional Ports' },
    ],
    highlights: [
      'Crisp, high-brix seedless grape clusters packed in breathable food-grade liners',
      'Ethylene-controlled reefer container monitoring from packhouse to destination port',
      'Consistent weekly export tonnage backed by verified Indian orchard contracts',
    ],
    actionLabel: 'Request Fruit Export Quote',
  },
  {
    id: 'ex-air-cargo-flight',
    referenceCode: 'ME-EX-450',
    division: 'exports',
    divisionLabel: 'Exports & Imports · Air Freight',
    title: 'Daily Air Cargo Freighter — Cold-Chain Produce & Dry Fruits',
    subtitle: 'Wide-Body ULD Aviation Containers · 4°C–8°C Controlled',
    locationOrScope: 'Kempegowda BLR -> Dubai DXB · Doha · London · Europe',
    availability: 'Daily Scheduled Cargo Flights',
    priceOrRate: 'ULD Container & Per-Kg Air Freight',
    estimateRangeInr: { minInr: 650_000, maxInr: 1_850_000, unitKey: 'airFreightLot' },
    image: '/src/assets/images/flight_cargo_widebody_freighter_1795721598776.jpg',
    imageAlt: 'Wide-body cargo freighter airplane loading ULD cargo containers on airport apron at golden hour',
    specs: [
      { label: 'Air Cargo Units', value: 'Refrigerated RKN / AKE Aviation ULD Containers' },
      { label: 'Transit Speed', value: 'Sub-18 Hour Farm-to-Dubai Cold-Chain Arrival' },
      { label: 'Cargo Commodities', value: 'Fresh Vegetables, Mangoes, Pomegranates & Dry Fruits' },
      { label: 'Clearance', value: 'Phytosanitary, APEDA & Priority Air Customs Handled' },
    ],
    highlights: [
      'Direct cold-room transfer from India packhouse to Kempegowda Air Cargo',
      'Temperature-logged ULD containers maintaining 4°C–8°C throughout flight',
      'Same-day wholesale distribution via Najmat Group LLC in Dubai, UAE',
    ],
    actionLabel: 'Book Air Cargo Space',
  },
];

export interface FlightTransportItem {
  id: string;
  title: string;
  corridor: string;
  description: string;
  image: string;
  imageAlt: string;
  inquiryTarget: 'premium-cars' | 'exports';
  actionLabel: string;
}

export const FLIGHT_TRANSPORT_GALLERY: FlightTransportItem[] = [
  {
    id: 'ft-widebody-freighter',
    title: 'Wide-Body Air Cargo Freighters',
    corridor: 'BLR · BOM -> DXB · DOH · EU',
    description:
      'Main-deck wide-body freighter capacity with hydraulic ULD loading for priority export pallets and international cargo.',
    image: '/src/assets/images/flight_cargo_widebody_freighter_1795721598776.jpg',
    imageAlt: 'Wide-body commercial cargo freighter loading silver aviation ULD containers on airport apron',
    inquiryTarget: 'exports',
    actionLabel: 'Book Freighter Cargo',
  },
  {
    id: 'ft-car-airfreight',
    title: 'Luxury Car Air-Freight Charters',
    corridor: 'Dubai DXB · UK · Europe -> India',
    description:
      'Dedicated aviation palletization and nose/main-deck loading for urgent CBU luxury cars and collector vehicles.',
    image: '/src/assets/images/flight_luxury_car_airfreight_1795721599529.jpg',
    imageAlt: 'Black flagship luxury SUV secured on aircraft pallet entering freighter cargo bay',
    inquiryTarget: 'premium-cars',
    actionLabel: 'Request Car Air Transfer',
  },
  {
    id: 'ft-coldchain-uld',
    title: 'Cold-Chain Refrigerated ULD Flights',
    corridor: 'India Packhouse -> GCC & EU',
    description:
      'Active RKN/AKH temperature-controlled aviation containers keeping fresh vegetables, mangoes, and dry fruits crisp.',
    image: '/src/assets/images/flight_coldchain_produce_loading_1795721600822.jpg',
    imageAlt: 'Refrigerated aviation ULD cargo containers and fresh produce pallets beside parked freighter jet',
    inquiryTarget: 'exports',
    actionLabel: 'Request Cold-Chain Air Quote',
  },
  {
    id: 'ft-executive-ramp',
    title: 'Executive Ramp & Ground Transfers',
    corridor: 'Private Aviation & VIP Fleet Sync',
    description:
      'Coordinated tarmac-to-residence luxury SUV transfers and chartered air-cargo logistics across India and UAE.',
    image: '/src/assets/images/flight_charter_aviation_ramp_1795721600444.jpg',
    imageAlt: 'Long-range business jet and cargo freighter on executive aviation ramp with black luxury SUV transfer',
    inquiryTarget: 'premium-cars',
    actionLabel: 'Schedule VIP Transfer',
  },
];

export interface VideoReel {
  id: string;
  category: 'Premium Cars' | 'Manpower' | 'Exports';
  title: string;
  duration: string;
  description: string;
  videoSrc: string;
  posterSrc: string;
  inquiryTarget: 'premium-cars' | 'manpower' | 'exports';
  actionLabel: string;
  galleryTitle?: string;
  galleryImages?: { src: string; alt: string; label: string }[];
}

export const OPERATION_VIDEOS: VideoReel[] = [
  {
    id: 'reel-cars',
    category: 'Premium Cars',
    title: 'Private Showroom & Flagship Luxury Fleet',
    duration: '0:13',
    description:
      'Tour our inspected ultra-luxury saloons, flagship V8/V12 SUVs, and collector grand tourers prepared for immediate handover.',
    videoSrc: '/videos/cars_reel.mp4',
    posterSrc: '/src/assets/images/car_luxury_saloon_white_1795528037352.jpg',
    inquiryTarget: 'premium-cars',
    actionLabel: 'Inquire on Fleet',
    galleryTitle: 'Featured Luxury Fleet',
    galleryImages: [
      {
        src: '/src/assets/images/car_luxury_saloon_white_1795528037352.jpg',
        alt: 'Pearl white Mercedes-Maybach S680 luxury saloon',
        label: 'Maybach S680',
      },
      {
        src: '/src/assets/images/car_range_rover_estate_1795528037538.jpg',
        alt: 'Obsidian flagship executive luxury SUV',
        label: 'Maybach GLS 600',
      },
      {
        src: '/src/assets/images/car_sport_coupe_gallery_1795528037780.jpg',
        alt: 'Satin charcoal Aston Martin DBS grand tourer',
        label: 'Aston Martin DBS',
      },
    ],
  },
  {
    id: 'reel-cars-transport',
    category: 'Premium Cars',
    title: 'Car Imports, Enclosed Carrier & Ownership Transfers',
    duration: '0:13',
    description:
      'See our hydraulic enclosed multi-car carriers, international customs release, and zero-kilometer doorstep vehicle transfer operations.',
    videoSrc: '/videos/cars_import_transport_reel.mp4',
    posterSrc: '/src/assets/images/car_import_transport_carrier_1795528365855.jpg',
    inquiryTarget: 'premium-cars',
    actionLabel: 'Request Import / Transfer',
    galleryTitle: 'Import & Transport Operations',
    galleryImages: [
      {
        src: '/src/assets/images/flight_luxury_car_airfreight_1795721599529.jpg',
        alt: 'Luxury flagship SUV secured on aircraft pallet loading onto cargo freighter flight',
        label: 'Air-Freight Import',
      },
      {
        src: '/src/assets/images/car_import_transport_carrier_1795528365855.jpg',
        alt: 'Luxury vehicles loading onto enclosed transport carrier',
        label: 'Enclosed Carrier',
      },
      {
        src: '/src/assets/images/flight_charter_aviation_ramp_1795721600444.jpg',
        alt: 'Executive jet and freighter ramp with black luxury SUV ground transfer',
        label: 'Aviation Ramp',
      },
    ],
  },
  {
    id: 'reel-cars-fleet',
    category: 'Premium Cars',
    title: 'Two-Tone Maybach & Corporate Convoy Fleet',
    duration: '0:13',
    description:
      'Explore bespoke two-tone flagship limousines and matched black executive SUV convoys ready for corporate or diplomatic delivery.',
    videoSrc: '/videos/cars_executive_fleet_reel.mp4',
    posterSrc: '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
    inquiryTarget: 'premium-cars',
    actionLabel: 'Inquire on Convoy Fleet',
    galleryTitle: 'Bespoke & Convoy Vehicles',
    galleryImages: [
      {
        src: '/src/assets/images/car_rolls_royce_ghost_showroom_1795529445153.jpg',
        alt: 'Two-tone silver and black Maybach limousine in private showroom',
        label: 'Maybach Two-Tone',
      },
      {
        src: '/src/assets/images/car_luxury_suv_fleet_row_1795529448622.jpg',
        alt: 'Matched black executive sedans and flagship SUV lineup',
        label: 'Executive Convoy',
      },
      {
        src: '/src/assets/images/car_luxury_saloon_white_1795528037352.jpg',
        alt: 'Pearl white flagship luxury saloon',
        label: 'Pearl S680',
      },
    ],
  },
  {
    id: 'reel-cars-global-delivery',
    category: 'Premium Cars',
    title: 'Collector Coupes, SUVs & Global Port Handover',
    duration: '0:13',
    description:
      'From V12 grand tourers and Range Rover estates to international import customs clearance and enclosed carrier delivery.',
    videoSrc: '/videos/cars_global_import_delivery_reel.mp4',
    posterSrc: '/src/assets/images/car_sport_coupe_gallery_1795528037780.jpg',
    inquiryTarget: 'premium-cars',
    actionLabel: 'Book Vehicle Viewing',
    galleryTitle: 'Import & Indian Executive Fleet',
    galleryImages: [
      {
        src: '/src/assets/images/car_import_land_cruiser_cbu_1795530663105.jpg',
        alt: 'Imported Range Rover Autobiography in inspection bay',
        label: 'CBU Import SUV',
      },
      {
        src: '/src/assets/images/car_import_porsche_coupe_gallery_1795530663494.jpg',
        alt: 'European CBU imported Mercedes-AMG GT coupe in showroom',
        label: 'European Import',
      },
      {
        src: '/src/assets/images/car_indian_executive_suv_fleet_1795530667087.jpg',
        alt: 'Indian domestic spec Audi Q7 executive SUV outside corporate office',
        label: 'Indian Spec SUV',
      },
    ],
  },
  {
    id: 'reel-exports',
    category: 'Exports',
    title: 'Fresh Fruits, Vegetables & Cold-Chain Export Sorting',
    duration: '0:13',
    description:
      'Farm-gate grading, hydro-cooling, and export packing of Alphonso mangoes, pomegranates, seedless grapes, bananas, and fresh vegetables.',
    videoSrc: '/videos/exports_reel.mp4',
    posterSrc: '/src/assets/images/export_fruits_mangoes_pomegranates_1795530665166.jpg',
    inquiryTarget: 'exports',
    actionLabel: 'Request Export Quote',
    galleryTitle: 'Export Fruits & Vegetable Lots',
    galleryImages: [
      {
        src: '/src/assets/images/export_fresh_veg_coldroom_crates_1795529446683.jpg',
        alt: 'Green chilies, okra, shallots, coriander, and tomatoes in export cartons',
        label: 'Packhouse Cartons',
      },
      {
        src: '/src/assets/images/export_fruits_mangoes_pomegranates_1795530665166.jpg',
        alt: 'Export-quality Alphonso mangoes and Bhagwa pomegranates in cushioned trays',
        label: 'Export Fruits',
      },
      {
        src: '/src/assets/images/export_fruits_grapes_bananas_crates_1795530665610.jpg',
        alt: 'Fresh seedless grapes, Cavendish bananas, and pineapples in export cartons',
        label: 'Grapes & Bananas',
      },
    ],
  },
  {
    id: 'reel-exports-dry-fruits',
    category: 'Exports',
    title: 'Dry Fruits Import & Global Supplier Operations',
    duration: '0:13',
    description:
      'Global sourcing and bulk import of California almonds, pistachios, cashews, walnuts, Medjool dates, and dried figs via India & Dubai.',
    videoSrc: '/videos/exports_dry_fruits_import_reel.mp4',
    posterSrc: '/src/assets/images/export_dry_fruits_import_bulk_1795529445607.jpg',
    inquiryTarget: 'exports',
    actionLabel: 'Request Global Supply Quote',
    galleryTitle: 'Dry Fruits Import & Global Trade',
    galleryImages: [
      {
        src: '/src/assets/images/export_dry_fruits_import_bulk_1795529445607.jpg',
        alt: 'Imported almonds, pistachios, cashews, walnuts, and raisins in bulk sacks',
        label: 'Bulk Nuts & Raisins',
      },
      {
        src: '/src/assets/images/export_dry_fruits_dates_grading_1795529446463.jpg',
        alt: 'Medjool dates, jumbo cashews, figs, and pistachios on grading trays',
        label: 'Dates & Figs',
      },
      {
        src: '/src/assets/images/export_root_vegetables_produce_1795528160345.jpg',
        alt: 'Palletized root crops and export produce sacks',
        label: 'Global Pallets',
      },
    ],
  },
  {
    id: 'reel-exports-cargo',
    category: 'Exports',
    title: 'Port Container Terminals & Global Cargo Logistics',
    duration: '0:13',
    description:
      'Reefer container stuffing, ISPM-15 palletization, customs clearance, and international sea & air cargo dispatch in action.',
    videoSrc: '/videos/exports_cargo_logistics_reel.mp4',
    posterSrc: '/src/assets/images/exports_logistics_terminal_1795528038226.jpg',
    inquiryTarget: 'exports',
    actionLabel: 'Book Export Shipment',
    galleryTitle: 'Port & Freight Infrastructure',
    galleryImages: [
      {
        src: '/src/assets/images/flight_cargo_widebody_freighter_1795721598776.jpg',
        alt: 'Wide-body air cargo freighter loading aviation ULD containers',
        label: 'Air Cargo Flight',
      },
      {
        src: '/src/assets/images/flight_coldchain_produce_loading_1795721600822.jpg',
        alt: 'Temperature-controlled aviation ULD containers beside cargo jet',
        label: 'Cold-Chain ULD',
      },
      {
        src: '/src/assets/images/exports_logistics_terminal_1795528038226.jpg',
        alt: 'Container port cranes and international cargo staging terminal',
        label: 'Port Terminal',
      },
    ],
  },
  {
    id: 'reel-manpower',
    category: 'Manpower',
    title: 'Industrial Labor & Civil Site Mobilization',
    duration: '0:13',
    description:
      'Watch our trade-tested construction workers, factory line operators, and warehouse logistics teams in active industrial deployment.',
    videoSrc: '/videos/manpower_reel.mp4',
    posterSrc: '/src/assets/images/manpower_labor_construction_crew_1795528240249.jpg',
    inquiryTarget: 'manpower',
    actionLabel: 'Request Labor Crew',
    galleryTitle: 'Industrial Labor & Workforce Teams',
    galleryImages: [
      {
        src: '/src/assets/images/manpower_labor_construction_crew_1795528240249.jpg',
        alt: 'Industrial steel and civil construction labor crew',
        label: 'Civil & Steel Labor',
      },
      {
        src: '/src/assets/images/manpower_factory_workers_line_1795528240508.jpg',
        alt: 'Factory production line and CNC machine operators',
        label: 'Factory Operators',
      },
      {
        src: '/src/assets/images/manpower_warehouse_labor_team_1795528240380.jpg',
        alt: 'Warehouse forklift and logistics labor team',
        label: 'Warehouse Crew',
      },
    ],
  },
  {
    id: 'reel-manpower-commissioning',
    category: 'Manpower',
    title: 'MEP Commissioning, Engineering & Plant Operations',
    duration: '0:13',
    description:
      'Certified electrical engineers, HVAC commissioning crews, and uniformed site supervisors executing compliant turnkey plant operations.',
    videoSrc: '/videos/manpower_technical_commissioning_reel.mp4',
    posterSrc: '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
    inquiryTarget: 'manpower',
    actionLabel: 'Request Technical Team',
    galleryTitle: 'Technical & Supervisory Units',
    galleryImages: [
      {
        src: '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
        alt: 'Electrical and mechanical commissioning crew in safety gear',
        label: 'MEP Commissioning',
      },
      {
        src: '/src/assets/images/division_manpower_1795516596577.jpg',
        alt: 'Site engineering supervisors reviewing blueprints',
        label: 'Site Supervision',
      },
      {
        src: '/src/assets/images/manpower_warehouse_labor_team_1795528240380.jpg',
        alt: 'Logistics and material handling crew on warehouse floor',
        label: 'Shift Operations',
      },
    ],
  },
];

export interface TrackRecordStat {
  id: string;
  target: number;
  prefix?: string;
  suffix?: string;
  label: string;
  detail: string;
}

export const TRACK_RECORD_SUMMARY_STATS: TrackRecordStat[] = [
  {
    id: 'years-legacy',
    target: 20,
    suffix: '+ Years',
    label: 'Combined Group Experience',
    detail: 'Leadership execution across India & Dubai (UAE) corridors',
  },
  {
    id: 'total-projects',
    target: 240,
    suffix: '+',
    label: 'Total Projects Delivered',
    detail: 'Completed manpower mobilizations, land closures, fleet & export contracts',
  },
  {
    id: 'active-workforce',
    target: 1850,
    suffix: '+',
    label: 'Specialists Deployed',
    detail: 'Trade-tested MEP engineers, facility staff & logistics operators',
  },
  {
    id: 'land-property-area',
    target: 420000,
    suffix: ' sq ft',
    label: 'Managed Property & Land',
    detail: 'North Bangalore land parcels, Grade-A corporate floors & warehouses',
  },
];

export const TRACK_RECORD_STUDIES: CaseStudy[] = [
  {
    id: 'cs-manpower',
    divisionLabel: 'Manpower Solutions',
    title: 'Multi-Site Technical Workforce Mobilization for Infrastructure Expansion',
    metricValue: '180',
    metricUnit: 'Certified Specialists Deployed',
    timeframe: 'Completed in 19 Days',
    beforeState:
      'Client faced a 6-week delay across three commercial fit-out sites due to fragmented subcontractors and missing safety certifications.',
    intervention:
      'Mahi Enterprises conducted trade testing, consolidated statutory payroll, and mobilized 180 MEP engineers, electricians, and safety leads under unified shift supervision.',
    outcome:
      'Achieved 99.1% daily shift attendance and zero lost-time safety incidents over the 14-month contract term.',
    quote:
      'Consolidating our site staffing under Mahi Enterprises cut onboarding delays in half and removed statutory compliance friction from our project managers.',
    authorName: 'Rajeshwari Deshmukh',
    authorRole: 'VP of Infrastructure Projects',
    authorOrg: 'Vardhan Buildcon Ltd.',
  },
  {
    id: 'cs-realestate',
    divisionLabel: 'Real Estate Advisory',
    title: 'Corporate Headquarters Consolidation & Grade-A Lease Structuring',
    metricValue: '36,500',
    metricUnit: 'sq ft Leased & Handed Over',
    timeframe: 'Closed in 42 Days',
    beforeState:
      'A growing financial advisory firm operated across four scattered offices with rising facility costs and expiring leases.',
    intervention:
      'We identified a single column-free warm-shell floorplate, completed title and fire-NOC diligence, and negotiated a 9-year lock-in with rent-free fit-out terms.',
    outcome:
      'Reduced per-seat occupancy cost by 18% and delivered keys 3 weeks ahead of the client’s operational relocation deadline.',
    quote:
      'Every title document, floor load specification, and lease clause was verified before we stepped onto the floor. There were zero surprises at registration.',
    authorName: 'Vikramaditya Nair',
    authorRole: 'Chief Operating Officer',
    authorOrg: 'Crescent Capital Partners',
  },
  {
    id: 'cs-cars',
    divisionLabel: 'Premium Cars',
    title: 'Board-Level Executive Fleet Procurement & Lifecycle Handover',
    metricValue: '7',
    metricUnit: 'Flagship Vehicles Delivered',
    timeframe: 'Sourced & Registered in 21 Days',
    beforeState:
      'New dealership waitlists exceeded 5 months for matching obsidian executive sedans and flagship SUVs required for visiting directors.',
    intervention:
      'Sourced seven single-owner 2024–2025 vehicles under 12,000 km, executed 180-point mechanical and paint inspections, and processed unified corporate registration.',
    outcome:
      'Saved 22% against new-list replacement pricing while preserving full manufacturer warranties through 2028.',
    quote:
      'The inspection dossiers were more thorough than manufacturer pre-owned checks, and all seven vehicles arrived registered and road-ready on schedule.',
    authorName: 'Ananya Kulkarni',
    authorRole: 'Director of Corporate Administration',
    authorOrg: 'Kestrel Mobility Group',
  },
];

export interface ServiceReview {
  id: string;
  reviewNumber: string;
  division: DivisionId;
  divisionLabel: string;
  serviceTitle: string;
  rating: 5;
  reviewerName: string;
  reviewerRole: string;
  organization: string;
  location: string;
  dateLabel: string;
  comment: string;
}

export const SERVICE_REVIEWS: ServiceReview[] = [
  {
    id: 'rev-01',
    reviewNumber: '01',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'UK Air-Cargo Fresh Produce & Perishable Exports',
    rating: 5,
    reviewerName: 'Oliver Bennett',
    reviewerRole: 'Head of Exotic & Tropical Procurement',
    organization: 'Thames Fresh Produce Importers Ltd.',
    location: 'London, UK',
    dateLabel: 'November 2026',
    comment:
      'Mohammed Imran runs one of the most reliable Indian export desks supplying London Heathrow cargo terminals. Our weekly shipments of baby okra, G4 green chilies, curry leaves, and mangoes clear UK IPAFFS inspection smoothly, arriving at New Spitalfields at a steady 5°C with crisp shelf life.',
  },
  {
    id: 'rev-02',
    reviewNumber: '02',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'BLR–DXB Cold-Chain Air Freight & Reefer Exports',
    rating: 5,
    reviewerName: 'Khalid Al Suwaidi',
    reviewerRole: 'Procurement Director',
    organization: 'Emirates Al Aweer Fresh Trading LLC',
    location: 'Dubai, UAE',
    dateLabel: 'November 2026',
    comment:
      'Working directly with Mohammed Imran and the Dubai desk at Najmat Group LLC transformed our Al Aweer wholesale sourcing. Daily wide-body air ULD crates and 40ft Jebel Ali reefers arrive on the hour with exact 45–65mm calibration, full APEDA phytosanitary dossiers, and zero Dubai Municipality holds.',
  },
  {
    id: 'rev-03',
    reviewNumber: '03',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Export-Grade Pomegranates, Grapes & Bulk Dry Fruits',
    rating: 5,
    reviewerName: 'Priya Patel-Kerr',
    reviewerRole: 'Senior Buying Manager',
    organization: 'Kensington Gourmet & Wholefoods Group',
    location: 'London, UK',
    dateLabel: 'October 2026',
    comment:
      'Mohammed Imran takes personal ownership of every UK consignment—from MRL pesticide lab reports on Bhagwa pomegranates and seedless grapes to humidity-sealed bulk pistachios and saffron containers routed via London Gateway. His transparent landed pricing and rapid paperwork save our import team days on every dispatch.',
  },
  {
    id: 'rev-04',
    reviewNumber: '04',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Turnkey GCC Perishable & Bulk Commodity Exports',
    rating: 5,
    reviewerName: 'Hassan Al Falasi',
    reviewerRole: 'Managing Partner',
    organization: 'Crescent Horizon Cold Chain LLC',
    location: 'Dubai, UAE',
    dateLabel: 'October 2026',
    comment:
      'Peak-season exports into Dubai fail when exporters miss cold-storage pre-cooling or flight cutoffs. Mohammed Imran oversees farm-gate hydro-cooling, ISPM-15 palletization, and priority air uplift personally—delivering consistent export-grade quality across every container we book with Mahi Group.',
  },
  {
    id: 'rev-05',
    reviewNumber: '05',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Fresh Vegetable Air Cargo Exports',
    rating: 5,
    reviewerName: 'Tariq Al Mansoori',
    reviewerRole: 'Head of Produce Procurement',
    organization: 'Al Rawabi Fresh Foods LLC',
    location: 'Dubai, UAE',
    dateLabel: 'October 2026',
    comment:
      'Mahi Exports delivers pre-cooled vine tomatoes, okra, and G4 green chilies into Dubai within 18 hours of harvest. Every crate arrives at 5°C with zero bruising and complete phytosanitary clearance.',
  },
  {
    id: 'rev-06',
    reviewNumber: '06',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Bulk Dry Fruits Import & Wholesale',
    rating: 5,
    reviewerName: 'Harishankar Shetty',
    reviewerRole: 'Managing Partner',
    organization: 'Dakshin Gourmet Traders',
    location: 'Bengaluru, India',
    dateLabel: 'October 2026',
    comment:
      'Sourcing California almonds, Iranian pistachios, and Medjool dates through Mahi Enterprises and Najmat Group LLC gave us consistent grading, clean moisture reports, and reliable landed pricing.',
  },
  {
    id: 'rev-07',
    reviewNumber: '07',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Export-Quality Mangoes & Pomegranates',
    rating: 5,
    reviewerName: 'Nadia Haddad',
    reviewerRole: 'Import Category Manager',
    organization: 'Gulf Harvest Supermarkets',
    location: 'Doha, Qatar',
    dateLabel: 'September 2026',
    comment:
      'Their Alphonso mangoes and Bhagwa pomegranates pass our retail Brix and MRL checks on every pallet. Cushioned export cartons keep the fruit immaculate through air transit.',
  },
  {
    id: 'rev-08',
    reviewNumber: '08',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Reefer Container Root Vegetables',
    rating: 5,
    reviewerName: 'Suresh Menon',
    reviewerRole: 'Operations Director',
    organization: 'Horizon Maritime Provisioning',
    location: 'Muscat, Oman',
    dateLabel: 'August 2026',
    comment:
      'Forty-foot reefer containers of red onions, potatoes, and washed ginger arrive with uniform 45–65mm calibration and ISPM-15 heat-treated pallets. Documentation is always spotless.',
  },
  {
    id: 'rev-09',
    reviewNumber: '09',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    serviceTitle: 'Seedless Grapes & Cavendish Bananas',
    rating: 5,
    reviewerName: 'Lukas Lindqvist',
    reviewerRole: 'Fresh Produce Buyer',
    organization: 'Nordic Fresh Imports AB',
    location: 'Rotterdam / GCC Hub',
    dateLabel: 'July 2026',
    comment:
      'Mohammed Imran’s exports desk coordinates GlobalG.A.P. traceability and cold-chain telemetry seamlessly. Consistent shelf life has made Mahi Exports one of our most dependable global suppliers.',
  },
  {
    id: 'rev-10',
    reviewNumber: '10',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    serviceTitle: 'CBU Import Range Rover & Customs',
    rating: 5,
    reviewerName: 'Raghavendra Rao',
    reviewerRole: 'Chairman',
    organization: 'Vayu Infra Holdings',
    location: 'Bengaluru, India',
    dateLabel: 'October 2026',
    comment:
      'Shahid Pasha handled our UK-spec Range Rover Autobiography import from port customs clearance to enclosed flatbed doorstep delivery without a single delay or hidden charge.',
  },
  {
    id: 'rev-11',
    reviewNumber: '11',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    serviceTitle: 'Indian-Spec Executive SUV & RTO Transfer',
    rating: 5,
    reviewerName: 'Meera Krishnan',
    reviewerRole: 'VP Corporate Affairs',
    organization: 'Astrazen Industrial Systems',
    location: 'Hyderabad, India',
    dateLabel: 'September 2026',
    comment:
      'We acquired a single-owner Audi Q7 and Toyota Vellfire for our board office. Their 180-point inspection dossier and inter-state KA-to-TS RTO ownership transfer were executed in five working days.',
  },
  {
    id: 'rev-12',
    reviewNumber: '12',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    serviceTitle: 'Enclosed Hydraulic Carrier Transfer',
    rating: 5,
    reviewerName: 'Faisal Al Qasimi',
    reviewerRole: 'Private Collector',
    organization: 'Al Qasimi Family Office',
    location: 'Dubai, UAE',
    dateLabel: 'September 2026',
    comment:
      'Booked enclosed carrier transport for two flagship saloons. Hydraulic ramp loading, live GPS updates, and zero extra kilometers on the odometer—true concierge-grade handling.',
  },
  {
    id: 'rev-13',
    reviewNumber: '13',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    serviceTitle: 'Mercedes-Maybach S680 Acquisition',
    rating: 5,
    reviewerName: 'Devendra Singhania',
    reviewerRole: 'Managing Director',
    organization: 'Aravalli Textiles Ltd.',
    location: 'Mumbai, India',
    dateLabel: 'August 2026',
    comment:
      'Ultrasonic paint thickness readings, full authorized Mercedes service logs, and seamless showroom viewing. Mahi Group’s Premium Cars desk delivers unmatched transparency.',
  },
  {
    id: 'rev-14',
    reviewNumber: '14',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    serviceTitle: 'European Import AMG GT Coupe',
    rating: 5,
    reviewerName: 'Karthikeya Reddy',
    reviewerRole: 'Founder',
    organization: 'Deccan Precision Ventures',
    location: 'Chennai, India',
    dateLabel: 'July 2026',
    comment:
      'From bill-of-entry verification to insured enclosed delivery, Shahid Pasha and the Dubai team managed every customs and compliance step cleanly. The car arrived in pristine collector condition.',
  },
  {
    id: 'rev-15',
    reviewNumber: '15',
    division: 'manpower',
    divisionLabel: 'Manpower',
    serviceTitle: 'MEP & HVAC Commissioning Crew',
    rating: 5,
    reviewerName: 'Prakash Kulkarni',
    reviewerRole: 'VP Plant Engineering',
    organization: 'Surya BioPharma Pvt. Ltd.',
    location: 'Bengaluru, India',
    dateLabel: 'October 2026',
    comment:
      'Mahi Enterprises mobilized 24 trade-tested HVAC and high-voltage technicians in 10 days. Every worker arrived with verified safety credentials, full PPE, and clean statutory PF/ESIC records.',
  },
  {
    id: 'rev-16',
    reviewNumber: '16',
    division: 'manpower',
    divisionLabel: 'Manpower',
    serviceTitle: '3PL Warehouse & Forklift Operators',
    rating: 5,
    reviewerName: 'Sameer Deshpande',
    reviewerRole: 'Regional Supply Chain Head',
    organization: 'SwiftGate Logistics 3PL',
    location: 'Pune, India',
    dateLabel: 'September 2026',
    comment:
      'Their 40-member licensed reach-truck and dispatch crew lifted our shift throughput immediately. Attendance adherence has stayed above 99% for eleven straight months.',
  },
  {
    id: 'rev-17',
    reviewNumber: '17',
    division: 'manpower',
    divisionLabel: 'Manpower',
    serviceTitle: 'MEPC Contracts & Technical Staffing',
    rating: 5,
    reviewerName: 'Imtiaz Siddiqui',
    reviewerRole: 'Projects Director',
    organization: 'Al Noor MEP Contracting',
    location: 'Dubai, UAE',
    dateLabel: 'August 2026',
    comment:
      'Coordinating directly with Mohammed Noor Ul Haq at Najmat Group LLC in Deira simplified our site staffing. Trade-tested electricians and supervisors integrated smoothly with our project schedule.',
  },
  {
    id: 'rev-18',
    reviewNumber: '18',
    division: 'manpower',
    divisionLabel: 'Manpower',
    serviceTitle: 'Factory Production & CNC Operators',
    rating: 5,
    reviewerName: 'Kavita Subramanian',
    reviewerRole: 'Plant HR & Operations Lead',
    organization: 'Bharat Auto Components',
    location: 'Hosur, India',
    dateLabel: 'July 2026',
    comment:
      'Single-invoice payroll management with zero compliance headaches. Whenever we need extra shift operators, Mahi’s standby pool fills the gap within 24 hours.',
  },
  {
    id: 'rev-19',
    reviewNumber: '19',
    division: 'manpower',
    divisionLabel: 'Manpower',
    serviceTitle: 'Corporate Campus Facility & Security',
    rating: 5,
    reviewerName: 'Arjun Malhotra',
    reviewerRole: 'Head of Workplace Experience',
    organization: 'Vertex Tech Park',
    location: 'Bangalore, India',
    dateLabel: 'June 2026',
    comment:
      'Uniformed, police-verified front-desk and 24/7 facility staff who take pride in campus upkeep. Their on-site supervisor handles shift rosters proactively.',
  },
  {
    id: 'rev-20',
    reviewNumber: '20',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    serviceTitle: 'Grade-A Corporate Floor Leasing',
    rating: 5,
    reviewerName: 'Nikhil Chatterjee',
    reviewerRole: 'Chief Financial Officer',
    organization: 'Meridian FinServe Group',
    location: 'Bengaluru, India',
    dateLabel: 'October 2026',
    comment:
      'Mahi Group secured a 24,500 sq ft column-free warm-shell floorplate with complete RERA, fire-NOC, and title verification done upfront. Lease execution closed two weeks ahead of target.',
  },
  {
    id: 'rev-21',
    reviewNumber: '21',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    serviceTitle: 'Industrial Logistics Warehouse Lease',
    rating: 5,
    reviewerName: 'Deepak Agarwal',
    reviewerRole: 'Director of Distribution',
    organization: 'Indus Cold Logistics',
    location: 'NH-48 Corridor, India',
    dateLabel: 'September 2026',
    comment:
      'Leasing a 68,000 sq ft facility with 14 hydraulic docks and FM2 flooring was seamless. Their legal diligence team flagged and cleared every compliance detail before handover.',
  },
  {
    id: 'rev-22',
    reviewNumber: '22',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    serviceTitle: 'Private Courtyard Villa Acquisition',
    rating: 5,
    reviewerName: 'Dr. Shalini Nambiar',
    reviewerRole: 'Senior Consultant',
    organization: 'Private Residence Buyer',
    location: 'Bengaluru, India',
    dateLabel: 'August 2026',
    comment:
      'Clear title dossier, occupation certificate verification, and calm, transparent negotiation. We moved into our courtyard villa with total peace of mind.',
  },
  {
    id: 'rev-23',
    reviewNumber: '23',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    serviceTitle: 'Commercial Retail & Office Advisory',
    rating: 5,
    reviewerName: 'Yusuf Al Zarooni',
    reviewerRole: 'Portfolio Manager',
    organization: 'Deira Commercial Holdings',
    location: 'Dubai, UAE',
    dateLabel: 'July 2026',
    comment:
      'Cross-border advisory between Dubai and Bangalore Rural helped our group evaluate logistics land parcels with accurate yield metrics and verified statutory paperwork.',
  },
  {
    id: 'rev-24',
    reviewNumber: '24',
    division: 'real-estate',
    divisionLabel: 'Real Estate',
    serviceTitle: 'Turnkey Office Consolidation & Fit-Out',
    rating: 5,
    reviewerName: 'Rohan Vashisht',
    reviewerRole: 'VP Administration',
    organization: 'Pinnacle Cloud Systems',
    location: 'Bengaluru, India',
    dateLabel: 'June 2026',
    comment:
      'Having one group handle our Grade-A office lease alongside campus facility staffing saved months of vendor coordination. Mahi Enterprises delivers on every commitment.',
  },
];

export interface DepartmentLeader {
  id: string;
  index: string;
  initials: string;
  name: string;
  role: string;
  department: string;
  division: DivisionId;
  location: string;
  experience: string;
  phoneDisplay?: string;
  phoneHref?: string;
  email: string;
  whatsappUrl: string;
  expertiseSummary: string;
  competencies: string[];
  detailedBackground: string;
  careerMilestones: string[];
  jurisdictionBadge: string;
  languagesSpoken: string;
  linkedinUrl: string;
}

export const DEPARTMENT_LEADERS: DepartmentLeader[] = [
  {
    id: 'mohammed-noor',
    index: '01',
    initials: 'MN',
    name: 'Mohammed Noor Ul Haq',
    role: 'Director · GCC Operations & MEPC Contracts',
    department: 'Najmat Group LLC & Global Exports',
    division: 'exports',
    location: 'Dubai, UAE · GCC Corridor',
    experience: '14+ Years',
    phoneDisplay: '+971 55 952 0804',
    phoneHref: 'tel:+971559520804',
    email: DUBAI_OFFICE_CONTACT.email,
    whatsappUrl: DUBAI_OFFICE_CONTACT.whatsappUrl,
    expertiseSummary:
      'Leads Dubai head-office contracting, cross-border MEPC project execution, air-freighted fresh produce exports, and bulk dry-fruit import compliance.',
    competencies: [
      'GCC MEPC Contracting',
      'Cold-Chain Air & Sea Freight',
      'Dry Fruits Import Compliance',
    ],
    detailedBackground:
      'Over 14 years steering cross-border commercial operations between the UAE and India. Directs Najmat Group LLC in Deira, Dubai—overseeing Jebel Ali port clearances, wide-body BLR–DXB–LHR perishable air-freight corridors, and institutional GCC procurement partnerships.',
    careerMilestones: [
      'Structured 28+ multi-year MEPC & industrial supply contracts across UAE',
      'Built 4°C–8°C APEDA-to-Dubai Municipality cold-chain clearance workflow',
      'Directs high-volume pistachio, almond & Medjool date bulk imports',
    ],
    jurisdictionBadge: 'Dubai Municipality & GCC Trade Governance',
    languagesSpoken: 'English · Arabic · Hindi · Urdu',
    linkedinUrl: 'https://www.linkedin.com/in/mohammed-noor-ul-haq-mahi-enterprises',
  },
  {
    id: 'shahid-pasha',
    index: '02',
    initials: 'SP',
    name: 'Shahid Pasha',
    role: 'Head · Premium Cars & Fleet Logistics',
    department: 'Mahi Premium Automotive',
    division: 'premium-cars',
    location: 'Bangalore & Pan-India',
    experience: '12+ Years',
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
    email: PREMIUM_CARS_CONTACT.email,
    whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
    expertiseSummary:
      'Directs CBU luxury car import sourcing, Indian executive SUV curation, 180-point mechanical and paint diagnostics, and enclosed hydraulic carrier dispatches.',
    competencies: [
      'CBU Luxury Imports',
      '180-Point Vehicle Diagnostics',
      'Enclosed Carrier Logistics',
    ],
    detailedBackground:
      '12+ years in bespoke luxury automotive sourcing, customs homologation, and corporate executive fleet curation. Personally signs off on every 180-point paint-depth, OBD telemetry, and service-history dossier prior to enclosed hydraulic delivery.',
    careerMilestones: [
      '200+ flagship SUVs & luxury sedans delivered annually with zero transit claims',
      'End-to-end customs & port clearance across UAE, UK & European CBU specs',
      'Pan-India RTO transfer, corporate leasing & air-freight vehicle logistics',
    ],
    jurisdictionBadge: 'Pan-India RTO & CBU Import Customs Desk',
    languagesSpoken: 'English · Hindi · Kannada · Urdu',
    linkedinUrl: 'https://www.linkedin.com/in/shahid-pasha-mahi-premium-cars',
  },
  {
    id: 'chetan-kumar',
    index: '03',
    initials: 'CK',
    name: 'Chetan Kumar',
    role: 'Head · Real Estate & Land Advisory',
    department: 'Bangalore Commercial & Industrial Lands',
    division: 'real-estate',
    location: 'Bangalore Rural, India',
    experience: '16+ Years',
    phoneDisplay: '+91 96322 47828',
    phoneHref: 'tel:+919632247828',
    email: REAL_ESTATE_CONTACT.email,
    whatsappUrl: REAL_ESTATE_CONTACT.whatsappUrl,
    expertiseSummary:
      'Oversees A-Khata and BIAPPA legal title due diligence, NH-44 and Aerospace Park land acquisitions, KIADB industrial zoning, and developer joint ventures.',
    competencies: [
      'A-Khata & BIAPPA Due Diligence',
      'KIADB & STRR Corridors',
      'Joint-Venture Structuring',
    ],
    detailedBackground:
      '16+ years structuring clear-title land acquisitions, DC conversions, and institutional corporate real estate across North Bangalore growth corridors. Leads multi-decade mother-deed audits and encumbrance verification for 420,000+ sq ft of managed holdings.',
    careerMilestones: [
      '100% clear-title A-Khata, BIAPPA & RERA diligence across 60+ land parcels',
      'Advised logistics hubs & industrial parks along NH-44 & STRR belts',
      'Structured joint-development & Grade-A commercial floor mandates',
    ],
    jurisdictionBadge: 'BIAPPA · RERA · KIADB Regulatory Advisory',
    languagesSpoken: 'English · Kannada · Hindi · Telugu',
    linkedinUrl: 'https://www.linkedin.com/in/chetan-kumar-mahi-realty',
  },
  {
    id: 'noor-ur-rahaman',
    index: '04',
    initials: 'NR',
    name: 'Noor Ur Rahaman',
    role: 'Head · Industrial Manpower & Trade Testing',
    department: 'Technical Staffing & Compliance',
    division: 'manpower',
    location: 'Pan-India & Dubai Deployment',
    experience: '13+ Years',
    phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
    phoneHref: MANPOWER_CONTACT.phoneHref,
    email: MANPOWER_CONTACT.email,
    whatsappUrl: MANPOWER_CONTACT.whatsappUrl,
    expertiseSummary:
      'Manages hands-on trade testing, turnkey MEP and civil crew mobilization, statutory PF/ESIC payroll governance, and ISO 9001:2015 site safety audits.',
    competencies: [
      'Trade-Tested MEP Crews',
      'Statutory Payroll & ESIC',
      'ISO 9001:2015 Site Safety',
    ],
    detailedBackground:
      '13+ years directing large-scale technical workforce mobilization across infrastructure, manufacturing, and MEP contracting sites. Runs practical trade-test bays, standby replacement pools, and 100% statutory PF/ESIC payroll compliance under ISO 9001:2015.',
    careerMilestones: [
      'Deployed 1,850+ certified MEP, HVAC, electrical & civil specialists',
      'Maintains 48-hour standby replacement SLA on mission-critical projects',
      'Zero statutory non-compliance across audited Pan-India & GCC sites',
    ],
    jurisdictionBadge: 'ISO 9001:2015 · Statutory PF / ESIC Governance',
    languagesSpoken: 'English · Hindi · Kannada · Tamil',
    linkedinUrl: 'https://www.linkedin.com/in/noor-ur-rahaman-mahi-manpower',
  },
];

export interface TeamMember {
  id: string;
  index: string;
  initials: string;
  name: string;
  role: string;
  department: string;
  division: DivisionId;
  tier: string;
  reportsTo: string;
  location: string;
  phoneDisplay?: string;
  phoneHref?: string;
  email: string;
  whatsappUrl?: string;
  scopeSummary: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'mohammed-noor',
    index: '01',
    initials: 'MN',
    name: DUBAI_OFFICE_CONTACT.contactName,
    role: 'Director · GCC Operations & MEPC Contracts',
    department: `${DUBAI_OFFICE_CONTACT.company} & Global Exports`,
    division: 'exports',
    tier: 'Regional Director',
    reportsTo: 'Mohammed Imran, Managing Director',
    location: 'Dubai, UAE · GCC Corridor',
    phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
    phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
    email: DUBAI_OFFICE_CONTACT.email,
    whatsappUrl: DUBAI_OFFICE_CONTACT.whatsappUrl,
    scopeSummary:
      'Oversees Dubai head-office contracting, MEPC project mobilization, Jebel Ali port clearance, and bulk dry-fruit imports.',
  },
  {
    id: 'noor-ur-rahaman',
    index: '02',
    initials: 'NR',
    name: 'Noor Ur Rahaman',
    role: 'Head · Industrial Manpower & Trade Testing',
    department: 'Technical Staffing & Compliance',
    division: 'manpower',
    tier: 'Department Lead',
    reportsTo: 'Mohammed Imran, Managing Director',
    location: 'Pan-India & Dubai Deployment',
    phoneDisplay: DIRECTOR_CONTACT.secondaryPhoneDisplay,
    phoneHref: DIRECTOR_CONTACT.secondaryPhoneHref,
    email: DIRECTOR_CONTACT.email,
    whatsappUrl: MANPOWER_CONTACT.whatsappUrl,
    scopeSummary:
      'Leads trade-testing bays, turnkey MEP/civil crew deployment, 48-hour replacement SLAs, and statutory PF/ESIC compliance.',
  },
  {
    id: 'chetan-kumar',
    index: '03',
    initials: 'CK',
    name: REAL_ESTATE_CONTACT.name,
    role: 'Head · Real Estate & Land Advisory',
    department: 'Commercial, BIAPPA & Industrial Lands',
    division: 'real-estate',
    tier: 'Department Lead',
    reportsTo: 'Mohammed Imran, Managing Director',
    location: 'Bangalore Rural, India',
    phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_CONTACT.phoneHref,
    email: REAL_ESTATE_CONTACT.email,
    whatsappUrl: REAL_ESTATE_CONTACT.whatsappUrl,
    scopeSummary:
      'Directs A-Khata and BIAPPA legal title due diligence, NH-44 corridor land parcels, STRR industrial zones, and JV structuring.',
  },
  {
    id: 'nishath-sultana',
    index: '04',
    initials: 'NS',
    name: REAL_ESTATE_BDM_CONTACT.name,
    role: REAL_ESTATE_BDM_CONTACT.role,
    department: 'Real Estate Growth & Client Acquisitions',
    division: 'real-estate',
    tier: 'Business Development',
    reportsTo: 'Chetan Kumar & Managing Director',
    location: 'Bangalore, India',
    phoneDisplay: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_BDM_CONTACT.phoneHref,
    email: REAL_ESTATE_BDM_CONTACT.email,
    whatsappUrl: REAL_ESTATE_BDM_CONTACT.whatsappUrl,
    scopeSummary:
      'Manages investor relations, commercial land buyer mandates, Aerospace Park plot advisory, and corporate leasing partnerships.',
  },
  {
    id: 'manu-real-estate',
    index: '05',
    initials: 'MN',
    name: REAL_ESTATE_SALES_HEAD_CONTACT.name,
    role: REAL_ESTATE_SALES_HEAD_CONTACT.role,
    department: 'Commercial Assets & Land Sales',
    division: 'real-estate',
    tier: 'Department Lead',
    reportsTo: 'Chetan Kumar & Managing Director',
    location: 'Bangalore, India',
    phoneDisplay: REAL_ESTATE_SALES_HEAD_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_SALES_HEAD_CONTACT.phoneHref,
    email: REAL_ESTATE_SALES_HEAD_CONTACT.email,
    whatsappUrl: REAL_ESTATE_SALES_HEAD_CONTACT.whatsappUrl,
    scopeSummary:
      'Leads commercial property transactions, highway corridor land sales, site inspections, and buyer-side negotiations across Bangalore.',
  },
  {
    id: 'shahid-pasha',
    index: '06',
    initials: 'SP',
    name: PREMIUM_CARS_CONTACT.name,
    role: 'Head · Premium Cars & Fleet Logistics',
    department: 'Mahi Premium Automotive',
    division: 'premium-cars',
    tier: 'Department Lead',
    reportsTo: 'Mohammed Imran, Managing Director',
    location: 'Bangalore & Pan-India',
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
    email: PREMIUM_CARS_CONTACT.email,
    whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
    scopeSummary:
      'Directs CBU luxury imports, Indian executive fleet curation, 180-point diagnostics, customs release, and enclosed carrier transfers.',
  },
  {
    id: 'sunil-g',
    index: '07',
    initials: 'SG',
    name: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
    role: EXPORTS_LEGAL_ADVISOR_CONTACT.role,
    department: 'Trade Compliance, APEDA & Customs Desk',
    division: 'exports',
    tier: 'Legal & Documentation',
    reportsTo: 'Mohammed Imran, Managing Director & Exports Desk',
    location: 'India & International Trade Corridors',
    phoneDisplay: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
    phoneHref: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
    email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
    whatsappUrl: EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl,
    scopeSummary:
      'Handles APEDA RCMC, phytosanitary clearances, export/import customs contracts, regulatory documentation, and legal advisory.',
  },
];

