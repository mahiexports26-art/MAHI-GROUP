export type PortalRole = 'admin' | 'partner' | 'client';
export type PortalScope = 'manpower' | 'vehicle-shipping' | 'escrow';

export interface PortalStatusResponse {
  authConfigured: boolean;
  needsInitialSetup: boolean;
  envPasscodeOverride: boolean;
  sessionTtlMinutes: number;
  suggestedAdminEmail: string;
}

export interface PortalUserProfile {
  id: string;
  email: string;
  fullName: string;
  organization: string;
  role: PortalRole;
  allowedScopes: PortalScope[];
  partnerCode: string;
  verifiedSinceIso: string;
  lastLoginIso: string;
}

export interface PortalAuthResponse {
  token: string;
  expiresAtIso: string;
  user: PortalUserProfile;
}

export type MobilizationStage =
  | 'trade-testing'
  | 'gamca-medical'
  | 'visa-processing'
  | 'flight-issued'
  | 'deployed';

export interface MobilizationNote {
  id: string;
  authorName: string;
  authorOrg: string;
  text: string;
  createdAtIso: string;
}

export interface MobilizationBatch {
  id: string;
  batchCode: string;
  projectTitle: string;
  clientOrganization: string;
  clientOrgId: string;
  corridor: string;
  originHub: string;
  destinationSite: string;
  tradeCategory: string;
  stage: MobilizationStage;
  totalHeadcount: number;
  tradeTestedCount: number;
  medicalClearedCount: number;
  visaIssuedCount: number;
  deployedCount: number;
  nextDepartureDate: string;
  leadCoordinator: string;
  complianceRef: string;
  updatedAtIso: string;
  notes: MobilizationNote[];
}

export type ShipmentStage =
  | 'inspection'
  | 'port-gate-in'
  | 'at-sea'
  | 'customs-clearance'
  | 'delivered';

export interface ShipmentCheckpoint {
  id: string;
  label: string;
  location: string;
  timestampLabel: string;
  completed: boolean;
  current?: boolean;
}

export interface VehicleShipment {
  id: string;
  shipmentCode: string;
  vehicleTitle: string;
  unitCount: number;
  vinOrLot: string;
  clientOrganization: string;
  clientOrgId: string;
  transportMode: 'container-40hc' | 'roro-vessel' | 'air-cargo';
  vesselOrFlight: string;
  billOfLading: string;
  containerNo: string;
  originPort: string;
  destinationPort: string;
  stage: ShipmentStage;
  progressPct: number;
  departureDate: string;
  etaDate: string;
  lastPositionLabel: string;
  customsStatus: string;
  insurancePolicyRef: string;
  acknowledgedByClient: boolean;
  acknowledgedAtIso?: string;
  acknowledgedNote?: string;
  updatedAtIso: string;
  checkpoints: ShipmentCheckpoint[];
}

export type EscrowDocumentCategory =
  | 'escrow-schedule'
  | 'spa-agreement'
  | 'rera-certificate'
  | 'title-audit'
  | 'tranche-release';

export type EscrowVerificationStatus = 'verified' | 'pending-countersign' | 'released';

export interface EscrowTranche {
  label: string;
  milestone: string;
  percentage: number;
  amountFormatted: string;
  status: 'released' | 'held' | 'scheduled';
}

export interface EscrowAuditEvent {
  auditId: string;
  actorName: string;
  actorOrg: string;
  action: 'verified-download' | 'countersign-flagged';
  timestampIso: string;
}

export interface EscrowDocument {
  id: string;
  documentCode: string;
  title: string;
  propertyTitle: string;
  jurisdiction: string;
  regulatorRef: string;
  escrowBank: string;
  escrowAccountMasked: string;
  clientOrganization: string;
  clientOrgId: string;
  category: EscrowDocumentCategory;
  status: EscrowVerificationStatus;
  currency: 'AED' | 'INR' | 'USD';
  totalValueFormatted: string;
  releasedPct: number;
  heldPct: number;
  issuedDate: string;
  fileSizeLabel: string;
  pageCount: number;
  sha256Fingerprint: string;
  summary: string;
  signatories: string[];
  tranches: EscrowTranche[];
  auditLog: EscrowAuditEvent[];
  updatedAtIso: string;
}

export interface PortalOverviewResponse {
  serverTimeIso: string;
  syncSequence: number;
  user: PortalUserProfile;
  summary: {
    activeBatches: number;
    totalDeployed: number;
    totalPipelineHeadcount: number;
    activeShipments: number;
    vehiclesInTransit: number;
    escrowDocumentsCount: number;
    verifiedEscrowCount: number;
    pendingActionCount: number;
  };
  manpowerBatches: MobilizationBatch[];
  vehicleShipments: VehicleShipment[];
  escrowDocuments: EscrowDocument[];
}

export interface PortalPartnerSummary {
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
  isEnvManaged?: boolean;
}

export interface PortalAccessRequestResponse {
  ok: true;
  referenceId: string;
  submittedAtIso: string;
  contactDeskEmail: string;
}

export interface EscrowDownloadReceiptResponse {
  ok: true;
  auditEvent: EscrowAuditEvent;
  watermarkStamp: string;
  document: EscrowDocument;
}
