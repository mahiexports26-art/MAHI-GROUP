import { FormEvent, useEffect, useRef, useState } from 'react';
import { Mail, MessageCircle, MessageSquare, Phone, Send, X } from 'lucide-react';
import {
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  MANPOWER_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
  REAL_ESTATE_SALES_HEAD_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';

interface LiveChatWidgetProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  activeDivision?: DivisionId;
}

interface ChatMessage {
  id: string;
  sender: 'desk' | 'visitor';
  author: string;
  text: string;
  timestamp: string;
}

const DESK_PROFILES: Record<
  DivisionId,
  {
    label: string;
    leadName: string;
    role: string;
    phoneDisplay: string;
    phoneHref: string;
    email: string;
    whatsappUrl: string;
    greeting: string;
  }
> = {
  'real-estate': {
    label: 'Real Estate',
    leadName: REAL_ESTATE_BDM_CONTACT.name,
    role: `${REAL_ESTATE_BDM_CONTACT.role} · Real Estate`,
    phoneDisplay: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_BDM_CONTACT.phoneHref,
    email: REAL_ESTATE_BDM_CONTACT.email,
    whatsappUrl: REAL_ESTATE_BDM_CONTACT.whatsappUrl,
    greeting:
      `Welcome to Mahi Group Real Estate Desk (${REAL_ESTATE_SALES_HEAD_CONTACT.name}, ${REAL_ESTATE_SALES_HEAD_CONTACT.role}: ${REAL_ESTATE_SALES_HEAD_CONTACT.phoneDisplay} · ${REAL_ESTATE_BDM_CONTACT.name}: ${REAL_ESTATE_BDM_CONTACT.phoneDisplay} · ${REAL_ESTATE_SALES_HEAD_CONTACT.email}). Ask about North Bangalore NH-44 commercial lands, Aerospace Park villa plots, STRR industrial parcels, or site visits (Advisory Lead: ${REAL_ESTATE_CONTACT.name} ${REAL_ESTATE_CONTACT.phoneDisplay}).`,
  },
  manpower: {
    label: 'Manpower',
    leadName: MANPOWER_CONTACT.name,
    role: MANPOWER_CONTACT.role,
    phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
    phoneHref: MANPOWER_CONTACT.phoneHref,
    email: MANPOWER_CONTACT.email,
    whatsappUrl: MANPOWER_CONTACT.whatsappUrl,
    greeting:
      `Welcome to Mahi Manpower Desk (${MANPOWER_CONTACT.name}, ${MANPOWER_CONTACT.phoneDisplay}). Share your trade categories, headcount, and site location (India or Dubai MEPC via Najmat Group LLC — MD: ${DIRECTOR_CONTACT.name}).`,
  },
  'premium-cars': {
    label: 'Premium Cars',
    leadName: PREMIUM_CARS_CONTACT.name,
    role: PREMIUM_CARS_CONTACT.role,
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
    email: PREMIUM_CARS_CONTACT.email,
    whatsappUrl: PREMIUM_CARS_CONTACT.whatsappUrl,
    greeting:
      'Welcome to Mahi Premium Cars Desk. Inquire with Shahid Pasha on CBU import cars, Indian executive SUVs, enclosed carrier transport, or RTO ownership transfers.',
  },
  exports: {
    label: 'Exports & Imports',
    leadName: EXPORTS_LEGAL_ADVISOR_CONTACT.name,
    role: EXPORTS_LEGAL_ADVISOR_CONTACT.role,
    phoneDisplay: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
    phoneHref: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
    email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
    whatsappUrl: EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl,
    greeting:
      `Welcome to Mahi Exports & Imports Documentation & Legal Desk (${EXPORTS_LEGAL_ADVISOR_CONTACT.name}, ${EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay} · ${EXPORTS_LEGAL_ADVISOR_CONTACT.email}). Ask about APEDA, customs clearance, phytosanitary certificates, or export/import legal compliance (Trade Desk: ${EXPORTS_CONTACT.email}).`,
  },
};

const QUICK_TOPICS: { label: string; division: DivisionId; prompt: string }[] = [
  {
    label: 'Bangalore Land Visit',
    division: 'real-estate',
    prompt: 'I would like to schedule a site inspection for North Bangalore land parcels.',
  },
  {
    label: 'Manpower Crew Quote',
    division: 'manpower',
    prompt: 'We need a quotation for trade-tested MEP and industrial manpower deployment.',
  },
  {
    label: 'Import / Indian Car',
    division: 'premium-cars',
    prompt: 'Please share availability and enclosed transfer details for Premium Cars.',
  },
  {
    label: 'Export Docs & Legal',
    division: 'exports',
    prompt:
      'I need Export & Import Documentation and Legal Advisory assistance from Sunil G.',
  },
];

function getTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function LiveChatWidget({
  isOpen,
  onToggle,
  onClose,
  activeDivision = 'real-estate',
}: LiveChatWidgetProps) {
  const { t } = useLanguage();
  const [selectedDivision, setSelectedDivision] = useState<DivisionId>(activeDivision);
  const [inputValue, setInputValue] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'desk',
      author: DESK_PROFILES[activeDivision].leadName,
      text: DESK_PROFILES[activeDivision].greeting,
      timestamp: getTimeLabel(),
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const desk = DESK_PROFILES[selectedDivision];

  useEffect(() => {
    setSelectedDivision(activeDivision);
  }, [activeDivision]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  const handleSelectDivision = (div: DivisionId) => {
    setSelectedDivision(div);
    const nextDesk = DESK_PROFILES[div];
    setMessages((prev) => [
      ...prev,
      {
        id: `desk-switch-${Date.now()}`,
        sender: 'desk',
        author: nextDesk.leadName,
        text: nextDesk.greeting,
        timestamp: getTimeLabel(),
      },
    ]);
  };

  const dispatchVisitorMessage = (text: string, divisionOverride?: DivisionId) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const targetDiv = divisionOverride ?? selectedDivision;
    if (divisionOverride && divisionOverride !== selectedDivision) {
      setSelectedDivision(divisionOverride);
    }

    const targetDesk = DESK_PROFILES[targetDiv];
    const ticketId = `ME-CHAT-${Math.floor(1000 + Math.random() * 9000)}`;
    const phoneNote = contactPhone.trim() ? ` (Callback: ${contactPhone.trim()})` : '';

    const visitorMsg: ChatMessage = {
      id: `v-${Date.now()}`,
      sender: 'visitor',
      author: 'You',
      text: `${trimmed}${phoneNote}`,
      timestamp: getTimeLabel(),
    };

    const deskAckMsg: ChatMessage = {
      id: `d-${Date.now() + 1}`,
      sender: 'desk',
      author: `${targetDesk.leadName} · ${targetDesk.label} Desk`,
      text: `Message logged under ${ticketId}. For immediate voice coordination, call ${targetDesk.phoneDisplay} or email ${targetDesk.email} (Dubai Office: ${DUBAI_OFFICE_CONTACT.phoneDisplay}).`,
      timestamp: getTimeLabel(),
    };

    setMessages((prev) => [...prev, visitorMsg, deskAckMsg]);
    setInputValue('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    dispatchVisitorMessage(inputValue);
  };

  return (
    <div className="print:hidden">
      {/* Live Chat Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Mahi Group Live Chat Desk"
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom)+3.5rem)] lg:bottom-20 end-3 sm:end-6 z-50 w-[min(390px,calc(100vw-1.5rem))] bg-white border border-[#D9D8D0] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[min(560px,calc(100dvh-9.5rem))] lg:max-h-[min(560px,calc(100dvh-7rem))]"
        >
          {/* Header */}
          <div className="bg-[#121417] dark:bg-[#0B0D10] dark:border-b dark:border-[#2A2E35] text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="dark-keep-bg w-8 h-8 rounded-md bg-[#9A5B13] text-white flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm font-bold truncate">
                  {t.chat.title}
                </div>
                <div className="text-[11px] text-[#C7CCD4] truncate">
                  {desk.leadName} · {desk.role}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.chat.closeLabel}
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#C7CCD4] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Division Selector Strip */}
          <div className="bg-[#F7F7F4] border-b border-[#E3E2DC] px-3 py-2 flex items-center gap-1 overflow-x-auto">
            {(Object.keys(DESK_PROFILES) as DivisionId[]).map((divId) => {
              const active = selectedDivision === divId;
              return (
                <button
                  key={divId}
                  type="button"
                  onClick={() => handleSelectDivision(divId)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#121417] text-white'
                      : 'bg-white text-[#525866] border border-[#E3E2DC] hover:text-[#121417]'
                  }`}
                >
                  {t.divisions.items[divId].shortName}
                </button>
              );
            })}
          </div>

          {/* Direct Contact Bar */}
          <div className="bg-white border-b border-[#EBEAE4] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525866]">
            <a
              href={desk.phoneHref}
              className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums"
            >
              <Phone className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
              <span>{desk.phoneDisplay}</span>
            </a>
            <div className="flex items-center gap-2.5 min-w-0">
              <a
                href={`mailto:${desk.email}`}
                className="inline-flex items-center gap-1 font-mono text-[#525866] hover:text-[#121417] transition-colors truncate"
              >
                <Mail className="w-3 h-3 text-[#9A5B13] shrink-0" aria-hidden="true" />
                <span className="truncate">{desk.email}</span>
              </a>
              <a
                href={desk.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="dark-keep-bg inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white font-semibold text-[10px] whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                <span>{t.teamDirectory.whatsappAction}</span>
              </a>
            </div>
          </div>

          {/* Message Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FCFBF8]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'visitor' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="text-[10px] text-[#525866] mb-1 px-1">
                  {msg.author} · {msg.timestamp}
                </div>
                <div
                  className={`max-w-[88%] rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.sender === 'visitor'
                      ? 'bg-[#121417] text-white'
                      : 'bg-white border border-[#E3E2DC] text-[#121417]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>

          {/* Quick Topic Prompts */}
          <div className="px-3 py-2 bg-[#F7F7F4] border-t border-[#E3E2DC] flex items-center gap-1.5 overflow-x-auto">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                onClick={() => dispatchVisitorMessage(topic.prompt, topic.division)}
                className="px-2.5 py-1 text-[11px] font-medium text-[#121417] bg-white border border-[#D9D8D0] hover:border-[#9A5B13] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {topic.label}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-[#E3E2DC] space-y-2">
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder={t.chat.phonePlaceholder}
              aria-label={t.chat.phonePlaceholder}
              className="w-full px-3 py-1.5 text-xs bg-[#F7F7F4] border border-[#D9D8D0] rounded-md text-[#121417] placeholder:text-[#7A808C] focus:outline-none focus:border-[#121417]"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t.chat.messagePlaceholder}
                aria-label={t.chat.messagePlaceholder}
                className="flex-1 px-3 py-2 min-h-[38px] text-xs bg-white border border-[#D9D8D0] rounded-md text-[#121417] placeholder:text-[#7A808C] focus:outline-none focus:border-[#121417]"
              />
              <button
                type="submit"
                aria-label={t.chat.sendLabel}
                className="inline-flex items-center justify-center w-10 h-[38px] bg-[#121417] hover:bg-[#9A5B13] text-white rounded-md transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Blinking Live Chat Icon Trigger */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? t.chat.closeLabel : t.chat.openLabel}
        title={isOpen ? t.chat.closeLabel : t.chat.openLabel}
        className="dark-keep-bg fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-5 end-3 sm:end-6 z-40 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#121417] dark:bg-[#16191D] hover:bg-[#9A5B13] dark:hover:bg-[#9A5B13] text-white border border-[#D69E56]/70 shadow-lg inline-flex items-center justify-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
      >
        {!isOpen && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#D69E56] animate-chat-beacon pointer-events-none"
          />
        )}
        {isOpen ? (
          <X className="relative z-10 w-5 h-5" aria-hidden="true" />
        ) : (
          <MessageSquare
            className="relative z-10 w-5 h-5 animate-chat-blink"
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
}
