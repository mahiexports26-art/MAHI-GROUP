import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Database,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Language } from '../i18n/LanguageContext';

export type SubmissionStage =
  | 'idle'
  | 'validating'
  | 'validation-failed'
  | 'transmitting'
  | 'confirming';

interface StageCopy {
  steps: {
    validating: string;
    transmitting: string;
    confirming: string;
  };
  status: {
    validating: string;
    transmitting: (divisionLabel: string) => string;
    confirming: string;
    validationFailed: (errorCount: number) => string;
  };
  attachments: {
    both: string;
    roi: string;
    appointment: string;
  };
  button: {
    validating: string;
    transmitting: string;
    confirming: string;
  };
}

const COPY: Record<Language, StageCopy> = {
  en: {
    steps: {
      validating: 'Form Validation',
      transmitting: 'Database Transmission',
      confirming: 'Reference Assigned',
    },
    status: {
      validating: 'Checking contact details and inquiry scope…',
      transmitting: (divisionLabel) =>
        `Encrypting & transmitting brief to ${divisionLabel}…`,
      confirming: 'Inquiry recorded — preparing confirmation dossier',
      validationFailed: (count) =>
        count === 1
          ? 'Validation paused — please review the highlighted field above.'
          : `Validation paused — please review the ${count} highlighted fields above.`,
    },
    attachments: {
      both: 'ROI forecast & consultation slot attached',
      roi: 'ROI forecast attached',
      appointment: 'Consultation slot attached',
    },
    button: {
      validating: 'Validating…',
      transmitting: 'Transmitting…',
      confirming: 'Confirmed',
    },
  },
  hi: {
    steps: {
      validating: 'फ़ॉर्म सत्यापन',
      transmitting: 'डेटाबेस प्रेषण',
      confirming: 'संदर्भ जारी',
    },
    status: {
      validating: 'संपर्क विवरण और पूछताछ दायरे की जाँच हो रही है…',
      transmitting: (divisionLabel) =>
        `${divisionLabel} को सुरक्षित रूप से भेजा जा रहा है…`,
      confirming: 'पूछताछ दर्ज — पुष्टि सारांश तैयार हो रहा है',
      validationFailed: (count) =>
        count === 1
          ? 'सत्यापन रुका — कृपया ऊपर हाइलाइट किए गए फ़ील्ड की समीक्षा करें।'
          : `सत्यापन रुका — कृपया ऊपर हाइलाइट किए गए ${count} फ़ील्ड की समीक्षा करें।`,
    },
    attachments: {
      both: 'ROI अनुमान और अपॉइंटमेंट स्लॉट संलग्न',
      roi: 'ROI अनुमान संलग्न',
      appointment: 'अपॉइंटमेंट स्लॉट संलग्न',
    },
    button: {
      validating: 'सत्यापन…',
      transmitting: 'प्रेषण…',
      confirming: 'पुष्ट हुआ',
    },
  },
  ar: {
    steps: {
      validating: 'التحقق من النموذج',
      transmitting: 'الإرسال إلى قاعدة البيانات',
      confirming: 'إصدار المرجع',
    },
    status: {
      validating: 'جارٍ التحقق من بيانات الاتصال ونطاق الطلب…',
      transmitting: (divisionLabel) =>
        `جارٍ التشفير وإرسال الملخص إلى ${divisionLabel}…`,
      confirming: 'تم تسجيل الطلب — جارٍ تجهيز ملخص التأكيد',
      validationFailed: (count) =>
        count === 1
          ? 'توقف التحقق — يرجى مراجعة الحقل المحدد أعلاه.'
          : `توقف التحقق — يرجى مراجعة الحقول الـ ${count} المحددة أعلاه.`,
    },
    attachments: {
      both: 'تم إرفاق توقعات العائد وموعد الاستشارة',
      roi: 'تم إرفاق توقعات العائد',
      appointment: 'تم إرفاق موعد الاستشارة',
    },
    button: {
      validating: 'جارٍ التحقق…',
      transmitting: 'جارٍ الإرسال…',
      confirming: 'تم التأكيد',
    },
  },
};

export function getSubmissionProgressFraction(stage: SubmissionStage): number {
  switch (stage) {
    case 'validating':
      return 0.36;
    case 'validation-failed':
      return 0.36;
    case 'transmitting':
      return 0.84;
    case 'confirming':
      return 1;
    default:
      return 0;
  }
}

export function getSubmitButtonStageLabel(
  stage: SubmissionStage,
  language: Language,
  idleLabel: string
): string {
  const dict = COPY[language] ?? COPY.en;
  if (stage === 'validating') return dict.button.validating;
  if (stage === 'transmitting') return dict.button.transmitting;
  if (stage === 'confirming') return dict.button.confirming;
  return idleLabel;
}

interface InquirySubmissionTopBarProps {
  stage: SubmissionStage;
  isRtl: boolean;
}

/**
 * Subtle 3px hairline progress ribbon pinned to the top edge of the
 * ConsultationDesk form card. Uses GPU-composited scaleX transforms with
 * zero layout shift and respects prefers-reduced-motion.
 */
export function InquirySubmissionTopBar({
  stage,
  isRtl,
}: InquirySubmissionTopBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const isVisible = stage !== 'idle';
  const progress = getSubmissionProgressFraction(stage);
  const isError = stage === 'validation-failed';
  const isDone = stage === 'confirming';
  const isFlowing = stage === 'validating' || stage === 'transmitting';

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="inquiry-top-ribbon"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.22 }}
          className="absolute top-0 inset-x-0 h-[3px] z-20 pointer-events-none overflow-hidden bg-[#E3E2DC]/80 dark:bg-[#2A2E35]"
        >
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: progress }}
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : {
                    duration:
                      stage === 'transmitting'
                        ? 0.65
                        : stage === 'confirming'
                          ? 0.28
                          : 0.38,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            className={`relative h-full w-full transition-colors duration-300 ${
              isRtl ? 'origin-right' : 'origin-left'
            } ${
              isError
                ? 'bg-[#B91C1C]'
                : isDone
                  ? 'bg-[#1E6B43]'
                  : 'bg-gradient-to-r from-[#9A5B13] via-[#D69E56] to-[#9A5B13]'
            }`}
          >
            {isFlowing && !prefersReducedMotion && (
              <motion.span
                initial={{ x: isRtl ? '100%' : '-100%' }}
                animate={{ x: isRtl ? '-100%' : '100%' }}
                transition={{
                  repeat: Infinity,
                  duration: 1.15,
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/55 to-transparent"
              />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface InquirySubmissionProgressProps {
  stage: SubmissionStage;
  language: Language;
  divisionLabel: string;
  hasRoi: boolean;
  hasAppointment: boolean;
  errorCount: number;
}

const ORDERED_STEPS = ['validating', 'transmitting', 'confirming'] as const;
type OrderedStepKey = (typeof ORDERED_STEPS)[number];

function getStepIndex(stage: SubmissionStage): number {
  if (stage === 'validating' || stage === 'validation-failed') return 0;
  if (stage === 'transmitting') return 1;
  if (stage === 'confirming') return 2;
  return -1;
}

/**
 * Compact architectural stepper displayed right above the submit action row
 * during active inquiry submission (form validation -> database transmission
 * -> reference assignment) or briefly when validation pauses on errors.
 */
export function InquirySubmissionProgress({
  stage,
  language,
  divisionLabel,
  hasRoi,
  hasAppointment,
  errorCount,
}: InquirySubmissionProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const dict = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';
  const activeIndex = getStepIndex(stage);
  const pct = Math.round(getSubmissionProgressFraction(stage) * 100);

  const attachmentNote =
    hasRoi && hasAppointment
      ? dict.attachments.both
      : hasRoi
        ? dict.attachments.roi
        : hasAppointment
          ? dict.attachments.appointment
          : null;

  const statusText =
    stage === 'validating'
      ? dict.status.validating
      : stage === 'transmitting'
        ? dict.status.transmitting(divisionLabel)
        : stage === 'confirming'
          ? dict.status.confirming
          : stage === 'validation-failed'
            ? dict.status.validationFailed(Math.max(1, errorCount))
            : '';

  const renderStepIcon = (stepKey: OrderedStepKey, idx: number) => {
    const isCompleted =
      stage === 'confirming' || (activeIndex > idx && stage !== 'validation-failed');
    const isActive =
      stage !== 'confirming' && stage !== 'validation-failed' && activeIndex === idx;

    if (isCompleted) {
      return (
        <motion.span
          key={`${stepKey}-done`}
          initial={prefersReducedMotion ? { scale: 1 } : { scale: 0.72, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 460, damping: 24 }
          }
          className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1E6B43] text-white"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
        </motion.span>
      );
    }

    if (isActive) {
      return (
        <span className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#9A5B13]/70 bg-[#FAF7F0] text-[#9A5B13] dark:border-[#D69E56]/70 dark:bg-[#231D15] dark:text-[#D69E56]">
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 1, opacity: 0.35 }}
              animate={{ scale: 1.5, opacity: 0 }}
              transition={{
                repeat: Infinity,
                duration: 1.5,
                ease: 'easeOut',
              }}
              className="absolute inset-0 rounded-full border border-[#9A5B13]/60 dark:border-[#D69E56]/60"
            />
          )}
          <Loader2
            className={`h-3.5 w-3.5 ${prefersReducedMotion ? '' : 'animate-spin'}`}
            aria-hidden="true"
          />
        </span>
      );
    }

    const IdleIcon =
      stepKey === 'validating'
        ? ShieldCheck
        : stepKey === 'transmitting'
          ? Database
          : CheckCircle2;

    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#D9D8D0] bg-[#F7F7F4] text-[#848A96] dark:border-[#323740] dark:bg-[#1E2228] dark:text-[#7E8591]">
        <IdleIcon className="h-3 w-3" aria-hidden="true" />
      </span>
    );
  };

  return (
    <AnimatePresence initial={false} mode="wait">
      {stage === 'validation-failed' ? (
        <motion.div
          key="inquiry-validation-failed"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, height: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="flex items-center gap-2.5 rounded-md border border-[#B91C1C]/35 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B] dark:border-[#F87171]/35 dark:bg-[#2A1517] dark:text-[#FCA5A5]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#B91C1C] dark:text-[#F87171]" aria-hidden="true" />
            <span className="font-medium leading-snug">{statusText}</span>
          </div>
        </motion.div>
      ) : stage !== 'idle' ? (
        <motion.div
          key="inquiry-active-progress"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, height: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="rounded-md border border-[#E3E2DC] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(18,20,23,0.03)] dark:border-[#2A2E35] dark:bg-[#16191D]">
            {/* Top status line & percentage */}
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                  {statusText}
                </p>
                {stage === 'transmitting' && attachmentNote && (
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 truncate">
                    {attachmentNote}
                  </p>
                )}
              </div>
              <span
                dir="ltr"
                className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 transition-colors duration-300 ${
                  stage === 'confirming'
                    ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                    : 'text-[#9A5B13] dark:text-[#D69E56]'
                }`}
              >
                {pct}%
              </span>
            </div>

            {/* 3-Stage architectural stepper with animated connecting lines */}
            <ol className="flex items-start justify-between gap-2">
              {ORDERED_STEPS.map((stepKey, idx) => {
                const isCompleted = stage === 'confirming' || activeIndex > idx;
                const isActive = stage !== 'confirming' && activeIndex === idx;
                const showConnector = idx < ORDERED_STEPS.length - 1;
                const connectorFilled =
                  stage === 'confirming' || activeIndex > idx;
                const connectorInProgress =
                  stage !== 'confirming' && activeIndex === idx;

                return (
                  <li
                    key={stepKey}
                    className={`flex items-start ${
                      showConnector ? 'flex-1' : 'shrink-0'
                    }`}
                  >
                    <div className="flex flex-col items-center text-center min-w-[72px] sm:min-w-[104px]">
                      {renderStepIcon(stepKey, idx)}
                      <span
                        className={`mt-1.5 text-[10px] sm:text-[11px] leading-tight transition-colors duration-200 ${
                          isCompleted
                            ? 'font-semibold text-[#1E6B43] dark:text-[#5BD68D]'
                            : isActive
                              ? 'font-semibold text-[#121417] dark:text-[#F7F7F4]'
                              : 'font-normal text-[#6B7280] dark:text-[#8E95A2]'
                        }`}
                      >
                        {dict.steps[stepKey]}
                      </span>
                    </div>

                    {showConnector && (
                      <div
                        aria-hidden="true"
                        className="relative mt-3 h-[1.5px] flex-1 overflow-hidden bg-[#E3E2DC] dark:bg-[#2A2E35]"
                      >
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{
                            scaleX: connectorFilled
                              ? 1
                              : connectorInProgress
                                ? 0.55
                                : 0,
                          }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.01 }
                              : {
                                  duration: connectorFilled ? 0.32 : 0.58,
                                  ease: [0.22, 1, 0.36, 1],
                                }
                          }
                          className={`h-full w-full transition-colors duration-300 ${
                            isRtl ? 'origin-right' : 'origin-left'
                          } ${
                            stage === 'confirming'
                              ? 'bg-[#1E6B43]'
                              : connectorFilled
                                ? 'bg-[#1E6B43]/80'
                                : 'bg-[#9A5B13] dark:bg-[#D69E56]'
                          }`}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
