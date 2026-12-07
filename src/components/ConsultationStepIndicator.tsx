import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { Language } from '../i18n/LanguageContext';
import { SubmissionStage } from './InquirySubmissionProgress';

export type ConsultationStepNumber = 1 | 2 | 3;

interface ConsultationStepIndicatorProps {
  language: Language;
  contactCompletedCount: number;
  contactTotalRequired?: number;
  hasContactError: boolean;
  requirementsLength: number;
  requirementsMinLength?: number;
  hasRequirementsError: boolean;
  hasAppointment: boolean;
  hasAttachedRoi: boolean;
  focusedStep: 1 | 2 | null;
  submissionStage: SubmissionStage;
  confirmedReferenceId?: string | null;
  onSelectStep: (step: ConsultationStepNumber) => void;
}

interface IndicatorCopy {
  navAriaLabel: string;
  stepPrefix: (n: number) => string;
  stepOfTotal: (current: number, total: number) => string;
  allCompleteSummary: string;
  titles: {
    contact: string;
    requirements: string;
    confirmation: string;
  };
  shortTitles: {
    contact: string;
    requirements: string;
    confirmation: string;
  };
  hints: {
    fieldsDone: (done: number, total: number) => string;
    complete: string;
    needsReview: string;
    scopePrompt: string;
    charsMore: (remaining: number) => string;
    readyWithSlot: string;
    readyWithRoi: string;
    readyWithBoth: string;
    awaitingDetails: string;
    readyToSubmit: string;
    submitting: string;
    confirmed: string;
  };
  jumpTitle: (n: number, label: string) => string;
}

const COPY: Record<Language, IndicatorCopy> = {
  en: {
    navAriaLabel: 'Inquiry form progress',
    stepPrefix: (n) => `Step ${n}`,
    stepOfTotal: (current, total) => `Step ${current} of ${total}`,
    allCompleteSummary: 'Inquiry Confirmed',
    titles: {
      contact: 'Contact Details',
      requirements: 'Requirements',
      confirmation: 'Confirmation',
    },
    shortTitles: {
      contact: 'Contact Details',
      requirements: 'Requirements',
      confirmation: 'Confirmation',
    },
    hints: {
      fieldsDone: (done, total) => `${done} of ${total} required`,
      complete: 'Complete',
      needsReview: 'Needs review',
      scopePrompt: 'Division & brief',
      charsMore: (remaining) => `${remaining} more chars`,
      readyWithSlot: 'Complete · Slot set',
      readyWithRoi: 'Complete · ROI attached',
      readyWithBoth: 'Complete · Slot & ROI',
      awaitingDetails: 'Final step',
      readyToSubmit: 'Ready to submit',
      submitting: 'Submitting…',
      confirmed: 'Confirmed',
    },
    jumpTitle: (n, label) => `Jump to Step ${n}: ${label}`,
  },
  hi: {
    navAriaLabel: 'पूछताछ फ़ॉर्म प्रगति',
    stepPrefix: (n) => `चरण ${n}`,
    stepOfTotal: (current, total) => `चरण ${current} / ${total}`,
    allCompleteSummary: 'पूछताछ पुष्ट हुई',
    titles: {
      contact: 'संपर्क विवरण',
      requirements: 'आवश्यकताएँ',
      confirmation: 'पुष्टि',
    },
    shortTitles: {
      contact: 'संपर्क विवरण',
      requirements: 'आवश्यकताएँ',
      confirmation: 'पुष्टि',
    },
    hints: {
      fieldsDone: (done, total) => `${done}/${total} आवश्यक`,
      complete: 'पूर्ण',
      needsReview: 'समीक्षा आवश्यक',
      scopePrompt: 'विभाग व विवरण',
      charsMore: (remaining) => `${remaining} अक्षर शेष`,
      readyWithSlot: 'पूर्ण · स्लॉट चयनित',
      readyWithRoi: 'पूर्ण · ROI संलग्न',
      readyWithBoth: 'पूर्ण · स्लॉट व ROI',
      awaitingDetails: 'अंतिम चरण',
      readyToSubmit: 'भेजने के लिए तैयार',
      submitting: 'भेजा जा रहा है…',
      confirmed: 'पुष्ट हुआ',
    },
    jumpTitle: (n, label) => `चरण ${n} पर जाएँ: ${label}`,
  },
  ar: {
    navAriaLabel: 'تقدّم نموذج الاستفسار',
    stepPrefix: (n) => `الخطوة ${n}`,
    stepOfTotal: (current, total) => `الخطوة ${current} من ${total}`,
    allCompleteSummary: 'تم تأكيد الطلب',
    titles: {
      contact: 'بيانات الاتصال',
      requirements: 'المتطلبات',
      confirmation: 'التأكيد',
    },
    shortTitles: {
      contact: 'بيانات الاتصال',
      requirements: 'المتطلبات',
      confirmation: 'التأكيد',
    },
    hints: {
      fieldsDone: (done, total) => `${done} من ${total} مطلوب`,
      complete: 'مكتمل',
      needsReview: 'يرجى المراجعة',
      scopePrompt: 'القسم والملخص',
      charsMore: (remaining) => `متبقي ${remaining} أحرف`,
      readyWithSlot: 'مكتمل · تم تحديد موعد',
      readyWithRoi: 'مكتمل · مرفق العائد',
      readyWithBoth: 'مكتمل · موعد وعائد',
      awaitingDetails: 'الخطوة الأخيرة',
      readyToSubmit: 'جاهز للإرسال',
      submitting: 'جارٍ الإرسال…',
      confirmed: 'تم التأكيد',
    },
    jumpTitle: (n, label) => `الانتقال إلى الخطوة ${n}: ${label}`,
  },
};

type StepVisualState = 'completed' | 'active' | 'submitting' | 'error' | 'upcoming';

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ConsultationStepIndicator({
  language,
  contactCompletedCount,
  contactTotalRequired = 3,
  hasContactError,
  requirementsLength,
  requirementsMinLength = 10,
  hasRequirementsError,
  hasAppointment,
  hasAttachedRoi,
  focusedStep,
  submissionStage,
  confirmedReferenceId,
  onSelectStep,
}: ConsultationStepIndicatorProps) {
  const prefersReducedMotion = useReducedMotion();
  const dict = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';

  const isConfirmed = Boolean(confirmedReferenceId);
  const isSubmitting =
    submissionStage === 'validating' ||
    submissionStage === 'transmitting' ||
    submissionStage === 'confirming';

  const clampedContactCount = Math.max(0, Math.min(contactTotalRequired, contactCompletedCount));
  const isContactComplete = isConfirmed || (clampedContactCount === contactTotalRequired && !hasContactError);
  const isRequirementsComplete =
    isConfirmed || (requirementsLength >= requirementsMinLength && !hasRequirementsError);

  const activeStep: ConsultationStepNumber = isConfirmed
    ? 3
    : isSubmitting
      ? 3
      : hasContactError
        ? 1
        : hasRequirementsError
          ? 2
          : isContactComplete && isRequirementsComplete
            ? 3
            : focusedStep === 2 && !isRequirementsComplete
              ? 2
              : focusedStep === 1 && !isContactComplete
                ? 1
                : !isContactComplete
                  ? 1
                  : 2;

  const step1State: StepVisualState = isConfirmed
    ? 'completed'
    : hasContactError
      ? 'error'
      : isContactComplete
        ? 'completed'
        : activeStep === 1
          ? 'active'
          : 'upcoming';

  const step2State: StepVisualState = isConfirmed
    ? 'completed'
    : hasRequirementsError
      ? 'error'
      : isRequirementsComplete
        ? 'completed'
        : activeStep === 2
          ? 'active'
          : 'upcoming';

  const step3State: StepVisualState =
    isConfirmed || submissionStage === 'confirming'
      ? 'completed'
      : isSubmitting
        ? 'submitting'
        : isContactComplete && isRequirementsComplete
          ? 'active'
          : 'upcoming';

  const reqPartialRatio =
    requirementsLength <= 0
      ? 0
      : requirementsLength >= requirementsMinLength
        ? 1
        : Math.min(0.82, requirementsLength / requirementsMinLength);

  const connector1Fill = isConfirmed
    ? 1
    : isContactComplete
      ? 1
      : clampedContactCount / contactTotalRequired;

  const connector2Fill =
    isConfirmed || isSubmitting
      ? 1
      : isContactComplete && isRequirementsComplete
        ? 1
        : isRequirementsComplete
          ? 0.72
          : reqPartialRatio * 0.58;

  const overallPercent = isConfirmed
    ? 100
    : submissionStage === 'confirming'
      ? 98
      : submissionStage === 'transmitting'
        ? 90
        : submissionStage === 'validating'
          ? 78
          : Math.round(
              (clampedContactCount / contactTotalRequired) * 33.4 +
                (isRequirementsComplete ? 33.4 : reqPartialRatio * 24)
            );

  const step1Hint = hasContactError
    ? dict.hints.needsReview
    : isContactComplete
      ? dict.hints.complete
      : dict.hints.fieldsDone(clampedContactCount, contactTotalRequired);

  const step2Hint = hasRequirementsError
    ? dict.hints.needsReview
    : isRequirementsComplete
      ? hasAppointment && hasAttachedRoi
        ? dict.hints.readyWithBoth
        : hasAppointment
          ? dict.hints.readyWithSlot
          : hasAttachedRoi
            ? dict.hints.readyWithRoi
            : dict.hints.complete
      : requirementsLength > 0
        ? dict.hints.charsMore(Math.max(1, requirementsMinLength - requirementsLength))
        : dict.hints.scopePrompt;

  const step3Hint = isConfirmed
    ? confirmedReferenceId ?? dict.hints.confirmed
    : isSubmitting
      ? dict.hints.submitting
      : isContactComplete && isRequirementsComplete
        ? dict.hints.readyToSubmit
        : dict.hints.awaitingDetails;

  const steps: Array<{
    number: ConsultationStepNumber;
    title: string;
    shortTitle: string;
    hint: string;
    state: StepVisualState;
  }> = [
    {
      number: 1,
      title: dict.titles.contact,
      shortTitle: dict.shortTitles.contact,
      hint: step1Hint,
      state: step1State,
    },
    {
      number: 2,
      title: dict.titles.requirements,
      shortTitle: dict.shortTitles.requirements,
      hint: step2Hint,
      state: step2State,
    },
    {
      number: 3,
      title: dict.titles.confirmation,
      shortTitle: dict.shortTitles.confirmation,
      hint: step3Hint,
      state: step3State,
    },
  ];

  const activeTitle =
    activeStep === 1
      ? dict.titles.contact
      : activeStep === 2
        ? dict.titles.requirements
        : dict.titles.confirmation;

  const summaryKey = isConfirmed ? 'confirmed' : `step-${activeStep}-${hasContactError || hasRequirementsError ? 'err' : 'ok'}`;
  const isInteractive = !isConfirmed && !isSubmitting;

  const renderBadge = (stepNum: ConsultationStepNumber, state: StepVisualState) => {
    const baseClasses =
      'relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-mono font-semibold tabular-nums transition-colors duration-200';

    if (state === 'completed') {
      return (
        <span className={`${baseClasses} bg-[#1E6B43] dark:bg-[#1E6B43] text-white border border-[#1E6B43]`}>
          <motion.span
            key={`step-${stepNum}-check`}
            initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.55, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 460, damping: 24 }
            }
            className="flex items-center justify-center"
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2.6} aria-hidden="true" />
          </motion.span>
        </span>
      );
    }

    if (state === 'error') {
      return (
        <span className={`${baseClasses} bg-[#FEF2F2] dark:bg-[#2A1517] text-[#B91C1C] dark:text-[#FCA5A5] border border-[#B91C1C] dark:border-[#F87171]`}>
          <AlertCircle className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
        </span>
      );
    }

    if (state === 'submitting') {
      return (
        <span className={`${baseClasses} bg-[#FAF7F0] dark:bg-[#241E15] text-[#9A5B13] dark:text-[#F2B766] border border-[#9A5B13] dark:border-[#D69E56]`}>
          <Loader2
            className={`h-3.5 w-3.5 ${prefersReducedMotion ? '' : 'animate-spin'}`}
            aria-hidden="true"
          />
        </span>
      );
    }

    if (state === 'active') {
      return (
        <span className={`${baseClasses} bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border border-[#121417] dark:border-[#D69E56] ring-[3px] ring-[#9A5B13]/20 dark:ring-[#D69E56]/25`}>
          {stepNum}
        </span>
      );
    }

    return (
      <span className={`${baseClasses} bg-white dark:bg-[#16191D] text-[#525866] dark:text-[#9CA3AF] border border-[#D9D8D0] dark:border-[#323740]`}>
        {stepNum}
      </span>
    );
  };

  return (
    <nav
      aria-label={dict.navAriaLabel}
      className="mb-5 pb-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] print:hidden"
    >
      {/* Top quiet unboxed editorial progress line */}
      <div className="flex items-baseline justify-between gap-3 mb-3 text-xs">
        <div className="min-w-0 flex items-center gap-2 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={summaryKey}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.18, ease: EDITORIAL_EASE }}
              className="inline-flex items-center gap-1.5 truncate"
            >
              <span
                className={`font-semibold whitespace-nowrap ${
                  isConfirmed
                    ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                    : hasContactError || hasRequirementsError
                      ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                      : 'text-[#9A5B13] dark:text-[#F2B766]'
                }`}
              >
                {isConfirmed
                  ? dict.allCompleteSummary
                  : dict.stepOfTotal(activeStep, 3)}
              </span>
              <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280]">
                ·
              </span>
              <span className="font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                {isConfirmed && confirmedReferenceId ? confirmedReferenceId : activeTitle}
              </span>
            </motion.span>
          </AnimatePresence>
        </div>
        <span
          dir="ltr"
          className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 transition-colors duration-200 ${
            isConfirmed
              ? 'text-[#1E6B43] dark:text-[#5BD68D]'
              : overallPercent >= 67
                ? 'text-[#121417] dark:text-[#F7F7F4]'
                : 'text-[#525866] dark:text-[#A5ACB8]'
          }`}
        >
          {overallPercent}%
        </span>
      </div>

      {/* 3-Step horizontal bar with smooth scaleX rails */}
      <ol className="flex items-start justify-between gap-1 sm:gap-1.5">
        {steps.map((step, index) => {
          const isCurrent = !isConfirmed && activeStep === step.number;
          const showConnector = index < steps.length - 1;
          const connectorFill = index === 0 ? connector1Fill : connector2Fill;
          const connectorComplete =
            index === 0
              ? isContactComplete
              : isConfirmed || (isContactComplete && isRequirementsComplete);
          const connectorError = index === 0 ? hasContactError : hasRequirementsError;

          return (
            <li
              key={step.number}
              className={`flex items-start min-w-0 ${
                showConnector ? 'flex-1' : 'shrink-0'
              }`}
            >
              <button
                type="button"
                disabled={!isInteractive}
                onClick={() => onSelectStep(step.number)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`${dict.stepPrefix(step.number)}: ${step.title} — ${step.hint}`}
                title={isInteractive ? dict.jumpTitle(step.number, step.title) : undefined}
                className={`group flex flex-col sm:flex-row items-center sm:items-center gap-1.5 sm:gap-2.5 text-center sm:text-start rounded-md px-1.5 py-1 -mx-1.5 -my-1 min-h-[44px] sm:min-h-[40px] min-w-[78px] sm:min-w-0 max-w-[108px] sm:max-w-none shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                  isInteractive
                    ? 'cursor-pointer hover:bg-[#EBEAE4]/70 dark:hover:bg-[#1E2228]/80'
                    : 'cursor-default'
                }`}
              >
                {renderBadge(step.number, step.state)}

                <span className="min-w-0 flex flex-col leading-tight">
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] leading-none mb-1 whitespace-nowrap">
                    <span className="font-mono font-medium text-[#6B7280] dark:text-[#8E95A2] tabular-nums">
                      {dict.stepPrefix(step.number)}
                    </span>
                    <span aria-hidden="true" className="text-[#B4B6BC] dark:text-[#4B5260]">
                      ·
                    </span>
                    <span
                      className={`tabular-nums truncate max-w-[104px] transition-colors duration-150 ${
                        step.state === 'completed'
                          ? 'text-[#1E6B43] dark:text-[#5BD68D] font-semibold'
                          : step.state === 'error'
                            ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                            : step.state === 'active' || step.state === 'submitting'
                              ? 'text-[#9A5B13] dark:text-[#F2B766] font-semibold'
                              : 'text-[#6B7280] dark:text-[#8E95A2]'
                      }`}
                    >
                      {step.hint}
                    </span>
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs font-semibold leading-snug sm:whitespace-nowrap transition-colors duration-150 ${
                      step.state === 'completed'
                        ? 'text-[#121417] dark:text-[#F7F7F4]'
                        : step.state === 'error'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : step.state === 'active' || step.state === 'submitting'
                            ? 'text-[#121417] dark:text-[#F7F7F4]'
                            : 'text-[#525866] dark:text-[#9CA3AF] group-hover:text-[#121417] dark:group-hover:text-[#F7F7F4]'
                    }`}
                  >
                    {step.shortTitle}
                  </span>
                </span>
              </button>

              {showConnector && (
                <div
                  aria-hidden="true"
                  className="relative flex-1 min-w-[16px] sm:min-w-[24px] h-[2px] mt-[13px] sm:mt-[15px] mx-1 sm:mx-3 rounded-full overflow-hidden bg-[#DDDCD4] dark:bg-[#2A2E35]"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleX: Math.max(0, Math.min(1, connectorFill)) }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.01 }
                        : { duration: 0.34, ease: EDITORIAL_EASE }
                    }
                    className={`h-full w-full rounded-full transition-colors duration-250 ${
                      isRtl ? 'origin-right' : 'origin-left'
                    } ${
                      connectorError
                        ? 'bg-[#B91C1C] dark:bg-[#F87171]'
                        : connectorComplete
                          ? 'bg-[#1E6B43] dark:bg-[#5BD68D]'
                          : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                    }`}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
