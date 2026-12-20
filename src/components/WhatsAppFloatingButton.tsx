import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CarFront,
  ChevronDown,
  ChevronUp,
  Send,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  DivisionId,
  MANPOWER_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  WHATSAPP_QUICK_REPLY_COPY,
  type WhatsAppQuickDepartmentId,
} from './whatsappQuickReplyCopy';

interface WhatsAppFloatingButtonProps {
  activeDivision?: DivisionId | 'all';
  isLiveChatOpen?: boolean;
}

const DEPARTMENT_CONTACTS: Record<
  WhatsAppQuickDepartmentId,
  { name: string; phoneDisplay: string; phoneHref: string }
> = {
  manpower: {
    name: MANPOWER_CONTACT.name,
    phoneDisplay: MANPOWER_CONTACT.phoneDisplay,
    phoneHref: MANPOWER_CONTACT.phoneHref,
  },
  'real-estate': {
    name: REAL_ESTATE_CONTACT.name,
    phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
    phoneHref: REAL_ESTATE_CONTACT.phoneHref,
  },
  'premium-cars': {
    name: PREMIUM_CARS_CONTACT.name,
    phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
    phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
  },
};

const DEPARTMENT_ORDER: WhatsAppQuickDepartmentId[] = [
  'manpower',
  'real-estate',
  'premium-cars',
];

function resolveInitialDepartment(
  activeDivision: DivisionId | 'all',
): WhatsAppQuickDepartmentId {
  if (
    activeDivision === 'manpower' ||
    activeDivision === 'real-estate' ||
    activeDivision === 'premium-cars'
  ) {
    return activeDivision;
  }
  return 'manpower';
}

function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.91c0 2.1.55 4.15 1.59 5.96L0 24l6.3-1.65a11.89 11.89 0 0 0 5.75 1.47h.01c6.57 0 11.92-5.34 11.92-11.91 0-3.18-1.24-6.17-3.46-8.43Zm-8.46 18.33h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.28c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.45-4.44 9.9-9.88 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

export function WhatsAppFloatingButton({
  activeDivision = 'all',
  isLiveChatOpen = false,
}: WhatsAppFloatingButtonProps) {
  const { t, language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const copy = WHATSAPP_QUICK_REPLY_COPY[language] ?? WHATSAPP_QUICK_REPLY_COPY.en;
  const prefersReducedMotion = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<WhatsAppQuickDepartmentId>(() =>
    resolveInitialDepartment(activeDivision),
  );
  const [selectedReplyIndex, setSelectedReplyIndex] = useState<number>(0);
  const [customMessage, setCustomMessage] = useState<string>('');
  const [hasCustomEdits, setHasCustomEdits] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sync default department when page division changes while popover is closed
  useEffect(() => {
    if (!isOpen) {
      setSelectedDept(resolveInitialDepartment(activeDivision));
      setSelectedReplyIndex(0);
      setHasCustomEdits(false);
    }
  }, [activeDivision, isOpen]);

  // Close widget when Live Chat opens
  useEffect(() => {
    if (isLiveChatOpen && isOpen) {
      setIsOpen(false);
    }
  }, [isLiveChatOpen, isOpen]);

  // Build formatted default inquiry prompt whenever department, language, or quick-reply chip changes
  const activeDeptCopy = copy.departments[selectedDept];
  const activeContact = DEPARTMENT_CONTACTS[selectedDept];

  const defaultComposedMessage = useMemo(() => {
    const promptText =
      activeDeptCopy.quickReplies[selectedReplyIndex] ?? activeDeptCopy.quickReplies[0];
    if (language === 'hi') {
      return `नमस्ते ${activeContact.name} (${activeDeptCopy.deskLabel}), ${promptText}।`;
    }
    if (language === 'ar') {
      return `مرحباً ${activeContact.name} (${activeDeptCopy.deskLabel})، ${promptText}.`;
    }
    return `Hello ${activeContact.name} (${activeDeptCopy.deskLabel}), ${promptText}.`;
  }, [activeContact.name, activeDeptCopy.deskLabel, activeDeptCopy.quickReplies, language, selectedReplyIndex]);

  useEffect(() => {
    if (!hasCustomEdits) {
      setCustomMessage(defaultComposedMessage);
    }
  }, [defaultComposedMessage, hasCustomEdits]);

  // Outside click and Escape key handling
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (isLiveChatOpen) {
    return null;
  }

  const handleSelectDepartment = (dept: WhatsAppQuickDepartmentId) => {
    setSelectedDept(dept);
    setSelectedReplyIndex(0);
    setHasCustomEdits(false);
  };

  const handleSelectQuickReply = (idx: number) => {
    setSelectedReplyIndex(idx);
    setHasCustomEdits(false);
  };

  const finalMessage = (customMessage.trim() || defaultComposedMessage).trim();
  const phoneDigits = activeContact.phoneHref.replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(finalMessage)}`;

  const renderDeptIcon = (dept: WhatsAppQuickDepartmentId) => {
    if (dept === 'manpower') return <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (dept === 'real-estate') {
      return <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    return <CarFront className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  };

  return (
    <div ref={containerRef} dir={dir} className="print:hidden">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="whatsapp-quick-router-popover"
            role="dialog"
            aria-label={copy.popoverTitle}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.96 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 420, damping: 28 }
            }
            className="fixed bottom-[calc(7.75rem+env(safe-area-inset-bottom)+52px)] lg:bottom-[calc(5rem+52px)] end-3 sm:end-6 z-50 w-[min(350px,calc(100vw-1.5rem))] max-h-[calc(100dvh-11.5rem)] lg:max-h-[calc(100dvh-9rem)] rounded-xl bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35] shadow-2xl overflow-y-auto"
          >
            {/* Header */}
            <div className="dark-keep-bg bg-[#126032] px-4 py-3 text-white flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                  <WhatsAppIcon className="w-4 h-4 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold leading-tight">
                    {copy.popoverTitle}
                  </div>
                  <p className="text-[11px] text-white/85 leading-snug mt-0.5">
                    {copy.popoverSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={copy.closeAriaLabel}
                className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="p-3.5 space-y-3">
              {/* Department Selector: Manpower | Real Estate | Cars */}
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] font-semibold text-[#525866] dark:text-[#A8AFB9] mb-1.5">
                  {copy.selectDepartmentLabel}
                </div>
                <div
                  role="radiogroup"
                  aria-label={copy.selectDepartmentLabel}
                  className="grid grid-cols-3 gap-1.5"
                >
                  {DEPARTMENT_ORDER.map((deptId) => {
                    const active = selectedDept === deptId;
                    const deptCfg = copy.departments[deptId];
                    return (
                      <button
                        key={deptId}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleSelectDepartment(deptId)}
                        className={`flex flex-col items-center justify-center gap-1 px-2 py-2 rounded-lg border text-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032] ${
                          active
                            ? 'bg-[#F0F9F4] dark:bg-[#13261C] border-[#126032] dark:border-[#5BD68D] text-[#126032] dark:text-[#5BD68D] shadow-xs'
                            : 'bg-[#FAF9F6] dark:bg-[#1C2026] border-[#E3E2DC] dark:border-[#2A2E35] text-[#4B515C] dark:text-[#CBD1DB] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                        }`}
                      >
                        {renderDeptIcon(deptId)}
                        <span className="text-[11px] font-semibold leading-tight">
                          {deptCfg.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Routed Desk Summary */}
              <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#111418] border border-[#E3E2DC] dark:border-[#2A2E35]">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A5B13] dark:text-[#F2B766] font-semibold">
                    {copy.routedLeadPrefix} · {activeDeptCopy.deskLabel}
                  </div>
                  <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                    {activeContact.name}
                  </div>
                </div>
                <span
                  dir="ltr"
                  className="text-[11px] font-mono font-semibold text-[#126032] dark:text-[#5BD68D] tabular-nums shrink-0"
                >
                  {activeContact.phoneDisplay}
                </span>
              </div>

              {/* Quick-Reply Chips */}
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] font-semibold text-[#525866] dark:text-[#A8AFB9] mb-1.5">
                  {copy.quickRepliesLabel}
                </div>
                <div className="space-y-1.5">
                  {activeDeptCopy.quickReplies.map((promptText, idx) => {
                    const isPromptSelected = !hasCustomEdits && selectedReplyIndex === idx;
                    return (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() => handleSelectQuickReply(idx)}
                        className={`w-full text-start px-2.5 py-1.5 rounded-md border text-[11px] leading-snug transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032] ${
                          isPromptSelected
                            ? 'bg-[#F0F9F4] dark:bg-[#13261C] border-[#126032]/65 dark:border-[#5BD68D]/60 text-[#121417] dark:text-[#F7F7F4] font-medium'
                            : 'bg-white dark:bg-[#1A1E24] border-[#E3E2DC] dark:border-[#2A2E35] text-[#4B515C] dark:text-[#CBD1DB] hover:border-[#9A5B13]/60 dark:hover:border-[#D69E56]/60'
                        }`}
                      >
                        {promptText}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editable Message Preview */}
              <div>
                <label
                  htmlFor="whatsapp-quick-message-input"
                  className="block text-[10px] font-mono uppercase tracking-[0.14em] font-semibold text-[#525866] dark:text-[#A8AFB9] mb-1"
                >
                  {copy.customMessageLabel}
                </label>
                <textarea
                  id="whatsapp-quick-message-input"
                  rows={2}
                  value={customMessage}
                  onChange={(e) => {
                    setCustomMessage(e.target.value);
                    setHasCustomEdits(true);
                  }}
                  placeholder={copy.customMessagePlaceholder}
                  className="w-full rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#FAF9F6] dark:bg-[#111418] px-2.5 py-1.5 text-xs text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#8E95A2] focus:outline-none focus:ring-2 focus:ring-[#126032] dark:focus:ring-[#5BD68D] resize-none"
                />
              </div>

              {/* Direct WhatsApp Launch CTA */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsOpen(false)}
                className="dark-keep-bg w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#126032] hover:bg-[#0D4A26] text-white text-xs font-semibold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#126032]"
              >
                <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {copy.sendBtnPrefix} {activeContact.name}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating WhatsApp Trigger Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t.whatsapp.ariaLabel}
        title={t.whatsapp.ariaLabel}
        className="dark-keep-bg fixed bottom-[calc(7.75rem+env(safe-area-inset-bottom))] lg:bottom-20 end-3 sm:end-6 z-40 print:hidden inline-flex items-center justify-center gap-2 w-11 h-11 p-0 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2.5 sm:min-h-[44px] rounded-full bg-[#126032] hover:bg-[#0D4A26] text-white border border-[#22A058]/60 shadow-lg transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#15803D]"
      >
        <WhatsAppIcon className="w-5 h-5 sm:w-4 sm:h-4 shrink-0 text-white" />
        <span className="hidden sm:inline text-xs font-semibold tracking-tight text-white">
          {t.whatsapp.buttonLabel}
        </span>
        {isOpen ? (
          <ChevronDown className="hidden sm:inline w-3.5 h-3.5 shrink-0 text-white/85" aria-hidden="true" />
        ) : (
          <ChevronUp className="hidden sm:inline w-3.5 h-3.5 shrink-0 text-white/85" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
