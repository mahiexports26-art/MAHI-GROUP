import { useState } from 'react';
import { ArrowRight, Briefcase, Mail, MapPin, MessageCircle } from 'lucide-react';
import { CAREERS_CONTACT, DivisionId } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  CareerApplicationForm,
  GENERAL_APPLICATION_ROLE,
} from './CareerApplicationForm';
import { ReadingTimeBadge } from './ReadingTimeBadge';

export interface CareerOpening {
  id: string;
  code: string;
  title: string;
  division: DivisionId;
  divisionLabel: string;
  location: string;
  type: string;
  experience: string;
  summary: string;
  highlights: string[];
}

export const CAREER_OPENINGS: CareerOpening[] = [
  {
    id: 'mep-supervisor',
    code: 'MG-JOB-01',
    title: 'Site Electrical & MEP Supervisor',
    division: 'manpower',
    divisionLabel: 'Manpower Solutions',
    location: 'Bangalore, India & Dubai, UAE',
    type: 'Full-Time · On-Site',
    experience: '4–8 Years Experience',
    summary:
      'Lead trade-tested electrical, HVAC, and mechanical installation teams on industrial plant and commercial MEP contracts with ISO 9001:2015 safety compliance.',
    highlights: [
      'Coordinate shift rosters, PPE audits, and toolbox talks across site teams',
      'Review technical schematics and supervise commissioning milestones',
    ],
  },
  {
    id: 'realestate-executive',
    code: 'MG-JOB-02',
    title: 'Bangalore Land & Legal Acquisition Executive',
    division: 'real-estate',
    divisionLabel: 'Real Estate Advisory',
    location: 'North Bangalore, India',
    type: 'Full-Time · Field & Office',
    experience: '3–6 Years Experience',
    summary:
      'Manage NH-44, Aerospace Park, and KIADB commercial land inspections, coordinate BIAPPA/RERA title verification, and support institutional investor site visits.',
    highlights: [
      'Audit A-Khata, EC, and conversion records with legal due diligence counsel',
      'Conduct structured property briefings for corporate buyers and JV partners',
    ],
  },
  {
    id: 'cars-logistics',
    code: 'MG-JOB-03',
    title: 'Luxury Automotive Inspection & Logistics Specialist',
    division: 'premium-cars',
    divisionLabel: 'Premium Cars',
    location: 'Bangalore & Pan-India Fleet',
    type: 'Full-Time · Showroom & Transit',
    experience: '3–7 Years Experience',
    summary:
      'Execute 180-point mechanical diagnostics, CBU customs documentation checks, and enclosed hydraulic carrier dispatches for executive SUVs and luxury saloons.',
    highlights: [
      'Verify OBD telemetry, paint-depth readings, and full service dossiers',
      'Coordinate insured pan-India road and airport cargo transfers',
    ],
  },
  {
    id: 'export-cargo',
    code: 'MG-JOB-04',
    title: 'Cold-Chain Export & Air-Cargo Coordinator',
    division: 'exports',
    divisionLabel: 'Exports & Imports',
    location: 'Kempegowda Air Cargo (BLR) & Dubai Deira',
    type: 'Full-Time · Operations',
    experience: '3–6 Years Experience',
    summary:
      'Oversee 4°C–8°C hydro-cooled fresh produce grading, APEDA phytosanitary documentation, and daily ULD air-freight & reefer sea shipments to Dubai and London.',
    highlights: [
      'Manage airline cargo manifests, customs clearances, and reefer bookings',
      'Coordinate packhouse quality checks and wholesale dry-fruit import schedules',
    ],
  },
];

type CareerFilter = 'all' | DivisionId;

interface CareersSectionProps {
  onApplyForJob: (jobTitle?: string) => void;
}

export function CareersSection({ onApplyForJob }: CareersSectionProps) {
  const [filter, setFilter] = useState<CareerFilter>('all');
  const [selectedRoleTitle, setSelectedRoleTitle] = useState<string>(
    GENERAL_APPLICATION_ROLE
  );
  const [focusSignal, setFocusSignal] = useState(0);
  const { t } = useLanguage();

  const visibleOpenings =
    filter === 'all'
      ? CAREER_OPENINGS
      : CAREER_OPENINGS.filter((job) => job.division === filter);

  const handleSelectRoleAndScroll = (roleTitle?: string) => {
    setSelectedRoleTitle(roleTitle || GENERAL_APPLICATION_ROLE);
    setFocusSignal((prev) => prev + 1);
    const formEl = document.getElementById('careers-apply-form');
    if (formEl) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      formEl.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <section
      id="careers"
      className="py-7 sm:py-9 bg-white dark:bg-[#111317] border-b border-[#E3E2DC] dark:border-[#2A2E35]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Header & General Apply CTA */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9A5B13] dark:text-[#D69E56] tracking-wide">
                <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.careers.kicker}</span>
              </div>
              <ReadingTimeBadge
                sectionId="careers"
                seedText={[
                  t.careers.headline,
                  t.careers.subtext,
                  ...CAREER_OPENINGS.map((j) => `${j.title} ${j.summary} ${j.highlights.join(' ')}`),
                ].join(' ')}
              />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance">
              {t.careers.headline}
            </h2>
            <p className="text-sm sm:text-base text-[#4B515C] dark:text-[#B4BAC5] leading-relaxed mt-2">
              {t.careers.subtext}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="#careers-apply-form"
              onClick={(e) => {
                e.preventDefault();
                handleSelectRoleAndScroll();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#F7F7F4] dark:text-[#121417] dark:hover:bg-[#E5E4DE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
            >
              <span>{t.careers.applyForJobsCta}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={`mailto:${CAREERS_CONTACT.email}?subject=Job%20Application%20%E2%80%94%20Mahi%20Group`}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#F7F7F4] dark:bg-[#1B1F25] border border-[#D9D8D0] dark:border-[#323740] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Mail className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0" aria-hidden="true" />
              <span>{CAREERS_CONTACT.email}</span>
            </a>

            <a
              href={CAREERS_CONTACT.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="dark-keep-bg dark-keep-text inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.teamDirectory.whatsappAction}</span>
            </a>
          </div>
        </div>

        {/* Division Filter Tabs */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter open positions by division"
            className="inline-flex items-center gap-1 p-1 bg-[#EBEAE4] dark:bg-[#1B1F25] rounded-lg overflow-x-auto max-w-full"
          >
            {(
              [
                { id: 'all', label: t.careers.allOpenings },
                { id: 'manpower', label: t.catalog.filters.manpower },
                { id: 'real-estate', label: t.catalog.filters['real-estate'] },
                { id: 'premium-cars', label: t.catalog.filters['premium-cars'] },
                { id: 'exports', label: t.catalog.filters.exports },
              ] as { id: CareerFilter; label: string }[]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    active
                      ? 'bg-white dark:bg-[#272C34] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                      : 'text-[#525866] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-mono text-[#525866] dark:text-[#9CA3AF] tabular-nums">
            {visibleOpenings.length} {t.careers.openRolesCount}
          </div>
        </div>

        {/* Job Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleOpenings.map((job) => (
            <article
              key={job.id}
              className="bg-[#FAF9F6] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-6 flex flex-col justify-between space-y-5 transition-colors hover:border-[#B9B7AE] dark:hover:border-[#434954]"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#9CA3AF]">
                  <span className="font-mono font-medium text-[#9A5B13] dark:text-[#D69E56]">
                    {job.code}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{job.divisionLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{job.type}</span>
                </div>

                <h3 className="font-display text-lg sm:text-xl font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                  {job.title}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#525866] dark:text-[#9CA3AF]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin
                      className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]"
                      aria-hidden="true"
                    />
                    <span>{job.location}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                    {job.experience}
                  </span>
                </div>

                <p className="text-sm text-[#4B515C] dark:text-[#B4BAC5] leading-relaxed">
                  {job.summary}
                </p>

                <ul className="space-y-1.5 pt-2 border-t border-[#E3E2DC] dark:border-[#2A2E35] text-xs text-[#4B515C] dark:text-[#B4BAC5]">
                  {job.highlights.map((point) => (
                    <li key={point} className="flex items-start gap-2">
                      <span
                        className="text-[#9A5B13] dark:text-[#D69E56] font-bold"
                        aria-hidden="true"
                      >
                        —
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-3">
                <a
                  href="#careers-apply-form"
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelectRoleAndScroll(job.title);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#F7F7F4] dark:text-[#121417] dark:hover:bg-[#E5E4DE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                >
                  <span>{t.careers.applyRoleCta}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={`mailto:${CAREERS_CONTACT.email}?subject=${encodeURIComponent(
                    `Application for ${job.title} (${job.code})`
                  )}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13] dark:text-[#D69E56] hover:text-[#121417] dark:hover:text-[#F7F7F4] underline underline-offset-4 transition-colors whitespace-nowrap py-1"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.careers.emailCvCta}</span>
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Multi-File HR Application Form */}
        <CareerApplicationForm
          openings={CAREER_OPENINGS}
          selectedRoleTitle={selectedRoleTitle}
          onSelectRoleTitle={setSelectedRoleTitle}
          focusSignal={focusSignal}
          onOpenFullDesk={onApplyForJob}
        />
      </div>
    </section>
  );
}
