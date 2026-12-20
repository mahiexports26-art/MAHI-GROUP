import { ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { DivisionId } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface PartnerLogosMarqueeProps {
  onSelectPartnerDivision?: (division: DivisionId) => void;
}

interface PartnerLogoItem {
  id: string;
  name: string;
  sector: string;
  division: DivisionId;
  mark: ReactNode;
}

const PARTNER_LOGOS: PartnerLogoItem[] = [
  {
    id: 'najmat-group',
    name: 'Najmat Group LLC',
    sector: 'Dubai · GCC Head Office',
    division: 'exports',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="22" height="22" rx="4" stroke="currentColor" strokeWidth="1.6" />
        <path d="M14 7L19 14L14 21L9 14L14 7Z" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="14" cy="14" r="1.7" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'vardhan-buildcon',
    name: 'Vardhan Buildcon Ltd.',
    sector: 'Infrastructure & MEP',
    division: 'manpower',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <path d="M5 22V8L14 4L23 8V22" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 22V12H18V22" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3 22H25" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: 'al-rawabi',
    name: 'Al Rawabi Fresh Foods',
    sector: 'Dubai · Cold-Chain Trade',
    division: 'exports',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8.5 15.5C11 10 17 10 19.5 15.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M14 7V21" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    id: 'crescent-capital',
    name: 'Crescent Capital Partners',
    sector: 'Commercial Real Estate',
    division: 'real-estate',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <path
          d="M18.5 6.8A8.5 8.5 0 1 0 21 19.5A6.8 6.8 0 0 1 18.5 6.8Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <rect x="17" y="10" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'kestrel-mobility',
    name: 'Kestrel Mobility Group',
    sector: 'Executive Fleet & CBU',
    division: 'premium-cars',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <polygon points="14,3 24,9 24,19 14,25 4,19 4,9" stroke="currentColor" strokeWidth="1.6" />
        <path d="M9 17L14 10L19 17" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: 'surya-biopharma',
    name: 'Surya BioPharma Pvt. Ltd.',
    sector: 'Plant HVAC & Engineering',
    division: 'manpower',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="4.2" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M14 3V7M14 21V25M3 14H7M21 14H25M6.3 6.3L9.1 9.1M18.9 18.9L21.7 21.7M21.7 6.3L18.9 9.1M9.1 18.9L6.3 21.7"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    ),
  },
  {
    id: 'gulf-harvest',
    name: 'Gulf Harvest Supermarkets',
    sector: 'Doha · Produce Retail',
    division: 'exports',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <rect x="4" y="6" width="9" height="16" stroke="currentColor" strokeWidth="1.6" />
        <rect x="15" y="10" width="9" height="12" stroke="currentColor" strokeWidth="1.6" />
        <path d="M15 6H24" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: 'vayu-infra',
    name: 'Vayu Infra Holdings',
    sector: 'Luxury Fleet & Realty',
    division: 'premium-cars',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <path d="M4 8L14 22L24 8" stroke="currentColor" strokeWidth="1.7" />
        <path d="M9.5 8L14 14.5L18.5 8" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'meridian-finserve',
    name: 'Meridian FinServe Group',
    sector: 'Grade-A Corporate Offices',
    division: 'real-estate',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <path d="M4 22V7L10 14L14 9L18 14L24 7V22" stroke="currentColor" strokeWidth="1.6" />
        <path d="M3 22H25" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    id: 'deira-holdings',
    name: 'Deira Commercial Holdings',
    sector: 'UAE · Industrial Logistics',
    division: 'real-estate',
    mark: (
      <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="20" height="20" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4 14H24M14 4V24" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
  },
];

export function PartnerLogosMarquee({ onSelectPartnerDivision }: PartnerLogosMarqueeProps) {
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();

  const renderLogoCard = (partner: PartnerLogoItem, keyPrefix: string) => (
    <button
      key={`${keyPrefix}-${partner.id}`}
      type="button"
      onClick={() => onSelectPartnerDivision?.(partner.division)}
      className="group/logo shrink-0 flex items-center gap-3 px-4 py-3 rounded-lg bg-[#FAF9F5] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13]/65 dark:hover:border-[#D69E56]/70 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] text-start"
    >
      <span className="w-9 h-9 rounded-md bg-white dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#343942] flex items-center justify-center text-[#9A5B13] dark:text-[#F2B766] group-hover/logo:scale-105 transition-transform duration-200 shrink-0">
        {partner.mark}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-xs sm:text-[13px] font-bold text-[#121417] dark:text-[#F7F7F4] group-hover/logo:text-[#9A5B13] dark:group-hover/logo:text-[#F2B766] transition-colors whitespace-nowrap">
          {partner.name}
        </span>
        <span className="block text-[11px] text-[#525866] dark:text-[#A8AFB9] whitespace-nowrap mt-0.5">
          {partner.sector}
        </span>
      </span>
    </button>
  );

  return (
    <section
      aria-label={t.partnerLogos.kicker}
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative z-10 py-8 sm:py-10 bg-white dark:bg-[#111418] border-b border-[#E3E2DC] dark:border-[#2A2E35] transition-colors duration-200"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#D69E56]">
            {t.partnerLogos.kicker}
          </p>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] mt-0.5 text-balance">
            {t.partnerLogos.heading}
          </h2>
        </div>

        {!prefersReducedMotion && (
          <span className="text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] shrink-0 print:hidden">
            {t.partnerLogos.hoverPauseHint}
          </span>
        )}
      </div>

      {prefersReducedMotion ? (
        <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {PARTNER_LOGOS.map((partner) => renderLogoCard(partner, 'static'))}
        </div>
      ) : (
        <div dir="ltr" className="relative overflow-hidden group select-none">
          {/* Edge Fade Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-white dark:from-[#111418] to-transparent z-10 print:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-white dark:from-[#111418] to-transparent z-10 print:hidden"
          />

          <div className="flex w-max animate-partner-marquee group-hover:[animation-play-state:paused]">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                className={
                  dup === 0
                    ? 'flex items-center gap-4 shrink-0 pe-4 print:flex-wrap print:gap-2 print:pe-0 print:shrink'
                    : 'flex items-center gap-4 shrink-0 pe-4 print:hidden'
                }
              >
                {PARTNER_LOGOS.map((partner) => renderLogoCard(partner, `track-${dup}`))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
