import { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Check,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  ISO_CERTIFICATE_DATA,
  MAHI_EXPORTS_ISO_CERTIFICATE_DATA,
  VEGETABLE_EXPORT_CERTIFICATIONS,
  VegetableExportCertification,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { ExportLogisticsCalculator } from './ExportLogisticsCalculator';
import { ExportsSeasonalDemandChart } from './ExportsSeasonalDemandChart';
import { ExportsVolumeChart } from './ExportsVolumeChart';
import { MapFocus, OperationsD3Map } from './OperationsD3Map';
import { ReadingTimeBadge } from './ReadingTimeBadge';

const MAHI_LOGO_SRC = '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';

interface VegetableExportCertificationsProps {
  onRequestExportQuote: () => void;
  onOpenLiveChat?: () => void;
}

function MahiExportsIsoDocument() {
  return (
    <div className="bg-[#FCFBF8] dark:bg-[#16191D] border-2 border-[#121417] dark:border-[#D69E56]/70 rounded-md p-5 sm:p-8 relative overflow-hidden">
      <div className="border border-[#9A5B13]/55 dark:border-[#D69E56]/45 rounded-sm p-5 sm:p-8 bg-white dark:bg-[#121519]">
        {/* Top Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-black border-2 border-[#9A5B13]/75 dark:border-[#F2B766] shrink-0 shadow-xs">
              <img
                src={MAHI_LOGO_SRC}
                alt="Mahi Group official emblem"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2B766]">
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.systemName}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4]">
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.documentTitle}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-left sm:text-right border border-[#9A5B13]/45 dark:border-[#D69E56]/55 bg-[#FAF7F0] dark:bg-[#221D15] px-3.5 py-2 rounded-sm">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2B766] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>International Standard</span>
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.standard}
              </div>
            </div>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="py-5 space-y-4">
          <div className="text-xs uppercase tracking-[0.1em] text-[#525866] dark:text-[#B4BCC8]">
            This is to certify that the Export Quality Management System of
          </div>

          <div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.organization}
            </div>
            <div className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mt-0.5">
              Operating Group: {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.groupBrand} ·{' '}
              <span className="font-mono text-[#121417] dark:text-[#F7F7F4]">
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.website}
              </span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed">
            <div>
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">Dubai Head Office: </span>
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.dubaiAddress}
            </div>
            <div>
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">India Export Packhouse: </span>
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.indiaAddress}
              <span aria-hidden="true"> · </span>
              <span className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4]">
                GSTIN: {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.gstin}
              </span>
            </div>
          </div>

          <div className="p-4 bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2E3440] rounded-md">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#525866] dark:text-[#B4BCC8] mb-1.5">
              Certified Export & Cold-Chain Scope
            </div>
            <p className="text-xs sm:text-sm text-[#121417] dark:text-[#F7F7F4] leading-relaxed">
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.scope}
            </p>
          </div>
        </div>

        {/* Footer Metadata */}
        <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] grid grid-cols-1 sm:grid-cols-3 gap-4 items-end text-xs">
          <div>
            <div className="text-[#525866] dark:text-[#B4BCC8] mb-0.5">Certificate No.</div>
            <div className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.certificateNumber}
            </div>
          </div>

          <div>
            <div className="text-[#525866] dark:text-[#B4BCC8] mb-0.5">Issue / Validity Period</div>
            <div className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums">
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.issueDate} –{' '}
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.validUntil}
            </div>
          </div>

          <div className="sm:text-right">
            <div className="font-display font-semibold text-[#121417] dark:text-[#F7F7F4]">
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.signatoryName}
            </div>
            <div className="text-[#525866] dark:text-[#CBD1DB]">
              {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.signatoryTitle} ·{' '}
              <span className="font-mono text-[#121417] dark:text-[#F7F7F4]">
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.contactEmail}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function VegetableCertificateDocument({
  cert,
}: {
  cert: VegetableExportCertification;
}) {
  return (
    <div className="bg-[#FCFBF8] dark:bg-[#16191D] border-2 border-[#121417] dark:border-[#D69E56]/70 rounded-md p-5 sm:p-8 relative overflow-hidden">
      <div className="border border-[#9A5B13]/55 dark:border-[#D69E56]/45 rounded-sm p-5 sm:p-8 bg-white dark:bg-[#121519]">
        {/* Top Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full overflow-hidden bg-black border-2 border-[#9A5B13]/75 dark:border-[#F2B766] shrink-0 shadow-xs">
              <img
                src={MAHI_LOGO_SRC}
                alt="Mahi Group official emblem"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2B766]">
                {cert.category}
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4]">
                {cert.title}
              </h3>
            </div>
          </div>

          <div className="text-left sm:text-right border border-[#9A5B13]/40 dark:border-[#D69E56]/55 bg-[#FAF7F0] dark:bg-[#221D15] px-3 py-2 rounded-sm">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#9A5B13] dark:text-[#F2B766] inline-flex items-center gap-1.5">
              <Award className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Official Seal</span>
            </div>
            <div className="font-mono text-xs font-bold text-[#121417] dark:text-[#F7F7F4] tracking-wider">
              {cert.sealLabel}
            </div>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="py-6 space-y-4">
          <div className="text-xs uppercase tracking-[0.1em] text-[#525866] dark:text-[#B4BCC8]">
            Awarded & Certified By {cert.awardBody} To
          </div>

          <div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
              {ISO_CERTIFICATE_DATA.organization} / Mahi Exports
            </div>
            <div className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mt-0.5">
              {ISO_CERTIFICATE_DATA.groupBrand} ·{' '}
              <span className="font-mono text-[#121417] dark:text-[#F7F7F4]">{WEBSITE_DOMAIN}</span>
            </div>
          </div>

          <div className="p-4 bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2E3440] rounded-md space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#525866] dark:text-[#B4BCC8]">
              Certified Fresh Vegetable Export Scope
            </div>
            <p className="text-xs sm:text-sm text-[#121417] dark:text-[#F7F7F4] leading-relaxed">{cert.scope}</p>
            <div className="pt-2 border-t border-[#E3E2DC] dark:border-[#2E3440] text-xs text-[#4B515C] dark:text-[#DCE0E8]">
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">Approved Commodities: </span>
              {cert.commodities}
            </div>
            <div className="text-xs text-[#4B515C] dark:text-[#DCE0E8]">
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">Trade Corridors: </span>
              {cert.corridors}
            </div>
          </div>

          <div className="space-y-1.5 text-xs text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed">
            <div>
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">Dubai Head Office: </span>
              {DUBAI_OFFICE_CONTACT.company}, {DUBAI_OFFICE_CONTACT.poBox},{' '}
              {DUBAI_OFFICE_CONTACT.addressLine}, {DUBAI_OFFICE_CONTACT.cityCountry}
            </div>
            <div>
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">India Packhouse & Office: </span>
              {ISO_CERTIFICATE_DATA.indiaAddress}
              <span aria-hidden="true"> · </span>
              <span className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4]">
                GSTIN: {ISO_CERTIFICATE_DATA.gstin}
              </span>
            </div>
          </div>

          <ul className="space-y-1.5 pt-2 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
            {cert.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs text-[#121417] dark:text-[#F7F7F4]">
                <Check className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer Metadata */}
        <div className="pt-5 border-t border-[#E3E2DC] dark:border-[#2A2E35] grid grid-cols-1 sm:grid-cols-3 gap-4 items-end text-xs">
          <div>
            <div className="text-[#525866] dark:text-[#B4BCC8] mb-0.5">Award / Certificate No.</div>
            <div className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
              {cert.certificateNumber}
            </div>
          </div>

          <div>
            <div className="text-[#525866] dark:text-[#B4BCC8] mb-0.5">Issued / Valid Through</div>
            <div className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums">
              {cert.issuedDate} · {cert.validUntil}
            </div>
          </div>

          <div className="sm:text-right">
            <div className="font-display font-semibold text-[#121417] dark:text-[#F7F7F4]">
              {EXPORTS_CONTACT.name}
            </div>
            <div className="text-[#525866] dark:text-[#CBD1DB]">
              Director & Exports Lead ·{' '}
              <span className="font-mono text-[#121417] dark:text-[#F7F7F4]">{EXPORTS_CONTACT.email}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VegetableExportCertifications({
  onRequestExportQuote,
  onOpenLiveChat,
}: VegetableExportCertificationsProps) {
  const [selectedCert, setSelectedCert] = useState<VegetableExportCertification | null>(null);
  const [exportsIsoModalOpen, setExportsIsoModalOpen] = useState(false);
  const [mapFocus, setMapFocus] = useState<MapFocus>('all');
  const { t } = useLanguage();

  return (
    <section
      id="export-certifications"
      className="py-7 sm:py-9 bg-white dark:bg-[#0E1014] border-b border-[#E3E2DC] dark:border-[#2A2E35]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <p className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide">
                {t.vegCerts.kicker}
              </p>
              <ReadingTimeBadge
                sectionId="export-certifications"
                seedText={`${t.vegCerts.headline} ${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.scope}`}
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance">
              {t.vegCerts.headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <button
              type="button"
              onClick={onRequestExportQuote}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
            >
              <span>{t.vegCerts.requestQuote}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Export & Import Documentation & Legal Advisory Desk */}
        <div className="bg-[#FAF7F0] dark:bg-[#16191D] border border-[#9A5B13]/35 dark:border-[#D69E56]/40 rounded-lg p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] tracking-wide">
              {EXPORTS_LEGAL_ADVISOR_CONTACT.role}
            </div>
            <div className="font-display text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
              {EXPORTS_LEGAL_ADVISOR_CONTACT.name}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#525866] dark:text-[#CBD1DB]">
              <a
                href={EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref}
                className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>{EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${EXPORTS_LEGAL_ADVISOR_CONTACT.email}`}
                className="inline-flex items-center gap-1.5 font-mono font-medium text-[#525866] dark:text-[#CBD1DB] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>{EXPORTS_LEGAL_ADVISOR_CONTACT.email}</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <a
              href={EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="dark-keep-bg inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-md bg-[#126032] hover:bg-[#0D4A26] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>WhatsApp {EXPORTS_LEGAL_ADVISOR_CONTACT.name}</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            {onOpenLiveChat && (
              <button
                type="button"
                onClick={onOpenLiveChat}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[38px] rounded-md bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>{t.footer.liveChat}</span>
              </button>
            )}
          </div>
        </div>

        {/* Export Operations Map: India · Dubai · London */}
        <div className="bg-[#FCFBF8] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg overflow-hidden">
          <div className="p-6 sm:p-7 border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide mb-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.vegCerts.operationsMap.kicker}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                {t.vegCerts.operationsMap.headline}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#525866] dark:text-[#CBD1DB] max-w-md leading-relaxed">
              {t.vegCerts.operationsMap.subtext}
            </p>
          </div>

          <OperationsD3Map activeFocus={mapFocus} onSelectFocus={setMapFocus} />

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E3E2DC] dark:divide-[#2A2E35] bg-white dark:bg-[#121519]">
            {(
              [
                { key: 'bangalore', code: '01 · IND' },
                { key: 'dubai', code: '02 · DXB' },
                { key: 'london', code: '03 · LHR' },
              ] as const
            ).map(({ key, code }) => {
              const hub = t.vegCerts.operationsMap.hubs[key];
              const isSelected = mapFocus === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMapFocus(isSelected ? 'all' : key)}
                  aria-pressed={isSelected}
                  className={`p-5 space-y-1.5 text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] ${
                    isSelected
                      ? 'bg-[#FAF7F0] dark:bg-[#1D1F25] shadow-[inset_0_3px_0_0_#9A5B13] dark:shadow-[inset_0_3px_0_0_#F2B766]'
                      : 'hover:bg-[#FCFBF8] dark:hover:bg-[#1A1D22]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                      {code}
                    </span>
                    <MapPin
                      className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                        isSelected ? 'text-[#9A5B13] dark:text-[#F2B766] scale-110' : 'text-[#9A5B13] dark:text-[#F2B766]'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                    {hub.title}
                  </div>
                  <div className="text-xs font-medium text-[#525866] dark:text-[#CBD1DB]">{hub.role}</div>
                  <p className="text-xs text-[#4B515C] dark:text-[#B4BCC8] leading-relaxed pt-1">{hub.detail}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Trailing 12-Month Cargo Shipments & Export Volume Growth Chart */}
        <ExportsVolumeChart variant="full" />

        {/* Forward 12-Month D3.js Fresh Produce Seasonal Demand Projection & Order Matrix */}
        <ExportsSeasonalDemandChart
          variant="full"
          onPlanOrder={onRequestExportQuote}
        />

        {/* Lightweight Export Logistics & Lead-Time Calculator */}
        <ExportLogisticsCalculator
          variant="full"
          onRequestQuote={onRequestExportQuote}
        />

        {/* Continuous Moving Export Certifications Strip (No Images) */}
        <div
          id="mahi-exports-iso"
          dir="ltr"
          className="relative overflow-hidden rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#121417] dark:bg-[#101317] py-4 print:hidden group"
          aria-label="Continuous export certification credentials ticker"
        >
          <div className="flex w-max animate-luxury-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-stretch gap-4 px-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setExportsIsoModalOpen(true)}
                  className="dark-keep-bg w-[280px] text-left bg-[#181C22] hover:bg-[#1F242C] border border-[#D69E56]/45 hover:border-[#F2B766] rounded-lg p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer shrink-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#F2B766] inline-flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full overflow-hidden bg-black border border-[#D69E56]/75 shrink-0">
                        <img
                          src={MAHI_LOGO_SRC}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover scale-110"
                        />
                      </span>
                      <span>{MAHI_EXPORTS_ISO_CERTIFICATE_DATA.standard}</span>
                    </span>
                    <ShieldCheck className="w-4 h-4 text-[#F2B766]" aria-hidden="true" />
                  </div>
                  <div className="font-display text-sm font-bold text-white leading-snug">
                    {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.documentTitle}
                  </div>
                  <div className="text-[11px] font-mono text-[#CBD1DB] truncate">
                    {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.certificateNumber} · {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.validUntil}
                  </div>
                </button>

                {VEGETABLE_EXPORT_CERTIFICATIONS.map((cert) => (
                  <button
                    key={`${dup}-${cert.id}`}
                    type="button"
                    onClick={() => setSelectedCert(cert)}
                    className="dark-keep-bg w-[280px] text-left bg-[#181C22] hover:bg-[#1F242C] border border-[#D69E56]/35 hover:border-[#F2B766] rounded-lg p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer shrink-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#F2B766] inline-flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full overflow-hidden bg-black border border-[#D69E56]/75 shrink-0">
                          <img
                            src={MAHI_LOGO_SRC}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover scale-110"
                          />
                        </span>
                        <span className="truncate">{cert.sealLabel}</span>
                      </span>
                      <Award className="w-4 h-4 text-[#F2B766] shrink-0" aria-hidden="true" />
                    </div>
                    <div className="font-display text-sm font-bold text-white leading-snug truncate">
                      {cert.shortTitle}
                    </div>
                    <div className="text-[11px] font-mono text-[#CBD1DB] truncate">
                      {cert.certificateNumber} · {cert.validUntil}
                    </div>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mahi Exports ISO 9001:2015 Modal */}
      {exportsIsoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mahi-exports-iso-modal-title"
          className="print-modal-root fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          onClick={() => setExportsIsoModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] sticky top-0 bg-white dark:bg-[#16191D] z-10 print:hidden">
              <div id="mahi-exports-iso-modal-title" className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.organization} ·{' '}
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.standard} (
                {MAHI_EXPORTS_ISO_CERTIFICATE_DATA.certificateNumber})
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportsIsoModalOpen(false);
                    onRequestExportQuote();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Inquire</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setExportsIsoModalOpen(false)}
                  aria-label="Close Mahi Exports ISO modal"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#F7F7F4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <MahiExportsIsoDocument />
            </div>
          </div>
        </div>
      )}

      {/* Full Awarded Vegetable Export Certificate Viewer Modal */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="veg-cert-modal-title"
          className="print-modal-root fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] sticky top-0 bg-white dark:bg-[#16191D] z-10 print:hidden">
              <div id="veg-cert-modal-title" className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                {selectedCert.shortTitle} · {selectedCert.certificateNumber}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCert(null);
                    onRequestExportQuote();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Inquire</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCert(null)}
                  aria-label="Close export certificate modal"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#F7F7F4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              <VegetableCertificateDocument cert={selectedCert} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
