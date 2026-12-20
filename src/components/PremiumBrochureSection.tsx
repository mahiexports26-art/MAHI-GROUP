import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FileText,
  Globe2,
  HardDriveDownload,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Presentation,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Stamp,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CAREERS_CONTACT,
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DIVISIONS,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  ISO_CERTIFICATE_DATA,
  MANPOWER_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
  TRACK_RECORD_SUMMARY_STATS,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import {
  BROCHURE_WATERMARK_EVENT,
  BROCHURE_WATERMARK_PRESETS_EVENT,
  type BrochureWatermarkPreset,
  type BrochureWatermarkStyle,
  createBrochurePdfBlobUrl,
  DEFAULT_WATERMARK_PRESETS_COUNT,
  deleteBrochureWatermarkPreset,
  downloadPremiumBrochurePdf,
  exportBrochureWatermarkPresetsJson,
  getBrochureDownloadFilename,
  importBrochureWatermarkPresetsJson,
  loadBrochureWatermarkConfig,
  loadBrochureWatermarkPresets,
  normalizeClientWatermarkName,
  restoreFactoryDefaultBrochureWatermarkPresets,
  saveBrochureWatermarkConfig,
  saveBrochureWatermarkPreset,
  type SavedBrochureWatermarkConfig,
} from '../utils/brochurePdf';
import {
  getOfflineCacheSnapshot,
  warmEssentialOfflineAssets,
  type OfflineCacheSnapshot,
} from '../utils/offlineCache';
import { useLanguage } from '../i18n/LanguageContext';
import { LazyImage } from '../utils/useLazyImage';
import { BrochureWatermarkPreviewPanel } from './BrochureWatermarkPreviewPanel';
import { getBrochureWatermarkCopy } from './brochureWatermarkCopy';
import { ReadingTimeBadge } from './ReadingTimeBadge';
import { ResetWatermarkPresetsModal } from './ResetWatermarkPresetsModal';
import { ResilientImage } from './ResilientImage';

interface PremiumBrochureSectionProps {
  onOpenLiveChat?: (division?: DivisionId) => void;
  onOpenServicesPdf?: (initialDivision?: DivisionId) => void;
}

type BrochureSpread = 'overview' | 'divisions' | 'contacts';

const VISUAL_OPERATIONS_CARDS = [
  {
    src: '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
    alt: 'Executive luxury cars cruising along expressway',
    title: 'Premium Cars & CBU Imports',
    detail: '180-point diagnostics, executive SUVs, and enclosed pan-India delivery.',
    division: 'premium-cars' as const,
  },
  {
    src: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
    alt: 'Gated luxury villas and commercial real estate developments in North Bangalore',
    title: 'North Bangalore Real Estate',
    detail: 'NH-44 commercial lands, Aerospace Park villas, and KIADB plots.',
    division: 'real-estate' as const,
  },
  {
    src: '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
    alt: 'Refrigerated cold-chain export delivery trucks near airport cargo hub',
    title: 'Global Export Delivery Goods',
    detail: 'Cold-chain fresh produce exports & bulk dry fruits imports.',
    division: 'exports' as const,
  },
  {
    src: '/src/assets/images/manpower_industrial_crew_1795528039300.jpg',
    alt: 'Trade-tested industrial manpower and MEP engineering teams',
    title: 'Certified Manpower Supply',
    detail: 'Turnkey MEP, civil, and industrial workforces with statutory governance.',
    division: 'manpower' as const,
  },
];

export function PremiumBrochureSection({
  onOpenLiveChat,
  onOpenServicesPdf,
}: PremiumBrochureSectionProps) {
  const [activeSpread, setActiveSpread] = useState<BrochureSpread>('overview');
  const [downloadedRecently, setDownloadedRecently] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showLivePdfPreview, setShowLivePdfPreview] = useState(false);
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [generatingPreviewPdf, setGeneratingPreviewPdf] = useState(false);
  const [watermarkConfig, setWatermarkConfig] = useState<SavedBrochureWatermarkConfig>(() =>
    loadBrochureWatermarkConfig()
  );
  const [presets, setPresets] = useState<BrochureWatermarkPreset[]>(() =>
    loadBrochureWatermarkPresets()
  );
  const [presetsDropdownOpen, setPresetsDropdownOpen] = useState(false);
  const [presetSearchQuery, setPresetSearchQuery] = useState('');
  const [presetJustSaved, setPresetJustSaved] = useState(false);
  const [backupExportedRecently, setBackupExportedRecently] = useState(false);
  const [backupImportState, setBackupImportState] = useState<{
    status: 'idle' | 'success' | 'error';
    count: number;
  }>({ status: 'idle', count: 0 });
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [presetsResetRecently, setPresetsResetRecently] = useState(false);
  const presetsDropdownRef = useRef<HTMLDivElement | null>(null);
  const presetSearchInputRef = useRef<HTMLInputElement | null>(null);
  const importFileInputRef = useRef<HTMLInputElement | null>(null);
  const [cacheSnapshot, setCacheSnapshot] = useState<OfflineCacheSnapshot | null>(null);
  const [savingOffline, setSavingOffline] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<{ done: number; total: number } | null>(null);
  const { t, language } = useLanguage();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const watermarkCopy = getBrochureWatermarkCopy(language);
  const normalizedWatermarkName = normalizeClientWatermarkName(watermarkConfig.clientName);
  const isWatermarkActive = watermarkConfig.enabled && normalizedWatermarkName.length > 0;
  const activeFilename = getBrochureDownloadFilename(
    isWatermarkActive ? normalizedWatermarkName : undefined
  );
  const spreadStampKey = isWatermarkActive
    ? `${watermarkConfig.style}::${normalizedWatermarkName.toUpperCase()}`
    : 'none';

  useEffect(() => {
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<SavedBrochureWatermarkConfig>).detail;
      if (detail) {
        setWatermarkConfig(detail);
      } else {
        setWatermarkConfig(loadBrochureWatermarkConfig());
      }
    };
    const handlePresetsSync = (event: Event) => {
      const detail = (event as CustomEvent<BrochureWatermarkPreset[]>).detail;
      if (Array.isArray(detail)) {
        setPresets(detail);
      } else {
        setPresets(loadBrochureWatermarkPresets());
      }
    };
    window.addEventListener(BROCHURE_WATERMARK_EVENT, handleSync);
    window.addEventListener(BROCHURE_WATERMARK_PRESETS_EVENT, handlePresetsSync);
    return () => {
      window.removeEventListener(BROCHURE_WATERMARK_EVENT, handleSync);
      window.removeEventListener(BROCHURE_WATERMARK_PRESETS_EVENT, handlePresetsSync);
    };
  }, []);

  useEffect(() => {
    if (!presetsDropdownOpen) {
      setPresetSearchQuery('');
      return;
    }
    const focusTimer = window.setTimeout(() => {
      presetSearchInputRef.current?.focus();
    }, 40);
    const handleOutside = (e: MouseEvent) => {
      if (
        presetsDropdownRef.current &&
        !presetsDropdownRef.current.contains(e.target as Node)
      ) {
        setPresetsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPresetsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [presetsDropdownOpen]);

  const updateWatermarkConfig = (patch: Partial<SavedBrochureWatermarkConfig>) => {
    setWatermarkConfig((prev) => {
      const next: SavedBrochureWatermarkConfig = { ...prev, ...patch };
      saveBrochureWatermarkConfig(next);
      return next;
    });
  };

  const handleSelectPreset = (preset: BrochureWatermarkPreset) => {
    updateWatermarkConfig({
      enabled: true,
      clientName: preset.clientName,
      style: preset.style,
    });
    setPresetsDropdownOpen(false);
  };

  const handleSaveCurrentPreset = () => {
    if (!normalizedWatermarkName) return;
    const updated = saveBrochureWatermarkPreset(normalizedWatermarkName, watermarkConfig.style);
    setPresets(updated);
    setPresetJustSaved(true);
    window.setTimeout(() => setPresetJustSaved(false), 2000);
  };

  const handleDeletePreset = (id: string) => {
    setPresets(deleteBrochureWatermarkPreset(id));
  };

  const handleRestoreDefaultPresets = () => {
    setPresetsDropdownOpen(false);
    setResetConfirmOpen(true);
  };

  const handleConfirmRestoreDefaults = () => {
    setPresets(restoreFactoryDefaultBrochureWatermarkPresets());
    setResetConfirmOpen(false);
    setPresetsResetRecently(true);
    window.setTimeout(() => setPresetsResetRecently(false), 2600);
  };

  const handleExportPresetsJson = () => {
    exportBrochureWatermarkPresetsJson();
    setBackupExportedRecently(true);
    window.setTimeout(() => setBackupExportedRecently(false), 2400);
  };

  const handleImportFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = importBrochureWatermarkPresetsJson(text);
      if (result.ok) {
        setPresets(result.presets);
        if (result.restoredActiveConfig) {
          setWatermarkConfig(loadBrochureWatermarkConfig());
        }
        setBackupImportState({ status: 'success', count: result.importedCount });
        window.setTimeout(() => setBackupImportState({ status: 'idle', count: 0 }), 3000);
      } else {
        setBackupImportState({ status: 'error', count: 0 });
        window.setTimeout(() => setBackupImportState({ status: 'idle', count: 0 }), 4000);
      }
    } catch {
      setBackupImportState({ status: 'error', count: 0 });
      window.setTimeout(() => setBackupImportState({ status: 'idle', count: 0 }), 4000);
    }
  };

  const normalizedPresetQuery = presetSearchQuery.trim().toLowerCase();
  const filteredPresets = normalizedPresetQuery
    ? presets.filter((preset) => {
        const patternLabel =
          preset.style === 'tiled' ? watermarkCopy.styleTiled : watermarkCopy.styleDiagonal;
        return (
          preset.clientName.toLowerCase().includes(normalizedPresetQuery) ||
          patternLabel.toLowerCase().includes(normalizedPresetQuery) ||
          preset.style.toLowerCase().includes(normalizedPresetQuery)
        );
      })
    : presets;
  const frequentAndSavedPresets = filteredPresets.filter((p) => p.isCustom || p.usageCount > 0);
  const standardPresets = filteredPresets.filter((p) => !p.isCustom && p.usageCount === 0);
  const isAlreadyExactPreset = presets.some(
    (p) =>
      p.isCustom &&
      p.clientName.toLowerCase() === normalizedWatermarkName.toLowerCase() &&
      p.style === watermarkConfig.style
  );

  const renderHighlightedPresetName = (name: string) => {
    const query = presetSearchQuery.trim();
    if (!query) return name;
    const matchIndex = name.toLowerCase().indexOf(query.toLowerCase());
    if (matchIndex < 0) return name;
    const before = name.slice(0, matchIndex);
    const match = name.slice(matchIndex, matchIndex + query.length);
    const after = name.slice(matchIndex + query.length);
    return (
      <>
        {before}
        <mark className="bg-[#FDF1DB] dark:bg-[#473318] text-[#121417] dark:text-[#FFE0AE] rounded-xs px-0.5">
          {match}
        </mark>
        {after}
      </>
    );
  };

  useEffect(() => {
    let active = true;
    void getOfflineCacheSnapshot().then((snap) => {
      if (active) setCacheSnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveOfflinePack = async () => {
    if (savingOffline) return;
    setSavingOffline(true);
    try {
      const snap = await warmEssentialOfflineAssets((done, total) => {
        setCacheProgress({ done, total });
      });
      setCacheSnapshot(snap);
    } finally {
      setSavingOffline(false);
    }
  };

  const offlineLabel = savingOffline
    ? language === 'hi'
      ? `कैश हो रहा है ${cacheProgress?.done ?? 0}/${cacheProgress?.total ?? 24}`
      : language === 'ar'
        ? `جارٍ الحفظ ${cacheProgress?.done ?? 0}/${cacheProgress?.total ?? 24}`
        : `Caching ${cacheProgress?.done ?? 0}/${cacheProgress?.total ?? 24}`
    : cacheSnapshot?.isComplete
      ? language === 'hi'
        ? 'ऑफ़लाइन उपलब्ध'
        : language === 'ar'
          ? 'محفوظ دون إنترنت'
          : 'Saved Offline'
      : language === 'hi'
        ? 'ऑफ़लाइन सेव करें'
        : language === 'ar'
          ? 'حفظ دون إنترنت'
          : 'Save Offline';

  // Keep offline cache warm and compile live PDF stream when real-time preview is open
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (showLivePdfPreview) {
      setGeneratingPreviewPdf(true);
    }

    const timer = window.setTimeout(() => {
      createBrochurePdfBlobUrl({
        includeWatermark: isWatermarkActive,
        clientWatermark: isWatermarkActive ? normalizedWatermarkName : '',
        watermarkStyle: watermarkConfig.style,
      })
        .then((url) => {
          if (!active) {
            URL.revokeObjectURL(url);
            return;
          }
          objectUrl = url;
          setPreviewPdfUrl(url);
        })
        .catch(() => {
          if (active) setPreviewPdfUrl(null);
        })
        .finally(() => {
          if (active) setGeneratingPreviewPdf(false);
        });
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isWatermarkActive, normalizedWatermarkName, watermarkConfig.style, showLivePdfPreview]);

  const handleDownloadBrochure = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await downloadPremiumBrochurePdf({
        includeWatermark: isWatermarkActive,
        clientWatermark: isWatermarkActive ? normalizedWatermarkName : '',
        watermarkStyle: watermarkConfig.style,
      });
      setDownloadedRecently(true);
      window.setTimeout(() => setDownloadedRecently(false), 3500);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const contactDirectory: {
    name: string;
    role: string;
    location: string;
    phones: { display: string; href: string }[];
    email: string;
    whatsappUrl: string;
    division: DivisionId;
  }[] = [
    {
      name: DIRECTOR_CONTACT.name,
      role: `${DIRECTOR_CONTACT.role} · Group & Exports`,
      location: 'Bangalore, India & Dubai Corridor',
      phones: [
        { display: DIRECTOR_CONTACT.phoneDisplay, href: DIRECTOR_CONTACT.phoneHref },
        { display: DIRECTOR_CONTACT.secondaryPhoneDisplay, href: DIRECTOR_CONTACT.secondaryPhoneHref },
      ],
      email: DIRECTOR_CONTACT.exportsEmail,
      whatsappUrl: DIRECTOR_CONTACT.whatsappUrl,
      division: 'exports',
    },
    {
      name: DUBAI_OFFICE_CONTACT.contactName,
      role: `Director · ${DUBAI_OFFICE_CONTACT.deskRole}`,
      location: `${DUBAI_OFFICE_CONTACT.company} · ${DUBAI_OFFICE_CONTACT.cityCountry}`,
      phones: [{ display: DUBAI_OFFICE_CONTACT.phoneDisplay, href: DUBAI_OFFICE_CONTACT.phoneHref }],
      email: DUBAI_OFFICE_CONTACT.email,
      whatsappUrl: DUBAI_OFFICE_CONTACT.whatsappUrl,
      division: 'exports',
    },
    {
      name: PREMIUM_CARS_CONTACT.name,
      role: `Head · ${PREMIUM_CARS_CONTACT.role}`,
      location: 'Bangalore & Pan-India Dispatch',
      phones: [{ display: PREMIUM_CARS_CONTACT.phoneDisplay, href: PREMIUM_CARS_CONTACT.phoneHref }],
      email: PREMIUM_CARS_CONTACT.email,
      whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
      division: 'premium-cars',
    },
    {
      name: REAL_ESTATE_CONTACT.name,
      role: `Head · ${REAL_ESTATE_CONTACT.role}`,
      location: 'Bangalore Rural, India',
      phones:
        REAL_ESTATE_CONTACT.phoneDisplay && REAL_ESTATE_CONTACT.phoneHref
          ? [{ display: REAL_ESTATE_CONTACT.phoneDisplay, href: REAL_ESTATE_CONTACT.phoneHref }]
          : [],
      email: REAL_ESTATE_CONTACT.email,
      whatsappUrl: REAL_ESTATE_CONTACT.whatsappUrl,
      division: 'real-estate',
    },
    {
      name: REAL_ESTATE_BDM_CONTACT.name,
      role: `${REAL_ESTATE_BDM_CONTACT.role} · Real Estate`,
      location: 'Bangalore Rural, India',
      phones: [
        {
          display: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
          href: REAL_ESTATE_BDM_CONTACT.phoneHref,
        },
      ],
      email: REAL_ESTATE_BDM_CONTACT.email,
      whatsappUrl: REAL_ESTATE_BDM_CONTACT.whatsappUrl,
      division: 'real-estate',
    },
    {
      name: DEPARTMENT_LEADERS[3]?.name ?? MANPOWER_CONTACT.name,
      role: DEPARTMENT_LEADERS[3]?.role ?? MANPOWER_CONTACT.role,
      location: DEPARTMENT_LEADERS[3]?.location ?? 'Pan-India & Dubai Deployment',
      phones: [
        {
          display: DEPARTMENT_LEADERS[3]?.phoneDisplay ?? MANPOWER_CONTACT.phoneDisplay,
          href: DEPARTMENT_LEADERS[3]?.phoneHref ?? MANPOWER_CONTACT.phoneHref,
        },
      ],
      email: DEPARTMENT_LEADERS[3]?.email ?? MANPOWER_CONTACT.email,
      whatsappUrl: DEPARTMENT_LEADERS[3]?.whatsappUrl ?? MANPOWER_CONTACT.whatsappUrl,
      division: 'manpower',
    },
    {
      name: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
      role: EXPORTS_LEGAL_ADVISOR_CONTACT.role,
      location: 'India & International Trade Compliance',
      phones: [
        {
          display: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
          href: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
        },
      ],
      email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
      whatsappUrl: EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl,
      division: 'exports',
    },
    {
      name: t.nav.careers,
      role: 'Recruitment, Technical Testing & Corporate Roles',
      location: 'India & Dubai Operations',
      phones: [{ display: CAREERS_CONTACT.phoneDisplay, href: CAREERS_CONTACT.phoneHref }],
      email: CAREERS_CONTACT.email,
      whatsappUrl: CAREERS_CONTACT.whatsappUrl,
      division: 'manpower',
    },
  ];

  return (
    <section
      id="brochure"
      className="py-7 sm:py-9 lg:py-12 bg-[#F7F7F4] border-b border-[#E3E2DC] print:hidden"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Brochure Top Header & Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9A5B13] tracking-wide">
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.brochure.kicker}</span>
              </div>
              <ReadingTimeBadge
                sectionId="brochure"
                seedText={`${t.brochure.interactiveTitle} ${t.brochure.description}`}
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] text-balance">
              {t.brochure.interactiveTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#4B515C] leading-relaxed mt-2">
              {t.brochure.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => {
                void handleDownloadBrochure();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {downloadingPdf
                  ? watermarkCopy.generatingLabel
                  : downloadedRecently
                    ? t.brochure.downloadedBtn
                    : t.brochure.downloadBtn}
              </span>
            </button>

            {onOpenServicesPdf && (
              <button
                type="button"
                onClick={() => onOpenServicesPdf()}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF6EE] dark:bg-[#1E2228] border border-[#9A5B13]/55 hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <Presentation className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                <span>
                  {language === 'hi'
                    ? 'प्रेजेंटेशन डेक (PDF)'
                    : language === 'ar'
                      ? 'عرض تقديمي (PDF)'
                      : 'Presentation Deck (PDF)'}
                </span>
              </button>
            )}

            {cacheSnapshot?.supported !== false && (
              <button
                type="button"
                disabled={savingOffline}
                onClick={() => {
                  void handleSaveOfflinePack();
                }}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] text-xs sm:text-sm font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] tabular-nums ${
                  cacheSnapshot?.isComplete
                    ? 'bg-[#EDF7F1] text-[#126032] border-[#126032]/35 hover:border-[#126032]'
                    : 'bg-white text-[#121417] border-[#D9D8D0] hover:border-[#9A5B13]'
                }`}
              >
                {cacheSnapshot?.isComplete ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <HardDriveDownload className="w-4 h-4 text-[#9A5B13] shrink-0" aria-hidden="true" />
                )}
                <span>{offlineLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-[#121417] bg-white border border-[#D9D8D0] hover:border-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Printer className="w-4 h-4 text-[#9A5B13]" aria-hidden="true" />
              <span>{t.brochure.printDossier}</span>
            </button>
          </div>
        </div>

        {/* Client Name PDF Watermark Control Bar */}
        <div className="mb-5 bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={watermarkConfig.enabled}
                    onChange={(e) => updateWatermarkConfig({ enabled: e.target.checked })}
                    className="w-4 h-4 accent-[#9A5B13] rounded border-[#D9D8D0] cursor-pointer"
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    <Stamp className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{watermarkCopy.toggleLabel}</span>
                  </span>
                </label>

                {isWatermarkActive && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EDF7F1] dark:bg-[#143020] text-[#126032] dark:text-[#5BD68D] text-[11px] font-semibold border border-[#126032]/25 dark:border-[#5BD68D]/30">
                    <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{watermarkCopy.activeBadge}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#525866] dark:text-[#B4BCC8] leading-relaxed">
                {watermarkCopy.helperText}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap lg:justify-end">
              {/* Saved & Frequent Client Presets Dropdown */}
              <div ref={presetsDropdownRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={presetsDropdownOpen}
                  onClick={() => setPresetsDropdownOpen((prev) => !prev)}
                  className="inline-flex items-center justify-between gap-2 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#FAF9F6] dark:bg-[#101317] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <BookmarkPlus
                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {watermarkCopy.presetsBtnLabel} ({presets.length})
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#525866] dark:text-[#B4BCC8] transition-transform duration-150 ${
                      presetsDropdownOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence>
                  {presetsDropdownOpen && (
                    <motion.div
                      role="listbox"
                      aria-label={watermarkCopy.presetsDropdownTitle}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: prefersReducedMotion ? 0.08 : 0.16 }}
                      className="absolute start-0 sm:start-auto sm:end-0 mt-1.5 w-[min(calc(100vw-3rem),340px)] z-30 rounded-lg border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] shadow-xl overflow-hidden"
                    >
                      <div className="px-3.5 py-2.5 bg-[#FAF9F6] dark:bg-[#111418] border-b border-[#EBEAE4] dark:border-[#2A2E35] flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.05em] text-[#9A5B13] dark:text-[#F2B766]">
                          {watermarkCopy.presetsDropdownTitle}
                        </span>
                        <button
                          type="button"
                          onClick={handleRestoreDefaultPresets}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{watermarkCopy.restoreDefaultsBtn}</span>
                        </button>
                      </div>

                      {presets.length > 0 && (
                        <div className="px-3 py-2 bg-white dark:bg-[#16191D] border-b border-[#EBEAE4] dark:border-[#2A2E35]">
                          <div className="relative flex items-center">
                            <Search
                              className="w-3.5 h-3.5 text-[#7A818F] dark:text-[#8F98A8] absolute start-2.5 pointer-events-none"
                              aria-hidden="true"
                            />
                            <label htmlFor="brochure-presets-search" className="sr-only">
                              {watermarkCopy.presetSearchAria}
                            </label>
                            <input
                              ref={presetSearchInputRef}
                              id="brochure-presets-search"
                              type="text"
                              value={presetSearchQuery}
                              onChange={(e) => setPresetSearchQuery(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && filteredPresets.length > 0) {
                                  e.preventDefault();
                                  handleSelectPreset(filteredPresets[0]);
                                }
                              }}
                              placeholder={watermarkCopy.presetSearchPlaceholder}
                              aria-label={watermarkCopy.presetSearchAria}
                              className="w-full ps-8 pe-14 py-1.5 min-h-[34px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#FAF9F6] dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A818F] focus:outline-none focus:ring-2 focus:ring-[#9A5B13] focus:border-[#9A5B13]"
                            />
                            {normalizedPresetQuery && (
                              <div className="absolute end-1.5 flex items-center gap-1">
                                <span className="text-[10px] font-mono text-[#525866] dark:text-[#8F98A8] tabular-nums">
                                  {filteredPresets.length}/{presets.length}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPresetSearchQuery('');
                                    presetSearchInputRef.current?.focus();
                                  }}
                                  aria-label={watermarkCopy.presetSearchClearBtn}
                                  className="w-5 h-5 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white cursor-pointer"
                                >
                                  <X className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="max-h-[290px] overflow-y-auto divide-y divide-[#F0EFEA] dark:divide-[#23272E]">
                        {presets.length === 0 ? (
                          <div className="px-3.5 py-4 text-xs text-[#525866] dark:text-[#B4BCC8] text-center">
                            {watermarkCopy.emptyPresetsHint}
                          </div>
                        ) : filteredPresets.length === 0 ? (
                          <div className="px-3.5 py-5 text-center space-y-2">
                            <div className="text-xs text-[#525866] dark:text-[#B4BCC8]">
                              {watermarkCopy.presetSearchEmpty}{' '}
                              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                “{presetSearchQuery.trim()}”
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setPresetSearchQuery('');
                                presetSearchInputRef.current?.focus();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D9D8D0] dark:border-[#343942] text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:border-[#9A5B13] transition-colors cursor-pointer"
                            >
                              <X className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{watermarkCopy.presetSearchClearBtn}</span>
                            </button>
                          </div>
                        ) : (
                          <>
                            {frequentAndSavedPresets.length > 0 && (
                              <div className="py-1">
                                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#525866] dark:text-[#8F98A8]">
                                  {watermarkCopy.presetsCustomGroup}
                                </div>
                                {frequentAndSavedPresets.map((preset) => {
                                  const isSelected =
                                    isWatermarkActive &&
                                    normalizedWatermarkName.toLowerCase() ===
                                      preset.clientName.toLowerCase() &&
                                    watermarkConfig.style === preset.style;
                                  return (
                                    <div
                                      key={preset.id}
                                      className={`flex items-center justify-between gap-2 px-3.5 py-2 transition-colors ${
                                        isSelected
                                          ? 'bg-[#FAF6EE] dark:bg-[#231D15]'
                                          : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1B1F25]'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() => handleSelectPreset(preset)}
                                        className="min-w-0 flex-1 text-start cursor-pointer"
                                      >
                                        <div className="flex items-center gap-1.5">
                                          {isSelected && (
                                            <Check
                                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                                              aria-hidden="true"
                                            />
                                          )}
                                          <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                                            {renderHighlightedPresetName(preset.clientName)}
                                          </span>
                                        </div>
                                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[#525866] dark:text-[#B4BCC8]">
                                          <span className="text-[#9A5B13] dark:text-[#F2B766] font-medium">
                                            {preset.style === 'tiled'
                                              ? watermarkCopy.styleTiled
                                              : watermarkCopy.styleDiagonal}
                                          </span>
                                          {preset.usageCount > 0 && (
                                            <span className="tabular-nums">
                                              · {preset.usageCount} {watermarkCopy.usedCountLabel}
                                            </span>
                                          )}
                                        </div>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeletePreset(preset.id);
                                        }}
                                        aria-label={`${watermarkCopy.removePresetAria}: ${preset.clientName}`}
                                        className="p-1.5 rounded text-[#7A818F] hover:text-[#B42318] dark:hover:text-[#F97066] hover:bg-[#FEF3F2] dark:hover:bg-[#2A1818] transition-colors cursor-pointer shrink-0"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {standardPresets.length > 0 && (
                              <div className="py-1">
                                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-[#525866] dark:text-[#8F98A8]">
                                  {watermarkCopy.presetsStandardGroup}
                                </div>
                                {standardPresets.map((preset) => {
                                  const isSelected =
                                    isWatermarkActive &&
                                    normalizedWatermarkName.toLowerCase() ===
                                      preset.clientName.toLowerCase() &&
                                    watermarkConfig.style === preset.style;
                                  return (
                                    <div
                                      key={preset.id}
                                      className={`flex items-center justify-between gap-2 px-3.5 py-2 transition-colors ${
                                        isSelected
                                          ? 'bg-[#FAF6EE] dark:bg-[#231D15]'
                                          : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1B1F25]'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() => handleSelectPreset(preset)}
                                        className="min-w-0 flex-1 text-start cursor-pointer"
                                      >
                                        <div className="flex items-center gap-1.5">
                                          {isSelected && (
                                            <Check
                                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                                              aria-hidden="true"
                                            />
                                          )}
                                          <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                                            {renderHighlightedPresetName(preset.clientName)}
                                          </span>
                                        </div>
                                        <div className="mt-0.5 text-[10px] text-[#9A5B13] dark:text-[#F2B766] font-medium">
                                          {preset.style === 'tiled'
                                            ? watermarkCopy.styleTiled
                                            : watermarkCopy.styleDiagonal}
                                        </div>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeletePreset(preset.id);
                                        }}
                                        aria-label={`${watermarkCopy.removePresetAria}: ${preset.clientName}`}
                                        className="p-1.5 rounded text-[#7A818F] hover:text-[#B42318] dark:hover:text-[#F97066] hover:bg-[#FEF3F2] dark:hover:bg-[#2A1818] transition-colors cursor-pointer shrink-0"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Export & Import Presets / Client History JSON Backup */}
              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleExportPresetsJson}
                  aria-label={watermarkCopy.exportJsonAria}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-[38px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    backupExportedRecently
                      ? 'bg-[#EDF7F1] dark:bg-[#143020] border-[#126032]/30 text-[#126032] dark:text-[#5BD68D]'
                      : 'bg-[#FAF9F6] dark:bg-[#101317] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4]'
                  }`}
                >
                  {backupExportedRecently ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <FileJson
                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {backupExportedRecently
                      ? watermarkCopy.exportedJsonFeedback
                      : watermarkCopy.exportJsonBtn}
                  </span>
                </button>

                <input
                  ref={importFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    void handleImportFileChange(e);
                  }}
                  aria-label={watermarkCopy.importJsonAria}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importFileInputRef.current?.click()}
                  aria-label={watermarkCopy.importJsonAria}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-[38px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    backupImportState.status === 'success'
                      ? 'bg-[#EDF7F1] dark:bg-[#143020] border-[#126032]/30 text-[#126032] dark:text-[#5BD68D]'
                      : backupImportState.status === 'error'
                        ? 'bg-[#FEF3F2] dark:bg-[#2A1818] border-[#B42318]/40 text-[#B42318] dark:text-[#F97066]'
                        : 'bg-[#FAF9F6] dark:bg-[#101317] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4]'
                  }`}
                >
                  {backupImportState.status === 'success' ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : backupImportState.status === 'error' ? (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Upload
                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {backupImportState.status === 'success'
                      ? `${watermarkCopy.importedJsonFeedback}${
                          backupImportState.count > 0 ? ` (${backupImportState.count})` : ''
                        }`
                      : watermarkCopy.importJsonBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPresetsDropdownOpen(false);
                    setResetConfirmOpen(true);
                  }}
                  aria-label={watermarkCopy.quickResetAria}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] sm:min-h-[38px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    presetsResetRecently
                      ? 'bg-[#EDF7F1] dark:bg-[#143020] border-[#126032]/30 text-[#126032] dark:text-[#5BD68D]'
                      : 'bg-[#FAF9F6] dark:bg-[#101317] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4]'
                  }`}
                >
                  {presetsResetRecently ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <RotateCcw
                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {presetsResetRecently
                      ? watermarkCopy.quickResetFeedback
                      : watermarkCopy.quickResetBtn}
                  </span>
                </button>
              </div>

              {watermarkConfig.enabled && (
                <>
                  <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[200px] sm:max-w-[250px]">
                    <label htmlFor="brochure-client-watermark" className="sr-only">
                      {watermarkCopy.clientInputLabel}
                    </label>
                    <input
                      id="brochure-client-watermark"
                      type="text"
                      maxLength={48}
                      value={watermarkConfig.clientName}
                      onChange={(e) => updateWatermarkConfig({ clientName: e.target.value })}
                      placeholder={watermarkCopy.clientPlaceholder}
                      className="w-full px-3 py-2 min-h-[38px] pr-8 text-xs sm:text-sm rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#FAF9F6] dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A818F] focus:outline-none focus:ring-2 focus:ring-[#9A5B13] focus:border-[#9A5B13]"
                    />
                    {watermarkConfig.clientName && (
                      <button
                        type="button"
                        onClick={() => updateWatermarkConfig({ clientName: '' })}
                        aria-label={watermarkCopy.clearBtn}
                        className="absolute inset-y-0 end-1.5 my-auto w-6 h-6 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {normalizedWatermarkName && (!isAlreadyExactPreset || presetJustSaved) && (
                    <button
                      type="button"
                      onClick={handleSaveCurrentPreset}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        presetJustSaved
                          ? 'bg-[#EDF7F1] dark:bg-[#143020] border-[#126032]/30 text-[#126032] dark:text-[#5BD68D]'
                          : 'bg-white dark:bg-[#1E2228] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] text-[#121417] dark:text-[#F7F7F4]'
                      }`}
                    >
                      {presetJustSaved ? (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <BookmarkPlus
                          className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {presetJustSaved
                          ? watermarkCopy.savedPresetFeedback
                          : watermarkCopy.savePresetBtn}
                      </span>
                    </button>
                  )}

                  <div
                    role="group"
                    aria-label={watermarkCopy.styleLabel}
                    className="inline-flex items-center p-0.5 rounded-md bg-[#FAF9F6] dark:bg-[#101317] border border-[#D9D8D0] dark:border-[#343942] shrink-0"
                  >
                    {(
                      [
                        { id: 'diagonal', label: watermarkCopy.styleDiagonal },
                        { id: 'tiled', label: watermarkCopy.styleTiled },
                      ] as const satisfies readonly { id: BrochureWatermarkStyle; label: string }[]
                    ).map((mode) => {
                      const active = watermarkConfig.style === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateWatermarkConfig({ style: mode.id })}
                          className={`px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                              : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Live Real-Time PDF Watermark Preview Toggle */}
              <motion.button
                type="button"
                aria-pressed={showLivePdfPreview}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => setShowLivePdfPreview((prev) => !prev)}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  showLivePdfPreview
                    ? 'bg-[#9A5B13] border-[#9A5B13] text-white dark:bg-[#D69E56] dark:border-[#D69E56] dark:text-[#121417]'
                    : 'bg-[#FAF6EE] dark:bg-[#1E2228] border-[#9A5B13]/45 dark:border-[#D69E56]/45 text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showLivePdfPreview ? 'preview-on' : 'preview-off'}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: prefersReducedMotion ? 0.08 : 0.16 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    {showLivePdfPreview ? (
                      <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Eye
                        className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {showLivePdfPreview
                        ? watermarkCopy.livePreviewToggleOn
                        : watermarkCopy.livePreviewToggleOff}
                    </span>
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {isWatermarkActive && (
              <motion.div
                key={`attribution-${normalizedWatermarkName}`}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                transition={{ duration: prefersReducedMotion ? 0.08 : 0.2 }}
                className="mt-2.5 pt-2.5 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866] dark:text-[#B4BCC8]"
              >
                <span>
                  PREPARED EXCLUSIVELY FOR:{' '}
                  <strong className="text-[#121417] dark:text-[#F7F7F4]">
                    {normalizedWatermarkName}
                  </strong>
                </span>
                <span dir="ltr" className="font-mono text-[#9A5B13] dark:text-[#F2B766]">
                  {activeFilename}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {backupImportState.status === 'error' && (
              <motion.div
                role="alert"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: prefersReducedMotion ? 0.08 : 0.16 }}
                className="mt-2.5 pt-2.5 border-t border-[#FECDCA] dark:border-[#5C2323] flex items-center gap-2 text-xs font-medium text-[#B42318] dark:text-[#F97066]"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{watermarkCopy.importJsonError}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Real-Time Cover & Interior PDF Pages Preview Panel */}
        <AnimatePresence initial={false}>
          {showLivePdfPreview && (
            <BrochureWatermarkPreviewPanel
              key="live-pdf-preview-panel"
              isWatermarkActive={isWatermarkActive}
              watermarkName={normalizedWatermarkName}
              watermarkStyle={watermarkConfig.style}
              activeFilename={activeFilename}
              previewPdfUrl={previewPdfUrl}
              generatingPreviewPdf={generatingPreviewPdf}
              downloadingPdf={downloadingPdf}
              onDownloadPdf={() => {
                void handleDownloadBrochure();
              }}
              copy={watermarkCopy}
            />
          )}
        </AnimatePresence>

        {/* Brochure Spread Shell */}
        <div className="relative bg-white border border-[#E3E2DC] rounded-lg overflow-hidden">
          {/* Live Visual Watermark Preview Overlay when Client Watermark is enabled */}
          <AnimatePresence initial={false}>
            {isWatermarkActive && (
              <motion.div
                key={spreadStampKey}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.1 }
                    : {
                        opacity: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                        scale: { type: 'spring', stiffness: 300, damping: 28, mass: 0.7 },
                      }
                }
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 z-10 overflow-hidden flex items-center justify-center"
              >
                {watermarkConfig.style === 'tiled' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-12 gap-y-24 opacity-[0.07] -rotate-[24deg] scale-110">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="text-center whitespace-nowrap">
                        <div className="text-[9px] font-bold tracking-[0.18em] text-[#9A5B13] uppercase">
                          CONFIDENTIAL · PREPARED FOR
                        </div>
                        <div className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-[#121417] uppercase">
                          {normalizedWatermarkName}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center -rotate-[28deg] opacity-[0.085] px-6">
                    <div className="text-[10px] sm:text-xs font-bold tracking-[0.22em] text-[#9A5B13] uppercase mb-1">
                      CONFIDENTIAL · PREPARED EXCLUSIVELY FOR
                    </div>
                    <div className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#121417] uppercase">
                      {normalizedWatermarkName}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          {/* Spread Navigation Bar */}
          <div className="px-4 sm:px-6 py-4 bg-[#FAF9F6] border-b border-[#E3E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Mahi Group brochure pages"
              className="inline-flex items-center gap-1 p-1 bg-[#EBEAE4] rounded-lg overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: 'overview', label: t.brochure.tabs.overview },
                  { id: 'divisions', label: t.brochure.tabs.divisions },
                  { id: 'contacts', label: t.brochure.tabs.contacts },
                ] as const
              ).map((tab) => {
                const isSelected = activeSpread === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveSpread(tab.id)}
                    className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isSelected
                        ? 'bg-white text-[#121417] shadow-xs'
                        : 'text-[#525866] hover:text-[#121417]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-mono text-[#525866] flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#9A5B13] font-semibold">{WEBSITE_DOMAIN}</span>
              <span aria-hidden="true">·</span>
              <span>{t.brochure.editionLabel}</span>
            </div>
          </div>

          {/* SPREAD 01: COVER IMAGES, CORPORATE PROFILE & SCALE */}
          {activeSpread === 'overview' && (
            <div className="p-6 sm:p-8 space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 aspect-[16/9] rounded-md overflow-hidden border border-[#E3E2DC] bg-[#EBEAE4]">
                  <ResilientImage
                    src="/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg"
                    alt="Mahi Group commercial corporate campus and business tower architecture"
                    division="real-estate"
                    fallbackLabel="Mahi Group Corporate Overview"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="lg:col-span-5 bg-[#FAF9F6] border border-[#E3E2DC] rounded-md p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <div className="text-xs font-mono font-medium text-[#9A5B13]">
                      MAHI ENTERPRISES · NAJMAT GROUP LLC
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] leading-tight">
                      Unified India & Dubai Multi-Division Operations
                    </h3>
                    <p className="text-sm text-[#4B515C] leading-relaxed">
                      Serving enterprise clients across Bangalore (India), pan-India industrial corridors, Dubai (UAE), and the United Kingdom with single-point leadership accountability.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E3E2DC] space-y-2 text-xs text-[#4B515C]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#525866]">India GSTIN</span>
                      <span className="font-mono font-semibold text-[#121417]">
                        {OFFICE_LOCATION.gstNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#525866]">ISO Certification</span>
                      <span className="font-mono font-semibold text-[#121417]">
                        {ISO_CERTIFICATE_DATA.certificateNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#525866]">Primary Contact</span>
                      <span className="font-mono font-semibold text-[#121417]">
                        {DIRECTOR_CONTACT.phoneDisplay}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-Card Visual Operations Photography Grid */}
              <div>
                <div className="text-xs font-semibold text-[#9A5B13] mb-3">
                  Core Divisions in Action
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {VISUAL_OPERATIONS_CARDS.map((card) => (
                    <div
                      key={card.title}
                      className="bg-[#FAF9F6] border border-[#E3E2DC] rounded-md overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-[#EBEAE4] overflow-hidden">
                        <ResilientImage
                          src={card.src}
                          alt={card.alt}
                          division={card.division}
                          fallbackLabel={card.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 space-y-1 flex-1">
                        <h4 className="font-display text-sm font-semibold text-[#121417]">
                          {card.title}
                        </h4>
                        <p className="text-xs text-[#525866] leading-relaxed">{card.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scale Metrics Strip */}
              <div className="pt-6 border-t border-[#E3E2DC] grid grid-cols-2 lg:grid-cols-4 gap-4">
                {TRACK_RECORD_SUMMARY_STATS.map((stat) => (
                  <div
                    key={stat.id}
                    className="p-4 bg-[#FAF9F6] border border-[#E3E2DC] rounded-md space-y-1"
                  >
                    <div className="font-mono text-xl sm:text-2xl font-bold text-[#121417] tabular-nums">
                      {stat.target.toLocaleString('en-US')}
                      {stat.suffix}
                    </div>
                    <div className="text-xs font-semibold text-[#9A5B13]">{stat.label}</div>
                    <div className="text-[11px] text-[#525866] leading-snug">{stat.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SPREAD 02: BUSINESS DIVISIONS & CORRIDOR MAP */}
          {activeSpread === 'divisions' && (
            <div className="p-6 sm:p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {DIVISIONS.map((div) => {
                  const loc = t.divisions.items[div.id];
                  return (
                    <div
                      key={div.id}
                      className="bg-[#FAF9F6] border border-[#E3E2DC] rounded-md overflow-hidden flex flex-col justify-between"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12">
                        <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto sm:h-full bg-[#EBEAE4] overflow-hidden">
                          <ResilientImage
                            src={div.image}
                            alt={div.imageAlt}
                            division={div.id}
                            fallbackLabel={div.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="sm:col-span-7 p-5 space-y-2.5">
                          <div className="text-xs font-mono font-medium text-[#9A5B13]">
                            {div.index}. {loc.name}
                          </div>
                          <h3 className="font-display text-base font-bold text-[#121417] leading-snug">
                            {loc.headline}
                          </h3>
                          <p className="text-xs text-[#4B515C] leading-relaxed">{loc.summary}</p>
                          <div className="pt-2 border-t border-[#E3E2DC] space-y-1">
                            {loc.capabilities.slice(0, 3).map((cap) => (
                              <div key={cap} className="flex items-start gap-1.5 text-[11px] text-[#121417]">
                                <Check className="w-3.5 h-3.5 text-[#9A5B13] shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{cap}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Corridor Map inside Brochure Spread 2 */}
              <div className="bg-[#FAF9F6] border border-[#E3E2DC] rounded-md p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 aspect-[16/9] rounded-md overflow-hidden border border-[#E3E2DC] bg-[#EBEAE4]">
                  <LazyImage
                    src="/src/assets/images/export_corridor_map_india_1795888091105.jpg"
                    alt={t.vegCerts.operationsMap.mapAlt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-5 space-y-4">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5B13]">
                    <Globe2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t.vegCerts.operationsMap.kicker}</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#121417]">
                    {t.vegCerts.operationsMap.headline}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4B515C] leading-relaxed">
                    {t.vegCerts.operationsMap.subtext}
                  </p>
                  <div className="space-y-2 pt-2 border-t border-[#E3E2DC] text-xs">
                    <div>
                      <span className="font-semibold text-[#121417]">
                        {t.vegCerts.operationsMap.hubs.bangalore.title}:
                      </span>{' '}
                      <span className="text-[#525866]">
                        {t.vegCerts.operationsMap.hubs.bangalore.role}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#121417]">
                        {t.vegCerts.operationsMap.hubs.dubai.title}:
                      </span>{' '}
                      <span className="text-[#525866]">
                        {t.vegCerts.operationsMap.hubs.dubai.role}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold text-[#121417]">
                        {t.vegCerts.operationsMap.hubs.london.title}:
                      </span>{' '}
                      <span className="text-[#525866]">
                        {t.vegCerts.operationsMap.hubs.london.role}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SPREAD 03: BUSINESS DETAILS, OFFICES & CONTACT DIRECTORY */}
          {activeSpread === 'contacts' && (
            <div className="p-6 sm:p-8 space-y-8">
              {/* Two Offices Block */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-6 bg-[#FAF9F6] border border-[#E3E2DC] rounded-md space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#9A5B13]">
                    <Building2 className="w-4 h-4" aria-hidden="true" />
                    <span>INDIA BRANCH OFFICE · MAHI ENTERPRISES</span>
                  </div>
                  <div className="font-display text-lg font-bold text-[#121417]">
                    Bangalore Rural, India
                  </div>
                  <div className="space-y-1.5 text-xs sm:text-sm text-[#4B515C]">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {OFFICE_LOCATION.line1}, {OFFICE_LOCATION.line2}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#9A5B13] shrink-0" aria-hidden="true" />
                      <span className="font-mono">GSTIN: {OFFICE_LOCATION.gstNumber}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#9A5B13] shrink-0" aria-hidden="true" />
                      <span>{OFFICE_LOCATION.hours}</span>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-[#FAF9F6] border border-[#E3E2DC] rounded-md space-y-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#9A5B13]">
                    <Globe2 className="w-4 h-4" aria-hidden="true" />
                    <span>DUBAI HEAD OFFICE · {DUBAI_OFFICE_CONTACT.company.toUpperCase()}</span>
                  </div>
                  <div className="font-display text-lg font-bold text-[#121417]">
                    {DUBAI_OFFICE_CONTACT.cityCountry}
                  </div>
                  <div className="space-y-1.5 text-xs sm:text-sm text-[#4B515C]">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {DUBAI_OFFICE_CONTACT.poBox}, {DUBAI_OFFICE_CONTACT.addressLine},{' '}
                        {DUBAI_OFFICE_CONTACT.cityCountry}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#9A5B13] shrink-0" aria-hidden="true" />
                      <a
                        href={DUBAI_OFFICE_CONTACT.phoneHref}
                        className="font-mono font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors"
                      >
                        {DUBAI_OFFICE_CONTACT.contactName} · {DUBAI_OFFICE_CONTACT.phoneDisplay}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#9A5B13] shrink-0" aria-hidden="true" />
                      <a
                        href={`mailto:${EXPORTS_CONTACT.email}`}
                        className="font-mono text-[#121417] hover:text-[#9A5B13] transition-colors"
                      >
                        {EXPORTS_CONTACT.email}
                      </a>
                    </div>
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <a
                        href={DUBAI_OFFICE_CONTACT.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="dark-keep-bg inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{t.teamDirectory.whatsappAction}</span>
                      </a>
                      {onOpenLiveChat && (
                        <button
                          type="button"
                          onClick={() => onOpenLiveChat('exports')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                          <span>{t.footer.liveChat}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Leadership & Division Heads Contact Grid */}
              <div>
                <div className="text-xs font-semibold text-[#9A5B13] mb-3">
                  Direct Leadership & Division Contacts
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {contactDirectory.map((person) => (
                    <div
                      key={`${person.name}-${person.email}`}
                      className="p-4 bg-[#FAF9F6] border border-[#E3E2DC] rounded-md space-y-2.5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="font-display text-base font-bold text-[#121417]">
                          {person.name}
                        </div>
                        <div className="text-xs font-medium text-[#9A5B13] mt-0.5">
                          {person.role}
                        </div>
                        <div className="text-[11px] text-[#525866] mt-0.5">{person.location}</div>
                      </div>

                      <div className="pt-2.5 border-t border-[#E3E2DC] space-y-2 text-xs">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {person.phones.map((ph) => (
                            <a
                              key={ph.href}
                              href={ph.href}
                              className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                            >
                              <Phone className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                              <span>{ph.display}</span>
                            </a>
                          ))}
                        </div>
                        <div>
                          <a
                            href={`mailto:${person.email}`}
                            className="inline-flex items-center gap-1.5 font-mono text-[#525866] hover:text-[#121417] transition-colors"
                          >
                            <Mail className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                            <span>{person.email}</span>
                          </a>
                        </div>
                        <div className="pt-1 flex flex-wrap items-center gap-1.5">
                          <a
                            href={person.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="dark-keep-bg inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{t.teamDirectory.whatsappAction}</span>
                          </a>
                          {onOpenLiveChat && (
                            <button
                              type="button"
                              onClick={() => onOpenLiveChat(person.division)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                              <span>{t.footer.liveChat}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ResetWatermarkPresetsModal
        isOpen={resetConfirmOpen}
        presets={presets}
        defaultPresetsCount={DEFAULT_WATERMARK_PRESETS_COUNT}
        copy={watermarkCopy}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmRestoreDefaults}
      />
    </section>
  );
}
