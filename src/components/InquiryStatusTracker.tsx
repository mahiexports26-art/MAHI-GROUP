import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CalendarCheck2,
  Check,
  FileSearch,
  History,
  MessageSquare,
  Send,
} from 'lucide-react';
import {
  CAREERS_CONTACT,
  DIRECTOR_CONTACT,
  DUBAI_OFFICE_CONTACT,
  DivisionId,
  EXPORTS_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
} from '../data/enterpriseData';
import { Language } from '../i18n/LanguageContext';

export type InquiryStatusStage =
  | 'inquiry-sent'
  | 'reviewing-request'
  | 'contact-scheduled';

export type TrackerDivision = DivisionId | 'multi-division' | 'careers';

export const INQUIRY_STATUS_ORDER: readonly InquiryStatusStage[] = [
  'inquiry-sent',
  'reviewing-request',
  'contact-scheduled',
];

export function isValidInquiryStatus(value: unknown): value is InquiryStatusStage {
  return (
    value === 'inquiry-sent' ||
    value === 'reviewing-request' ||
    value === 'contact-scheduled'
  );
}

export function getInquiryStatusIndex(stage: InquiryStatusStage): number {
  const idx = INQUIRY_STATUS_ORDER.indexOf(stage);
  return idx === -1 ? 0 : idx;
}

export function resolveDefaultInquiryStatus(options: {
  hasAppointment: boolean;
  storedStatus?: InquiryStatusStage;
}): InquiryStatusStage {
  if (options.storedStatus && isValidInquiryStatus(options.storedStatus)) {
    return options.storedStatus;
  }
  return options.hasAppointment ? 'contact-scheduled' : 'reviewing-request';
}

interface DivisionAdvisorInfo {
  name: string;
  role: string;
  email: string;
  phoneDisplay?: string;
  phoneHref?: string;
  chatDivision?: DivisionId;
}

function getDivisionAdvisorInfo(division: TrackerDivision): DivisionAdvisorInfo {
  switch (division) {
    case 'real-estate':
      return {
        name: REAL_ESTATE_BDM_CONTACT.name,
        role: REAL_ESTATE_BDM_CONTACT.role,
        email: REAL_ESTATE_BDM_CONTACT.email,
        phoneDisplay: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
        phoneHref: REAL_ESTATE_BDM_CONTACT.phoneHref,
        chatDivision: 'real-estate',
      };
    case 'premium-cars':
      return {
        name: PREMIUM_CARS_CONTACT.name,
        role: PREMIUM_CARS_CONTACT.role,
        email: PREMIUM_CARS_CONTACT.email,
        phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
        phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
        chatDivision: 'premium-cars',
      };
    case 'exports':
      return {
        name: DIRECTOR_CONTACT.name,
        role: DIRECTOR_CONTACT.role,
        email: EXPORTS_CONTACT.email,
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        phoneHref: DIRECTOR_CONTACT.phoneHref,
        chatDivision: 'exports',
      };
    case 'manpower':
      return {
        name: DUBAI_OFFICE_CONTACT.contactName,
        role: DUBAI_OFFICE_CONTACT.deskRole,
        email: DUBAI_OFFICE_CONTACT.email,
        phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
        phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
        chatDivision: 'manpower',
      };
    case 'careers':
      return {
        name: 'Talent & Recruitment Desk',
        role: 'Mahi Group HR',
        email: CAREERS_CONTACT.email,
        chatDivision: 'manpower',
      };
    case 'multi-division':
    default:
      return {
        name: DIRECTOR_CONTACT.name,
        role: DIRECTOR_CONTACT.role,
        email: DIRECTOR_CONTACT.email,
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        phoneHref: DIRECTOR_CONTACT.phoneHref,
      };
  }
}

interface TrackerCopy {
  navAriaLabel: string;
  headingLive: string;
  headingRoadmap: string;
  headingLatest: string;
  stepCounter: (current: number, total: number) => string;
  roadmapTag: string;
  viewHistory: string;
  stateLabels: {
    completed: string;
    current: string;
    upcoming: string;
    confirmed: string;
  };
  stages: Record<
    InquiryStatusStage,
    {
      label: string;
      shortSubPreview: string;
      shortSubDone: string;
      shortSubActive: string;
      shortSubUpcoming: string;
      detailActive: (ctx: {
        divisionLabel: string;
        advisorName: string;
        slaLabel: string;
        appointmentLabel?: string;
        isUrgent: boolean;
      }) => string;
      detailCompleted: (ctx: {
        divisionLabel: string;
        advisorName: string;
        submittedTime?: string;
        appointmentLabel?: string;
      }) => string;
      detailUpcoming: (ctx: {
        divisionLabel: string;
        slaLabel: string;
        appointmentLabel?: string;
        isUrgent: boolean;
      }) => string;
      detailPreview: (ctx: {
        divisionLabel: string;
        advisorName: string;
        slaLabel: string;
        appointmentLabel?: string;
      }) => string;
    }
  >;
  slaStandard: string;
  slaUrgent: string;
  assignedLeadLabel: string;
  updateStatusLabel: string;
  markScheduledCta: string;
  openChatCta: string;
  justNow: string;
  updatedPrefix: string;
  allMilestonesReached: string;
}

const COPY: Record<Language, TrackerCopy> = {
  en: {
    navAriaLabel: 'Consultation inquiry status progress',
    headingLive: 'Inquiry Status',
    headingRoadmap: 'After You Submit',
    headingLatest: 'Latest Inquiry Status',
    stepCounter: (current, total) => `Stage ${current} of ${total}`,
    roadmapTag: '3-stage advisory workflow',
    viewHistory: 'All inquiries',
    stateLabels: {
      completed: 'Completed',
      current: 'In progress',
      upcoming: 'Upcoming',
      confirmed: 'Confirmed',
    },
    stages: {
      'inquiry-sent': {
        label: 'Inquiry Sent',
        shortSubPreview: 'Ref ID issued',
        shortSubDone: 'Logged & routed',
        shortSubActive: 'Received',
        shortSubUpcoming: 'On submit',
        detailActive: ({ divisionLabel }) =>
          `Your consultation brief has been logged and assigned to the ${divisionLabel} queue for verification.`,
        detailCompleted: ({ divisionLabel, submittedTime }) =>
          `Logged and routed to our ${divisionLabel} desk${submittedTime ? ` on ${submittedTime}` : ''}. A copy can be saved as PDF below.`,
        detailUpcoming: ({ divisionLabel }) =>
          `Once submitted, your brief is immediately assigned a reference ID and routed to the ${divisionLabel} desk.`,
        detailPreview: ({ divisionLabel }) =>
          `Submitting issues a unique ME-2026 reference ID and routes your brief directly to the ${divisionLabel} desk.`,
      },
      'reviewing-request': {
        label: 'Reviewing Request',
        shortSubPreview: 'Advisor review',
        shortSubDone: 'Scope verified',
        shortSubActive: 'Under review',
        shortSubUpcoming: 'Next step',
        detailActive: ({ advisorName, slaLabel, isUrgent }) =>
          isUrgent
            ? `Flagged for priority callback. ${advisorName} reviews your scope with a target response of ${slaLabel}.`
            : `${advisorName} is reviewing your requirements, reference IDs, and timeline. Expected turnaround: ${slaLabel}.`,
        detailCompleted: ({ advisorName }) =>
          `Reviewed by the advisory desk under ${advisorName} and cleared for direct consultation.`,
        detailUpcoming: ({ slaLabel }) =>
          `Our division advisor checks availability, indicative scope, and mobilization notes within ${slaLabel}.`,
        detailPreview: ({ advisorName, slaLabel }) =>
          `${advisorName} checks requirements, catalog references, and indicative scope within ${slaLabel}.`,
      },
      'contact-scheduled': {
        label: 'Contact Scheduled',
        shortSubPreview: 'Call or briefing',
        shortSubDone: 'Slot confirmed',
        shortSubActive: 'Slot confirmed',
        shortSubUpcoming: 'Awaiting slot',
        detailActive: ({ appointmentLabel, advisorName }) =>
          appointmentLabel
            ? `Confirmed briefing: ${appointmentLabel} with ${advisorName}. Sync to your calendar above or download the .ics file.`
            : `Direct contact has been marked as scheduled with ${advisorName}.`,
        detailCompleted: ({ appointmentLabel, advisorName }) =>
          appointmentLabel
            ? `Confirmed briefing: ${appointmentLabel} with ${advisorName}.`
            : `Direct consultation scheduled with ${advisorName}.`,
        detailUpcoming: ({ slaLabel, appointmentLabel, isUrgent }) =>
          appointmentLabel
            ? `Preferred slot noted: ${appointmentLabel}. Final confirmation follows within ${slaLabel}.`
            : isUrgent
              ? `Direct priority callback will be placed within ${slaLabel}. You can also confirm this step once your call is booked.`
              : `A division advisor will confirm a call, video, or site visit time within ${slaLabel}.`,
        detailPreview: ({ slaLabel, appointmentLabel }) =>
          appointmentLabel
            ? `Your selected slot (${appointmentLabel}) locks in immediately upon submission with Google, Outlook, and Apple calendar sync.`
            : `Our advisor confirms a phone, video, or in-person meeting within ${slaLabel} — or pick a slot above before submitting.`,
      },
    },
    slaStandard: '1 business day',
    slaUrgent: '2 business hours',
    assignedLeadLabel: 'Desk contact',
    updateStatusLabel: 'Update status',
    markScheduledCta: 'Mark contact scheduled',
    openChatCta: 'Message desk',
    justNow: 'Just now',
    updatedPrefix: 'Updated',
    allMilestonesReached: 'Scheduled',
  },
  hi: {
    navAriaLabel: 'परामर्श पूछताछ स्थिति प्रगति',
    headingLive: 'पूछताछ स्थिति',
    headingRoadmap: 'सबमिट करने के बाद',
    headingLatest: 'नवीनतम पूछताछ स्थिति',
    stepCounter: (current, total) => `चरण ${current} / ${total}`,
    roadmapTag: '3-चरणीय परामर्श प्रक्रिया',
    viewHistory: 'सभी पूछताछ',
    stateLabels: {
      completed: 'पूर्ण',
      current: 'प्रगति पर',
      upcoming: 'आगामी',
      confirmed: 'पुष्ट',
    },
    stages: {
      'inquiry-sent': {
        label: 'पूछताछ भेजी गई',
        shortSubPreview: 'संदर्भ जारी',
        shortSubDone: 'दर्ज व अग्रेषित',
        shortSubActive: 'प्राप्त हुई',
        shortSubUpcoming: 'सबमिट पर',
        detailActive: ({ divisionLabel }) =>
          `आपका अनुरोध दर्ज हो गया है और ${divisionLabel} डेस्क को सौंपा गया है।`,
        detailCompleted: ({ divisionLabel, submittedTime }) =>
          `${submittedTime ? `${submittedTime} को ` : ''}${divisionLabel} डेस्क को सुरक्षित रूप से भेजा गया।`,
        detailUpcoming: ({ divisionLabel }) =>
          `सबमिट करते ही संदर्भ संख्या जारी होगी और विवरण ${divisionLabel} डेस्क तक पहुँचेगा।`,
        detailPreview: ({ divisionLabel }) =>
          `सबमिट करने पर ME-2026 संदर्भ आईडी जारी होती है और आपका अनुरोध सीधे ${divisionLabel} डेस्क को भेजा जाता है।`,
      },
      'reviewing-request': {
        label: 'अनुरोध की समीक्षा',
        shortSubPreview: 'सलाहकार समीक्षा',
        shortSubDone: 'दायरा सत्यापित',
        shortSubActive: 'समीक्षाधीन',
        shortSubUpcoming: 'अगला चरण',
        detailActive: ({ advisorName, slaLabel, isUrgent }) =>
          isUrgent
            ? `तत्काल कॉलबैक प्राथमिकता। ${advisorName} आपके अनुरोध की समीक्षा कर रहे हैं (लक्ष्य: ${slaLabel})।`
            : `${advisorName} आपकी आवश्यकताओं और समय-सीमा की समीक्षा कर रहे हैं। अपेक्षित समय: ${slaLabel}।`,
        detailCompleted: ({ advisorName }) =>
          `${advisorName} के मार्गदर्शन में समीक्षा पूरी हुई और परामर्श के लिए तैयार है।`,
        detailUpcoming: ({ slaLabel }) =>
          `हमारे विभाग सलाहकार ${slaLabel} के भीतर उपलब्धता और दायरे की जाँच करेंगे।`,
        detailPreview: ({ advisorName, slaLabel }) =>
          `${advisorName} ${slaLabel} के भीतर आवश्यकताओं, संदर्भ आईडी और अनुमानित दायरे की समीक्षा करते हैं।`,
      },
      'contact-scheduled': {
        label: 'संपर्क निर्धारित',
        shortSubPreview: 'कॉल या बैठक',
        shortSubDone: 'स्लॉट पुष्ट',
        shortSubActive: 'स्लॉट पुष्ट',
        shortSubUpcoming: 'पुष्टि शेष',
        detailActive: ({ appointmentLabel, advisorName }) =>
          appointmentLabel
            ? `पुष्ट बैठक: ${appointmentLabel} (${advisorName})। ऊपर दिए विकल्प से कैलेंडर में जोड़ें।`
            : `${advisorName} के साथ सीधा संपर्क निर्धारित चिह्नित किया गया है।`,
        detailCompleted: ({ appointmentLabel, advisorName }) =>
          appointmentLabel
            ? `पुष्ट बैठक: ${appointmentLabel} (${advisorName})।`
            : `${advisorName} के साथ परामर्श निर्धारित है।`,
        detailUpcoming: ({ slaLabel, appointmentLabel }) =>
          appointmentLabel
            ? `चयनित स्लॉट: ${appointmentLabel}। अंतिम पुष्टि ${slaLabel} के भीतर।`
            : `विभाग सलाहकार ${slaLabel} के भीतर कॉल, वीडियो या साइट विज़िट का समय तय करेंगे।`,
        detailPreview: ({ slaLabel, appointmentLabel }) =>
          appointmentLabel
            ? `चयनित स्लॉट (${appointmentLabel}) सबमिट करते ही लॉक हो जाएगा और कैलेंडर सिंक उपलब्ध होगा।`
            : `हमारे सलाहकार ${slaLabel} के भीतर कॉल या बैठक तय करते हैं — या सबमिट से पहले स्लॉट चुनें।`,
      },
    },
    slaStandard: '1 कार्य दिवस',
    slaUrgent: '2 कार्य घंटे',
    assignedLeadLabel: 'डेस्क संपर्क',
    updateStatusLabel: 'स्थिति अपडेट करें',
    markScheduledCta: 'संपर्क निर्धारित चिह्नित करें',
    openChatCta: 'डेस्क से चैट',
    justNow: 'अभी',
    updatedPrefix: 'अपडेट',
    allMilestonesReached: 'निर्धारित',
  },
  ar: {
    navAriaLabel: 'مؤشر تقدم حالة الاستفسار',
    headingLive: 'حالة الطلب',
    headingRoadmap: 'بعد إرسال الطلب',
    headingLatest: 'حالة أحدث طلب',
    stepCounter: (current, total) => `المرحلة ${current} من ${total}`,
    roadmapTag: 'مسار استشاري من 3 مراحل',
    viewHistory: 'جميع الطلبات',
    stateLabels: {
      completed: 'مكتمل',
      current: 'قيد التنفيذ',
      upcoming: 'قادم',
      confirmed: 'مؤكد',
    },
    stages: {
      'inquiry-sent': {
        label: 'تم إرسال الطلب',
        shortSubPreview: 'إصدار المرجع',
        shortSubDone: 'تم التسجيل',
        shortSubActive: 'تم الاستلام',
        shortSubUpcoming: 'عند الإرسال',
        detailActive: ({ divisionLabel }) =>
          `تم تسجيل ملخص طلبك وتوجيهه إلى قسم ${divisionLabel} للتحقق.`,
        detailCompleted: ({ divisionLabel, submittedTime }) =>
          `تم تسجيل الطلب وتوجيهه إلى مكتب ${divisionLabel}${submittedTime ? ` في ${submittedTime}` : ''}.`,
        detailUpcoming: ({ divisionLabel }) =>
          `فور الإرسال يُصدر رقم مرجعي ويُحوّل طلبك إلى قسم ${divisionLabel}.`,
        detailPreview: ({ divisionLabel }) =>
          `عند الإرسال يُصدر رقم مرجعي ME-2026 ويصل طلبك مباشرةً إلى مكتب ${divisionLabel}.`,
      },
      'reviewing-request': {
        label: 'جارٍ مراجعة الطلب',
        shortSubPreview: 'مراجعة المستشار',
        shortSubDone: 'تم التحقق',
        shortSubActive: 'قيد المراجعة',
        shortSubUpcoming: 'الخطوة التالية',
        detailActive: ({ advisorName, slaLabel, isUrgent }) =>
          isUrgent
            ? `أولوية اتصال عاجلة. يراجع ${advisorName} طلبك مع استجابة مستهدفة خلال ${slaLabel}.`
            : `يراجع ${advisorName} المتطلبات والرموز المرجعية والجدول الزمني. المدة المتوقعة: ${slaLabel}.`,
        detailCompleted: ({ advisorName }) =>
          `تمت مراجعة الطلب بإشراف ${advisorName} واعتماده للتواصل المباشر.`,
        detailUpcoming: ({ slaLabel }) =>
          `يتحقق مستشار القسم من التوفر والنطاق التقديري خلال ${slaLabel}.`,
        detailPreview: ({ advisorName, slaLabel }) =>
          `يراجع ${advisorName} المتطلبات والرموز المرجعية والنطاق التقديري خلال ${slaLabel}.`,
      },
      'contact-scheduled': {
        label: 'تم جدولة التواصل',
        shortSubPreview: 'مكالمة أو اجتماع',
        shortSubDone: 'الموعد مؤكد',
        shortSubActive: 'الموعد مؤكد',
        shortSubUpcoming: 'بانتظار الموعد',
        detailActive: ({ appointmentLabel, advisorName }) =>
          appointmentLabel
            ? `موعد مؤكد: ${appointmentLabel} مع ${advisorName}. يمكنك مزامنته مع التقويم أعلاه.`
            : `تم تحديد حالة التواصل المباشر كمجدول مع ${advisorName}.`,
        detailCompleted: ({ appointmentLabel, advisorName }) =>
          appointmentLabel
            ? `موعد مؤكد: ${appointmentLabel} مع ${advisorName}.`
            : `تم جدولة الاستشارة المباشرة مع ${advisorName}.`,
        detailUpcoming: ({ slaLabel, appointmentLabel }) =>
          appointmentLabel
            ? `الموعد المفضل مسجل: ${appointmentLabel}. التأكيد النهائي خلال ${slaLabel}.`
            : `سيتواصل مستشار القسم لتأكيد موعد مكالمة أو اجتماع خلال ${slaLabel}.`,
        detailPreview: ({ slaLabel, appointmentLabel }) =>
          appointmentLabel
            ? `يُثبّت موعدك المختار (${appointmentLabel}) فور الإرسال مع خيار مزامنة التقويم.`
            : `يؤكد مستشارنا موعد مكالمة أو اجتماع خلال ${slaLabel} — أو اختر موعدًا أعلاه قبل الإرسال.`,
      },
    },
    slaStandard: 'يوم عمل واحد',
    slaUrgent: 'ساعتين عمل',
    assignedLeadLabel: 'مسؤول المكتب',
    updateStatusLabel: 'تحديث الحالة',
    markScheduledCta: 'تأكيد جدولة التواصل',
    openChatCta: 'مراسلة المكتب',
    justNow: 'الآن',
    updatedPrefix: 'تم التحديث',
    allMilestonesReached: 'مجدول',
  },
};

export function getInquiryStatusLabel(
  stage: InquiryStatusStage,
  language: Language
): string {
  const dict = COPY[language] ?? COPY.en;
  return dict.stages[stage].label;
}

function formatCompactTimestamp(
  iso: string | undefined,
  language: Language,
  justNowLabel: string
): string | undefined {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  const diffMs = Date.now() - date.getTime();
  if (diffMs >= 0 && diffMs < 60_000) {
    return justNowLabel;
  }
  const locale = language === 'hi' ? 'en-IN' : language === 'ar' ? 'ar-AE' : 'en-GB';
  try {
    return date.toLocaleString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

interface InquiryStatusTrackerProps {
  language: Language;
  /** 'receipt' for post-submission confirmation, 'overview' for pre-submission/latest-record strip, 'compact' for saved history rows */
  variant: 'receipt' | 'overview' | 'compact';
  /** Null/undefined when previewing the 3-stage roadmap before any inquiry has been submitted */
  status: InquiryStatusStage | null;
  referenceId?: string;
  division: TrackerDivision;
  divisionLabel: string;
  submittedAtIso?: string;
  statusUpdatedAtIso?: string;
  appointmentSummary?: string;
  isUrgentCallback?: boolean;
  onChangeStatus?: (nextStatus: InquiryStatusStage) => void;
  onOpenLiveChat?: (division?: DivisionId) => void;
  onOpenHistory?: () => void;
}

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function InquiryStatusTracker({
  language,
  variant,
  status,
  referenceId,
  division,
  divisionLabel,
  submittedAtIso,
  statusUpdatedAtIso,
  appointmentSummary,
  isUrgentCallback = false,
  onChangeStatus,
  onOpenLiveChat,
  onOpenHistory,
}: InquiryStatusTrackerProps) {
  const prefersReducedMotion = useReducedMotion();
  const dict = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';
  const isPreview = status === null;
  const activeIdx = status ? getInquiryStatusIndex(status) : -1;
  const isAllComplete = status === 'contact-scheduled';

  const [inspectedStage, setInspectedStage] = useState<InquiryStatusStage | null>(null);
  const effectiveInspected: InquiryStatusStage | null =
    variant === 'receipt'
      ? inspectedStage ?? status ?? 'reviewing-request'
      : inspectedStage;

  const advisor = getDivisionAdvisorInfo(division);
  const slaLabel = isUrgentCallback ? dict.slaUrgent : dict.slaStandard;
  const submittedTime = formatCompactTimestamp(submittedAtIso, language, dict.justNow);
  const updatedTime = formatCompactTimestamp(statusUpdatedAtIso, language, dict.justNow);

  const stageIcons: Record<InquiryStatusStage, typeof Send> = {
    'inquiry-sent': Send,
    'reviewing-request': FileSearch,
    'contact-scheduled': CalendarCheck2,
  };

  const getVisualState = (
    idx: number
  ): 'completed' | 'current' | 'confirmed' | 'upcoming' | 'preview' => {
    if (isPreview) return 'preview';
    if (isAllComplete) return idx === 2 ? 'confirmed' : 'completed';
    if (idx < activeIdx) return 'completed';
    if (idx === activeIdx) return 'current';
    return 'upcoming';
  };

  const getShortSublabel = (stageKey: InquiryStatusStage, idx: number): string => {
    const copy = dict.stages[stageKey];
    const visual = getVisualState(idx);
    if (visual === 'preview') {
      if (stageKey === 'reviewing-request') return slaLabel;
      if (stageKey === 'contact-scheduled' && appointmentSummary) {
        return copy.shortSubDone;
      }
      return copy.shortSubPreview;
    }
    if (visual === 'completed') {
      if (stageKey === 'inquiry-sent' && submittedTime) return submittedTime;
      return copy.shortSubDone;
    }
    if (visual === 'confirmed') {
      return copy.shortSubDone;
    }
    if (visual === 'current') {
      if (stageKey === 'reviewing-request') return slaLabel;
      return copy.shortSubActive;
    }
    return copy.shortSubUpcoming;
  };

  const getStageDetailText = (stageKey: InquiryStatusStage, idx: number): string => {
    const copy = dict.stages[stageKey];
    const visual = getVisualState(idx);
    const ctx = {
      divisionLabel,
      advisorName: advisor.name,
      slaLabel,
      submittedTime,
      appointmentLabel: appointmentSummary,
      isUrgent: isUrgentCallback,
    };
    if (visual === 'preview') return copy.detailPreview(ctx);
    if (visual === 'completed') return copy.detailCompleted(ctx);
    if (visual === 'current' || visual === 'confirmed') return copy.detailActive(ctx);
    return copy.detailUpcoming(ctx);
  };

  const renderNode = (stageKey: InquiryStatusStage, idx: number) => {
    const visual = getVisualState(idx);
    const Icon = stageIcons[stageKey];
    const isCompact = variant === 'compact';
    const sizeCls = isCompact ? 'h-6 w-6' : 'h-7 w-7 sm:h-8 sm:w-8';
    const iconCls = isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5';

    if (visual === 'completed' || visual === 'confirmed') {
      return (
        <span
          className={`relative flex ${sizeCls} shrink-0 items-center justify-center rounded-full bg-[#1E6B43] text-white border border-[#1E6B43] transition-colors duration-200 ${
            visual === 'confirmed'
              ? 'ring-[3px] ring-[#1E6B43]/20 dark:ring-[#5BD68D]/25'
              : ''
          }`}
        >
          <motion.span
            key={`${stageKey}-${visual}`}
            initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.65, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 440, damping: 24 }
            }
            className="flex items-center justify-center"
          >
            <Check className={iconCls} strokeWidth={2.6} aria-hidden="true" />
          </motion.span>
        </span>
      );
    }

    if (visual === 'current') {
      return (
        <span
          className={`relative flex ${sizeCls} shrink-0 items-center justify-center rounded-full bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border border-[#121417] dark:border-[#D69E56] ring-[3px] ring-[#9A5B13]/20 dark:ring-[#D69E56]/25 transition-colors duration-200`}
        >
          <Icon className={iconCls} strokeWidth={2.1} aria-hidden="true" />
        </span>
      );
    }

    if (visual === 'preview') {
      return (
        <span
          className={`relative flex ${sizeCls} shrink-0 items-center justify-center rounded-full bg-white dark:bg-[#16191D] text-[#525866] dark:text-[#CBD1DB] border border-[#D4D2C9] dark:border-[#323740] transition-colors duration-200 group-hover:border-[#9A5B13] group-hover:text-[#9A5B13] dark:group-hover:border-[#D69E56] dark:group-hover:text-[#F2B766]`}
        >
          <Icon className={iconCls} strokeWidth={1.9} aria-hidden="true" />
        </span>
      );
    }

    return (
      <span
        className={`relative flex ${sizeCls} shrink-0 items-center justify-center rounded-full bg-white dark:bg-[#16191D] text-[#6B7280] dark:text-[#8E95A2] border border-[#D9D8D0] dark:border-[#323740] transition-colors duration-200 group-hover:border-[#9A5B13]/70 dark:group-hover:border-[#D69E56]/70`}
      >
        <Icon className={iconCls} strokeWidth={1.85} aria-hidden="true" />
      </span>
    );
  };

  const inspectedIdx = effectiveInspected
    ? getInquiryStatusIndex(effectiveInspected)
    : -1;
  const inspectedVisual = inspectedIdx >= 0 ? getVisualState(inspectedIdx) : 'preview';

  const headerTitle =
    variant === 'overview'
      ? isPreview
        ? dict.headingRoadmap
        : dict.headingLatest
      : dict.headingLive;

  const wrapperCls =
    variant === 'receipt'
      ? 'pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-3.5'
      : variant === 'overview'
        ? 'mt-5 pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-3 print:hidden'
        : 'pb-3 border-b border-[#E6E4DC] dark:border-[#262B33] space-y-2.5';

  const connectorTopCls =
    variant === 'compact' ? 'mt-[11px]' : 'mt-[13px] sm:mt-[15px]';

  return (
    <div
      role="region"
      aria-label={dict.navAriaLabel}
      className={wrapperCls}
    >
      {/* Clean editorial header metadata line (zero pill boxes) */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
        <div className="min-w-0 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
            {headerTitle}
          </span>
          {!isPreview && status && (
            <>
              <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280]">
                ·
              </span>
              <span
                className={`font-semibold ${
                  isAllComplete
                    ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                    : 'text-[#9A5B13] dark:text-[#F2B766]'
                }`}
              >
                {dict.stages[status].label}
              </span>
            </>
          )}
          {variant === 'overview' && referenceId && (
            <>
              <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280]">
                ·
              </span>
              <span
                dir="ltr"
                className="font-mono text-[11px] font-medium text-[#525866] dark:text-[#A5ACB8] tabular-nums"
              >
                {referenceId}
              </span>
            </>
          )}
          {isPreview && (
            <>
              <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280]">
                ·
              </span>
              <span className="text-[11px] text-[#525866] dark:text-[#A5ACB8]">
                {dict.roadmapTag}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isPreview && status && (
            <span
              dir="ltr"
              className={`font-mono text-[11px] font-semibold tabular-nums ${
                isAllComplete
                  ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                  : 'text-[#525866] dark:text-[#A5ACB8]'
              }`}
            >
              {dict.stepCounter(activeIdx + 1, 3)}
            </span>
          )}
          {variant === 'overview' && !isPreview && onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
            >
              <History className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>{dict.viewHistory}</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal 3-stage progress rail with GPU-composited scaleX connectors */}
      <ol className="flex items-start justify-between gap-1 sm:gap-1.5">
        {INQUIRY_STATUS_ORDER.map((stageKey, idx) => {
          const visual = getVisualState(idx);
          const showConnector = idx < INQUIRY_STATUS_ORDER.length - 1;
          const isSelected = effectiveInspected === stageKey;
          const stageCopy = dict.stages[stageKey];
          const shortSub = getShortSublabel(stageKey, idx);

          const connectorScale = isPreview
            ? 0
            : isAllComplete
              ? 1
              : idx < activeIdx
                ? 1
                : idx === activeIdx
                  ? 0.42
                  : 0;

          const connectorDone = !isPreview && (isAllComplete || idx < activeIdx);

          const ariaStateText =
            visual === 'completed'
              ? dict.stateLabels.completed
              : visual === 'confirmed'
                ? dict.stateLabels.confirmed
                : visual === 'current'
                  ? dict.stateLabels.current
                  : dict.stateLabels.upcoming;

          return (
            <li
              key={stageKey}
              className={`flex items-start min-w-0 ${
                showConnector ? 'flex-1' : 'shrink-0'
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setInspectedStage((prev) =>
                    variant === 'receipt'
                      ? stageKey
                      : prev === stageKey
                        ? null
                        : stageKey
                  )
                }
                aria-current={
                  visual === 'current' || visual === 'confirmed' ? 'step' : undefined
                }
                aria-expanded={variant === 'receipt' ? undefined : isSelected}
                aria-label={`${idx + 1}. ${stageCopy.label} — ${ariaStateText}`}
                className={`group flex flex-col items-center text-center rounded-md px-1 py-1 -mx-0.5 -my-1 min-h-[44px] transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                  variant === 'compact'
                    ? 'w-[74px] sm:w-[118px]'
                    : 'w-[78px] sm:w-[132px]'
                } ${
                  isSelected && variant !== 'receipt'
                    ? 'bg-[#EBEAE4]/80 dark:bg-[#1E2228]'
                    : isSelected && variant === 'receipt'
                      ? 'bg-[#FAF7F0] dark:bg-[#1E1A14]'
                      : 'hover:bg-[#EBEAE4]/60 dark:hover:bg-[#1E2228]/70'
                }`}
              >
                {renderNode(stageKey, idx)}
                <span
                  className={`mt-1.5 leading-tight transition-colors duration-150 ${
                    variant === 'compact'
                      ? 'text-[10px] sm:text-[11px]'
                      : 'text-[10.5px] sm:text-xs'
                  } ${
                    visual === 'completed' || visual === 'confirmed'
                      ? 'font-semibold text-[#121417] dark:text-[#F7F7F4]'
                      : visual === 'current'
                        ? 'font-semibold text-[#121417] dark:text-[#F7F7F4]'
                        : visual === 'preview'
                          ? 'font-medium text-[#121417] dark:text-[#E5E7EB] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766]'
                          : 'font-medium text-[#525866] dark:text-[#9CA3AF]'
                  }`}
                >
                  {stageCopy.label}
                </span>
                <span
                  className={`mt-0.5 text-[9.5px] sm:text-[10px] leading-tight tabular-nums truncate max-w-full ${
                    visual === 'confirmed' || visual === 'completed'
                      ? 'text-[#1E6B43] dark:text-[#5BD68D] font-medium'
                      : visual === 'current'
                        ? 'text-[#9A5B13] dark:text-[#F2B766] font-medium'
                        : 'text-[#6B7280] dark:text-[#8E95A2]'
                  }`}
                >
                  {shortSub}
                </span>
              </button>

              {showConnector && (
                <div
                  aria-hidden="true"
                  className={`relative flex-1 min-w-[10px] sm:min-w-[24px] h-[2px] ${connectorTopCls} mx-0.5 sm:mx-2 rounded-full overflow-hidden ${
                    isPreview
                      ? 'border-t border-dashed border-[#C7C5BC] dark:border-[#3A404B] h-0 bg-transparent'
                      : 'bg-[#DDDCD4] dark:bg-[#2A2E35]'
                  }`}
                >
                  {!isPreview && (
                    <motion.div
                      initial={false}
                      animate={{ scaleX: connectorScale }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : { duration: 0.36, ease: EDITORIAL_EASE }
                      }
                      className={`h-full w-full rounded-full transition-colors duration-250 ${
                        isRtl ? 'origin-right' : 'origin-left'
                      } ${
                        connectorDone
                          ? 'bg-[#1E6B43] dark:bg-[#5BD68D]'
                          : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                      }`}
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {/* Live status detail readout (always visible on receipt, toggleable on click for overview/compact) */}
      <AnimatePresence mode="wait" initial={false}>
        {effectiveInspected && (
          <motion.div
            key={`${variant}-${effectiveInspected}-${status ?? 'preview'}`}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -2 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.16,
              ease: EDITORIAL_EASE,
            }}
            className={`text-xs leading-relaxed pt-2.5 border-t border-[#EBEAE4] dark:border-[#262B33] space-y-2 ${
              variant === 'receipt' ? '' : 'text-[11.5px]'
            }`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[11px]">
                <span className="font-mono font-semibold text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                  0{inspectedIdx + 1}.
                </span>
                <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                  {dict.stages[effectiveInspected].label}
                </span>
                {!isPreview && (
                  <>
                    <span aria-hidden="true" className="text-[#848A96]">
                      ·
                    </span>
                    <span
                      className={`font-semibold ${
                        inspectedVisual === 'completed' || inspectedVisual === 'confirmed'
                          ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                          : inspectedVisual === 'current'
                            ? 'text-[#9A5B13] dark:text-[#F2B766]'
                            : 'text-[#6B7280] dark:text-[#8E95A2]'
                      }`}
                    >
                      {inspectedVisual === 'completed'
                        ? dict.stateLabels.completed
                        : inspectedVisual === 'confirmed'
                          ? dict.stateLabels.confirmed
                          : inspectedVisual === 'current'
                            ? dict.stateLabels.current
                            : dict.stateLabels.upcoming}
                    </span>
                  </>
                )}
              </div>
              {updatedTime && !isPreview && effectiveInspected === status && (
                <span className="font-mono text-[10.5px] text-[#6B7280] dark:text-[#8E95A2] tabular-nums">
                  {dict.updatedPrefix} {updatedTime}
                </span>
              )}
            </div>

            <p className="text-[#4B515C] dark:text-[#CBD1DB]">
              {getStageDetailText(effectiveInspected, inspectedIdx)}
            </p>

            {variant === 'receipt' && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-1 text-[11px] text-[#525866] dark:text-[#A5ACB8]">
                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
                  <span>{dict.assignedLeadLabel}:</span>
                  <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    {advisor.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${advisor.email}`}
                    className="font-mono text-[#121417] dark:text-[#E5E7EB] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors break-all"
                  >
                    {advisor.email}
                  </a>
                </div>
                {onOpenLiveChat && (
                  <button
                    type="button"
                    onClick={() => onOpenLiveChat(advisor.chatDivision)}
                    className="print:hidden inline-flex items-center gap-1 font-semibold text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors whitespace-nowrap cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-xs"
                  >
                    <MessageSquare className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{dict.openChatCta}</span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive milestone updater for submitted inquiries (persisted to localStorage) */}
      {!isPreview && status && onChangeStatus && (
        <div className="print:hidden pt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
            {dict.updateStatusLabel}:
          </span>
          <div
            role="group"
            aria-label={dict.updateStatusLabel}
            className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-md bg-[#F2F1EC] dark:bg-[#1B1F26] border border-[#E3E2DC] dark:border-[#2A2E35]"
          >
            {INQUIRY_STATUS_ORDER.map((stageKey) => {
              const isActive = status === stageKey;
              return (
                <button
                  key={stageKey}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    onChangeStatus(stageKey);
                    setInspectedStage(stageKey);
                  }}
                  className={`px-2 py-1 min-h-[28px] rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                    isActive
                      ? stageKey === 'contact-scheduled'
                        ? 'bg-[#1E6B43] text-white font-semibold'
                        : 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] font-semibold'
                      : 'text-[#4B515C] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                  }`}
                >
                  {dict.stages[stageKey].label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
