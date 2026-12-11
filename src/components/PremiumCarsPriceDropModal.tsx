import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  Mail,
  Plus,
  Send,
  Smartphone,
  Trash2,
  TrendingDown,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  loadPriceDropAudioChimeEnabled,
  playPriceDropChime,
  savePriceDropAudioChimeEnabled,
} from '../audio/priceDropChime';
import { PREMIUM_CARS_CONTACT } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatCurrencyFromInr, formatEstimateRange } from '../utils/currency';
import { ComparableVehicle } from '../utils/vehicleCompareCatalog';
import {
  PriceAlertFrequency,
  PriceAlertScope,
  PriceDropSubscriptionRecord,
  VehiclePriceReductionEntry,
  clearPriceDropSubscription,
  importPriceDropSubscriptions,
  loadAllPriceDropSubscriptions,
  loadPriceDropSubscription,
  savePriceDropSubscription,
} from '../utils/priceDropAlerts';
import {
  downloadPriceDropAlertsCsv,
  parsePriceDropAlertsCsv,
} from '../utils/priceDropAlertCsvExport';
import {
  PREMIUM_CARS_PRICE_ALERT_COPY,
  type VehicleTierTabId,
} from './premiumCarsPriceAlertCopy';

interface PremiumCarsPriceDropModalProps {
  isOpen: boolean;
  onClose: () => void;
  allVehicles: ComparableVehicle[];
  presetVehicleId?: string | null;
  detectedReductions?: VehiclePriceReductionEntry[];
  onAcknowledgeReductions?: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHAR_PATTERN = /^[+\d\s\-().]{7,28}$/;

function isValidSmsPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 16 && PHONE_CHAR_PATTERN.test(phone);
}

interface TestAlertPreviewData {
  vehicleTitle: string;
  previousPriceFormatted: string;
  newPriceFormatted: string;
  dropPct: number;
  recipientEmail: string;
  recipientSms: string;
  emailActive: boolean;
  smsActive: boolean;
  timestampLabel: string;
}

const TIER_TAB_ORDER: VehicleTierTabId[] = [
  'all',
  'ultra-luxury',
  'luxury-suvs',
  'executive-sedans',
  'performance-coupes',
];

function classifyVehicleTier(vehicle: ComparableVehicle): Exclude<VehicleTierTabId, 'all'> {
  const haystack = `${vehicle.make} ${vehicle.title} ${vehicle.bodyStyle}`.toLowerCase();
  if (
    haystack.includes('rolls-royce') ||
    haystack.includes('maybach') ||
    haystack.includes('bentley') ||
    haystack.includes('saloon') ||
    vehicle.priceInr >= 45_000_000
  ) {
    return 'ultra-luxury';
  }
  if (
    haystack.includes('coupe') ||
    haystack.includes('sport') ||
    haystack.includes('gt') ||
    haystack.includes('convertible')
  ) {
    return 'performance-coupes';
  }
  if (haystack.includes('suv')) {
    return 'luxury-suvs';
  }
  return 'executive-sedans';
}

export function PremiumCarsPriceDropModal({
  isOpen,
  onClose,
  allVehicles,
  presetVehicleId = null,
  detectedReductions = [],
  onAcknowledgeReductions,
}: PremiumCarsPriceDropModalProps) {
  const { language } = useLanguage();
  const { currency } = useCurrency();
  const shouldReduceMotion = useReducedMotion();
  const copy = PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en;
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  const [allSubscriptions, setAllSubscriptions] = useState<PriceDropSubscriptionRecord[]>([]);
  const [savedRecord, setSavedRecord] = useState<PriceDropSubscriptionRecord | null>(null);
  const [isEditing, setIsEditing] = useState(true);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [scope, setScope] = useState<PriceAlertScope>('all-catalog');
  const [activeTierTab, setActiveTierTab] = useState<VehicleTierTabId>('all');
  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>([]);
  const [minDropPct, setMinDropPct] = useState<5 | 10 | 15>(5);
  const [frequency, setFrequency] = useState<PriceAlertFrequency>('instant');
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(true);
  const [smsPhone, setSmsPhone] = useState('');
  const [smsNotificationsEnabled, setSmsNotificationsEnabled] = useState(false);
  const [audioChimeEnabled, setAudioChimeEnabled] = useState<boolean>(() =>
    loadPriceDropAudioChimeEnabled()
  );
  const [togglingEmailAlerts, setTogglingEmailAlerts] = useState(false);
  const [togglingSmsAlerts, setTogglingSmsAlerts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [unsubscribing, setUnsubscribing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [csvExportToast, setCsvExportToast] = useState<string | null>(null);
  const [csvImportToast, setCsvImportToast] = useState<string | null>(null);
  const [csvImportError, setCsvImportError] = useState<string | null>(null);
  const [testAlertPreview, setTestAlertPreview] = useState<TestAlertPreviewData | null>(null);

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const smsPhoneInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const testPreviewRef = useRef<HTMLDivElement | null>(null);
  const csvToastTimerRef = useRef<number | null>(null);

  const vehicleMap = useMemo(() => {
    const map = new Map<string, ComparableVehicle>();
    for (const v of allVehicles) {
      map.set(v.id, v);
    }
    return map;
  }, [allVehicles]);

  const tierCounts = useMemo(() => {
    const counts: Record<VehicleTierTabId, number> = {
      all: allVehicles.length,
      'ultra-luxury': 0,
      'luxury-suvs': 0,
      'executive-sedans': 0,
      'performance-coupes': 0,
    };
    for (const v of allVehicles) {
      counts[classifyVehicleTier(v)] += 1;
    }
    return counts;
  }, [allVehicles]);

  const filteredTierVehicles = useMemo(() => {
    if (activeTierTab === 'all') return allVehicles;
    return allVehicles.filter((v) => classifyVehicleTier(v) === activeTierTab);
  }, [activeTierTab, allVehicles]);

  const reductionByVehicleId = useMemo(() => {
    const map = new Map<string, VehiclePriceReductionEntry>();
    for (const item of detectedReductions) {
      map.set(item.vehicleId, item);
    }
    return map;
  }, [detectedReductions]);

  useEffect(() => {
    return () => {
      if (csvToastTimerRef.current !== null) {
        window.clearTimeout(csvToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const list = loadAllPriceDropSubscriptions();
    const existing = list[0] ?? loadPriceDropSubscription();
    setAllSubscriptions(list);
    setErrorMsg(null);
    setCsvExportToast(null);
    setCsvImportToast(null);
    setCsvImportError(null);
    setSubmitting(false);
    setUnsubscribing(false);
    setActiveTierTab('all');
    setTestAlertPreview(null);
    setAudioChimeEnabled(loadPriceDropAudioChimeEnabled());

    if (existing) {
      setSavedRecord(existing);
      setEmail(existing.email);
      setFullName(existing.fullName ?? '');
      setSmsPhone(existing.smsPhone ?? '');
      setMinDropPct(existing.minDropPct);
      setFrequency(existing.frequency);
      setEmailNotificationsEnabled(existing.emailNotificationsEnabled !== false);
      setSmsNotificationsEnabled(
        Boolean(existing.smsNotificationsEnabled && existing.smsPhone)
      );
      if (presetVehicleId && !existing.vehicleIds.includes(presetVehicleId)) {
        setScope('specific-models');
        setSelectedVehicleIds([...existing.vehicleIds, presetVehicleId].slice(0, 12));
        setIsEditing(true);
      } else {
        setScope(existing.scope);
        setSelectedVehicleIds(existing.vehicleIds);
        if (existing.scope === 'luxury-suvs') setActiveTierTab('luxury-suvs');
        if (existing.scope === 'executive-sedans') setActiveTierTab('executive-sedans');
        setIsEditing(false);
      }
    } else {
      setSavedRecord(null);
      setIsEditing(true);
      setEmail('');
      setFullName('');
      setSmsPhone('');
      setMinDropPct(5);
      setFrequency('instant');
      setEmailNotificationsEnabled(true);
      setSmsNotificationsEnabled(false);
      if (presetVehicleId) {
        setScope('specific-models');
        setSelectedVehicleIds([presetVehicleId]);
      } else {
        setScope('all-catalog');
        setSelectedVehicleIds([]);
      }
      window.setTimeout(() => {
        emailInputRef.current?.focus({ preventScroll: true });
      }, 90);
    }

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, onClose, presetVehicleId]);

  if (typeof document === 'undefined') return null;

  const toggleVehicleId = (id: string) => {
    if (scope !== 'specific-models') {
      setScope('specific-models');
    }
    if (errorMsg) setErrorMsg(null);
    setSelectedVehicleIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 12
          ? [...prev, id]
          : prev
    );
  };

  const handleSelectVisibleTier = () => {
    setScope('specific-models');
    if (errorMsg) setErrorMsg(null);
    setSelectedVehicleIds((prev) => {
      const merged = new Set(prev);
      for (const v of filteredTierVehicles) {
        if (merged.size >= 12) break;
        merged.add(v.id);
      }
      return Array.from(merged);
    });
  };

  const handleClearVisibleTier = () => {
    const visibleSet = new Set(filteredTierVehicles.map((v) => v.id));
    setSelectedVehicleIds((prev) => prev.filter((id) => !visibleSet.has(id)));
  };

  const handleToggleAudioChime = () => {
    const next = !audioChimeEnabled;
    setAudioChimeEnabled(next);
    savePriceDropAudioChimeEnabled(next);
    if (next) {
      playPriceDropChime({ force: true });
    }
  };

  const handleTriggerTestAlert = () => {
    const selectedSample =
      scope === 'specific-models' && selectedVehicleIds.length > 0
        ? vehicleMap.get(selectedVehicleIds[0])
        : undefined;
    const sampleVehicle = selectedSample ?? filteredTierVehicles[0] ?? allVehicles[0];
    const vehicleTitle = sampleVehicle?.title ?? 'Range Rover Autobiography LWB';
    const basePriceInr =
      sampleVehicle && Number.isFinite(sampleVehicle.priceInr) && sampleVehicle.priceInr > 0
        ? sampleVehicle.priceInr
        : 34_200_000;
    const droppedPriceInr = Math.max(100_000, Math.round(basePriceInr * (1 - minDropPct / 100)));

    setTestAlertPreview({
      vehicleTitle,
      previousPriceFormatted: formatCurrencyFromInr(basePriceInr, currency),
      newPriceFormatted: formatCurrencyFromInr(droppedPriceInr, currency),
      dropPct: minDropPct,
      recipientEmail: email.trim() || copy.emailPlaceholder,
      recipientSms: smsPhone.trim() || copy.smsPhonePlaceholder,
      emailActive: emailNotificationsEnabled,
      smsActive: Boolean(smsNotificationsEnabled && smsPhone.trim()),
      timestampLabel: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    if (audioChimeEnabled) {
      playPriceDropChime({ force: true });
    }

    window.setTimeout(() => {
      testPreviewRef.current?.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }, 60);
  };

  const formatVehiclePrice = (vehicle: ComparableVehicle): string => {
    if (vehicle.priceMaxInr && vehicle.priceMaxInr > vehicle.priceInr) {
      return formatEstimateRange(
        { minInr: vehicle.priceInr, maxInr: vehicle.priceMaxInr },
        currency
      );
    }
    if (vehicle.priceInr) {
      return formatCurrencyFromInr(vehicle.priceInr, currency);
    }
    return '—';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setErrorMsg(copy.errors.invalidEmail);
      emailInputRef.current?.focus({ preventScroll: true });
      return;
    }

    const trimmedSmsPhone = smsPhone.trim();
    if (
      (trimmedSmsPhone && !isValidSmsPhone(trimmedSmsPhone)) ||
      (smsNotificationsEnabled && !isValidSmsPhone(trimmedSmsPhone))
    ) {
      setErrorMsg(copy.errors.invalidPhone);
      smsPhoneInputRef.current?.focus({ preventScroll: true });
      return;
    }

    if (scope === 'specific-models' && selectedVehicleIds.length === 0) {
      setErrorMsg(copy.errors.selectVehicle);
      return;
    }

    const activeVehicleIds = scope === 'specific-models' ? selectedVehicleIds : [];
    const activeVehicleTitles = activeVehicleIds
      .map((id) => vehicleMap.get(id)?.title)
      .filter((title): title is string => Boolean(title));
    const finalSmsEnabled = Boolean(smsNotificationsEnabled && trimmedSmsPhone);

    setSubmitting(true);

    let nextRecord: PriceDropSubscriptionRecord | null = null;
    try {
      const response = await fetch('/api/premium-cars/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          fullName: fullName.trim() || undefined,
          scope,
          minDropPct,
          frequency,
          vehicleIds: activeVehicleIds,
          vehicleTitles: activeVehicleTitles,
          currency,
          emailNotificationsEnabled,
          smsNotificationsEnabled: finalSmsEnabled,
          smsPhone: trimmedSmsPhone || undefined,
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          subscriptionId: string;
          email: string;
          fullName?: string | null;
          scope: PriceAlertScope;
          minDropPct: 5 | 10 | 15;
          frequency: PriceAlertFrequency;
          vehicleIds: string[];
          vehicleTitles: string[];
          currency: string;
          emailNotificationsEnabled?: boolean;
          smsNotificationsEnabled?: boolean;
          smsPhone?: string | null;
          subscribedAtIso: string;
          updatedAtIso: string;
          emailConfirmationSent?: boolean;
        };
        nextRecord = {
          subscriptionId: data.subscriptionId,
          email: data.email,
          fullName: data.fullName ?? undefined,
          scope: data.scope,
          minDropPct: data.minDropPct,
          frequency: data.frequency,
          vehicleIds: data.vehicleIds,
          vehicleTitles: data.vehicleTitles,
          currency: data.currency,
          emailNotificationsEnabled:
            typeof data.emailNotificationsEnabled === 'boolean'
              ? data.emailNotificationsEnabled
              : emailNotificationsEnabled,
          smsNotificationsEnabled:
            typeof data.smsNotificationsEnabled === 'boolean'
              ? data.smsNotificationsEnabled
              : finalSmsEnabled,
          smsPhone: data.smsPhone ?? (trimmedSmsPhone || undefined),
          subscribedAtIso: data.subscribedAtIso,
          updatedAtIso: data.updatedAtIso,
          syncedWithServer: true,
          emailConfirmationSent: data.emailConfirmationSent,
        };
      } else {
        const errData = (await response.json().catch(() => null)) as { error?: string } | null;
        if (response.status >= 400 && response.status < 500 && errData?.error) {
          setErrorMsg(errData.error);
          setSubmitting(false);
          return;
        }
      }
    } catch {
      // Offline / network fallback handled below
    }

    if (!nextRecord) {
      const nowIso = new Date().toISOString();
      nextRecord = {
        subscriptionId:
          savedRecord?.subscriptionId ||
          `ME-PDA-${nowIso.slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`,
        email: trimmedEmail,
        fullName: fullName.trim() || undefined,
        scope,
        minDropPct,
        frequency,
        vehicleIds: activeVehicleIds,
        vehicleTitles: activeVehicleTitles,
        currency,
        emailNotificationsEnabled,
        smsNotificationsEnabled: finalSmsEnabled,
        smsPhone: trimmedSmsPhone || undefined,
        subscribedAtIso: savedRecord?.subscribedAtIso ?? nowIso,
        updatedAtIso: nowIso,
        syncedWithServer: false,
      };
    }

    savePriceDropSubscription(nextRecord);
    const updatedList = loadAllPriceDropSubscriptions();
    setAllSubscriptions(updatedList);
    setSavedRecord(nextRecord);
    setIsEditing(false);
    setSubmitting(false);
  };

  const handleToggleSavedEmailNotifications = async () => {
    if (!savedRecord || togglingEmailAlerts) return;
    const nextEnabled = savedRecord.emailNotificationsEnabled === false;
    const nextFrequency: PriceAlertFrequency = nextEnabled ? 'instant' : savedRecord.frequency;
    const nowIso = new Date().toISOString();
    const optimistic: PriceDropSubscriptionRecord = {
      ...savedRecord,
      emailNotificationsEnabled: nextEnabled,
      frequency: nextFrequency,
      updatedAtIso: nowIso,
    };

    setSavedRecord(optimistic);
    setEmailNotificationsEnabled(nextEnabled);
    setFrequency(nextFrequency);
    savePriceDropSubscription(optimistic);
    setAllSubscriptions(loadAllPriceDropSubscriptions());
    setTogglingEmailAlerts(true);

    try {
      const response = await fetch('/api/premium-cars/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: optimistic.email,
          fullName: optimistic.fullName,
          scope: optimistic.scope,
          minDropPct: optimistic.minDropPct,
          frequency: optimistic.frequency,
          vehicleIds: optimistic.vehicleIds,
          vehicleTitles: optimistic.vehicleTitles,
          currency: optimistic.currency,
          emailNotificationsEnabled: nextEnabled,
          smsNotificationsEnabled: Boolean(optimistic.smsNotificationsEnabled && optimistic.smsPhone),
          smsPhone: optimistic.smsPhone,
        }),
      });
      if (response.ok) {
        const synced: PriceDropSubscriptionRecord = {
          ...optimistic,
          syncedWithServer: true,
        };
        savePriceDropSubscription(synced);
        setSavedRecord(synced);
        setAllSubscriptions(loadAllPriceDropSubscriptions());
      }
    } catch {
      // Keep local update if offline
    } finally {
      setTogglingEmailAlerts(false);
    }
  };

  const handleToggleSavedSmsNotifications = async () => {
    if (!savedRecord || togglingSmsAlerts) return;
    if (!savedRecord.smsPhone || !isValidSmsPhone(savedRecord.smsPhone)) {
      setSmsNotificationsEnabled(true);
      setIsEditing(true);
      window.setTimeout(() => {
        smsPhoneInputRef.current?.focus({ preventScroll: true });
      }, 90);
      return;
    }

    const nextEnabled = !(savedRecord.smsNotificationsEnabled && savedRecord.smsPhone);
    const nowIso = new Date().toISOString();
    const optimistic: PriceDropSubscriptionRecord = {
      ...savedRecord,
      smsNotificationsEnabled: nextEnabled,
      updatedAtIso: nowIso,
    };

    setSavedRecord(optimistic);
    setSmsNotificationsEnabled(nextEnabled);
    savePriceDropSubscription(optimistic);
    setAllSubscriptions(loadAllPriceDropSubscriptions());
    setTogglingSmsAlerts(true);

    try {
      const response = await fetch('/api/premium-cars/price-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: optimistic.email,
          fullName: optimistic.fullName,
          scope: optimistic.scope,
          minDropPct: optimistic.minDropPct,
          frequency: optimistic.frequency,
          vehicleIds: optimistic.vehicleIds,
          vehicleTitles: optimistic.vehicleTitles,
          currency: optimistic.currency,
          emailNotificationsEnabled: optimistic.emailNotificationsEnabled !== false,
          smsNotificationsEnabled: nextEnabled,
          smsPhone: optimistic.smsPhone,
        }),
      });
      if (response.ok) {
        const synced: PriceDropSubscriptionRecord = {
          ...optimistic,
          syncedWithServer: true,
        };
        savePriceDropSubscription(synced);
        setSavedRecord(synced);
        setAllSubscriptions(loadAllPriceDropSubscriptions());
      }
    } catch {
      // Keep local update if offline
    } finally {
      setTogglingSmsAlerts(false);
    }
  };

  const handleSelectSavedSubscription = (record: PriceDropSubscriptionRecord) => {
    setSavedRecord(record);
    setEmail(record.email);
    setFullName(record.fullName ?? '');
    setSmsPhone(record.smsPhone ?? '');
    setScope(record.scope);
    setSelectedVehicleIds(record.vehicleIds);
    setMinDropPct(record.minDropPct);
    setFrequency(record.frequency);
    setEmailNotificationsEnabled(record.emailNotificationsEnabled !== false);
    setSmsNotificationsEnabled(Boolean(record.smsNotificationsEnabled && record.smsPhone));
    setErrorMsg(null);
    setIsEditing(false);
  };

  const handleStartNewSubscription = () => {
    setSavedRecord(null);
    setEmail('');
    setFullName('');
    setSmsPhone('');
    setScope('all-catalog');
    setSelectedVehicleIds([]);
    setMinDropPct(5);
    setFrequency('instant');
    setEmailNotificationsEnabled(true);
    setSmsNotificationsEnabled(false);
    setErrorMsg(null);
    setIsEditing(true);
    window.setTimeout(() => {
      emailInputRef.current?.focus({ preventScroll: true });
    }, 60);
  };

  const showTimedCsvToast = (kind: 'export' | 'import', message: string) => {
    if (kind === 'export') {
      setCsvImportToast(null);
      setCsvExportToast(message);
    } else {
      setCsvExportToast(null);
      setCsvImportToast(message);
    }
    if (csvToastTimerRef.current !== null) {
      window.clearTimeout(csvToastTimerRef.current);
    }
    csvToastTimerRef.current = window.setTimeout(() => {
      setCsvExportToast(null);
      setCsvImportToast(null);
    }, 4500);
  };

  const handleExportCsv = () => {
    setCsvImportError(null);
    const recordsToExport =
      allSubscriptions.length > 0
        ? allSubscriptions
        : savedRecord
          ? [savedRecord]
          : loadAllPriceDropSubscriptions();
    if (recordsToExport.length === 0) return;

    const result = downloadPriceDropAlertsCsv(recordsToExport);
    showTimedCsvToast('export', copy.exportCsvSuccessDetail(result.count, result.filename));
  };

  const handleImportCsvClick = () => {
    setCsvImportError(null);
    importInputRef.current?.click();
  };

  const handleImportCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCsvImportError(null);
    if (file.size > 1024 * 1024) {
      setCsvImportError(copy.importCsvErrorSize);
      return;
    }

    try {
      const text = await file.text();
      const { records, skippedRows } = parsePriceDropAlertsCsv(text, allVehicles);
      if (records.length === 0) {
        setCsvImportError(copy.importCsvErrorEmpty);
        return;
      }

      const { importedCount } = importPriceDropSubscriptions(records);
      const updatedList = loadAllPriceDropSubscriptions();
      setAllSubscriptions(updatedList);

      const primary = updatedList[0];
      if (primary) {
        setSavedRecord(primary);
        setEmail(primary.email);
        setFullName(primary.fullName ?? '');
        setSmsPhone(primary.smsPhone ?? '');
        setScope(primary.scope);
        setSelectedVehicleIds(primary.vehicleIds);
        setMinDropPct(primary.minDropPct);
        setFrequency(primary.frequency);
        setEmailNotificationsEnabled(primary.emailNotificationsEnabled !== false);
        setSmsNotificationsEnabled(Boolean(primary.smsNotificationsEnabled && primary.smsPhone));
        setErrorMsg(null);
        setIsEditing(false);
      }

      showTimedCsvToast('import', copy.importCsvSuccessDetail(importedCount, skippedRows));

      // Best-effort background sync with server endpoint (silent if offline)
      void Promise.allSettled(
        records.slice(0, 10).map(async (rec) => {
          const res = await fetch('/api/premium-cars/price-alerts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: rec.email,
              fullName: rec.fullName,
              scope: rec.scope,
              minDropPct: rec.minDropPct,
              frequency: rec.frequency,
              vehicleIds: rec.vehicleIds,
              vehicleTitles: rec.vehicleTitles,
              currency: rec.currency,
              emailNotificationsEnabled: rec.emailNotificationsEnabled !== false,
              smsNotificationsEnabled: Boolean(rec.smsNotificationsEnabled && rec.smsPhone),
              smsPhone: rec.smsPhone,
            }),
          });
          if (res.ok) {
            savePriceDropSubscription({ ...rec, syncedWithServer: true });
          }
        })
      ).then(() => {
        const syncedList = loadAllPriceDropSubscriptions();
        setAllSubscriptions(syncedList);
        if (syncedList[0]) {
          setSavedRecord((prev) =>
            prev
              ? syncedList.find((item) => item.email.toLowerCase() === prev.email.toLowerCase()) ??
                prev
              : syncedList[0]
          );
        }
      });
    } catch {
      setCsvImportError(copy.importCsvErrorEmpty);
    }
  };

  const handleUnsubscribe = async () => {
    if (unsubscribing) return;
    setUnsubscribing(true);
    const targetEmail = savedRecord?.email ?? email.trim();
    const targetKey = savedRecord?.subscriptionId ?? targetEmail;
    if (targetEmail) {
      try {
        await fetch('/api/premium-cars/price-alerts', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: targetEmail }),
        });
      } catch {
        // Proceed with local removal even if offline
      }
    }
    clearPriceDropSubscription(targetKey || undefined);
    const remaining = loadAllPriceDropSubscriptions();
    setAllSubscriptions(remaining);
    if (remaining.length > 0) {
      const next = remaining[0];
      setSavedRecord(next);
      setEmail(next.email);
      setFullName(next.fullName ?? '');
      setSmsPhone(next.smsPhone ?? '');
      setScope(next.scope);
      setSelectedVehicleIds(next.vehicleIds);
      setMinDropPct(next.minDropPct);
      setFrequency(next.frequency);
      setEmailNotificationsEnabled(next.emailNotificationsEnabled !== false);
      setSmsNotificationsEnabled(Boolean(next.smsNotificationsEnabled && next.smsPhone));
      setIsEditing(false);
    } else {
      setSavedRecord(null);
      setEmail('');
      setFullName('');
      setSmsPhone('');
      setScope('all-catalog');
      setSelectedVehicleIds([]);
      setEmailNotificationsEnabled(true);
      setSmsNotificationsEnabled(false);
      setIsEditing(true);
    }
    setUnsubscribing(false);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 min-h-[42px] text-xs sm:text-sm rounded-md bg-[#FAFAF8] dark:bg-[#121519] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#323842] placeholder:text-[#8E95A2] focus:outline-none focus:border-[#9A5B13] dark:focus:border-[#D69E56] focus:ring-1 focus:ring-[#9A5B13] dark:focus:ring-[#D69E56] transition-colors';

  const activeScopeSummary = (rec: PriceDropSubscriptionRecord) => {
    if (rec.scope === 'specific-models' && rec.vehicleTitles.length > 0) {
      return rec.vehicleTitles.join(', ');
    }
    return copy.scopes[rec.scope];
  };

  const renderPulseDot = (tone: 'emerald' | 'crimson' | 'amber') => {
    const pingColor =
      tone === 'crimson'
        ? 'bg-[#DC2626] dark:bg-[#F87171]'
        : tone === 'amber'
          ? 'bg-[#9A5B13] dark:bg-[#F2C98A]'
          : 'bg-[#1E6B43] dark:bg-[#5BD68D]';
    const auraColor =
      tone === 'crimson'
        ? 'bg-[#DC2626]/70 dark:bg-[#F87171]/75'
        : tone === 'amber'
          ? 'bg-[#9A5B13]/65 dark:bg-[#F2C98A]/70'
          : 'bg-[#1E6B43]/65 dark:bg-[#5BD68D]/70';
    const ringColor =
      tone === 'crimson'
        ? 'border-[#DC2626]/80 dark:border-[#FCA5A5]/85'
        : tone === 'amber'
          ? 'border-[#9A5B13]/80 dark:border-[#F2C98A]/85'
          : 'border-[#1E6B43]/80 dark:border-[#5BD68D]/85';
    const coreColor =
      tone === 'crimson'
        ? 'bg-[#B42318] dark:bg-[#FCA5A5] shadow-[0_0_8px_rgba(220,38,38,0.6)] dark:shadow-[0_0_10px_rgba(248,113,113,0.7)]'
        : tone === 'amber'
          ? 'bg-[#9A5B13] dark:bg-[#D69E56] shadow-[0_0_8px_rgba(154,91,19,0.5)] dark:shadow-[0_0_10px_rgba(214,158,86,0.6)]'
          : 'bg-[#1E6B43] dark:bg-[#5BD68D] shadow-[0_0_8px_rgba(30,107,67,0.5)] dark:shadow-[0_0_10px_rgba(91,214,141,0.65)]';

    return (
      <span className="relative flex h-2.5 w-2.5 items-center justify-center shrink-0" aria-hidden="true">
        {!shouldReduceMotion && (
          <>
            <motion.span
              animate={{ scale: [1, 1.85, 1], opacity: [0.65, 0.18, 0.65] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
              className={`absolute inset-0 rounded-full blur-[3px] ${auraColor}`}
            />
            <motion.span
              animate={{ scale: [0.85, 2.05], opacity: [0.75, 0] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute inset-0 rounded-full border ${ringColor}`}
            />
          </>
        )}
        <motion.span
          animate={shouldReduceMotion ? undefined : { scale: [1, 1.15, 1] }}
          transition={
            shouldReduceMotion
              ? undefined
              : { duration: 2.1, repeat: Infinity, ease: 'easeInOut' }
          }
          className={`relative inline-flex h-2 w-2 rounded-full ${coreColor} ${
            shouldReduceMotion ? pingColor : ''
          }`}
        />
      </span>
    );
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="price-drop-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="price-drop-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-[88] flex items-center justify-center p-4 bg-black/72 backdrop-blur-[2px] print:hidden"
          onClick={onClose}
        >
          <motion.div
            key="price-drop-modal-card"
            dir={dir}
            onClick={(e) => e.stopPropagation()}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
            }
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] shadow-2xl"
          >
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 bg-white/95 dark:bg-[#16191D]/95 backdrop-blur-sm border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#9A5B13] dark:text-[#F2C98A]">
                  <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{copy.kicker}</span>
                </div>
                <h2
                  id="price-drop-modal-title"
                  className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4] mt-0.5 text-balance"
                >
                  {savedRecord && !isEditing ? copy.confirmedTitle : copy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.closeBtn}
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white hover:bg-[#F2F1EC] dark:hover:bg-[#22262E] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Clean Catalog Metadata Strip */}
            <div className="px-5 sm:px-6 py-2.5 bg-[#FAFAF8] dark:bg-[#121519] border-b border-[#EBEAE4] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                  {copy.monitoredCountLabel(allVehicles.length)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{currency}</span>
                <span aria-hidden="true">·</span>
                <span>{PREMIUM_CARS_CONTACT.name}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2 ms-auto">
                {allSubscriptions.length > 0 && (
                  <>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#F0FDF4] dark:bg-[#10261A] border border-[#86EFAC]/60 dark:border-[#1E6B43]/80 text-[11px] font-mono font-semibold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums">
                      {renderPulseDot('emerald')}
                      <span>{copy.activeCountLabel(allSubscriptions.length)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      title={copy.exportCsvTitle}
                      className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1A1E24] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {csvExportToast ? (
                        <Check className="w-3 h-3 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                      ) : (
                        <Download className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                      )}
                      <span>{csvExportToast ? copy.exportedCsvBtn : copy.exportCsvBtn}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleImportCsvClick}
                  title={copy.importCsvTitle}
                  className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1A1E24] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                  <span>{copy.importCsvBtn}</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => void handleImportCsvFile(e)}
                  className="hidden"
                  aria-hidden="true"
                />
              </div>
            </div>

            <AnimatePresence initial={false}>
              {(csvExportToast || csvImportToast) && (
                <motion.div
                  key="csv-toast"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: shouldReduceMotion ? 0.01 : 0.18 }}
                  role="status"
                  aria-live="polite"
                  className="mx-5 sm:mx-6 mt-4 px-3.5 py-2.5 rounded-md bg-[#F0FDF4] dark:bg-[#10261A] border border-[#86EFAC]/60 dark:border-[#1E6B43] text-xs text-[#1E6B43] dark:text-[#5BD68D] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-medium">{csvImportToast ?? csvExportToast}</span>
                </motion.div>
              )}

              {csvImportError && (
                <motion.div
                  key="csv-error"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: shouldReduceMotion ? 0.01 : 0.18 }}
                  role="alert"
                  className="mx-5 sm:mx-6 mt-4 px-3.5 py-2.5 rounded-md bg-[#FEF2F2] dark:bg-[#2A1517] border border-[#FCA5A5]/60 dark:border-[#7F1D1D] text-xs text-[#B42318] dark:text-[#F87171]"
                >
                  {csvImportError}
                </motion.div>
              )}

              {detectedReductions.length > 0 && (
                <motion.div
                  key="detected-reductions"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: shouldReduceMotion ? 0.01 : 0.22 }}
                  className="mx-5 sm:mx-6 mt-4 p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1517] border border-[#FCA5A5]/70 dark:border-[#7F1D1D] space-y-2.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#B42318] dark:text-[#FCA5A5] flex items-center gap-2">
                        {renderPulseDot('crimson')}
                        <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{copy.reductionsDetectedTitle(detectedReductions.length)}</span>
                      </p>
                      <p className="text-[11px] text-[#7F1D1D] dark:text-[#FECACA] mt-0.5 leading-relaxed">
                        {copy.reductionsDetectedSubtitle}
                      </p>
                    </div>
                    {onAcknowledgeReductions && (
                      <button
                        type="button"
                        onClick={onAcknowledgeReductions}
                        className="px-2.5 py-1 min-h-[28px] text-[11px] font-semibold text-[#B42318] dark:text-[#FCA5A5] bg-white dark:bg-[#1E1416] border border-[#FCA5A5] dark:border-[#7F1D1D] hover:bg-[#FEE2E2] dark:hover:bg-[#3A1B1E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.markReviewedBtn}
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {detectedReductions.map((item) => (
                      <div
                        key={item.vehicleId}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-white/85 dark:bg-[#16191D]/90 border border-[#FECACA]/70 dark:border-[#7F1D1D]/60 text-[11px]"
                      >
                        <span className="font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                          {item.title}
                        </span>
                        <div dir="ltr" className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                          <span className="line-through text-[#8E95A2]">
                            {formatCurrencyFromInr(item.previousPriceInr, currency)}
                          </span>
                          <span className="font-bold text-[#B42318] dark:text-[#FCA5A5]">
                            {formatCurrencyFromInr(item.newPriceInr, currency)}
                          </span>
                          <motion.span
                            initial={shouldReduceMotion ? false : { scale: 0.75, opacity: 0 }}
                            animate={
                              shouldReduceMotion
                                ? { opacity: 1 }
                                : { scale: [1, 1.07, 1], opacity: 1 }
                            }
                            transition={
                              shouldReduceMotion
                                ? { duration: 0.01 }
                                : {
                                    scale: {
                                      duration: 2.1,
                                      repeat: Infinity,
                                      ease: 'easeInOut',
                                    },
                                    opacity: { duration: 0.2 },
                                  }
                            }
                            className="relative inline-flex items-center px-1.5 py-0.5 rounded bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#B91C1C] text-white text-[10px] font-bold shadow-[0_0_12px_rgba(220,38,38,0.58)] dark:shadow-[0_0_14px_rgba(248,113,113,0.65)] ring-1 ring-white/40 dark:ring-[#FCA5A5]/45"
                          >
                            -{item.dropPct}%
                          </motion.span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {savedRecord && !isEditing ? (
                <motion.div
                  key="confirmed-view"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: 'easeOut' }}
                  className="p-5 sm:p-6 space-y-5"
                >
            <div className="flex items-start gap-3 p-4 rounded-lg bg-[#F0FDF4] dark:bg-[#10261A] border border-[#86EFAC]/60 dark:border-[#1E6B43]">
              <CheckCircle2
                className="w-5 h-5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="text-xs text-[#121417] dark:text-[#E8F5ED] space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <BellRing
                    className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{copy.confirmedHeading}</span>
                </p>
                <p className="text-[#3C4A42] dark:text-[#BDD6C7] leading-relaxed">
                  {copy.confirmedBody}
                </p>
                {!savedRecord.syncedWithServer && (
                  <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                    {copy.confirmedOfflineNote}
                  </p>
                )}
              </div>
            </div>

            {allSubscriptions.length > 1 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9]">
                  {copy.savedAlertsListLabel} ({allSubscriptions.length})
                </p>
                <div className="max-h-36 overflow-y-auto rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#EBEAE4] dark:divide-[#262B33] bg-[#FAFAF8] dark:bg-[#121519]">
                  {allSubscriptions.map((item) => {
                    const isSelected = item.subscriptionId === savedRecord.subscriptionId;
                    return (
                      <button
                        key={item.subscriptionId}
                        type="button"
                        onClick={() => handleSelectSavedSubscription(item)}
                        className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-start text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-[#1C2026] font-semibold text-[#121417] dark:text-[#F7F7F4]'
                            : 'text-[#4B515C] dark:text-[#CBD1DB] hover:bg-white/70 dark:hover:bg-[#181C22]'
                        }`}
                      >
                        <span className="truncate">{item.email}</span>
                        <span className="text-[11px] font-mono tabular-nums text-[#9A5B13] dark:text-[#F2C98A] shrink-0">
                          {item.minDropPct}%+ · {copy.scopes[item.scope]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Email, SMS & Audio Chime Notification Toggles */}
            <div className="rounded-lg bg-[#FAFAF8] dark:bg-[#121519] border border-[#E3E2DC] dark:border-[#2A2E35] divide-y divide-[#EBEAE4] dark:divide-[#262B33]">
              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Mail
                      className={`w-3.5 h-3.5 shrink-0 ${
                        savedRecord.emailNotificationsEnabled !== false
                          ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                          : 'text-[#8E95A2]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.emailToggleTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded ${
                        savedRecord.emailNotificationsEnabled !== false
                          ? 'bg-[#F0FDF4] dark:bg-[#10261A] text-[#1E6B43] dark:text-[#5BD68D]'
                          : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                      }`}
                    >
                      {savedRecord.emailNotificationsEnabled !== false && renderPulseDot('emerald')}
                      <span>
                        {savedRecord.emailNotificationsEnabled !== false
                          ? copy.emailToggleOnBadge
                          : copy.emailToggleOffBadge}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1 leading-relaxed">
                    {savedRecord.emailNotificationsEnabled !== false
                      ? copy.emailToggleEnabledDesc
                      : copy.emailTogglePausedDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={savedRecord.emailNotificationsEnabled !== false}
                  aria-label={copy.emailToggleTitle}
                  disabled={togglingEmailAlerts}
                  onClick={() => void handleToggleSavedEmailNotifications()}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] disabled:opacity-60 ${
                    savedRecord.emailNotificationsEnabled !== false
                      ? 'bg-[#1E6B43] dark:bg-[#2C8E59] border-[#1E6B43] dark:border-[#2C8E59]'
                      : 'bg-[#D9D8D0] dark:bg-[#323842] border-[#C7C5BB] dark:border-[#3E4552]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      savedRecord.emailNotificationsEnabled !== false
                        ? dir === 'rtl'
                          ? '-translate-x-[22px]'
                          : 'translate-x-[22px]'
                        : dir === 'rtl'
                          ? '-translate-x-[3px]'
                          : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Smartphone
                      className={`w-3.5 h-3.5 shrink-0 ${
                        savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                          ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                          : 'text-[#8E95A2]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.smsToggleTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded ${
                        savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                          ? 'bg-[#F0FDF4] dark:bg-[#10261A] text-[#1E6B43] dark:text-[#5BD68D]'
                          : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                      }`}
                    >
                      {savedRecord.smsNotificationsEnabled &&
                        savedRecord.smsPhone &&
                        renderPulseDot('emerald')}
                      <span>
                        {savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                          ? copy.smsToggleOnBadge
                          : copy.smsToggleOffBadge}
                      </span>
                    </span>
                    {savedRecord.smsPhone && (
                      <span dir="ltr" className="text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                        {savedRecord.smsPhone}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1 leading-relaxed">
                    {savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                      ? copy.smsToggleEnabledDesc
                      : copy.smsToggleDisabledDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(savedRecord.smsNotificationsEnabled && savedRecord.smsPhone)}
                  aria-label={copy.smsToggleTitle}
                  disabled={togglingSmsAlerts}
                  onClick={() => void handleToggleSavedSmsNotifications()}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] disabled:opacity-60 ${
                    savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                      ? 'bg-[#1E6B43] dark:bg-[#2C8E59] border-[#1E6B43] dark:border-[#2C8E59]'
                      : 'bg-[#D9D8D0] dark:bg-[#323842] border-[#C7C5BB] dark:border-[#3E4552]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                      savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                        ? dir === 'rtl'
                          ? '-translate-x-[22px]'
                          : 'translate-x-[22px]'
                        : dir === 'rtl'
                          ? '-translate-x-[3px]'
                          : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {audioChimeEnabled ? (
                      <Volume2
                        className="w-3.5 h-3.5 shrink-0 text-[#9A5B13] dark:text-[#F2C98A]"
                        aria-hidden="true"
                      />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 shrink-0 text-[#8E95A2]" aria-hidden="true" />
                    )}
                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.chimeToggleTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded ${
                        audioChimeEnabled
                          ? 'bg-[#FAF7F0] dark:bg-[#231D14] text-[#9A5B13] dark:text-[#F2C98A]'
                          : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                      }`}
                    >
                      {audioChimeEnabled && renderPulseDot('amber')}
                      <span>
                        {audioChimeEnabled ? copy.chimeToggleOnBadge : copy.chimeToggleOffBadge}
                      </span>
                    </span>
                    {audioChimeEnabled && (
                      <button
                        type="button"
                        onClick={() => playPriceDropChime({ force: true })}
                        className="text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2C98A] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copy.chimePreviewBtn}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1 leading-relaxed">
                    {audioChimeEnabled ? copy.chimeToggleEnabledDesc : copy.chimeToggleMutedDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={audioChimeEnabled}
                  aria-label={copy.chimeToggleTitle}
                  onClick={handleToggleAudioChime}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    audioChimeEnabled
                      ? 'bg-[#9A5B13] dark:bg-[#D69E56] border-[#9A5B13] dark:border-[#D69E56]'
                      : 'bg-[#D9D8D0] dark:bg-[#323842] border-[#C7C5BB] dark:border-[#3E4552]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-[#121417] shadow-sm transition-transform ${
                      audioChimeEnabled
                        ? dir === 'rtl'
                          ? '-translate-x-[22px]'
                          : 'translate-x-[22px]'
                        : dir === 'rtl'
                          ? '-translate-x-[3px]'
                          : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.subscriptionIdLabel}
                </dt>
                <dd className="font-mono font-bold text-[#9A5B13] dark:text-[#F2C98A] tabular-nums">
                  {savedRecord.subscriptionId}
                </dd>
              </div>

              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.emailSummaryLabel}
                </dt>
                <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] break-all">
                  {savedRecord.email}
                </dd>
              </div>

              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.thresholdSummaryLabel}
                </dt>
                <dd className="font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                  {copy.thresholds[savedRecord.minDropPct]}
                </dd>
              </div>

              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.cadenceSummaryLabel}
                </dt>
                <dd className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {copy.frequencies[savedRecord.frequency]}
                </dd>
              </div>

              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.emailAlertsSummaryLabel}
                </dt>
                <dd
                  className={`font-semibold ${
                    savedRecord.emailNotificationsEnabled !== false
                      ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                      : 'text-[#525866] dark:text-[#A8AFB9]'
                  }`}
                >
                  {savedRecord.emailNotificationsEnabled !== false
                    ? copy.emailAlertsActiveText
                    : copy.emailAlertsPausedText}
                </dd>
              </div>

              <div className="p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.smsAlertsSummaryLabel}
                </dt>
                <dd
                  className={`font-semibold ${
                    savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                      ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                      : 'text-[#525866] dark:text-[#A8AFB9]'
                  }`}
                >
                  {savedRecord.smsNotificationsEnabled && savedRecord.smsPhone
                    ? copy.smsAlertsActiveText(savedRecord.smsPhone)
                    : copy.smsAlertsPausedText}
                </dd>
              </div>

              <div className="sm:col-span-2 p-3 rounded-md bg-[#FAFAF8] dark:bg-[#121519] border border-[#EBEAE4] dark:border-[#262B33]">
                <dt className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9] mb-0.5">
                  {copy.coverageLabel}
                </dt>
                <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] leading-relaxed">
                  {activeScopeSummary(savedRecord)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#EBEAE4] dark:border-[#262B33]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAFAF8] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copy.editBtn}
                </button>
                <button
                  type="button"
                  onClick={handleStartNewSubscription}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAFAF8] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.addAnotherBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  title={copy.exportCsvTitle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#9A5B13] dark:text-[#F2C98A] bg-[#FAF7F0] dark:bg-[#231D14] border border-[#9A5B13]/40 dark:border-[#D69E56]/50 hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {csvExportToast ? (
                    <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{csvExportToast ? copy.exportedCsvBtn : copy.exportCsvBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleImportCsvClick}
                  title={copy.importCsvTitle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAFAF8] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                  <span>{copy.importCsvBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={unsubscribing}
                  onClick={() => void handleUnsubscribe()}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold text-[#B42318] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1517] rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{unsubscribing ? copy.unsubscribingBtn : copy.unsubscribeBtn}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                {copy.doneBtn}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form-view"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: 'easeOut' }}
            onSubmit={(e) => void handleSubmit(e)}
            noValidate
            className="p-5 sm:p-6 space-y-5"
          >
            <p className="text-xs text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
              {copy.subtitle}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="text-xs text-[#B42318] dark:text-[#F87171] bg-[#FEF2F2] dark:bg-[#2A1517] border border-[#FCA5A5]/60 dark:border-[#7F1D1D] rounded-md px-3.5 py-2.5"
              >
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="price-alert-email"
                  className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5"
                >
                  {copy.emailLabel} <span className="text-[#9A5B13] dark:text-[#F2C98A]">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#8E95A2] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={emailInputRef}
                    id="price-alert-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder={copy.emailPlaceholder}
                    className={`${inputClass} ps-9`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="price-alert-name"
                  className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5"
                >
                  {copy.nameLabel}
                </label>
                <input
                  id="price-alert-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  className={inputClass}
                />
              </div>

              <div>
                <label
                  htmlFor="price-alert-sms-phone"
                  className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5"
                >
                  {copy.smsPhoneLabel}
                </label>
                <div className="relative">
                  <Smartphone
                    className="w-4 h-4 text-[#8E95A2] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={smsPhoneInputRef}
                    id="price-alert-sms-phone"
                    type="tel"
                    dir="ltr"
                    autoComplete="tel"
                    value={smsPhone}
                    onChange={(e) => {
                      setSmsPhone(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder={copy.smsPhonePlaceholder}
                    className={`${inputClass} ps-9`}
                  />
                </div>
              </div>
            </div>

            {/* Instant Email, SMS & Audio Chime Notification Toggles */}
            <div className="rounded-lg bg-[#FAFAF8] dark:bg-[#121519] border border-[#D9D8D0] dark:border-[#323842] divide-y divide-[#EBEAE4] dark:divide-[#262B33]">
              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Mail
                      className={`w-3.5 h-3.5 shrink-0 ${
                        emailNotificationsEnabled
                          ? 'text-[#9A5B13] dark:text-[#F2C98A]'
                          : 'text-[#8E95A2]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.emailToggleTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded ${
                        emailNotificationsEnabled
                          ? 'bg-[#F0FDF4] dark:bg-[#10261A] text-[#1E6B43] dark:text-[#5BD68D]'
                          : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                      }`}
                    >
                      {emailNotificationsEnabled && renderPulseDot('emerald')}
                      <span>
                        {emailNotificationsEnabled
                          ? copy.emailToggleOnBadge
                          : copy.emailToggleOffBadge}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1 leading-relaxed">
                    {emailNotificationsEnabled
                      ? copy.emailToggleEnabledDesc
                      : copy.emailTogglePausedDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={emailNotificationsEnabled}
                  aria-label={copy.emailToggleTitle}
                  onClick={() => {
                    const next = !emailNotificationsEnabled;
                    setEmailNotificationsEnabled(next);
                    if (next) {
                      setFrequency('instant');
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    emailNotificationsEnabled
                      ? 'bg-[#9A5B13] dark:bg-[#D69E56] border-[#9A5B13] dark:border-[#D69E56]'
                      : 'bg-[#D9D8D0] dark:bg-[#323842] border-[#C7C5BB] dark:border-[#3E4552]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-[#121417] shadow-sm transition-transform ${
                      emailNotificationsEnabled
                        ? dir === 'rtl'
                          ? '-translate-x-[22px]'
                          : 'translate-x-[22px]'
                        : dir === 'rtl'
                          ? '-translate-x-[3px]'
                          : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Smartphone
                      className={`w-3.5 h-3.5 shrink-0 ${
                        smsNotificationsEnabled
                          ? 'text-[#9A5B13] dark:text-[#F2C98A]'
                          : 'text-[#8E95A2]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.smsToggleTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded ${
                        smsNotificationsEnabled
                          ? 'bg-[#F0FDF4] dark:bg-[#10261A] text-[#1E6B43] dark:text-[#5BD68D]'
                          : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                      }`}
                    >
                      {smsNotificationsEnabled && renderPulseDot('emerald')}
                      <span>
                        {smsNotificationsEnabled ? copy.smsToggleOnBadge : copy.smsToggleOffBadge}
                      </span>
                    </span>
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1 leading-relaxed">
                    {smsNotificationsEnabled
                      ? copy.smsToggleEnabledDesc
                      : copy.smsToggleDisabledDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={smsNotificationsEnabled}
                  aria-label={copy.smsToggleTitle}
                  onClick={() => {
                    const next = !smsNotificationsEnabled;
                    setSmsNotificationsEnabled(next);
                    if (errorMsg) setErrorMsg(null);
                    if (next && !smsPhone.trim()) {
                      window.setTimeout(() => {
                        smsPhoneInputRef.current?.focus({ preventScroll: true });
                      }, 40);
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    smsNotificationsEnabled
                      ? 'bg-[#9A5B13] dark:bg-[#D69E56] border-[#9A5B13] dark:border-[#D69E56]'
                      : 'bg-[#D9D8D0] dark:bg-[#323842] border-[#C7C5BB] dark:border-[#3E4552]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-[#121417] shadow-sm transition-transform ${
                      smsNotificationsEnabled
                        ? dir === 'rtl'
                          ? '-translate-x-[22px]'
                          : 'translate-x-[22px]'
                        : dir === 'rtl'
                          ? '-translate-x-[3px]'
                          : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {audioChimeEnabled ? (
                      <Volume2
                        className="w-3.5 h-3.5 shrink-0 text-[#9A5B13] dark:text-[#F2C98A]"
                        aria-hidden="true"
                      />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 shrink-0 text-[#8E95A2]" aria-hidden="true" />
                    )}
                    <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.chimeToggleTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded ${
                        audioChimeEnabled
                          ? 'bg-[#FAF7F0] dark:bg-[#231D14] text-[#9A5B13] dark:text-[#F2C98A]'
                          : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                      }`}
                    >
                      {audioChimeEnabled && renderPulseDot('amber')}
                      <span>
                        {audioChimeEnabled ? copy.chimeToggleOnBadge : copy.chimeToggleOffBadge}
                      </span>
                    </span>
                    {audioChimeEnabled && (
                      <button
                        type="button"
                        onClick={() => playPriceDropChime({ force: true })}
                        className="text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2C98A] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copy.chimePreviewBtn}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-1 leading-relaxed">
                    {audioChimeEnabled ? copy.chimeToggleEnabledDesc : copy.chimeToggleMutedDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={audioChimeEnabled}
                  aria-label={copy.chimeToggleTitle}
                  onClick={handleToggleAudioChime}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    audioChimeEnabled
                      ? 'bg-[#9A5B13] dark:bg-[#D69E56] border-[#9A5B13] dark:border-[#D69E56]'
                      : 'bg-[#D9D8D0] dark:bg-[#323842] border-[#C7C5BB] dark:border-[#3E4552]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-[#121417] shadow-sm transition-transform ${
                      audioChimeEnabled
                        ? dir === 'rtl'
                          ? '-translate-x-[22px]'
                          : 'translate-x-[22px]'
                        : dir === 'rtl'
                          ? '-translate-x-[3px]'
                          : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>

              {/* Test Alert Preview Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 bg-[#F4F3EE]/70 dark:bg-[#171A20]">
                <span className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                  {copy.testAlertHeader}
                </span>
                <button
                  type="button"
                  onClick={handleTriggerTestAlert}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1F242C] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <Send className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                  <span>{copy.testAlertBtn}</span>
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {testAlertPreview && (
                <motion.div
                  ref={testPreviewRef}
                  key="test-alert-preview"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: 'easeOut' }}
                  role="region"
                  aria-label={copy.testAlertHeader}
                  className="rounded-lg bg-[#FAF7F0] dark:bg-[#1C1A15] border border-[#9A5B13]/40 dark:border-[#D69E56]/40 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {renderPulseDot('amber')}
                      <span className="text-xs font-bold text-[#9A5B13] dark:text-[#F2C98A] truncate">
                        {copy.testAlertHeader}
                      </span>
                      <span
                        dir="ltr"
                        className="text-[10px] font-mono tabular-nums text-[#525866] dark:text-[#A8AFB9] shrink-0"
                      >
                        {testAlertPreview.timestampLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTestAlertPreview(null)}
                      aria-label={copy.testAlertDismiss}
                      className="w-7 h-7 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Simulated Email Dispatch */}
                    <div className="rounded-md bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                          <Mail className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                          <span>{copy.testAlertEmailTitle}</span>
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            testAlertPreview.emailActive
                              ? 'bg-[#F0FDF4] dark:bg-[#10261A] text-[#1E6B43] dark:text-[#5BD68D]'
                              : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                          }`}
                        >
                          {testAlertPreview.emailActive
                            ? copy.testAlertChannelActive
                            : copy.testAlertChannelPaused}
                        </span>
                      </div>
                      <p dir="ltr" className="text-[10px] font-mono text-[#525866] dark:text-[#9CA3AF] truncate">
                        {testAlertPreview.recipientEmail}
                      </p>
                      <p className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                        {copy.testAlertEmailSubject(
                          testAlertPreview.vehicleTitle,
                          testAlertPreview.dropPct
                        )}
                      </p>
                      <p className="text-[11px] text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed">
                        {copy.testAlertEmailBody(
                          testAlertPreview.vehicleTitle,
                          testAlertPreview.previousPriceFormatted,
                          testAlertPreview.newPriceFormatted,
                          testAlertPreview.dropPct
                        )}
                      </p>
                    </div>

                    {/* Simulated SMS Dispatch */}
                    <div className="rounded-md bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                          <Smartphone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                          <span>{copy.testAlertSmsTitle}</span>
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            testAlertPreview.smsActive
                              ? 'bg-[#F0FDF4] dark:bg-[#10261A] text-[#1E6B43] dark:text-[#5BD68D]'
                              : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#525866] dark:text-[#A8AFB9]'
                          }`}
                        >
                          {testAlertPreview.smsActive
                            ? copy.testAlertChannelActive
                            : copy.testAlertChannelPaused}
                        </span>
                      </div>
                      <p dir="ltr" className="text-[10px] font-mono text-[#525866] dark:text-[#9CA3AF] truncate">
                        {testAlertPreview.recipientSms}
                      </p>
                      <div className="rounded bg-[#F2F1EC] dark:bg-[#1F242C] px-2.5 py-2 text-[11px] text-[#121417] dark:text-[#E5E7EB] leading-relaxed">
                        {copy.testAlertSmsBody(
                          testAlertPreview.vehicleTitle,
                          testAlertPreview.newPriceFormatted,
                          testAlertPreview.dropPct
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Catalog Watch Scope */}
            <div>
              <span className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
                {copy.scopeLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(copy.scopes) as PriceAlertScope[]).map((scopeKey) => {
                  const active = scope === scopeKey;
                  return (
                    <button
                      key={scopeKey}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setScope(scopeKey);
                        if (scopeKey === 'luxury-suvs') setActiveTierTab('luxury-suvs');
                        else if (scopeKey === 'executive-sedans') setActiveTierTab('executive-sedans');
                        else if (scopeKey === 'all-catalog' || scopeKey === 'imported-cbu') {
                          setActiveTierTab('all');
                        }
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className={`px-3 py-2 min-h-[36px] text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        active
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56] font-semibold'
                          : 'bg-[#FAFAF8] dark:bg-[#121519] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#323842] font-medium hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                      }`}
                    >
                      {copy.scopes[scopeKey]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Vehicle Tier Filter Tabs & Catalog Watchlist */}
            <div className="space-y-2.5 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {scope === 'specific-models' ? copy.pickVehiclesLabel : copy.tierTabsLabel}
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="font-mono tabular-nums text-[#525866] dark:text-[#A8AFB9]">
                    {copy.tierModelsCount(filteredTierVehicles.length)}
                  </span>
                  {filteredTierVehicles.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectVisibleTier}
                      className="font-semibold text-[#9A5B13] dark:text-[#F2C98A] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {copy.selectTierBtn}
                    </button>
                  )}
                  {scope === 'specific-models' &&
                    filteredTierVehicles.some((v) => selectedVehicleIds.includes(v.id)) && (
                      <button
                        type="button"
                        onClick={handleClearVisibleTier}
                        className="font-semibold text-[#525866] dark:text-[#A8AFB9] hover:text-[#B42318] dark:hover:text-[#F87171] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {copy.clearTierBtn}
                      </button>
                    )}
                  {scope === 'specific-models' && (
                    <span className="font-mono font-semibold tabular-nums text-[#9A5B13] dark:text-[#F2C98A]">
                      {selectedVehicleIds.length}/12
                    </span>
                  )}
                </div>
              </div>

              {/* Tier Category Filter Tabs */}
              <div
                role="tablist"
                aria-label={copy.tierTabsLabel}
                className="flex items-center gap-1 overflow-x-auto p-1 rounded-lg bg-[#F2F1EC] dark:bg-[#121519] border border-[#E3E2DC] dark:border-[#2A2E35]"
              >
                {TIER_TAB_ORDER.map((tierId) => {
                  const active = activeTierTab === tierId;
                  return (
                    <button
                      key={tierId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveTierTab(tierId)}
                      className={`relative px-2.5 py-1.5 min-h-[32px] text-[11px] rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        active
                          ? 'text-[#121417] dark:text-[#F7F7F4] font-semibold'
                          : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-[#F7F7F4] font-medium'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="price-drop-tier-tab"
                          transition={
                            shouldReduceMotion
                              ? { duration: 0.01 }
                              : { type: 'spring', stiffness: 420, damping: 34 }
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-white dark:bg-[#232730] shadow-xs border border-[#D9D8D0]/80 dark:border-[#3A404D]"
                        />
                      )}
                      <span className="relative z-10">{copy.tierTabs[tierId]}</span>
                      <span
                        className={`relative z-10 font-mono text-[10px] tabular-nums ${
                          active
                            ? 'text-[#9A5B13] dark:text-[#F2C98A]'
                            : 'text-[#8E95A2] dark:text-[#7F8794]'
                        }`}
                      >
                        {tierCounts[tierId]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {scope !== 'specific-models' && (
                <p className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                  {copy.tierClickHint}
                </p>
              )}

              {/* Filtered Tier Vehicle Checklist */}
              <div className="max-h-44 overflow-y-auto rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAFAF8] dark:bg-[#121519]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeTierTab}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.16, ease: 'easeOut' }}
                    className="divide-y divide-[#EBEAE4] dark:divide-[#262B33]"
                  >
                    {filteredTierVehicles.length === 0 ? (
                      <p className="px-3 py-5 text-center text-xs text-[#525866] dark:text-[#A8AFB9]">
                        {copy.tierEmptyLabel}
                      </p>
                    ) : (
                      filteredTierVehicles.map((vehicle) => {
                        const checked = selectedVehicleIds.includes(vehicle.id);
                        const reduction = reductionByVehicleId.get(vehicle.id);
                        return (
                          <button
                            key={vehicle.id}
                            type="button"
                            role="checkbox"
                            aria-checked={checked}
                            onClick={() => toggleVehicleId(vehicle.id)}
                            className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-start hover:bg-white dark:hover:bg-[#181C22] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-xs border inline-flex items-center justify-center shrink-0 transition-colors ${
                                  checked
                                    ? 'bg-[#9A5B13] dark:bg-[#D69E56] border-[#9A5B13] dark:border-[#D69E56] text-white dark:text-[#121417]'
                                    : 'border-[#B8B5AA] dark:border-[#4B5260] bg-white dark:bg-[#16191D]'
                                }`}
                              >
                                {checked && (
                                  <Check className="w-3 h-3" strokeWidth={2.75} aria-hidden="true" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <span className="block text-xs font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                                  {vehicle.title}
                                </span>
                                <span className="block text-[10px] text-[#525866] dark:text-[#9CA3AF] truncate">
                                  {vehicle.bodyStyle}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {reduction && (
                                <motion.span
                                  dir="ltr"
                                  initial={shouldReduceMotion ? false : { scale: 0.78, opacity: 0 }}
                                  animate={
                                    shouldReduceMotion
                                      ? { opacity: 1 }
                                      : { scale: [1, 1.07, 1], opacity: 1 }
                                  }
                                  transition={
                                    shouldReduceMotion
                                      ? { duration: 0.01 }
                                      : {
                                          scale: {
                                            duration: 2.1,
                                            repeat: Infinity,
                                            ease: 'easeInOut',
                                          },
                                          opacity: { duration: 0.2 },
                                        }
                                  }
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-gradient-to-br from-[#EF4444] via-[#DC2626] to-[#B91C1C] text-white text-[10px] font-mono font-bold tabular-nums shadow-[0_0_12px_rgba(220,38,38,0.55)] dark:shadow-[0_0_14px_rgba(248,113,113,0.65)] ring-1 ring-white/40 dark:ring-[#FCA5A5]/45"
                                >
                                  -{reduction.dropPct}%
                                </motion.span>
                              )}
                              <span
                                dir="ltr"
                                className="text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums"
                              >
                                {formatVehiclePrice(vehicle)}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Minimum Discount Threshold & Notification Cadence */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <span className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
                  {copy.thresholdLabel}
                </span>
                <div className="space-y-1.5">
                  {([5, 10, 15] as const).map((pct) => {
                    const active = minDropPct === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMinDropPct(pct)}
                        className={`w-full px-3 py-2 min-h-[36px] text-xs rounded-md border text-start transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FAF7F0] dark:bg-[#231D14] text-[#9A5B13] dark:text-[#F2C98A] border-[#9A5B13] dark:border-[#D69E56] font-semibold'
                            : 'bg-[#FAFAF8] dark:bg-[#121519] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#323842] hover:border-[#9A5B13]'
                        }`}
                      >
                        {copy.thresholds[pct]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
                  {copy.frequencyLabel}
                </span>
                <div className="space-y-1.5">
                  {(['instant', 'weekly-digest'] as const).map((freqKey) => {
                    const active = frequency === freqKey;
                    return (
                      <button
                        key={freqKey}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFrequency(freqKey)}
                        className={`w-full px-3 py-2 min-h-[36px] text-xs rounded-md border text-start transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FAF7F0] dark:bg-[#231D14] text-[#9A5B13] dark:text-[#F2C98A] border-[#9A5B13] dark:border-[#D69E56] font-semibold'
                            : 'bg-[#FAFAF8] dark:bg-[#121519] text-[#4B515C] dark:text-[#CBD1DB] border-[#D9D8D0] dark:border-[#323842] hover:border-[#9A5B13]'
                        }`}
                      >
                        {copy.frequencies[freqKey]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-[#EBEAE4] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                {copy.deskContactNote}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const existing = allSubscriptions[0];
                    if (savedRecord) {
                      setIsEditing(false);
                    } else if (existing) {
                      handleSelectSavedSubscription(existing);
                    } else {
                      onClose();
                    }
                  }}
                  className="px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white border border-[#D9D8D0] dark:border-[#343942] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#9A5B13] hover:bg-[#7D490E] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? copy.submittingBtn
                      : savedRecord
                        ? copy.updateBtn
                        : copy.submitBtn}
                  </span>
                </button>
              </div>
            </div>
          </motion.form>
        )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
