import { FormEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Download,
  FileDown,
  FileText,
  History,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  QrCode,
  RotateCcw,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  CAREERS_CONTACT,
  CatalogItem,
  DIRECTOR_CONTACT,
  DIVISION_ESTIMATE_BENCHMARKS,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useCurrency } from '../currency/CurrencyContext';
import { CURRENCY_META, CurrencyCode, formatEstimateRange } from '../utils/currency';
import { CurrencyToggle } from './CurrencyToggle';
import { ContactDetailsMarquee } from './ContactDetailsMarquee';
import { DivisionHeadQrCard } from './DivisionHeadQrCard';
import { WebsiteQrCard } from './WebsiteQrCard';
import {
  BookedAppointmentSelection,
  DivisionAppointmentCalendar,
  generateAppointmentIcs,
} from './DivisionAppointmentCalendar';
import {
  ConsultationRoiVisualizer,
  RoiProjectionSnapshot,
} from './ConsultationRoiVisualizer';
import { ReceiptConfettiBurst } from './ReceiptConfettiBurst';
import {
  InquirySubmissionProgress,
  InquirySubmissionTopBar,
  SubmissionStage,
  getSubmissionProgressFraction,
  getSubmitButtonStageLabel,
} from './InquirySubmissionProgress';
import {
  INQUIRY_HISTORY_STORAGE_KEY,
  InquiryHistoryPanel,
  StoredInquiryDivision,
  StoredInquiryRecord,
  appendInquiryHistoryRecord,
  loadInquiryHistory,
  persistInquiryHistory,
  updateInquiryHistoryStatus,
} from './InquiryHistoryPanel';
import {
  InquiryStatusStage,
  InquiryStatusTracker,
  resolveDefaultInquiryStatus,
} from './InquiryStatusTracker';
import { downloadConsultationSummaryPdf } from '../utils/consultationSummaryPdf';
import {
  ConsultationStepIndicator,
  ConsultationStepNumber,
} from './ConsultationStepIndicator';
import {
  VoiceDictationButton,
  VoiceDictationStatusBar,
  useRequirementsVoiceDictation,
} from './RequirementsVoiceControl';
import {
  AppointmentDraftSelection,
  DEFAULT_CONSULTATION_TIMELINE,
  StoredConsultationDraft,
  URGENT_CALLBACK_TIMELINE,
  clearConsultationDraft,
  formatDraftSavedTime,
  hasDraftFieldContent,
  loadConsultationDraft,
  persistConsultationDraft,
} from '../utils/consultationDraftStorage';
import { CalendarSyncMenu } from './CalendarSyncMenu';
import {
  QuickInquiryTemplate,
  QuickInquiryTemplateId,
  getQuickInquiryTemplates,
  getQuickTemplateUiCopy,
} from '../utils/inquiryTemplates';

export type InquiryDivision = DivisionId | 'multi-division' | 'careers';

interface ConsultationDeskProps {
  preselectedDivision: InquiryDivision;
  preselectedItem: CatalogItem | null;
  preselectedJobRole?: string | null;
  onClearPreselectedItem: () => void;
  onClearPreselectedJobRole?: () => void;
  onOpenLiveChat: (division?: DivisionId) => void;
  urgentCallbackSignal?: number;
  isUrgentCallback?: boolean;
  onClearUrgentCallback?: () => void;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  requirements?: string;
}

interface SubmittedReceipt {
  referenceId: string;
  fullName: string;
  organization?: string;
  division: InquiryDivision;
  divisionLabel: string;
  email: string;
  phone: string;
  timeline: string;
  requirements: string;
  itemRef?: string;
  selectedItem?: CatalogItem | null;
  jobRole?: string | null;
  estimatedScope?: string;
  currencyCode?: CurrencyCode;
  appointment?: BookedAppointmentSelection;
  roiProjection?: RoiProjectionSnapshot;
  roiWasAttached?: boolean;
  isUrgentCallback?: boolean;
  submittedAtIso: string;
  status: InquiryStatusStage;
  statusUpdatedAtIso: string;
}

const DIVISION_LABELS: Record<InquiryDivision, string> = {
  manpower: 'Manpower Solutions',
  'real-estate': 'Real Estate Advisory',
  'premium-cars': 'Premium Cars',
  exports: 'Exports, Dry Fruits Import & Global Supply',
  'multi-division': 'Multi-Division Partnership',
  careers: 'Careers in Mahi Group',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ContactDetailPanelKey = 'offices' | 'desks' | 'qrCodes';

interface SmoothHeightPanelProps {
  id: string;
  isOpen: boolean;
  reducedMotion: boolean;
  labelledBy?: string;
  children: ReactNode;
}

function SmoothHeightPanel({
  id,
  isOpen,
  reducedMotion,
  labelledBy,
  children,
}: SmoothHeightPanelProps) {
  return (
    <>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={id}
            role="region"
            aria-labelledby={labelledBy}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: {
                duration: reducedMotion ? 0.01 : 0.38,
                ease: [0.22, 1, 0.36, 1],
              },
              opacity: {
                duration: reducedMotion ? 0.01 : 0.24,
                ease: 'easeOut',
              },
            }}
            className="overflow-hidden will-change-[height,opacity]"
          >
            <motion.div
              initial={reducedMotion ? false : { y: -6 }}
              animate={{ y: 0 }}
              exit={reducedMotion ? undefined : { y: -4 }}
              transition={{
                duration: reducedMotion ? 0.01 : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {children}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {!isOpen && (
        <div className="hidden print:block" aria-hidden="true">
          {children}
        </div>
      )}
    </>
  );
}

export function ConsultationDesk({
  preselectedDivision,
  preselectedItem,
  preselectedJobRole,
  onClearPreselectedItem,
  onClearPreselectedJobRole,
  onOpenLiveChat,
  urgentCallbackSignal = 0,
  isUrgentCallback = false,
  onClearUrgentCallback,
}: ConsultationDeskProps) {
  const [initialDraft] = useState<StoredConsultationDraft | null>(() => loadConsultationDraft());
  const [division, setDivision] = useState<InquiryDivision>(
    () => initialDraft?.division ?? preselectedDivision
  );
  const [fullName, setFullName] = useState(() => initialDraft?.fullName ?? '');
  const [organization, setOrganization] = useState(() => initialDraft?.organization ?? '');
  const [email, setEmail] = useState(() => initialDraft?.email ?? '');
  const [phone, setPhone] = useState(() => initialDraft?.phone ?? '');
  const [timeline, setTimeline] = useState(
    () => initialDraft?.timeline ?? DEFAULT_CONSULTATION_TIMELINE
  );
  const [requirements, setRequirements] = useState(() => initialDraft?.requirements ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [appointment, setAppointment] = useState<BookedAppointmentSelection | null>(null);
  const [calendarInitialDraft, setCalendarInitialDraft] =
    useState<AppointmentDraftSelection | null>(() => initialDraft?.appointmentDraft ?? null);
  const [calendarResetKey, setCalendarResetKey] = useState(0);
  const [icsDownloaded, setIcsDownloaded] = useState(false);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfDownloaded, setPdfDownloaded] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [lastPdfFilename, setLastPdfFilename] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [submissionStage, setSubmissionStage] = useState<SubmissionStage>('idle');
  const [activeDeskTab, setActiveDeskTab] = useState<'new' | 'history'>('new');
  const [inquiryHistory, setInquiryHistory] = useState<StoredInquiryRecord[]>(() =>
    loadInquiryHistory()
  );
  const [attachedProjection, setAttachedProjection] = useState<RoiProjectionSnapshot | null>(
    () => initialDraft?.attachedProjection ?? null
  );
  const [liveRoiSnapshot, setLiveRoiSnapshot] = useState<RoiProjectionSnapshot | null>(null);
  const [focusedStep, setFocusedStep] = useState<1 | 2 | null>(
    () => initialDraft?.focusedStep ?? null
  );
  const [restoredDraftAtIso, setRestoredDraftAtIso] = useState<string | null>(
    () => initialDraft?.updatedAtIso ?? null
  );
  const [draftSavedAtIso, setDraftSavedAtIso] = useState<string | null>(
    () => initialDraft?.updatedAtIso ?? null
  );
  const [draftSaveState, setDraftSaveState] = useState<'idle' | 'saving' | 'saved'>(() =>
    initialDraft ? 'saved' : 'idle'
  );
  const [clearedDraftBackup, setClearedDraftBackup] = useState<StoredConsultationDraft | null>(
    null
  );
  const [activeTemplateId, setActiveTemplateId] = useState<QuickInquiryTemplateId | null>(null);
  const [preTemplateBackup, setPreTemplateBackup] = useState<{
    division: InquiryDivision;
    timeline: string;
    requirements: string;
  } | null>(null);
  const [, setDraftTimeTick] = useState(0);
  const fullNameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const requirementsInputRef = useRef<HTMLTextAreaElement | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);
  const submitTimersRef = useRef<number[]>([]);
  const pdfTimerRef = useRef<number | null>(null);
  const draftSaveTimerRef = useRef<number | null>(null);
  const undoClearTimerRef = useRef<number | null>(null);
  const didMountDraftEffectRef = useRef(false);
  const hasPendingDraftWriteRef = useRef(false);
  const prevPreselectedDivisionRef = useRef<InquiryDivision>(preselectedDivision);
  const lastHandledCallbackSignalRef = useRef<number>(urgentCallbackSignal);
  const { t, language } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [detailPanels, setDetailPanels] = useState<Record<ContactDetailPanelKey, boolean>>({
    offices: false,
    desks: false,
    qrCodes: false,
  });

  const openDetailPanelCount =
    (detailPanels.offices ? 1 : 0) +
    (detailPanels.desks ? 1 : 0) +
    (detailPanels.qrCodes ? 1 : 0);
  const allDetailPanelsOpen = openDetailPanelCount === 3;

  const toggleDetailPanel = useCallback((panel: ContactDetailPanelKey) => {
    setDetailPanels((prev) => ({ ...prev, [panel]: !prev[panel] }));
  }, []);

  const toggleAllDetailPanels = useCallback(() => {
    setDetailPanels((prev) => {
      const nextOpen = !(prev.offices && prev.desks && prev.qrCodes);
      return {
        offices: nextOpen,
        desks: nextOpen,
        qrCodes: nextOpen,
      };
    });
  }, []);

  const detailCopy =
    language === 'hi'
      ? {
          sectionHeading: 'विस्तृत संपर्क जानकारी',
          expandAll: 'सभी विवरण खोलें',
          collapseAll: 'विवरण समेटें',
          openCount: `${openDetailPanelCount}/3 खुले`,
          officesTitle: 'वैश्विक कार्यालय',
          officesSummary: 'दुबई (UAE) और भारत मुख्यालय · GSTIN व समय',
          desksTitle: 'प्रत्यक्ष विभाग और करियर डेस्क',
          desksSummary: '5 डेस्क · एक्सपोर्ट्स, दुबई, कार्स, रियल एस्टेट, करियर',
          qrTitle: 'स्कैन करने योग्य QR और vCard कोड',
          qrSummary: 'डिवीज़न प्रमुख vCard और आधिकारिक वेबसाइट QR',
          viewDetails: 'खोलें',
          hideDetails: 'बंद करें',
        }
      : language === 'ar'
        ? {
            sectionHeading: 'معلومات الاتصال التفصيلية',
            expandAll: 'توسيع جميع التفاصيل',
            collapseAll: 'طيّ التفاصيل',
            openCount: `${openDetailPanelCount}/3 مفتوحة`,
            officesTitle: 'المكاتب العالمية',
            officesSummary: 'مكتب دبي والمقر الرئيسي في الهند · ساعات العمل و GSTIN',
            desksTitle: 'مكاتب الأقسام والوظائف المباشرة',
            desksSummary: '5 مكاتب · التصدير، دبي، السيارات، العقارات، الوظائف',
            qrTitle: 'رموز QR وبطاقات الاتصال الرقمية',
            qrSummary: 'بطاقة رئيس القسم والموقع الرسمي',
            viewDetails: 'عرض',
            hideDetails: 'إخفاء',
          }
        : {
            sectionHeading: 'Detailed Contact Information',
            expandAll: 'Expand all details',
            collapseAll: 'Collapse details',
            openCount: `${openDetailPanelCount}/3 open`,
            officesTitle: 'Global Offices',
            officesSummary: 'Dubai UAE & India HQ · GSTIN & hours',
            desksTitle: 'Direct Division & Careers Desks',
            desksSummary: '5 desks · Exports, Dubai, Cars, Realty & Careers',
            qrTitle: 'Scannable QR & vCard Codes',
            qrSummary: 'Division head vCard & official website QR',
            viewDetails: 'View',
            hideDetails: 'Hide',
          };

  const urgentCallbackActive = isUrgentCallback || timeline === URGENT_CALLBACK_TIMELINE;

  const isSubmitting =
    submissionStage === 'validating' ||
    submissionStage === 'transmitting' ||
    submissionStage === 'confirming';

  const isNameValid = fullName.trim().length >= 2;
  const isEmailValid = EMAIL_PATTERN.test(email.trim());
  const phoneDigitsCount = phone.replace(/\D/g, '').length;
  const isPhoneValid = phoneDigitsCount >= 7 && phoneDigitsCount <= 15;
  const contactCompletedCount =
    (isNameValid ? 1 : 0) + (isEmailValid ? 1 : 0) + (isPhoneValid ? 1 : 0);
  const requirementsTrimLength = requirements.trim().length;

  const handleSelectProgressStep = useCallback(
    (step: ConsultationStepNumber) => {
      if (isSubmitting || receipt) return;
      const scrollBehavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
      if (step === 1) {
        setFocusedStep(1);
        const target = !isNameValid
          ? fullNameInputRef.current
          : !isEmailValid
            ? emailInputRef.current
            : !isPhoneValid
              ? phoneInputRef.current
              : fullNameInputRef.current;
        target?.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        target?.focus({ preventScroll: true });
      } else if (step === 2) {
        setFocusedStep(2);
        const target = requirementsInputRef.current;
        target?.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        target?.focus({ preventScroll: true });
      } else {
        setFocusedStep(null);
        const target = submitButtonRef.current;
        target?.scrollIntoView({ behavior: scrollBehavior, block: 'center' });
        target?.focus({ preventScroll: true });
      }
    },
    [isEmailValid, isNameValid, isPhoneValid, isSubmitting, prefersReducedMotion, receipt]
  );

  const clearSubmissionTimers = useCallback(() => {
    submitTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    submitTimersRef.current = [];
  }, []);

  useEffect(() => clearSubmissionTimers, [clearSubmissionTimers]);

  // Keep inquiry history synchronized across multiple open tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === INQUIRY_HISTORY_STORAGE_KEY || event.key === null) {
        const refreshed = loadInquiryHistory();
        setInquiryHistory(refreshed);
        setReceipt((prev) => {
          if (!prev) return prev;
          const match = refreshed.find((item) => item.referenceId === prev.referenceId);
          if (!match?.status || match.status === prev.status) return prev;
          return {
            ...prev,
            status: match.status,
            statusUpdatedAtIso: match.statusUpdatedAtIso ?? prev.statusUpdatedAtIso,
          };
        });
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleUpdateInquiryStatus = useCallback(
    (referenceId: string, nextStatus: InquiryStatusStage) => {
      const updatedList = updateInquiryHistoryStatus(referenceId, nextStatus);
      setInquiryHistory(updatedList);
      const updatedRecord = updatedList.find((item) => item.referenceId === referenceId);
      const nextTimestamp = updatedRecord?.statusUpdatedAtIso ?? new Date().toISOString();
      setReceipt((prev) =>
        prev && prev.referenceId === referenceId
          ? { ...prev, status: nextStatus, statusUpdatedAtIso: nextTimestamp }
          : prev
      );
    },
    []
  );

  const clearFieldError = useCallback((field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setSubmissionStage((prev) => (prev === 'validation-failed' ? 'idle' : prev));
  }, []);

  const handleVoiceRequirementsChange = useCallback(
    (nextValue: string) => {
      setRequirements(nextValue);
      clearFieldError('requirements');
    },
    [clearFieldError]
  );

  const handleVoiceSessionStart = useCallback(() => {
    setFocusedStep(2);
  }, []);

  const requirementsVoice = useRequirementsVoiceDictation({
    value: requirements,
    onChangeValue: handleVoiceRequirementsChange,
    uiLanguage: language,
    disabled: isSubmitting || activeDeskTab !== 'new' || Boolean(receipt),
    onSessionStart: handleVoiceSessionStart,
  });

  const activeEstimateRange =
    preselectedItem?.estimateRangeInr ?? DIVISION_ESTIMATE_BENCHMARKS[division];

  const handleAppointmentChange = useCallback((selection: BookedAppointmentSelection) => {
    setAppointment(selection);
  }, []);

  const handleAttachProjection = useCallback(
    (snapshot: RoiProjectionSnapshot) => {
      clearSubmissionTimers();
      setSubmissionStage('idle');
      setActiveDeskTab('new');
      setAttachedProjection(snapshot);
      setReceipt(null);
      setErrors((prev) => ({ ...prev, requirements: undefined }));
      setDivision(snapshot.track === 'combined' ? 'multi-division' : snapshot.track);
      setRequirements((prev) => {
        const stripped = prev
          .replace(/\[Projected ROI Attached —[\s\S]*?(?=\n\n|$)/g, '')
          .trim();
        return stripped ? `${stripped}\n\n${snapshot.briefText}` : snapshot.briefText;
      });
      formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        if (fullNameInputRef.current && fullNameInputRef.current.value.trim() === '') {
          fullNameInputRef.current.focus({ preventScroll: true });
        }
      }, 320);
    },
    [clearSubmissionTimers]
  );

  // Only override division when the parent prop actively changes after mount (preserves restored draft division on reload)
  useEffect(() => {
    if (prevPreselectedDivisionRef.current !== preselectedDivision) {
      prevPreselectedDivisionRef.current = preselectedDivision;
      setDivision(preselectedDivision);
    }
  }, [preselectedDivision]);

  // Activate urgent callback priority when triggered from Footer one-click CTA
  useEffect(() => {
    if (urgentCallbackSignal === 0 || urgentCallbackSignal === lastHandledCallbackSignalRef.current) {
      return;
    }
    lastHandledCallbackSignalRef.current = urgentCallbackSignal;

    clearSubmissionTimers();
    setSubmissionStage('idle');
    setActiveDeskTab('new');
    setReceipt(null);
    setTimeline(URGENT_CALLBACK_TIMELINE);
    setFocusedStep(1);
    setErrors((prev) => ({ ...prev, requirements: undefined }));

    setRequirements((prev) => {
      const trimmed = prev.trim();
      const urgentPrefix = '[URGENT CALLBACK]';
      if (!trimmed) {
        if (language === 'hi') {
          return `${urgentPrefix} कृपया मेरी पूछताछ के संबंध में यथाशीघ्र कॉल बैक करें।`;
        }
        if (language === 'ar') {
          return `${urgentPrefix} يرجى معاودة الاتصال بي في أقرب وقت ممكن بخصوص استفساري.`;
        }
        return `${urgentPrefix} Please call me back at the earliest convenience regarding my inquiry.`;
      }
      if (trimmed.toUpperCase().startsWith(urgentPrefix)) {
        return prev;
      }
      return `${urgentPrefix} ${trimmed}`;
    });

    const focusTimer = window.setTimeout(() => {
      const hasName = Boolean(fullNameInputRef.current?.value.trim());
      const hasPhone = Boolean(phoneInputRef.current?.value.trim());
      const hasEmail = Boolean(emailInputRef.current?.value.trim());
      const targetEl = !hasPhone && hasName
        ? phoneInputRef.current
        : !hasName
          ? fullNameInputRef.current
          : !hasEmail
            ? emailInputRef.current
            : submitButtonRef.current;
      targetEl?.focus({ preventScroll: true });
    }, 340);

    return () => window.clearTimeout(focusTimer);
  }, [urgentCallbackSignal, clearSubmissionTimers, language]);

  const handleDismissUrgentCallback = useCallback(() => {
    if (timeline === URGENT_CALLBACK_TIMELINE) {
      setTimeline(DEFAULT_CONSULTATION_TIMELINE);
    }
    setRequirements((prev) => {
      const trimmed = prev.trim();
      const defaultEn = '[URGENT CALLBACK] Please call me back at the earliest convenience regarding my inquiry.';
      const defaultHi = '[URGENT CALLBACK] कृपया मेरी पूछताछ के संबंध में यथाशीघ्र कॉल बैक करें।';
      const defaultAr = '[URGENT CALLBACK] يرجى معاودة الاتصال بي في أقرب وقت ممكن بخصوص استفساري.';
      if (trimmed === defaultEn || trimmed === defaultHi || trimmed === defaultAr) {
        return '';
      }
      return prev.replace(/^\[URGENT CALLBACK\]\s*/i, '');
    });
    onClearUrgentCallback?.();
  }, [onClearUrgentCallback, timeline]);

  // Keep latest draft snapshot ref updated for synchronous flush on accidental page refresh
  const latestDraftSnapshotRef = useRef<{
    hasContent: boolean;
    receiptActive: boolean;
    build: () => StoredConsultationDraft;
  }>({
    hasContent: false,
    receiptActive: false,
    build: () => ({
      version: 1,
      updatedAtIso: new Date().toISOString(),
      division,
      fullName,
      organization,
      email,
      phone,
      timeline,
      requirements,
      focusedStep,
      attachedProjection,
      appointmentDraft: null,
    }),
  });

  const currentAppointmentDraft: AppointmentDraftSelection | null = appointment
    ? {
        enabled: appointment.enabled,
        dateIso: appointment.dateIso,
        slotId: appointment.slotId,
        meetingMode: appointment.meetingMode,
      }
    : calendarInitialDraft;

  const hasCurrentDraftContent = hasDraftFieldContent({
    fullName,
    organization,
    email,
    phone,
    requirements,
    timeline,
    attachedProjection,
  });

  latestDraftSnapshotRef.current = {
    hasContent: hasCurrentDraftContent,
    receiptActive: Boolean(receipt),
    build: () => ({
      version: 1,
      updatedAtIso: new Date().toISOString(),
      division,
      fullName,
      organization,
      email,
      phone,
      timeline,
      requirements,
      focusedStep,
      attachedProjection,
      appointmentDraft: currentAppointmentDraft,
    }),
  };

  // Debounced auto-save to localStorage whenever inquiry progress changes
  useEffect(() => {
    if (!didMountDraftEffectRef.current) {
      didMountDraftEffectRef.current = true;
      return;
    }
    if (receipt) return;

    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }

    if (!hasCurrentDraftContent) {
      hasPendingDraftWriteRef.current = false;
      clearConsultationDraft();
      setDraftSavedAtIso(null);
      setDraftSaveState('idle');
      return;
    }

    hasPendingDraftWriteRef.current = true;
    setDraftSaveState('saving');
    setClearedDraftBackup(null);

    draftSaveTimerRef.current = window.setTimeout(() => {
      draftSaveTimerRef.current = null;
      const snapshot = latestDraftSnapshotRef.current;
      if (snapshot.receiptActive || !snapshot.hasContent) {
        hasPendingDraftWriteRef.current = false;
        return;
      }
      const nextDraft = snapshot.build();
      if (persistConsultationDraft(nextDraft)) {
        setDraftSavedAtIso(nextDraft.updatedAtIso);
        setDraftSaveState('saved');
      } else {
        setDraftSaveState('idle');
      }
      hasPendingDraftWriteRef.current = false;
    }, 350);

    return () => {
      if (draftSaveTimerRef.current !== null) {
        window.clearTimeout(draftSaveTimerRef.current);
        draftSaveTimerRef.current = null;
      }
    };
  }, [
    division,
    fullName,
    organization,
    email,
    phone,
    timeline,
    requirements,
    focusedStep,
    attachedProjection,
    appointment?.enabled,
    appointment?.dateIso,
    appointment?.slotId,
    appointment?.meetingMode,
    hasCurrentDraftContent,
    receipt,
  ]);

  // Flush any pending draft immediately if the user refreshes, closes, or backgrounds the tab
  useEffect(() => {
    const flushDraftNow = () => {
      const snapshot = latestDraftSnapshotRef.current;
      if (snapshot.receiptActive || !snapshot.hasContent) return;
      if (hasPendingDraftWriteRef.current) {
        persistConsultationDraft(snapshot.build());
        hasPendingDraftWriteRef.current = false;
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDraftNow();
      }
    };
    window.addEventListener('pagehide', flushDraftNow);
    window.addEventListener('beforeunload', flushDraftNow);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', flushDraftNow);
      window.removeEventListener('beforeunload', flushDraftNow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (undoClearTimerRef.current !== null) {
        window.clearTimeout(undoClearTimerRef.current);
      }
    };
  }, []);

  // Keep relative saved timestamp fresh while a draft indicator is visible
  useEffect(() => {
    if (!draftSavedAtIso && !restoredDraftAtIso) return;
    const intervalId = window.setInterval(() => {
      setDraftTimeTick((n) => n + 1);
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [draftSavedAtIso, restoredDraftAtIso]);

  useEffect(() => {
    if (!preselectedItem) return;
    clearSubmissionTimers();
    setSubmissionStage('idle');
    setActiveDeskTab('new');
    setReceipt(null);
    setErrors({});
    setRequirements((prev) =>
      prev.trim() === '' || prev.startsWith('Quick Quote Request —')
        ? `Quick Quote Request — ${preselectedItem.title} (${preselectedItem.referenceCode})\nQuantity / Timeline notes: `
        : prev
    );
    const focusTimer = window.setTimeout(() => {
      fullNameInputRef.current?.focus({ preventScroll: true });
    }, 360);
    return () => window.clearTimeout(focusTimer);
  }, [preselectedItem, clearSubmissionTimers]);

  useEffect(() => {
    if (preselectedJobRole) {
      clearSubmissionTimers();
      setSubmissionStage('idle');
      setActiveDeskTab('new');
      setReceipt(null);
      setRequirements((prev) =>
        prev.trim() === '' || prev.startsWith('Applying for:')
          ? `Applying for: ${preselectedJobRole}\nExperience & key skills: `
          : prev
      );
    }
  }, [preselectedJobRole, clearSubmissionTimers]);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = 'Please enter a valid business or personal email address.';
    }
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      nextErrors.phone = 'Please enter a valid contact phone number (7–15 digits).';
    }
    if (requirements.trim().length < 10) {
      nextErrors.requirements = 'Please include brief details about your scope or requirement.';
    }
    return nextErrors;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    requirementsVoice.stopListening();
    clearSubmissionTimers();
    setErrors({});
    setSubmissionStage('validating');

    const validationErrors = validate();
    const validatingMs = prefersReducedMotion ? 90 : 420;
    const transmittingMs = prefersReducedMotion ? 110 : 720;
    const confirmingMs = prefersReducedMotion ? 80 : 320;

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const formattedScope = activeEstimateRange
      ? `${formatEstimateRange(activeEstimateRange, currency)} · ${
          t.currency.units[activeEstimateRange.unitKey]
        }`
      : undefined;

    const submittedAtIso = new Date().toISOString();
    const bookedAppointment = appointment && appointment.enabled ? appointment : undefined;
    const initialStatus = resolveDefaultInquiryStatus({
      hasAppointment: Boolean(bookedAppointment),
    });

    const nextReceipt: SubmittedReceipt = {
      referenceId: `ME-2026-${randomSuffix}`,
      fullName: fullName.trim(),
      organization: organization.trim() || undefined,
      division,
      divisionLabel: DIVISION_LABELS[division],
      email: email.trim(),
      phone: phone.trim(),
      timeline,
      requirements: requirements.trim(),
      itemRef: preselectedItem
        ? `${preselectedItem.referenceCode} — ${preselectedItem.title}`
        : undefined,
      selectedItem: preselectedItem,
      jobRole: preselectedJobRole ?? null,
      estimatedScope: formattedScope,
      currencyCode: currency,
      appointment: bookedAppointment,
      roiProjection: attachedProjection ?? liveRoiSnapshot ?? undefined,
      roiWasAttached: Boolean(attachedProjection),
      isUrgentCallback: urgentCallbackActive,
      submittedAtIso,
      status: initialStatus,
      statusUpdatedAtIso: submittedAtIso,
    };

    const validationTimer = window.setTimeout(() => {
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        setSubmissionStage('validation-failed');

        const firstInvalidId = validationErrors.fullName
          ? 'contact-name'
          : validationErrors.email
            ? 'contact-email'
            : validationErrors.phone
              ? 'contact-phone'
              : 'contact-requirements';

        window.requestAnimationFrame(() => {
          const invalidEl = document.getElementById(firstInvalidId);
          invalidEl?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'center',
          });
          invalidEl?.focus({ preventScroll: true });
        });

        const dismissErrorTimer = window.setTimeout(() => {
          setSubmissionStage((prev) => (prev === 'validation-failed' ? 'idle' : prev));
        }, 3800);
        submitTimersRef.current.push(dismissErrorTimer);
        return;
      }

      setSubmissionStage('transmitting');

      const confirmTimer = window.setTimeout(() => {
        setSubmissionStage('confirming');

        const completeTimer = window.setTimeout(() => {
          setIcsDownloaded(false);
          setReceipt(nextReceipt);
          setPdfDownloaded(false);
          setSubmissionStage('idle');
          if (draftSaveTimerRef.current !== null) {
            window.clearTimeout(draftSaveTimerRef.current);
            draftSaveTimerRef.current = null;
          }
          hasPendingDraftWriteRef.current = false;
          clearConsultationDraft();
          setRestoredDraftAtIso(null);
          setDraftSavedAtIso(null);
          setDraftSaveState('idle');
          setClearedDraftBackup(null);
          setActiveTemplateId(null);
          setPreTemplateBackup(null);
          onClearUrgentCallback?.();

          const savedList = appendInquiryHistoryRecord({
            referenceId: nextReceipt.referenceId,
            submittedAtIso: nextReceipt.submittedAtIso,
            division: nextReceipt.division,
            divisionLabel: nextReceipt.divisionLabel,
            fullName: nextReceipt.fullName,
            organization: nextReceipt.organization,
            email: nextReceipt.email,
            phone: nextReceipt.phone,
            timeline: nextReceipt.timeline,
            requirements: nextReceipt.requirements,
            itemRef: nextReceipt.itemRef,
            jobRole: nextReceipt.jobRole,
            estimatedScope: nextReceipt.estimatedScope,
            currencyCode: nextReceipt.currencyCode,
            appointmentSummary: nextReceipt.appointment
              ? `${nextReceipt.appointment.dateLabel} · ${nextReceipt.appointment.slotLabel} (${nextReceipt.appointment.timezoneLabel}) — ${t.consultation.calendar.modes[nextReceipt.appointment.meetingMode]}`
              : undefined,
            roiSummary: nextReceipt.roiProjection
              ? {
                  trackLabel: nextReceipt.roiProjection.trackLabel,
                  headlineMetric: nextReceipt.roiProjection.headlineMetric,
                  roiPctLabel: nextReceipt.roiProjection.roiPctLabel,
                }
              : undefined,
            status: nextReceipt.status,
            statusUpdatedAtIso: nextReceipt.statusUpdatedAtIso,
            isUrgentCallback: nextReceipt.isUrgentCallback,
          });
          setInquiryHistory(savedList);

          window.requestAnimationFrame(() => {
            formCardRef.current?.scrollIntoView({
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
              block: 'nearest',
            });
          });
        }, confirmingMs);
        submitTimersRef.current.push(completeTimer);
      }, transmittingMs);
      submitTimersRef.current.push(confirmTimer);
    }, validatingMs);

    submitTimersRef.current.push(validationTimer);
  };

  const handleDownloadIcs = () => {
    if (!receipt?.appointment) return;
    const icsContent = generateAppointmentIcs({
      referenceId: receipt.referenceId,
      fullName: receipt.fullName,
      email: receipt.email,
      divisionLabel: receipt.divisionLabel,
      appointment: receipt.appointment,
    });
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Mahi-Group-${receipt.referenceId}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIcsDownloaded(true);
  };

  useEffect(() => {
    return () => {
      if (pdfTimerRef.current !== null) {
        window.clearTimeout(pdfTimerRef.current);
      }
    };
  }, []);

  const handleDownloadSummaryPdf = async () => {
    if (pdfGenerating) return;
    setPdfGenerating(true);
    setPdfError(null);
    if (pdfTimerRef.current !== null) {
      window.clearTimeout(pdfTimerRef.current);
      pdfTimerRef.current = null;
    }
    try {
      let savedName: string;
      if (receipt) {
        savedName = await downloadConsultationSummaryPdf({
          isSubmitted: true,
          referenceId: receipt.referenceId,
          division: receipt.division,
          divisionLabel: receipt.divisionLabel,
          fullName: receipt.fullName,
          organization: receipt.organization,
          email: receipt.email,
          phone: receipt.phone,
          timeline: receipt.timeline,
          requirements: receipt.requirements,
          selectedItem: receipt.selectedItem,
          selectedItemLabel: receipt.itemRef,
          jobRole: receipt.jobRole,
          estimatedScope: receipt.estimatedScope,
          currency: receipt.currencyCode ?? currency,
          appointment: receipt.appointment,
          roiProjection: receipt.roiProjection,
          roiIsAttached: receipt.roiWasAttached,
        });
      } else {
        const draftScope = activeEstimateRange
          ? `${formatEstimateRange(activeEstimateRange, currency)} · ${
              t.currency.units[activeEstimateRange.unitKey]
            }`
          : undefined;
        savedName = await downloadConsultationSummaryPdf({
          isSubmitted: false,
          division,
          divisionLabel: DIVISION_LABELS[division],
          fullName: fullName.trim() || undefined,
          organization: organization.trim() || undefined,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          timeline,
          requirements: requirements.trim() || undefined,
          selectedItem: preselectedItem,
          jobRole: preselectedJobRole ?? null,
          estimatedScope: draftScope,
          currency,
          appointment: appointment && appointment.enabled ? appointment : undefined,
          roiProjection: attachedProjection ?? liveRoiSnapshot ?? undefined,
          roiIsAttached: Boolean(attachedProjection),
        });
      }
      setLastPdfFilename(savedName);
      setPdfDownloaded(true);
      pdfTimerRef.current = window.setTimeout(() => {
        pdfTimerRef.current = null;
        setPdfDownloaded(false);
      }, 3600);
    } catch {
      setPdfError(
        language === 'hi'
          ? 'PDF तैयार नहीं हो सकी। कृपया पुनः प्रयास करें।'
          : language === 'ar'
            ? 'تعذر إنشاء ملف PDF. يرجى المحاولة مرة أخرى.'
            : 'Could not generate the PDF summary. Please try again.'
      );
    } finally {
      setPdfGenerating(false);
    }
  };

  const downloadSummaryLabel = pdfGenerating
    ? language === 'hi'
      ? 'PDF तैयार हो रही है...'
      : language === 'ar'
        ? 'جارٍ إنشاء PDF...'
        : 'Generating PDF...'
    : pdfDownloaded
      ? language === 'hi'
        ? 'सारांश PDF डाउनलोड हुआ'
        : language === 'ar'
          ? 'تم تحميل الملخص'
          : 'Inquiry Summary Saved'
      : language === 'hi'
        ? 'पूछताछ सारांश डाउनलोड करें (PDF)'
        : language === 'ar'
          ? 'تحميل ملخص الاستفسار (PDF)'
          : 'Download Inquiry Summary';

  const handleReset = () => {
    requirementsVoice.stopListening({ silent: true });
    requirementsVoice.clearFeedback();
    clearSubmissionTimers();
    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }
    if (undoClearTimerRef.current !== null) {
      window.clearTimeout(undoClearTimerRef.current);
      undoClearTimerRef.current = null;
    }
    hasPendingDraftWriteRef.current = false;
    clearConsultationDraft();
    setRestoredDraftAtIso(null);
    setDraftSavedAtIso(null);
    setDraftSaveState('idle');
    setClearedDraftBackup(null);
    setSubmissionStage('idle');
    setReceipt(null);
    setIcsDownloaded(false);
    setPdfDownloaded(false);
    setPdfError(null);
    setLastPdfFilename(null);
    setFullName('');
    setOrganization('');
    setEmail('');
    setPhone('');
    setTimeline(DEFAULT_CONSULTATION_TIMELINE);
    setRequirements('');
    setAttachedProjection(null);
    setFocusedStep(null);
    setActiveTemplateId(null);
    setPreTemplateBackup(null);
    setCalendarInitialDraft(null);
    setCalendarResetKey((k) => k + 1);
    setErrors({});
    onClearPreselectedItem();
    onClearUrgentCallback?.();
  };

  const handleClearDraft = () => {
    const backup = latestDraftSnapshotRef.current.hasContent
      ? latestDraftSnapshotRef.current.build()
      : null;
    requirementsVoice.stopListening({ silent: true });
    requirementsVoice.clearFeedback();
    if (draftSaveTimerRef.current !== null) {
      window.clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }
    if (undoClearTimerRef.current !== null) {
      window.clearTimeout(undoClearTimerRef.current);
      undoClearTimerRef.current = null;
    }
    hasPendingDraftWriteRef.current = false;
    clearConsultationDraft();
    setDivision(preselectedDivision);
    onClearUrgentCallback?.();
    setFullName('');
    setOrganization('');
    setEmail('');
    setPhone('');
    setTimeline(DEFAULT_CONSULTATION_TIMELINE);
    setRequirements('');
    setAttachedProjection(null);
    setFocusedStep(null);
    setActiveTemplateId(null);
    setPreTemplateBackup(null);
    setCalendarInitialDraft(null);
    setCalendarResetKey((k) => k + 1);
    setErrors({});
    setSubmissionStage('idle');
    setRestoredDraftAtIso(null);
    setDraftSavedAtIso(null);
    setDraftSaveState('idle');
    onClearPreselectedItem();

    if (backup) {
      setClearedDraftBackup(backup);
      undoClearTimerRef.current = window.setTimeout(() => {
        undoClearTimerRef.current = null;
        setClearedDraftBackup(null);
      }, 8000);
    }
  };

  const handleUndoClearDraft = () => {
    if (!clearedDraftBackup) return;
    if (undoClearTimerRef.current !== null) {
      window.clearTimeout(undoClearTimerRef.current);
      undoClearTimerRef.current = null;
    }
    const restore = clearedDraftBackup;
    setClearedDraftBackup(null);
    setDivision(restore.division);
    setFullName(restore.fullName);
    setOrganization(restore.organization);
    setEmail(restore.email);
    setPhone(restore.phone);
    setTimeline(restore.timeline);
    setRequirements(restore.requirements);
    setAttachedProjection(restore.attachedProjection);
    setFocusedStep(restore.focusedStep);
    setActiveTemplateId(null);
    setPreTemplateBackup(null);
    setCalendarInitialDraft(restore.appointmentDraft);
    setCalendarResetKey((k) => k + 1);
    const updated: StoredConsultationDraft = {
      ...restore,
      updatedAtIso: new Date().toISOString(),
    };
    if (persistConsultationDraft(updated)) {
      setDraftSavedAtIso(updated.updatedAtIso);
      setDraftSaveState('saved');
    }
  };

  const restoredTimeLabel = restoredDraftAtIso
    ? formatDraftSavedTime(restoredDraftAtIso, language)
    : '';
  const savedTimeLabel = draftSavedAtIso
    ? formatDraftSavedTime(draftSavedAtIso, language)
    : '';

  const quickTemplates = getQuickInquiryTemplates(language);
  const quickTemplateCopy = getQuickTemplateUiCopy(language);
  const activeTemplate = activeTemplateId
    ? quickTemplates.find((item) => item.id === activeTemplateId) ?? null
    : null;

  const handleApplyQuickTemplate = useCallback(
    (tpl: QuickInquiryTemplate) => {
      if (isSubmitting) return;
      requirementsVoice.stopListening({ silent: true });
      requirementsVoice.clearFeedback();
      clearSubmissionTimers();
      clearFieldError('requirements');

      if (activeTemplateId === null && requirements.trim().length > 0) {
        setPreTemplateBackup({
          division,
          timeline,
          requirements,
        });
      }

      setDivision(tpl.division);
      if (!urgentCallbackActive) {
        setTimeline(tpl.timeline);
      }

      const nextBody = urgentCallbackActive
        ? `[URGENT CALLBACK]\n${tpl.requirements}`
        : tpl.requirements;
      setRequirements(nextBody);
      setActiveTemplateId(tpl.id);

      window.requestAnimationFrame(() => {
        const nextFocusTarget = !isNameValid
          ? fullNameInputRef.current
          : !isEmailValid
            ? emailInputRef.current
            : !isPhoneValid
              ? phoneInputRef.current
              : requirementsInputRef.current;
        nextFocusTarget?.focus({ preventScroll: true });
      });
    },
    [
      activeTemplateId,
      clearFieldError,
      clearSubmissionTimers,
      division,
      isEmailValid,
      isNameValid,
      isPhoneValid,
      isSubmitting,
      requirements,
      requirementsVoice,
      timeline,
      urgentCallbackActive,
    ]
  );

  const handleRestoreBeforeTemplate = useCallback(() => {
    if (!preTemplateBackup) return;
    setDivision(preTemplateBackup.division);
    setTimeline(preTemplateBackup.timeline);
    setRequirements(preTemplateBackup.requirements);
    setActiveTemplateId(null);
    setPreTemplateBackup(null);
    clearFieldError('requirements');
  }, [clearFieldError, preTemplateBackup]);

  const handleClearQuickTemplate = useCallback(() => {
    setActiveTemplateId(null);
    setPreTemplateBackup(null);
    setRequirements('');
    if (!urgentCallbackActive) {
      setTimeline(DEFAULT_CONSULTATION_TIMELINE);
    }
    clearFieldError('requirements');
  }, [clearFieldError, urgentCallbackActive]);

  return (
    <section
      id="contact"
      className="py-8 sm:py-10 lg:py-14 bg-white border-b border-[#E3E2DC]"
    >
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Direct Advisory Desk Info (Sticky on Desktop while scrolling form) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start space-y-6">
            <div>
              <p className="text-xs font-medium text-[#9A5B13] tracking-wide mb-2">
                {t.consultation.kicker}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#121417] text-balance mb-4">
                {t.consultation.headline}
              </h2>
              <p className="text-sm sm:text-base text-[#4B515C] leading-relaxed">
                {t.consultation.description}
              </p>
            </div>

            <div className="border-t border-[#E3E2DC] pt-6 space-y-5 text-sm">
              <div className="print-avoid-break rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] border-t-2 border-t-[#9A5B13]/80 bg-[#FAF9F5] dark:bg-[#14171C] p-4 sm:p-5">
                <div className="text-[11px] font-mono uppercase tracking-[0.1em] font-semibold text-[#9A5B13] dark:text-[#F2B766] mb-3">
                  {t.consultation.leadershipLine}
                </div>
                <div className="min-w-0 space-y-1.5">
                    <div>
                      <div className="font-display text-base font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                        {DIRECTOR_CONTACT.name}
                      </div>
                      <div className="text-xs font-medium text-[#525866] dark:text-[#CBD1DB]">
                        {DIRECTOR_CONTACT.role} · Mahi Group
                      </div>
                    </div>
                    <div className="pt-1 flex flex-col gap-0.5">
                      <a
                        href={DIRECTOR_CONTACT.phoneHref}
                        className="inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm w-fit"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                        <span dir="ltr">{DIRECTOR_CONTACT.phoneDisplay}</span>
                      </a>
                      <a
                        href={DIRECTOR_CONTACT.secondaryPhoneHref}
                        className="inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-medium text-[#121417] hover:text-[#9A5B13] transition-colors tabular-nums py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm w-fit"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                        <span dir="ltr">{DIRECTOR_CONTACT.secondaryPhoneDisplay}</span>
                      </a>
                      <a
                        href={`mailto:${DIRECTOR_CONTACT.exportsEmail}`}
                        className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#121417] hover:text-[#9A5B13] transition-colors py-0.5 break-all w-fit"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                        <span>{DIRECTOR_CONTACT.exportsEmail}</span>
                      </a>
                      <a
                        href={`mailto:${DIRECTOR_CONTACT.email}`}
                        className="inline-flex items-center gap-2 font-mono text-xs font-medium text-[#525866] hover:text-[#121417] transition-colors py-0.5 break-all w-fit"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#9A5B13]/80 shrink-0" aria-hidden="true" />
                        <span>{DIRECTOR_CONTACT.email}</span>
                      </a>
                    </div>
                    <div className="text-xs text-[#525866] pt-0.5">
                      {t.consultation.officialWebsite}{' '}
                      <a
                        href="https://www.mahi-group.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="official-website-blink font-mono font-semibold underline underline-offset-2 text-[#9A5B13] dark:text-[#F2B766] transition-colors"
                      >
                        www.mahi-group.com
                      </a>
                    </div>
                </div>
                <div className="mt-3.5 pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => onOpenLiveChat()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.consultation.liveChatDesk} · {DIRECTOR_CONTACT.secondaryPhoneDisplay}</span>
                  </button>
                  <a
                    href={DIRECTOR_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md bg-[#126032] hover:bg-[#0D4A26] text-white text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.teamDirectory.whatsappAction}</span>
                  </a>
                </div>
              </div>

              {/* Smooth Height-Animated Collapsible Contact Details */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 pt-1 print:hidden">
                  <div className="min-w-0 flex items-baseline gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-[0.09em] font-semibold text-[#525866] dark:text-[#A4ABB6]">
                      {detailCopy.sectionHeading}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#9A5B13] dark:text-[#F2B766]">
                      {detailCopy.openCount}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAllDetailPanels}
                    aria-expanded={allDetailPanelsOpen}
                    aria-controls="contact-panel-offices contact-panel-desks contact-panel-qr"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#14171C] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <ChevronsUpDown className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{allDetailPanelsOpen ? detailCopy.collapseAll : detailCopy.expandAll}</span>
                  </button>
                </div>

                <div className="rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5]/70 dark:bg-[#14171C]/85 divide-y divide-[#E3E2DC] dark:divide-[#2A2E35] overflow-hidden print:border-0 print:bg-transparent print:overflow-visible">
                  {/* Drawer 1: Global Offices (Dubai UAE & India HQ) */}
                  <div>
                    <button
                      id="contact-trigger-offices"
                      type="button"
                      onClick={() => toggleDetailPanel('offices')}
                      aria-expanded={detailPanels.offices}
                      aria-controls="contact-panel-offices"
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 min-h-[52px] text-start hover:bg-[#F3F1EA] dark:hover:bg-[#1B1F26] transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] print:hidden"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Building2
                          className={`w-4 h-4 shrink-0 mt-0.5 transition-colors duration-200 ${
                            detailPanels.offices
                              ? 'text-[#9A5B13] dark:text-[#F2B766]'
                              : 'text-[#6A707C] dark:text-[#9BA2AE] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors leading-snug">
                            {detailCopy.officesTitle}
                          </div>
                          <div className="text-[11px] text-[#525866] dark:text-[#A4ABB6] truncate mt-0.5">
                            {detailCopy.officesSummary}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] font-mono font-medium text-[#525866] dark:text-[#A4ABB6] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors">
                        <span className="hidden sm:inline">
                          {detailPanels.offices ? detailCopy.hideDetails : detailCopy.viewDetails}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] transition-transform duration-300 ease-out ${
                            detailPanels.offices ? 'rotate-180' : 'rotate-0'
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <SmoothHeightPanel
                      id="contact-panel-offices"
                      labelledBy="contact-trigger-offices"
                      isOpen={detailPanels.offices}
                      reducedMotion={prefersReducedMotion}
                    >
                      <div className="px-4 pb-4 pt-3 border-t border-[#EBEAE4] dark:border-[#242830] bg-white/80 dark:bg-[#101318]/65 space-y-4 print:px-0 print:bg-transparent">
                        <div>
                          <div className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mb-1">
                            {t.consultation.dubaiOffice}
                          </div>
                          <div className="flex items-start gap-2 text-[#121417] dark:text-[#F7F7F4]">
                            <MapPin className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5" aria-hidden="true" />
                            <div className="space-y-0.5">
                              <div className="font-display font-semibold">
                                {DUBAI_OFFICE_CONTACT.company}
                              </div>
                              <div className="text-xs text-[#4B515C] dark:text-[#CBD1DB]">
                                {DUBAI_OFFICE_CONTACT.poBox} · {DUBAI_OFFICE_CONTACT.addressLine}
                              </div>
                              <div className="text-xs font-medium text-[#121417] dark:text-[#F7F7F4]">
                                {DUBAI_OFFICE_CONTACT.cityCountry}
                              </div>
                              <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                                  {DUBAI_OFFICE_CONTACT.contactName}
                                </span>
                                <a
                                  href={DUBAI_OFFICE_CONTACT.phoneHref}
                                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                                >
                                  <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                                  <span dir="ltr">{DUBAI_OFFICE_CONTACT.phoneDisplay}</span>
                                </a>
                              </div>
                              <div className="text-xs">
                                <a
                                  href={`mailto:${DUBAI_OFFICE_CONTACT.email}`}
                                  className="font-mono text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors"
                                >
                                  {DUBAI_OFFICE_CONTACT.email}
                                </a>
                              </div>
                              <div className="pt-1.5 flex flex-wrap items-center gap-2 print:hidden">
                                <a
                                  href={DUBAI_OFFICE_CONTACT.whatsappUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="dark-keep-bg inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>{t.teamDirectory.whatsappAction}</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => onOpenLiveChat('exports')}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#1B1F26] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                                  <span>{t.footer.liveChat}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#EBEAE4] dark:border-[#242830]">
                          <div className="text-xs font-medium text-[#525866] dark:text-[#CBD1DB] mb-1">
                            {t.consultation.indiaOffice}
                          </div>
                          <div className="flex items-start gap-2 font-medium text-[#121417] dark:text-[#F7F7F4]">
                            <MapPin className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div>{OFFICE_LOCATION.line1}</div>
                              <div>{OFFICE_LOCATION.line2}</div>
                            </div>
                          </div>
                          <div className="text-xs text-[#121417] dark:text-[#F7F7F4] mt-1 ps-6">
                            <span className="text-[#525866] dark:text-[#A4ABB6]">GSTIN: </span>
                            <span className="font-mono font-medium tabular-nums">
                              {OFFICE_LOCATION.gstNumber}
                            </span>
                          </div>
                          <div className="text-xs text-[#525866] dark:text-[#A4ABB6] mt-0.5 ps-6">
                            {OFFICE_LOCATION.hours}
                          </div>
                        </div>
                      </div>
                    </SmoothHeightPanel>
                  </div>

                  {/* Drawer 2: Direct Division & Careers Desks */}
                  <div>
                    <button
                      id="contact-trigger-desks"
                      type="button"
                      onClick={() => toggleDetailPanel('desks')}
                      aria-expanded={detailPanels.desks}
                      aria-controls="contact-panel-desks"
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 min-h-[52px] text-start hover:bg-[#F3F1EA] dark:hover:bg-[#1B1F26] transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] print:hidden"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <Users
                          className={`w-4 h-4 shrink-0 mt-0.5 transition-colors duration-200 ${
                            detailPanels.desks
                              ? 'text-[#9A5B13] dark:text-[#F2B766]'
                              : 'text-[#6A707C] dark:text-[#9BA2AE] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors leading-snug">
                            {detailCopy.desksTitle}
                          </div>
                          <div className="text-[11px] text-[#525866] dark:text-[#A4ABB6] truncate mt-0.5">
                            {detailCopy.desksSummary}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] font-mono font-medium text-[#525866] dark:text-[#A4ABB6] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors">
                        <span className="hidden sm:inline">
                          {detailPanels.desks ? detailCopy.hideDetails : detailCopy.viewDetails}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] transition-transform duration-300 ease-out ${
                            detailPanels.desks ? 'rotate-180' : 'rotate-0'
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <SmoothHeightPanel
                      id="contact-panel-desks"
                      labelledBy="contact-trigger-desks"
                      isOpen={detailPanels.desks}
                      reducedMotion={prefersReducedMotion}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-4 pb-4 pt-3 border-t border-[#EBEAE4] dark:border-[#242830] bg-white/80 dark:bg-[#101318]/65 print:px-0 print:bg-transparent">
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">Exports</div>
                          <div className="space-y-0.5">
                            <div>
                              <a
                                href={`mailto:${DIRECTOR_CONTACT.exportsEmail}`}
                                className="font-mono text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors break-all"
                              >
                                {DIRECTOR_CONTACT.exportsEmail}
                              </a>
                            </div>
                            <div>
                              <a
                                href={`mailto:${DIRECTOR_CONTACT.email}`}
                                className="font-mono text-xs text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors break-all"
                              >
                                {DIRECTOR_CONTACT.email}
                              </a>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 print:hidden">
                            <a
                              href={EXPORTS_CONTACT.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dark-keep-bg inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{t.teamDirectory.whatsappAction}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenLiveChat('exports')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#1B1F26] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                              <span>{t.footer.liveChat}</span>
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="text-xs text-[#525866] dark:text-[#A4ABB6]">
                            {DUBAI_OFFICE_CONTACT.deskRole}
                          </div>
                          <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            {DUBAI_OFFICE_CONTACT.contactName}
                          </div>
                          <a
                            href={`mailto:${DUBAI_OFFICE_CONTACT.email}`}
                            className="font-mono text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors block break-all"
                          >
                            {DUBAI_OFFICE_CONTACT.email}
                          </a>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 print:hidden">
                            <a
                              href={DUBAI_OFFICE_CONTACT.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dark-keep-bg inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{t.teamDirectory.whatsappAction}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenLiveChat('manpower')}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#1B1F26] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                              <span>{t.footer.liveChat}</span>
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-2 pt-3 border-t border-[#EBEAE4] dark:border-[#242830]">
                          <div className="text-xs text-[#525866] dark:text-[#A4ABB6] mb-1">
                            {PREMIUM_CARS_CONTACT.role}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                              {PREMIUM_CARS_CONTACT.name}
                            </span>
                            <a
                              href={`mailto:${PREMIUM_CARS_CONTACT.email}`}
                              className="font-mono text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors"
                            >
                              {PREMIUM_CARS_CONTACT.email}
                            </a>
                            <a
                              href={PREMIUM_CARS_CONTACT.phoneHref}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                            >
                              <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                              <span dir="ltr">{PREMIUM_CARS_CONTACT.phoneDisplay}</span>
                            </a>
                            <a
                              href={PREMIUM_CARS_CONTACT.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dark-keep-bg print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{t.teamDirectory.whatsappAction}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenLiveChat('premium-cars')}
                              className="print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#1B1F26] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                              <span>{t.footer.liveChat}</span>
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-2 pt-3 border-t border-[#EBEAE4] dark:border-[#242830]">
                          <div className="text-xs text-[#525866] dark:text-[#A4ABB6] mb-1">
                            {REAL_ESTATE_BDM_CONTACT.role} · Real Estate
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                              {REAL_ESTATE_BDM_CONTACT.name}
                            </span>
                            <a
                              href={REAL_ESTATE_BDM_CONTACT.phoneHref}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                            >
                              <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                              <span dir="ltr">{REAL_ESTATE_BDM_CONTACT.phoneDisplay}</span>
                            </a>
                            <a
                              href={`mailto:${REAL_ESTATE_BDM_CONTACT.email}`}
                              className="font-mono text-xs font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors"
                            >
                              {REAL_ESTATE_BDM_CONTACT.email}
                            </a>
                            <a
                              href={REAL_ESTATE_BDM_CONTACT.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dark-keep-bg print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{t.teamDirectory.whatsappAction}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenLiveChat('real-estate')}
                              className="print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#1B1F26] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                              <span>{t.footer.liveChat}</span>
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-2 pt-3 border-t border-[#EBEAE4] dark:border-[#242830]">
                          <div className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] mb-1">
                            {t.nav.careers}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <a
                              href={`mailto:${CAREERS_CONTACT.email}`}
                              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                              <span>{CAREERS_CONTACT.email}</span>
                            </a>
                            <a
                              href={CAREERS_CONTACT.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dark-keep-bg print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>{t.teamDirectory.whatsappAction}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => onOpenLiveChat('manpower')}
                              className="print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#1B1F26] border border-[#9A5B13]/45 hover:border-[#9A5B13] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                              <span>{t.footer.liveChat}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </SmoothHeightPanel>
                  </div>

                  {/* Drawer 3: Scannable vCard & Official Website QR Codes */}
                  <div>
                    <button
                      id="contact-trigger-qr"
                      type="button"
                      onClick={() => toggleDetailPanel('qrCodes')}
                      aria-expanded={detailPanels.qrCodes}
                      aria-controls="contact-panel-qr"
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 min-h-[52px] text-start hover:bg-[#F3F1EA] dark:hover:bg-[#1B1F26] transition-colors cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] print:hidden"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <QrCode
                          className={`w-4 h-4 shrink-0 mt-0.5 transition-colors duration-200 ${
                            detailPanels.qrCodes
                              ? 'text-[#9A5B13] dark:text-[#F2B766]'
                              : 'text-[#6A707C] dark:text-[#9BA2AE] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors leading-snug">
                            {detailCopy.qrTitle}
                          </div>
                          <div className="text-[11px] text-[#525866] dark:text-[#A4ABB6] truncate mt-0.5">
                            {detailCopy.qrSummary}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] font-mono font-medium text-[#525866] dark:text-[#A4ABB6] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors">
                        <span className="hidden sm:inline">
                          {detailPanels.qrCodes ? detailCopy.hideDetails : detailCopy.viewDetails}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] transition-transform duration-300 ease-out ${
                            detailPanels.qrCodes ? 'rotate-180' : 'rotate-0'
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <SmoothHeightPanel
                      id="contact-panel-qr"
                      labelledBy="contact-trigger-qr"
                      isOpen={detailPanels.qrCodes}
                      reducedMotion={prefersReducedMotion}
                    >
                      <div className="px-4 pb-4 pt-3 border-t border-[#EBEAE4] dark:border-[#242830] bg-white/80 dark:bg-[#101318]/65 space-y-4 print:px-0 print:bg-transparent">
                        {/* Scannable vCard QR Code for Active Division Head */}
                        <DivisionHeadQrCard division={division} />

                        {/* Scannable QR Code for the Entire Mahi Group Website */}
                        <WebsiteQrCard />
                      </div>
                    </SmoothHeightPanel>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Validated Lead Capture Form */}
          <div
            ref={formCardRef}
            className="relative overflow-hidden lg:col-span-7 scroll-mt-24 bg-[#F7F7F4] border border-[#E3E2DC] rounded-lg p-6 sm:p-8"
          >
            <InquirySubmissionTopBar stage={submissionStage} isRtl={language === 'ar'} />

            {/* Desk Navigation Tabs: New Inquiry vs Local Inquiry History */}
            <div
              role="tablist"
              aria-label="Consultation desk view"
              className="mb-5 inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-lg bg-[#EBEAE4] border border-[#DFDDD5] print:hidden"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeDeskTab === 'new'}
                disabled={isSubmitting}
                onClick={() => setActiveDeskTab('new')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                  activeDeskTab === 'new'
                    ? 'bg-white text-[#121417] shadow-2xs'
                    : 'text-[#525866] hover:text-[#121417]'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                <span>
                  {language === 'hi'
                    ? 'नई पूछताछ'
                    : language === 'ar'
                      ? 'طلب جديد'
                      : 'New Inquiry'}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeDeskTab === 'history'}
                disabled={isSubmitting}
                onClick={() => setActiveDeskTab('history')}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                  activeDeskTab === 'history'
                    ? 'bg-white text-[#121417] shadow-2xs'
                    : 'text-[#525866] hover:text-[#121417]'
                }`}
              >
                <History className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
                <span>
                  {language === 'hi'
                    ? 'पूछताछ इतिहास'
                    : language === 'ar'
                      ? 'سجل الطلبات'
                      : 'Inquiry History'}
                </span>
                {inquiryHistory.length > 0 && (
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] font-bold text-[#9A5B13] tabular-nums"
                  >
                    ({inquiryHistory.length})
                  </span>
                )}
              </button>
            </div>

            {activeDeskTab === 'history' ? (
              <InquiryHistoryPanel
                records={inquiryHistory}
                language={language}
                onDeleteRecord={(refId) => {
                  const next = inquiryHistory.filter((item) => item.referenceId !== refId);
                  persistInquiryHistory(next);
                  setInquiryHistory(next);
                }}
                onClearAll={() => {
                  persistInquiryHistory([]);
                  setInquiryHistory([]);
                }}
                onReuseRecord={(record) => {
                  clearSubmissionTimers();
                  setSubmissionStage('idle');
                  setReceipt(null);
                  setErrors({});
                  setDivision(record.division);
                  setFullName(record.fullName);
                  setOrganization(record.organization ?? '');
                  setEmail(record.email);
                  setPhone(record.phone);
                  setTimeline(record.timeline);
                  setRequirements(record.requirements);
                  setActiveDeskTab('new');
                  window.requestAnimationFrame(() => {
                    fullNameInputRef.current?.focus({ preventScroll: true });
                  });
                }}
                onDownloadPdf={(record) => {
                  void downloadConsultationSummaryPdf({
                    isSubmitted: true,
                    referenceId: record.referenceId,
                    division: record.division,
                    divisionLabel: record.divisionLabel,
                    fullName: record.fullName,
                    organization: record.organization,
                    email: record.email,
                    phone: record.phone,
                    timeline: record.timeline,
                    requirements: record.requirements,
                    selectedItemLabel: record.itemRef,
                    jobRole: record.jobRole ?? null,
                    estimatedScope: record.estimatedScope,
                    currency: record.currencyCode ?? currency,
                  });
                }}
                onStartNew={(targetDivision?: StoredInquiryDivision) => {
                  if (targetDivision) {
                    setDivision(targetDivision);
                  }
                  setReceipt(null);
                  setActiveDeskTab('new');
                  window.requestAnimationFrame(() => {
                    fullNameInputRef.current?.focus({ preventScroll: true });
                  });
                }}
                onUpdateStatus={handleUpdateInquiryStatus}
              />
            ) : (
              <>
                <ConsultationStepIndicator
                  language={language}
                  contactCompletedCount={contactCompletedCount}
                  hasContactError={Boolean(errors.fullName || errors.email || errors.phone)}
                  requirementsLength={requirementsTrimLength}
                  hasRequirementsError={Boolean(errors.requirements)}
                  hasAppointment={Boolean(appointment?.enabled)}
                  hasAttachedRoi={Boolean(attachedProjection)}
                  focusedStep={focusedStep}
                  submissionStage={submissionStage}
                  confirmedReferenceId={receipt?.referenceId ?? null}
                  onSelectStep={handleSelectProgressStep}
                />

                {receipt ? (
                  <>
                    <ReceiptConfettiBurst triggerKey={receipt.referenceId} />
                <motion.div
                  key={receipt.referenceId}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="relative z-10 bg-white border border-[#E3E2DC] rounded-md p-6 sm:p-8 space-y-5"
                >
                  <div className="flex items-start gap-3">
                    <motion.div
                      initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.65, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 22, delay: 0.05 }
                      }
                      className="shrink-0 mt-0.5"
                    >
                      <CheckCircle2 className="w-6 h-6 text-[#1E6B43]" aria-hidden="true" />
                    </motion.div>
                    <div>
                    {receipt.isUrgentCallback && (
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9A5B13] dark:text-[#F2B766] mb-1">
                        <PhoneCall className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {language === 'hi'
                            ? 'प्राथमिकता कॉलबैक · 2 कार्य घंटों में लक्ष्य'
                            : language === 'ar'
                              ? 'معاودة اتصال عاجلة · المستهدف خلال ساعتين عمل'
                              : 'Priority Callback · Target within 2 business hours'}
                        </span>
                      </div>
                    )}
                    <h3 className="font-display text-xl font-bold text-[#121417]">
                      {t.consultation.confirmedTitle}
                    </h3>
                    <p className="text-sm text-[#4B515C] mt-1">
                      Thank you, {receipt.fullName}. Your{' '}
                      {receipt.isUrgentCallback ? 'urgent callback request' : 'brief'} has been routed to our{' '}
                      <span className="font-medium text-[#121417]">{receipt.divisionLabel}</span>{' '}
                      desk.
                    </p>
                  </div>
                </div>

                <InquiryStatusTracker
                  language={language}
                  variant="receipt"
                  status={receipt.status}
                  referenceId={receipt.referenceId}
                  division={receipt.division}
                  divisionLabel={receipt.divisionLabel}
                  submittedAtIso={receipt.submittedAtIso}
                  statusUpdatedAtIso={receipt.statusUpdatedAtIso}
                  appointmentSummary={
                    receipt.appointment
                      ? `${receipt.appointment.dateLabel} · ${receipt.appointment.slotLabel} (${receipt.appointment.timezoneLabel}) — ${t.consultation.calendar.modes[receipt.appointment.meetingMode]}`
                      : undefined
                  }
                  isUrgentCallback={receipt.isUrgentCallback}
                  onChangeStatus={(nextStatus) =>
                    handleUpdateInquiryStatus(receipt.referenceId, nextStatus)
                  }
                  onOpenLiveChat={onOpenLiveChat}
                />

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E3E2DC] text-xs">
                  <div>
                    <dt className="text-[#525866] mb-1">Reference Number</dt>
                    <dd className="font-mono font-semibold text-[#121417] tabular-nums">
                      {receipt.referenceId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#525866] mb-1">Confirmation Email</dt>
                    <dd className="font-medium text-[#121417]">{receipt.email}</dd>
                  </div>
                  {receipt.itemRef && (
                    <div className="sm:col-span-2">
                      <dt className="text-[#525866] mb-1">Selected Listing</dt>
                      <dd className="font-medium text-[#121417]">{receipt.itemRef}</dd>
                    </div>
                  )}
                  {receipt.estimatedScope && (
                    <div className="sm:col-span-2">
                      <dt className="text-[#525866] mb-1">
                        {t.currency.receiptEstimateLabel} ({receipt.currencyCode})
                      </dt>
                      <dd dir="ltr" className="font-mono font-semibold text-[#9A5B13] tabular-nums">
                        {receipt.estimatedScope}
                      </dd>
                    </div>
                  )}
                  {receipt.roiProjection && (
                    <div className="sm:col-span-2 pt-2 border-t border-[#EBEAE4]">
                      <dt className="text-[#525866] mb-1">
                        Attached ROI Projection ({receipt.roiProjection.trackLabel})
                      </dt>
                      <dd className="space-y-0.5">
                        <div
                          dir="ltr"
                          className="font-mono font-semibold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                        >
                          {receipt.roiProjection.headlineMetric} · {receipt.roiProjection.roiPctLabel}
                        </div>
                        <div className="text-[#4B515C]">{receipt.roiProjection.criteriaSummary}</div>
                      </dd>
                    </div>
                  )}
                </dl>

                {receipt.appointment && (
                  <div className="p-4 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/40 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A5B13]">
                        <CalendarCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t.consultation.calendar.appointmentConfirmedLabel}</span>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#121417]">
                        {t.consultation.calendar.modes[receipt.appointment.meetingMode]}
                      </span>
                    </div>

                    <div className="text-xs text-[#121417] space-y-1">
                      <div className="font-semibold">
                        {receipt.appointment.dateLabel} · {receipt.appointment.slotLabel}{' '}
                        <span className="font-mono font-normal text-[#525866]">
                          ({receipt.appointment.timezoneLabel})
                        </span>
                      </div>
                      <div className="text-[#4B515C]">
                        {receipt.appointment.leaderName} — {receipt.appointment.leaderRole}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1 print:hidden">
                      <CalendarSyncMenu
                        event={{
                          referenceId: receipt.referenceId,
                          fullName: receipt.fullName,
                          organization: receipt.organization,
                          email: receipt.email,
                          phone: receipt.phone,
                          division: receipt.division,
                          divisionLabel: receipt.divisionLabel,
                          requirements: receipt.requirements,
                          itemRef: receipt.itemRef,
                          estimatedScope: receipt.estimatedScope,
                          appointment: receipt.appointment,
                        }}
                        language={language}
                        variant="prominent"
                        placement="up"
                        onIcsDownloaded={() => setIcsDownloaded(true)}
                      />

                      <button
                        type="button"
                        onClick={handleDownloadIcs}
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-md border border-[#9A5B13]/65 bg-white dark:bg-[#16191D] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:bg-[#121417] hover:text-white dark:hover:bg-[#23272F] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                        <span>
                          {icsDownloaded
                            ? t.consultation.calendar.icsDownloadedLabel
                            : t.consultation.calendar.downloadIcsLabel}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-[#E3E2DC] flex flex-wrap items-center gap-3 print:hidden">
                  {!receipt.appointment && (
                    <CalendarSyncMenu
                      event={{
                        referenceId: receipt.referenceId,
                        fullName: receipt.fullName,
                        organization: receipt.organization,
                        email: receipt.email,
                        phone: receipt.phone,
                        division: receipt.division,
                        divisionLabel: receipt.divisionLabel,
                        requirements: receipt.requirements,
                        itemRef: receipt.itemRef,
                        estimatedScope: receipt.estimatedScope,
                      }}
                      language={language}
                      variant="action-bar"
                      placement="up"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDownloadSummaryPdf()}
                    disabled={pdfGenerating}
                    aria-busy={pdfGenerating}
                    className={`group inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold border rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      pdfDownloaded
                        ? 'text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0F9F4] dark:bg-[#13261C] border-[#1E6B43]/60'
                        : 'text-[#121417] dark:text-[#F7F7F4] bg-[#FAF7F0] dark:bg-[#231D14] hover:bg-[#9A5B13] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] border-[#9A5B13]/70 dark:border-[#D69E56]/70'
                    }`}
                  >
                    {pdfGenerating ? (
                      <Loader2
                        className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2C98A] shrink-0 ${
                          prefersReducedMotion ? '' : 'animate-spin'
                        }`}
                        aria-hidden="true"
                      />
                    ) : pdfDownloaded ? (
                      <Check className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                    ) : (
                      <FileDown
                        className="w-4 h-4 text-[#9A5B13] dark:text-[#F2C98A] group-hover:text-white dark:group-hover:text-[#121417] shrink-0 transition-colors"
                        aria-hidden="true"
                      />
                    )}
                    <span>{downloadSummaryLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.consultation.submitAnother}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDeskTab('history')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] bg-white hover:bg-[#F7F7F4] border border-[#D9D8D0] hover:border-[#9A5B13] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <History className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                    <span>
                      {language === 'hi'
                        ? 'इतिहास देखें'
                        : language === 'ar'
                          ? 'عرض السجل'
                          : 'View History'}{' '}
                      <span dir="ltr" className="font-mono text-[#9A5B13] tabular-nums">
                        ({inquiryHistory.length})
                      </span>
                    </span>
                  </button>
                </div>
              </motion.div>
              </>
            ) : (
              <>
                {/* Crisp Print-Only Inquiry Summary (replaces cramped interactive inputs/textareas on paper) */}
                <div className="hidden print:block print-summary-panel print-avoid-break rounded-md border border-[#9A5B13] p-5 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 pb-3 border-b border-[#D1D5DB]">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#9A5B13]">
                        {t.consultation.kicker}
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#121417]">
                        {t.consultation.formTitle} — Summary
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#525866]">
                      {DIVISION_LABELS[division]}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                        {t.consultation.fullName}
                      </dt>
                      <dd className="mt-0.5 font-semibold text-[#121417] border-b border-dotted border-[#9CA3AF] pb-0.5 min-h-[18px]">
                        {fullName.trim() || ' '}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                        {t.consultation.organization}
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#121417] border-b border-dotted border-[#9CA3AF] pb-0.5 min-h-[18px]">
                        {organization.trim() || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                        {t.consultation.email}
                      </dt>
                      <dd className="mt-0.5 font-mono text-[#121417] border-b border-dotted border-[#9CA3AF] pb-0.5 min-h-[18px]">
                        {email.trim() || ' '}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                        {t.consultation.phone}
                      </dt>
                      <dd dir="ltr" className="mt-0.5 font-mono text-[#121417] border-b border-dotted border-[#9CA3AF] pb-0.5 min-h-[18px]">
                        {phone.trim() || ' '}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                        {t.consultation.timeline}
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#121417]">{timeline}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                        {t.currency.consultationHeading} ({currency})
                      </dt>
                      <dd dir="ltr" className="mt-0.5 font-mono font-semibold text-[#9A5B13]">
                        {activeEstimateRange
                          ? `${formatEstimateRange(activeEstimateRange, currency)} · ${t.currency.units[activeEstimateRange.unitKey]}`
                          : t.currency.careersScopeNote}
                      </dd>
                    </div>
                    {preselectedItem && (
                      <div className="col-span-2">
                        <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Selected Reference
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#121417]">
                          <span className="font-mono text-[#9A5B13]">{preselectedItem.referenceCode}</span>{' '}
                          · {preselectedItem.title}
                        </dd>
                      </div>
                    )}
                    {preselectedJobRole && (
                      <div className="col-span-2">
                        <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Position Applied
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#121417]">{preselectedJobRole}</dd>
                      </div>
                    )}
                    {appointment?.enabled && (
                      <div className="col-span-2">
                        <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                          Preferred Briefing Slot
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#121417]">
                          {appointment.dateLabel} · {appointment.slotLabel} ({appointment.timezoneLabel}) —{' '}
                          {appointment.leaderName} ({t.consultation.calendar.modes[appointment.meetingMode]})
                        </dd>
                      </div>
                    )}
                    {(attachedProjection ?? liveRoiSnapshot) && (
                      <div className="col-span-2">
                        <dt className="text-[10px] uppercase tracking-wider text-[#525866]">
                          ROI Projection ({(attachedProjection ?? liveRoiSnapshot)!.trackLabel})
                        </dt>
                        <dd className="mt-0.5 font-mono font-semibold text-[#1E6B43]">
                          {(attachedProjection ?? liveRoiSnapshot)!.headlineMetric} (
                          {(attachedProjection ?? liveRoiSnapshot)!.roiPctLabel})
                        </dd>
                      </div>
                    )}
                    <div className="col-span-2 pt-2 border-t border-[#D1D5DB]">
                      <dt className="text-[10px] uppercase tracking-wider text-[#525866] mb-1">
                        {t.consultation.requirements}
                      </dt>
                      {requirements.trim() ? (
                        <dd className="whitespace-pre-wrap text-xs leading-relaxed text-[#121417]">
                          {requirements}
                        </dd>
                      ) : (
                        <dd className="space-y-4 pt-3" aria-hidden="true">
                          <div className="border-b border-dotted border-[#9CA3AF]" />
                          <div className="border-b border-dotted border-[#9CA3AF]" />
                          <div className="border-b border-dotted border-[#9CA3AF]" />
                        </dd>
                      )}
                    </div>
                  </dl>
                  <p className="text-[10px] text-[#525866] pt-2 border-t border-[#D1D5DB]">
                    {t.consultation.responseSla} · {CURRENCY_META[currency].rateLabel}
                  </p>
                </div>

                <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="space-y-5 print:hidden">
                <fieldset
                  disabled={isSubmitting}
                  className="space-y-5 min-w-0 border-0 p-0 m-0 transition-opacity duration-200 disabled:opacity-80"
                >
                {/* Urgent One-Click Callback Priority Banner */}
                <AnimatePresence initial={false}>
                  {urgentCallbackActive && (
                    <motion.div
                      key="urgent-callback-notice"
                      role="status"
                      aria-live="polite"
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-start justify-between gap-3 rounded-md border border-[#9A5B13] dark:border-[#D69E56] border-s-4 bg-[#FAF4EA] dark:bg-[#231B11] px-4 py-3 text-xs print:hidden"
                    >
                      <div className="min-w-0 flex items-start gap-2.5">
                        <PhoneCall
                          className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                            {language === 'hi'
                              ? 'तत्काल कॉलबैक अनुरोध सक्रिय'
                              : language === 'ar'
                                ? 'تم تفعيل طلب معاودة الاتصال العاجل'
                                : 'Urgent Callback Request Active'}
                          </div>
                          <p className="text-[11.5px] text-[#4B515C] dark:text-[#D5DAE2] leading-relaxed">
                            {language === 'hi'
                              ? 'आपका नाम, ईमेल और फ़ोन नंबर दर्ज करें — हमारे विभाग प्रमुख 2 कार्य घंटों के भीतर सीधे कॉल करेंगे।'
                              : language === 'ar'
                                ? 'أدخل اسمك وبريدك الإلكتروني ورقم هاتفك وسيتواصل معك رئيس القسم مباشرة خلال ساعتين عمل.'
                                : 'Confirm your name, email, and phone number below — our division lead targets a direct callback within 2 business hours.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDismissUrgentCallback}
                        aria-label={
                          language === 'hi'
                            ? 'तत्काल कॉलबैक हटाएं'
                            : language === 'ar'
                              ? 'إلغاء الأولوية العاجلة'
                              : 'Switch back to standard inquiry'
                        }
                        className="p-1 rounded text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Restored Auto-Saved Draft Notice (shown only when resuming a saved draft after reload) */}
                <AnimatePresence initial={false}>
                  {restoredDraftAtIso && hasCurrentDraftContent && (
                    <motion.div
                      key="restored-draft-notice"
                      role="status"
                      aria-live="polite"
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#9A5B13]/35 dark:border-[#D69E56]/35 bg-[#FAF7F0] dark:bg-[#211B13] px-3.5 py-2 text-xs print:hidden"
                    >
                      <div className="min-w-0 flex items-center gap-2 text-[#121417] dark:text-[#F7F7F4]">
                        <RotateCcw
                          className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-medium truncate">
                          {language === 'hi'
                            ? 'आपका सहेजा गया ड्राफ्ट पुनर्स्थापित किया गया'
                            : language === 'ar'
                              ? 'تمت استعادة مسودتك المحفوظة تلقائياً'
                              : 'Previous draft restored'}
                        </span>
                        {restoredTimeLabel && (
                          <>
                            <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280]">
                              ·
                            </span>
                            <span className="text-[11px] text-[#525866] dark:text-[#CBD1DB] tabular-nums whitespace-nowrap">
                              {restoredTimeLabel}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleClearDraft}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#525866] dark:text-[#CBD1DB] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] rounded-xs"
                        >
                          <Trash2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {language === 'hi'
                              ? 'ड्राफ्ट हटाएँ'
                              : language === 'ar'
                                ? 'مسح المسودة'
                                : 'Clear draft'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRestoredDraftAtIso(null)}
                          aria-label={
                            language === 'hi'
                              ? 'सूचना बंद करें'
                              : language === 'ar'
                                ? 'إغلاق الإشعار'
                                : 'Dismiss restored draft notice'
                          }
                          className="p-0.5 text-[#525866] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors cursor-pointer rounded-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13]"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Form Header with Shared Currency Toggle & Quiet Draft Auto-Save Line */}
                <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#E3E2DC]">
                  <div className="min-w-0">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#121417]">
                      {t.consultation.formTitle}
                    </h3>
                    {clearedDraftBackup ? (
                      <div
                        role="status"
                        aria-live="polite"
                        className="mt-0.5 inline-flex items-center gap-2 text-[11px] text-[#525866] dark:text-[#CBD1DB] print:hidden"
                      >
                        <span>
                          {language === 'hi'
                            ? 'ड्राफ्ट साफ़ किया गया'
                            : language === 'ar'
                              ? 'تم مسح المسودة'
                              : 'Draft cleared'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={handleUndoClearDraft}
                          className="inline-flex items-center gap-1 font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] rounded-xs"
                        >
                          <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {language === 'hi'
                              ? 'पूर्ववत करें'
                              : language === 'ar'
                                ? 'تراجع'
                                : 'Undo'}
                          </span>
                        </button>
                      </div>
                    ) : draftSaveState !== 'idle' && !restoredDraftAtIso ? (
                      <div
                        aria-live="polite"
                        className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#525866] dark:text-[#A5ACB8] print:hidden"
                      >
                        {draftSaveState === 'saving' ? (
                          <span>
                            {language === 'hi'
                              ? 'ड्राफ्ट सहेजा जा रहा है…'
                              : language === 'ar'
                                ? 'جارٍ حفظ المسودة…'
                                : 'Saving draft…'}
                          </span>
                        ) : (
                          <>
                            <Check
                              className="w-3 h-3 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">
                              {language === 'hi'
                                ? 'ड्राफ्ट स्वतः सहेजा गया'
                                : language === 'ar'
                                  ? 'تم الحفظ التلقائي للمسودة'
                                  : 'Draft saved'}
                              {savedTimeLabel ? ` · ${savedTimeLabel}` : ''}
                            </span>
                            <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280]">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={handleClearDraft}
                              className="font-medium text-[#525866] dark:text-[#A5ACB8] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] rounded-xs"
                            >
                              {language === 'hi'
                                ? 'हटाएँ'
                                : language === 'ar'
                                  ? 'مسح'
                                  : 'Clear'}
                            </button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                  <CurrencyToggle layoutId="consultation-currency-toggle" compact />
                </div>

                {/* Quick Inquiry Templates Bar */}
                <div className="pt-1 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                      <span className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {quickTemplateCopy.heading}
                      </span>
                      <span className="text-[11px] text-[#525866] dark:text-[#A4ABB6]">
                        · {quickTemplateCopy.subheading}
                      </span>
                    </div>
                    {(activeTemplate || preTemplateBackup) && (
                      <div className="flex items-center gap-2.5 text-[11px] shrink-0">
                        {preTemplateBackup && (
                          <button
                            type="button"
                            onClick={handleRestoreBeforeTemplate}
                            className="inline-flex items-center gap-1 font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] rounded-xs"
                          >
                            <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{quickTemplateCopy.undoPrevious}</span>
                          </button>
                        )}
                        {activeTemplate && (
                          <button
                            type="button"
                            onClick={handleClearQuickTemplate}
                            className="font-medium text-[#525866] dark:text-[#A4ABB6] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] rounded-xs"
                          >
                            {quickTemplateCopy.clearTemplate}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div
                    role="group"
                    aria-label={quickTemplateCopy.heading}
                    className="flex flex-wrap gap-2"
                  >
                    {quickTemplates.map((tpl) => {
                      const isSelected = activeTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleApplyQuickTemplate(tpl)}
                          aria-pressed={isSelected}
                          title={tpl.hint}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            isSelected
                              ? 'bg-[#9A5B13] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#9A5B13] dark:border-[#D69E56] font-semibold'
                              : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#2E343D] font-medium hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
                          }`}
                        >
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                          )}
                          <span>{tpl.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeTemplate && (
                    <p
                      role="status"
                      aria-live="polite"
                      className="text-[11px] text-[#525866] dark:text-[#CBD1DB] leading-relaxed"
                    >
                      <span className="font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                        {quickTemplateCopy.appliedPrefix}
                      </span>{' '}
                      <span className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                        {activeTemplate.label}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{activeTemplate.hint}</span>
                    </p>
                  )}
                </div>

                {/* Division Selector */}
                <div>
                  <label className="block text-xs font-semibold text-[#121417] mb-2">
                    {t.consultation.division}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {(Object.keys(DIVISION_LABELS) as InquiryDivision[]).map((divKey) => {
                      const active = division === divKey;
                      const shortText =
                        divKey === 'multi-division'
                          ? t.catalog.filters.all
                          : divKey === 'careers'
                          ? t.nav.careers
                          : t.divisions.items[divKey].shortName;
                      return (
                        <button
                          key={divKey}
                          type="button"
                          onClick={() => {
                            setDivision(divKey);
                            if (activeTemplate && divKey !== activeTemplate.division) {
                              setActiveTemplateId(null);
                            }
                          }}
                          className={`px-3 py-2.5 min-h-[40px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            active
                              ? 'bg-[#121417] text-white border-[#121417]'
                              : 'bg-white text-[#4B515C] border-[#D9D8D0] hover:border-[#121417] hover:text-[#121417]'
                          }`}
                        >
                          {shortText}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Converted Indicative Estimate Card */}
                <div className="bg-white border border-[#E3E2DC] rounded-md px-4 py-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-[#9A5B13]">
                      {t.currency.consultationHeading}
                    </span>
                    <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                      {t.currency.conversionBasisPrefix}: {CURRENCY_META[currency].rateLabel}
                    </span>
                  </div>
                  {activeEstimateRange ? (
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <span className="text-xs text-[#525866]">
                        {preselectedItem
                          ? `${t.currency.consultationSelectedPrefix} ${preselectedItem.referenceCode}`
                          : `${t.currency.consultationDivisionPrefix} ${DIVISION_LABELS[division]}`}
                      </span>
                      <div className="text-sm font-mono font-bold text-[#121417] tabular-nums">
                        <span dir="ltr">{formatEstimateRange(activeEstimateRange, currency)}</span>{' '}
                        <span className="font-sans text-xs font-normal text-[#525866]">
                          · {t.currency.units[activeEstimateRange.unitKey]}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#4B515C] leading-relaxed">
                      {t.currency.careersScopeNote}
                    </p>
                  )}
                  {(division === 'manpower' ||
                    division === 'real-estate' ||
                    division === 'multi-division') && (
                    <div className="mt-2.5 pt-2 border-t border-[#EBEAE4] flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#525866]">
                        Compare interactive {division === 'manpower' ? 'manpower savings' : division === 'real-estate' ? 'property ROI & yield' : 'blended ROI'} below
                      </span>
                      <a
                        href="#consultation-roi-visualizer"
                        className="inline-flex items-center gap-1 font-semibold text-[#9A5B13] hover:text-[#121417] transition-colors whitespace-nowrap shrink-0"
                      >
                        <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Open ROI Forecast</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Attached ROI Projection Reference Bar */}
                {attachedProjection && (
                  <div className="flex items-start justify-between gap-3 px-4 py-3 bg-white border border-[#9A5B13]/45 rounded-md text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-[#121417]">
                          ROI Projection: {attachedProjection.trackLabel}
                        </span>
                        <span aria-hidden="true" className="text-[#525866]">·</span>
                        <span
                          dir="ltr"
                          className="font-mono font-bold text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                        >
                          {attachedProjection.headlineMetric} ({attachedProjection.roiPctLabel})
                        </span>
                      </div>
                      <div className="text-[11px] text-[#525866] truncate">
                        {attachedProjection.criteriaSummary}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachedProjection(null)}
                      aria-label="Remove attached ROI projection"
                      className="text-[#525866] hover:text-[#121417] p-1 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Selected Listing Reference (Unboxed clean bar, no pill clutter) */}
                {preselectedItem && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 bg-white border border-[#D9D8D0] rounded-md text-xs">
                    <div className="min-w-0">
                      <span className="text-[#525866]">Selected Reference: </span>
                      <span className="font-mono font-medium text-[#9A5B13]">
                        {preselectedItem.referenceCode}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-semibold text-[#121417] truncate">
                        {preselectedItem.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onClearPreselectedItem}
                      aria-label="Remove selected reference"
                      className="text-[#525866] hover:text-[#121417] p-1 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {preselectedJobRole && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 bg-white border border-[#D9D8D0] rounded-md text-xs">
                    <div className="min-w-0">
                      <span className="text-[#525866]">Applying for Position: </span>
                      <span className="font-semibold text-[#121417] truncate">
                        {preselectedJobRole}
                      </span>
                    </div>
                    {onClearPreselectedJobRole && (
                      <button
                        type="button"
                        onClick={onClearPreselectedJobRole}
                        aria-label="Remove selected job role"
                        className="text-[#525866] hover:text-[#121417] p-1 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-5" onFocusCapture={() => setFocusedStep(1)}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-[#121417] mb-1.5"
                    >
                      {t.consultation.fullName} <span className="text-[#9A5B13]">*</span>
                    </label>
                    <input
                      ref={fullNameInputRef}
                      id="contact-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError('fullName');
                      }}
                      placeholder="e.g., Siddharth Verma"
                      className={`w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border rounded-md text-[#121417] placeholder:text-[#848A96] focus:outline-none focus:ring-1 ${
                        errors.fullName
                          ? 'border-[#B91C1C] focus:ring-[#B91C1C]'
                          : 'border-[#D9D8D0] focus:border-[#121417] focus:ring-[#121417]'
                      }`}
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-org"
                      className="block text-xs font-semibold text-[#121417] mb-1.5"
                    >
                      {t.consultation.organization}
                    </label>
                    <input
                      id="contact-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Optional for private buyers"
                      className="w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border border-[#D9D8D0] rounded-md text-[#121417] placeholder:text-[#848A96] focus:outline-none focus:border-[#121417] focus:ring-1 focus:ring-[#121417]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-[#121417] mb-1.5"
                    >
                      {t.consultation.email} <span className="text-[#9A5B13]">*</span>
                    </label>
                    <input
                      ref={emailInputRef}
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      placeholder="name@company.com"
                      className={`w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border rounded-md text-[#121417] placeholder:text-[#848A96] focus:outline-none focus:ring-1 ${
                        errors.email
                          ? 'border-[#B91C1C] focus:ring-[#B91C1C]'
                          : 'border-[#D9D8D0] focus:border-[#121417] focus:ring-[#121417]'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold text-[#121417] mb-1.5"
                    >
                      {t.consultation.phone} <span className="text-[#9A5B13]">*</span>
                    </label>
                    <input
                      ref={phoneInputRef}
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        clearFieldError('phone');
                      }}
                      placeholder="+91 98200 00000"
                      className={`w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border rounded-md text-[#121417] placeholder:text-[#848A96] focus:outline-none focus:ring-1 ${
                        errors.phone
                          ? 'border-[#B91C1C] focus:ring-[#B91C1C]'
                          : 'border-[#D9D8D0] focus:border-[#121417] focus:ring-[#121417]'
                      }`}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-[#B91C1C]">{errors.phone}</p>
                    )}
                  </div>
                </div>
                </div>

                <div className="space-y-5" onFocusCapture={() => setFocusedStep(2)}>
                <div>
                  <label
                    htmlFor="contact-timeline"
                    className="block text-xs font-semibold text-[#121417] mb-1.5"
                  >
                    {t.consultation.timeline}
                  </label>
                  <select
                    id="contact-timeline"
                    value={timeline}
                    onChange={(e) => {
                      const next = e.target.value;
                      setTimeline(next);
                      if (next !== URGENT_CALLBACK_TIMELINE && isUrgentCallback) {
                        onClearUrgentCallback?.();
                      }
                    }}
                    className={`w-full px-3.5 py-2.5 min-h-[42px] text-sm bg-white border rounded-md text-[#121417] focus:outline-none focus:ring-1 ${
                      urgentCallbackActive
                        ? 'border-[#9A5B13] font-semibold focus:border-[#9A5B13] focus:ring-[#9A5B13]'
                        : 'border-[#D9D8D0] focus:border-[#121417] focus:ring-[#121417]'
                    }`}
                  >
                    <option value={URGENT_CALLBACK_TIMELINE}>
                      {language === 'hi'
                        ? 'तत्काल कॉलबैक (आज ही / प्राथमिकता)'
                        : language === 'ar'
                          ? 'معاودة اتصال عاجلة (نفس اليوم / أولوية)'
                          : 'Urgent Callback (Same Day)'}
                    </option>
                    <option value="Immediate (Within 14 Days)">Immediate (Within 14 Days)</option>
                    <option value="Within 30–60 Days">Within 30–60 Days</option>
                    <option value="Next Quarter Planning">Next Quarter Planning</option>
                    <option value="Long-Term Retainer / Advisory">Long-Term Retainer / Advisory</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="contact-requirements"
                      className="block text-xs font-semibold text-[#121417]"
                    >
                      {t.consultation.requirements} <span className="text-[#9A5B13]">*</span>
                    </label>
                    <VoiceDictationButton
                      voice={requirementsVoice}
                      language={language}
                      disabled={isSubmitting}
                    />
                  </div>
                  <textarea
                    ref={requirementsInputRef}
                    id="contact-requirements"
                    rows={4}
                    value={requirements}
                    onChange={(e) => {
                      setRequirements(e.target.value);
                      clearFieldError('requirements');
                      requirementsVoice.notifyManualEdit();
                    }}
                    placeholder="Specify headcount & trade categories, property area & district, export tonnage, or car model, import & transport transfer route..."
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-md text-[#121417] placeholder:text-[#848A96] transition-colors focus:outline-none focus:ring-1 ${
                      errors.requirements
                        ? 'border-[#B91C1C] focus:ring-[#B91C1C]'
                        : requirementsVoice.isListening
                          ? 'border-[#9A5B13] ring-1 ring-[#9A5B13]/40 dark:border-[#D69E56] dark:ring-[#D69E56]/40'
                          : 'border-[#D9D8D0] focus:border-[#121417] focus:ring-[#121417]'
                    }`}
                  />
                  <VoiceDictationStatusBar voice={requirementsVoice} language={language} />
                  {errors.requirements && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{errors.requirements}</p>
                  )}
                </div>

                {/* Integrated Division-Head Calendaring Widget */}
                <DivisionAppointmentCalendar
                  key={calendarResetKey}
                  division={division}
                  initialDraft={calendarInitialDraft}
                  onChange={handleAppointmentChange}
                />
                </div>
                </fieldset>

                <InquirySubmissionProgress
                  stage={submissionStage}
                  language={language}
                  divisionLabel={DIVISION_LABELS[division]}
                  hasRoi={Boolean(attachedProjection)}
                  hasAppointment={Boolean(appointment?.enabled)}
                  errorCount={Object.keys(errors).length}
                />

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#525866]">
                    {t.consultation.responseSla}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleDownloadSummaryPdf()}
                      disabled={pdfGenerating || isSubmitting}
                      aria-busy={pdfGenerating}
                      title="Download a clean, printable PDF copy of the form details currently entered"
                      className={`inline-flex items-center gap-2 px-4 py-3 min-h-[44px] text-xs font-semibold border rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        pdfDownloaded
                          ? 'text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0F9F4] dark:bg-[#13261C] border-[#1E6B43]/60'
                          : 'text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#161A20] hover:bg-[#FAF7F0] dark:hover:bg-[#231D14] border-[#9A5B13]/60 dark:border-[#D69E56]/60 hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                      }`}
                    >
                      {pdfGenerating ? (
                        <Loader2
                          className={`w-4 h-4 text-[#9A5B13] dark:text-[#F2C98A] shrink-0 ${
                            prefersReducedMotion ? '' : 'animate-spin'
                          }`}
                          aria-hidden="true"
                        />
                      ) : pdfDownloaded ? (
                        <Check className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                      ) : (
                        <FileDown className="w-4 h-4 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                      )}
                      <span>{downloadSummaryLabel}</span>
                    </button>
                    <button
                      ref={submitButtonRef}
                      id="consultation-submit-btn"
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting}
                      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 min-w-[168px] px-6 py-3 min-h-[44px] text-sm font-semibold text-white rounded-md transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
                        submissionStage === 'confirming'
                          ? 'bg-[#1E6B43] cursor-default'
                          : isSubmitting
                            ? 'bg-[#121417] cursor-wait'
                            : 'bg-[#121417] hover:bg-[#272B30] cursor-pointer animate-cta-pulse'
                      }`}
                    >
                      {isSubmitting && (
                        <motion.span
                          aria-hidden="true"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: getSubmissionProgressFraction(submissionStage) }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.01 }
                              : {
                                  duration:
                                    submissionStage === 'transmitting'
                                      ? 0.65
                                      : submissionStage === 'confirming'
                                        ? 0.25
                                        : 0.36,
                                  ease: [0.22, 1, 0.36, 1],
                                }
                          }
                          className={`absolute inset-0 pointer-events-none ${
                            language === 'ar' ? 'origin-right' : 'origin-left'
                          } ${
                            submissionStage === 'confirming'
                              ? 'bg-[#1E6B43]'
                              : 'bg-[#D69E56]/25'
                          }`}
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2">
                        {(submissionStage === 'validating' ||
                          submissionStage === 'transmitting') && (
                          <Loader2
                            className={`w-4 h-4 text-[#D69E56] shrink-0 ${
                              prefersReducedMotion ? '' : 'animate-spin'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                        {submissionStage === 'confirming' && (
                          <Check className="w-4 h-4 text-white shrink-0" strokeWidth={2.5} aria-hidden="true" />
                        )}
                        {!isSubmitting && urgentCallbackActive && (
                          <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {getSubmitButtonStageLabel(
                            submissionStage,
                            language,
                            urgentCallbackActive
                              ? language === 'hi'
                                ? 'तत्काल कॉलबैक भेजें'
                                : language === 'ar'
                                  ? 'إرسال طلب اتصال عاجل'
                                  : 'Send Urgent Callback Request'
                              : t.consultation.submitBtn
                          )}
                        </span>
                      </span>
                    </button>
                  </div>
                </div>
                {(pdfError || (pdfDownloaded && lastPdfFilename)) && (
                  <p
                    role={pdfError ? 'alert' : 'status'}
                    aria-live="polite"
                    className={`text-[11px] flex items-center gap-1.5 ${
                      pdfError
                        ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                        : 'text-[#1E6B43] dark:text-[#5BD68D]'
                    }`}
                  >
                    {!pdfError && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    <span className="truncate">
                      {pdfError
                        ? pdfError
                        : language === 'hi'
                          ? `डाउनलोड हुआ: ${lastPdfFilename}`
                          : language === 'ar'
                            ? `تم الحفظ: ${lastPdfFilename}`
                            : `Saved locally: ${lastPdfFilename}`}
                    </span>
                  </p>
                )}
              </form>
                {inquiryHistory.length > 0 ? (
                  <InquiryStatusTracker
                    language={language}
                    variant="overview"
                    status={resolveDefaultInquiryStatus({
                      hasAppointment: Boolean(inquiryHistory[0].appointmentSummary),
                      storedStatus: inquiryHistory[0].status,
                    })}
                    referenceId={inquiryHistory[0].referenceId}
                    division={inquiryHistory[0].division}
                    divisionLabel={inquiryHistory[0].divisionLabel}
                    submittedAtIso={inquiryHistory[0].submittedAtIso}
                    statusUpdatedAtIso={inquiryHistory[0].statusUpdatedAtIso}
                    appointmentSummary={inquiryHistory[0].appointmentSummary}
                    isUrgentCallback={inquiryHistory[0].isUrgentCallback}
                    onChangeStatus={(nextStatus) =>
                      handleUpdateInquiryStatus(inquiryHistory[0].referenceId, nextStatus)
                    }
                    onOpenHistory={() => setActiveDeskTab('history')}
                  />
                ) : (
                  <InquiryStatusTracker
                    language={language}
                    variant="overview"
                    status={null}
                    division={division}
                    divisionLabel={DIVISION_LABELS[division]}
                    appointmentSummary={
                      appointment?.enabled
                        ? `${appointment.dateLabel} · ${appointment.slotLabel} (${appointment.timezoneLabel})`
                        : undefined
                    }
                    isUrgentCallback={urgentCallbackActive}
                  />
                )}
              </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Dynamic Recharts Projected ROI Visualizer for Manpower Mobilization & Real Estate */}
        <ConsultationRoiVisualizer
          activeDivision={division}
          preselectedItem={preselectedItem}
          onAttachProjection={handleAttachProjection}
          onLiveSnapshotChange={setLiveRoiSnapshot}
        />

        {/* Continuously Moving Direct Contact Details Strip */}
        <div className="mt-8 pt-6 border-t border-[#E3E2DC]">
          <ContactDetailsMarquee onOpenLiveChat={onOpenLiveChat} variant="white" />
        </div>
      </div>
    </section>
  );
}
