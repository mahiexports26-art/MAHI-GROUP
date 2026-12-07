import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSignature,
  Handshake,
  MessageSquareText,
  Pause,
  Play,
  Truck,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
} from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';

export type LifecycleTrackId = 'standard' | DivisionId;

interface StageDetail {
  id: string;
  index: string;
  shortTitle: string;
  title: string;
  windowLabel: string;
  cumulativeDayLabel: string;
  summary: string;
  deliverables: string[];
  clientInput: string;
  documentation: string;
  exitGate: string;
  slaMetric: string;
  ownerDesk: string;
  ownerName: string;
}

interface TrackDefinition {
  id: LifecycleTrackId;
  totalDurationLabel: string;
  slaSummary: string;
  inquiryDivision?: DivisionId;
  stages: StageDetail[];
}

const STAGE_ICONS = [
  MessageSquareText,
  ClipboardCheck,
  FileSignature,
  Truck,
  Handshake,
] as const;

const TRACK_DEFINITIONS: Record<LifecycleTrackId, TrackDefinition> = {
  standard: {
    id: 'standard',
    totalDurationLabel: '14 – 30 Days Typical',
    slaSummary: '98.4% milestone adherence',
    stages: [
      {
        id: 'inquiry',
        index: '01',
        shortTitle: 'Inquiry',
        title: '01. Inquiry & Scope Intake',
        windowLabel: 'Day 0 – 24 hrs',
        cumulativeDayLabel: 'Day 1',
        summary:
          'Every engagement starts with a direct brief logged through our Consultation Desk, phone line, or WhatsApp channel. A senior desk coordinator validates your objectives, location corridor, currency preference, and target schedule.',
        deliverables: [
          'Unique Mahi Group tracking reference code issued',
          'Initial scope classification and division lead assignment',
          'Indicative budget band converted to INR, USD, or AED',
          'Discovery call or site briefing slot confirmed',
        ],
        clientInput: 'Project brief, target dates, location, and volume or asset criteria',
        documentation: 'Intake Summary & Reference Receipt (ME-2026-XXXX)',
        exitGate: 'Signed-off scope brief with assigned division head and next-step date.',
        slaMetric: '< 4 hr first response',
        ownerDesk: 'Central Consultation Desk',
        ownerName: `${DIRECTOR_CONTACT.name} (${DIRECTOR_CONTACT.role})`,
      },
      {
        id: 'diligence',
        index: '02',
        shortTitle: 'Due Diligence',
        title: '02. Feasibility & Due Diligence',
        windowLabel: 'Days 2 – 5',
        cumulativeDayLabel: 'Day 5',
        summary:
          'Specialist teams audit technical, legal, and operational constraints before quoting. Depending on the division, this includes trade skill matrices, land title verification, cold-chain lot grading, or multi-point vehicle inspection.',
        deliverables: [
          'On-ground site, asset, or vendor verification completed',
          'Regulatory and statutory compliance checklist prepared',
          'Cross-border customs, visa, or escrow timeline mapped',
          'Risk factors and alternative options documented',
        ],
        clientInput: 'Site access, statutory requirements, or shortlist preferences',
        documentation: 'Feasibility Brief & Compliance Verification Sheet',
        exitGate: 'Clear legal, technical, and availability green light across all items.',
        slaMetric: '100% pre-quote verification',
        ownerDesk: 'Advisory & Operations Audit',
        ownerName: `${DIRECTOR_CONTACT.name} · Regional Desk Leads`,
      },
      {
        id: 'proposal',
        index: '03',
        shortTitle: 'Proposal & SLA',
        title: '03. Commercial Proposal & SLA Lock',
        windowLabel: 'Days 5 – 8',
        cumulativeDayLabel: 'Day 8',
        summary:
          'You receive an itemized commercial proposal with locked unit pricing, GST or export duties, milestone payment schedule, and measurable service-level commitments. Terms are finalized before mobilization begins.',
        deliverables: [
          'Itemized quote in preferred billing currency with validity window',
          'Master service agreement, MoU, or sale deed schedule',
          'Named escalation matrix and reporting cadence',
          'Milestone calendar synced with your internal stakeholders',
        ],
        clientInput: 'Commercial approval, purchase order, and KYC / corporate documentation',
        documentation: 'Executed Agreement, Tax Invoice Schedule & SLA Charter',
        exitGate: 'Countersigned mandate and mobilization advance cleared.',
        slaMetric: 'Zero hidden surcharge guarantee',
        ownerDesk: 'Commercial & Legal Desk',
        ownerName: `${DIRECTOR_CONTACT.name} (${DIRECTOR_CONTACT.role})`,
      },
      {
        id: 'execution',
        index: '04',
        shortTitle: 'Mobilization',
        title: '04. Execution, Sourcing & Mobilization',
        windowLabel: 'Days 9 – 18',
        cumulativeDayLabel: 'Day 18',
        summary:
          'Operational desks execute against the locked schedule with structured progress checkpoints. Crews undergo safety and trade screening, property deeds move to registration, exports clear APEDA inspection, or vehicles enter enclosed transit.',
        deliverables: [
          'Dedicated ground supervisor overseeing daily progress',
          'Pre-dispatch quality, medical, or legal clearance certificates',
          'Proactive milestone updates shared via email and WhatsApp',
          'Contingency buffer maintained for critical-path items',
        ],
        clientInput: 'Milestone sign-offs and receiving-site readiness confirmation',
        documentation: 'Pre-Delivery Inspection Report & Clearance Pack',
        exitGate: 'All statutory, quality, and transit checks passed for handover.',
        slaMetric: '48-hr checkpoint updates',
        ownerDesk: 'India & GCC Execution Hubs',
        ownerName: `Bengaluru HQ · ${DUBAI_OFFICE_CONTACT.company}`,
      },
      {
        id: 'delivery',
        index: '05',
        shortTitle: 'Delivery',
        title: '05. Onboarding, Handover & Aftercare',
        windowLabel: 'Day 19+ · Ongoing',
        cumulativeDayLabel: 'Handover',
        summary:
          'Formal handover closes the mobilization phase and opens ongoing account stewardship. We transition teams into site attendance and PF/ESIC payroll, register possession keys, or verify port arrival—backed by continuous leadership support.',
        deliverables: [
          'Formal handover dossier with warranties, deeds, or crew rosters',
          'On-site orientation and supervisor integration completed',
          'Monthly statutory compliance, yield, or service review logs',
          'Direct priority line for scaling, replacements, or repeat orders',
        ],
        clientInput: 'Completion acceptance sign-off and feedback review',
        documentation: 'Handover Certificate & Post-Delivery Support Charter',
        exitGate: 'Operational stability confirmed with ongoing SLA desk active.',
        slaMetric: 'Dedicated post-handover lead',
        ownerDesk: 'Client Stewardship Desk',
        ownerName: `${DIRECTOR_CONTACT.name} (${DIRECTOR_CONTACT.phoneDisplay})`,
      },
    ],
  },
  manpower: {
    id: 'manpower',
    totalDurationLabel: '14 – 28 Days Mobilization',
    slaSummary: '48-hr shortlist SLA',
    inquiryDivision: 'manpower',
    stages: [
      {
        id: 'inquiry',
        index: '01',
        shortTitle: 'Brief & Roster',
        title: '01. Workforce Demand & Trade Intake',
        windowLabel: 'Day 0 – 24 hrs',
        cumulativeDayLabel: 'Day 1',
        summary:
          'Define required headcount, trade categories (MEP, HVAC, CNC, warehousing, security, or facility ops), shift patterns, accommodation norms, and site location in Bengaluru, pan-India, or the UAE/GCC corridor.',
        deliverables: [
          'Structured trade matrix with skill grades and certifications',
          'Shift coverage plan and supervisor-to-crew ratio',
          'Indicative monthly cost-to-company sheet in INR, USD, or AED',
          'Mobilization start date locked with recruiting cell',
        ],
        clientInput: 'Headcount per trade, site address, safety gear & shift specs',
        documentation: 'Manpower Requisition Brief & Wage Benchmark',
        exitGate: 'Approved headcount count and mandatory trade certification list.',
        slaMetric: 'Same-day roster estimate',
        ownerDesk: 'Manpower Mobilization Desk',
        ownerName: `${DIRECTOR_CONTACT.name} · ${DUBAI_OFFICE_CONTACT.contactName}`,
      },
      {
        id: 'diligence',
        index: '02',
        shortTitle: 'Screening',
        title: '02. Trade Testing & Background Vetting',
        windowLabel: 'Days 2 – 7',
        cumulativeDayLabel: 'Day 7',
        summary:
          'Candidates are drawn from our verified bench and trade-tested on practical site tasks. Every worker completes identity verification, reference checks, prior safety record review, and medical fitness screening.',
        deliverables: [
          'Practical trade assessment videos and supervisor scorecards',
          'Aadhaar / passport KYC and police verification checks',
          'Pre-employment medical and occupational fitness clearance',
          'Standby reserve pool (15% buffer) pre-qualified',
        ],
        clientInput: 'Optional technical interview for lead engineers or foremen',
        documentation: 'Verified Candidate Dossier & Trade Test Logs',
        exitGate: 'Client sign-off on shortlisted primary and reserve crew members.',
        slaMetric: '48-hr initial shortlist',
        ownerDesk: 'Trade Testing & Vetting Cell',
        ownerName: `${DIRECTOR_CONTACT.name} (${DIRECTOR_CONTACT.role})`,
      },
      {
        id: 'proposal',
        index: '03',
        shortTitle: 'Contract & SLA',
        title: '03. Statutory Rate Card & SLA Agreement',
        windowLabel: 'Days 7 – 10',
        cumulativeDayLabel: 'Day 10',
        summary:
          'Transparent all-inclusive rate cards detail base wages, PF, ESIC, gratuity, workmen compensation, PPE kit, and overtime rules—or visa and airfare milestones for Dubai/GCC deployments—under one compliant master contract.',
        deliverables: [
          'Fully compliant wage breakup (PF, ESIC, bonus, GST itemized)',
          'Replacement guarantee clause for attrition or non-fit',
          'Attendance cut-off, payroll date, and billing cycle terms',
          'Dedicated site compliance and safety governance SLA',
        ],
        clientInput: 'Purchase order, CLRA principal employer registration details',
        documentation: 'Master Staffing Agreement & Statutory Rate Card',
        exitGate: 'Signed deployment agreement and statutory onboarding authorization.',
        slaMetric: '100% PF/ESIC compliance',
        ownerDesk: 'Compliance & Payroll Desk',
        ownerName: `${DIRECTOR_CONTACT.name} · Bengaluru HQ`,
      },
      {
        id: 'execution',
        index: '04',
        shortTitle: 'Mobilization',
        title: '04. Visa, PPE & Site Mobilization',
        windowLabel: 'Days 11 – 21',
        cumulativeDayLabel: 'Day 21',
        summary:
          'Selected crews receive uniforms, safety boots, helmets, ID badges, UAN/ESIC registration, and pre-deployment toolbox safety orientation. For GCC mandates, Najmat Group LLC coordinates visa stamping, attestation, and flight routing.',
        deliverables: [
          'Uniform, PPE kit, and site-access ID issuance completed',
          'Active ESIC card and PF UAN generated prior to day one',
          'Transport, housing, and GCC visa logistics finalized',
          'Supervisor briefing aligned with client HSE protocols',
        ],
        clientInput: 'Gate-pass list approval and HSE induction schedule',
        documentation: 'Mobilization Manifest & Safety Clearance Pack',
        exitGate: 'Full batch medically, legally, and logistically cleared to report.',
        slaMetric: 'Zero unverified gate entries',
        ownerDesk: 'Logistics & GCC Operations',
        ownerName: `${DUBAI_OFFICE_CONTACT.company} · ${DUBAI_OFFICE_CONTACT.cityCountry}`,
      },
      {
        id: 'delivery',
        index: '05',
        shortTitle: 'Onboarding',
        title: '05. Site Onboarding & Monthly Governance',
        windowLabel: 'Day 22+ · Ongoing',
        cumulativeDayLabel: 'Live Roster',
        summary:
          'Crews report on site accompanied by a Mahi Group coordinator for biometric enrollment and workstation handover. Post-deployment, we manage timely payroll, monthly statutory challans, and rapid 72-hour replacement coverage.',
        deliverables: [
          'On-site deployment sign-off and shift attendance tracker',
          'Monthly PF/ESIC electronic challan copies attached to invoices',
          'Quarterly retention review and upskilling recommendations',
          '72-hour backfill commitment from pre-vetted reserve bench',
        ],
        clientInput: 'Monthly verified muster roll and supervisor feedback',
        documentation: 'Attendance Audit, Payroll Register & Statutory Challans',
        exitGate: 'Full shift productivity achieved with live SLA monitoring.',
        slaMetric: '72-hr replacement SLA',
        ownerDesk: 'Managed Workforce Support',
        ownerName: `${DIRECTOR_CONTACT.name} (${DIRECTOR_CONTACT.phoneDisplay})`,
      },
    ],
  },
  'real-estate': {
    id: 'real-estate',
    totalDurationLabel: '15 – 45 Days Transaction',
    slaSummary: '30-yr title trace audit',
    inquiryDivision: 'real-estate',
    stages: [
      {
        id: 'inquiry',
        index: '01',
        shortTitle: 'Brief & Yield',
        title: '01. Investment Brief & Corridor Alignment',
        windowLabel: 'Days 1 – 2',
        cumulativeDayLabel: 'Day 2',
        summary:
          'Clarify your acquisition or leasing goal—capital appreciation plots along NH-44 Airport Corridor, Aerospace Park villa land, Grade-A office floors, or Dubai commercial investments—along with budget and holding horizon.',
        deliverables: [
          'Shortlist of 3–5 verified on-market and off-market properties',
          'Comparative price-per-sq-ft benchmark across micro-markets',
          'Projected rental yield and 5-year appreciation snapshot',
          'Virtual 360° walkthrough access plus physical visit itinerary',
        ],
        clientInput: 'Capital band, preferred corridor, zoning type, and horizon',
        documentation: 'Curated Property Shortlist & Corridor Brief',
        exitGate: 'Client selects priority parcels or floors for detailed audit.',
        slaMetric: '24-hr curated shortlist',
        ownerDesk: 'Real Estate Advisory Desk',
        ownerName: `${REAL_ESTATE_BDM_CONTACT.name} (${REAL_ESTATE_BDM_CONTACT.role})`,
      },
      {
        id: 'diligence',
        index: '02',
        shortTitle: 'Title Audit',
        title: '02. Site Inspection & Legal Title Audit',
        windowLabel: 'Days 3 – 12',
        cumulativeDayLabel: 'Day 12',
        summary:
          'Independent legal counsel and land surveyors verify clear, marketable title before you commit capital. We audit mother deeds, encumbrance certificates, RERA/BIAPPA/BDA approvals, tax receipts, and physical boundaries.',
        deliverables: [
          '30-year chain of title and Encumbrance Certificate (EC) trace',
          'Zoning, DC conversion, Khata, and RERA compliance check',
          'Physical boundary survey and road-access confirmation',
          'Independent fair-market valuation report',
        ],
        clientInput: 'Preferred site visit date (in-person or NRI video walkthrough)',
        documentation: 'Legal Opinion Pack & Boundary Survey Report',
        exitGate: 'Clean legal opinion confirming zero litigation or hidden liens.',
        slaMetric: '100% clear-title filter',
        ownerDesk: 'Legal & Land Verification',
        ownerName: `${REAL_ESTATE_BDM_CONTACT.name} · Panel Advocates`,
      },
      {
        id: 'proposal',
        index: '03',
        shortTitle: 'Negotiation',
        title: '03. Valuation, Negotiation & MoU Lock',
        windowLabel: 'Days 13 – 20',
        cumulativeDayLabel: 'Day 20',
        summary:
          'We represent your commercial interest directly with landowners, developers, or institutional landlords to lock clean pricing, payment tranches, fit-out rent-free periods, and protective exit terms.',
        deliverables: [
          'Term sheet covering price, stamp duty, and registration split',
          'Draft Sale Agreement or Commercial Lease Deed vetted',
          'Bank financing / LTV coordination sheet if leveraged',
          'Escrow or staged milestone payout calendar',
        ],
        clientInput: 'Approval of final price ceiling and payment milestone split',
        documentation: 'Signed Term Sheet / Agreement to Sell (MoU)',
        exitGate: 'Executed MoU with locked price and refundable contingency clause.',
        slaMetric: '3.2%–4.5% avg. sourcing edge',
        ownerDesk: 'Transaction Advisory',
        ownerName: `${REAL_ESTATE_BDM_CONTACT.name} (${REAL_ESTATE_BDM_CONTACT.phoneDisplay})`,
      },
      {
        id: 'execution',
        index: '04',
        shortTitle: 'Registration',
        title: '04. Documentation, Escrow & Registration',
        windowLabel: 'Days 21 – 38',
        cumulativeDayLabel: 'Day 38',
        summary:
          'Our transaction coordinators handle stamp duty calculation, sub-registrar appointment booking, TDS/NRI FEMA compliance filings, bank disbursement coordination, and witnessed execution of the deed.',
        deliverables: [
          'Stamp duty, registration challan, and Form 26QB filing',
          'Sub-registrar slot booking and in-person/PoA execution support',
          'Original title deed collection and digital scan archive',
          'Utility, society, or industrial park transfer applications',
        ],
        clientInput: 'PAN / KYC documents, PoA (for overseas NRI buyers), final disbursement',
        documentation: 'Registered Sale / Lease Deed & Tax Payment Receipts',
        exitGate: 'Deed formally registered with government receipt issued.',
        slaMetric: 'End-to-end NRI PoA desk',
        ownerDesk: 'Registration & Closing Desk',
        ownerName: `${REAL_ESTATE_BDM_CONTACT.name} · ${DIRECTOR_CONTACT.name}`,
      },
      {
        id: 'delivery',
        index: '05',
        shortTitle: 'Handover',
        title: '05. Possession, Khata & Asset Management',
        windowLabel: 'Days 39 – 45+',
        cumulativeDayLabel: 'Possession',
        summary:
          'Complete physical possession, key handover, e-Khata mutation, and optional post-acquisition support including fencing, tenant sourcing, lease renewals, and long-term portfolio resale guidance.',
        deliverables: [
          'Physical site handover & GPS boundary photographic log',
          'Khata / property tax mutation tracking completed',
          'Optional commercial leasing or facility crew onboarding',
          'Annual corridor valuation update upon request',
        ],
        clientInput: 'Possession acknowledgement and post-closing management choice',
        documentation: 'Possession Certificate, Complete Original Deed Binder',
        exitGate: 'Registered, mutated asset delivered with ongoing advisory access.',
        slaMetric: 'Lifetime advisory record',
        ownerDesk: 'Real Estate Stewardship',
        ownerName: `${REAL_ESTATE_BDM_CONTACT.name} (${REAL_ESTATE_BDM_CONTACT.phoneDisplay})`,
      },
    ],
  },
  'premium-cars': {
    id: 'premium-cars',
    totalDurationLabel: '2 – 10 Days Delivery',
    slaSummary: '160-point luxury audit',
    inquiryDivision: 'premium-cars',
    stages: [
      {
        id: 'inquiry',
        index: '01',
        shortTitle: 'Specification',
        title: '01. Model, Rental or Transport Inquiry',
        windowLabel: 'Hours 0 – 6',
        cumulativeDayLabel: 'Day 1',
        summary:
          'Share the exact flagship model, trim, acquisition mode (outright purchase, import, corporate chauffeur rental, or inter-city enclosed carrier transfer), and target delivery city across India or Dubai.',
        deliverables: [
          'Live availability match from Bengaluru & partner collections',
          '360° camera video walkaround and high-res spec dossier',
          'Transparent landed pricing, daily/monthly rental, or carrier fee',
          'Immediate consultation with Shahid Pasha',
        ],
        clientInput: 'Model preference, purchase vs. rental mode, and delivery city',
        documentation: 'Vehicle Spec Sheet & Live Quote Reference',
        exitGate: 'Confirmed shortlist vehicle(s) held for physical inspection.',
        slaMetric: '< 2 hr concierge reply',
        ownerDesk: 'Premium Cars Desk',
        ownerName: `${PREMIUM_CARS_CONTACT.name} (${PREMIUM_CARS_CONTACT.role})`,
      },
      {
        id: 'diligence',
        index: '02',
        shortTitle: 'Inspection',
        title: '02. 160-Point Inspection & History Audit',
        windowLabel: 'Days 1 – 3',
        cumulativeDayLabel: 'Day 3',
        summary:
          'Every luxury vehicle undergoes paint-depth readings, OBD diagnostic scans, authorized-dealer service history verification, accident/flood checks, insurance record review, and RTO hypothecation verification.',
        deliverables: [
          'OBD mechanical & suspension health diagnostic printout',
          'Authorized dealer service history log and mileage verification',
          'RTO NOC, hypothecation closure, and challan clearance check',
          'Live video call walkthrough or private viewing session',
        ],
        clientInput: 'Private viewing attendance or remote video sign-off',
        documentation: '160-Point Inspection Report & History Dossier',
        exitGate: 'Client confirms vehicle condition meets flagship standard.',
        slaMetric: 'Verified odometer & service log',
        ownerDesk: 'Automotive Technical Team',
        ownerName: `${PREMIUM_CARS_CONTACT.name} (${PREMIUM_CARS_CONTACT.phoneDisplay})`,
      },
      {
        id: 'proposal',
        index: '03',
        shortTitle: 'Agreement',
        title: '03. Booking, RTO & Transit Lock',
        windowLabel: 'Days 3 – 4',
        cumulativeDayLabel: 'Day 4',
        summary:
          'Lock the vehicle off-market with an itemized invoice covering transfer fees, comprehensive zero-dep insurance, customs/import documentation if applicable, or GPS-tracked enclosed carrier insurance.',
        deliverables: [
          'Signed sale agreement, lease contract, or transfer bill of lading',
          'Comprehensive zero-depreciation insurance endorsement',
          'Inter-state NOC or custom registration sequence initiated',
          'Scheduled dispatch and handover window locked',
        ],
        clientInput: 'KYC documents, booking confirmation, and delivery address',
        documentation: 'Proforma Invoice, Insurance Cover & Delivery Schedule',
        exitGate: 'Booking locked with full transit/title coverage active.',
        slaMetric: '100% insured transit option',
        ownerDesk: 'Documentation & Finance',
        ownerName: `${PREMIUM_CARS_CONTACT.name} · Bengaluru Desk`,
      },
      {
        id: 'execution',
        index: '04',
        shortTitle: 'Prep & Transit',
        title: '04. Detailing & Enclosed Carrier Dispatch',
        windowLabel: 'Days 5 – 8',
        cumulativeDayLabel: 'Day 8',
        summary:
          'Before delivery, the car receives studio paint decontamination, ceramic surface prep, interior sanitization, fluid top-off, and tire pressure calibration. Long-distance transfers travel in air-ride enclosed carriers with GPS updates.',
        deliverables: [
          'Concierge interior/exterior detailing & battery health check',
          'Pre-loading photographic condition log (all angles)',
          'Hydraulic enclosed car carrier transit with live tracking',
          'Pre-arrival ETA alert coordinated with client concierge',
        ],
        clientInput: 'Receiving contact confirmation and gated unloading clearance',
        documentation: 'Pre-Dispatch Photo Log & Carrier Consignment Note',
        exitGate: 'Vehicle arrives pristine at destination showroom or residence.',
        slaMetric: 'GPS-tracked enclosed fleet',
        ownerDesk: 'Concierge Logistics',
        ownerName: `${PREMIUM_CARS_CONTACT.name} (${PREMIUM_CARS_CONTACT.phoneDisplay})`,
      },
      {
        id: 'delivery',
        index: '05',
        shortTitle: 'Handover',
        title: '05. Doorstep Handover & Concierge Support',
        windowLabel: 'Days 9 – 10',
        cumulativeDayLabel: 'Delivered',
        summary:
          'White-glove key handover with joint walkaround inspection, spare key and manual verification, RC smart-card transfer tracking, and ongoing access to chauffeur support, servicing, or future trade-in.',
        deliverables: [
          'Both keys, service booklet, and complete transfer file handed over',
          'Joint delivery checklist signed off at your doorstep',
          'RTO RC transfer completion tracking and FASTag support',
          'Priority trade-in, renewal, or fleet expansion line',
        ],
        clientInput: 'Final walkaround sign-off on delivery acknowledgement',
        documentation: 'Signed Handover Kit, RTO Filing Receipt & Insurance Copy',
        exitGate: 'Keys delivered with after-sales concierge permanently active.',
        slaMetric: 'Direct desk access 7 days',
        ownerDesk: 'Luxury Client Concierge',
        ownerName: `${PREMIUM_CARS_CONTACT.name} (${PREMIUM_CARS_CONTACT.phoneDisplay})`,
      },
    ],
  },
  exports: {
    id: 'exports',
    totalDurationLabel: '5 – 14 Days Dispatch',
    slaSummary: 'APEDA & HACCP certified',
    inquiryDivision: 'exports',
    stages: [
      {
        id: 'inquiry',
        index: '01',
        shortTitle: 'Order Spec',
        title: '01. Commodity Spec & Destination Brief',
        windowLabel: 'Hours 0 – 12',
        cumulativeDayLabel: 'Day 1',
        summary:
          'Specify fresh vegetable varieties, dry fruit grades (Iranian/Afghan/California imports or re-export lots), tonnage, carton/pallet spec, destination port or airport, and Incoterms (FOB, CIF, or DDP Dubai/GCC).',
        deliverables: [
          'Seasonal harvest availability and grade specification sheet',
          'Air-freight vs. reefer sea-container lead time comparison',
          'Indicative landed rate converted to INR, USD, or AED',
          'Sample lot dispatch timeline if requested',
        ],
        clientInput: 'HS codes or SKU list, tonnage, destination port, target ETA',
        documentation: 'Commodity Spec Sheet & Indicative Rate Quote',
        exitGate: 'Confirmed SKU mix, grade size, and preferred transit mode.',
        slaMetric: '< 6 hr export quote turnaround',
        ownerDesk: 'Global Exports & Supply Desk',
        ownerName: `${EXPORTS_CONTACT.name} · ${DUBAI_OFFICE_CONTACT.company}`,
      },
      {
        id: 'diligence',
        index: '02',
        shortTitle: 'Grading & QA',
        title: '02. Farm Sourcing, Sorting & Lab Checks',
        windowLabel: 'Days 2 – 4',
        cumulativeDayLabel: 'Day 4',
        summary:
          'Produce and dry fruits are procured directly from audited Karnataka/Maharashtra farms and certified import origins, undergoing residue checks, moisture calibration, brix/size grading, and cold-room pre-cooling.',
        deliverables: [
          'Uniform size, color, and moisture grading report',
          'MRL pesticide residue & food-safety lab test clearance',
          'ISPM-15 pallet & ventilated export carton selection',
          'Batch photo/video verification shared before sealing',
        ],
        clientInput: 'Packaging label artwork, barcode, or importer mark approval',
        documentation: 'Packhouse QA Certificate & Pre-Cooling Log',
        exitGate: 'Batch passes export shelf-life and residue thresholds.',
        slaMetric: 'HACCP & GlobalG.A.P. aligned',
        ownerDesk: 'Packhouse Quality Control',
        ownerName: `${EXPORTS_CONTACT.name} (${EXPORTS_CONTACT.role})`,
      },
      {
        id: 'proposal',
        index: '03',
        shortTitle: 'Proforma & LC',
        title: '03. Proforma Invoice & Export Compliance',
        windowLabel: 'Days 4 – 6',
        cumulativeDayLabel: 'Day 6',
        summary:
          'Finalize commercial contract with locked lot pricing, freight allocation, payment instrument (LC / TT / advance terms), and generate mandatory APEDA, phytosanitary, and Certificate of Origin filings.',
        deliverables: [
          'Proforma invoice and locked packing list weights',
          'APEDA RCMC, FSSAI, and Certificate of Origin initiated',
          'Phytosanitary inspection scheduled with quarantine officer',
          'Confirmed airline AWB slot or reefer vessel booking',
        ],
        clientInput: 'Signed proforma invoice, import permit, and payment instrument',
        documentation: 'Commercial Invoice, Packing List & Booking Confirmation',
        exitGate: 'Freight space confirmed and customs paperwork pre-cleared.',
        slaMetric: '100% document accuracy review',
        ownerDesk: 'Trade Documentation Cell',
        ownerName: `${EXPORTS_CONTACT.name} · Legal Trade Advisor`,
      },
      {
        id: 'execution',
        index: '04',
        shortTitle: 'Cold Transit',
        title: '04. Cold-Chain Stuffing & Customs Dispatch',
        windowLabel: 'Days 7 – 11',
        cumulativeDayLabel: 'Day 11',
        summary:
          'Pre-cooled cartons are loaded into calibrated reefer trucks, widebody air-cargo ULDs, or 40ft reefer containers fitted with continuous temperature data loggers, clearing Indian export customs under zero-break cold chain.',
        deliverables: [
          'Calibrated temperature & humidity logger inserted per lot',
          'Export customs LEO clearance and container seal record',
          'Master Air Waybill (AWB) or Bill of Lading (B/L) issued',
          'Full digital document set couriered/emailed for destination clearance',
        ],
        clientInput: 'Confirm consignee broker received digital B/L or AWB pack',
        documentation: 'AWB / Bill of Lading, Phyto Certificate & Seal Log',
        exitGate: 'Cargo airborne or vessel sailed with unbroken thermal log.',
        slaMetric: 'Continuous 2°C–8°C tracking',
        ownerDesk: 'Cold-Chain Freight Ops',
        ownerName: `BLR / MAA / BOM Hubs → ${DUBAI_OFFICE_CONTACT.cityCountry}`,
      },
      {
        id: 'delivery',
        index: '05',
        shortTitle: 'Arrival',
        title: '05. Port Clearance, Delivery & Repeat Cycle',
        windowLabel: 'Days 12 – 14',
        cumulativeDayLabel: 'Delivered',
        summary:
          'Upon arrival in Dubai, GCC, or global ports, our destination partner assists customs inspection and temperature-logger verification through to wholesale market or warehouse offloading, setting up recurring supply schedules.',
        deliverables: [
          'Temperature logger download and arrival freshness audit',
          'Destination customs clearance support via Dubai office',
          'Final claim-free proof of delivery (POD) signed',
          'Optional weekly standing-order slot reserved for next dispatch',
        ],
        clientInput: 'Arrival weight/freshness confirmation and standing order cadence',
        documentation: 'Signed Proof of Delivery & Thermal Audit Report',
        exitGate: 'Shipment accepted in spec with recurring dispatch calendar open.',
        slaMetric: 'Dubai Deira ground support',
        ownerDesk: 'Destination Trade Support',
        ownerName: `${DUBAI_OFFICE_CONTACT.company} (${DUBAI_OFFICE_CONTACT.phoneDisplay})`,
      },
    ],
  },
};

interface LocalizedUiCopy {
  kicker: string;
  heading: string;
  subtitle: string;
  autoWalk: string;
  pauseWalk: string;
  stepOf: (current: number, total: number) => string;
  completeWord: string;
  prevStep: string;
  nextStep: string;
  deliverablesHeading: string;
  exitGateLabel: string;
  targetWindowLabel: string;
  responsibleDeskLabel: string;
  clientInputLabel: string;
  documentationLabel: string;
  slaBenchmarkLabel: string;
  startInquiryCta: string;
  trackTabs: Record<LifecycleTrackId, string>;
  statusLabels: {
    completed: string;
    active: string;
    upcoming: string;
  };
}

const UI_COPY: Record<Language, LocalizedUiCopy> = {
  en: {
    kicker: 'Engagement Lifecycle & Governance',
    heading: 'Standard Project Timeline: From Inquiry to Delivery',
    subtitle:
      'Select any division or stage along the horizontal indicator to review target windows, verification gates, documentation outputs, and assigned desk leadership.',
    autoWalk: 'Auto-walk',
    pauseWalk: 'Pause',
    stepOf: (c, tot) => `Stage ${c} of ${tot}`,
    completeWord: 'progress',
    prevStep: 'Previous stage',
    nextStep: 'Next stage',
    deliverablesHeading: 'Stage deliverables',
    exitGateLabel: 'Milestone exit gate',
    targetWindowLabel: 'Target window',
    responsibleDeskLabel: 'Responsible desk',
    clientInputLabel: 'Client input required',
    documentationLabel: 'Documentation output',
    slaBenchmarkLabel: 'SLA benchmark',
    startInquiryCta: 'Start Inquiry at This Track',
    trackTabs: {
      standard: 'Standard Mandate',
      manpower: 'Manpower',
      'real-estate': 'Real Estate',
      'premium-cars': 'Premium Cars',
      exports: 'Exports',
    },
    statusLabels: {
      completed: 'Completed prior stage',
      active: 'Active stage',
      upcoming: 'Upcoming stage',
    },
  },
  hi: {
    kicker: 'परियोजना जीवनचक्र और कार्यप्रणाली',
    heading: 'मानक प्रोजेक्ट टाइमलाइन: पूछताछ से डिलीवरी तक',
    subtitle:
      'लक्ष्य अवधि, सत्यापन चरण, दस्तावेज़ और जिम्मेदार डेस्क प्रमुख देखने के लिए किसी भी विभाग या चरण पर क्लिक करें।',
    autoWalk: 'ऑटो-व्यू',
    pauseWalk: 'रोकें',
    stepOf: (c, tot) => `चरण ${c} / ${tot}`,
    completeWord: 'प्रगति',
    prevStep: 'पिछला चरण',
    nextStep: 'अगला चरण',
    deliverablesHeading: 'प्रमुख डिलिवरेबल्स',
    exitGateLabel: 'चरण पूर्णता मानक',
    targetWindowLabel: 'लक्ष्य अवधि',
    responsibleDeskLabel: 'जिम्मेदार डेस्क',
    clientInputLabel: 'ग्राहक इनपुट',
    documentationLabel: 'दस्तावेज़ आउटपुट',
    slaBenchmarkLabel: 'SLA मानक',
    startInquiryCta: 'इस ट्रैक पर पूछताछ शुरू करें',
    trackTabs: {
      standard: 'मानक प्रक्रिया',
      manpower: 'मैनपावर',
      'real-estate': 'रियल एस्टेट',
      'premium-cars': 'प्रीमियम कारें',
      exports: 'निर्यात',
    },
    statusLabels: {
      completed: 'पूर्ण चरण',
      active: 'सक्रिय चरण',
      upcoming: 'आगामी चरण',
    },
  },
  ar: {
    kicker: 'دورة حياة المشروع والحوكمة',
    heading: 'الجدول الزمني القياسي: من الاستفسار حتى التسليم',
    subtitle:
      'اختر أي قسم أو مرحلة عبر المؤشر الأفقي للاطلاع على الإطار الزمني وبوابات التحقق والمستندات والقيادة المسؤولة.',
    autoWalk: 'عرض تلقائي',
    pauseWalk: 'إيقاف',
    stepOf: (c, tot) => `المرحلة ${c} من ${tot}`,
    completeWord: 'التقدم',
    prevStep: 'المرحلة السابقة',
    nextStep: 'المرحلة التالية',
    deliverablesHeading: 'مخرجات المرحلة',
    exitGateLabel: 'معيار اجتياز المرحلة',
    targetWindowLabel: 'الإطار الزمني المستهدف',
    responsibleDeskLabel: 'المكتب المسؤول',
    clientInputLabel: 'مدخلات العميل المطلوبة',
    documentationLabel: 'المستندات الصادرة',
    slaBenchmarkLabel: 'معيار الخدمة SLA',
    startInquiryCta: 'ابدأ استفساراً لهذا المسار',
    trackTabs: {
      standard: 'المسار القياسي',
      manpower: 'القوى العاملة',
      'real-estate': 'العقارات',
      'premium-cars': 'السيارات الفاخرة',
      exports: 'الصادرات',
    },
    statusLabels: {
      completed: 'مرحلة سابقة',
      active: 'المرحلة الحالية',
      upcoming: 'مرحلة قادمة',
    },
  },
};

const TRACK_ORDER: LifecycleTrackId[] = [
  'standard',
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
];

interface EngagementTimelineProps {
  onStartInquiry?: (division?: DivisionId) => void;
}

export function EngagementTimeline({ onStartInquiry }: EngagementTimelineProps) {
  const { language } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const isRtl = language === 'ar';
  const copy = UI_COPY[language] ?? UI_COPY.en;
  const panelIdPrefix = useId();

  const [selectedTrack, setSelectedTrack] = useState<LifecycleTrackId>('standard');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const stepButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const track = TRACK_DEFINITIONS[selectedTrack];
  const stages = track.stages;
  const totalStages = stages.length;
  const safeIndex = Math.min(totalStages - 1, Math.max(0, activeIndex));
  const currentStage = stages[safeIndex];
  const ActiveStageIcon = STAGE_ICONS[safeIndex] ?? MessageSquareText;
  const progressRatio = totalStages > 1 ? safeIndex / (totalStages - 1) : 1;
  const completionPct = Math.round(((safeIndex + 1) / totalStages) * 100);

  useEffect(() => {
    if (!isAutoPlaying || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalStages);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, prefersReducedMotion, totalStages]);

  const handleSelectStage = (idx: number) => {
    setIsAutoPlaying(false);
    setActiveIndex(idx);
  };

  const handleSelectTrack = (nextTrack: LifecycleTrackId) => {
    setIsAutoPlaying(false);
    setSelectedTrack(nextTrack);
  };

  const handleStepKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = isRtl ? (idx - 1 + totalStages) % totalStages : (idx + 1) % totalStages;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = isRtl ? (idx + 1) % totalStages : (idx - 1 + totalStages) % totalStages;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = totalStages - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      setIsAutoPlaying(false);
      setActiveIndex(nextIdx);
      stepButtonRefs.current[nextIdx]?.focus();
    }
  };

  const handleStartInquiry = () => {
    if (onStartInquiry) {
      onStartInquiry(track.inquiryDivision);
      return;
    }
    const target = document.getElementById('contact');
    target?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div
      id="engagement-timeline"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mb-6 bg-[#1A1D21] border border-[#2A2E35] rounded-lg p-5 sm:p-6 lg:p-7"
    >
      {/* Header & Division Track Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b border-[#2A2E35]">
        <div className="max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A1A7B3]">
            <span className="font-medium text-[#D69E56] tracking-wide">{copy.kicker}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#DCE0E8]">
              {track.totalDurationLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#5BD68D]">{track.slaSummary}</span>
          </div>
          <h3 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-white tracking-tight text-balance">
            {copy.heading}
          </h3>
          <p className="text-xs sm:text-sm text-[#C7CCD6] leading-relaxed tracking-[0.01em]">
            {copy.subtitle}
          </p>
        </div>

        {/* Functional Division Track Segmented Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="Engagement lifecycle track"
            className="inline-flex items-center gap-1 p-1 rounded-md bg-[#121417] border border-[#2A2E35] overflow-x-auto max-w-full"
          >
            {TRACK_ORDER.map((trackId) => {
              const active = selectedTrack === trackId;
              return (
                <button
                  key={trackId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTrack(trackId)}
                  className={`px-3 py-1.5 min-h-[36px] rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56] ${
                    active
                      ? 'bg-[#D69E56] text-[#121417] font-semibold'
                      : 'text-[#C7CCD6] hover:text-white'
                  }`}
                >
                  {copy.trackTabs[trackId]}
                </button>
              );
            })}
          </div>

          {!prefersReducedMotion && (
            <button
              type="button"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              aria-pressed={isAutoPlaying}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56] ${
                isAutoPlaying
                  ? 'bg-[#252017] border-[#D69E56] text-[#F2B766]'
                  : 'bg-[#121417] border-[#2A2E35] text-[#DCE0E8] hover:border-[#D69E56]/70 hover:text-white'
              }`}
            >
              {isAutoPlaying ? (
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{isAutoPlaying ? copy.pauseWalk : copy.autoWalk}</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Step-Indicator Rail */}
      <div className="pt-6 pb-5">
        <div className="overflow-x-auto pb-2 -mx-1 px-1">
          <div
            role="tablist"
            aria-label="Project lifecycle stages"
            className="relative min-w-[640px] grid grid-cols-5 gap-2"
          >
            {/* Background Connector Track (between center of first and last step columns) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[22px] left-[10%] right-[10%] h-[2px] bg-[#2A2E35]"
            >
              <motion.div
                className={`h-full w-full bg-gradient-to-r from-[#5BD68D] via-[#D69E56] to-[#D69E56] ${
                  isRtl ? 'origin-right' : 'origin-left'
                }`}
                initial={false}
                animate={{ scaleX: progressRatio }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
                }
              />
            </div>

            {stages.map((stage, idx) => {
              const isCompleted = idx < safeIndex;
              const isActive = idx === safeIndex;
              const statusText = isCompleted
                ? copy.statusLabels.completed
                : isActive
                  ? copy.statusLabels.active
                  : copy.statusLabels.upcoming;

              return (
                <button
                  key={`${selectedTrack}-${stage.id}`}
                  ref={(el) => {
                    stepButtonRefs.current[idx] = el;
                  }}
                  id={`${panelIdPrefix}-tab-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`${panelIdPrefix}-panel`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => handleSelectStage(idx)}
                  onKeyDown={(e) => handleStepKeyDown(e, idx)}
                  className="group relative z-10 flex flex-col items-center text-center px-1.5 py-1 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
                >
                  <span className="sr-only">
                    {stage.title} — {statusText}
                  </span>

                  {/* Step Node Circle */}
                  <span
                    aria-hidden="true"
                    className={`w-11 h-11 rounded-full flex items-center justify-center font-mono text-xs font-bold tabular-nums border transition-transform duration-150 ${
                      isActive
                        ? 'bg-[#D69E56] border-[#F2C98A] text-[#121417] scale-105 shadow-[0_0_0_5px_rgba(214,158,86,0.18)]'
                        : isCompleted
                          ? 'bg-[#13261C] border-[#5BD68D] text-[#5BD68D] group-hover:scale-105'
                          : 'bg-[#121417] border-[#3A404B] text-[#A1A7B3] group-hover:border-[#D69E56]/70 group-hover:text-white'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    ) : (
                      <span>{stage.index}</span>
                    )}
                  </span>

                  {/* Stage Label & Cumulative Day */}
                  <span
                    className={`mt-3 text-xs font-semibold leading-snug whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-white'
                        : isCompleted
                          ? 'text-[#DCE0E8] group-hover:text-white'
                          : 'text-[#A1A7B3] group-hover:text-[#DCE0E8]'
                    }`}
                  >
                    {stage.shortTitle}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-[11px] tabular-nums whitespace-nowrap ${
                      isActive
                        ? 'text-[#D69E56]'
                        : isCompleted
                          ? 'text-[#5BD68D]'
                          : 'text-[#8C93A0]'
                    }`}
                  >
                    {stage.cumulativeDayLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Stepper Progress Metadata + Prev/Next Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#A1A7B3]">
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-white font-semibold">
              {copy.stepOf(safeIndex + 1, totalStages)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#D69E56]">
              {completionPct}% {copy.completeWord}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-[#C7CCD6]">{currentStage.windowLabel}</span>
          </div>

          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectStage(Math.max(0, safeIndex - 1))}
              disabled={safeIndex === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md border border-[#2A2E35] bg-[#121417] text-xs font-medium text-[#DCE0E8] hover:border-[#D69E56]/70 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
              <span>{copy.prevStep}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectStage(Math.min(totalStages - 1, safeIndex + 1))}
              disabled={safeIndex === totalStages - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-md border border-[#2A2E35] bg-[#121417] text-xs font-medium text-[#DCE0E8] hover:border-[#D69E56]/70 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
            >
              <span>{copy.nextStep}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Stage Detail Panel (Separated by hairline divider, single elevation) */}
      <div
        id={`${panelIdPrefix}-panel`}
        role="tabpanel"
        aria-labelledby={`${panelIdPrefix}-tab-${safeIndex}`}
        className="pt-6 border-t border-[#2A2E35]"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedTrack}-${currentStage.id}`}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
            }
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
          >
            {/* Left Column: Stage Narrative, Deliverables & Exit Gate */}
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A7B3]">
                  <ActiveStageIcon
                    className="w-4 h-4 text-[#D69E56] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-mono font-medium text-[#D69E56] tabular-nums">
                    {currentStage.windowLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.trackTabs[selectedTrack]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#5BD68D] tabular-nums">
                    {currentStage.slaMetric}
                  </span>
                </div>

                <h4 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight text-balance">
                  {currentStage.title}
                </h4>

                <p className="text-sm text-[#DCE0E8] leading-relaxed tracking-[0.01em]">
                  {currentStage.summary}
                </p>
              </div>

              {/* Clean 2-Column Deliverables List */}
              <div className="pt-4 border-t border-[#2A2E35]">
                <div className="text-xs font-semibold text-white mb-3">
                  {copy.deliverablesHeading}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {currentStage.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#DCE0E8] leading-relaxed"
                    >
                      <Check
                        className="w-4 h-4 text-[#5BD68D] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Exit Gate Statement (hairline border all around, no thick left bar) */}
              <div className="pt-4 border-t border-[#2A2E35] text-xs sm:text-[13px] text-[#C7CCD6] leading-relaxed">
                <span className="font-semibold text-[#D69E56]">{copy.exitGateLabel}: </span>
                <span className="text-[#F1F3F6]">{currentStage.exitGate}</span>
              </div>
            </div>

            {/* Right Column: Structured Governance Specification List + Single Primary CTA */}
            <div className="lg:col-span-5 lg:ps-7 lg:border-s lg:border-[#2A2E35] space-y-5">
              <dl className="divide-y divide-[#2A2E35] text-xs">
                <div className="pb-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <dt className="text-[#A1A7B3] shrink-0">{copy.targetWindowLabel}</dt>
                  <dd className="font-mono font-semibold text-white tabular-nums sm:text-end">
                    {currentStage.windowLabel}
                  </dd>
                </div>
                <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <dt className="text-[#A1A7B3] shrink-0">{copy.responsibleDeskLabel}</dt>
                  <dd className="sm:text-end">
                    <div className="font-semibold text-white">{currentStage.ownerDesk}</div>
                    <div className="text-[#C7CCD6] mt-0.5">{currentStage.ownerName}</div>
                  </dd>
                </div>
                <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <dt className="text-[#A1A7B3] shrink-0">{copy.clientInputLabel}</dt>
                  <dd className="text-[#DCE0E8] sm:text-end leading-relaxed">
                    {currentStage.clientInput}
                  </dd>
                </div>
                <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <dt className="text-[#A1A7B3] shrink-0">{copy.documentationLabel}</dt>
                  <dd className="font-medium text-white sm:text-end leading-relaxed">
                    {currentStage.documentation}
                  </dd>
                </div>
                <div className="pt-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <dt className="text-[#A1A7B3] shrink-0">{copy.slaBenchmarkLabel}</dt>
                  <dd className="font-mono font-semibold text-[#5BD68D] tabular-nums sm:text-end">
                    {currentStage.slaMetric}
                  </dd>
                </div>
              </dl>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleStartInquiry}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-md bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1A1D21] focus-visible:ring-[#D69E56]"
                >
                  <span>{copy.startInquiryCta}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
