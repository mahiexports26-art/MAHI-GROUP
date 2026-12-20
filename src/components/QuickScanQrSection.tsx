import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowUpRight,
  Check,
  Contact,
  Copy,
  Download,
  FileDown,
  FileText,
  Globe,
  Mail,
  Phone,
  PhoneCall,
  QrCode,
  RotateCcw,
  Smartphone,
  Stamp,
  X,
} from 'lucide-react';
import {
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  MANPOWER_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_CONTACT,
  WEBSITE_URL,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BROCHURE_WATERMARK_EVENT,
  BROCHURE_WATERMARK_PRESETS_EVENT,
  type BrochureWatermarkPreset,
  DEFAULT_WATERMARK_PRESETS_COUNT,
  downloadPremiumBrochurePdf,
  loadBrochureWatermarkConfig,
  loadBrochureWatermarkPresets,
  normalizeClientWatermarkName,
  restoreFactoryDefaultBrochureWatermarkPresets,
  saveBrochureWatermarkConfig,
  type SavedBrochureWatermarkConfig,
} from '../utils/brochurePdf';
import { getBrochureWatermarkCopy } from './brochureWatermarkCopy';
import type { InquiryDivision } from './ConsultationDesk';
import { PlayStoreAppBadge } from './PlayStoreAppBadge';
import { IosAppStoreBadge } from './IosAppStoreBadge';
import { ReadingTimeBadge } from './ReadingTimeBadge';
import { ResetWatermarkPresetsModal } from './ResetWatermarkPresetsModal';

type SelectableQrDesk = Exclude<InquiryDivision, 'careers'>;
type BrochureQrMode = 'view' | 'pdf';
type ContactQrMode = 'page' | 'vcard';

interface QuickScanQrSectionProps {
  onOpenBrochure: () => void;
  onOpenContact: (division: InquiryDivision) => void;
}

interface QrMatrixData {
  size: number;
  rects: { x: number; y: number }[];
}

interface DeskLeadInfo {
  id: string;
  name: string;
  role: string;
  organization: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  address: string;
}

const DESK_ORDER: SelectableQrDesk[] = [
  'multi-division',
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
];

function resolveOriginUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { origin, hostname } = window.location;
    if (hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return origin.replace(/\/$/, '');
    }
  }
  return WEBSITE_URL.replace(/\/$/, '');
}

function buildQrMatrix(payload: string): QrMatrixData {
  const generated = QRCode.create(payload, { errorCorrectionLevel: 'M' });
  const size = generated.modules.size;
  const rects: { x: number; y: number }[] = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (generated.modules.get(x, y)) {
        rects.push({ x, y });
      }
    }
  }
  return { size, rects };
}

function downloadQrAsSvg(matrix: QrMatrixData, filename: string): void {
  const rectsMarkup = matrix.rects
    .map((cell) => `<rect x="${cell.x}" y="${cell.y}" width="1" height="1" fill="#121417"/>`)
    .join('');
  const svgContent = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${matrix.size + 4} ${matrix.size + 4}" shape-rendering="crispEdges">`,
    `<rect x="-2" y="-2" width="${matrix.size + 4}" height="${matrix.size + 4}" fill="#FFFFFF"/>`,
    rectsMarkup,
    '</svg>',
  ].join('');

  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildDeskVCard(contact: DeskLeadInfo): string {
  const parts = contact.name.trim().split(/\s+/);
  const lastName = parts.length > 1 ? parts[parts.length - 1] : '';
  const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : contact.name;

  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${lastName};${firstName};;;`,
    `FN:${contact.name}`,
    `ORG:${contact.organization}`,
    `TITLE:${contact.role}`,
    `TEL;TYPE=WORK,VOICE:${contact.phoneDisplay.replace(/\s+/g, '')}`,
    `EMAIL;TYPE=WORK:${contact.email}`,
    `ADR;TYPE=WORK:;;${contact.address}`,
    `URL:${WEBSITE_URL}`,
    'END:VCARD',
  ].join('\n');
}

export function QuickScanQrSection({
  onOpenBrochure,
  onOpenContact,
}: QuickScanQrSectionProps) {
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';

  const [brochureMode, setBrochureMode] = useState<BrochureQrMode>('view');
  const [contactMode, setContactMode] = useState<ContactQrMode>('page');
  const [selectedDesk, setSelectedDesk] = useState<SelectableQrDesk>('multi-division');

  const [copiedBrochure, setCopiedBrochure] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);
  const [savedVcfDesk, setSavedVcfDesk] = useState<SelectableQrDesk | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [watermarkConfig, setWatermarkConfig] = useState<SavedBrochureWatermarkConfig>(() =>
    loadBrochureWatermarkConfig()
  );
  const [presets, setPresets] = useState<BrochureWatermarkPreset[]>(() =>
    loadBrochureWatermarkPresets()
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [presetsResetRecently, setPresetsResetRecently] = useState(false);
  const watermarkCopy = getBrochureWatermarkCopy(language);
  const normalizedWatermarkName = normalizeClientWatermarkName(watermarkConfig.clientName);
  const isWatermarkActive = watermarkConfig.enabled && normalizedWatermarkName.length > 0;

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

  const updateWatermarkConfig = (patch: Partial<SavedBrochureWatermarkConfig>) => {
    setWatermarkConfig((prev) => {
      const next: SavedBrochureWatermarkConfig = { ...prev, ...patch };
      saveBrochureWatermarkConfig(next);
      return next;
    });
  };

  const baseOrigin = useMemo(() => resolveOriginUrl(), []);

  const brochureUrl = useMemo(() => {
    if (brochureMode === 'pdf') {
      const clientQuery = isWatermarkActive
        ? `&client=${encodeURIComponent(normalizedWatermarkName)}`
        : '';
      return `${baseOrigin}/?brochure=download${clientQuery}#brochure`;
    }
    return `${baseOrigin}/#brochure`;
  }, [baseOrigin, brochureMode, isWatermarkActive, normalizedWatermarkName]);

  const contactPageUrl = useMemo(() => {
    return `${baseOrigin}/?division=${encodeURIComponent(selectedDesk)}#contact`;
  }, [baseOrigin, selectedDesk]);

  const activeLead = useMemo<DeskLeadInfo>(() => {
    if (selectedDesk === 'multi-division') {
      return {
        id: 'mohammed-imran',
        name: DIRECTOR_CONTACT.name,
        role: DIRECTOR_CONTACT.role,
        organization: 'Mahi Group (Mahi Enterprises)',
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        phoneHref: DIRECTOR_CONTACT.phoneHref,
        email: DIRECTOR_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    if (selectedDesk === 'manpower') {
      const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'manpower');
      const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
      return {
        id: 'noor-ur-rahaman',
        name: localized?.name ?? MANPOWER_CONTACT.name,
        role: localized?.role ?? MANPOWER_CONTACT.role,
        organization: 'Mahi Enterprises — Industrial Manpower',
        phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
        phoneHref: MANPOWER_CONTACT.phoneHref,
        email: MANPOWER_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    if (selectedDesk === 'real-estate') {
      const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'real-estate');
      const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
      return {
        id: 'chetan-kumar',
        name: localized?.name ?? REAL_ESTATE_CONTACT.name,
        role: localized?.role ?? REAL_ESTATE_CONTACT.role,
        organization: 'Mahi Enterprises — Real Estate Advisory',
        phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
        phoneHref: REAL_ESTATE_CONTACT.phoneHref,
        email: REAL_ESTATE_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    if (selectedDesk === 'premium-cars') {
      const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'premium-cars');
      const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
      return {
        id: 'shahid-pasha',
        name: localized?.name ?? PREMIUM_CARS_CONTACT.name,
        role: localized?.role ?? PREMIUM_CARS_CONTACT.role,
        organization: 'Mahi Enterprises — Premium Cars',
        phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
        phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
        email: PREMIUM_CARS_CONTACT.email,
        address: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}, India`,
      };
    }

    const leader = DEPARTMENT_LEADERS.find((l) => l.division === 'exports');
    const localized = leader ? t.departmentLeadership.items[leader.id] : undefined;
    return {
      id: 'mohammed-noor',
      name: localized?.name ?? DUBAI_OFFICE_CONTACT.contactName,
      role: localized?.role ?? DUBAI_OFFICE_CONTACT.deskRole,
      organization: `${DUBAI_OFFICE_CONTACT.company} · Mahi Exports`,
      phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
      phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
      email: EXPORTS_CONTACT.email,
      address: `${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.cityCountry}`,
    };
  }, [selectedDesk, t]);

  const vCardPayload = useMemo(() => buildDeskVCard(activeLead), [activeLead]);
  const contactQrPayload = contactMode === 'page' ? contactPageUrl : vCardPayload;

  const brochureQr = useMemo(() => buildQrMatrix(brochureUrl), [brochureUrl]);
  const contactQr = useMemo(() => buildQrMatrix(contactQrPayload), [contactQrPayload]);

  const handleCopyBrochureUrl = async () => {
    try {
      await navigator.clipboard.writeText(brochureUrl);
      setCopiedBrochure(true);
      window.setTimeout(() => setCopiedBrochure(false), 2400);
    } catch {
      // Clipboard API may be unavailable in restricted sandboxes
    }
  };

  const handleCopyContactUrl = async () => {
    try {
      await navigator.clipboard.writeText(contactPageUrl);
      setCopiedContact(true);
      window.setTimeout(() => setCopiedContact(false), 2400);
    } catch {
      // Clipboard API may be unavailable in restricted sandboxes
    }
  };

  const handleDownloadPdf = async () => {
    if (downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      await downloadPremiumBrochurePdf({
        includeWatermark: isWatermarkActive,
        clientWatermark: isWatermarkActive ? normalizedWatermarkName : '',
        watermarkStyle: watermarkConfig.style,
      });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadVcf = () => {
    const blob = new Blob([vCardPayload], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = activeLead.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.download = `Mahi-Group-${slug}.vcf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setSavedVcfDesk(selectedDesk);
    window.setTimeout(() => setSavedVcfDesk(null), 2600);
  };

  return (
    <section
      id="qr-access"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="py-8 sm:py-10 lg:py-12 bg-[#FAF9F5] dark:bg-[#0D1014] border-b border-[#E3E2DC] dark:border-[#2A2E35]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#9A5B13] dark:text-[#F2B766]">
              <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.qrSection.kicker}</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4]">
              {t.qrSection.heading}
            </h2>
            <p className="mt-2 text-sm text-[#525866] dark:text-[#CBD1DB] leading-relaxed">
              {t.qrSection.subheading}
            </p>
          </div>
          <ReadingTimeBadge
            sectionId="qr-access"
            seedText={`${t.qrSection.heading} ${t.qrSection.subheading}`}
          />
        </div>

        {/* 2-Column Scannable QR Grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Card 1: Corporate Brochure QR */}
          <article className="flex flex-col justify-between bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-5 sm:p-6 lg:p-7 shadow-xs">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5B13] dark:text-[#F2B766]">
                  <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.qrSection.brochureCard.badge}</span>
                </div>

                {/* Mode Switch: View Brochure vs Direct PDF Download */}
                <div
                  role="group"
                  aria-label={t.qrSection.brochureCard.title}
                  className="inline-flex items-center p-0.5 rounded-md bg-[#F7F7F4] dark:bg-[#101317] border border-[#E3E2DC] dark:border-[#2A2E35]"
                >
                  <button
                    type="button"
                    aria-pressed={brochureMode === 'view'}
                    onClick={() => setBrochureMode('view')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      brochureMode === 'view'
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {t.qrSection.brochureCard.modeViewLabel}
                  </button>
                  <button
                    type="button"
                    aria-pressed={brochureMode === 'pdf'}
                    onClick={() => setBrochureMode('pdf')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      brochureMode === 'pdf'
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {t.qrSection.brochureCard.modePdfLabel}
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
                  {t.qrSection.brochureCard.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#525866] dark:text-[#CBD1DB] leading-relaxed">
                  {t.qrSection.brochureCard.description}
                </p>
              </div>

              {/* QR Matrix + Metadata */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 rounded-lg bg-[#F7F7F4] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]">
                <div
                  className="dark-keep-bg shrink-0 p-2.5 bg-white border border-[#D9D8D0] rounded-lg shadow-xs"
                  role="img"
                  aria-label={t.qrSection.brochureCard.qrAria}
                >
                  <svg
                    width={144}
                    height={144}
                    viewBox={`0 0 ${brochureQr.size} ${brochureQr.size}`}
                    shapeRendering="crispEdges"
                    className="block w-[144px] h-[144px]"
                    aria-hidden="true"
                  >
                    <rect
                      x={0}
                      y={0}
                      width={brochureQr.size}
                      height={brochureQr.size}
                      fill="#FFFFFF"
                    />
                    {brochureQr.rects.map((cell) => (
                      <rect
                        key={`${cell.x}-${cell.y}`}
                        x={cell.x}
                        y={cell.y}
                        width={1}
                        height={1}
                        fill="#121417"
                      />
                    ))}
                  </svg>
                </div>

                <div className="min-w-0 flex-1 space-y-2.5 text-center sm:text-start">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    <QrCode className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {brochureMode === 'pdf'
                        ? t.qrSection.brochureCard.scanHintPdf
                        : t.qrSection.brochureCard.scanHintView}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-md bg-white dark:bg-[#181C22] border border-[#E3E2DC] dark:border-[#2C313A]">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#525866] dark:text-[#CBD1DB]">
                      <Globe className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                      <span dir="ltr" className="truncate font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {brochureUrl}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#525866] dark:text-[#B4BCC8] leading-snug">
                    Mahi Group · ISO 9001:2015 · India & Dubai (UAE) Dossier
                  </p>
                </div>
              </div>
              {/* Compact Optional Client Name Watermark Toggle & Input */}
              <div className="p-3 rounded-lg bg-[#FAF9F5] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={watermarkConfig.enabled}
                      onChange={(e) => updateWatermarkConfig({ enabled: e.target.checked })}
                      className="w-3.5 h-3.5 accent-[#9A5B13] rounded border-[#D9D8D0] cursor-pointer"
                    />
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      <Stamp className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                      <span>{watermarkCopy.toggleLabel}</span>
                    </span>
                  </label>
                  {isWatermarkActive && (
                    <span className="text-[11px] font-semibold text-[#126032] dark:text-[#5BD68D]">
                      {watermarkCopy.activeBadge}
                    </span>
                  )}
                </div>

                {watermarkConfig.enabled && (
                  <div className="space-y-2">
                    {presets.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <label htmlFor="qr-brochure-watermark-preset" className="sr-only">
                          {watermarkCopy.presetsDropdownTitle}
                        </label>
                        <select
                          id="qr-brochure-watermark-preset"
                          value={
                            presets.find(
                              (p) =>
                                p.clientName.toLowerCase() ===
                                  normalizedWatermarkName.toLowerCase() &&
                                p.style === watermarkConfig.style
                            )?.id ?? ''
                          }
                          onChange={(e) => {
                            const picked = presets.find((p) => p.id === e.target.value);
                            if (picked) {
                              updateWatermarkConfig({
                                enabled: true,
                                clientName: picked.clientName,
                                style: picked.style,
                              });
                            }
                          }}
                          className="min-w-0 flex-1 px-2.5 py-1.5 min-h-[34px] text-xs rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] text-[#121417] dark:text-[#F7F7F4] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                        >
                          <option value="">{watermarkCopy.presetSelectPlaceholder}</option>
                          {presets.map((preset) => (
                            <option key={preset.id} value={preset.id}>
                              {preset.clientName} (
                              {preset.style === 'tiled'
                                ? watermarkCopy.styleTiled
                                : watermarkCopy.styleDiagonal}
                              )
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setResetConfirmOpen(true)}
                          aria-label={watermarkCopy.quickResetAria}
                          title={watermarkCopy.quickResetBtn}
                          className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            presetsResetRecently
                              ? 'bg-[#EDF7F1] dark:bg-[#143020] border-[#126032]/30 text-[#126032] dark:text-[#5BD68D]'
                              : 'bg-white dark:bg-[#181C22] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                          }`}
                        >
                          {presetsResetRecently ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <RotateCcw className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                          )}
                          <span className="hidden sm:inline">
                            {presetsResetRecently
                              ? watermarkCopy.quickResetFeedback
                              : watermarkCopy.quickResetBtn}
                          </span>
                        </button>
                      </div>
                    )}

                    <div className="relative">
                      <label htmlFor="qr-brochure-client-watermark" className="sr-only">
                        {watermarkCopy.clientInputLabel}
                      </label>
                      <input
                        id="qr-brochure-client-watermark"
                        type="text"
                        maxLength={48}
                        value={watermarkConfig.clientName}
                        onChange={(e) => updateWatermarkConfig({ clientName: e.target.value })}
                        placeholder={watermarkCopy.clientPlaceholder}
                        className="w-full px-3 py-1.5 min-h-[34px] pr-7 text-xs rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A818F] focus:outline-none focus:ring-2 focus:ring-[#9A5B13]"
                      />
                      {watermarkConfig.clientName && (
                        <button
                          type="button"
                          onClick={() => updateWatermarkConfig({ clientName: '' })}
                          aria-label={watermarkCopy.clearBtn}
                          className="absolute inset-y-0 end-1.5 my-auto w-5 h-5 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Brochure Card Actions */}
            <div className="mt-5 pt-4 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenBrochure}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span>{t.qrSection.brochureCard.openBrochureBtn}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#FAF9F5] dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <FileDown className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                <span>{t.qrSection.brochureCard.downloadPdfBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyBrochureUrl}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {copiedBrochure ? (
                  <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copiedBrochure
                    ? t.qrSection.brochureCard.copiedLinkBtn
                    : t.qrSection.brochureCard.copyLinkBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={() => downloadQrAsSvg(brochureQr, 'Mahi-Group-Brochure-QR.svg')}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                <span>{t.qrSection.brochureCard.downloadQrBtn}</span>
              </button>
            </div>
          </article>

          {/* Card 2: Contact & Consultation Desk QR */}
          <article className="flex flex-col justify-between bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-xl p-5 sm:p-6 lg:p-7 shadow-xs">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5B13] dark:text-[#F2B766]">
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.qrSection.contactCard.badge}</span>
                </div>

                {/* Mode Switch: Mobile Contact Page vs Save vCard */}
                <div
                  role="group"
                  aria-label={t.qrSection.contactCard.title}
                  className="inline-flex items-center p-0.5 rounded-md bg-[#F7F7F4] dark:bg-[#101317] border border-[#E3E2DC] dark:border-[#2A2E35]"
                >
                  <button
                    type="button"
                    aria-pressed={contactMode === 'page'}
                    onClick={() => setContactMode('page')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      contactMode === 'page'
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {t.qrSection.contactCard.modePageLabel}
                  </button>
                  <button
                    type="button"
                    aria-pressed={contactMode === 'vcard'}
                    onClick={() => setContactMode('vcard')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      contactMode === 'vcard'
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {t.qrSection.contactCard.modeVcardLabel}
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
                  {t.qrSection.contactCard.title}
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-[#525866] dark:text-[#CBD1DB] leading-relaxed">
                  {t.qrSection.contactCard.description}
                </p>
              </div>

              {/* Division Desk Selector */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#525866] dark:text-[#A8AFB9]">
                  {t.qrSection.contactCard.deskLabel}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DESK_ORDER.map((deskKey) => {
                    const isSelected = selectedDesk === deskKey;
                    return (
                      <button
                        key={deskKey}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedDesk(deskKey)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                          isSelected
                            ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
                            : 'bg-[#FAF9F5] dark:bg-[#1B1F26] text-[#4B515C] dark:text-[#DCE0E8] border-[#E3E2DC] dark:border-[#2E343D] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                        }`}
                      >
                        {t.qrSection.contactCard.desks[deskKey]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* QR Matrix + Selected Desk Contact Details */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 rounded-lg bg-[#F7F7F4] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]">
                <div
                  className="dark-keep-bg shrink-0 p-2.5 bg-white border border-[#D9D8D0] rounded-lg shadow-xs"
                  role="img"
                  aria-label={`${t.qrSection.contactCard.qrAriaPrefix} ${activeLead.name}`}
                >
                  <svg
                    width={144}
                    height={144}
                    viewBox={`0 0 ${contactQr.size} ${contactQr.size}`}
                    shapeRendering="crispEdges"
                    className="block w-[144px] h-[144px]"
                    aria-hidden="true"
                  >
                    <rect
                      x={0}
                      y={0}
                      width={contactQr.size}
                      height={contactQr.size}
                      fill="#FFFFFF"
                    />
                    {contactQr.rects.map((cell) => (
                      <rect
                        key={`${cell.x}-${cell.y}`}
                        x={cell.x}
                        y={cell.y}
                        width={1}
                        height={1}
                        fill="#121417"
                      />
                    ))}
                  </svg>
                </div>

                <div className="min-w-0 flex-1 space-y-2 text-center sm:text-start">
                  <div>
                    <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
                      {activeLead.name}
                    </div>
                    <div className="text-[11px] text-[#525866] dark:text-[#CBD1DB] leading-snug">
                      {activeLead.role}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div>
                      <a
                        href={activeLead.phoneHref}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                        <span dir="ltr">{activeLead.phoneDisplay}</span>
                      </a>
                    </div>
                    <div>
                      <a
                        href={`mailto:${activeLead.email}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white transition-colors break-all"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                        <span dir="ltr">{activeLead.email}</span>
                      </a>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#525866] dark:text-[#B4BCC8] pt-0.5">
                    {contactMode === 'page'
                      ? t.qrSection.contactCard.scanHintPage
                      : t.qrSection.contactCard.scanHintVcard}
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Card Actions */}
            <div className="mt-5 pt-4 border-t border-[#EBEAE4] dark:border-[#2A2E35] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenContact(selectedDesk)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span>{t.qrSection.contactCard.openContactBtn}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleDownloadVcf}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#FAF9F5] dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {savedVcfDesk === selectedDesk ? (
                  <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                ) : (
                  <Contact className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {savedVcfDesk === selectedDesk
                    ? t.qrSection.contactCard.vcfSavedBtn
                    : t.qrSection.contactCard.saveVcfBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyContactUrl}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                {copiedContact ? (
                  <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                )}
                <span>
                  {copiedContact
                    ? t.qrSection.contactCard.copiedLinkBtn
                    : t.qrSection.contactCard.copyLinkBtn}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadQrAsSvg(contactQr, `Mahi-Group-Contact-${selectedDesk}-QR.svg`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                <span>{t.qrSection.contactCard.downloadQrBtn}</span>
              </button>
            </div>
          </article>
        </div>

        <PlayStoreAppBadge variant="showcase" className="mt-6" />
        <IosAppStoreBadge variant="showcase" className="mt-4" />
      </div>

      <ResetWatermarkPresetsModal
        isOpen={resetConfirmOpen}
        presets={presets}
        defaultPresetsCount={DEFAULT_WATERMARK_PRESETS_COUNT}
        copy={watermarkCopy}
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          setPresets(restoreFactoryDefaultBrochureWatermarkPresets());
          setResetConfirmOpen(false);
          setPresetsResetRecently(true);
          window.setTimeout(() => setPresetsResetRecently(false), 2600);
        }}
      />
    </section>
  );
}
