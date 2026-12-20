import { useState } from 'react';
import {
  ArrowRight,
  GitBranch,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { DivisionId, TEAM_MEMBERS } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface TeamMembersSectionProps {
  onInquireDivision: (division: DivisionId) => void;
  onOpenLiveChat: (division: DivisionId) => void;
}

type TeamFilter = 'all' | DivisionId;

const FILTER_OPTIONS: TeamFilter[] = ['all', 'manpower', 'real-estate', 'premium-cars', 'exports'];

export function TeamMembersSection({
  onInquireDivision,
  onOpenLiveChat,
}: TeamMembersSectionProps) {
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();
  const [activeFilter, setActiveFilter] = useState<TeamFilter>('all');

  const filteredMembers =
    activeFilter === 'all'
      ? TEAM_MEMBERS
      : TEAM_MEMBERS.filter((member) => member.division === activeFilter);

  return (
    <section
      id="team-directory"
      aria-labelledby="team-directory-heading"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="py-7 sm:py-9 bg-white dark:bg-[#111418] border-b border-[#E3E2DC] dark:border-[#2A2E35] transition-colors duration-200"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#9A5B13] dark:text-[#D69E56] tracking-wide mb-2">
              {t.teamDirectory.kicker}
            </p>
            <h2
              id="team-directory-heading"
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance"
            >
              {t.teamDirectory.headline}
            </h2>
          </div>

          <p className="text-sm text-[#525866] dark:text-[#A8AFB9] max-w-md leading-relaxed">
            {t.teamDirectory.subtext}
          </p>
        </div>

        {/* Transparent Organizational Hierarchy Strip */}
        <div className="mb-8 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#16191D] p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-md bg-[#121417] dark:bg-[#D69E56] text-[#F2B766] dark:text-[#121417] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#9A5B13] dark:text-[#D69E56]">
                  {t.teamDirectory.orgApexLabel}
                </div>
                <div className="font-display text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4] mt-0.5">
                  {t.teamDirectory.orgApexName}
                </div>
                <div className="text-xs text-[#525866] dark:text-[#A8AFB9] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>{t.teamDirectory.orgApexRole}</span>
                  <span aria-hidden="true">·</span>
                  <span>{t.teamDirectory.orgApexLocation}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-s border-[#E3E2DC] dark:border-[#2A2E35] lg:ps-6">
              <GitBranch
                className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                aria-hidden="true"
              />
              <div>
                <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {t.teamDirectory.orgTierLabel}
                </div>
                <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9] mt-0.5">
                  {t.divisions.items.manpower.shortName} · {t.divisions.items['real-estate'].shortName} ·{' '}
                  {t.divisions.items['premium-cars'].shortName} · {t.divisions.items.exports.shortName}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Division Filter Bar with Sliding Indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div
            role="tablist"
            aria-label={t.teamDirectory.kicker}
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F2F1EC] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg w-fit max-w-full"
          >
            {FILTER_OPTIONS.map((filter) => {
              const isSelected = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveFilter(filter)}
                  className={`relative px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    isSelected
                      ? 'text-white dark:text-[#121417]'
                      : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="team-directory-sliding-bar"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 rounded-md bg-[#121417] dark:bg-[#D69E56]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{t.teamDirectory.filters[filter]}</span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
            <Users className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
            <span>
              {filteredMembers.length} / {TEAM_MEMBERS.length}
            </span>
          </div>
        </div>

        {/* Department Leads Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMembers.map((member, idx) => {
            const localized = t.teamDirectory.items[member.id];
            const name = localized?.name ?? member.name;
            const role = localized?.role ?? member.role;
            const department = localized?.department ?? member.department;
            const tier = localized?.tier ?? member.tier;
            const reportsTo = localized?.reportsTo ?? member.reportsTo;
            const location = localized?.location ?? member.location;
            const scopeSummary = localized?.scopeSummary ?? member.scopeSummary;
            const divisionLabel = t.divisions.items[member.division]?.shortName ?? member.division;

            return (
              <motion.article
                key={member.id}
                layout={!prefersReducedMotion}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.3, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }
                }
                className="bg-[#FAF9F5] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] border-t-2 border-t-[#9A5B13]/75 dark:border-t-[#D69E56]/80 rounded-lg p-6 flex flex-col justify-between transition-colors duration-200 hover:border-[#9A5B13]/60 dark:hover:border-[#D69E56]/60"
              >
                <div>
                  {/* Header: Monogram + Unboxed Index / Tier Metadata */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-11 h-11 rounded-md bg-white dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#343942] flex items-center justify-center font-display text-sm font-bold text-[#9A5B13] dark:text-[#F2B766] shrink-0">
                      {member.initials}
                    </div>
                    <div className="text-end text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                      <span>{member.index}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#9A5B13] dark:text-[#D69E56] font-semibold">
                        {tier}
                      </span>
                    </div>
                  </div>

                  {/* Identity, Role & Unboxed Hierarchy Metadata */}
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                      {name}
                    </h3>
                    <p className="text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] mt-1 leading-snug">
                      {role}
                    </p>
                    <p className="text-xs text-[#525866] dark:text-[#A8AFB9] mt-1">
                      {department}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin
                          className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{location}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.teamDirectory.divisionDeskLabel}{' '}
                        <strong className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                          {divisionLabel}
                        </strong>
                      </span>
                    </div>

                    <div className="mt-1.5 text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                      <span className="font-medium">{t.teamDirectory.reportsToLabel}</span>{' '}
                      <span className="text-[#121417] dark:text-[#E6E8EC]">{reportsTo}</span>
                    </div>
                  </div>

                  {/* Scope Description */}
                  <p className="mt-4 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] text-[13px] leading-[1.6] text-[#4B515C] dark:text-[#C7CCD4]">
                    {scopeSummary}
                  </p>
                </div>

                {/* Direct Contact Details & Interactive Actions */}
                <div className="mt-5 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-3.5">
                  <div className="space-y-1.5 text-xs">
                    {member.phoneDisplay && member.phoneHref && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#525866] dark:text-[#A8AFB9]">
                          {t.teamDirectory.directPhoneLabel}
                        </span>
                        <a
                          href={member.phoneHref}
                          className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                        >
                          <Phone
                            className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{member.phoneDisplay}</span>
                        </a>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#525866] dark:text-[#A8AFB9] shrink-0">
                        {t.teamDirectory.directEmailLabel}
                      </span>
                      <a
                        href={`mailto:${member.email}`}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] sm:text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors truncate"
                      >
                        <Mail
                          className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{member.email}</span>
                      </a>
                    </div>
                  </div>

                  {/* Single-Line Action Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onInquireDivision(member.division)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white dark:text-[#121417] bg-[#121417] dark:bg-[#D69E56] hover:bg-[#272B30] dark:hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      <span>{t.teamDirectory.inquireAction}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenLiveChat(member.division)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      <MessageSquare
                        className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t.teamDirectory.liveChatAction}</span>
                    </button>

                    {member.whatsappUrl && (
                      <a
                        href={member.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="dark-keep-bg dark-keep-text inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032]"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.teamDirectory.whatsappAction}</span>
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
