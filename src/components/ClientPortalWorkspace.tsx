import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Anchor,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Pause,
  Plane,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Ship,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  EscrowDocument,
  EscrowDownloadReceiptResponse,
  MobilizationBatch,
  MobilizationStage,
  PortalOverviewResponse,
  PortalPartnerSummary,
  PortalRole,
  PortalScope,
  ShipmentStage,
  VehicleShipment,
} from '../utils/clientPortalTypes';
import { downloadVerifiedEscrowPdf } from '../utils/escrowDocumentPdf';
import type { ClientPortalCopy } from './clientPortalCopy';

export type PortalTabId = 'overview' | 'manpower' | 'shipping' | 'escrow' | 'partners';

interface ClientPortalWorkspaceProps {
  token: string;
  expiresAtIso: string;
  copy: ClientPortalCopy;
  onSessionExpired: (message?: string) => void;
  onSignedOut: () => void;
  onClose: () => void;
}

const MOBILIZATION_STAGE_ORDER: readonly MobilizationStage[] = [
  'trade-testing',
  'gamca-medical',
  'visa-processing',
  'flight-issued',
  'deployed',
];

const SHIPMENT_STAGE_ORDER: readonly ShipmentStage[] = [
  'inspection',
  'port-gate-in',
  'at-sea',
  'customs-clearance',
  'delivered',
];

function formatRelativeClock(iso: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatShortDateTime(iso: string): string {
  if (!iso) return 'Never';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRemainingMinutes(expiresAtIso: string): string {
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return '0m';
  const mins = Math.ceil(diffMs / 60_000);
  return `${mins}m`;
}

export function ClientPortalWorkspace({
  token,
  expiresAtIso,
  copy,
  onSessionExpired,
  onSignedOut,
  onClose,
}: ClientPortalWorkspaceProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [activeTab, setActiveTab] = useState<PortalTabId>('overview');
  const [overview, setOverview] = useState<PortalOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [manpowerFilter, setManpowerFilter] = useState<'all' | MobilizationStage>('all');
  const [shippingFilter, setShippingFilter] = useState<'all' | ShipmentStage>('all');
  const [escrowFilter, setEscrowFilter] = useState<
    'all' | 'verified' | 'pending-countersign' | 'released'
  >('all');

  // Expanded / inspected records
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>('mob-412');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [postingNoteId, setPostingNoteId] = useState<string | null>(null);

  const [expandedShipmentId, setExpandedShipmentId] = useState<string | null>('shp-809');
  const [ackDrafts, setAckDrafts] = useState<Record<string, string>>({});
  const [ackingId, setAckingId] = useState<string | null>(null);

  const [selectedDocId, setSelectedDocId] = useState<string | null>('esc-104');
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [signingDocId, setSigningDocId] = useState<string | null>(null);

  // Admin Partner Management state
  const [partners, setPartners] = useState<PortalPartnerSummary[]>([]);
  const [partnerOrgs, setPartnerOrgs] = useState<Array<{ id: string; label: string }>>([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [partnersLoading, setPartnersLoading] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerOrg, setNewPartnerOrg] = useState('');
  const [newPartnerEmail, setNewPartnerEmail] = useState('');
  const [newPartnerPasscode, setNewPartnerPasscode] = useState('');
  const [showPartnerPasscode, setShowPartnerPasscode] = useState(false);
  const [newPartnerRole, setNewPartnerRole] = useState<PortalRole>('client');
  const [newPartnerOrgId, setNewPartnerOrgId] = useState('org-najmat-dubai');
  const [newPartnerScopes, setNewPartnerScopes] = useState<PortalScope[]>([
    'manpower',
    'vehicle-shipping',
    'escrow',
  ]);
  const [creatingPartner, setCreatingPartner] = useState(false);
  const [partnerError, setPartnerError] = useState<string | null>(null);

  const [signingOut, setSigningOut] = useState(false);

  const showTransientNotice = useCallback((msg: string) => {
    setActionNotice(msg);
  }, []);

  useEffect(() => {
    if (!actionNotice) return;
    const timer = window.setTimeout(() => setActionNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [actionNotice]);

  const fetchOverview = useCallback(
    async (isBackground = false) => {
      if (!isBackground) {
        setErrorMessage(null);
      }
      setSyncing(true);
      try {
        const res = await fetch('/api/portal/overview', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        });
        if (res.status === 401) {
          onSessionExpired('Your portal session expired. Please sign in again.');
          return;
        }
        const data = (await res.json().catch(() => null)) as
          | PortalOverviewResponse
          | { error?: string }
          | null;
        if (!res.ok || !data || !('summary' in data)) {
          setErrorMessage(
            (data && 'error' in data && data.error) || 'Unable to load portal data right now.'
          );
          return;
        }
        setOverview(data);
        setErrorMessage(null);
        setSelectedDocId((prev) => {
          if (prev && data.escrowDocuments.some((d) => d.id === prev)) return prev;
          return data.escrowDocuments[0]?.id ?? null;
        });
      } catch {
        setErrorMessage('Network error while syncing live portal records.');
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [token, onSessionExpired]
  );

  // Initial load on mount
  useEffect(() => {
    void fetchOverview(false);
  }, [fetchOverview]);

  // Real-time periodic sync while active and tab visible (stops cleanly on unmount/pause)
  useEffect(() => {
    if (!autoSync) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void fetchOverview(true);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [autoSync, fetchOverview]);

  const loadPartners = useCallback(async () => {
    setPartnersLoading(true);
    setPartnerError(null);
    try {
      const res = await fetch('/api/portal/partners', {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        partners?: PortalPartnerSummary[];
        organizations?: Array<{ id: string; label: string }>;
        pendingAccessRequestsCount?: number;
        error?: string;
      } | null;
      if (!res.ok || !data?.partners) {
        setPartnerError(data?.error || 'Could not load partner directory.');
        return;
      }
      setPartners(data.partners);
      setPartnerOrgs(data.organizations ?? []);
      setPendingRequestsCount(data.pendingAccessRequestsCount ?? 0);
    } catch {
      setPartnerError('Network error while loading partner directory.');
    } finally {
      setPartnersLoading(false);
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    if (activeTab === 'partners' && overview?.user.role === 'admin') {
      void loadPartners();
    }
  }, [activeTab, overview?.user.role, loadPartners]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch('/api/portal/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
    } catch {
      // Clear local session regardless of transport failure
    } finally {
      setSigningOut(false);
      onSignedOut();
    }
  };

  const handlePostDispatchNote = async (batchId: string) => {
    const text = (noteDrafts[batchId] ?? '').trim();
    if (text.length < 4) return;
    setPostingNoteId(batchId);
    try {
      const res = await fetch(`/api/portal/manpower/${encodeURIComponent(batchId)}/note`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        batch?: MobilizationBatch;
        error?: string;
      } | null;
      if (!res.ok || !data?.batch) {
        setErrorMessage(data?.error || 'Could not save dispatch note.');
        return;
      }
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              manpowerBatches: prev.manpowerBatches.map((b) =>
                b.id === batchId ? data.batch! : b
              ),
            }
          : prev
      );
      setNoteDrafts((prev) => ({ ...prev, [batchId]: '' }));
      showTransientNotice(`Dispatch note recorded on ${data.batch.batchCode}.`);
    } catch {
      setErrorMessage('Network error while saving dispatch note.');
    } finally {
      setPostingNoteId(null);
    }
  };

  const handleAcknowledgeShipment = async (shipmentId: string) => {
    setAckingId(shipmentId);
    try {
      const res = await fetch(
        `/api/portal/shipments/${encodeURIComponent(shipmentId)}/acknowledge`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ note: (ackDrafts[shipmentId] ?? '').trim() }),
        }
      );
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        shipment?: VehicleShipment;
        error?: string;
      } | null;
      if (!res.ok || !data?.shipment) {
        setErrorMessage(data?.error || 'Could not record confirmation.');
        return;
      }
      setOverview((prev) => {
        if (!prev) return prev;
        const nextShipments = prev.vehicleShipments.map((s) =>
          s.id === shipmentId ? data.shipment! : s
        );
        const pendingActionCount =
          prev.escrowDocuments.filter((d) => d.status === 'pending-countersign').length +
          nextShipments.filter((s) => !s.acknowledgedByClient && s.stage !== 'delivered').length;
        return {
          ...prev,
          vehicleShipments: nextShipments,
          summary: { ...prev.summary, pendingActionCount },
        };
      });
      setAckDrafts((prev) => ({ ...prev, [shipmentId]: '' }));
      showTransientNotice(`Confirmed port & ETA notice for ${data.shipment.shipmentCode}.`);
    } catch {
      setErrorMessage('Network error while recording shipment confirmation.');
    } finally {
      setAckingId(null);
    }
  };

  const handleEscrowAction = async (
    doc: EscrowDocument,
    action: 'verified-download' | 'countersign-flagged'
  ) => {
    if (action === 'verified-download') {
      setDownloadingDocId(doc.id);
    } else {
      setSigningDocId(doc.id);
    }
    try {
      const res = await fetch(
        `/api/portal/escrow/${encodeURIComponent(doc.id)}/download-receipt`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action }),
        }
      );
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => null)) as
        | EscrowDownloadReceiptResponse
        | { error?: string }
        | null;
      if (!res.ok || !data || !('auditEvent' in data)) {
        setErrorMessage(
          (data && 'error' in data && data.error) || 'Could not verify escrow document action.'
        );
        return;
      }
      setOverview((prev) => {
        if (!prev) return prev;
        const nextDocs = prev.escrowDocuments.map((d) => (d.id === doc.id ? data.document : d));
        const verifiedEscrowCount = nextDocs.filter(
          (d) => d.status === 'verified' || d.status === 'released'
        ).length;
        const pendingActionCount =
          nextDocs.filter((d) => d.status === 'pending-countersign').length +
          prev.vehicleShipments.filter((s) => !s.acknowledgedByClient && s.stage !== 'delivered')
            .length;
        return {
          ...prev,
          escrowDocuments: nextDocs,
          summary: { ...prev.summary, verifiedEscrowCount, pendingActionCount },
        };
      });

      if (action === 'verified-download') {
        const filename = downloadVerifiedEscrowPdf(
          data.document,
          data.watermarkStamp,
          data.auditEvent
        );
        showTransientNotice(`Downloaded ${filename} (Audit ${data.auditEvent.auditId}).`);
      } else {
        showTransientNotice(
          `Partner verification stamped on ${doc.documentCode} (Audit ${data.auditEvent.auditId}).`
        );
      }
    } catch {
      setErrorMessage('Error while generating verified escrow receipt.');
    } finally {
      setDownloadingDocId(null);
      setSigningDocId(null);
    }
  };

  const handleCreatePartner = async (event: FormEvent) => {
    event.preventDefault();
    setPartnerError(null);
    setCreatingPartner(true);
    try {
      const res = await fetch('/api/portal/partners', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: newPartnerName.trim(),
          organization: newPartnerOrg.trim(),
          email: newPartnerEmail.trim(),
          passcode: newPartnerPasscode,
          role: newPartnerRole,
          clientOrgId: newPartnerRole === 'admin' ? '*' : newPartnerOrgId,
          allowedScopes: newPartnerScopes,
        }),
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        partner?: PortalPartnerSummary;
        error?: string;
      } | null;
      if (!res.ok || !data?.partner) {
        setPartnerError(data?.error || 'Could not provision partner account.');
        return;
      }
      setPartners((prev) => [...prev, data.partner!]);
      setNewPartnerName('');
      setNewPartnerOrg('');
      setNewPartnerEmail('');
      setNewPartnerPasscode('');
      showTransientNotice(
        `Verified account ${data.partner.partnerCode} created for ${data.partner.email}.`
      );
    } catch {
      setPartnerError('Network error while creating partner account.');
    } finally {
      setCreatingPartner(false);
    }
  };

  const stageLabelMap: Record<MobilizationStage, string> = useMemo(
    () => ({
      'trade-testing': copy.stageTrade,
      'gamca-medical': copy.stageMedical,
      'visa-processing': copy.stageVisa,
      'flight-issued': copy.stageFlight,
      deployed: copy.stageDeployed,
    }),
    [copy]
  );

  const shipStageLabelMap: Record<ShipmentStage, string> = useMemo(
    () => ({
      inspection: copy.shipInspection,
      'port-gate-in': copy.shipGateIn,
      'at-sea': copy.shipAtSea,
      'customs-clearance': copy.shipCustoms,
      delivered: copy.shipDelivered,
    }),
    [copy]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBatches = useMemo(() => {
    const list = overview?.manpowerBatches ?? [];
    return list.filter((b) => {
      if (manpowerFilter !== 'all' && b.stage !== manpowerFilter) return false;
      if (!normalizedQuery) return true;
      return (
        b.batchCode.toLowerCase().includes(normalizedQuery) ||
        b.projectTitle.toLowerCase().includes(normalizedQuery) ||
        b.clientOrganization.toLowerCase().includes(normalizedQuery) ||
        b.destinationSite.toLowerCase().includes(normalizedQuery) ||
        b.tradeCategory.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [overview?.manpowerBatches, manpowerFilter, normalizedQuery]);

  const filteredShipments = useMemo(() => {
    const list = overview?.vehicleShipments ?? [];
    return list.filter((s) => {
      if (shippingFilter !== 'all' && s.stage !== shippingFilter) return false;
      if (!normalizedQuery) return true;
      return (
        s.shipmentCode.toLowerCase().includes(normalizedQuery) ||
        s.vehicleTitle.toLowerCase().includes(normalizedQuery) ||
        s.vesselOrFlight.toLowerCase().includes(normalizedQuery) ||
        s.billOfLading.toLowerCase().includes(normalizedQuery) ||
        s.originPort.toLowerCase().includes(normalizedQuery) ||
        s.destinationPort.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [overview?.vehicleShipments, shippingFilter, normalizedQuery]);

  const filteredDocs = useMemo(() => {
    const list = overview?.escrowDocuments ?? [];
    return list.filter((d) => {
      if (escrowFilter !== 'all' && d.status !== escrowFilter) return false;
      if (!normalizedQuery) return true;
      return (
        d.documentCode.toLowerCase().includes(normalizedQuery) ||
        d.title.toLowerCase().includes(normalizedQuery) ||
        d.propertyTitle.toLowerCase().includes(normalizedQuery) ||
        d.escrowBank.toLowerCase().includes(normalizedQuery) ||
        d.regulatorRef.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [overview?.escrowDocuments, escrowFilter, normalizedQuery]);

  const activeEscrowDoc = useMemo(() => {
    if (!filteredDocs.length) return null;
    return filteredDocs.find((d) => d.id === selectedDocId) ?? filteredDocs[0];
  }, [filteredDocs, selectedDocId]);

  const user = overview?.user;
  const isAdmin = user?.role === 'admin';
  const hasManpowerScope = isAdmin || Boolean(user?.allowedScopes.includes('manpower'));
  const hasShippingScope = isAdmin || Boolean(user?.allowedScopes.includes('vehicle-shipping'));
  const hasEscrowScope = isAdmin || Boolean(user?.allowedScopes.includes('escrow'));

  const navItems: Array<{
    id: PortalTabId;
    label: string;
    Icon: typeof LayoutDashboard;
    count?: number;
  }> = [
    { id: 'overview', label: copy.navOverview, Icon: LayoutDashboard },
    {
      id: 'manpower',
      label: copy.navManpower,
      Icon: Users,
      count: overview?.manpowerBatches.length,
    },
    {
      id: 'shipping',
      label: copy.navShipping,
      Icon: Ship,
      count: overview?.vehicleShipments.length,
    },
    {
      id: 'escrow',
      label: copy.navEscrow,
      Icon: FileCheck2,
      count: overview?.escrowDocuments.length,
    },
    ...(isAdmin
      ? [{ id: 'partners' as const, label: copy.navPartners, Icon: UserPlus }]
      : []),
  ];

  const activeNavLabel = navItems.find((item) => item.id === activeTab)?.label ?? copy.navOverview;

  const resetAllFilters = () => {
    setSearchQuery('');
    setManpowerFilter('all');
    setShippingFilter('all');
    setEscrowFilter('all');
  };

  return (
    <div className="flex flex-col lg:flex-row h-[88vh] max-h-[820px] min-h-[540px] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] overflow-hidden">
      {/* Desktop Sidebar (248px) */}
      <aside className="hidden lg:flex lg:w-[248px] shrink-0 flex-col justify-between bg-[#0E1115] text-[#F7F7F4] border-e border-[#22262E]">
        <div className="p-5 space-y-6">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full overflow-hidden bg-black border border-[#D69E56] shrink-0">
              <img
                src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold tracking-tight text-[#F7F7F4] truncate">
                Mahi Group
              </div>
              <div className="text-[11px] text-[#A8AFB9] truncate">{copy.triggerLabel}</div>
            </div>
          </div>

          <nav aria-label="Client portal modules" className="space-y-1">
            {navItems.map(({ id, label, Icon, count }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56] ${
                    active
                      ? 'bg-[#D69E56]/18 text-[#F2B766] font-semibold'
                      : 'text-[#CBD1DB] hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-[#F2B766]' : 'text-[#8C94A1]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof count === 'number' && (
                    <span className="font-mono text-[11px] tabular-nums text-[#9BA2AE] shrink-0">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account footer */}
        <div className="p-4 border-t border-[#22262E] space-y-3">
          {user && (
            <div className="space-y-0.5 text-xs">
              <div className="font-semibold text-[#F7F7F4] truncate">{user.fullName}</div>
              <div className="text-[11px] text-[#A8AFB9] truncate">{user.organization}</div>
              <div className="text-[10.5px] font-mono tabular-nums text-[#D69E56] pt-0.5">
                {user.partnerCode} · {user.role.toUpperCase()}
              </div>
              <div className="text-[10px] text-[#7E8694] font-mono tabular-nums">
                {copy.sessionMemoryNote} · {formatRemainingMinutes(expiresAtIso)}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 min-h-[38px] rounded-md border border-[#2F3540] hover:border-[#D69E56] text-xs font-medium text-[#E5E7EB] hover:text-[#F2B766] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{copy.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top Workspace Bar */}
        <header className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#FAF9F5] dark:bg-[#14171C] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#525866] dark:text-[#A4ABB6] truncate">
              <ShieldCheck
                className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{copy.triggerLabel}</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                {activeNavLabel}
              </span>
            </div>
            {overview && (
              <div className="text-[11px] font-mono tabular-nums text-[#6A707C] dark:text-[#8E96A4] mt-0.5 truncate">
                {copy.lastSynced} {formatRelativeClock(overview.serverTimeIso)}
                <span aria-hidden="true"> · </span>
                <span>{user?.organization}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAutoSync((prev) => !prev)}
              aria-pressed={autoSync}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#1A1E25] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[11px] font-mono text-[#4B515C] dark:text-[#CBD1DB] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              {autoSync ? (
                <Pause className="w-3 h-3 text-[#126032] dark:text-[#6EE7A8]" aria-hidden="true" />
              ) : (
                <Play className="w-3 h-3 text-[#6A707C]" aria-hidden="true" />
              )}
              <span>{autoSync ? copy.autoSyncOn : copy.autoSyncOff}</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchOverview(true)}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#1A1E25] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] ${
                  syncing ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{syncing ? copy.syncing : copy.syncNow}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-label={copy.signOut}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#1A1E25] text-[#4B515C] dark:text-[#CBD1DB] hover:text-[#9A5B13] cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeLabel}
              className="inline-flex items-center justify-center w-9 h-9 rounded-md hover:bg-[#EBEAE4] dark:hover:bg-[#232832] text-[#4B515C] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Mobile Module Tabs */}
        <nav
          aria-label="Client portal modules mobile"
          className="lg:hidden shrink-0 flex items-center gap-1 px-3 py-2 bg-[#F7F7F4] dark:bg-[#12151B] border-b border-[#E3E2DC] dark:border-[#2A2E35] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={`mob-${id}`}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] font-semibold'
                    : 'text-[#525866] dark:text-[#A8AFB9] hover:bg-[#EBEAE4] dark:hover:bg-[#1E232B]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Inline feedback / error banners */}
        <AnimatePresence initial={false}>
          {actionNotice && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              className="shrink-0 px-4 sm:px-6 py-2 bg-[#EDF7F1] dark:bg-[#0F271A] border-b border-[#B7E1C8] dark:border-[#1F5438] text-xs font-medium text-[#126032] dark:text-[#7CE8AF] flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{actionNotice}</span>
              </span>
              <button
                type="button"
                onClick={() => setActionNotice(null)}
                aria-label="Dismiss notice"
                className="p-0.5 hover:opacity-75 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          )}
          {errorMessage && (
            <motion.div
              role="alert"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              className="shrink-0 px-4 sm:px-6 py-2.5 bg-[#FEF2F2] dark:bg-[#2A1215] border-b border-[#FECACA] dark:border-[#5C232A] text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-center justify-between gap-3"
            >
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => void fetchOverview(false)}
                className="font-semibold underline underline-offset-2 cursor-pointer shrink-0"
              >
                {copy.retry}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Content Viewport */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
          {loading && !overview ? (
            <div className="space-y-5" aria-busy="true" aria-label="Loading portal records">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[0, 1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="h-24 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#161920]"
                  />
                ))}
              </div>
              <div className="space-y-2.5">
                {[0, 1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="h-14 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#161920]"
                  />
                ))}
              </div>
            </div>
          ) : overview ? (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* KPI Grid (Single elevation, hairline bordered, tabular numerals) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] p-4">
                      <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                        {copy.kpiDeployed}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                        {overview.summary.totalDeployed}
                        <span className="text-sm font-normal text-[#6A707C] dark:text-[#8E96A4]">
                          /{overview.summary.totalPipelineHeadcount}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] font-mono tabular-nums text-[#9A5B13] dark:text-[#F2B766]">
                        {overview.summary.activeBatches} active batches
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] p-4">
                      <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                        {copy.kpiTransit}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                        {overview.summary.vehiclesInTransit}
                      </div>
                      <div className="mt-1 text-[11px] font-mono tabular-nums text-[#525866] dark:text-[#A4ABB6]">
                        {overview.summary.activeShipments} active consignments
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] p-4">
                      <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                        {copy.kpiEscrow}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                        {overview.summary.verifiedEscrowCount}
                        <span className="text-sm font-normal text-[#6A707C] dark:text-[#8E96A4]">
                          /{overview.summary.escrowDocumentsCount}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] font-mono tabular-nums text-[#126032] dark:text-[#6EE7A8]">
                        DLD &amp; TS-RERA audited
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] p-4">
                      <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                        {copy.kpiActions}
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                        {overview.summary.pendingActionCount}
                      </div>
                      <div className="mt-1 text-[11px] font-mono text-[#525866] dark:text-[#A4ABB6]">
                        ETA / counter-sign items
                      </div>
                    </div>
                  </div>

                  {/* Active Mobilization Snapshot */}
                  {hasManpowerScope && overview.manpowerBatches.length > 0 && (
                    <section className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                          {copy.navManpower}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('manpower')}
                          className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline underline-offset-4 cursor-pointer"
                        >
                          View all ({overview.manpowerBatches.length})
                        </button>
                      </div>
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] overflow-x-auto">
                        <table className="w-full text-xs text-start border-collapse min-w-[580px]">
                          <thead>
                            <tr className="bg-[#FAF9F5] dark:bg-[#14171C] border-b border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#A4ABB6]">
                              <th className="py-2.5 px-3.5 font-medium text-start">Batch Ref</th>
                              <th className="py-2.5 px-3.5 font-medium text-start">Project &amp; Corridor</th>
                              <th className="py-2.5 px-3.5 font-medium text-start">Current Stage</th>
                              <th className="py-2.5 px-3.5 font-medium text-end">Deployed</th>
                              <th className="py-2.5 px-3.5 font-medium text-end">Next Wave</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EBEAE4] dark:divide-[#232832]">
                            {overview.manpowerBatches.slice(0, 3).map((batch) => (
                              <tr
                                key={batch.id}
                                onClick={() => {
                                  setExpandedBatchId(batch.id);
                                  setActiveTab('manpower');
                                }}
                                className="hover:bg-[#FAF9F5] dark:hover:bg-[#161B22] transition-colors cursor-pointer"
                              >
                                <td className="py-2.5 px-3.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                                  {batch.batchCode}
                                </td>
                                <td className="py-2.5 px-3.5">
                                  <div className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                                    {batch.projectTitle}
                                  </div>
                                  <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                    {batch.corridor} · {batch.clientOrganization}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3.5 whitespace-nowrap">
                                  <span
                                    className={`font-medium ${
                                      batch.stage === 'deployed'
                                        ? 'text-[#126032] dark:text-[#6EE7A8]'
                                        : 'text-[#9A5B13] dark:text-[#F2B766]'
                                    }`}
                                  >
                                    {stageLabelMap[batch.stage]}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3.5 font-mono tabular-nums text-end whitespace-nowrap">
                                  {batch.deployedCount}/{batch.totalHeadcount}
                                </td>
                                <td className="py-2.5 px-3.5 font-mono tabular-nums text-end text-[#525866] dark:text-[#A4ABB6] whitespace-nowrap">
                                  {batch.nextDepartureDate}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* Two-column quick preview: Shipments + Escrow */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {hasShippingScope && (
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.navShipping}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setActiveTab('shipping')}
                            className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline underline-offset-4 cursor-pointer"
                          >
                            Track all ({overview.vehicleShipments.length})
                          </button>
                        </div>
                        <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#EBEAE4] dark:divide-[#232832]">
                          {overview.vehicleShipments.slice(0, 3).map((shp) => (
                            <button
                              key={shp.id}
                              type="button"
                              onClick={() => {
                                setExpandedShipmentId(shp.id);
                                setActiveTab('shipping');
                              }}
                              className="w-full p-3.5 text-start hover:bg-[#FAF9F5] dark:hover:bg-[#161B22] transition-colors cursor-pointer space-y-2"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                                    {shp.vehicleTitle}
                                  </div>
                                  <div className="text-[11px] font-mono text-[#525866] dark:text-[#9BA2AE] truncate">
                                    {shp.shipmentCode} · {shp.vesselOrFlight}
                                  </div>
                                </div>
                                <span className="font-mono text-xs font-semibold tabular-nums text-[#9A5B13] dark:text-[#F2B766] shrink-0">
                                  {shp.progressPct}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#EBEAE4] dark:bg-[#232832] overflow-hidden">
                                <motion.div
                                  initial={false}
                                  animate={{ scaleX: Math.max(0.04, shp.progressPct / 100) }}
                                  transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
                                  className={`h-full w-full origin-left rtl:origin-right ${
                                    shp.stage === 'delivered'
                                      ? 'bg-[#126032] dark:bg-[#34D399]'
                                      : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                                  }`}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                <span className="truncate">{shipStageLabelMap[shp.stage]}</span>
                                <span className="font-mono tabular-nums shrink-0">
                                  ETA {shp.etaDate}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}

                    {hasEscrowScope && (
                      <section className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                            {copy.navEscrow}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setActiveTab('escrow')}
                            className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline underline-offset-4 cursor-pointer"
                          >
                            Open vault ({overview.escrowDocuments.length})
                          </button>
                        </div>
                        <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#EBEAE4] dark:divide-[#232832]">
                          {overview.escrowDocuments.slice(0, 3).map((doc) => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => {
                                setSelectedDocId(doc.id);
                                setActiveTab('escrow');
                              }}
                              className="w-full p-3.5 text-start hover:bg-[#FAF9F5] dark:hover:bg-[#161B22] transition-colors cursor-pointer space-y-1"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] line-clamp-1">
                                  {doc.title}
                                </span>
                                <span
                                  className={`text-[11px] font-medium shrink-0 ${
                                    doc.status === 'pending-countersign'
                                      ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                      : 'text-[#126032] dark:text-[#6EE7A8]'
                                  }`}
                                >
                                  {doc.status === 'pending-countersign'
                                    ? copy.escrowPending
                                    : doc.status === 'released'
                                      ? copy.escrowReleased
                                      : copy.escrowVerified}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE] truncate">
                                {doc.propertyTitle}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-[#6A707C] dark:text-[#8E96A4]">
                                {doc.documentCode} · {doc.totalValueFormatted} · {doc.releasedPct}%
                                released
                              </div>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                </div>
              )}

              {/* MANPOWER MOBILIZATION TAB */}
              {activeTab === 'manpower' &&
                (!hasManpowerScope ? (
                  <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] p-8 text-center space-y-1.5">
                    <div className="font-display text-sm font-semibold">{copy.noScopeTitle}</div>
                    <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">{copy.noScopeBody}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search
                          className="w-3.5 h-3.5 text-[#6A707C] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={copy.searchPlaceholder}
                          className="w-full ps-9 pe-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7E8591] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        />
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-md bg-[#F3F2ED] dark:bg-[#161A21] overflow-x-auto">
                        {(['all', ...MOBILIZATION_STAGE_ORDER] as const).map((stage) => (
                          <button
                            key={stage}
                            type="button"
                            onClick={() => setManpowerFilter(stage)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                              manpowerFilter === stage
                                ? 'bg-white dark:bg-[#232833] text-[#121417] dark:text-[#F2B766] shadow-xs'
                                : 'text-[#525866] dark:text-[#A4ABB6] hover:text-[#121417] dark:hover:text-white'
                            }`}
                          >
                            {stage === 'all' ? copy.filterAll : stageLabelMap[stage]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredBatches.length === 0 ? (
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] p-8 text-center space-y-3">
                        <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                          {copy.emptyResults}
                        </p>
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="px-3.5 py-1.5 rounded-md border border-[#D9D8D0] dark:border-[#2E3440] text-xs font-semibold hover:border-[#9A5B13] cursor-pointer"
                        >
                          {copy.resetFilters}
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#E3E2DC] dark:divide-[#2A2E35] overflow-hidden">
                        {filteredBatches.map((batch) => {
                          const isOpen = expandedBatchId === batch.id;
                          const pct =
                            batch.totalHeadcount > 0
                              ? Math.round((batch.deployedCount / batch.totalHeadcount) * 100)
                              : 0;
                          const stageIndex = MOBILIZATION_STAGE_ORDER.indexOf(batch.stage);

                          return (
                            <div key={batch.id} className="bg-white dark:bg-[#101318]">
                              <button
                                type="button"
                                onClick={() => setExpandedBatchId(isOpen ? null : batch.id)}
                                aria-expanded={isOpen}
                                className="w-full px-4 py-3.5 text-start hover:bg-[#FAF9F5] dark:hover:bg-[#151921] transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#525866] dark:text-[#9BA2AE]">
                                    <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                                      {batch.batchCode}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>{batch.corridor}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{batch.clientOrganization}</span>
                                  </div>
                                  <div className="font-display text-sm font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                    {batch.projectTitle}
                                  </div>
                                  <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                                    {batch.tradeCategory}
                                  </div>
                                </div>

                                <div className="flex items-center gap-4 shrink-0">
                                  <div className="text-end">
                                    <div className="font-mono text-xs font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                                      {batch.deployedCount}/{batch.totalHeadcount} ({pct}%)
                                    </div>
                                    <div
                                      className={`text-[11px] font-medium ${
                                        batch.stage === 'deployed'
                                          ? 'text-[#126032] dark:text-[#6EE7A8]'
                                          : 'text-[#9A5B13] dark:text-[#F2B766]'
                                      }`}
                                    >
                                      {stageLabelMap[batch.stage]}
                                    </div>
                                  </div>
                                  <ChevronDown
                                    className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] transition-transform duration-200 ${
                                      isOpen ? 'rotate-180' : ''
                                    }`}
                                    aria-hidden="true"
                                  />
                                </div>
                              </button>

                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{
                                      duration: prefersReducedMotion ? 0.01 : 0.28,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="overflow-hidden border-t border-[#EBEAE4] dark:border-[#232832] bg-[#FAF9F5] dark:bg-[#14171C]"
                                  >
                                    <div className="p-4 space-y-4">
                                      {/* 5-Stage Horizontal Pipeline Counts */}
                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                        {[
                                          {
                                            label: copy.stageTrade,
                                            count: batch.tradeTestedCount,
                                            idx: 0,
                                          },
                                          {
                                            label: copy.stageMedical,
                                            count: batch.medicalClearedCount,
                                            idx: 1,
                                          },
                                          {
                                            label: copy.stageVisa,
                                            count: batch.visaIssuedCount,
                                            idx: 2,
                                          },
                                          {
                                            label: copy.stageFlight,
                                            count:
                                              batch.stage === 'deployed'
                                                ? batch.totalHeadcount
                                                : Math.min(
                                                    batch.visaIssuedCount,
                                                    batch.deployedCount + 17
                                                  ),
                                            idx: 3,
                                          },
                                          {
                                            label: copy.stageDeployed,
                                            count: batch.deployedCount,
                                            idx: 4,
                                          },
                                        ].map((step) => {
                                          const reached = step.idx <= stageIndex;
                                          const frac =
                                            batch.totalHeadcount > 0
                                              ? Math.min(1, step.count / batch.totalHeadcount)
                                              : 0;
                                          return (
                                            <div
                                              key={step.label}
                                              className="py-2 px-2.5 border-b border-[#E3E2DC] dark:border-[#2A2E35]"
                                            >
                                              <div className="text-[10.5px] text-[#525866] dark:text-[#A4ABB6] truncate">
                                                {step.label}
                                              </div>
                                              <div
                                                className={`font-mono text-sm font-semibold tabular-nums mt-0.5 ${
                                                  reached
                                                    ? 'text-[#121417] dark:text-[#F7F7F4]'
                                                    : 'text-[#8C94A1]'
                                                }`}
                                              >
                                                {step.count}/{batch.totalHeadcount}
                                              </div>
                                              <div className="mt-1.5 h-1 w-full bg-[#E3E2DC] dark:bg-[#2A2E35] overflow-hidden">
                                                <motion.div
                                                  initial={false}
                                                  animate={{ scaleX: frac }}
                                                  transition={{
                                                    duration: prefersReducedMotion ? 0 : 0.35,
                                                  }}
                                                  className={`h-full w-full origin-left rtl:origin-right ${
                                                    frac >= 1
                                                      ? 'bg-[#126032] dark:bg-[#34D399]'
                                                      : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                                                  }`}
                                                />
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Metadata Row */}
                                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#525866] dark:text-[#A4ABB6]">
                                        <span>
                                          Origin:{' '}
                                          <strong className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                                            {batch.originHub}
                                          </strong>
                                        </span>
                                        <span>
                                          Site:{' '}
                                          <strong className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                                            {batch.destinationSite}
                                          </strong>
                                        </span>
                                        <span className="font-mono tabular-nums">
                                          Ref: {batch.complianceRef}
                                        </span>
                                        <span>
                                          Lead:{' '}
                                          <strong className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                                            {batch.leadCoordinator}
                                          </strong>
                                        </span>
                                        <span className="font-mono tabular-nums">
                                          Next departure: {batch.nextDepartureDate}
                                        </span>
                                      </div>

                                      {/* Dispatch Notes & Input */}
                                      <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-2.5">
                                        <div className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                          {copy.addDispatchNote} ({batch.notes.length})
                                        </div>
                                        <div className="flex flex-col sm:flex-row gap-2">
                                          <input
                                            type="text"
                                            maxLength={400}
                                            value={noteDrafts[batch.id] ?? ''}
                                            onChange={(e) =>
                                              setNoteDrafts((prev) => ({
                                                ...prev,
                                                [batch.id]: e.target.value,
                                              }))
                                            }
                                            placeholder={copy.notePlaceholder}
                                            className="flex-1 px-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                                          />
                                          <button
                                            type="button"
                                            disabled={
                                              postingNoteId === batch.id ||
                                              (noteDrafts[batch.id] ?? '').trim().length < 4
                                            }
                                            onClick={() => void handlePostDispatchNote(batch.id)}
                                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                          >
                                            {postingNoteId === batch.id ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                            ) : (
                                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                            )}
                                            <span>{copy.sendNote}</span>
                                          </button>
                                        </div>
                                        {batch.notes.length > 0 && (
                                          <ul className="divide-y divide-[#E3E2DC] dark:divide-[#232832] text-xs">
                                            {batch.notes.map((note) => (
                                              <li key={note.id} className="py-2 space-y-0.5">
                                                <div className="flex items-center justify-between gap-2 text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                                  <span>
                                                    <strong className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                                      {note.authorName}
                                                    </strong>{' '}
                                                    · {note.authorOrg}
                                                  </span>
                                                  <span className="font-mono tabular-nums shrink-0">
                                                    {formatShortDateTime(note.createdAtIso)}
                                                  </span>
                                                </div>
                                                <p className="text-[#374151] dark:text-[#D1D5DB] leading-relaxed">
                                                  {note.text}
                                                </p>
                                              </li>
                                            ))}
                                          </ul>
                                        )}
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}

              {/* VEHICLE SHIPPING TRACKING TAB */}
              {activeTab === 'shipping' &&
                (!hasShippingScope ? (
                  <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] p-8 text-center space-y-1.5">
                    <div className="font-display text-sm font-semibold">{copy.noScopeTitle}</div>
                    <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">{copy.noScopeBody}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search
                          className="w-3.5 h-3.5 text-[#6A707C] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={copy.searchPlaceholder}
                          className="w-full ps-9 pe-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7E8591] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        />
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-md bg-[#F3F2ED] dark:bg-[#161A21] overflow-x-auto">
                        {(['all', ...SHIPMENT_STAGE_ORDER] as const).map((stage) => (
                          <button
                            key={stage}
                            type="button"
                            onClick={() => setShippingFilter(stage)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                              shippingFilter === stage
                                ? 'bg-white dark:bg-[#232833] text-[#121417] dark:text-[#F2B766] shadow-xs'
                                : 'text-[#525866] dark:text-[#A4ABB6] hover:text-[#121417] dark:hover:text-white'
                            }`}
                          >
                            {stage === 'all' ? copy.filterAll : shipStageLabelMap[stage]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredShipments.length === 0 ? (
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] p-8 text-center space-y-3">
                        <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                          {copy.emptyResults}
                        </p>
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="px-3.5 py-1.5 rounded-md border border-[#D9D8D0] dark:border-[#2E3440] text-xs font-semibold hover:border-[#9A5B13] cursor-pointer"
                        >
                          {copy.resetFilters}
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#E3E2DC] dark:divide-[#2A2E35] overflow-hidden">
                        {filteredShipments.map((shp) => {
                          const isOpen = expandedShipmentId === shp.id;
                          const ModeIcon = shp.transportMode === 'air-cargo' ? Plane : Ship;
                          return (
                            <div key={shp.id} className="bg-white dark:bg-[#101318]">
                              <button
                                type="button"
                                onClick={() => setExpandedShipmentId(isOpen ? null : shp.id)}
                                aria-expanded={isOpen}
                                className="w-full px-4 py-3.5 text-start hover:bg-[#FAF9F5] dark:hover:bg-[#151921] transition-colors cursor-pointer space-y-2.5"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-[#525866] dark:text-[#9BA2AE]">
                                      <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                                        {shp.shipmentCode}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{shp.billOfLading}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>{shp.clientOrganization}</span>
                                    </div>
                                    <div className="font-display text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] flex items-center gap-2">
                                      <ModeIcon
                                        className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span className="truncate">{shp.vehicleTitle}</span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-4 shrink-0">
                                    <div className="text-end">
                                      <div className="font-mono text-xs font-semibold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                                        {shp.progressPct}% · ETA {shp.etaDate}
                                      </div>
                                      <div
                                        className={`text-[11px] font-medium ${
                                          shp.stage === 'delivered'
                                            ? 'text-[#126032] dark:text-[#6EE7A8]'
                                            : 'text-[#9A5B13] dark:text-[#F2B766]'
                                        }`}
                                      >
                                        {shipStageLabelMap[shp.stage]}
                                      </div>
                                    </div>
                                    <ChevronDown
                                      className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] transition-transform duration-200 ${
                                        isOpen ? 'rotate-180' : ''
                                      }`}
                                      aria-hidden="true"
                                    />
                                  </div>
                                </div>

                                <div className="flex items-center gap-2.5 text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                  <span className="truncate">{shp.originPort}</span>
                                  <div className="flex-1 h-1.5 rounded-full bg-[#EBEAE4] dark:bg-[#232832] overflow-hidden min-w-[60px]">
                                    <motion.div
                                      initial={false}
                                      animate={{ scaleX: Math.max(0.04, shp.progressPct / 100) }}
                                      transition={{ duration: prefersReducedMotion ? 0 : 0.4 }}
                                      className={`h-full w-full origin-left rtl:origin-right ${
                                        shp.stage === 'delivered'
                                          ? 'bg-[#126032] dark:bg-[#34D399]'
                                          : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                                      }`}
                                    />
                                  </div>
                                  <span className="truncate text-end">{shp.destinationPort}</span>
                                </div>
                              </button>

                              <AnimatePresence initial={false}>
                                {isOpen && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{
                                      duration: prefersReducedMotion ? 0.01 : 0.28,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="overflow-hidden border-t border-[#EBEAE4] dark:border-[#232832] bg-[#FAF9F5] dark:bg-[#14171C]"
                                  >
                                    <div className="p-4 space-y-4">
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border-b border-[#E3E2DC] dark:border-[#2A2E35] pb-3.5">
                                        <div>
                                          <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                            Vessel / Carrier
                                          </div>
                                          <div className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] mt-0.5">
                                            {shp.vesselOrFlight}
                                          </div>
                                          <div className="text-[11px] font-mono text-[#6A707C] dark:text-[#8E96A4]">
                                            {shp.containerNo}
                                          </div>
                                        </div>
                                        <div>
                                          <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                            VIN / Masked Lot &amp; Insurance
                                          </div>
                                          <div className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] mt-0.5 tabular-nums">
                                            {shp.vinOrLot}
                                          </div>
                                          <div className="text-[11px] font-mono text-[#6A707C] dark:text-[#8E96A4]">
                                            {shp.insurancePolicyRef}
                                          </div>
                                        </div>
                                        <div>
                                          <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                            Last Reported Position
                                          </div>
                                          <div className="font-medium text-[#121417] dark:text-[#F7F7F4] mt-0.5 inline-flex items-start gap-1">
                                            <Anchor
                                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                                              aria-hidden="true"
                                            />
                                            <span>{shp.lastPositionLabel}</span>
                                          </div>
                                          <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                            {shp.customsStatus}
                                          </div>
                                        </div>
                                      </div>

                                      {/* 5-Checkpoint Milestone Timeline */}
                                      <ol className="space-y-2.5 text-xs">
                                        {shp.checkpoints.map((cp) => (
                                          <li
                                            key={cp.id}
                                            className="flex items-start justify-between gap-3 py-1"
                                          >
                                            <div className="flex items-start gap-2.5 min-w-0">
                                              {cp.completed ? (
                                                <CheckCircle2
                                                  className="w-4 h-4 text-[#126032] dark:text-[#6EE7A8] shrink-0 mt-0.5"
                                                  aria-hidden="true"
                                                />
                                              ) : cp.current ? (
                                                <Clock
                                                  className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                                                  aria-hidden="true"
                                                />
                                              ) : (
                                                <MapPin
                                                  className="w-4 h-4 text-[#9BA2AE] dark:text-[#5C6470] shrink-0 mt-0.5"
                                                  aria-hidden="true"
                                                />
                                              )}
                                              <div className="min-w-0">
                                                <div
                                                  className={`font-medium ${
                                                    cp.completed || cp.current
                                                      ? 'text-[#121417] dark:text-[#F7F7F4]'
                                                      : 'text-[#6A707C] dark:text-[#8C94A1]'
                                                  }`}
                                                >
                                                  {cp.label}
                                                </div>
                                                <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                                  {cp.location}
                                                </div>
                                              </div>
                                            </div>
                                            <span className="font-mono text-[11px] tabular-nums text-[#525866] dark:text-[#9BA2AE] shrink-0 text-end">
                                              {cp.timestampLabel}
                                            </span>
                                          </li>
                                        ))}
                                      </ol>

                                      {/* Client ETA / Customs Confirmation */}
                                      <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
                                        {shp.acknowledgedByClient ? (
                                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#126032] dark:text-[#6EE7A8]">
                                            <span className="inline-flex items-center gap-1.5 font-semibold">
                                              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                                              <span>{copy.acknowledged}</span>
                                              {shp.acknowledgedNote && (
                                                <span className="font-normal text-[#4B515C] dark:text-[#CBD1DB]">
                                                  — {shp.acknowledgedNote}
                                                </span>
                                              )}
                                            </span>
                                            {shp.acknowledgedAtIso && (
                                              <span className="font-mono text-[11px] tabular-nums text-[#525866] dark:text-[#9BA2AE]">
                                                {formatShortDateTime(shp.acknowledgedAtIso)}
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <div className="flex flex-col sm:flex-row gap-2">
                                            <input
                                              type="text"
                                              maxLength={280}
                                              value={ackDrafts[shp.id] ?? ''}
                                              onChange={(e) =>
                                                setAckDrafts((prev) => ({
                                                  ...prev,
                                                  [shp.id]: e.target.value,
                                                }))
                                              }
                                              placeholder={copy.ackPlaceholder}
                                              className="flex-1 px-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                                            />
                                            <button
                                              type="button"
                                              disabled={ackingId === shp.id}
                                              onClick={() => void handleAcknowledgeShipment(shp.id)}
                                              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                            >
                                              {ackingId === shp.id ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                              ) : (
                                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                              )}
                                              <span>{copy.acknowledgeUpdate}</span>
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}

              {/* REAL ESTATE ESCROW DOCUMENTS TAB */}
              {activeTab === 'escrow' &&
                (!hasEscrowScope ? (
                  <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] p-8 text-center space-y-1.5">
                    <div className="font-display text-sm font-semibold">{copy.noScopeTitle}</div>
                    <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">{copy.noScopeBody}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-md">
                        <Search
                          className="w-3.5 h-3.5 text-[#6A707C] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={copy.searchPlaceholder}
                          className="w-full ps-9 pe-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#14171C] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7E8591] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        />
                      </div>

                      <div className="flex items-center gap-1 p-1 rounded-md bg-[#F3F2ED] dark:bg-[#161A21] overflow-x-auto">
                        {(
                          [
                            ['all', copy.filterAll],
                            ['verified', copy.escrowVerified],
                            ['pending-countersign', copy.escrowPending],
                            ['released', copy.escrowReleased],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setEscrowFilter(val)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                              escrowFilter === val
                                ? 'bg-white dark:bg-[#232833] text-[#121417] dark:text-[#F2B766] shadow-xs'
                                : 'text-[#525866] dark:text-[#A4ABB6] hover:text-[#121417] dark:hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {filteredDocs.length === 0 ? (
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] p-8 text-center space-y-3">
                        <p className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                          {copy.emptyResults}
                        </p>
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="px-3.5 py-1.5 rounded-md border border-[#D9D8D0] dark:border-[#2E3440] text-xs font-semibold hover:border-[#9A5B13] cursor-pointer"
                        >
                          {copy.resetFilters}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Document Selector List */}
                        <div className="lg:col-span-5 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#EBEAE4] dark:divide-[#232832] overflow-hidden">
                          {filteredDocs.map((doc) => {
                            const selected = activeEscrowDoc?.id === doc.id;
                            return (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => setSelectedDocId(doc.id)}
                                className={`w-full p-3.5 text-start transition-colors cursor-pointer space-y-1 ${
                                  selected
                                    ? 'bg-[#FAF7F0] dark:bg-[#1D1B17]'
                                    : 'bg-white dark:bg-[#101318] hover:bg-[#FAF9F5] dark:hover:bg-[#151921]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                                  <span
                                    className={`font-semibold ${
                                      selected
                                        ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                        : 'text-[#525866] dark:text-[#9BA2AE]'
                                    }`}
                                  >
                                    {doc.documentCode}
                                  </span>
                                  <span
                                    className={`font-sans font-medium ${
                                      doc.status === 'pending-countersign'
                                        ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                        : 'text-[#126032] dark:text-[#6EE7A8]'
                                    }`}
                                  >
                                    {doc.status === 'pending-countersign'
                                      ? copy.escrowPending
                                      : doc.status === 'released'
                                        ? copy.escrowReleased
                                        : copy.escrowVerified}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                                  {doc.title}
                                </div>
                                <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE] truncate">
                                  {doc.propertyTitle}
                                </div>
                                <div className="text-[11px] font-mono tabular-nums text-[#6A707C] dark:text-[#8E96A4] pt-0.5">
                                  {doc.totalValueFormatted} · {doc.fileSizeLabel} · {doc.issuedDate}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Inspected Escrow Document Dossier */}
                        {activeEscrowDoc && (
                          <div className="lg:col-span-7 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
                              <div className="space-y-1 min-w-0">
                                <div className="text-[11px] font-mono text-[#9A5B13] dark:text-[#F2B766] font-semibold">
                                  {activeEscrowDoc.documentCode} · {activeEscrowDoc.jurisdiction}
                                </div>
                                <h4 className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                                  {activeEscrowDoc.title}
                                </h4>
                                <div className="text-xs text-[#525866] dark:text-[#A4ABB6] inline-flex items-center gap-1.5">
                                  <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>{activeEscrowDoc.propertyTitle}</span>
                                </div>
                              </div>
                              <div className="text-start sm:text-end shrink-0">
                                <div className="font-mono text-base font-bold tabular-nums text-[#121417] dark:text-[#F7F7F4]">
                                  {activeEscrowDoc.totalValueFormatted}
                                </div>
                                <div className="text-[11px] font-mono tabular-nums text-[#525866] dark:text-[#9BA2AE]">
                                  {activeEscrowDoc.releasedPct}% released · {activeEscrowDoc.heldPct}% held
                                </div>
                              </div>
                            </div>

                            <p className="text-xs leading-relaxed text-[#4B515C] dark:text-[#CBD1DB]">
                              {activeEscrowDoc.summary}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                              <div>
                                <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                  Escrow Trustee Bank
                                </div>
                                <div className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                                  {activeEscrowDoc.escrowBank}
                                </div>
                                <div className="font-mono text-[11px] tabular-nums text-[#6A707C] dark:text-[#8E96A4]">
                                  {activeEscrowDoc.escrowAccountMasked}
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                                  Regulator Reference
                                </div>
                                <div className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4]">
                                  {activeEscrowDoc.regulatorRef}
                                </div>
                                <div className="text-[11px] text-[#6A707C] dark:text-[#8E96A4]">
                                  {activeEscrowDoc.pageCount} pages · Issued {activeEscrowDoc.issuedDate}
                                </div>
                              </div>
                            </div>

                            {/* Tranche Table */}
                            <div className="space-y-2 pt-2 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
                              <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                {copy.tranchesHeading}
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-[11.5px] border-collapse">
                                  <thead>
                                    <tr className="border-b border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#9BA2AE]">
                                      <th className="py-1.5 pe-2 text-start font-medium">Tranche</th>
                                      <th className="py-1.5 px-2 text-start font-medium">Milestone</th>
                                      <th className="py-1.5 px-2 text-end font-medium">Amount</th>
                                      <th className="py-1.5 ps-2 text-end font-medium">State</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#EBEAE4] dark:divide-[#232832]">
                                    {activeEscrowDoc.tranches.map((tr) => (
                                      <tr key={tr.label}>
                                        <td className="py-2 pe-2 font-medium text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                                          {tr.label} ({tr.percentage}%)
                                        </td>
                                        <td className="py-2 px-2 text-[#4B515C] dark:text-[#CBD1DB]">
                                          {tr.milestone}
                                        </td>
                                        <td className="py-2 px-2 font-mono tabular-nums text-end whitespace-nowrap text-[#121417] dark:text-[#F7F7F4]">
                                          {tr.amountFormatted}
                                        </td>
                                        <td
                                          className={`py-2 ps-2 text-end font-medium capitalize whitespace-nowrap ${
                                            tr.status === 'released'
                                              ? 'text-[#126032] dark:text-[#6EE7A8]'
                                              : tr.status === 'held'
                                                ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                                : 'text-[#6A707C] dark:text-[#8E96A4]'
                                          }`}
                                        >
                                          {tr.status}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            {/* Signatories & SHA-256 fingerprint */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E3E2DC] dark:border-[#2A2E35] text-xs">
                              <div>
                                <div className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                                  {copy.signatoriesHeading}
                                </div>
                                <ul className="space-y-0.5 text-[11.5px] text-[#4B515C] dark:text-[#CBD1DB]">
                                  {activeEscrowDoc.signatories.map((sig) => (
                                    <li key={sig}>· {sig}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <div className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1">
                                  SHA-256 Verification Hash
                                </div>
                                <p className="font-mono text-[10.5px] break-all text-[#525866] dark:text-[#9BA2AE] leading-relaxed">
                                  {activeEscrowDoc.sha256Fingerprint}
                                </p>
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                disabled={downloadingDocId === activeEscrowDoc.id}
                                onClick={() =>
                                  void handleEscrowAction(activeEscrowDoc, 'verified-download')
                                }
                                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                              >
                                {downloadingDocId === activeEscrowDoc.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>
                                  {downloadingDocId === activeEscrowDoc.id
                                    ? copy.generatingPdf
                                    : copy.downloadVerifiedPdf}
                                </span>
                              </button>

                              {activeEscrowDoc.status === 'pending-countersign' && (
                                <button
                                  type="button"
                                  disabled={signingDocId === activeEscrowDoc.id}
                                  onClick={() =>
                                    void handleEscrowAction(
                                      activeEscrowDoc,
                                      'countersign-flagged'
                                    )
                                  }
                                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-md border border-[#9A5B13] dark:border-[#D69E56] text-[#9A5B13] dark:text-[#F2B766] hover:bg-[#9A5B13] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                                >
                                  {signingDocId === activeEscrowDoc.id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                  <span>{copy.approveCountersign}</span>
                                </button>
                              )}
                            </div>

                            {/* Recent Access Audit Trail */}
                            {activeEscrowDoc.auditLog.length > 0 && (
                              <div className="pt-2 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-1.5">
                                <div className="text-[11px] font-semibold text-[#525866] dark:text-[#A4ABB6] inline-flex items-center gap-1.5">
                                  <FileText className="w-3 h-3" aria-hidden="true" />
                                  <span>
                                    {copy.auditTrailHeading} ({activeEscrowDoc.auditLog.length})
                                  </span>
                                </div>
                                <ul className="space-y-1 text-[11px] font-mono text-[#525866] dark:text-[#9BA2AE]">
                                  {activeEscrowDoc.auditLog.slice(0, 4).map((ev) => (
                                    <li
                                      key={ev.auditId}
                                      className="flex flex-wrap items-center justify-between gap-2"
                                    >
                                      <span>
                                        {ev.auditId} · {ev.action} · {ev.actorName}
                                      </span>
                                      <span className="tabular-nums">
                                        {formatShortDateTime(ev.timestampIso)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

              {/* ADMIN-ONLY PARTNER ACCESS MANAGEMENT TAB */}
              {activeTab === 'partners' && isAdmin && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                        {copy.partnerHeading}
                      </h3>
                      <p className="text-xs text-[#525866] dark:text-[#A4ABB6] mt-0.5">
                        {copy.partnerSubtitle}
                        {pendingRequestsCount > 0
                          ? ` · ${pendingRequestsCount} pending access request(s)`
                          : ''}
                      </p>
                    </div>

                    {partnersLoading ? (
                      <div className="h-32 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C]" />
                    ) : (
                      <div className="rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#EBEAE4] dark:divide-[#232832]">
                        {partners.map((acct) => (
                          <div key={acct.id} className="p-3.5 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                {acct.fullName}
                              </span>
                              <span className="font-mono text-[11px] text-[#9A5B13] dark:text-[#F2B766]">
                                {acct.partnerCode} · {acct.role.toUpperCase()}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#525866] dark:text-[#9BA2AE]">
                              {acct.organization} ·{' '}
                              <span className="font-mono">{acct.email}</span>
                              {acct.isEnvManaged ? ` · ${copy.envManagedTag}` : ''}
                            </div>
                            <div className="text-[11px] font-mono text-[#6A707C] dark:text-[#8E96A4]">
                              Scopes: {acct.allowedScopes.join(', ')} · Last login:{' '}
                              {acct.lastLoginIso ? formatShortDateTime(acct.lastLoginIso) : 'Pending'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => void handleCreatePartner(e)}
                    className="lg:col-span-5 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] p-4 space-y-3"
                  >
                    <h4 className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.createPartnerTitle}
                    </h4>

                    {partnerError && (
                      <div
                        role="alert"
                        className="p-2.5 rounded-md bg-[#FEF2F2] dark:bg-[#2A1215] border border-[#FECACA] dark:border-[#5C232A] text-xs text-[#991B1B] dark:text-[#FCA5A5]"
                      >
                        {partnerError}
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                        {copy.contactNameLabel}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        value={newPartnerName}
                        onChange={(e) => setNewPartnerName(e.target.value)}
                        className="w-full px-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                        {copy.orgLabel}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={newPartnerOrg}
                        onChange={(e) => setNewPartnerOrg(e.target.value)}
                        className="w-full px-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                        {copy.emailLabel}
                      </label>
                      <input
                        type="email"
                        required
                        maxLength={160}
                        value={newPartnerEmail}
                        onChange={(e) => setNewPartnerEmail(e.target.value)}
                        className="w-full px-3 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                        {copy.passcodeLabel} (min. 8 chars)
                      </label>
                      <div className="relative">
                        <input
                          type={showPartnerPasscode ? 'text' : 'password'}
                          required
                          minLength={8}
                          maxLength={128}
                          value={newPartnerPasscode}
                          onChange={(e) => setNewPartnerPasscode(e.target.value)}
                          className="w-full ps-3 pe-9 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPartnerPasscode((prev) => !prev)}
                          aria-label={
                            showPartnerPasscode ? copy.hidePasscode : copy.showPasscode
                          }
                          className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#6A707C] hover:text-[#121417] dark:hover:text-white cursor-pointer"
                        >
                          {showPartnerPasscode ? (
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                          Role
                        </label>
                        <select
                          value={newPartnerRole}
                          onChange={(e) => setNewPartnerRole(e.target.value as PortalRole)}
                          className="w-full px-2.5 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4]"
                        >
                          <option value="client">{copy.roleClient}</option>
                          <option value="partner">{copy.rolePartner}</option>
                          <option value="admin">{copy.roleAdmin}</option>
                        </select>
                      </div>

                      {newPartnerRole !== 'admin' && (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                            {copy.dossierOrgLabel}
                          </label>
                          <select
                            value={newPartnerOrgId}
                            onChange={(e) => setNewPartnerOrgId(e.target.value)}
                            className="w-full px-2.5 py-2 min-h-[38px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#2E3440] bg-white dark:bg-[#101318] text-[#121417] dark:text-[#F7F7F4]"
                          >
                            {(partnerOrgs.length > 0
                              ? partnerOrgs.filter((o) => o.id !== '*')
                              : [
                                  { id: 'org-najmat-dubai', label: 'Najmat Group LLC (Dubai)' },
                                  { id: 'org-albayan-ksa', label: 'Al-Bayan Infrastructure JV' },
                                  {
                                    id: 'org-gulf-prime',
                                    label: 'Gulf Prime Hospitality Partners',
                                  },
                                ]
                            ).map((org) => (
                              <option key={org.id} value={org.id}>
                                {org.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    {newPartnerRole !== 'admin' && (
                      <fieldset className="space-y-1.5">
                        <legend className="text-[11px] font-medium text-[#4B515C] dark:text-[#CBD1DB]">
                          {copy.modulesLabel}
                        </legend>
                        <div className="flex flex-wrap gap-3 text-xs">
                          {(
                            [
                              ['manpower', copy.scopeManpower],
                              ['vehicle-shipping', copy.scopeShipping],
                              ['escrow', copy.scopeEscrow],
                            ] as const
                          ).map(([scopeKey, label]) => {
                            const checked = newPartnerScopes.includes(scopeKey);
                            return (
                              <label
                                key={scopeKey}
                                className="inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setNewPartnerScopes((prev) =>
                                      checked
                                        ? prev.filter((s) => s !== scopeKey)
                                        : [...prev, scopeKey]
                                    )
                                  }
                                  className="accent-[#9A5B13]"
                                />
                                <span>{label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    )}

                    <button
                      type="submit"
                      disabled={creatingPartner}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-md bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {creatingPartner ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copy.createPartnerButton}</span>
                    </button>
                  </form>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
