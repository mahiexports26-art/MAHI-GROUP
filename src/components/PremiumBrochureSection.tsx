import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Download,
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
  ShieldCheck,
} from 'lucide-react';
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
  BROCHURE_FILENAME,
  BROCHURE_STATIC_URL,
  createBrochurePdfBlobUrl,
} from '../utils/brochurePdf';
import {
  getOfflineCacheSnapshot,
  warmEssentialOfflineAssets,
  type OfflineCacheSnapshot,
} from '../utils/offlineCache';
import { useLanguage } from '../i18n/LanguageContext';
import { LazyImage } from '../utils/useLazyImage';
import { ReadingTimeBadge } from './ReadingTimeBadge';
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
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [downloadedRecently, setDownloadedRecently] = useState(false);
  const [cacheSnapshot, setCacheSnapshot] = useState<OfflineCacheSnapshot | null>(null);
  const [savingOffline, setSavingOffline] = useState(false);
  const [cacheProgress, setCacheProgress] = useState<{ done: number; total: number } | null>(null);
  const { t, language } = useLanguage();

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

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    createBrochurePdfBlobUrl()
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setPdfUrl(url);
      })
      .catch(() => {
        if (active) setPdfUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, []);

  const handleTrackDownload = () => {
    setDownloadedRecently(true);
    window.setTimeout(() => setDownloadedRecently(false), 3500);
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
      className="py-7 sm:py-9 bg-[#F7F7F4] border-b border-[#E3E2DC] print:hidden"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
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
            <a
              href={pdfUrl ?? BROCHURE_STATIC_URL}
              download={BROCHURE_FILENAME}
              onClick={handleTrackDownload}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{downloadedRecently ? t.brochure.downloadedBtn : t.brochure.downloadBtn}</span>
            </a>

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

        {/* Brochure Spread Shell */}
        <div className="bg-white border border-[#E3E2DC] rounded-lg overflow-hidden">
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
    </section>
  );
}
