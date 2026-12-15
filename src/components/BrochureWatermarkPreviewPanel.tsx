import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileCode2,
  Layers,
  Maximize2,
  Minimize2,
  Stamp,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  DIRECTOR_CONTACT,
  DIVISIONS,
  DUBAI_OFFICE_CONTACT,
  ISO_CERTIFICATE_DATA,
  MAHI_EXPORTS_ISO_CERTIFICATE_DATA,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_CONTACT,
  TRACK_RECORD_SUMMARY_STATS,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import type { BrochureWatermarkStyle } from '../utils/brochurePdf';
import type { BrochureWatermarkCopy } from './brochureWatermarkCopy';
import { ResilientImage } from './ResilientImage';

interface BrochureWatermarkPreviewPanelProps {
  isWatermarkActive: boolean;
  watermarkName: string;
  watermarkStyle: BrochureWatermarkStyle;
  activeFilename: string;
  previewPdfUrl: string | null;
  generatingPreviewPdf: boolean;
  downloadingPdf: boolean;
  onDownloadPdf: () => void;
  copy: BrochureWatermarkCopy;
}

type PreviewViewMode = 'sheets' | 'compiled';
type PdfPageNumber = 1 | 2 | 3;

function SheetWatermarkOverlay({
  isWatermarkActive,
  watermarkName,
  watermarkStyle,
  isZoomed,
  prefersReducedMotion,
}: {
  isWatermarkActive: boolean;
  watermarkName: string;
  watermarkStyle: BrochureWatermarkStyle;
  isZoomed: boolean;
  prefersReducedMotion: boolean;
}) {
  const upperName = watermarkName.toUpperCase();
  const stampKey = isWatermarkActive && watermarkName ? `${watermarkStyle}::${upperName}` : 'none';

  return (
    <AnimatePresence initial={false}>
      {isWatermarkActive && watermarkName && (
        <motion.div
          key={stampKey}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.12 }
              : {
                  opacity: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
                  scale: { type: 'spring', stiffness: 320, damping: 28, mass: 0.7 },
                }
          }
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 z-20 overflow-hidden"
        >
          {/* Diagonal / Tiled Translucent Body Watermark matching brochurePdf.ts */}
          {watermarkStyle === 'tiled' ? (
            <div className="w-full h-full grid grid-cols-2 grid-rows-3 place-items-center px-2 py-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="text-center -rotate-[33deg] opacity-[0.14] px-1 max-w-full"
                >
                  <div
                    className={`font-bold tracking-[0.12em] text-[#9A5B13] uppercase whitespace-nowrap ${
                      isZoomed ? 'text-[7px]' : 'text-[4.5px] sm:text-[5px]'
                    }`}
                  >
                    CONFIDENTIAL · PREPARED FOR
                  </div>
                  <div
                    className={`font-extrabold tracking-tight text-[#121417] uppercase truncate ${
                      isZoomed
                        ? 'text-[13px] max-w-[190px]'
                        : 'text-[8px] sm:text-[9px] max-w-[115px]'
                    }`}
                  >
                    {upperName}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="relative w-full h-full">
              {/* Top-left subtle echo */}
              <div
                className={`absolute top-[22%] left-[8%] -rotate-[34deg] opacity-[0.11] font-extrabold text-[#121417] uppercase whitespace-nowrap max-w-[55%] truncate ${
                  isZoomed ? 'text-[12px]' : 'text-[7px] sm:text-[8px]'
                }`}
              >
                {upperName}
              </div>

              {/* Centerpiece primary diagonal stamp */}
              <div className="absolute inset-0 flex items-center justify-center px-3">
                <div className="text-center -rotate-[34deg] opacity-[0.16] max-w-[92%]">
                  <div
                    className={`font-bold tracking-[0.14em] text-[#9A5B13] uppercase mb-0.5 whitespace-nowrap ${
                      isZoomed ? 'text-[9px]' : 'text-[5px] sm:text-[6px]'
                    }`}
                  >
                    CONFIDENTIAL · PREPARED EXCLUSIVELY FOR
                  </div>
                  <div
                    className={`font-extrabold tracking-tight text-[#121417] uppercase break-words leading-tight ${
                      isZoomed
                        ? watermarkName.length > 26
                          ? 'text-lg sm:text-xl'
                          : 'text-2xl sm:text-[26px]'
                        : watermarkName.length > 26
                          ? 'text-[10px] sm:text-xs'
                          : 'text-xs sm:text-sm'
                    }`}
                  >
                    {upperName}
                  </div>
                </div>
              </div>

              {/* Bottom-right subtle echo */}
              <div
                className={`absolute bottom-[20%] right-[8%] -rotate-[34deg] opacity-[0.11] font-extrabold text-[#121417] uppercase whitespace-nowrap max-w-[55%] truncate ${
                  isZoomed ? 'text-[12px]' : 'text-[7px] sm:text-[8px]'
                }`}
              >
                {upperName}
              </div>
            </div>
          )}

          {/* Footer Attribution Ribbon immediately above footer rule */}
          <div
            className={`pointer-events-none select-none absolute inset-x-3 z-20 text-center font-bold tracking-[0.04em] text-[#9A5B13] uppercase truncate ${
              isZoomed ? 'bottom-[26px] text-[7.5px]' : 'bottom-[15px] text-[4.5px] sm:text-[5px]'
            }`}
          >
            PREPARED EXCLUSIVELY FOR: {upperName}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SheetHeader({
  title,
  subtitle,
  pageNum,
  isZoomed,
}: {
  title: string;
  subtitle: string;
  pageNum: PdfPageNumber;
  isZoomed: boolean;
}) {
  return (
    <div className="bg-[#121417] border-b-2 border-[#9A5B13] px-3 py-2 text-white shrink-0">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-bold text-[#D69E56] tracking-wide truncate ${
            isZoomed ? 'text-[8px]' : 'text-[5px]'
          }`}
        >
          MAHI GROUP · MAHI ENTERPRISES · {WEBSITE_DOMAIN.toUpperCase()}
        </span>
        <span
          className={`font-bold text-[#D69E56] whitespace-nowrap ${
            isZoomed ? 'text-[8px]' : 'text-[5px]'
          }`}
        >
          PAGE 0{pageNum} / 03
        </span>
      </div>
      <div
        className={`font-bold text-white leading-tight truncate mt-0.5 ${
          isZoomed ? 'text-sm' : 'text-[8.5px] sm:text-[9px]'
        }`}
      >
        {title}
      </div>
      <div
        className={`text-[#C7CCD4] truncate ${
          isZoomed ? 'text-[8px] mt-0.5' : 'text-[4.8px]'
        }`}
      >
        {subtitle}
      </div>
    </div>
  );
}

function SheetFooter({ isZoomed }: { isZoomed: boolean }) {
  return (
    <div
      className={`mt-auto border-t border-[#E3E2DC] px-3 py-1.5 flex items-center justify-between gap-2 text-[#525866] bg-white shrink-0 ${
        isZoomed ? 'text-[7.5px]' : 'text-[4.5px]'
      }`}
    >
      <span className="truncate">
        Mahi Group · {WEBSITE_DOMAIN} · GSTIN: {OFFICE_LOCATION.gstNumber}
      </span>
      <span dir="ltr" className="truncate">
        {DIRECTOR_CONTACT.phoneDisplay}
      </span>
    </div>
  );
}

function PdfPageCoverSheet({ isZoomed }: { isZoomed: boolean }) {
  return (
    <div className="flex flex-col h-full bg-white text-[#121417]">
      <SheetHeader
        title="Mahi Group Corporate Brochure 2026"
        subtitle="Manpower Solutions · Bangalore Real Estate · Premium Cars · Global Exports"
        pageNum={1}
        isZoomed={isZoomed}
      />

      <div className={`flex-1 flex flex-col justify-between ${isZoomed ? 'p-3.5 gap-2.5' : 'p-2.5 gap-1.5'}`}>
        {/* Main Cover Banner Image */}
        <div className="w-full aspect-[16/6.2] rounded-[2px] overflow-hidden border border-[#D9D8D0] bg-[#EBEAE4]">
          <ResilientImage
            src="/src/assets/images/moving_realestate_commercial_skyline_1795887546316.jpg"
            alt="PDF Cover Banner"
            division="real-estate"
            fallbackLabel="Mahi Group Cover"
            className="w-full h-full object-cover"
          />
        </div>

        {/* 3-Image Operations Strip */}
        <div className="grid grid-cols-3 gap-1.5">
          {[
            {
              src: '/src/assets/images/moving_cars_expressway_convoy_1795887545980.jpg',
              caption: 'Premium Cars',
              div: 'premium-cars' as const,
            },
            {
              src: '/src/assets/images/moving_realestate_luxury_villas_1795887547131.jpg',
              caption: 'Real Estate',
              div: 'real-estate' as const,
            },
            {
              src: '/src/assets/images/moving_export_delivery_trucks_1795887547280.jpg',
              caption: 'Cold-Chain Exports',
              div: 'exports' as const,
            },
          ].map((item) => (
            <div key={item.caption} className="space-y-0.5">
              <div className="aspect-[16/9] rounded-[2px] overflow-hidden border border-[#D9D8D0] bg-[#EBEAE4]">
                <ResilientImage
                  src={item.src}
                  alt={item.caption}
                  division={item.div}
                  fallbackLabel={item.caption}
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                className={`font-bold text-[#121417] truncate ${
                  isZoomed ? 'text-[7.5px]' : 'text-[4.5px]'
                }`}
              >
                {item.caption}
              </div>
            </div>
          ))}
        </div>

        {/* Corporate Profile Card */}
        <div
          className={`bg-[#F7F7F4] border border-[#E3E2DC] rounded-[3px] ${
            isZoomed ? 'p-2.5 space-y-1' : 'p-1.5 space-y-0.5'
          }`}
        >
          <div
            className={`font-bold text-[#9A5B13] uppercase ${
              isZoomed ? 'text-[8px]' : 'text-[4.8px]'
            }`}
          >
            CORPORATE PROFILE &amp; BUSINESS DETAILS
          </div>
          <div
            className={`font-bold text-[#121417] ${
              isZoomed ? 'text-[10.5px]' : 'text-[6.5px]'
            }`}
          >
            Unified Execution Across India &amp; Dubai (UAE)
          </div>
          <p
            className={`text-[#4B515C] leading-snug line-clamp-3 ${
              isZoomed ? 'text-[8px]' : 'text-[4.6px]'
            }`}
          >
            Operating through Mahi Enterprises (India, GSTIN {OFFICE_LOCATION.gstNumber}) and{' '}
            {DUBAI_OFFICE_CONTACT.company} (Deira, Dubai), delivering ISO 9001:2015 manpower,
            BIAPPA/RERA lands, luxury fleet cars, and global cold-chain air cargo.
          </p>
        </div>

        {/* 4-Column Verified Operational Scale */}
        <div className="grid grid-cols-4 gap-1">
          {TRACK_RECORD_SUMMARY_STATS.map((stat) => (
            <div
              key={stat.id}
              className={`bg-white border border-[#D9D8D0] rounded-[2px] ${
                isZoomed ? 'p-1.5' : 'p-1'
              }`}
            >
              <div
                className={`font-bold text-[#121417] tabular-nums ${
                  isZoomed ? 'text-[11px]' : 'text-[6.5px]'
                }`}
              >
                {stat.target.toLocaleString('en-US')}
                {stat.suffix ?? ''}
              </div>
              <div
                className={`font-bold text-[#9A5B13] truncate ${
                  isZoomed ? 'text-[7px]' : 'text-[4.2px]'
                }`}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Registration Footer Strip */}
        <div
          className={`bg-[#121417] text-white rounded-[2px] grid grid-cols-2 gap-2 ${
            isZoomed ? 'px-2.5 py-2 text-[7.5px]' : 'px-2 py-1 text-[4.5px]'
          }`}
        >
          <div className="truncate">
            <span className="text-[#D69E56] font-bold block">INDIA OFFICE · BANGALORE</span>
            <span className="text-[#E5E7EB]">GSTIN: {OFFICE_LOCATION.gstNumber}</span>
          </div>
          <div className="truncate">
            <span className="text-[#D69E56] font-bold block">DUBAI OFFICE · NAJMAT GROUP LLC</span>
            <span className="text-[#E5E7EB]">{DUBAI_OFFICE_CONTACT.cityCountry}</span>
          </div>
        </div>
      </div>

      <SheetFooter isZoomed={isZoomed} />
    </div>
  );
}

function PdfPageInteriorDivisionsSheet({ isZoomed }: { isZoomed: boolean }) {
  return (
    <div className="flex flex-col h-full bg-white text-[#121417]">
      <SheetHeader
        title="Operating Divisions & Global Export Corridor"
        subtitle="Visual Division Portfolio & India – Dubai – London Logistics Network"
        pageNum={2}
        isZoomed={isZoomed}
      />

      <div className={`flex-1 flex flex-col justify-between ${isZoomed ? 'p-3.5 gap-2' : 'p-2.5 gap-1.5'}`}>
        <div className="space-y-1.5">
          {DIVISIONS.map((div) => (
            <div
              key={div.id}
              className="flex items-stretch gap-2 bg-white border border-[#E3E2DC] rounded-[2px] p-1"
            >
              <div className="w-[24%] aspect-[16/10] rounded-[2px] overflow-hidden border border-[#D9D8D0] bg-[#EBEAE4] shrink-0">
                <ResilientImage
                  src={div.image}
                  alt={div.name}
                  division={div.id}
                  fallbackLabel={div.shortName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <div
                  className={`font-bold text-[#9A5B13] uppercase truncate ${
                    isZoomed ? 'text-[7.5px]' : 'text-[4.5px]'
                  }`}
                >
                  {div.index}. {div.name}
                </div>
                <div
                  className={`font-bold text-[#121417] truncate ${
                    isZoomed ? 'text-[9px]' : 'text-[5.5px]'
                  }`}
                >
                  {div.headline}
                </div>
                <div
                  className={`text-[#4B515C] line-clamp-1 ${
                    isZoomed ? 'text-[7.5px]' : 'text-[4.3px]'
                  }`}
                >
                  {div.summary}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Export Corridor Map Block */}
        <div className="space-y-1">
          <div
            className={`font-bold text-[#121417] truncate ${
              isZoomed ? 'text-[9px]' : 'text-[5.5px]'
            }`}
          >
            Global Operations Corridor: India · Dubai (DXB) · London (LHR)
          </div>
          <div className="w-full aspect-[16/7.6] rounded-[2px] overflow-hidden border border-[#D9D8D0] bg-[#EBEAE4]">
            <ResilientImage
              src="/src/assets/images/export_corridor_map_india_1795888091105.jpg"
              alt="India Dubai London Export Corridor Map"
              division="exports"
              fallbackLabel="Corridor Map"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      <SheetFooter isZoomed={isZoomed} />
    </div>
  );
}

function PdfPageInteriorContactsSheet({ isZoomed }: { isZoomed: boolean }) {
  const miniDirectory = [
    { name: DIRECTOR_CONTACT.name, role: 'Managing Director · Group Desk', phone: DIRECTOR_CONTACT.phoneDisplay },
    { name: DUBAI_OFFICE_CONTACT.contactName, role: 'Director · GCC Operations', phone: DUBAI_OFFICE_CONTACT.phoneDisplay },
    { name: PREMIUM_CARS_CONTACT.name, role: 'Head · Premium Cars & Fleet', phone: PREMIUM_CARS_CONTACT.phoneDisplay },
    { name: REAL_ESTATE_CONTACT.name, role: 'Head · Real Estate Advisory', phone: REAL_ESTATE_CONTACT.phoneDisplay ?? DIRECTOR_CONTACT.phoneDisplay },
  ];

  return (
    <div className="flex flex-col h-full bg-white text-[#121417]">
      <SheetHeader
        title="Leadership Directory, Contact Details & Certifications"
        subtitle="Direct Division Heads, India & Dubai Head Offices, and Compliance Records"
        pageNum={3}
        isZoomed={isZoomed}
      />

      <div className={`flex-1 flex flex-col justify-between ${isZoomed ? 'p-3.5 gap-2' : 'p-2.5 gap-1.5'}`}>
        <div>
          <div
            className={`font-bold text-[#9A5B13] uppercase mb-1 ${
              isZoomed ? 'text-[8px]' : 'text-[4.8px]'
            }`}
          >
            EXECUTIVE &amp; DIVISION LEADERSHIP DIRECTORY
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {miniDirectory.map((entry) => (
              <div
                key={entry.name}
                className={`bg-[#FCFBF8] border border-[#D9D8D0] rounded-[2px] ${
                  isZoomed ? 'p-2' : 'p-1'
                }`}
              >
                <div
                  className={`font-bold text-[#121417] truncate ${
                    isZoomed ? 'text-[9px]' : 'text-[5.5px]'
                  }`}
                >
                  {entry.name}
                </div>
                <div
                  className={`font-semibold text-[#9A5B13] truncate ${
                    isZoomed ? 'text-[7.2px]' : 'text-[4.4px]'
                  }`}
                >
                  {entry.role}
                </div>
                <div
                  dir="ltr"
                  className={`font-mono text-[#4B515C] truncate ${
                    isZoomed ? 'text-[7px] mt-0.5' : 'text-[4.2px]'
                  }`}
                >
                  {entry.phone}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Offices Dark Block */}
        <div
          className={`bg-[#121417] text-white rounded-[2px] grid grid-cols-2 gap-2 ${
            isZoomed ? 'p-2.5 text-[7.5px]' : 'p-1.5 text-[4.5px]'
          }`}
        >
          <div className="truncate space-y-0.5">
            <div className="font-bold text-[#D69E56]">India Branch · Mahi Enterprises</div>
            <div className="text-[#E5E7EB] truncate">{OFFICE_LOCATION.line1}</div>
            <div className="text-[#E5E7EB]">GSTIN: {OFFICE_LOCATION.gstNumber}</div>
          </div>
          <div className="truncate space-y-0.5">
            <div className="font-bold text-[#D69E56]">Dubai Head Office · Najmat Group</div>
            <div className="text-[#E5E7EB] truncate">{DUBAI_OFFICE_CONTACT.addressLine}</div>
            <div className="text-[#E5E7EB]">{DUBAI_OFFICE_CONTACT.cityCountry}</div>
          </div>
        </div>

        {/* ISO & Compliance Cards */}
        <div className="space-y-1">
          <div
            className={`font-bold text-[#9A5B13] uppercase ${
              isZoomed ? 'text-[8px]' : 'text-[4.8px]'
            }`}
          >
            ISO CERTIFICATIONS &amp; ACCREDITATIONS
          </div>
          {[
            `ISO 9001:2015 Quality Management (${ISO_CERTIFICATE_DATA.certificateNumber})`,
            `Mahi Exports Cold-Chain ISO 9001:2015 (${MAHI_EXPORTS_ISO_CERTIFICATE_DATA.certificateNumber})`,
            'BIAPPA, RERA & 180-Point Automotive Trade Compliance',
          ].map((title) => (
            <div
              key={title}
              className={`bg-[#F7F7F4] border border-[#E3E2DC] rounded-[2px] font-bold text-[#121417] truncate ${
                isZoomed ? 'px-2.5 py-1.5 text-[8px]' : 'px-1.5 py-1 text-[4.6px]'
              }`}
            >
              {title}
            </div>
          ))}
        </div>
      </div>

      <SheetFooter isZoomed={isZoomed} />
    </div>
  );
}

export function BrochureWatermarkPreviewPanel({
  isWatermarkActive,
  watermarkName,
  watermarkStyle,
  activeFilename,
  previewPdfUrl,
  generatingPreviewPdf,
  downloadingPdf,
  onDownloadPdf,
  copy,
}: BrochureWatermarkPreviewPanelProps) {
  const [viewMode, setViewMode] = useState<PreviewViewMode>('sheets');
  const [zoomedPage, setZoomedPage] = useState<PdfPageNumber | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  // Short settle delay when typing rapidly, instant when clearing or changing pattern
  const [settledWatermark, setSettledWatermark] = useState(() => ({
    active: isWatermarkActive,
    name: watermarkName,
    style: watermarkStyle,
  }));

  useEffect(() => {
    if (!isWatermarkActive || !watermarkName || settledWatermark.style !== watermarkStyle) {
      setSettledWatermark({
        active: isWatermarkActive,
        name: watermarkName,
        style: watermarkStyle,
      });
      return;
    }

    const timer = window.setTimeout(() => {
      setSettledWatermark({
        active: isWatermarkActive,
        name: watermarkName,
        style: watermarkStyle,
      });
    }, 110);

    return () => window.clearTimeout(timer);
  }, [isWatermarkActive, watermarkName, watermarkStyle, settledWatermark.style]);

  const pages: { num: PdfPageNumber; label: string }[] = [
    { num: 1, label: copy.previewCoverLabel },
    { num: 2, label: copy.previewInteriorOneLabel },
    { num: 3, label: copy.previewInteriorTwoLabel },
  ];

  const renderPageContent = (pageNum: PdfPageNumber, isZoomed: boolean) => {
    if (pageNum === 1) return <PdfPageCoverSheet isZoomed={isZoomed} />;
    if (pageNum === 2) return <PdfPageInteriorDivisionsSheet isZoomed={isZoomed} />;
    return <PdfPageInteriorContactsSheet isZoomed={isZoomed} />;
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -10 }}
      animate={{ opacity: 1, height: 'auto', y: 0 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -10 }}
      transition={
        prefersReducedMotion
          ? { duration: 0.14 }
          : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
      }
      className="mb-5 bg-[#FAF9F6] dark:bg-[#111418] border border-[#D9D8D0] dark:border-[#2A2E35] rounded-lg overflow-hidden"
    >
      {/* Preview Panel Header Bar */}
      <div className="px-4 sm:px-5 py-3.5 bg-white dark:bg-[#16191D] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
              <Eye className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>{copy.previewHeaderTitle}</span>
            </span>

            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={`${settledWatermark.active}-${settledWatermark.name}`}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 3, scale: 0.96 }}
                transition={{ duration: prefersReducedMotion ? 0.1 : 0.18 }}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                  settledWatermark.active
                    ? 'bg-[#EDF7F1] dark:bg-[#143020] text-[#126032] dark:text-[#5BD68D] border-[#126032]/25 dark:border-[#5BD68D]/30'
                    : 'bg-[#F7F7F4] dark:bg-[#1E2228] text-[#525866] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#343942]'
                }`}
              >
                {settledWatermark.active ? (
                  <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Stamp className="w-3 h-3 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {settledWatermark.active
                    ? copy.previewStatusWatermarked
                    : copy.previewStatusClean}
                </span>
              </motion.span>
            </AnimatePresence>
          </div>
          <p className="text-xs text-[#525866] dark:text-[#B4BCC8] leading-snug">
            {viewMode === 'compiled' ? copy.previewCompiledHint : copy.previewHeaderSubtitle}
          </p>
        </div>

        {/* View Mode Switcher & Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label={copy.previewHeaderTitle}
            className="inline-flex items-center p-0.5 rounded-md bg-[#FAF9F6] dark:bg-[#101317] border border-[#D9D8D0] dark:border-[#343942]"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'sheets'}
              onClick={() => setViewMode('sheets')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'sheets'
                  ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                  : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.previewModePages}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'compiled'}
              onClick={() => setViewMode('compiled')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'compiled'
                  ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                  : 'text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.previewModePdf}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={downloadingPdf}
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-70 overflow-hidden"
          >
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={downloadingPdf ? 'generating' : activeFilename}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
                transition={{ duration: prefersReducedMotion ? 0.08 : 0.16 }}
              >
                {downloadingPdf ? copy.generatingLabel : activeFilename}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Preview Body */}
      <div className="p-4 sm:p-6">
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'sheets' ? (
            <motion.div
              key={zoomedPage !== null ? `zoom-${zoomedPage}` : 'grid-all'}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: prefersReducedMotion ? 0.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {zoomedPage !== null ? (
                <div className="space-y-3">
                  {/* Zoom Controls Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setZoomedPage(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                      <span>{copy.previewAllPagesBtn}</span>
                    </button>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={zoomedPage === 1}
                        onClick={() =>
                          setZoomedPage((prev) =>
                            prev && prev > 1 ? ((prev - 1) as PdfPageNumber) : 1
                          )
                        }
                        aria-label="Previous PDF page"
                        className="p-1.5 rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] px-2">
                        {pages.find((p) => p.num === zoomedPage)?.label}
                      </span>
                      <button
                        type="button"
                        disabled={zoomedPage === 3}
                        onClick={() =>
                          setZoomedPage((prev) =>
                            prev && prev < 3 ? ((prev + 1) as PdfPageNumber) : 3
                          )
                        }
                        aria-label="Next PDF page"
                        className="p-1.5 rounded-md bg-white dark:bg-[#181C22] border border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Single Enlarged A4 Page Inspector */}
                  <div className="max-w-[540px] mx-auto">
                    <div className="dark-keep-bg relative aspect-[210/297] w-full bg-white rounded-md border border-[#CFCBC0] shadow-md overflow-hidden">
                      {renderPageContent(zoomedPage, true)}
                      <SheetWatermarkOverlay
                        isWatermarkActive={settledWatermark.active}
                        watermarkName={settledWatermark.name}
                        watermarkStyle={settledWatermark.style}
                        isZoomed={true}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                    {pages.map((page) => (
                      <div key={page.num} className="space-y-2">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            {page.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setZoomedPage(page.num)}
                            aria-label={`${page.label} zoom`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:underline cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3" aria-hidden="true" />
                            <span>A4</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setZoomedPage(page.num)}
                          aria-label={`${page.label} - ${copy.previewInspectHint}`}
                          className="dark-keep-bg group relative block w-full text-start aspect-[210/297] bg-white rounded-md border border-[#D9D8D0] hover:border-[#9A5B13] shadow-xs hover:shadow-md transition-all overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          {renderPageContent(page.num, false)}
                          <SheetWatermarkOverlay
                            isWatermarkActive={settledWatermark.active}
                            watermarkName={settledWatermark.name}
                            watermarkStyle={settledWatermark.style}
                            isZoomed={false}
                            prefersReducedMotion={prefersReducedMotion}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="text-center text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                    {copy.previewInspectHint}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="compiled-pdf-view"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: prefersReducedMotion ? 0.1 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-2.5"
            >
              {generatingPreviewPdf || !previewPdfUrl ? (
                <div className="h-[460px] flex flex-col items-center justify-center gap-2 rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] text-xs font-medium text-[#525866] dark:text-[#B4BCC8]">
                  <Stamp className="w-5 h-5 text-[#9A5B13] animate-pulse" aria-hidden="true" />
                  <span>{copy.previewCompiledLoading}</span>
                </div>
              ) : (
                <motion.iframe
                  key={previewPdfUrl}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0.08 : 0.25 }}
                  src={`${previewPdfUrl}#view=FitH`}
                  title={copy.previewHeaderTitle}
                  className="w-full h-[520px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#EBEAE4]"
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

