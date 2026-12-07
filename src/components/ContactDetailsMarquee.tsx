import { Mail, MessageCircle, MessageSquare, Phone } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  CAREERS_CONTACT,
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  MANPOWER_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface ContactDetailsMarqueeProps {
  onOpenLiveChat: (division?: DivisionId) => void;
  variant?: 'white' | 'surface';
}

interface MovingContactEntry {
  id: string;
  name: string;
  role: string;
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  whatsappUrl: string;
  division: DivisionId;
}

const MOVING_CONTACTS: MovingContactEntry[] = [
  {
    id: 'director',
    name: DIRECTOR_CONTACT.name,
    role: `${DIRECTOR_CONTACT.role} · Group & Exports`,
    phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
    phoneHref: DIRECTOR_CONTACT.phoneHref,
    email: DIRECTOR_CONTACT.exportsEmail,
    whatsappUrl: DIRECTOR_CONTACT.whatsappUrl,
    division: 'exports',
  },
  {
    id: 'dubai',
    name: DUBAI_OFFICE_CONTACT.contactName,
    role: `${DUBAI_OFFICE_CONTACT.company} · Dubai UAE`,
    phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
    phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
    email: DUBAI_OFFICE_CONTACT.email,
    whatsappUrl: DUBAI_OFFICE_CONTACT.whatsappUrl,
    division: 'exports',
  },
  {
    id: 'manpower',
    name: MANPOWER_CONTACT.name,
    role: MANPOWER_CONTACT.role,
    phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
    phoneHref: MANPOWER_CONTACT.phoneHref,
    email: MANPOWER_CONTACT.email,
    whatsappUrl: MANPOWER_CONTACT.whatsappUrl,
    division: 'manpower',
  },
  {
    id: 'real-estate-head',
    name: REAL_ESTATE_CONTACT.name,
    role: REAL_ESTATE_CONTACT.role,
    phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_CONTACT.phoneHref,
    email: REAL_ESTATE_CONTACT.email,
    whatsappUrl: REAL_ESTATE_CONTACT.whatsappUrl,
    division: 'real-estate',
  },
  {
    id: 'real-estate-bdm',
    name: REAL_ESTATE_BDM_CONTACT.name,
    role: `${REAL_ESTATE_BDM_CONTACT.role} · Real Estate`,
    phoneDisplay: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_BDM_CONTACT.phoneHref,
    email: REAL_ESTATE_BDM_CONTACT.email,
    whatsappUrl: REAL_ESTATE_BDM_CONTACT.whatsappUrl,
    division: 'real-estate',
  },
  {
    id: 'premium-cars',
    name: PREMIUM_CARS_CONTACT.name,
    role: PREMIUM_CARS_CONTACT.role,
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
    email: PREMIUM_CARS_CONTACT.email,
    whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
    division: 'premium-cars',
  },
  {
    id: 'exports-legal',
    name: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
    role: 'Exports & Imports Legal Advisor',
    phoneDisplay: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
    phoneHref: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
    email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
    whatsappUrl: EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl,
    division: 'exports',
  },
  {
    id: 'careers',
    name: CAREERS_CONTACT.name,
    role: CAREERS_CONTACT.role,
    phoneDisplay: CAREERS_CONTACT.phoneDisplay,
    phoneHref: CAREERS_CONTACT.phoneHref,
    email: CAREERS_CONTACT.email,
    whatsappUrl: CAREERS_CONTACT.whatsappUrl,
    division: 'manpower',
  },
];

export function ContactDetailsMarquee({
  onOpenLiveChat,
  variant = 'white',
}: ContactDetailsMarqueeProps) {
  const { t, language } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();

  const fadeFromClass =
    variant === 'white'
      ? 'from-white dark:from-[#0B0D10]'
      : 'from-[#F7F7F4] dark:from-[#0B0D10]';

  const cardBgClass =
    variant === 'white'
      ? 'bg-[#FAF9F6] dark:bg-[#16191D]'
      : 'bg-white dark:bg-[#16191D]';

  const renderCard = (contact: MovingContactEntry, key: string, isPrimary: boolean) => (
    <div
      key={key}
      aria-hidden={isPrimary ? undefined : true}
      className={`shrink-0 w-[290px] sm:w-[310px] rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56] p-3.5 transition-colors duration-150 ${cardBgClass}`}
    >
      <div className="min-w-0">
        <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
          {contact.name}
        </div>
        <div className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766] truncate mt-0.5">
          {contact.role}
        </div>
      </div>

      <div className="mt-2.5 pt-2.5 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-1 text-[11px]">
        <a
          href={contact.phoneHref}
          tabIndex={isPrimary ? undefined : -1}
          className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
        >
          <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
          <span>{contact.phoneDisplay}</span>
        </a>
        <div>
          <a
            href={`mailto:${contact.email}`}
            tabIndex={isPrimary ? undefined : -1}
            className="inline-flex items-center gap-1.5 font-mono text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white transition-colors truncate max-w-full"
          >
            <Mail className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            <span className="truncate">{contact.email}</span>
          </a>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <a
          href={contact.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={isPrimary ? undefined : -1}
          className="dark-keep-bg inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{t.teamDirectory.whatsappAction}</span>
        </a>
        <button
          type="button"
          tabIndex={isPrimary ? undefined : -1}
          onClick={() => onOpenLiveChat(contact.division)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white dark:bg-[#111418] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[#121417] dark:text-[#F7F7F4] text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
          <span>{t.footer.liveChat}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold uppercase tracking-[0.06em] text-[#9A5B13] dark:text-[#F2B766]">
          {t.consultation.kicker} · {t.consultation.liveChatDesk}
        </div>
        {!prefersReducedMotion && (
          <span className="text-[11px] font-mono text-[#525866] dark:text-[#CBD1DB]">
            {t.partnerLogos.hoverPauseHint}
          </span>
        )}
      </div>

      {prefersReducedMotion ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MOVING_CONTACTS.map((contact) => renderCard(contact, `static-${contact.id}`, true))}
        </div>
      ) : (
        <div
          dir="ltr"
          className="relative overflow-hidden group select-none"
          aria-label="Direct Mahi Group Leadership and Division Contacts"
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-14 bg-gradient-to-r ${fadeFromClass} to-transparent z-10`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-14 bg-gradient-to-l ${fadeFromClass} to-transparent z-10`}
          />

          <div className="flex w-max animate-contact-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]">
            {[0, 1].map((halfIdx) => (
              <div key={halfIdx} className="flex items-stretch gap-3 shrink-0 pr-3">
                {MOVING_CONTACTS.map((contact) =>
                  renderCard(contact, `${halfIdx}-${contact.id}`, halfIdx === 0)
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
