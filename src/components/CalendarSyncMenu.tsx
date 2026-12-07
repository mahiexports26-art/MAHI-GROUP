import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
} from 'lucide-react';
import { Language } from '../i18n/LanguageContext';
import {
  ConsultationCalendarEventInput,
  buildConsultationCalendarLinks,
} from '../utils/calendarSyncLinks';

type SyncedProvider = 'google' | 'outlook-live' | 'outlook-office' | 'ics' | null;

interface SyncCopy {
  buttonIdle: string;
  buttonSynced: Record<Exclude<SyncedProvider, null>, string>;
  menuAria: string;
  scheduledHeader: string;
  followupHeader: string;
  durationLabel: (min: number) => string;
  googleLabel: string;
  googleSub: string;
  outlookLiveLabel: string;
  outlookLiveSub: string;
  outlookOfficeLabel: string;
  outlookOfficeSub: string;
  icsLabel: string;
  icsSub: string;
  icsDoneSub: string;
  opensNewTab: string;
}

const COPY: Record<Language, SyncCopy> = {
  en: {
    buttonIdle: 'Calendar Sync',
    buttonSynced: {
      google: 'Opened Google Calendar',
      'outlook-live': 'Opened Outlook.com',
      'outlook-office': 'Opened Outlook 365',
      ics: 'Calendar File Saved',
    },
    menuAria: 'Add consultation to calendar',
    scheduledHeader: 'Confirmed consultation slot',
    followupHeader: 'Suggested follow-up reminder',
    durationLabel: (min) => `${min} min`,
    googleLabel: 'Google Calendar',
    googleSub: 'Opens pre-filled event in browser',
    outlookLiveLabel: 'Outlook.com Calendar',
    outlookLiveSub: 'Personal Microsoft account',
    outlookOfficeLabel: 'Outlook (Microsoft 365)',
    outlookOfficeSub: 'Work or corporate account',
    icsLabel: 'Download .ics Invite',
    icsSub: 'Apple Calendar & Outlook desktop',
    icsDoneSub: 'Saved to your device',
    opensNewTab: 'Opens in a new tab',
  },
  hi: {
    buttonIdle: 'कैलेंडर सिंक',
    buttonSynced: {
      google: 'Google कैलेंडर खुला',
      'outlook-live': 'Outlook.com खुला',
      'outlook-office': 'Outlook 365 खुला',
      ics: 'कैलेंडर फ़ाइल सहेजी गई',
    },
    menuAria: 'परामर्श को कैलेंडर में जोड़ें',
    scheduledHeader: 'पुष्ट परामर्श समय',
    followupHeader: 'सुझावित फ़ॉलो-अप रिमाइंडर',
    durationLabel: (min) => `${min} मिनट`,
    googleLabel: 'Google कैलेंडर',
    googleSub: 'ब्राउज़र में तैयार इवेंट खोलता है',
    outlookLiveLabel: 'Outlook.com कैलेंडर',
    outlookLiveSub: 'व्यक्तिगत Microsoft खाता',
    outlookOfficeLabel: 'Outlook (Microsoft 365)',
    outlookOfficeSub: 'कार्यालय या कॉर्पोरेट खाता',
    icsLabel: '.ics आमंत्रण डाउनलोड करें',
    icsSub: 'Apple कैलेंडर व डेस्कटॉप Outlook',
    icsDoneSub: 'डिवाइस पर डाउनलोड हुआ',
    opensNewTab: 'नए टैब में खुलता है',
  },
  ar: {
    buttonIdle: 'مزامنة التقويم',
    buttonSynced: {
      google: 'تم فتح تقويم Google',
      'outlook-live': 'تم فتح Outlook.com',
      'outlook-office': 'تم فتح Outlook 365',
      ics: 'تم حفظ ملف التقويم',
    },
    menuAria: 'إضافة موعد الاستشارة إلى التقويم',
    scheduledHeader: 'موعد الاستشارة المؤكد',
    followupHeader: 'تذكير متابعة مقترح',
    durationLabel: (min) => `${min} دقيقة`,
    googleLabel: 'تقويم Google',
    googleSub: 'يفتح حدثاً جاهزاً في المتصفح',
    outlookLiveLabel: 'تقويم Outlook.com',
    outlookLiveSub: 'حساب Microsoft شخصي',
    outlookOfficeLabel: 'Outlook (Microsoft 365)',
    outlookOfficeSub: 'حساب عمل أو شركات',
    icsLabel: 'تحميل دعوة .ics',
    icsSub: 'تقويم Apple وOutlook لسطح المكتب',
    icsDoneSub: 'تم الحفظ على جهازك',
    opensNewTab: 'يفتح في علامة تبويب جديدة',
  },
};

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function GoogleCalendarMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      <rect x="3" y="4" width="18" height="17" rx="2.5" stroke="#4285F4" strokeWidth="1.8" />
      <path d="M3 9h18" stroke="#EA4335" strokeWidth="1.8" />
      <path d="M8 2.5V6M16 2.5V6" stroke="#34A853" strokeWidth="1.8" strokeLinecap="round" />
      <text
        x="12"
        y="17.2"
        textAnchor="middle"
        fontSize="7.2"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        fill="#FBBC05"
      >
        31
      </text>
    </svg>
  );
}

function OutlookCalendarMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      <rect x="3" y="4" width="18" height="17" rx="2.5" fill="#0F6CBD" fillOpacity="0.14" stroke="#0F6CBD" strokeWidth="1.8" />
      <path d="M3 9h18" stroke="#0F6CBD" strokeWidth="1.6" />
      <rect x="7.2" y="12" width="3.2" height="3.2" rx="0.5" fill="#0F6CBD" />
      <rect x="12.2" y="12" width="4.6" height="1.5" rx="0.4" fill="#0F6CBD" fillOpacity="0.7" />
      <rect x="12.2" y="15.2" width="3.4" height="1.5" rx="0.4" fill="#0F6CBD" fillOpacity="0.55" />
    </svg>
  );
}

interface CalendarSyncMenuProps {
  event: ConsultationCalendarEventInput;
  language: Language;
  variant?: 'prominent' | 'action-bar';
  placement?: 'up' | 'down';
  onIcsDownloaded?: () => void;
}

export function CalendarSyncMenu({
  event,
  language,
  variant = 'prominent',
  placement = 'up',
  onIcsDownloaded,
}: CalendarSyncMenuProps) {
  const prefersReducedMotion = useReducedMotion();
  const menuId = useId();
  const isRtl = language === 'ar';
  const copy = COPY[language] ?? COPY.en;

  const [isOpen, setIsOpen] = useState(false);
  const [syncedProvider, setSyncedProvider] = useState<SyncedProvider>(null);
  const [icsSaved, setIcsSaved] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | HTMLButtonElement | null>>([]);
  const badgeTimerRef = useRef<number | null>(null);

  const links = useMemo(
    () => buildConsultationCalendarLinks(event),
    [
      event.referenceId,
      event.fullName,
      event.organization,
      event.email,
      event.phone,
      event.division,
      event.divisionLabel,
      event.requirements,
      event.itemRef,
      event.estimatedScope,
      event.appointment,
    ]
  );

  const announceSynced = useCallback((provider: Exclude<SyncedProvider, null>) => {
    if (badgeTimerRef.current !== null) {
      window.clearTimeout(badgeTimerRef.current);
    }
    setSyncedProvider(provider);
    badgeTimerRef.current = window.setTimeout(() => {
      badgeTimerRef.current = null;
      setSyncedProvider(null);
    }, 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (badgeTimerRef.current !== null) {
        window.clearTimeout(badgeTimerRef.current);
      }
    };
  }, []);

  // Close menu on outside pointer-down or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleDownloadIcs = () => {
    const blob = new Blob([links.icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = links.icsFilename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setIcsSaved(true);
    announceSynced('ics');
    onIcsDownloaded?.();
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter(
      (el): el is HTMLAnchorElement | HTMLButtonElement => Boolean(el)
    );
    if (items.length === 0) return;
    const currentIdx = items.indexOf(document.activeElement as HTMLAnchorElement | HTMLButtonElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(currentIdx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      setIsOpen(false);
    }
  };

  const isSynced = syncedProvider !== null;
  const triggerLabel = isSynced ? copy.buttonSynced[syncedProvider] : copy.buttonIdle;

  const triggerClasses =
    variant === 'prominent'
      ? isSynced
        ? 'bg-[#F0F9F4] dark:bg-[#13261C] text-[#1E6B43] dark:text-[#5BD68D] border-[#1E6B43]/60'
        : 'bg-[#121417] dark:bg-[#D69E56] hover:bg-[#9A5B13] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] border-[#121417] dark:border-[#D69E56]'
      : isSynced
        ? 'bg-[#F0F9F4] dark:bg-[#13261C] text-[#1E6B43] dark:text-[#5BD68D] border-[#1E6B43]/60'
        : 'bg-white dark:bg-[#16191D] hover:bg-[#FAF7F0] dark:hover:bg-[#231D14] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13]/65 dark:border-[#D69E56]/65 hover:border-[#9A5B13] dark:hover:border-[#D69E56]';

  const menuOrigin =
    placement === 'up'
      ? isRtl
        ? 'bottom right'
        : 'bottom left'
      : isRtl
        ? 'top right'
        : 'top left';

  return (
    <div ref={containerRef} className="relative inline-block print:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-md border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${triggerClasses}`}
      >
        {isSynced ? (
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <CalendarPlus
            className={`w-3.5 h-3.5 shrink-0 ${
              variant === 'prominent'
                ? 'text-[#D69E56] dark:text-[#121417]'
                : 'text-[#9A5B13] dark:text-[#F2B766]'
            }`}
            aria-hidden="true"
          />
        )}
        <span>{triggerLabel}</span>
        <motion.span
          aria-hidden="true"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 420, damping: 28 }
          }
          className="inline-flex items-center"
        >
          <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
        </motion.span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={copy.menuAria}
            onKeyDown={handleMenuKeyDown}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: placement === 'up' ? 6 : -6 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: placement === 'up' ? 4 : -4 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.18, ease: EDITORIAL_EASE }
            }
            style={{ transformOrigin: menuOrigin }}
            className={`absolute z-40 start-0 w-[276px] sm:w-[296px] max-w-[calc(100vw-3rem)] rounded-lg border border-[#D9D8D0] dark:border-[#323740] bg-white dark:bg-[#16191D] shadow-xl overflow-hidden ${
              placement === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            {/* Quiet Event Slot Summary Header */}
            <div className="px-3.5 py-2.5 bg-[#FAF9F5] dark:bg-[#12151A] border-b border-[#E6E5DE] dark:border-[#252A33]">
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                  {links.isScheduledSlot ? copy.scheduledHeader : copy.followupHeader}
                </span>
                <span className="font-mono text-[#525866] dark:text-[#9CA3AF] tabular-nums shrink-0">
                  {copy.durationLabel(links.durationMinutes)}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] font-mono text-[#121417] dark:text-[#F7F7F4] tabular-nums truncate">
                {links.summaryWindowLabel}
              </div>
            </div>

            {/* Calendar Provider Options */}
            <div className="p-1.5 space-y-0.5">
              <a
                ref={(el) => {
                  itemRefs.current[0] = el;
                }}
                role="menuitem"
                href={links.googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  announceSynced('google');
                  setIsOpen(false);
                }}
                className="group flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-start hover:bg-[#FAF7F0] dark:hover:bg-[#231D14] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E6E5DE] dark:border-[#2E333C] flex items-center justify-center shrink-0">
                    <GoogleCalendarMark />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-tight">
                      {copy.googleLabel}
                    </span>
                    <span className="block text-[10.5px] text-[#525866] dark:text-[#A5ACB8] truncate mt-0.5">
                      {copy.googleSub}
                    </span>
                  </span>
                </span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-[#848A96] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] shrink-0"
                  aria-label={copy.opensNewTab}
                />
              </a>

              <a
                ref={(el) => {
                  itemRefs.current[1] = el;
                }}
                role="menuitem"
                href={links.outlookPersonalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  announceSynced('outlook-live');
                  setIsOpen(false);
                }}
                className="group flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-start hover:bg-[#FAF7F0] dark:hover:bg-[#231D14] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E6E5DE] dark:border-[#2E333C] flex items-center justify-center shrink-0">
                    <OutlookCalendarMark />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-tight">
                      {copy.outlookLiveLabel}
                    </span>
                    <span className="block text-[10.5px] text-[#525866] dark:text-[#A5ACB8] truncate mt-0.5">
                      {copy.outlookLiveSub}
                    </span>
                  </span>
                </span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-[#848A96] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] shrink-0"
                  aria-label={copy.opensNewTab}
                />
              </a>

              <a
                ref={(el) => {
                  itemRefs.current[2] = el;
                }}
                role="menuitem"
                href={links.outlookOfficeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  announceSynced('outlook-office');
                  setIsOpen(false);
                }}
                className="group flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-start hover:bg-[#FAF7F0] dark:hover:bg-[#231D14] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E6E5DE] dark:border-[#2E333C] flex items-center justify-center shrink-0">
                    <OutlookCalendarMark />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-tight">
                      {copy.outlookOfficeLabel}
                    </span>
                    <span className="block text-[10.5px] text-[#525866] dark:text-[#A5ACB8] truncate mt-0.5">
                      {copy.outlookOfficeSub}
                    </span>
                  </span>
                </span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-[#848A96] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] shrink-0"
                  aria-label={copy.opensNewTab}
                />
              </a>

              <div className="my-1 border-t border-[#EBEAE4] dark:border-[#252A33]" role="separator" />

              <button
                ref={(el) => {
                  itemRefs.current[3] = el;
                }}
                type="button"
                role="menuitem"
                onClick={handleDownloadIcs}
                className="group w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-start hover:bg-[#FAF7F0] dark:hover:bg-[#231D14] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E6E5DE] dark:border-[#2E333C] flex items-center justify-center shrink-0">
                    {icsSaved ? (
                      <Check
                        className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    ) : (
                      <Download
                        className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-tight">
                      {copy.icsLabel}
                    </span>
                    <span
                      className={`block text-[10.5px] truncate mt-0.5 ${
                        icsSaved
                          ? 'text-[#1E6B43] dark:text-[#5BD68D] font-medium'
                          : 'text-[#525866] dark:text-[#A5ACB8]'
                      }`}
                    >
                      {icsSaved ? copy.icsDoneSub : copy.icsSub}
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
