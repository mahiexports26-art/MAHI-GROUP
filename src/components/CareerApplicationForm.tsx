import {
  ChangeEvent,
  DragEvent,
  FormEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  FileImage,
  FileText,
  Loader2,
  Mail,
  MessageCircle,
  Paperclip,
  RotateCcw,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CAREERS_CONTACT } from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { downloadConsultationSummaryPdf } from '../utils/consultationSummaryPdf';
import {
  INQUIRY_HISTORY_STORAGE_KEY,
  appendInquiryHistoryRecord,
  updateInquiryHistoryStatus,
} from './InquiryHistoryPanel';
import {
  InquiryStatusStage,
  InquiryStatusTracker,
} from './InquiryStatusTracker';
import {
  InquirySubmissionProgress,
  InquirySubmissionTopBar,
  SubmissionStage,
  getSubmitButtonStageLabel,
} from './InquirySubmissionProgress';
import { ReceiptConfettiBurst } from './ReceiptConfettiBurst';

export interface CareerRoleOption {
  id: string;
  code: string;
  title: string;
  divisionLabel: string;
  location: string;
}

type DocumentCategory = 'resume' | 'certificate' | 'id-license' | 'portfolio' | 'other';

interface QueuedFile {
  id: string;
  file: File;
  name: string;
  ext: string;
  sizeBytes: number;
  category: DocumentCategory;
}

interface ValidatedAttachmentSummary {
  name: string;
  categoryLabel: string;
  sizeBytes: number;
}

interface CareerApplicationReceipt {
  referenceId: string;
  submittedAtIso: string;
  deliveryMode: 'live-email' | 'queued-local';
  providerFallback: boolean;
  providerMessageId: string | null;
  hrEmail: string;
  roleTitle: string;
  fullName: string;
  phone: string;
  email: string | null;
  message: string;
  attachments: ValidatedAttachmentSummary[];
  totalBytes: number;
  status: InquiryStatusStage;
  statusUpdatedAtIso: string;
}

interface FieldErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  message?: string;
}

interface CareersServerConfig {
  emailDispatchMode: 'live-email' | 'queued-local';
  hrEmail: string;
  maxFiles: number;
  maxFileBytes: number;
  maxTotalBytes: number;
  allowedExtensions: string[];
}

export interface CareerApplicationFormProps {
  openings: readonly CareerRoleOption[];
  selectedRoleTitle: string;
  onSelectRoleTitle: (roleTitle: string) => void;
  focusSignal: number;
  onOpenFullDesk?: (jobTitle?: string) => void;
}

const DEFAULT_MAX_FILES = 5;
const DEFAULT_MAX_FILE_BYTES = 4 * 1024 * 1024;
const DEFAULT_MAX_TOTAL_BYTES = 10 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg', '.webp', '.txt'];
const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.join(',');
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^[0-9+\-\s().]{7,30}$/;
export const GENERAL_APPLICATION_ROLE = 'General Application — Talent Pool';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extractExtension(fileName: string): string {
  const dotIdx = fileName.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === fileName.length - 1) return '';
  return fileName.slice(dotIdx).toLowerCase();
}

function guessDocumentCategory(
  fileName: string,
  ext: string,
  hasExistingResume: boolean
): DocumentCategory {
  const lower = fileName.toLowerCase();
  if (/\b(cv|resume|curriculum|bio|profile)\b/.test(lower)) return 'resume';
  if (/\b(cert|certificate|diploma|degree|iso|safety|trade|training)\b/.test(lower)) {
    return 'certificate';
  }
  if (/\b(passport|license|licence|aadhaar|emirates|visa|idcard|id_card|pan)\b/.test(lower)) {
    return 'id-license';
  }
  if (/\b(portfolio|project|sample|showcase|work)\b/.test(lower)) return 'portfolio';
  if (!hasExistingResume && (ext === '.pdf' || ext === '.doc' || ext === '.docx')) {
    return 'resume';
  }
  return 'other';
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error(`Unable to encode ${file.name}`));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function notifySameTabHistorySync(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new StorageEvent('storage', { key: INQUIRY_HISTORY_STORAGE_KEY })
    );
  } catch {
    // Ignore environments where synthetic StorageEvent construction is restricted
  }
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for sandboxed iframe clipboard permissions
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.className = 'fixed -top-[9999px] left-0 opacity-0 pointer-events-none';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

interface FormCopy {
  kicker: string;
  heading: string;
  subtext: string;
  hrDeskNote: string;
  liveModeHint: string;
  queuedModeHint: string;
  openFullDesk: string;
  roleLabel: string;
  generalRoleLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  emailLabel: string;
  emailOptional: string;
  emailPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  messageChars: (len: number, max: number) => string;
  filesLabel: string;
  filesOptional: string;
  dropzoneTitle: string;
  dropzoneActive: string;
  dropzoneBrowse: string;
  dropzoneAddMore: string;
  dropzoneFormats: (maxFiles: number, maxEachMb: number, maxTotalMb: number) => string;
  queueSummary: (count: number, maxFiles: number, usedLabel: string, maxTotalMb: number) => string;
  clearFiles: string;
  removeFile: (name: string) => string;
  categoryAria: (name: string) => string;
  categories: Record<DocumentCategory, string>;
  submitBtn: string;
  privacyNote: string;
  validation: {
    nameRequired: string;
    phoneRequired: string;
    emailInvalid: string;
    messageMin: string;
    unsupportedType: (name: string) => string;
    fileTooLarge: (name: string, maxMb: number) => string;
    maxFilesReached: (maxFiles: number) => string;
    totalTooLarge: (maxTotalMb: number) => string;
    duplicateSkipped: (name: string) => string;
    submitFailed: string;
  };
  receipt: {
    kicker: string;
    heading: string;
    referenceLabel: string;
    copyRef: string;
    copied: string;
    liveDeliveredTitle: string;
    liveDeliveredDesc: (email: string, fileCount: number) => string;
    queuedTitle: string;
    queuedDesc: (email: string) => string;
    providerFallbackTitle: string;
    providerFallbackDesc: (email: string) => string;
    openMailClient: string;
    attachReminder: string;
    whatsappHr: string;
    downloadPdf: string;
    downloadingPdf: string;
    submitAnother: string;
    applicantLabel: string;
    phoneLabel: string;
    emailLabel: string;
    notProvided: string;
    roleLabel: string;
    messageLabel: string;
    attachmentsLabel: string;
    noAttachments: string;
    savedHistoryNote: string;
    divisionLabel: string;
  };
}

const COPY: Record<Language, FormCopy> = {
  en: {
    kicker: 'Direct HR Application & Document Upload',
    heading: 'Submit Your Application to Our HR Team',
    subtext:
      'Attach your CV, trade certificates, licenses, or portfolio and send a brief note. Every submission generates a trackable reference ID and routes through our HR inquiry workflow.',
    hrDeskNote: 'HR Desk',
    liveModeHint: 'Automated email dispatch active',
    queuedModeHint: 'Validated & recorded with direct email handoff',
    openFullDesk: 'Open Full Consultation Desk',
    roleLabel: 'Position / Role',
    generalRoleLabel: 'General Application — Talent Pool',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Arvind Kumar / Fatima Al Mansoori',
    phoneLabel: 'Phone Number (with country code)',
    phonePlaceholder: 'e.g. +91 98450 12345 or +971 50 123 4567',
    emailLabel: 'Email Address',
    emailOptional: 'Optional · for HR reply-to',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'Brief Message / Experience Note',
    messagePlaceholder:
      'Share your years of experience, core certifications, current city, and earliest joining availability…',
    messageChars: (len, max) => `${len} / ${max}`,
    filesLabel: 'Supporting Documents (Multi-File Upload)',
    filesOptional: 'Optional · drag & drop or browse',
    dropzoneTitle: 'Drop your CV, certificates, or ID copies here',
    dropzoneActive: 'Release files to attach to your application',
    dropzoneBrowse: 'Browse Files',
    dropzoneAddMore: 'Add More Files',
    dropzoneFormats: (maxFiles, maxEachMb, maxTotalMb) =>
      `PDF, DOC, DOCX, PNG, JPG, WEBP, TXT · Up to ${maxFiles} files · ${maxEachMb} MB each · ${maxTotalMb} MB total`,
    queueSummary: (count, maxFiles, usedLabel, maxTotalMb) =>
      `${count} / ${maxFiles} files · ${usedLabel} of ${maxTotalMb} MB used`,
    clearFiles: 'Clear all',
    removeFile: (name) => `Remove ${name}`,
    categoryAria: (name) => `Document category for ${name}`,
    categories: {
      resume: 'Resume / CV',
      certificate: 'Certificate',
      'id-license': 'ID / License',
      portfolio: 'Portfolio',
      other: 'Supporting Doc',
    },
    submitBtn: 'Submit Application & Notify HR',
    privacyNote:
      'Files are validated in memory and scanned for file-header authenticity. Never stored publicly on disk.',
    validation: {
      nameRequired: 'Please enter your full name (2–100 characters).',
      phoneRequired: 'Please enter a valid phone number (7–15 digits).',
      emailInvalid: 'Please enter a valid email address or leave this field blank.',
      messageMin: 'Please include a brief note about your background (at least 10 characters).',
      unsupportedType: (name) =>
        `"${name}" is not a supported format. Use PDF, DOC, DOCX, PNG, JPG, WEBP, or TXT.`,
      fileTooLarge: (name, maxMb) =>
        `"${name}" exceeds the ${maxMb} MB single-file limit.`,
      maxFilesReached: (maxFiles) =>
        `Maximum of ${maxFiles} files reached. Remove a file to attach another.`,
      totalTooLarge: (maxTotalMb) =>
        `Adding that file exceeds the ${maxTotalMb} MB combined upload limit.`,
      duplicateSkipped: (name) => `"${name}" is already attached.`,
      submitFailed:
        'Could not complete submission right now. Please check your connection or use the direct HR email option.',
    },
    receipt: {
      kicker: 'Application Recorded',
      heading: 'Thank you — your HR dossier is ready',
      referenceLabel: 'Reference ID',
      copyRef: 'Copy Reference',
      copied: 'Copied',
      liveDeliveredTitle: 'HR email notification dispatched',
      liveDeliveredDesc: (email, fileCount) =>
        fileCount > 0
          ? `An automated notification with ${fileCount} validated attachment${fileCount === 1 ? '' : 's'} was sent to ${email}.`
          : `An automated application notification was sent directly to ${email}.`,
      queuedTitle: 'Validated & saved — one click to email HR',
      queuedDesc: (email) =>
        `Your application and documents passed server validation and are saved to Inquiry History. Automated inbox dispatch is not configured on this server yet, so open your mail app below to deliver directly to ${email}.`,
      providerFallbackTitle: 'Saved locally — automated email temporarily deferred',
      providerFallbackDesc: (email) =>
        `Your application was validated and assigned a reference ID, but the outbound email provider returned a temporary error. Use the pre-filled email button below to reach ${email} directly.`,
      openMailClient: 'Send Pre-Filled Email to HR',
      attachReminder:
        'Note: Standard email links cannot carry binary attachments automatically — remember to re-attach your listed file(s) before pressing send.',
      whatsappHr: 'Message HR on WhatsApp',
      downloadPdf: 'Download Summary (PDF)',
      downloadingPdf: 'Generating PDF…',
      submitAnother: 'Submit Another Application',
      applicantLabel: 'Applicant',
      phoneLabel: 'Phone',
      emailLabel: 'Email',
      notProvided: 'Not provided',
      roleLabel: 'Position / Role',
      messageLabel: 'Applicant Message',
      attachmentsLabel: 'Validated Attachments',
      noAttachments: 'No documents attached',
      savedHistoryNote: 'Synced to Consultation Desk → Inquiry History on this device.',
      divisionLabel: 'Careers & HR Desk',
    },
  },
  hi: {
    kicker: 'सीधा एचआर आवेदन एवं दस्तावेज़ अपलोड',
    heading: 'हमारी एचआर टीम को अपना आवेदन भेजें',
    subtext:
      'अपना सीवी, ट्रेड प्रमाणपत्र, लाइसेंस या पोर्टफोलियो संलग्न करें और संक्षिप्त संदेश लिखें। प्रत्येक आवेदन को ट्रैक करने योग्य संदर्भ आईडी मिलती है।',
    hrDeskNote: 'एचआर डेस्क',
    liveModeHint: 'स्वचालित ईमेल अधिसूचना सक्रिय',
    queuedModeHint: 'सत्यापित एवं सीधे ईमेल विकल्प के साथ दर्ज',
    openFullDesk: 'पूर्ण परामर्श डेस्क खोलें',
    roleLabel: 'पद / भूमिका',
    generalRoleLabel: 'सामान्य आवेदन — टैलेंट पूल',
    nameLabel: 'पूरा नाम',
    namePlaceholder: 'जैसे: अरविंद कुमार / फ़ातिमा अल मंसूरी',
    phoneLabel: 'फ़ोन नंबर (कंट्री कोड सहित)',
    phonePlaceholder: 'जैसे: +91 98450 12345 या +971 50 123 4567',
    emailLabel: 'ईमेल पता',
    emailOptional: 'वैकल्पिक · एचआर उत्तर हेतु',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'संक्षिप्त संदेश / अनुभव विवरण',
    messagePlaceholder:
      'अपना अनुभव, मुख्य प्रमाणपत्र, वर्तमान शहर और कार्यभार ग्रहण करने की उपलब्धता साझा करें…',
    messageChars: (len, max) => `${len} / ${max}`,
    filesLabel: 'सहायक दस्तावेज़ (मल्टी-फ़ाइल अपलोड)',
    filesOptional: 'वैकल्पिक · ड्रैग-एंड-ड्रॉप या चुनें',
    dropzoneTitle: 'सीवी, प्रमाणपत्र या आईडी कॉपी यहाँ छोड़ें',
    dropzoneActive: 'फ़ाइलें संलग्न करने के लिए छोड़ें',
    dropzoneBrowse: 'फ़ाइलें चुनें',
    dropzoneAddMore: 'और फ़ाइलें जोड़ें',
    dropzoneFormats: (maxFiles, maxEachMb, maxTotalMb) =>
      `PDF, DOC, DOCX, PNG, JPG, WEBP, TXT · अधिकतम ${maxFiles} फ़ाइलें · ${maxEachMb} MB प्रत्येक · कुल ${maxTotalMb} MB`,
    queueSummary: (count, maxFiles, usedLabel, maxTotalMb) =>
      `${count} / ${maxFiles} फ़ाइलें · ${usedLabel} / ${maxTotalMb} MB उपयोग`,
    clearFiles: 'सभी हटाएँ',
    removeFile: (name) => `${name} हटाएँ`,
    categoryAria: (name) => `${name} के लिए दस्तावेज़ श्रेणी`,
    categories: {
      resume: 'रिज़्यूमे / सीवी',
      certificate: 'प्रमाणपत्र',
      'id-license': 'आईडी / लाइसेंस',
      portfolio: 'पोर्टफोलियो',
      other: 'अन्य दस्तावेज़',
    },
    submitBtn: 'आवेदन भेजें और एचआर को सूचित करें',
    privacyNote:
      'फ़ाइलों की जाँच केवल मेमोरी में की जाती है और उन्हें सर्वर डिस्क पर सार्वजनिक रूप से सहेजा नहीं जाता।',
    validation: {
      nameRequired: 'कृपया अपना पूरा नाम दर्ज करें (2–100 अक्षर)।',
      phoneRequired: 'कृपया मान्य फ़ोन नंबर दर्ज करें (7–15 अंक)।',
      emailInvalid: 'कृपया मान्य ईमेल दर्ज करें या इसे खाली छोड़ दें।',
      messageMin: 'कृपया अपने अनुभव के बारे में संक्षिप्त नोट लिखें (कम से कम 10 अक्षर)।',
      unsupportedType: (name) =>
        `"${name}" समर्थित फ़ॉर्मेट नहीं है। PDF, DOC, DOCX, PNG, JPG, WEBP या TXT का उपयोग करें।`,
      fileTooLarge: (name, maxMb) =>
        `"${name}" ${maxMb} MB प्रति-फ़ाइल सीमा से अधिक है।`,
      maxFilesReached: (maxFiles) =>
        `अधिकतम ${maxFiles} फ़ाइलें संलग्न की जा सकती हैं।`,
      totalTooLarge: (maxTotalMb) =>
        `यह फ़ाइल जोड़ने पर कुल ${maxTotalMb} MB सीमा पार हो जाती है।`,
      duplicateSkipped: (name) => `"${name}" पहले से संलग्न है।`,
      submitFailed:
        'आवेदन अभी सबमिट नहीं हो सका। कृपया कनेक्शन जाँचें या सीधा एचआर ईमेल उपयोग करें।',
    },
    receipt: {
      kicker: 'आवेदन दर्ज हुआ',
      heading: 'धन्यवाद — आपका एचआर विवरण तैयार है',
      referenceLabel: 'संदर्भ आईडी',
      copyRef: 'संदर्भ कॉपी करें',
      copied: 'कॉपी हुआ',
      liveDeliveredTitle: 'एचआर ईमेल अधिसूचना भेजी गई',
      liveDeliveredDesc: (email, fileCount) =>
        fileCount > 0
          ? `${fileCount} सत्यापित दस्तावेज़ों के साथ स्वचालित अधिसूचना ${email} पर भेजी गई है।`
          : `स्वचालित आवेदन अधिसूचना सीधे ${email} पर भेजी गई है।`,
      queuedTitle: 'सत्यापित एवं सहेजा गया — एचआर को ईमेल करें',
      queuedDesc: (email) =>
        `आपका आवेदन और दस्तावेज़ सत्यापित होकर पूछताछ इतिहास में सहेजे गए हैं। इस सर्वर पर स्वचालित ईमेल अभी कॉन्फ़िगर नहीं है — सीधे ${email} पर भेजने के लिए नीचे बटन क्लिक करें।`,
      providerFallbackTitle: 'स्थानीय रूप से सहेजा गया — स्वचालित ईमेल अस्थायी रूप से रुका',
      providerFallbackDesc: (email) =>
        `आपका आवेदन सत्यापित होकर संदर्भ आईडी प्राप्त कर चुका है, लेकिन ईमेल सेवा में अस्थायी त्रुटि आई। सीधे ${email} को भेजने के लिए नीचे बटन उपयोग करें।`,
      openMailClient: 'एचआर को तैयार ईमेल भेजें',
      attachReminder:
        'नोट: मानक ईमेल लिंक फ़ाइलें अपने-आप संलग्न नहीं कर सकते — भेजने से पहले सूचीबद्ध फ़ाइलें पुनः संलग्न करें।',
      whatsappHr: 'व्हाट्सऐप पर एचआर को संदेश दें',
      downloadPdf: 'सारांश डाउनलोड करें (PDF)',
      downloadingPdf: 'PDF बन रहा है…',
      submitAnother: 'नया आवेदन भेजें',
      applicantLabel: 'आवेदक',
      phoneLabel: 'फ़ोन',
      emailLabel: 'ईमेल',
      notProvided: 'प्रदान नहीं किया गया',
      roleLabel: 'पद / भूमिका',
      messageLabel: 'आवेदक संदेश',
      attachmentsLabel: 'सत्यापित दस्तावेज़',
      noAttachments: 'कोई दस्तावेज़ संलग्न नहीं',
      savedHistoryNote: 'इस डिवाइस के Consultation Desk → Inquiry History में सिंक किया गया।',
      divisionLabel: 'करियर एवं एचआर डेस्क',
    },
  },
  ar: {
    kicker: 'تقديم مباشر للموارد البشرية ورفع المستندات',
    heading: 'أرسل طلب التوظيف إلى فريق الموارد البشرية',
    subtext:
      'أرفق سيرتك الذاتية أو الشهادات المهنية أو التراخيص أو ملف الأعمال مع رسالة موجزة. يصدر لكل طلب رقم مرجعي قابل للتتبع ضمن مسار الاستفسارات.',
    hrDeskNote: 'مكتب الموارد البشرية',
    liveModeHint: 'الإرسال الآلي للبريد الإلكتروني مفعّل',
    queuedModeHint: 'موثّق ومسجّل مع رابط إرسال مباشر للبريد',
    openFullDesk: 'فتح مكتب الاستشارات الكامل',
    roleLabel: 'الوظيفة / الدور',
    generalRoleLabel: 'طلب عام — قاعدة الكفاءات',
    nameLabel: 'الاسم الكامل',
    namePlaceholder: 'مثال: فاطمة المنصوري / أرفيند كومار',
    phoneLabel: 'رقم الهاتف (مع رمز الدولة)',
    phonePlaceholder: 'مثال: +971 50 123 4567 أو +91 98450 12345',
    emailLabel: 'البريد الإلكتروني',
    emailOptional: 'اختياري · للرد من الموارد البشرية',
    emailPlaceholder: 'you@example.com',
    messageLabel: 'رسالة موجزة / نبذة عن الخبرة',
    messagePlaceholder:
      'اذكر سنوات الخبرة والشهادات الأساسية والمدينة الحالية وأقرب موعد للالتحاق بالعمل…',
    messageChars: (len, max) => `${len} / ${max}`,
    filesLabel: 'المستندات الداعمة (رفع متعدد الملفات)',
    filesOptional: 'اختياري · اسحب وأفلت أو تصفح',
    dropzoneTitle: 'أفلت السيرة الذاتية أو الشهادات أو نسخ الهوية هنا',
    dropzoneActive: 'حرر الملفات لإرفاقها بطلبك',
    dropzoneBrowse: 'تصفح الملفات',
    dropzoneAddMore: 'إضافة ملفات أخرى',
    dropzoneFormats: (maxFiles, maxEachMb, maxTotalMb) =>
      `PDF, DOC, DOCX, PNG, JPG, WEBP, TXT · حتى ${maxFiles} ملفات · ${maxEachMb} MB لكل ملف · ${maxTotalMb} MB إجمالي`,
    queueSummary: (count, maxFiles, usedLabel, maxTotalMb) =>
      `${count} / ${maxFiles} ملفات · ${usedLabel} من ${maxTotalMb} MB`,
    clearFiles: 'مسح الكل',
    removeFile: (name) => `إزالة ${name}`,
    categoryAria: (name) => `تصنيف المستند للملف ${name}`,
    categories: {
      resume: 'السيرة الذاتية',
      certificate: 'شهادة',
      'id-license': 'هوية / رخصة',
      portfolio: 'ملف أعمال',
      other: 'مستند داعم',
    },
    submitBtn: 'إرسال الطلب وإشعار الموارد البشرية',
    privacyNote:
      'يتم التحقق من الملفات وتوقيعاتها داخل الذاكرة فقط دون حفظها بشكل عام على الخادم.',
    validation: {
      nameRequired: 'يرجى إدخال الاسم الكامل (2–100 حرف).',
      phoneRequired: 'يرجى إدخال رقم هاتف صالح (7–15 رقماً).',
      emailInvalid: 'يرجى إدخال بريد إلكتروني صالح أو ترك الحقل فارغاً.',
      messageMin: 'يرجى كتابة رسالة موجزة عن خبرتك (10 أحرف على الأقل).',
      unsupportedType: (name) =>
        `صيغة "${name}" غير مدعومة. استخدم PDF أو DOC أو DOCX أو PNG أو JPG أو WEBP أو TXT.`,
      fileTooLarge: (name, maxMb) =>
        `يتجاوز الملف "${name}" الحد الأقصى (${maxMb} MB للملف).`,
      maxFilesReached: (maxFiles) =>
        `تم بلوغ الحد الأقصى البالغ ${maxFiles} ملفات.`,
      totalTooLarge: (maxTotalMb) =>
        `إضافة هذا الملف تتجاوز الحد الإجمالي البالغ ${maxTotalMb} MB.`,
      duplicateSkipped: (name) => `الملف "${name}" مرفق بالفعل.`,
      submitFailed:
        'تعذر إكمال الإرسال حالياً. يرجى التحقق من الاتصال أو استخدام البريد المباشر للموارد البشرية.',
    },
    receipt: {
      kicker: 'تم تسجيل الطلب',
      heading: 'شكراً لك — ملف التوظيف الخاص بك جاهز',
      referenceLabel: 'الرقم المرجعي',
      copyRef: 'نسخ المرجع',
      copied: 'تم النسخ',
      liveDeliveredTitle: 'تم إرسال إشعار البريد الإلكتروني للموارد البشرية',
      liveDeliveredDesc: (email, fileCount) =>
        fileCount > 0
          ? `تم إرسال إشعار آلي مع ${fileCount} مرفقات موثّقة إلى ${email}.`
          : `تم إرسال إشعار طلب آلي مباشرة إلى ${email}.`,
      queuedTitle: 'تم التحقق والحفظ — نقرة واحدة لمراسلة الموارد البشرية',
      queuedDesc: (email) =>
        `تم التحقق من طلبك ومستنداتك وحفظها في سجل الاستفسارات. الإرسال الآلي غير مفعّل بعد على هذا الخادم؛ استخدم الزر أدناه لإرسال البريد مباشرة إلى ${email}.`,
      providerFallbackTitle: 'محفوظ محلياً — تعذر الإرسال الآلي مؤقتاً',
      providerFallbackDesc: (email) =>
        `تم التحقق من طلبك وإصدار رقم مرجعي، لكن مزود البريد أعاد خطأ مؤقتاً. استخدم زر البريد الجاهز أدناه للتواصل مباشرة مع ${email}.`,
      openMailClient: 'إرسال بريد جاهز للموارد البشرية',
      attachReminder:
        'ملاحظة: روابط البريد القياسية لا ترفق الملفات تلقائياً — يرجى إعادة إرفاق الملفات المذكورة قبل الإرسال.',
      whatsappHr: 'مراسلة الموارد البشرية عبر واتساب',
      downloadPdf: 'تحميل الملخص (PDF)',
      downloadingPdf: 'جارٍ إنشاء PDF…',
      submitAnother: 'تقديم طلب آخر',
      applicantLabel: 'مقدم الطلب',
      phoneLabel: 'الهاتف',
      emailLabel: 'البريد الإلكتروني',
      notProvided: 'غير متوفر',
      roleLabel: 'الوظيفة / الدور',
      messageLabel: 'رسالة المتقدم',
      attachmentsLabel: 'المرفقات الموثّقة',
      noAttachments: 'لا توجد مستندات مرفقة',
      savedHistoryNote: 'متزامن مع مكتب الاستشارات ← سجل الاستفسارات على هذا الجهاز.',
      divisionLabel: 'التوظيف والموارد البشرية',
    },
  },
};

export function CareerApplicationForm({
  openings,
  selectedRoleTitle,
  onSelectRoleTitle,
  focusSignal,
  onOpenFullDesk,
}: CareerApplicationFormProps) {
  const { language } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();
  const dict = COPY[language] ?? COPY.en;
  const uid = useId();

  const [serverConfig, setServerConfig] = useState<CareersServerConfig>({
    emailDispatchMode: 'queued-local',
    hrEmail: CAREERS_CONTACT.email,
    maxFiles: DEFAULT_MAX_FILES,
    maxFileBytes: DEFAULT_MAX_FILE_BYTES,
    maxTotalBytes: DEFAULT_MAX_TOTAL_BYTES,
    allowedExtensions: ACCEPTED_EXTENSIONS,
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [stage, setStage] = useState<SubmissionStage>('idle');
  const [isDragging, setIsDragging] = useState(false);
  const [receipt, setReceipt] = useState<CareerApplicationReceipt | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const mountedRef = useRef(true);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();

    fetch('/api/careers/config', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<CareersServerConfig> | null) => {
        if (!mountedRef.current || !data) return;
        setServerConfig({
          emailDispatchMode:
            data.emailDispatchMode === 'live-email' ? 'live-email' : 'queued-local',
          hrEmail:
            typeof data.hrEmail === 'string' && EMAIL_REGEX.test(data.hrEmail)
              ? data.hrEmail
              : CAREERS_CONTACT.email,
          maxFiles:
            typeof data.maxFiles === 'number' && data.maxFiles > 0
              ? data.maxFiles
              : DEFAULT_MAX_FILES,
          maxFileBytes:
            typeof data.maxFileBytes === 'number' && data.maxFileBytes > 0
              ? data.maxFileBytes
              : DEFAULT_MAX_FILE_BYTES,
          maxTotalBytes:
            typeof data.maxTotalBytes === 'number' && data.maxTotalBytes > 0
              ? data.maxTotalBytes
              : DEFAULT_MAX_TOTAL_BYTES,
          allowedExtensions:
            Array.isArray(data.allowedExtensions) && data.allowedExtensions.length > 0
              ? data.allowedExtensions
              : ACCEPTED_EXTENSIONS,
        });
      })
      .catch(() => {
        // Keep safe defaults when config endpoint is unreachable
      });

    return () => {
      mountedRef.current = false;
      controller.abort();
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Re-open form & focus full name when a user clicks Apply on a job card
  useEffect(() => {
    if (focusSignal === 0) return;
    setReceipt(null);
    setStage('idle');
    setSubmitError(null);
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 280);
    return () => window.clearTimeout(timer);
  }, [focusSignal]);

  const maxEachMb = Math.round(serverConfig.maxFileBytes / (1024 * 1024));
  const maxTotalMb = Math.round(serverConfig.maxTotalBytes / (1024 * 1024));
  const totalQueuedBytes = useMemo(
    () => files.reduce((sum, item) => sum + item.sizeBytes, 0),
    [files]
  );
  const usedPct = Math.min(
    100,
    Math.max(0, (totalQueuedBytes / serverConfig.maxTotalBytes) * 100)
  );

  const isBusy =
    stage === 'validating' || stage === 'transmitting' || stage === 'confirming';

  const allowedExtSet = useMemo(
    () => new Set(serverConfig.allowedExtensions.map((e) => e.toLowerCase())),
    [serverConfig.allowedExtensions]
  );

  const enqueueIncomingFiles = useCallback(
    (incomingList: FileList | File[]) => {
      const incoming = Array.from(incomingList);
      if (incoming.length === 0) return;

      const notices: string[] = [];

      setFiles((prev) => {
        const next = [...prev];
        let runningBytes = next.reduce((acc, f) => acc + f.sizeBytes, 0);
        let hasResume = next.some((f) => f.category === 'resume');

        for (const file of incoming) {
          if (next.length >= serverConfig.maxFiles) {
            notices.push(dict.validation.maxFilesReached(serverConfig.maxFiles));
            break;
          }
          const ext = extractExtension(file.name);
          if (!ext || !allowedExtSet.has(ext)) {
            notices.push(dict.validation.unsupportedType(file.name));
            continue;
          }
          if (file.size <= 0 || file.size > serverConfig.maxFileBytes) {
            notices.push(dict.validation.fileTooLarge(file.name, maxEachMb));
            continue;
          }
          const isDup = next.some(
            (existing) =>
              existing.name === file.name &&
              existing.sizeBytes === file.size &&
              existing.file.lastModified === file.lastModified
          );
          if (isDup) {
            notices.push(dict.validation.duplicateSkipped(file.name));
            continue;
          }
          if (runningBytes + file.size > serverConfig.maxTotalBytes) {
            notices.push(dict.validation.totalTooLarge(maxTotalMb));
            continue;
          }

          const category = guessDocumentCategory(file.name, ext, hasResume);
          if (category === 'resume') hasResume = true;
          runningBytes += file.size;

          next.push({
            id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()
              .toString(36)
              .slice(2, 7)}`,
            file,
            name: file.name,
            ext,
            sizeBytes: file.size,
            category,
          });
        }
        return next;
      });

      setFileNotice(notices.length > 0 ? notices[0] : null);
    },
    [
      allowedExtSet,
      dict.validation,
      maxEachMb,
      maxTotalMb,
      serverConfig.maxFileBytes,
      serverConfig.maxFiles,
      serverConfig.maxTotalBytes,
    ]
  );

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      enqueueIncomingFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (!isBusy) setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isBusy) {
      e.dataTransfer.dropEffect = 'copy';
      if (!isDragging) setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (isBusy) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      enqueueIncomingFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
    setFileNotice(null);
  };

  const handleChangeCategory = (id: string, category: DocumentCategory) => {
    setFiles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, category } : item))
    );
  };

  const validateForm = (): FieldErrors => {
    const errors: FieldErrors = {};
    const cleanName = fullName.trim();
    if (cleanName.length < 2 || cleanName.length > 100) {
      errors.fullName = dict.validation.nameRequired;
    }
    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (!PHONE_CHARS_REGEX.test(cleanPhone) || digits.length < 7 || digits.length > 15) {
      errors.phone = dict.validation.phoneRequired;
    }
    const cleanEmail = email.trim();
    if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = dict.validation.emailInvalid;
    }
    const cleanMsg = message.trim();
    if (cleanMsg.length < 10) {
      errors.message = dict.validation.messageMin;
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;

    setSubmitError(null);
    setStage('validating');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStage('validation-failed');
      return;
    }
    setFieldErrors({});

    const roleToSubmit = selectedRoleTitle.trim() || GENERAL_APPLICATION_ROLE;

    try {
      const encodedAttachments = await Promise.all(
        files.map(async (item) => ({
          name: item.name,
          type: item.file.type || '',
          category: item.category,
          base64: await readFileAsBase64(item.file),
        }))
      );

      if (!mountedRef.current) return;
      setStage('transmitting');

      const response = await fetch('/api/careers/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          roleTitle: roleToSubmit,
          message: message.trim(),
          attachments: encodedAttachments,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | ({
            ok?: boolean;
            error?: string;
            referenceId?: string;
            submittedAtIso?: string;
            deliveryMode?: 'live-email' | 'queued-local';
            providerFallback?: boolean;
            providerMessageId?: string | null;
            hrEmail?: string;
            roleTitle?: string;
            fullName?: string;
            phone?: string;
            email?: string | null;
            attachments?: ValidatedAttachmentSummary[];
            totalBytes?: number;
          } | null);

      if (!mountedRef.current) return;

      if (!response.ok || !payload?.ok || !payload.referenceId) {
        setSubmitError(payload?.error || dict.validation.submitFailed);
        setStage('idle');
        return;
      }

      setStage('confirming');

      const submittedAtIso = payload.submittedAtIso || new Date().toISOString();
      const verifiedAttachments = Array.isArray(payload.attachments)
        ? payload.attachments
        : [];
      const attachmentTextLine =
        verifiedAttachments.length > 0
          ? `\n\nAttached Documents (${verifiedAttachments.length}): ${verifiedAttachments
              .map((a) => `${a.name} [${a.categoryLabel}, ${formatBytes(a.sizeBytes)}]`)
              .join(', ')}`
          : '';

      const initialStatus: InquiryStatusStage =
        payload.deliveryMode === 'live-email' ? 'reviewing-request' : 'inquiry-sent';

      appendInquiryHistoryRecord({
        referenceId: payload.referenceId,
        submittedAtIso,
        division: 'careers',
        divisionLabel: dict.receipt.divisionLabel,
        fullName: payload.fullName || fullName.trim(),
        email: payload.email || 'Not provided',
        phone: payload.phone || phone.trim(),
        timeline: 'HR Recruitment Review',
        requirements: `${message.trim()}${attachmentTextLine}`,
        jobRole: payload.roleTitle || roleToSubmit,
        estimatedScope:
          verifiedAttachments.length > 0
            ? `${verifiedAttachments.length} document${verifiedAttachments.length === 1 ? '' : 's'} (${formatBytes(
                payload.totalBytes ?? totalQueuedBytes
              )})`
            : 'No attachments',
        status: initialStatus,
        statusUpdatedAtIso: submittedAtIso,
      });
      notifySameTabHistorySync();

      const delayMs = prefersReducedMotion ? 40 : 420;
      window.setTimeout(() => {
        if (!mountedRef.current) return;
        setReceipt({
          referenceId: payload.referenceId!,
          submittedAtIso,
          deliveryMode:
            payload.deliveryMode === 'live-email' ? 'live-email' : 'queued-local',
          providerFallback: Boolean(payload.providerFallback),
          providerMessageId: payload.providerMessageId ?? null,
          hrEmail: payload.hrEmail || serverConfig.hrEmail,
          roleTitle: payload.roleTitle || roleToSubmit,
          fullName: payload.fullName || fullName.trim(),
          phone: payload.phone || phone.trim(),
          email: payload.email ?? null,
          message: message.trim(),
          attachments: verifiedAttachments,
          totalBytes: payload.totalBytes ?? totalQueuedBytes,
          status: initialStatus,
          statusUpdatedAtIso: submittedAtIso,
        });
        setStage('idle');
      }, delayMs);
    } catch {
      if (!mountedRef.current) return;
      setSubmitError(dict.validation.submitFailed);
      setStage('idle');
    }
  };

  const handleReceiptStatusChange = (nextStatus: InquiryStatusStage) => {
    if (!receipt) return;
    const nowIso = new Date().toISOString();
    updateInquiryHistoryStatus(receipt.referenceId, nextStatus);
    notifySameTabHistorySync();
    setReceipt((prev) =>
      prev ? { ...prev, status: nextStatus, statusUpdatedAtIso: nowIso } : null
    );
  };

  const handleCopyReference = async () => {
    if (!receipt) return;
    const copied = await copyTextWithFallback(receipt.referenceId);
    if (!copied) return;
    setCopiedRef(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) setCopiedRef(false);
    }, 2200);
  };

  const handleDownloadPdf = async () => {
    if (!receipt || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const attachmentSummary =
        receipt.attachments.length > 0
          ? `\n\nAttached Documents (${receipt.attachments.length}):\n${receipt.attachments
              .map((a) => `- ${a.name} (${a.categoryLabel}, ${formatBytes(a.sizeBytes)})`)
              .join('\n')}`
          : '';
      await downloadConsultationSummaryPdf({
        isSubmitted: true,
        referenceId: receipt.referenceId,
        division: 'careers',
        divisionLabel: dict.receipt.divisionLabel,
        fullName: receipt.fullName,
        email: receipt.email || 'Not provided',
        phone: receipt.phone,
        timeline: 'HR Recruitment Review (1-2 Business Days)',
        requirements: `${receipt.message}${attachmentSummary}`,
        jobRole: receipt.roleTitle,
        estimatedScope:
          receipt.attachments.length > 0
            ? `${receipt.attachments.length} attachment(s) - ${formatBytes(receipt.totalBytes)}`
            : 'Direct Application',
        currency: 'INR',
      });
    } finally {
      if (mountedRef.current) setIsGeneratingPdf(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setMessage('');
    setFiles([]);
    setFileNotice(null);
    setFieldErrors({});
    setSubmitError(null);
    setStage('idle');
    window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 100);
  };

  const mailtoHref = useMemo(() => {
    if (!receipt) return `mailto:${serverConfig.hrEmail}`;
    const subject = `[${receipt.referenceId}] Job Application: ${receipt.roleTitle} — ${receipt.fullName}`;
    const bodyLines = [
      'Hello Mahi Group HR Team,',
      '',
      `Reference ID: ${receipt.referenceId}`,
      `Position / Role: ${receipt.roleTitle}`,
      `Applicant Name: ${receipt.fullName}`,
      `Phone Number: ${receipt.phone}`,
      `Email: ${receipt.email || 'Not provided'}`,
      '',
      'Message / Experience Note:',
      receipt.message,
      '',
      ...(receipt.attachments.length > 0
        ? [
            `Documents prepared for attachment (${receipt.attachments.length}):`,
            ...receipt.attachments.map(
              (a) => `- ${a.name} (${a.categoryLabel}, ${formatBytes(a.sizeBytes)})`
            ),
            '',
            '(Please find the above documents attached to this email.)',
          ]
        : ['Documents attached: None']),
    ];
    return `mailto:${encodeURIComponent(receipt.hrEmail)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  }, [receipt, serverConfig.hrEmail]);

  const errorCount = Object.keys(fieldErrors).length;
  const roleSelectId = `${uid}-role`;
  const nameInputId = `${uid}-name`;
  const phoneInputId = `${uid}-phone`;
  const emailInputId = `${uid}-email`;
  const messageInputId = `${uid}-message`;
  const fileInputId = `${uid}-files`;

  return (
    <div
      id="careers-apply-form"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="mt-10 pt-10 border-t border-[#E3E2DC] dark:border-[#2A2E35] scroll-mt-24"
    >
      <div className="relative overflow-hidden bg-[#FAF9F6] dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg">
        <InquirySubmissionTopBar stage={stage} isRtl={isRtl} />

        <AnimatePresence mode="wait" initial={false}>
          {receipt ? (
            <motion.div
              key={`career-receipt-${receipt.referenceId}`}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.28 }}
              className="relative p-6 sm:p-8 lg:p-10 space-y-6"
            >
              <ReceiptConfettiBurst triggerKey={receipt.referenceId} />

              {/* Receipt Header */}
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E6B43] dark:text-[#5BD68D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{dict.receipt.kicker}</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                    {dict.receipt.heading}
                  </h3>
                  <p className="text-xs text-[#525866] dark:text-[#9CA3AF]">
                    {dict.receipt.savedHistoryNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <div className="bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#323740] rounded-md px-3.5 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-[#525866] dark:text-[#9CA3AF]">
                      {dict.receipt.referenceLabel}
                    </div>
                    <div
                      dir="ltr"
                      className="font-mono text-sm font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                    >
                      {receipt.referenceId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    className="print:hidden inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#323740] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    {copiedRef ? (
                      <Check
                        className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
                    )}
                    <span>{copiedRef ? dict.receipt.copied : dict.receipt.copyRef}</span>
                  </button>
                </div>
              </div>

              {/* Honest HR Email Dispatch Status */}
              <div
                role="status"
                aria-live="polite"
                className={`relative z-10 rounded-md border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  receipt.deliveryMode === 'live-email'
                    ? 'bg-[#F2F8F5] dark:bg-[#12261C] border-[#1E6B43]/30 dark:border-[#5BD68D]/30'
                    : 'bg-white dark:bg-[#1B1F25] border-[#D9D8D0] dark:border-[#323740]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Mail
                    className={`w-5 h-5 mt-0.5 shrink-0 ${
                      receipt.deliveryMode === 'live-email'
                        ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                        : 'text-[#9A5B13] dark:text-[#D69E56]'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {receipt.deliveryMode === 'live-email'
                        ? dict.receipt.liveDeliveredTitle
                        : receipt.providerFallback
                          ? dict.receipt.providerFallbackTitle
                          : dict.receipt.queuedTitle}
                    </p>
                    <p className="text-xs text-[#4B515C] dark:text-[#B4BAC5] leading-relaxed">
                      {receipt.deliveryMode === 'live-email'
                        ? dict.receipt.liveDeliveredDesc(
                            receipt.hrEmail,
                            receipt.attachments.length
                          )
                        : receipt.providerFallback
                          ? dict.receipt.providerFallbackDesc(receipt.hrEmail)
                          : dict.receipt.queuedDesc(receipt.hrEmail)}
                    </p>
                    {receipt.deliveryMode === 'queued-local' &&
                      receipt.attachments.length > 0 && (
                        <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] leading-snug pt-0.5">
                          {dict.receipt.attachReminder}
                        </p>
                      )}
                  </div>
                </div>

                {receipt.deliveryMode === 'queued-local' && (
                  <a
                    href={mailtoHref}
                    className="print:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:text-[#121417] dark:hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{dict.receipt.openMailClient}</span>
                  </a>
                )}
              </div>

              {/* Application Summary Grid */}
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <dl className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-[#1B1F25] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-md p-4 sm:p-5">
                  <div>
                    <dt className="text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                      {dict.receipt.applicantLabel}
                    </dt>
                    <dd className="text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] mt-0.5 break-words">
                      {receipt.fullName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                      {dict.receipt.phoneLabel}
                    </dt>
                    <dd
                      dir="ltr"
                      className="text-sm font-mono text-[#121417] dark:text-[#F7F7F4] mt-0.5 tabular-nums"
                    >
                      {receipt.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                      {dict.receipt.emailLabel}
                    </dt>
                    <dd className="text-sm text-[#121417] dark:text-[#F7F7F4] mt-0.5 break-all">
                      {receipt.email || dict.receipt.notProvided}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                      {dict.receipt.roleLabel}
                    </dt>
                    <dd className="text-sm font-medium text-[#9A5B13] dark:text-[#D69E56] mt-0.5">
                      {receipt.roleTitle}
                    </dd>
                  </div>
                  <div className="sm:col-span-2 pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
                    <dt className="text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF]">
                      {dict.receipt.messageLabel}
                    </dt>
                    <dd className="text-sm text-[#323740] dark:text-[#D4D7DD] mt-1 whitespace-pre-wrap leading-relaxed break-words">
                      {receipt.message}
                    </dd>
                  </div>
                </dl>

                <div className="lg:col-span-5 bg-white dark:bg-[#1B1F25] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-md p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                    <span className="inline-flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
                      <span>{dict.receipt.attachmentsLabel}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                      {receipt.attachments.length} · {formatBytes(receipt.totalBytes)}
                    </span>
                  </div>

                  {receipt.attachments.length === 0 ? (
                    <p className="text-xs text-[#525866] dark:text-[#9CA3AF] py-3">
                      {dict.receipt.noAttachments}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E3E2DC] dark:divide-[#2A2E35]">
                      {receipt.attachments.map((att) => (
                        <li
                          key={`${att.name}-${att.sizeBytes}`}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                              {att.name}
                            </p>
                            <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                              {att.categoryLabel} · {formatBytes(att.sizeBytes)}
                            </p>
                          </div>
                          <Check
                            className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0"
                            aria-hidden="true"
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Multi-step inquiry workflow tracker reused from ConsultationDesk */}
              <div className="relative z-10">
                <InquiryStatusTracker
                  language={language}
                  variant="receipt"
                  status={receipt.status}
                  referenceId={receipt.referenceId}
                  division="careers"
                  divisionLabel={dict.receipt.divisionLabel}
                  submittedAtIso={receipt.submittedAtIso}
                  statusUpdatedAtIso={receipt.statusUpdatedAtIso}
                  onChangeStatus={handleReceiptStatusChange}
                />
              </div>

              {/* Actions Row */}
              <div className="relative z-10 print:hidden pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#323740] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    {isGeneratingPdf ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <FileDown className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isGeneratingPdf
                        ? dict.receipt.downloadingPdf
                        : dict.receipt.downloadPdf}
                    </span>
                  </button>

                  <a
                    href={CAREERS_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg dark-keep-text inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#126032] hover:bg-[#0D4A26] rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#126032]"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{dict.receipt.whatsappHr}</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-semibold text-[#525866] dark:text-[#B4BAC5] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-md"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{dict.receipt.submitAnother}</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="career-application-form"
              onSubmit={handleSubmit}
              noValidate
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
              className="p-6 sm:p-8 lg:p-10 space-y-6"
            >
              {/* Form Header */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
                <div className="max-w-2xl space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#9CA3AF]">
                    <span className="font-semibold text-[#9A5B13] dark:text-[#D69E56]">
                      {dict.kicker}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {dict.hrDeskNote}:{' '}
                      <span dir="ltr" className="font-mono text-[#121417] dark:text-[#F7F7F4]">
                        {serverConfig.hrEmail}
                      </span>
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] tracking-tight">
                    {dict.heading}
                  </h3>
                  <p className="text-sm text-[#4B515C] dark:text-[#B4BAC5] leading-relaxed">
                    {dict.subtext}
                  </p>
                </div>

                {onOpenFullDesk && (
                  <button
                    type="button"
                    onClick={() => onOpenFullDesk(selectedRoleTitle || undefined)}
                    className="print:hidden self-start lg:self-end inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A5B13] dark:text-[#D69E56] hover:text-[#121417] dark:hover:text-[#F7F7F4] underline underline-offset-4 transition-colors cursor-pointer py-1 whitespace-nowrap"
                  >
                    <span>{dict.openFullDesk}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Fields Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Applicant Details */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Position selector */}
                  <div>
                    <label
                      htmlFor={roleSelectId}
                      className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5"
                    >
                      {dict.roleLabel}
                    </label>
                    <select
                      id={roleSelectId}
                      value={selectedRoleTitle}
                      disabled={isBusy}
                      onChange={(e) => onSelectRoleTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1B1F25] border border-[#D9D8D0] dark:border-[#323740] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A5B13] focus:border-[#9A5B13] disabled:opacity-60"
                    >
                      <option value={GENERAL_APPLICATION_ROLE}>
                        {dict.generalRoleLabel}
                      </option>
                      {openings.map((job) => (
                        <option key={job.id} value={job.title}>
                          {job.code} — {job.title} ({job.divisionLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Full Name + Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={nameInputId}
                        className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5"
                      >
                        {dict.nameLabel}{' '}
                        <span className="text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        ref={nameInputRef}
                        id={nameInputId}
                        type="text"
                        required
                        autoComplete="name"
                        maxLength={100}
                        disabled={isBusy}
                        value={fullName}
                        placeholder={dict.namePlaceholder}
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        aria-describedby={
                          fieldErrors.fullName ? `${nameInputId}-err` : undefined
                        }
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (fieldErrors.fullName) {
                            setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                          }
                        }}
                        className={`w-full px-3.5 py-2.5 min-h-[44px] text-sm text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A808C] dark:placeholder:text-[#7E8591] bg-white dark:bg-[#1B1F25] border rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A5B13] disabled:opacity-60 ${
                          fieldErrors.fullName
                            ? 'border-[#B91C1C] dark:border-[#F87171]'
                            : 'border-[#D9D8D0] dark:border-[#323740]'
                        }`}
                      />
                      {fieldErrors.fullName && (
                        <p
                          id={`${nameInputId}-err`}
                          className="mt-1 text-xs text-[#B91C1C] dark:text-[#FCA5A5]"
                        >
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={phoneInputId}
                        className="block text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-1.5"
                      >
                        {dict.phoneLabel}{' '}
                        <span className="text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <input
                        id={phoneInputId}
                        type="tel"
                        dir="ltr"
                        required
                        autoComplete="tel"
                        maxLength={30}
                        disabled={isBusy}
                        value={phone}
                        placeholder={dict.phonePlaceholder}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={
                          fieldErrors.phone ? `${phoneInputId}-err` : undefined
                        }
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (fieldErrors.phone) {
                            setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                          }
                        }}
                        className={`w-full px-3.5 py-2.5 min-h-[44px] text-sm font-mono text-[#121417] dark:text-[#F7F7F4] placeholder:font-sans placeholder:text-[#7A808C] dark:placeholder:text-[#7E8591] bg-white dark:bg-[#1B1F25] border rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A5B13] disabled:opacity-60 ${
                          fieldErrors.phone
                            ? 'border-[#B91C1C] dark:border-[#F87171]'
                            : 'border-[#D9D8D0] dark:border-[#323740]'
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p
                          id={`${phoneInputId}-err`}
                          className="mt-1 text-xs text-[#B91C1C] dark:text-[#FCA5A5]"
                        >
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Optional Email */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <label
                        htmlFor={emailInputId}
                        className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                      >
                        {dict.emailLabel}
                      </label>
                      <span className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                        {dict.emailOptional}
                      </span>
                    </div>
                    <input
                      id={emailInputId}
                      type="email"
                      dir="ltr"
                      autoComplete="email"
                      maxLength={160}
                      disabled={isBusy}
                      value={email}
                      placeholder={dict.emailPlaceholder}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={
                        fieldErrors.email ? `${emailInputId}-err` : undefined
                      }
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) {
                          setFieldErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      className={`w-full px-3.5 py-2.5 min-h-[44px] text-sm text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A808C] dark:placeholder:text-[#7E8591] bg-white dark:bg-[#1B1F25] border rounded-md focus:outline-none focus:ring-2 focus:ring-[#9A5B13] disabled:opacity-60 ${
                        fieldErrors.email
                          ? 'border-[#B91C1C] dark:border-[#F87171]'
                          : 'border-[#D9D8D0] dark:border-[#323740]'
                      }`}
                    />
                    {fieldErrors.email && (
                      <p
                        id={`${emailInputId}-err`}
                        className="mt-1 text-xs text-[#B91C1C] dark:text-[#FCA5A5]"
                      >
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  {/* Brief Message */}
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <label
                        htmlFor={messageInputId}
                        className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                      >
                        {dict.messageLabel}{' '}
                        <span className="text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true">
                          *
                        </span>
                      </label>
                      <span className="font-mono text-[11px] text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                        {dict.messageChars(message.length, 2000)}
                      </span>
                    </div>
                    <textarea
                      id={messageInputId}
                      required
                      rows={4}
                      maxLength={2000}
                      disabled={isBusy}
                      value={message}
                      placeholder={dict.messagePlaceholder}
                      aria-invalid={Boolean(fieldErrors.message)}
                      aria-describedby={
                        fieldErrors.message ? `${messageInputId}-err` : undefined
                      }
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (fieldErrors.message) {
                          setFieldErrors((prev) => ({ ...prev, message: undefined }));
                        }
                      }}
                      className={`w-full px-3.5 py-2.5 text-sm text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#7A808C] dark:placeholder:text-[#7E8591] bg-white dark:bg-[#1B1F25] border rounded-md resize-y min-h-[116px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#9A5B13] disabled:opacity-60 ${
                        fieldErrors.message
                          ? 'border-[#B91C1C] dark:border-[#F87171]'
                          : 'border-[#D9D8D0] dark:border-[#323740]'
                      }`}
                    />
                    {fieldErrors.message && (
                      <p
                        id={`${messageInputId}-err`}
                        className="mt-1 text-xs text-[#B91C1C] dark:text-[#FCA5A5]"
                      >
                        {fieldErrors.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Column: Multi-File Upload Zone & Queue */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-3 print:hidden">
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <label
                        htmlFor={fileInputId}
                        className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]"
                      >
                        {dict.filesLabel}
                      </label>
                      <span className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                        {dict.filesOptional}
                      </span>
                    </div>

                    {/* Hidden Multi-File Input */}
                    <input
                      ref={fileInputRef}
                      id={fileInputId}
                      type="file"
                      multiple
                      disabled={isBusy || files.length >= serverConfig.maxFiles}
                      accept={ACCEPT_ATTR}
                      onChange={handleFileInputChange}
                      className="sr-only"
                    />

                    {/* Drag & Drop Target */}
                    <div
                      onDragEnter={handleDragEnter}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`rounded-md border border-dashed p-5 text-center transition-colors ${
                        isDragging
                          ? 'border-[#9A5B13] bg-[#FBF6EE] dark:border-[#D69E56] dark:bg-[#231D15]'
                          : 'border-[#C8C6BC] dark:border-[#3A404A] bg-white dark:bg-[#1B1F25] hover:border-[#9A5B13]/70 dark:hover:border-[#D69E56]/70'
                      }`}
                    >
                      <Upload
                        className={`w-6 h-6 mx-auto mb-2.5 transition-colors ${
                          isDragging
                            ? 'text-[#9A5B13] dark:text-[#D69E56]'
                            : 'text-[#6B7280] dark:text-[#9CA3AF]'
                        }`}
                        aria-hidden="true"
                      />
                      <p className="text-xs sm:text-sm font-medium text-[#121417] dark:text-[#F7F7F4]">
                        {isDragging ? dict.dropzoneActive : dict.dropzoneTitle}
                      </p>
                      <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] mt-1 leading-relaxed">
                        {dict.dropzoneFormats(serverConfig.maxFiles, maxEachMb, maxTotalMb)}
                      </p>
                      <button
                        type="button"
                        disabled={isBusy || files.length >= serverConfig.maxFiles}
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-3.5 inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#F7F7F4] dark:bg-[#232830] border border-[#D9D8D0] dark:border-[#3A404A] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
                        <span>
                          {files.length > 0 ? dict.dropzoneAddMore : dict.dropzoneBrowse}
                        </span>
                      </button>
                    </div>

                    {/* Inline file validation notice */}
                    {fileNotice && (
                      <div
                        role="alert"
                        className="flex items-start justify-between gap-2 rounded-md border border-[#B91C1C]/30 bg-[#FEF2F2] dark:bg-[#2A1517] px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
                      >
                        <span className="flex items-start gap-2 min-w-0">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="leading-snug break-words">{fileNotice}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setFileNotice(null)}
                          aria-label="Dismiss notice"
                          className="p-0.5 text-[#991B1B] dark:text-[#FCA5A5] hover:opacity-75 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {/* Selected Files Queue */}
                    {files.length > 0 && (
                      <div className="bg-white dark:bg-[#1B1F25] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-md p-3.5 space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono text-[#4B515C] dark:text-[#B4BAC5] tabular-nums">
                              {dict.queueSummary(
                                files.length,
                                serverConfig.maxFiles,
                                formatBytes(totalQueuedBytes),
                                maxTotalMb
                              )}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setFiles([]);
                                setFileNotice(null);
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-[#525866] dark:text-[#9CA3AF] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                              <span>{dict.clearFiles}</span>
                            </button>
                          </div>

                          {/* SVG total size meter (zero inline HTML style) */}
                          <svg
                            viewBox="0 0 100 4"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                            className="w-full h-1 rounded-full overflow-hidden block"
                          >
                            <rect
                              x="0"
                              y="0"
                              width="100"
                              height="4"
                              className="fill-[#E3E2DC] dark:fill-[#2E333C]"
                            />
                            <rect
                              x="0"
                              y="0"
                              width={usedPct}
                              height="4"
                              className={
                                usedPct >= 88
                                  ? 'fill-[#B91C1C] dark:fill-[#F87171]'
                                  : 'fill-[#9A5B13] dark:fill-[#D69E56]'
                              }
                            />
                          </svg>
                        </div>

                        <ul className="divide-y divide-[#E3E2DC] dark:divide-[#2A2E35]">
                          {files.map((item) => {
                            const Icon = IMAGE_EXTENSIONS.has(item.ext)
                              ? FileImage
                              : FileText;
                            return (
                              <li
                                key={item.id}
                                className="py-2.5 first:pt-1 last:pb-0 flex items-center gap-2.5"
                              >
                                <Icon
                                  className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                                  aria-hidden="true"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                                    {item.name}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                                    <span className="font-mono text-[10px] uppercase text-[#525866] dark:text-[#9CA3AF] tabular-nums">
                                      {item.ext.slice(1)} · {formatBytes(item.sizeBytes)}
                                    </span>
                                    <select
                                      aria-label={dict.categoryAria(item.name)}
                                      value={item.category}
                                      disabled={isBusy}
                                      onChange={(e) =>
                                        handleChangeCategory(
                                          item.id,
                                          e.target.value as DocumentCategory
                                        )
                                      }
                                      className="text-[11px] bg-[#F7F7F4] dark:bg-[#232830] text-[#323740] dark:text-[#D4D7DD] border border-[#D9D8D0] dark:border-[#3A404A] rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-[#9A5B13]"
                                    >
                                      {(
                                        Object.keys(dict.categories) as DocumentCategory[]
                                      ).map((catKey) => (
                                        <option key={catKey} value={catKey}>
                                          {dict.categories[catKey]}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  aria-label={dict.removeFile(item.name)}
                                  onClick={() => handleRemoveFile(item.id)}
                                  className="inline-flex items-center justify-center w-9 h-9 rounded-md text-[#525866] dark:text-[#9CA3AF] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] hover:bg-[#F7F7F4] dark:hover:bg-[#232830] transition-colors shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                                >
                                  <X className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Subtle dispatch & privacy note */}
                  <div className="flex items-start gap-2 text-[11px] text-[#525866] dark:text-[#9CA3AF] leading-relaxed pt-1">
                    <ShieldCheck
                      className="w-4 h-4 text-[#1E6B43] dark:text-[#5BD68D] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      {dict.privacyNote}{' '}
                      <span className="text-[#323740] dark:text-[#C8CDD6]">
                        {serverConfig.emailDispatchMode === 'live-email'
                          ? dict.liveModeHint
                          : dict.queuedModeHint}
                        .
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Server Error Banner */}
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-[#B91C1C]/35 bg-[#FEF2F2] dark:bg-[#2A1517] px-4 py-3 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-medium leading-relaxed">{submitError}</span>
                </div>
              )}

              {/* Existing Inquiry Workflow Submission Progress Stepper */}
              <InquirySubmissionProgress
                stage={stage}
                language={language}
                divisionLabel={dict.receipt.divisionLabel}
                hasRoi={false}
                hasAppointment={false}
                errorCount={errorCount}
              />

              {/* Submit Action Row */}
              <div className="print:hidden pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-[#525866] dark:text-[#9CA3AF] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                    {selectedRoleTitle || dict.generalRoleLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {files.length} / {serverConfig.maxFiles}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-xs sm:text-sm font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#F7F7F4] dark:text-[#121417] dark:hover:bg-[#E5E4DE] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  ) : (
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {getSubmitButtonStageLabel(stage, language, dict.submitBtn)}
                  </span>
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
