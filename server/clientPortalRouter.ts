import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response, Router } from 'express';
import { promisify } from 'util';
import type {
  EscrowAuditEvent,
  EscrowDocument,
  MobilizationBatch,
  PortalPartnerSummary,
  PortalRole,
  PortalScope,
  PortalUserProfile,
  VehicleShipment,
} from '../src/utils/clientPortalTypes.ts';

const scryptAsync = promisify(crypto.scrypt);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[0-9+\-\s().]{7,30}$/;
const REF_PATTERN = /^[a-zA-Z0-9._\-\/\s]{2,48}$/;
const ALLOWED_SCOPES: readonly PortalScope[] = ['manpower', 'vehicle-shipping', 'escrow'];
const ALLOWED_ROLES: ReadonlySet<string> = new Set(['admin', 'partner', 'client']);

const SESSION_TTL_MS = 60 * 60 * 1000; // 60 minutes
const SESSION_TTL_MINUTES = 60;
const MAX_ACTIVE_SESSIONS = 250;
const MAX_STORED_ACCOUNTS = 100;
const MAX_ACCESS_REQUESTS = 200;
const MAX_NOTES_PER_BATCH = 20;
const MAX_AUDIT_EVENTS_PER_DOC = 30;

const AUTH_RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const AUTH_RATE_MAX_ATTEMPTS = 12;
const AUTH_RATE_MAX_KEYS = 1000;

interface StoredPortalAccount {
  id: string;
  email: string;
  fullName: string;
  organization: string;
  clientOrgId: string; // '*' for admin access across all dossiers
  role: PortalRole;
  allowedScopes: PortalScope[];
  partnerCode: string;
  passwordSalt: string;
  passwordHashHex: string;
  verifiedSinceIso: string;
  lastLoginIso: string;
}

interface ActivePortalSession {
  sessionId: string;
  accountId: string;
  email: string;
  fullName: string;
  organization: string;
  clientOrgId: string;
  role: PortalRole;
  allowedScopes: PortalScope[];
  partnerCode: string;
  verifiedSinceIso: string;
  lastLoginIso: string;
  createdAtMs: number;
  expiresAtMs: number;
}

interface StoredAccessRequest {
  referenceId: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  contractRef: string;
  requestedScopes: PortalScope[];
  submittedAtIso: string;
}

interface AuthenticatedPortalRequest extends Request {
  portalSession?: ActivePortalSession;
}

function sanitizeLine(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

function sanitizeNoteText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return raw.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64) || 'unknown';
}

function computeDeterministicSha256(seed: string): string {
  return crypto.createHash('sha256').update(seed, 'utf8').digest('hex').toUpperCase();
}

async function hashPasswordScrypt(
  password: string,
  saltHex?: string
): Promise<{ saltHex: string; hashHex: string }> {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return { saltHex: salt, hashHex: derived.toString('hex') };
}

async function verifyPasswordScrypt(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  const derived = (await scryptAsync(password, saltHex, 64)) as Buffer;
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function constantTimeCompareViaHmac(a: string, b: string, key: Buffer): boolean {
  const digestA = crypto.createHmac('sha256', key).update(a, 'utf8').digest();
  const digestB = crypto.createHmac('sha256', key).update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function buildInitialManpowerBatches(): MobilizationBatch[] {
  return [
    {
      id: 'mob-412',
      batchCode: 'ME-MOB-2026-412',
      projectTitle: 'Dubai Marina Commercial Tower — MEP Package',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      corridor: 'India → UAE',
      originHub: 'Hyderabad & Mumbai',
      destinationSite: 'Dubai Marina, UAE',
      tradeCategory: 'HVAC Technicians, Electricians & Duct Fabricators',
      stage: 'flight-issued',
      totalHeadcount: 120,
      tradeTestedCount: 120,
      medicalClearedCount: 114,
      visaIssuedCount: 102,
      deployedCount: 85,
      nextDepartureDate: '2026-12-14',
      leadCoordinator: 'Mohammad Imran · UAE Desk',
      complianceRef: 'MOL-UAE-88412 / ECNR-BATCH-09',
      updatedAtIso: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
      notes: [
        {
          id: 'note-412-1',
          authorName: 'Operations Desk',
          authorOrg: 'Mahi Enterprises (India HQ)',
          text: 'Wave 3 cohort (17 technicians) tickets confirmed on EK-527 HYD→DXB. Airport reception bus assigned at Terminal 3.',
          createdAtIso: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'mob-418',
      batchCode: 'ME-MOB-2026-418',
      projectTitle: 'Riyadh Industrial Logistics Park — Structural',
      clientOrganization: 'Al-Bayan Infrastructure JV',
      clientOrgId: 'org-albayan-ksa',
      corridor: 'India → Saudi Arabia',
      originHub: 'Hyderabad & Kochi',
      destinationSite: 'Sudair Industrial City, Riyadh',
      tradeCategory: 'Steel Fixers, Shuttering Carpenters & Riggers',
      stage: 'visa-processing',
      totalHeadcount: 90,
      tradeTestedCount: 90,
      medicalClearedCount: 82,
      visaIssuedCount: 54,
      deployedCount: 42,
      nextDepartureDate: '2026-12-21',
      leadCoordinator: 'GCC Mobilization Desk',
      complianceRef: 'ENJAZ-KSA-60219 / WAKALA-44B',
      updatedAtIso: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
      notes: [
        {
          id: 'note-418-1',
          authorName: 'Visa Compliance Unit',
          authorOrg: 'Mahi Enterprises',
          text: '12 remaining passports submitted for Enjaz stamping at Mumbai consulate. GAMCA medical batch 2B cleared.',
          createdAtIso: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'mob-431',
      batchCode: 'ME-MOB-2026-431',
      projectTitle: 'Jebel Ali Port Expansion — Shutdown Crew',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      corridor: 'India → UAE',
      originHub: 'Visakhapatnam & Chennai',
      destinationSite: 'Jebel Ali Terminal 4, Dubai',
      tradeCategory: '6G TIG/ARC Welders, Pipe Fitters & HSE Officers',
      stage: 'gamca-medical',
      totalHeadcount: 45,
      tradeTestedCount: 45,
      medicalClearedCount: 31,
      visaIssuedCount: 18,
      deployedCount: 0,
      nextDepartureDate: '2027-01-06',
      leadCoordinator: 'Marine & Industrial Desk',
      complianceRef: 'DPW-HSE-2026-119',
      updatedAtIso: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
      notes: [
        {
          id: 'note-431-1',
          authorName: 'Trade Test Examiner',
          authorOrg: 'Mahi Technical Center',
          text: 'Radiography UT verification passed for 45/45 welders. Remaining 14 GAMCA fit-to-work certificates due in 48 hours.',
          createdAtIso: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      id: 'mob-425',
      batchCode: 'ME-MOB-2026-425',
      projectTitle: 'Lusail Executive Towers — Facility Management',
      clientOrganization: 'Gulf Prime Hospitality Partners',
      clientOrgId: 'org-gulf-prime',
      corridor: 'India → Qatar',
      originHub: 'Mumbai & Bengaluru',
      destinationSite: 'Lusail Marina, Doha',
      tradeCategory: 'BMS Operators, Concierge & MEP Maintenance',
      stage: 'deployed',
      totalHeadcount: 60,
      tradeTestedCount: 60,
      medicalClearedCount: 60,
      visaIssuedCount: 60,
      deployedCount: 60,
      nextDepartureDate: 'Completed',
      leadCoordinator: 'FM & Hospitality Desk',
      complianceRef: 'QVC-QAT-2026-778',
      updatedAtIso: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
      notes: [
        {
          id: 'note-425-1',
          authorName: 'Site Supervisor',
          authorOrg: 'Gulf Prime Hospitality Partners',
          text: 'All 60 personnel inducted, Qatar ID biometrics completed, and shift rosters live.',
          createdAtIso: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        },
      ],
    },
  ];
}

function buildInitialVehicleShipments(): VehicleShipment[] {
  return [
    {
      id: 'shp-809',
      shipmentCode: 'ME-SHP-2026-809',
      vehicleTitle: '2026 Mercedes-Maybach S680 4MATIC',
      unitCount: 1,
      vinOrLot: 'W1K6G7GB1TA••••4821',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      transportMode: 'container-40hc',
      vesselOrFlight: 'MSC AURORA IV · Voy. ME648E',
      billOfLading: 'MEDU-DXB-9048217',
      containerNo: 'MSKU 904821-7 (40ft HC)',
      originPort: 'Jebel Ali, UAE (AEJEA)',
      destinationPort: 'Nhava Sheva, Mumbai (INNSA)',
      stage: 'at-sea',
      progressPct: 68,
      departureDate: '2026-12-03',
      etaDate: '2026-12-11',
      lastPositionLabel: 'Arabian Sea · 19.8°N, 66.4°E (16.4 kn)',
      customsStatus: 'Pre-arrival Bill of Entry filed (ICEGATE)',
      insurancePolicyRef: 'MAR-ALLRISK-2026-809A',
      acknowledgedByClient: false,
      updatedAtIso: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      checkpoints: [
        {
          id: 'cp-1',
          label: 'Pre-Export RTA Inspection & Lashing',
          location: 'Al Quoz Vault, Dubai',
          timestampLabel: '2026-11-30 · 14:20 GST',
          completed: true,
        },
        {
          id: 'cp-2',
          label: 'Port Gate-In & Container Seal Verified',
          location: 'Jebel Ali Terminal 2 (AEJEA)',
          timestampLabel: '2026-12-02 · 19:05 GST',
          completed: true,
        },
        {
          id: 'cp-3',
          label: 'Vessel Departed — En Route Arabian Sea',
          location: '19.8°N, 66.4°E · MSC AURORA IV',
          timestampLabel: 'Live · ETA 2026-12-11',
          completed: false,
          current: true,
        },
        {
          id: 'cp-4',
          label: 'Customs Duty & Homologation Release',
          location: 'JNPT Nhava Sheva (INNSA)',
          timestampLabel: 'Scheduled 2026-12-12',
          completed: false,
        },
        {
          id: 'cp-5',
          label: 'Enclosed Carrier Handover',
          location: 'Hyderabad / Mumbai Showroom',
          timestampLabel: 'Est. 2026-12-15',
          completed: false,
        },
      ],
    },
    {
      id: 'shp-814',
      shipmentCode: 'ME-SHP-2026-814',
      vehicleTitle: '2025 Range Rover Autobiography LWB',
      unitCount: 1,
      vinOrLot: 'SALGA2BU4SA••••1092',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      transportMode: 'roro-vessel',
      vesselOrFlight: 'HOEGH TARGET · Voy. HT114',
      billOfLading: 'HOEG-SOU-4410923',
      containerNo: 'RoRo Deck 4 · Bay B-18',
      originPort: 'Southampton, UK (GBSOU)',
      destinationPort: 'Jebel Ali, UAE (AEJEA)',
      stage: 'customs-clearance',
      progressPct: 88,
      departureDate: '2026-11-18',
      etaDate: '2026-12-09',
      lastPositionLabel: 'Berth 14 · Jebel Ali Port Discharge Complete',
      customsStatus: 'Dubai Trade VCC issuance in final review',
      insurancePolicyRef: 'MAR-ALLRISK-2026-814C',
      acknowledgedByClient: false,
      updatedAtIso: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
      checkpoints: [
        {
          id: 'cp-1',
          label: 'UK Export Deregistration & Spec Audit',
          location: 'Mayfair Collection Hub, London',
          timestampLabel: '2026-11-14 · 11:10 GMT',
          completed: true,
        },
        {
          id: 'cp-2',
          label: 'RoRo Vessel Loading — Enclosed Deck 4',
          location: 'Port of Southampton (GBSOU)',
          timestampLabel: '2026-11-18 · 08:40 GMT',
          completed: true,
        },
        {
          id: 'cp-3',
          label: 'Sea Transit & Berth Discharge',
          location: 'Jebel Ali Terminal 1 (AEJEA)',
          timestampLabel: '2026-12-07 · 22:15 GST',
          completed: true,
        },
        {
          id: 'cp-4',
          label: 'Dubai Customs Duty & VCC Clearance',
          location: 'Dubai Trade Customs Gate',
          timestampLabel: 'In progress · Est. 24 hrs',
          completed: false,
          current: true,
        },
        {
          id: 'cp-5',
          label: 'RTA Delivery & Client Handover',
          location: 'Business Bay, Dubai',
          timestampLabel: 'Est. 2026-12-10',
          completed: false,
        },
      ],
    },
    {
      id: 'shp-821',
      shipmentCode: 'ME-SHP-2026-821',
      vehicleTitle: '2026 Toyota Land Cruiser 300 GR-S (3-Unit Fleet)',
      unitCount: 3,
      vinOrLot: 'JTMAA7BJ6T4••••7723 (+2)',
      clientOrganization: 'Al-Bayan Infrastructure JV',
      clientOrgId: 'org-albayan-ksa',
      transportMode: 'container-40hc',
      vesselOrFlight: 'NYK VESTA · Voy. NV209W',
      billOfLading: 'NYKS-NGO-7723189',
      containerNo: 'HLXU 772318-9 (Dual 40ft HC)',
      originPort: 'Nagoya, Japan (JPNGO)',
      destinationPort: 'Port Rashid, Dubai (AEDXB)',
      stage: 'port-gate-in',
      progressPct: 38,
      departureDate: '2026-12-11',
      etaDate: '2026-12-29',
      lastPositionLabel: 'Nagoya Export Yard · Customs Sealed',
      customsStatus: 'Japan Export Certificate issued (GCC Spec)',
      insurancePolicyRef: 'MAR-FLEET-2026-821F',
      acknowledgedByClient: true,
      acknowledgedAtIso: new Date(Date.now() - 19 * 60 * 60 * 1000).toISOString(),
      acknowledgedNote: 'GCC radiator spec certificates verified by fleet lead.',
      updatedAtIso: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      checkpoints: [
        {
          id: 'cp-1',
          label: 'Factory GCC-Spec PDI & Chassis Audit',
          location: 'Nagoya Logistics Facility, JP',
          timestampLabel: '2026-12-04 · 09:30 JST',
          completed: true,
        },
        {
          id: 'cp-2',
          label: 'Port Gate-In & Export Customs Clearance',
          location: 'Port of Nagoya (JPNGO)',
          timestampLabel: 'Current · Sailing 2026-12-11',
          completed: false,
          current: true,
        },
        {
          id: 'cp-3',
          label: 'Ocean Transit via Singapore Strait',
          location: 'NYK VESTA',
          timestampLabel: 'Est. 2026-12-11 – 2026-12-28',
          completed: false,
        },
        {
          id: 'cp-4',
          label: 'Re-Export Transit Manifest',
          location: 'Port Rashid, Dubai (AEDXB)',
          timestampLabel: 'Est. 2026-12-29',
          completed: false,
        },
        {
          id: 'cp-5',
          label: 'Cross-Border Carrier to Riyadh HQ',
          location: 'Al Batha Corridor → Riyadh',
          timestampLabel: 'Est. 2027-01-03',
          completed: false,
        },
      ],
    },
    {
      id: 'shp-827',
      shipmentCode: 'ME-SHP-2026-827',
      vehicleTitle: '2025 Lexus LX 600 Ultra Luxury',
      unitCount: 1,
      vinOrLot: 'JTJMB7FX8S5••••2093',
      clientOrganization: 'Gulf Prime Hospitality Partners',
      clientOrgId: 'org-gulf-prime',
      transportMode: 'air-cargo',
      vesselOrFlight: 'Emirates SkyCargo EK-9926',
      billOfLading: 'AWB-176-88412093',
      containerNo: 'ULD PMC-44902-EK',
      originPort: 'Dubai World Central (DWC)',
      destinationPort: 'Hyderabad RGIA (HYD)',
      stage: 'delivered',
      progressPct: 100,
      departureDate: '2026-11-26',
      etaDate: '2026-11-27',
      lastPositionLabel: 'Handed over to client signatory · Jubilee Hills',
      customsStatus: 'Cleared & delivered (Out-of-Charge issued)',
      insurancePolicyRef: 'AIR-VIP-2026-827E',
      acknowledgedByClient: true,
      acknowledgedAtIso: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      acknowledgedNote: 'Signed delivery protocol received by Shahid Pasha (Premium Cars).',
      updatedAtIso: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
      checkpoints: [
        {
          id: 'cp-1',
          label: 'Dangerous Goods Battery Isolation & Wrap',
          location: 'Dubai DWC Cargo Hub',
          timestampLabel: '2026-11-25 · 16:00 GST',
          completed: true,
        },
        {
          id: 'cp-2',
          label: 'Air Freight Pallet Acceptance',
          location: 'DWC SkyCargo Terminal',
          timestampLabel: '2026-11-26 · 04:15 GST',
          completed: true,
        },
        {
          id: 'cp-3',
          label: 'Flight Arrival at Hyderabad RGIA',
          location: 'HYD Air Cargo Complex',
          timestampLabel: '2026-11-26 · 10:45 IST',
          completed: true,
        },
        {
          id: 'cp-4',
          label: 'Indian Customs Out-of-Charge Release',
          location: 'Shamshabad Customs Gate',
          timestampLabel: '2026-11-27 · 15:30 IST',
          completed: true,
        },
        {
          id: 'cp-5',
          label: 'Final Key & Dossier Handover',
          location: 'Jubilee Hills, Hyderabad',
          timestampLabel: '2026-11-27 · 18:10 IST',
          completed: true,
        },
      ],
    },
  ];
}

function buildInitialEscrowDocuments(): EscrowDocument[] {
  const docs: Omit<EscrowDocument, 'sha256Fingerprint'>[] = [
    {
      id: 'esc-104',
      documentCode: 'ESC-DXB-2026-104',
      title: 'DLD Escrow Account Registration & Tranche Schedule',
      propertyTitle: 'Business Bay Executive Floor — Level 24 (11,400 sq ft)',
      jurisdiction: 'Dubai, UAE (DLD / RERA)',
      regulatorRef: 'DLD-ESC-2026-009482',
      escrowBank: 'Emirates NBD Escrow Trustee Services',
      escrowAccountMasked: 'AE49 0260 •••• •••• 7841 001',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      category: 'escrow-schedule',
      status: 'verified',
      currency: 'AED',
      totalValueFormatted: 'AED 14,800,000',
      releasedPct: 65,
      heldPct: 35,
      issuedDate: '2026-10-18',
      fileSizeLabel: '1.8 MB PDF',
      pageCount: 14,
      summary:
        'Certified Dubai Land Department escrow account registration establishing milestone-gated disbursement rules, retention buffers, and independent engineer sign-off thresholds.',
      signatories: [
        'Najmat Group LLC — Authorized Director',
        'Mahi Group Real Estate Advisory Desk',
        'Emirates NBD Escrow Trustee Officer',
      ],
      tranches: [
        {
          label: 'Tranche 1',
          milestone: 'SPA Execution & Oqood Registration',
          percentage: 25,
          amountFormatted: 'AED 3,700,000',
          status: 'released',
        },
        {
          label: 'Tranche 2',
          milestone: 'Core, Shell & MEP Inspection Certificate',
          percentage: 40,
          amountFormatted: 'AED 5,920,000',
          status: 'released',
        },
        {
          label: 'Tranche 3',
          milestone: 'Interior Fit-Out & DEWA Completion NOC',
          percentage: 25,
          amountFormatted: 'AED 3,700,000',
          status: 'held',
        },
        {
          label: 'Retention',
          milestone: 'Final Title Deed & 90-Day Defect Buffer',
          percentage: 10,
          amountFormatted: 'AED 1,480,000',
          status: 'scheduled',
        },
      ],
      auditLog: [
        {
          auditId: 'AUD-9012',
          actorName: 'Escrow Compliance Trustee',
          actorOrg: 'Emirates NBD Trustee Desk',
          action: 'verified-download',
          timestampIso: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        },
      ],
      updatedAtIso: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'esc-109',
      documentCode: 'ESC-DXB-2026-109',
      title: 'Tripartite Sale & Purchase Agreement (SPA) — Countersigned',
      propertyTitle: 'Business Bay Executive Floor — Level 24 (11,400 sq ft)',
      jurisdiction: 'Dubai, UAE (DLD / RERA)',
      regulatorRef: 'OQOOD-2026-718290',
      escrowBank: 'Emirates NBD Escrow Trustee Services',
      escrowAccountMasked: 'AE49 0260 •••• •••• 7841 001',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      category: 'spa-agreement',
      status: 'verified',
      currency: 'AED',
      totalValueFormatted: 'AED 14,800,000',
      releasedPct: 65,
      heldPct: 35,
      issuedDate: '2026-10-22',
      fileSizeLabel: '4.2 MB PDF',
      pageCount: 38,
      summary:
        'Fully executed bilingual (English/Arabic) tripartite Sale & Purchase Agreement with Schedule B payment calendar, handover warranty terms, and Oqood registration receipt.',
      signatories: [
        'Seller SPV Representative',
        'Najmat Group LLC — Buyer Signatory',
        'Mahi Group Real Estate BDM Witness',
      ],
      tranches: [
        {
          label: 'Executed Deposit',
          milestone: 'Escrow Deposit Confirmed',
          percentage: 65,
          amountFormatted: 'AED 9,620,000',
          status: 'released',
        },
        {
          label: 'Remaining Balance',
          milestone: 'Held Under Escrow Protection',
          percentage: 35,
          amountFormatted: 'AED 5,180,000',
          status: 'held',
        },
      ],
      auditLog: [],
      updatedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'esc-122',
      documentCode: 'ESC-DXB-2026-122',
      title: 'Tranche 3 Construction Progress Release Instruction',
      propertyTitle: 'Dubai Creek Marina — Waterfront Villa Allocation #11',
      jurisdiction: 'Dubai, UAE (DLD / RERA)',
      regulatorRef: 'DLD-REL-2026-33104',
      escrowBank: 'Abu Dhabi Commercial Bank (ADCB) Escrow',
      escrowAccountMasked: 'AE18 0030 •••• •••• 4120 908',
      clientOrganization: 'Najmat Group LLC (Dubai)',
      clientOrgId: 'org-najmat-dubai',
      category: 'tranche-release',
      status: 'pending-countersign',
      currency: 'AED',
      totalValueFormatted: 'AED 9,250,000',
      releasedPct: 50,
      heldPct: 50,
      issuedDate: '2026-12-06',
      fileSizeLabel: '1.1 MB PDF',
      pageCount: 8,
      summary:
        'Independent RERA engineer milestone report confirming 70% structural completion. Ready for partner review and authorization prior to Tranche 3 escrow release (AED 1,850,000).',
      signatories: [
        'Independent RERA Quantity Surveyor (Signed)',
        'Mahi Group Advisory Desk (Verified)',
        'Client Authorized Signatory (Pending)',
      ],
      tranches: [
        {
          label: 'Tranches 1–2',
          milestone: 'Land, Substructure & Podium Slab',
          percentage: 50,
          amountFormatted: 'AED 4,625,000',
          status: 'released',
        },
        {
          label: 'Tranche 3 (Due)',
          milestone: 'Superstructure 70% Progress Certificate',
          percentage: 20,
          amountFormatted: 'AED 1,850,000',
          status: 'held',
        },
        {
          label: 'Final Handover',
          milestone: 'BCC Issuance & Title Transfer',
          percentage: 30,
          amountFormatted: 'AED 2,775,000',
          status: 'scheduled',
        },
      ],
      auditLog: [],
      updatedAtIso: new Date(Date.now() - 55 * 60 * 1000).toISOString(),
    },
    {
      id: 'esc-211',
      documentCode: 'ESC-IND-2026-211',
      title: 'RERA Phase II Escrow Retention & Form-3 Audit',
      propertyTitle: 'Financial District Grade-A Commercial Parcel, Hyderabad',
      jurisdiction: 'Telangana, India (TS-RERA)',
      regulatorRef: 'TSRERA/P02400007814',
      escrowBank: 'HDFC Bank Institutional Escrow',
      escrowAccountMasked: 'IN-HDFC •••• •••• 5020 9418',
      clientOrganization: 'Al-Bayan Infrastructure JV',
      clientOrgId: 'org-albayan-ksa',
      category: 'rera-certificate',
      status: 'verified',
      currency: 'INR',
      totalValueFormatted: '₹18,50,00,000',
      releasedPct: 40,
      heldPct: 60,
      issuedDate: '2026-11-12',
      fileSizeLabel: '2.4 MB PDF',
      pageCount: 19,
      summary:
        'Statutory 70% RERA designated account retention certificate certified by chartered accountant (Form-3) and project architect confirming compliant utilization of Phase II funds.',
      signatories: [
        'Statutory Chartered Accountant — UDIN Verified',
        'Project Architect & Structural Engineer',
        'Mahi Group Real Estate Desk (Hyderabad)',
      ],
      tranches: [
        {
          label: 'Tranche 1',
          milestone: 'Development Agreement & HMDA Sanction',
          percentage: 40,
          amountFormatted: '₹7,40,00,000',
          status: 'released',
        },
        {
          label: 'Tranche 2',
          milestone: 'Tower Core & Facade Glazing',
          percentage: 35,
          amountFormatted: '₹6,47,50,000',
          status: 'held',
        },
        {
          label: 'Tranche 3',
          milestone: 'Occupancy Certificate & Registration',
          percentage: 25,
          amountFormatted: '₹4,62,50,000',
          status: 'scheduled',
        },
      ],
      auditLog: [],
      updatedAtIso: new Date(Date.now() - 28 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'esc-218',
      documentCode: 'ESC-IND-2026-218',
      title: '30-Year Title Clearance & Encumbrance Certificate',
      propertyTitle: 'Financial District Grade-A Commercial Parcel, Hyderabad',
      jurisdiction: 'Telangana, India (IGRS / Sub-Registrar)',
      regulatorRef: 'IGRS-EC-2026-882410',
      escrowBank: 'HDFC Bank Institutional Escrow',
      escrowAccountMasked: 'IN-HDFC •••• •••• 5020 9418',
      clientOrganization: 'Gulf Prime Hospitality Partners',
      clientOrgId: 'org-gulf-prime',
      category: 'title-audit',
      status: 'released',
      currency: 'INR',
      totalValueFormatted: '₹18,50,00,000',
      releasedPct: 100,
      heldPct: 0,
      issuedDate: '2026-10-04',
      fileSizeLabel: '3.1 MB PDF',
      pageCount: 27,
      summary:
        'Independent legal due-diligence report verifying uninterrupted 30-year chain of title, nil mortgage encumbrances, urban land conversion order, and municipal tax clearances.',
      signatories: [
        'External Legal Counsel (Senior Advocate)',
        'Sub-Registrar Office Digital Seal',
        'Mahi Enterprises Managing Director Office',
      ],
      tranches: [
        {
          label: 'Title Audit Fee',
          milestone: 'Clear & Marketable Title Opinion Delivered',
          percentage: 100,
          amountFormatted: 'Cleared / Nil Lien',
          status: 'released',
        },
      ],
      auditLog: [],
      updatedAtIso: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  return docs.map((entry) => ({
    ...entry,
    sha256Fingerprint: computeDeterministicSha256(
      `${entry.documentCode}|${entry.regulatorRef}|${entry.issuedDate}|${entry.totalValueFormatted}`
    ),
  }));
}

export function createClientPortalRouter(
  checkSameOrigin: (req: Request, res: Response, next: NextFunction) => void
): Router {
  const router = express.Router();

  // Ephemeral fallback signing key when PORTAL_SESSION_SECRET env var isn't supplied
  const sessionSigningKey = crypto
    .createHash('sha256')
    .update(
      (process.env.PORTAL_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex'),
      'utf8'
    )
    .digest();

  const accountsByEmail = new Map<string, StoredPortalAccount>();
  const activeSessions = new Map<string, ActivePortalSession>();
  const accessRequests: StoredAccessRequest[] = [];
  const authRateBuckets = new Map<string, { count: number; resetAt: number }>();

  const manpowerBatches: MobilizationBatch[] = buildInitialManpowerBatches();
  const vehicleShipments: VehicleShipment[] = buildInitialVehicleShipments();
  const escrowDocuments: EscrowDocument[] = buildInitialEscrowDocuments();
  let syncSequence = 100;
  let setupClaimed = false;

  function getEnvAdminConfig(): {
    configured: boolean;
    email: string;
    passcode: string;
  } {
    const passcode = (process.env.PORTAL_ADMIN_PASSCODE || '').trim();
    const rawEmail = (process.env.PORTAL_ADMIN_EMAIL || '').trim().toLowerCase();
    const email = EMAIL_PATTERN.test(rawEmail) ? rawEmail : 'mdimran.najmatgroup@gmail.com';
    return {
      configured: passcode.length >= 6,
      email,
      passcode,
    };
  }

  function needsInitialSetup(): boolean {
    const envAdmin = getEnvAdminConfig();
    if (envAdmin.configured) return false;
    return !setupClaimed && accountsByEmail.size === 0;
  }

  function pruneExpiredSessions(): void {
    const now = Date.now();
    for (const [id, session] of activeSessions) {
      if (now >= session.expiresAtMs) {
        activeSessions.delete(id);
      }
    }
    while (activeSessions.size >= MAX_ACTIVE_SESSIONS) {
      const oldest = activeSessions.keys().next().value;
      if (!oldest) break;
      activeSessions.delete(oldest);
    }
  }

  function signSessionToken(sessionId: string, expiresAtMs: number): string {
    const payload = `${sessionId}.${expiresAtMs}`;
    const sig = crypto
      .createHmac('sha256', sessionSigningKey)
      .update(payload, 'utf8')
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  function verifySessionToken(rawToken: string): ActivePortalSession | null {
    const parts = rawToken.split('.');
    if (parts.length !== 3) return null;
    const [sessionId, expRaw, providedSig] = parts;
    if (!sessionId || !expRaw || !providedSig) return null;
    const expiresAtMs = Number(expRaw);
    if (!Number.isFinite(expiresAtMs) || Date.now() >= expiresAtMs) {
      return null;
    }
    const expectedSig = crypto
      .createHmac('sha256', sessionSigningKey)
      .update(`${sessionId}.${expRaw}`, 'utf8')
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null;
    }

    const session = activeSessions.get(sessionId);
    if (!session || Date.now() >= session.expiresAtMs) {
      if (session) activeSessions.delete(sessionId);
      return null;
    }
    return session;
  }

  function createSessionForAccount(profile: {
    id: string;
    email: string;
    fullName: string;
    organization: string;
    clientOrgId: string;
    role: PortalRole;
    allowedScopes: PortalScope[];
    partnerCode: string;
    verifiedSinceIso: string;
    lastLoginIso: string;
  }): { token: string; expiresAtIso: string; user: PortalUserProfile } {
    pruneExpiredSessions();
    const sessionId = crypto.randomBytes(24).toString('base64url');
    const now = Date.now();
    const expiresAtMs = now + SESSION_TTL_MS;
    const session: ActivePortalSession = {
      sessionId,
      accountId: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      organization: profile.organization,
      clientOrgId: profile.clientOrgId,
      role: profile.role,
      allowedScopes: [...profile.allowedScopes],
      partnerCode: profile.partnerCode,
      verifiedSinceIso: profile.verifiedSinceIso,
      lastLoginIso: profile.lastLoginIso,
      createdAtMs: now,
      expiresAtMs,
    };
    activeSessions.set(sessionId, session);
    const token = signSessionToken(sessionId, expiresAtMs);
    return {
      token,
      expiresAtIso: new Date(expiresAtMs).toISOString(),
      user: sessionToUserProfile(session),
    };
  }

  function sessionToUserProfile(session: ActivePortalSession): PortalUserProfile {
    return {
      id: session.accountId,
      email: session.email,
      fullName: session.fullName,
      organization: session.organization,
      role: session.role,
      allowedScopes: [...session.allowedScopes],
      partnerCode: session.partnerCode,
      verifiedSinceIso: session.verifiedSinceIso,
      lastLoginIso: session.lastLoginIso,
    };
  }

  function checkRateBucket(key: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();
    for (const [k, bucket] of authRateBuckets) {
      if (now >= bucket.resetAt) {
        authRateBuckets.delete(k);
      }
    }
    const existing = authRateBuckets.get(key);
    if (!existing) {
      while (authRateBuckets.size >= AUTH_RATE_MAX_KEYS) {
        const oldest = authRateBuckets.keys().next().value;
        if (!oldest) break;
        authRateBuckets.delete(oldest);
      }
      authRateBuckets.set(key, { count: 1, resetAt: now + AUTH_RATE_WINDOW_MS });
      return { allowed: true, retryAfterSec: 0 };
    }
    if (existing.count >= AUTH_RATE_MAX_ATTEMPTS) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }
    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  }

  function requirePortalAuth(
    req: AuthenticatedPortalRequest,
    res: Response,
    next: NextFunction
  ): void {
    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in to the Client Portal.' });
      return;
    }
    const rawToken = authHeader.slice(7).trim();
    if (rawToken.length < 20 || rawToken.length > 512) {
      res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
      return;
    }
    const session = verifySessionToken(rawToken);
    if (!session) {
      res.status(401).json({ error: 'Your portal session has expired. Please sign in again.' });
      return;
    }
    req.portalSession = session;
    next();
  }

  function canAccessOrg(session: ActivePortalSession, targetOrgId: string): boolean {
    if (session.role === 'admin' || session.clientOrgId === '*') return true;
    return session.clientOrgId === targetOrgId;
  }

  function hasScope(session: ActivePortalSession, scope: PortalScope): boolean {
    if (session.role === 'admin') return true;
    return session.allowedScopes.includes(scope);
  }

  // Defensive security headers on all /api/portal routes
  router.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Public capability status (never leaks credentials, emails list, or secrets)
  router.get('/status', (_req: Request, res: Response) => {
    const envAdmin = getEnvAdminConfig();
    const pendingSetup = needsInitialSetup();
    res.status(200).json({
      authConfigured: !pendingSetup,
      needsInitialSetup: pendingSetup,
      envPasscodeOverride: envAdmin.configured,
      sessionTtlMinutes: SESSION_TTL_MINUTES,
      suggestedAdminEmail: '',
    });
  });

  // One-time atomic first-run admin bootstrap (locks itself permanently once claimed or env configured)
  router.post('/setup', checkSameOrigin, async (req: Request, res: Response) => {
    const ipLimit = checkRateBucket(`setup:${getClientIp(req)}`);
    if (!ipLimit.allowed) {
      res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
      res.status(429).json({ error: 'Too many setup attempts. Please wait a few minutes.' });
      return;
    }

    const envAdmin = getEnvAdminConfig();
    if (envAdmin.configured || setupClaimed || accountsByEmail.size > 0) {
      res.status(409).json({
        error: 'Portal administrator account is already configured. Please sign in instead.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;
    if (!body) {
      res.status(400).json({ error: 'Invalid setup request.' });
      return;
    }

    const fullName = sanitizeLine(body.fullName, 100);
    const organization = sanitizeLine(body.organization, 120) || 'Mahi Group · Najmat Group LLC';
    const email = sanitizeLine(body.email, 160).toLowerCase();
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter the administrator full name (at least 2 characters).' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Please enter a valid corporate email address.' });
      return;
    }
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Passcode must be between 8 and 128 characters long.' });
      return;
    }

    // Lock synchronously before awaiting scrypt to prevent concurrent double-claim races
    setupClaimed = true;
    try {
      const { saltHex, hashHex } = await hashPasswordScrypt(passcode);
      const nowIso = new Date().toISOString();
      const account: StoredPortalAccount = {
        id: `usr_${crypto.randomBytes(8).toString('hex')}`,
        email,
        fullName,
        organization,
        clientOrgId: '*',
        role: 'admin',
        allowedScopes: [...ALLOWED_SCOPES],
        partnerCode: 'MG-ADMIN-001',
        passwordSalt: saltHex,
        passwordHashHex: hashHex,
        verifiedSinceIso: nowIso,
        lastLoginIso: nowIso,
      };
      accountsByEmail.set(email, account);

      const sessionPayload = createSessionForAccount(account);
      console.info(`[portal/setup] Initial admin account initialized (code=${account.partnerCode})`);
      res.status(201).json(sessionPayload);
    } catch {
      setupClaimed = false;
      res.status(500).json({ error: 'Could not initialize portal account. Please retry.' });
    }
  });

  // Server-verified partner & admin sign-in (scrypt + constant-time verification)
  router.post('/login', checkSameOrigin, async (req: Request, res: Response) => {
    const ipKey = `login-ip:${getClientIp(req)}`;
    const ipLimit = checkRateBucket(ipKey);
    if (!ipLimit.allowed) {
      res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
      res.status(429).json({
        error: 'Too many sign-in attempts. Please wait before trying again.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;
    if (!body) {
      res.status(400).json({ error: 'Invalid sign-in payload.' });
      return;
    }

    const email = sanitizeLine(body.email, 160).toLowerCase();
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';

    if (!EMAIL_PATTERN.test(email) || passcode.length === 0 || passcode.length > 128) {
      res.status(401).json({ error: 'Invalid email address or passcode.' });
      return;
    }

    const acctLimit = checkRateBucket(`login-acct:${email}`);
    if (!acctLimit.allowed) {
      res.setHeader('Retry-After', String(acctLimit.retryAfterSec));
      res.status(429).json({
        error: 'Too many attempts for this account. Please wait before trying again.',
      });
      return;
    }

    if (needsInitialSetup()) {
      res.status(409).json({
        error: 'Portal administrator passcode has not been initialized yet.',
        needsInitialSetup: true,
      });
      return;
    }

    // Environment variable admin passcode ALWAYS overrides any claimed fallback admin hash
    const envAdmin = getEnvAdminConfig();
    if (envAdmin.configured && constantTimeCompareViaHmac(email, envAdmin.email, sessionSigningKey)) {
      const ok = constantTimeCompareViaHmac(passcode, envAdmin.passcode, sessionSigningKey);
      if (!ok) {
        res.status(401).json({ error: 'Invalid email address or passcode.' });
        return;
      }
      const nowIso = new Date().toISOString();
      const sessionPayload = createSessionForAccount({
        id: 'usr_env_admin',
        email: envAdmin.email,
        fullName: 'Managing Director · Executive Desk',
        organization: 'Mahi Group · Najmat Group LLC',
        clientOrgId: '*',
        role: 'admin',
        allowedScopes: [...ALLOWED_SCOPES],
        partnerCode: 'MG-EXEC-001',
        verifiedSinceIso: '2026-01-01T00:00:00.000Z',
        lastLoginIso: nowIso,
      });
      res.status(200).json(sessionPayload);
      return;
    }

    const account = accountsByEmail.get(email);
    if (!account) {
      // Perform dummy scrypt derivation so timing matches valid-email branch
      await hashPasswordScrypt(passcode, '00112233445566778899aabbccddeeff');
      res.status(401).json({ error: 'Invalid email address or passcode.' });
      return;
    }

    const valid = await verifyPasswordScrypt(
      passcode,
      account.passwordSalt,
      account.passwordHashHex
    );
    if (!valid) {
      res.status(401).json({ error: 'Invalid email address or passcode.' });
      return;
    }

    account.lastLoginIso = new Date().toISOString();
    const sessionPayload = createSessionForAccount(account);
    res.status(200).json(sessionPayload);
  });

  // Revoke active server-side session
  router.post(
    '/logout',
    checkSameOrigin,
    requirePortalAuth,
    (req: AuthenticatedPortalRequest, res: Response) => {
      if (req.portalSession) {
        activeSessions.delete(req.portalSession.sessionId);
      }
      res.status(200).json({ ok: true });
    }
  );

  // Public client/partner verification request (never grants automatic login)
  router.post('/request-access', checkSameOrigin, (req: Request, res: Response) => {
    const ipLimit = checkRateBucket(`req-access:${getClientIp(req)}`);
    if (!ipLimit.allowed) {
      res.setHeader('Retry-After', String(ipLimit.retryAfterSec));
      res.status(429).json({
        error: 'Too many access requests submitted recently. Please try again later.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;
    if (!body) {
      res.status(400).json({ error: 'Invalid access request payload.' });
      return;
    }

    const companyName = sanitizeLine(body.companyName, 120);
    const contactName = sanitizeLine(body.contactName, 100);
    const email = sanitizeLine(body.email, 160).toLowerCase();
    const phone = sanitizeLine(body.phone, 30);
    const contractRef = sanitizeLine(body.contractRef, 48);
    const rawScopes = Array.isArray(body.requestedScopes) ? body.requestedScopes : [];

    if (companyName.length < 2) {
      res.status(400).json({ error: 'Please enter your company or organization name.' });
      return;
    }
    if (contactName.length < 2) {
      res.status(400).json({ error: 'Please enter the authorized contact name.' });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      res.status(400).json({ error: 'Please enter a valid work email address.' });
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (!PHONE_PATTERN.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
      res.status(400).json({ error: 'Please enter a valid contact phone number.' });
      return;
    }
    if (contractRef && !REF_PATTERN.test(contractRef)) {
      res.status(400).json({ error: 'Contract reference contains invalid characters.' });
      return;
    }

    const requestedScopes = rawScopes.filter(
      (s): s is PortalScope => typeof s === 'string' && (ALLOWED_SCOPES as readonly string[]).includes(s)
    );
    if (requestedScopes.length === 0) {
      res.status(400).json({ error: 'Select at least one tracking module to request access for.' });
      return;
    }

    const submittedAtIso = new Date().toISOString();
    const referenceId = `ME-PORTAL-${submittedAtIso.slice(0, 4)}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    if (accessRequests.length >= MAX_ACCESS_REQUESTS) {
      accessRequests.shift();
    }
    accessRequests.push({
      referenceId,
      companyName,
      contactName,
      email,
      phone,
      contractRef,
      requestedScopes,
      submittedAtIso,
    });

    console.info(`[portal/request-access] Queued ref=${referenceId} scopes=${requestedScopes.join(',')}`);
    res.status(201).json({
      ok: true,
      referenceId,
      submittedAtIso,
      contactDeskEmail: 'info@mahi-group.com',
    });
  });

  // Protected live workspace overview (strictly scoped by role, org, and division scopes)
  router.get('/overview', requirePortalAuth, (req: AuthenticatedPortalRequest, res: Response) => {
    const session = req.portalSession!;
    syncSequence += 1;

    const visibleBatches = hasScope(session, 'manpower')
      ? manpowerBatches.filter((b) => canAccessOrg(session, b.clientOrgId))
      : [];
    const visibleShipments = hasScope(session, 'vehicle-shipping')
      ? vehicleShipments.filter((s) => canAccessOrg(session, s.clientOrgId))
      : [];
    const visibleEscrow = hasScope(session, 'escrow')
      ? escrowDocuments.filter((d) => canAccessOrg(session, d.clientOrgId))
      : [];

    const totalDeployed = visibleBatches.reduce((sum, b) => sum + b.deployedCount, 0);
    const totalPipelineHeadcount = visibleBatches.reduce((sum, b) => sum + b.totalHeadcount, 0);
    const activeShipmentsList = visibleShipments.filter((s) => s.stage !== 'delivered');
    const vehiclesInTransit = activeShipmentsList.reduce((sum, s) => sum + s.unitCount, 0);
    const verifiedEscrowCount = visibleEscrow.filter(
      (d) => d.status === 'verified' || d.status === 'released'
    ).length;
    const pendingActionCount =
      visibleEscrow.filter((d) => d.status === 'pending-countersign').length +
      visibleShipments.filter((s) => !s.acknowledgedByClient && s.stage !== 'delivered').length;

    res.status(200).json({
      serverTimeIso: new Date().toISOString(),
      syncSequence,
      user: sessionToUserProfile(session),
      summary: {
        activeBatches: visibleBatches.filter((b) => b.stage !== 'deployed').length,
        totalDeployed,
        totalPipelineHeadcount,
        activeShipments: activeShipmentsList.length,
        vehiclesInTransit,
        escrowDocumentsCount: visibleEscrow.length,
        verifiedEscrowCount,
        pendingActionCount,
      },
      manpowerBatches: visibleBatches,
      vehicleShipments: visibleShipments,
      escrowDocuments: visibleEscrow,
    });
  });

  // Post a partner dispatch instruction note on a mobilization batch
  router.post(
    '/manpower/:batchId/note',
    checkSameOrigin,
    requirePortalAuth,
    (req: AuthenticatedPortalRequest, res: Response) => {
      const session = req.portalSession!;
      if (!hasScope(session, 'manpower')) {
        res.status(403).json({ error: 'Your account does not have Manpower Mobilization access.' });
        return;
      }

      const batchId = sanitizeLine(req.params.batchId, 40);
      const batch = manpowerBatches.find((b) => b.id === batchId);
      if (!batch) {
        res.status(404).json({ error: 'Mobilization batch not found.' });
        return;
      }
      if (!canAccessOrg(session, batch.clientOrgId)) {
        res.status(403).json({ error: 'You are not authorized to update this mobilization batch.' });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : null;
      const text = sanitizeNoteText(body?.text, 400);
      if (text.length < 4) {
        res.status(400).json({ error: 'Please enter a dispatch instruction (at least 4 characters).' });
        return;
      }

      const nowIso = new Date().toISOString();
      const note = {
        id: `note-${crypto.randomBytes(4).toString('hex')}`,
        authorName: session.fullName,
        authorOrg: session.organization,
        text,
        createdAtIso: nowIso,
      };
      batch.notes.unshift(note);
      if (batch.notes.length > MAX_NOTES_PER_BATCH) {
        batch.notes.length = MAX_NOTES_PER_BATCH;
      }
      batch.updatedAtIso = nowIso;

      res.status(201).json({ ok: true, batch });
    }
  );

  // Acknowledge a vehicle shipping port/customs update
  router.post(
    '/shipments/:shipmentId/acknowledge',
    checkSameOrigin,
    requirePortalAuth,
    (req: AuthenticatedPortalRequest, res: Response) => {
      const session = req.portalSession!;
      if (!hasScope(session, 'vehicle-shipping')) {
        res.status(403).json({ error: 'Your account does not have Vehicle Shipping access.' });
        return;
      }

      const shipmentId = sanitizeLine(req.params.shipmentId, 40);
      const shipment = vehicleShipments.find((s) => s.id === shipmentId);
      if (!shipment) {
        res.status(404).json({ error: 'Vehicle shipment not found.' });
        return;
      }
      if (!canAccessOrg(session, shipment.clientOrgId)) {
        res.status(403).json({ error: 'You are not authorized to update this shipment.' });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : null;
      const note = sanitizeNoteText(body?.note, 280);
      const nowIso = new Date().toISOString();

      shipment.acknowledgedByClient = true;
      shipment.acknowledgedAtIso = nowIso;
      shipment.acknowledgedNote =
        note || `ETA & customs update confirmed by ${session.fullName} (${session.partnerCode}).`;
      shipment.updatedAtIso = nowIso;

      res.status(200).json({ ok: true, shipment });
    }
  );

  // Issue server-verified audit stamp & log download of a real estate escrow document
  router.post(
    '/escrow/:docId/download-receipt',
    checkSameOrigin,
    requirePortalAuth,
    (req: AuthenticatedPortalRequest, res: Response) => {
      const session = req.portalSession!;
      if (!hasScope(session, 'escrow')) {
        res.status(403).json({ error: 'Your account does not have Escrow Vault access.' });
        return;
      }

      const docId = sanitizeLine(req.params.docId, 40);
      const doc = escrowDocuments.find((d) => d.id === docId);
      if (!doc) {
        res.status(404).json({ error: 'Escrow document not found.' });
        return;
      }
      if (!canAccessOrg(session, doc.clientOrgId)) {
        res.status(403).json({ error: 'You are not authorized to access this escrow document.' });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : null;
      const rawAction = sanitizeLine(body?.action, 32);
      const action: EscrowAuditEvent['action'] =
        rawAction === 'countersign-flagged' && doc.status === 'pending-countersign'
          ? 'countersign-flagged'
          : 'verified-download';

      const nowIso = new Date().toISOString();
      const auditId = `AUD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const auditEvent: EscrowAuditEvent = {
        auditId,
        actorName: session.fullName,
        actorOrg: session.organization,
        action,
        timestampIso: nowIso,
      };
      doc.auditLog.unshift(auditEvent);
      if (doc.auditLog.length > MAX_AUDIT_EVENTS_PER_DOC) {
        doc.auditLog.length = MAX_AUDIT_EVENTS_PER_DOC;
      }
      if (action === 'countersign-flagged') {
        doc.status = 'verified';
      }
      doc.updatedAtIso = nowIso;

      const watermarkStamp = `VERIFIED ${auditId} · ${session.partnerCode} · ${nowIso.slice(0, 19).replace('T', ' ')} UTC`;
      res.status(200).json({
        ok: true,
        auditEvent,
        watermarkStamp,
        document: doc,
      });
    }
  );

  // Admin-only: list verified portal partner accounts (strictly non-secret fields)
  router.get('/partners', requirePortalAuth, (req: AuthenticatedPortalRequest, res: Response) => {
    const session = req.portalSession!;
    if (session.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges are required.' });
      return;
    }

    const list: PortalPartnerSummary[] = [];
    const envAdmin = getEnvAdminConfig();
    if (envAdmin.configured) {
      list.push({
        id: 'usr_env_admin',
        email: envAdmin.email,
        fullName: 'Managing Director · Executive Desk',
        organization: 'Mahi Group · Najmat Group LLC',
        clientOrgId: '*',
        role: 'admin',
        allowedScopes: [...ALLOWED_SCOPES],
        partnerCode: 'MG-EXEC-001',
        verifiedSinceIso: '2026-01-01T00:00:00.000Z',
        lastLoginIso: session.accountId === 'usr_env_admin' ? session.lastLoginIso : '',
        isEnvManaged: true,
      });
    }

    for (const acct of accountsByEmail.values()) {
      list.push({
        id: acct.id,
        email: acct.email,
        fullName: acct.fullName,
        organization: acct.organization,
        clientOrgId: acct.clientOrgId,
        role: acct.role,
        allowedScopes: [...acct.allowedScopes],
        partnerCode: acct.partnerCode,
        verifiedSinceIso: acct.verifiedSinceIso,
        lastLoginIso: acct.lastLoginIso,
      });
    }

    res.status(200).json({
      partners: list,
      organizations: [
        { id: '*', label: 'All Client Dossiers (Admin)' },
        { id: 'org-najmat-dubai', label: 'Najmat Group LLC (Dubai)' },
        { id: 'org-albayan-ksa', label: 'Al-Bayan Infrastructure JV' },
        { id: 'org-gulf-prime', label: 'Gulf Prime Hospitality Partners' },
      ],
      pendingAccessRequestsCount: accessRequests.length,
    });
  });

  // Admin-only: provision a new verified client or partner account (scrypt hashed)
  router.post(
    '/partners',
    checkSameOrigin,
    requirePortalAuth,
    async (req: AuthenticatedPortalRequest, res: Response) => {
      const session = req.portalSession!;
      if (session.role !== 'admin') {
        res.status(403).json({ error: 'Administrator privileges are required.' });
        return;
      }

      if (accountsByEmail.size >= MAX_STORED_ACCOUNTS) {
        res.status(429).json({ error: 'Maximum partner account limit reached for this session.' });
        return;
      }

      const body =
        req.body && typeof req.body === 'object' && !Array.isArray(req.body)
          ? (req.body as Record<string, unknown>)
          : null;
      if (!body) {
        res.status(400).json({ error: 'Invalid partner account payload.' });
        return;
      }

      const fullName = sanitizeLine(body.fullName, 100);
      const organization = sanitizeLine(body.organization, 120);
      const email = sanitizeLine(body.email, 160).toLowerCase();
      const passcode = typeof body.passcode === 'string' ? body.passcode : '';
      const rawRole = sanitizeLine(body.role, 16);
      const role: PortalRole = ALLOWED_ROLES.has(rawRole) ? (rawRole as PortalRole) : 'client';
      const rawOrgId = sanitizeLine(body.clientOrgId, 40);
      const allowedOrgIds = new Set([
        '*',
        'org-najmat-dubai',
        'org-albayan-ksa',
        'org-gulf-prime',
      ]);
      const clientOrgId =
        role === 'admin'
          ? '*'
          : allowedOrgIds.has(rawOrgId) && rawOrgId !== '*'
            ? rawOrgId
            : 'org-najmat-dubai';

      const rawScopes = Array.isArray(body.allowedScopes) ? body.allowedScopes : [];
      const allowedScopes: PortalScope[] =
        role === 'admin'
          ? [...ALLOWED_SCOPES]
          : rawScopes.filter(
              (s): s is PortalScope =>
                typeof s === 'string' && (ALLOWED_SCOPES as readonly string[]).includes(s)
            );

      if (fullName.length < 2) {
        res.status(400).json({ error: 'Please enter the partner full name.' });
        return;
      }
      if (organization.length < 2) {
        res.status(400).json({ error: 'Please enter the organization name.' });
        return;
      }
      if (!EMAIL_PATTERN.test(email)) {
        res.status(400).json({ error: 'Please enter a valid work email address.' });
        return;
      }
      if (passcode.length < 8 || passcode.length > 128) {
        res.status(400).json({ error: 'Temporary passcode must be 8–128 characters long.' });
        return;
      }
      if (allowedScopes.length === 0) {
        res.status(400).json({ error: 'Assign at least one portal module scope.' });
        return;
      }
      const envAdmin = getEnvAdminConfig();
      if (accountsByEmail.has(email) || (envAdmin.configured && email === envAdmin.email)) {
        res.status(409).json({ error: 'A verified account with this email already exists.' });
        return;
      }

      const { saltHex, hashHex } = await hashPasswordScrypt(passcode);
      const nowIso = new Date().toISOString();
      const seqNum = String(accountsByEmail.size + 2).padStart(3, '0');
      const partnerCode =
        role === 'admin'
          ? `MG-ADMIN-${seqNum}`
          : role === 'partner'
            ? `MG-PTR-${seqNum}`
            : `MG-CLT-${seqNum}`;

      const account: StoredPortalAccount = {
        id: `usr_${crypto.randomBytes(8).toString('hex')}`,
        email,
        fullName,
        organization,
        clientOrgId,
        role,
        allowedScopes,
        partnerCode,
        passwordSalt: saltHex,
        passwordHashHex: hashHex,
        verifiedSinceIso: nowIso,
        lastLoginIso: '',
      };
      accountsByEmail.set(email, account);

      const summary: PortalPartnerSummary = {
        id: account.id,
        email: account.email,
        fullName: account.fullName,
        organization: account.organization,
        clientOrgId: account.clientOrgId,
        role: account.role,
        allowedScopes: [...account.allowedScopes],
        partnerCode: account.partnerCode,
        verifiedSinceIso: account.verifiedSinceIso,
        lastLoginIso: account.lastLoginIso,
      };
      res.status(201).json({ ok: true, partner: summary });
    }
  );

  return router;
}
