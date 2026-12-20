import { useMemo, useState } from 'react';
import { Award, Calendar, CheckCircle2, Eye, Printer, ShieldCheck, Trophy, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  APPRECIATION_CERTIFICATE_DATA,
  AUTOMOTIVE_AWARD_CERTIFICATE_DATA,
  GLOBAL_TRADE_APPRECIATION_DATA,
  ISO_CERTIFICATE_DATA,
  MANPOWER_APPRECIATION_CERTIFICATE_DATA,
  QUALITY_APPROVED_CERTIFICATE_DATA,
  QUALITY_AWARD_CERTIFICATE_DATA,
  REALESTATE_AWARD_CERTIFICATE_DATA,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { ReadingTimeBadge } from './ReadingTimeBadge';

const MAHI_LOGO_SRC = '/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg';

export type EnterpriseCertificateKind =
  | 'iso'
  | 'quality'
  | 'appreciation'
  | 'quality-award'
  | 'manpower-appreciation'
  | 'realestate-award'
  | 'automotive-award'
  | 'global-trade-appreciation';

type CertificateCategoryFilter = 'all' | 'appreciation' | 'award' | 'compliance';

interface CertificateMeta {
  kind: EnterpriseCertificateKind;
  category: Exclude<CertificateCategoryFilter, 'all'>;
  buttonLabel: string;
  badgeType: 'iso' | 'quality' | 'appreciation' | 'award';
  sealHeader: string;
  recipientLead: string;
  scopeHeading: string;
  refLabel: string;
  dateLabel: string;
  data: {
    standard: string;
    documentTitle: string;
    systemName: string;
    certificateNumber: string;
    organization: string;
    groupBrand: string;
    website: string;
    scope: string;
    indiaAddress: string;
    gstin: string;
    dubaiAddress: string;
    issueDate: string;
    validUntil: string;
    accreditationNote: string;
    signatoryName: string;
    signatoryTitle: string;
    awardedBy?: string;
    sealLabel?: string;
  };
}

const CERTIFICATE_REGISTRY: Record<EnterpriseCertificateKind, CertificateMeta> = {
  iso: {
    kind: 'iso',
    category: 'compliance',
    buttonLabel: 'Inspect ISO Certificate',
    badgeType: 'iso',
    sealHeader: 'Standard',
    recipientLead: 'This is to certify that the Quality Management System of',
    scopeHeading: 'Certified Scope of Operations',
    refLabel: 'Certificate No.',
    dateLabel: 'Issue / Validity Period',
    data: ISO_CERTIFICATE_DATA,
  },
  quality: {
    kind: 'quality',
    category: 'compliance',
    buttonLabel: 'Inspect Quality Approved',
    badgeType: 'quality',
    sealHeader: 'Verified Seal',
    recipientLead: 'This is to certify Quality Approved compliance for',
    scopeHeading: 'Approved Quality Scope',
    refLabel: 'Certificate No.',
    dateLabel: 'Issue / Validity Period',
    data: QUALITY_APPROVED_CERTIFICATE_DATA,
  },
  appreciation: {
    kind: 'appreciation',
    category: 'appreciation',
    buttonLabel: 'Inspect Appreciation',
    badgeType: 'appreciation',
    sealHeader: 'Honor Citation',
    recipientLead: 'This Certificate of Appreciation is proudly presented to',
    scopeHeading: `Citation · ${APPRECIATION_CERTIFICATE_DATA.awardedBy}`,
    refLabel: 'Citation Ref. No.',
    dateLabel: 'Awarded / Distinction',
    data: APPRECIATION_CERTIFICATE_DATA,
  },
  'quality-award': {
    kind: 'quality-award',
    category: 'award',
    buttonLabel: 'Inspect Quality Award',
    badgeType: 'award',
    sealHeader: 'Gold Distinction',
    recipientLead: 'This Quality Award Certificate is proudly conferred upon',
    scopeHeading: `Awarded By · ${QUALITY_AWARD_CERTIFICATE_DATA.awardedBy}`,
    refLabel: 'Award Ref. No.',
    dateLabel: 'Awarded / Distinction',
    data: QUALITY_AWARD_CERTIFICATE_DATA,
  },
  'manpower-appreciation': {
    kind: 'manpower-appreciation',
    category: 'appreciation',
    buttonLabel: 'Inspect Safety Appreciation',
    badgeType: 'appreciation',
    sealHeader: 'Safety Honor',
    recipientLead: 'This Certificate of Appreciation is proudly presented to',
    scopeHeading: `Citation · ${MANPOWER_APPRECIATION_CERTIFICATE_DATA.awardedBy}`,
    refLabel: 'Citation Ref. No.',
    dateLabel: 'Awarded / Distinction',
    data: MANPOWER_APPRECIATION_CERTIFICATE_DATA,
  },
  'realestate-award': {
    kind: 'realestate-award',
    category: 'award',
    buttonLabel: 'Inspect Realty Award',
    badgeType: 'award',
    sealHeader: 'Realty Distinction',
    recipientLead: 'This Real Estate Excellence Award is proudly conferred upon',
    scopeHeading: `Awarded By · ${REALESTATE_AWARD_CERTIFICATE_DATA.awardedBy}`,
    refLabel: 'Award Ref. No.',
    dateLabel: 'Awarded / Distinction',
    data: REALESTATE_AWARD_CERTIFICATE_DATA,
  },
  'automotive-award': {
    kind: 'automotive-award',
    category: 'award',
    buttonLabel: 'Inspect Auto Award',
    badgeType: 'award',
    sealHeader: 'Mobility Honor',
    recipientLead: 'This Automotive Excellence Award is proudly conferred upon',
    scopeHeading: `Awarded By · ${AUTOMOTIVE_AWARD_CERTIFICATE_DATA.awardedBy}`,
    refLabel: 'Award Ref. No.',
    dateLabel: 'Awarded / Distinction',
    data: AUTOMOTIVE_AWARD_CERTIFICATE_DATA,
  },
  'global-trade-appreciation': {
    kind: 'global-trade-appreciation',
    category: 'appreciation',
    buttonLabel: 'Inspect Trade Appreciation',
    badgeType: 'appreciation',
    sealHeader: 'Global Trade Citation',
    recipientLead: 'This Certificate of Appreciation is proudly presented to',
    scopeHeading: `Citation · ${GLOBAL_TRADE_APPRECIATION_DATA.awardedBy}`,
    refLabel: 'Citation Ref. No.',
    dateLabel: 'Awarded / Distinction',
    data: GLOBAL_TRADE_APPRECIATION_DATA,
  },
};

const ORDERED_CERTIFICATE_KINDS: EnterpriseCertificateKind[] = [
  'iso',
  'quality',
  'appreciation',
  'quality-award',
  'manpower-appreciation',
  'realestate-award',
  'automotive-award',
  'global-trade-appreciation',
];

const FILTER_TABS: { id: CertificateCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Certificates (8)' },
  { id: 'appreciation', label: 'Appreciation (3)' },
  { id: 'award', label: 'Excellence Awards (3)' },
  { id: 'compliance', label: 'ISO & Quality (2)' },
];

interface IsoCertificateSectionProps {
  onOpenCertificate: (kind: EnterpriseCertificateKind) => void;
}

interface IsoCertificateModalProps {
  certificateKind: EnterpriseCertificateKind | null;
  onClose: () => void;
}

function getBadgeIcon(badgeType: CertificateMeta['badgeType']) {
  switch (badgeType) {
    case 'quality':
      return CheckCircle2;
    case 'appreciation':
      return Award;
    case 'award':
      return Trophy;
    case 'iso':
      return ShieldCheck;
  }
}

function CertificateDocumentFrame({
  kind,
  compact = false,
}: {
  kind: EnterpriseCertificateKind;
  compact?: boolean;
}) {
  const meta = CERTIFICATE_REGISTRY[kind];
  const { data, badgeType } = meta;
  const CrestIcon = getBadgeIcon(badgeType);

  return (
    <div
      className={`bg-[#FCFBF8] dark:bg-[#16191D] border-2 border-[#121417] dark:border-[#D69E56]/70 rounded-md relative overflow-hidden h-full flex flex-col ${
        compact ? 'p-4 sm:p-6' : 'p-6 sm:p-10'
      }`}
    >
      {/* Inner Hairline Gold-Bronze Frame */}
      <div className="border border-[#9A5B13]/55 dark:border-[#D69E56]/45 rounded-sm p-5 sm:p-7 bg-white dark:bg-[#121519] relative flex-1 flex flex-col justify-between">
        <div>
          {/* Top Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-black border-2 border-[#9A5B13]/75 dark:border-[#F2B766] shrink-0 shadow-xs">
                <img
                  src={MAHI_LOGO_SRC}
                  alt={`${data.groupBrand} official emblem`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-110"
                />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2B766]">
                  {data.systemName}
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4]">
                  {data.documentTitle}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {badgeType === 'quality' ? (
                <div className="text-left sm:text-right border border-[#1E6B43]/40 dark:border-[#5BD68D]/45 bg-[#F3F9F5] dark:bg-[#14281E] px-3 py-1.5 rounded-sm">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#1E6B43] dark:text-[#5BD68D] inline-flex items-center gap-1.5">
                    <CrestIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{meta.sealHeader}</span>
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold text-[#1E6B43] dark:text-[#5BD68D] tracking-tight">
                    {data.standard}
                  </div>
                </div>
              ) : badgeType === 'appreciation' ? (
                <div className="text-left sm:text-right border border-[#9A5B13]/45 dark:border-[#D69E56]/55 bg-[#FAF7F0] dark:bg-[#221D15] px-3 py-1.5 rounded-sm">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2B766] inline-flex items-center gap-1.5">
                    <CrestIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{meta.sealHeader}</span>
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                    {data.sealLabel}
                  </div>
                </div>
              ) : badgeType === 'award' ? (
                <div className="text-left sm:text-right border border-[#9A5B13] dark:border-[#D69E56] bg-[#FAF4E8] dark:bg-[#261F14] px-3 py-1.5 rounded-sm">
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2B766] inline-flex items-center gap-1.5">
                    <CrestIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{meta.sealHeader}</span>
                  </div>
                  <div className="font-display text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                    {data.sealLabel}
                  </div>
                </div>
              ) : (
                <div className="text-left sm:text-right">
                  <div className="font-mono text-xs text-[#525866] dark:text-[#CBD1DB] inline-flex items-center gap-1.5">
                    <CrestIcon className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{meta.sealHeader}</span>
                  </div>
                  <div className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                    {data.standard}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Certification Body */}
          <div className="py-5 space-y-4">
            <div className="text-xs uppercase tracking-[0.1em] text-[#525866] dark:text-[#B4BCC8]">
              {meta.recipientLead}
            </div>

            <div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                {data.organization}
              </div>
              <div className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mt-0.5">
                Operating Group: {data.groupBrand} ·{' '}
                <span className="font-mono text-[#121417] dark:text-[#F7F7F4]">{data.website}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed">
              <div>
                <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">Dubai Head Office: </span>
                {data.dubaiAddress}
              </div>
              <div>
                <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">India Branch Office: </span>
                {data.indiaAddress}
                <span aria-hidden="true"> · </span>
                <span className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  GSTIN: {data.gstin}
                </span>
              </div>
            </div>

            <div className="p-4 bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2E3440] rounded-md">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#525866] dark:text-[#B4BCC8] mb-1.5">
                {meta.scopeHeading}
              </div>
              <p className="text-xs sm:text-sm text-[#121417] dark:text-[#F7F7F4] leading-relaxed">
                {data.scope}
              </p>
            </div>
          </div>
        </div>

        {/* Registration Metadata & Signatory Footer */}
        <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] grid grid-cols-1 sm:grid-cols-3 gap-4 items-end text-xs">
          <div>
            <div className="text-[#525866] dark:text-[#B4BCC8] mb-0.5">{meta.refLabel}</div>
            <div className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums">
              {data.certificateNumber}
            </div>
          </div>

          <div>
            <div className="text-[#525866] dark:text-[#B4BCC8] mb-0.5">{meta.dateLabel}</div>
            <div className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums">
              {data.issueDate} – {data.validUntil}
            </div>
          </div>

          <div className="sm:text-right">
            <div className="font-display font-semibold text-[#121417] dark:text-[#F7F7F4]">
              {data.signatoryName}
            </div>
            <div className="text-[#525866] dark:text-[#CBD1DB]">{data.signatoryTitle}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function IsoCertificateSection({ onOpenCertificate }: IsoCertificateSectionProps) {
  const [activeCategory, setActiveCategory] = useState<CertificateCategoryFilter>('all');
  const [hoveredKind, setHoveredKind] = useState<EnterpriseCertificateKind | null>(null);
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const getTabLabel = (id: CertificateCategoryFilter): string => {
    switch (id) {
      case 'all':
        return t.certificates.filterAll;
      case 'appreciation':
        return t.certificates.filterAppreciation;
      case 'award':
        return t.certificates.filterAwards;
      case 'compliance':
        return t.certificates.filterCompliance;
    }
  };

  const visibleKinds = useMemo(() => {
    if (activeCategory === 'all') return ORDERED_CERTIFICATE_KINDS;
    return ORDERED_CERTIFICATE_KINDS.filter(
      (kind) => CERTIFICATE_REGISTRY[kind].category === activeCategory,
    );
  }, [activeCategory]);

  const marqueeKinds = useMemo(() => {
    if (visibleKinds.length >= 6) return visibleKinds;
    const repeated: EnterpriseCertificateKind[] = [];
    while (repeated.length < 6) {
      repeated.push(...visibleKinds);
    }
    return repeated;
  }, [visibleKinds]);

  return (
    <section
      id="iso-certificate"
      className="py-7 sm:py-9 bg-[#F7F7F4] dark:bg-[#0B0D10] border-b border-[#E3E2DC] dark:border-[#2A2E35]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 space-y-6">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <p className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide">
                {t.certificates.kicker}
              </p>
              <ReadingTimeBadge
                sectionId="iso-certificate"
                seedText={`${t.certificates.headline} ${t.certificates.subtext}`}
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance mb-3">
              {t.certificates.headline}
            </h2>
            <p className="text-sm sm:text-base text-[#4B515C] dark:text-[#DCE0E8] leading-relaxed">
              {t.certificates.subtext}
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 shrink-0 print:hidden">
            <div
              role="tablist"
              aria-label="Filter certificates and awards"
              className="inline-flex items-center gap-1 p-1 bg-[#EBEAE4] dark:bg-[#16191D] border border-transparent dark:border-[#2A2E35] rounded-lg overflow-x-auto max-w-full"
            >
              {FILTER_TABS.map((tab) => {
                const active = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`px-3 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'bg-white dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] shadow-xs border-b-2 border-[#9A5B13] dark:border-[#D69E56]'
                        : 'text-[#525866] dark:text-[#C4CBD6] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {getTabLabel(tab.id)}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525866] dark:text-[#CBD1DB]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>ISO 9001:2015</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>3 Appreciation Citations</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                <span>3 Industry Awards</span>
              </span>
            </div>
          </div>
        </div>

        {/* Continuous Moving Certifications Showcase Track (No Photos — Pure Credential Cards) */}
        <div
          dir="ltr"
          className="relative overflow-hidden rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#121417] dark:bg-[#101317] py-5 print:hidden group"
          aria-label="Continuous certification credentials ticker"
        >
          <div className="flex w-max animate-luxury-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-stretch gap-4 px-2 shrink-0">
                {marqueeKinds.map((kind, marqueeIdx) => {
                  const meta = CERTIFICATE_REGISTRY[kind];
                  const Icon = getBadgeIcon(meta.badgeType);
                  return (
                    <button
                      key={`${dup}-${kind}-${marqueeIdx}`}
                      type="button"
                      onClick={() => onOpenCertificate(kind)}
                      className="dark-keep-bg w-[280px] sm:w-[300px] text-left bg-[#181C22] hover:bg-[#1F242C] border border-[#D69E56]/40 hover:border-[#F2B766] rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors duration-200 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B766]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.12em] text-[#F2B766]">
                          <span className="w-6 h-6 rounded-full overflow-hidden bg-black border border-[#D69E56]/75 shrink-0">
                            <img
                              src={MAHI_LOGO_SRC}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover scale-110"
                            />
                          </span>
                          <span>{meta.sealHeader}</span>
                        </span>
                        <Icon className="w-4 h-4 text-[#F2B766] shrink-0" aria-hidden="true" />
                      </div>

                      <div>
                        <div className="font-display text-sm font-bold text-white leading-snug">
                          {meta.data.documentTitle}
                        </div>
                        <div className="text-[11px] text-[#C4CBD6] mt-0.5 truncate">
                          {meta.data.standard} · {meta.data.groupBrand}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="text-[#E2E5EA] tabular-nums truncate">
                          {meta.data.certificateNumber}
                        </span>
                        <span className="text-[#F2B766] font-semibold shrink-0">
                          {meta.data.validUntil}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Enterprise Document Gallery Grid with Hover Validation & Expiry Preview */}
        <div
          aria-label={t.certificates.galleryTitle}
          className="space-y-4 print:hidden"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4]">
                {t.certificates.galleryTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#525866] dark:text-[#CBD1DB] mt-0.5">
                {t.certificates.gallerySubtitle}
              </p>
            </div>
            <div className="text-xs font-mono font-medium text-[#9A5B13] dark:text-[#F2B766] tabular-nums shrink-0">
              {visibleKinds.length} / {ORDERED_CERTIFICATE_KINDS.length}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 overflow-visible">
            {visibleKinds.map((kind, idx) => {
              const meta = CERTIFICATE_REGISTRY[kind];
              const Icon = getBadgeIcon(meta.badgeType);
              const isPreviewOpen = hoveredKind === kind;

              const smAlignClass = idx % 2 === 1 ? 'sm:end-0 sm:start-auto' : 'sm:start-0';
              const lgAlignClass =
                idx % 4 === 0
                  ? 'lg:start-0 lg:end-auto lg:translate-x-0'
                  : idx % 4 === 3
                    ? 'lg:end-0 lg:start-auto lg:translate-x-0'
                    : 'lg:start-1/2 lg:end-auto lg:-translate-x-1/2 rtl:lg:translate-x-1/2';

              return (
                <div
                  key={kind}
                  onMouseEnter={() => setHoveredKind(kind)}
                  onMouseLeave={() => setHoveredKind((curr) => (curr === kind ? null : curr))}
                  className="relative"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCertificate(kind)}
                    onFocus={() => setHoveredKind(kind)}
                    onBlur={() => setHoveredKind((curr) => (curr === kind ? null : curr))}
                    aria-describedby={`gallery-preview-${kind}`}
                    className={`w-full h-full text-start bg-white dark:bg-[#16191D] border rounded-lg p-4 flex flex-col justify-between gap-3 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isPreviewOpen
                        ? 'border-[#9A5B13] dark:border-[#D69E56] shadow-md -translate-y-0.5'
                        : 'border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-7 h-7 rounded-full overflow-hidden bg-black border border-[#9A5B13]/60 dark:border-[#D69E56] shrink-0">
                            <img
                              src={MAHI_LOGO_SRC}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover scale-110"
                            />
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] truncate">
                            {meta.sealHeader}
                          </span>
                        </div>
                        <Icon
                          className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                          aria-hidden="true"
                        />
                      </div>

                      <div>
                        <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                          {meta.data.documentTitle}
                        </div>
                        <div className="text-xs text-[#525866] dark:text-[#CBD1DB] mt-0.5 truncate">
                          {meta.data.standard} · {meta.data.organization}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#2A2E35] space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#525866] dark:text-[#A8AFB9]">{meta.refLabel}</span>
                        <span className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums truncate">
                          {meta.data.certificateNumber}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#525866] dark:text-[#A8AFB9] inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                          <span>{t.certificates.validUntilLabel}</span>
                        </span>
                        <span className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums truncate">
                          {meta.data.validUntil}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Hover / Focus Credential Validation & Expiry Preview Popup */}
                  <AnimatePresence>
                    {isPreviewOpen && (
                      <motion.div
                        id={`gallery-preview-${kind}`}
                        role="tooltip"
                        initial={
                          prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }
                        }
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.16,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`pointer-events-none absolute bottom-full mb-2.5 z-40 w-full sm:w-[320px] max-w-[calc(100vw-2rem)] rounded-lg bg-white dark:bg-[#1B1F26] border border-[#9A5B13]/65 dark:border-[#D69E56]/70 shadow-2xl p-4 space-y-3 ${smAlignClass} ${lgAlignClass}`}
                      >
                        <div className="flex items-start justify-between gap-2.5 pb-2.5 border-b border-[#EBEAE4] dark:border-[#2E343D]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-full overflow-hidden bg-black border border-[#9A5B13] dark:border-[#F2B766] shrink-0">
                              <img
                                src={MAHI_LOGO_SRC}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover scale-110"
                              />
                            </span>
                            <div className="min-w-0">
                              <div className="font-display text-xs font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
                                {meta.data.documentTitle}
                              </div>
                              <div className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766] truncate">
                                {meta.data.standard} · {meta.data.groupBrand}
                              </div>
                            </div>
                          </div>
                          <Icon
                            className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        </div>

                        <dl className="grid grid-cols-2 gap-2.5 p-2.5 rounded-md bg-[#FAF7F0] dark:bg-[#121519] border border-[#E3E2DC] dark:border-[#2A2E35] text-[11px]">
                          <div>
                            <dt className="text-[#525866] dark:text-[#A8AFB9]">
                              {t.certificates.issuedLabel}
                            </dt>
                            <dd className="font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5">
                              {meta.data.issueDate}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#525866] dark:text-[#A8AFB9]">
                              {t.certificates.validUntilLabel}
                            </dt>
                            <dd className="font-mono font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums mt-0.5">
                              {meta.data.validUntil}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#525866] dark:text-[#A8AFB9]">{meta.refLabel}</dt>
                            <dd className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5 truncate">
                              {meta.data.certificateNumber}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#525866] dark:text-[#A8AFB9]">GSTIN</dt>
                            <dd className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums mt-0.5">
                              {meta.data.gstin}
                            </dd>
                          </div>
                        </dl>

                        <p className="text-[11px] text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed line-clamp-3">
                          {meta.data.scope}
                        </p>

                        <div className="pt-2 border-t border-[#EBEAE4] dark:border-[#2E343D] flex items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#1E6B43] dark:text-[#5BD68D]">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.certificates.statusActiveLabel}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#121417] dark:text-[#F7F7F4] shrink-0">
                            <Eye className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                            <span>{t.certificates.clickToInspectHint}</span>
                          </span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function IsoCertificateModal({ certificateKind, onClose }: IsoCertificateModalProps) {
  if (!certificateKind) return null;

  const { data } = CERTIFICATE_REGISTRY[certificateKind];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="iso-modal-title"
      className="print-modal-root fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] sticky top-0 bg-white dark:bg-[#16191D] z-10 print:hidden">
          <div id="iso-modal-title" className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
            {data.organization} · {data.documentTitle} ({data.certificateNumber})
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
              onClick={onClose}
              aria-label="Close certificate modal"
              className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#F7F7F4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <CertificateDocumentFrame kind={certificateKind} />
        </div>
      </div>
    </div>
  );
}
