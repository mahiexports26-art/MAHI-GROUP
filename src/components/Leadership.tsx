import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Languages,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  RotateCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DEPARTMENT_LEADERS,
  DepartmentLeader,
  DUBAI_OFFICE_CONTACT,
  DivisionId,
  OFFICE_LOCATION,
  WEBSITE_DOMAIN,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { downloadContactVCard } from '../utils/vcard';
import { ReadingTimeBadge } from './ReadingTimeBadge';

interface LeadershipProps {
  onInquireDivision: (division: DivisionId) => void;
  onOpenLiveChat?: (division: DivisionId) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FLIP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Leadership({ onInquireDivision, onOpenLiveChat }: LeadershipProps) {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [toggledId, setToggledId] = useState<string | null>(null);
  const [savedVcfId, setSavedVcfId] = useState<string | null>(null);
  const [savedAnnouncement, setSavedAnnouncement] = useState<string>('');
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const handleCardToggle = (id: string) => {
    setToggledId((prev) => (prev === id ? null : id));
  };

  const handleDownloadLeaderVcf = (
    event: React.MouseEvent<HTMLButtonElement>,
    leader: DepartmentLeader,
    displayName: string,
    displayRole: string,
    displayDepartment: string,
    displayLanguages: string,
    displayJurisdiction: string
  ) => {
    event.stopPropagation();
    const isDubaiHub = leader.id === 'mohammed-noor';

    const filename = downloadContactVCard({
      fullName: leader.name,
      slugSource: leader.name,
      title: leader.role,
      organization: isDubaiHub ? `${DUBAI_OFFICE_CONTACT.company} · Mahi Group` : 'Mahi Group · Mahi Enterprises',
      department: leader.department,
      phone: leader.phoneHref || leader.phoneDisplay,
      email: leader.email,
      website: WEBSITE_DOMAIN,
      street: isDubaiHub ? DUBAI_OFFICE_CONTACT.addressLine : OFFICE_LOCATION.line1,
      city: isDubaiHub ? 'Dubai' : 'Bangalore Rural',
      region: isDubaiHub ? 'Dubai' : 'Karnataka',
      country: isDubaiHub ? 'United Arab Emirates' : 'India',
      linkedinUrl: leader.linkedinUrl,
      whatsappUrl: leader.whatsappUrl,
      note: `${displayDepartment} (${displayRole}) · ${displayJurisdiction} · Languages: ${displayLanguages}`,
    });

    setSavedVcfId(leader.id);
    setSavedAnnouncement(`${t.consultation.qrCard.vcardSaved}: ${displayName} (${filename})`);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedVcfId((prev) => (prev === leader.id ? null : prev));
    }, 2800);
  };

  return (
    <section
      id="department-leadership"
      aria-labelledby="leadership-heading"
      className="py-7 sm:py-9 bg-[#F2F1EC] border-b border-[#E3E2DC]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <p className="text-xs font-medium text-[#9A5B13] tracking-wide">
                {t.departmentLeadership.kicker}
              </p>
              <ReadingTimeBadge
                sectionId="department-leadership"
                seedText={`${t.departmentLeadership.headline} ${t.departmentLeadership.subtext}`}
              />
            </div>
            <h2
              id="leadership-heading"
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] text-balance"
            >
              {t.departmentLeadership.headline}
            </h2>
          </div>

          <p className="text-sm text-[#525866] max-w-md leading-relaxed">
            {t.departmentLeadership.subtext}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {DEPARTMENT_LEADERS.map((leader, idx) => {
            const localized = t.departmentLeadership.items[leader.id];
            const name = localized?.name ?? leader.name;
            const role = localized?.role ?? leader.role;
            const department = localized?.department ?? leader.department;
            const location = localized?.location ?? leader.location;
            const experience = localized?.experience ?? leader.experience;
            const expertiseSummary = localized?.expertiseSummary ?? leader.expertiseSummary;
            const competencies = localized?.competencies ?? leader.competencies;
            const detailedBackground =
              localized?.detailedBackground ?? leader.detailedBackground;
            const careerMilestones = localized?.careerMilestones ?? leader.careerMilestones;
            const jurisdictionBadge =
              localized?.jurisdictionBadge ?? leader.jurisdictionBadge;
            const languagesSpoken = localized?.languagesSpoken ?? leader.languagesSpoken;

            const isFlipped = hoveredId === leader.id || toggledId === leader.id;
            const isVcfSaved = savedVcfId === leader.id;

            return (
              <motion.article
                key={leader.id}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0.9, y: 12 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.02 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.4, delay: idx * 0.05, ease: EASE_OUT_EXPO }
                }
                onMouseEnter={() => setHoveredId(leader.id)}
                onMouseLeave={() => {
                  setHoveredId((prev) => (prev === leader.id ? null : prev));
                }}
                style={{ perspective: '1200px' }}
                className="relative min-h-[572px] h-full"
              >
                <motion.div
                  animate={
                    prefersReducedMotion
                      ? { rotateY: 0 }
                      : { rotateY: isFlipped ? 180 : 0 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.01 }
                      : { duration: 0.65, ease: FLIP_EASE }
                  }
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative w-full h-full min-h-[572px]"
                >
                  {/* FRONT FACE: Executive Identity & Core Competencies */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                    className={`absolute inset-0 bg-white border border-[#E3E2DC] border-t-2 border-t-[#9A5B13]/70 rounded-lg p-6 flex flex-col justify-between shadow-xs transition-opacity duration-200 ${
                      prefersReducedMotion && isFlipped
                        ? 'opacity-0 pointer-events-none'
                        : isFlipped
                          ? 'pointer-events-none'
                          : 'opacity-100'
                    }`}
                  >
                    <div>
                      {/* Monogram Emblem & Tenure Row */}
                      <div className="flex items-start justify-between gap-3 mb-5">
                        <div className="w-12 h-12 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/35 flex items-center justify-center font-display text-base font-bold text-[#9A5B13] shrink-0">
                          {leader.initials}
                        </div>
                        <div className="text-end font-mono text-[11px] text-[#525866] tabular-nums">
                          <div>{leader.index}</div>
                          <div className="text-[#9A5B13] font-semibold mt-0.5">{experience}</div>
                        </div>
                      </div>

                      {/* Identity & Department */}
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#121417] leading-snug">
                          {name}
                        </h3>
                        <p className="text-xs font-semibold text-[#9A5B13] mt-1 leading-snug">
                          {role}
                        </p>
                        <p className="text-[11px] font-medium text-[#525866] mt-1">
                          {department}
                        </p>
                        <div className="mt-2 flex flex-col items-start gap-1">
                          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#525866]">
                            <MapPin className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                            <span>{location}</span>
                          </div>
                          {leader.phoneDisplay && leader.phoneHref && (
                            <a
                              href={leader.phoneHref}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                              <span>{leader.phoneDisplay}</span>
                            </a>
                          )}
                          <a
                            href={`mailto:${leader.email}`}
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#525866] hover:text-[#9A5B13] transition-colors truncate max-w-full"
                          >
                            <Mail className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                            <span className="truncate">{leader.email}</span>
                          </a>
                        </div>
                      </div>

                      {/* Expertise Summary */}
                      <p className="mt-4 pt-4 border-t border-[#EBEAE4] text-[13px] leading-[1.6] text-[#4B515C]">
                        {expertiseSummary}
                      </p>

                      {/* Core Competencies */}
                      <div className="mt-4 space-y-1.5">
                        <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#525866]">
                          {t.departmentLeadership.expertiseHeading}
                        </div>
                        <ul className="space-y-1.5">
                          {competencies.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs text-[#121417]"
                            >
                              <Check
                                className="w-3.5 h-3.5 text-[#9A5B13] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Front Footer: Subtle Background Flip Cue + Actions */}
                    <div className="mt-5 pt-3.5 border-t border-[#E3E2DC] space-y-2.5">
                      <button
                        type="button"
                        onClick={() => handleCardToggle(leader.id)}
                        aria-expanded={isFlipped}
                        className="w-full inline-flex items-center justify-between gap-2 text-[11px] font-mono text-[#9A5B13] hover:text-[#121417] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm py-0.5"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Briefcase className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{t.departmentLeadership.flipHint}</span>
                        </span>
                        <RotateCw className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={leader.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dark-keep-bg dark-keep-text inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.teamDirectory.whatsappAction}</span>
                        </a>

                        {onOpenLiveChat && (
                          <button
                            type="button"
                            onClick={() => onOpenLiveChat(leader.division)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-[#121417] bg-[#FAF7F0] border border-[#9A5B13]/45 hover:border-[#9A5B13] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                            <span>{t.teamDirectory.liveChatAction}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onInquireDivision(leader.division)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <span>{t.departmentLeadership.consultDeskLabel}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) =>
                            handleDownloadLeaderVcf(
                              e,
                              leader,
                              name,
                              role,
                              department,
                              languagesSpoken,
                              jurisdictionBadge
                            )
                          }
                          title={`${t.consultation.qrCard.saveVcard} — ${name}`}
                          aria-label={`${t.consultation.qrCard.saveVcard} — ${name}`}
                          className={`print:hidden inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            isVcfSaved
                              ? 'bg-[#EDF7F1] dark:bg-[#123823] text-[#126032] dark:text-[#5BD68D] border-[#126032]/45 dark:border-[#5BD68D]/50'
                              : 'bg-[#F7F7F4] dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
                          }`}
                        >
                          {isVcfSaved ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <UserPlus
                              className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {isVcfSaved
                              ? t.qrSection.contactCard.vcfSavedBtn
                              : t.qrSection.contactCard.saveVcfBtn}
                          </span>
                        </button>

                        <a
                          href={leader.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${name} — ${t.departmentLeadership.linkedinPlaceholderTitle}`}
                          aria-label={`${name} — ${t.departmentLeadership.linkedinLabel}`}
                          className="inline-flex items-center justify-center w-8 h-[34px] text-xs font-medium text-[#121417] bg-[#F7F7F4] border border-[#D9D8D0] hover:border-[#9A5B13] hover:text-[#9A5B13] rounded-md transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <Linkedin className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* REVERSE FACE: Detailed Professional Background Dossier */}
                  <div
                    style={{
                      transform: prefersReducedMotion ? 'none' : 'rotateY(180deg)',
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                    className={`dark-keep-bg dark-keep-text absolute inset-0 bg-[#121417] text-white border border-[#9A5B13]/75 rounded-lg p-6 flex flex-col justify-between shadow-xl transition-opacity duration-200 ${
                      prefersReducedMotion && !isFlipped
                        ? 'opacity-0 pointer-events-none'
                        : !isFlipped
                          ? 'pointer-events-none'
                          : 'opacity-100'
                    }`}
                  >
                    <div>
                      {/* Back Header: Executive Dossier Title & Return Toggle */}
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/15">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#F2B766]">
                            {leader.index} · {t.departmentLeadership.backgroundHeading}
                          </div>
                          <h3 className="font-display text-base font-bold text-white leading-snug mt-0.5 truncate">
                            {name}
                          </h3>
                          <p className="text-[11px] text-[#DCE0E8] truncate">{experience}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setToggledId(null)}
                          aria-label={t.departmentLeadership.flipBackHint}
                          title={t.departmentLeadership.flipBackHint}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-white/15 text-[10px] font-mono text-[#F2B766] hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" aria-hidden="true" />
                          <span>{t.departmentLeadership.flipBackHint}</span>
                        </button>
                      </div>

                      {/* Jurisdiction Badge */}
                      <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1E2228] border border-[#D69E56]/35 text-[11px] font-medium text-[#F2B766]">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{jurisdictionBadge}</span>
                      </div>

                      {/* Detailed Career Narrative */}
                      <p className="mt-3 text-[12.5px] leading-[1.6] text-[#D7DBE2]">
                        {detailedBackground}
                      </p>

                      {/* Verified Career Track Record */}
                      <div className="mt-4 pt-3 border-t border-white/15 space-y-2">
                        <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-[#F2B766]">
                          <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.departmentLeadership.milestonesHeading}</span>
                        </div>
                        <ul className="space-y-1.5">
                          {careerMilestones.map((milestone) => (
                            <li
                              key={milestone}
                              className="flex items-start gap-2 text-[11.5px] leading-snug text-[#ECEFF4]"
                            >
                              <Check
                                className="w-3.5 h-3.5 text-[#F2B766] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{milestone}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Back Footer: Languages & Direct Consultation */}
                    <div className="mt-4 pt-3 border-t border-white/15 space-y-3">
                      <div className="flex items-center gap-2 text-[11px] text-[#DCE0E8]">
                        <Languages className="w-3.5 h-3.5 text-[#F2B766] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          <strong className="text-white font-medium">
                            {t.departmentLeadership.languagesLabel}:
                          </strong>{' '}
                          {languagesSpoken}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={leader.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dark-keep-bg dark-keep-text inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22A058]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.teamDirectory.whatsappAction}</span>
                        </a>

                        {onOpenLiveChat && (
                          <button
                            type="button"
                            onClick={() => onOpenLiveChat(leader.division)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-white bg-white/15 border border-white/25 hover:border-[#F2B766] hover:text-[#F2B766] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B766]"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#F2B766] shrink-0" aria-hidden="true" />
                            <span>{t.teamDirectory.liveChatAction}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onInquireDivision(leader.division)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-[#121417] dark:text-[#121417] bg-[#D69E56] hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B766]"
                        >
                          <span>{t.departmentLeadership.consultDeskLabel}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) =>
                            handleDownloadLeaderVcf(
                              e,
                              leader,
                              name,
                              role,
                              department,
                              languagesSpoken,
                              jurisdictionBadge
                            )
                          }
                          title={`${t.consultation.qrCard.saveVcard} — ${name}`}
                          aria-label={`${t.consultation.qrCard.saveVcard} — ${name}`}
                          className={`print:hidden inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B766] ${
                            isVcfSaved
                              ? 'bg-[#126032]/35 border-[#5BD68D]/65 text-[#5BD68D]'
                              : 'bg-white/10 border-[#D69E56]/55 text-[#F2B766] hover:bg-[#D69E56]/20 hover:border-[#F2B766]'
                          }`}
                        >
                          {isVcfSaved ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            {isVcfSaved
                              ? t.qrSection.contactCard.vcfSavedBtn
                              : t.qrSection.contactCard.saveVcfBtn}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.article>
            );
          })}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {savedAnnouncement}
        </p>
      </div>
    </section>
  );
}
