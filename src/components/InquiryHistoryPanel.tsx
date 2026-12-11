import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  CalendarCheck2,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Download,
  FileDown,
  FileText,
  History,
  RotateCcw,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { DivisionId } from '../data/enterpriseData';
import { Language } from '../i18n/LanguageContext';
import { CurrencyCode } from '../utils/currency';
import { downloadInquiryHistoryJsonBackup } from '../utils/inquiryBackupExport';
import {
  InquiryStatusStage,
  InquiryStatusTracker,
  getInquiryStatusLabel,
  resolveDefaultInquiryStatus,
} from './InquiryStatusTracker';

export type StoredInquiryDivision = DivisionId | 'multi-division' | 'careers';

export interface StoredInquiryRecord {
  referenceId: string;
  submittedAtIso: string;
  division: StoredInquiryDivision;
  divisionLabel: string;
  fullName: string;
  organization?: string;
  email: string;
  phone: string;
  timeline: string;
  requirements: string;
  itemRef?: string;
  jobRole?: string | null;
  estimatedScope?: string;
  currencyCode?: CurrencyCode;
  appointmentSummary?: string;
  roiSummary?: {
    trackLabel: string;
    headlineMetric: string;
    roiPctLabel: string;
  };
  status?: InquiryStatusStage;
  statusUpdatedAtIso?: string;
  isUrgentCallback?: boolean;
}

export const INQUIRY_HISTORY_STORAGE_KEY = 'mahi-group-inquiry-history-v1';
const MAX_HISTORY_ITEMS = 25;

const VALID_DIVISIONS: ReadonlySet<string> = new Set([
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
  'multi-division',
  'careers',
]);

function isValidInquiryRecord(entry: unknown): entry is StoredInquiryRecord {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  const rec = entry as Record<string, unknown>;
  return (
    typeof rec.referenceId === 'string' &&
    rec.referenceId.length > 0 &&
    rec.referenceId.length <= 40 &&
    typeof rec.submittedAtIso === 'string' &&
    typeof rec.division === 'string' &&
    VALID_DIVISIONS.has(rec.division) &&
    typeof rec.divisionLabel === 'string' &&
    typeof rec.fullName === 'string' &&
    typeof rec.email === 'string' &&
    typeof rec.phone === 'string' &&
    typeof rec.timeline === 'string' &&
    typeof rec.requirements === 'string'
  );
}

export function loadInquiryHistory(): StoredInquiryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(INQUIRY_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidInquiryRecord).slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function persistInquiryHistory(records: StoredInquiryRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      INQUIRY_HISTORY_STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or private-browsing exceptions gracefully
  }
}

export function appendInquiryHistoryRecord(
  record: StoredInquiryRecord
): StoredInquiryRecord[] {
  const existing = loadInquiryHistory().filter(
    (item) => item.referenceId !== record.referenceId
  );
  const next = [record, ...existing].slice(0, MAX_HISTORY_ITEMS);
  persistInquiryHistory(next);
  return next;
}

export function updateInquiryHistoryStatus(
  referenceId: string,
  nextStatus: InquiryStatusStage
): StoredInquiryRecord[] {
  const updatedAtIso = new Date().toISOString();
  const next = loadInquiryHistory().map((item) =>
    item.referenceId === referenceId
      ? { ...item, status: nextStatus, statusUpdatedAtIso: updatedAtIso }
      : item
  );
  persistInquiryHistory(next);
  return next;
}

type HistoryFilter = 'all' | 'manpower' | 'real-estate' | 'other';

interface HistoryCopy {
  heading: string;
  subheading: string;
  filterAll: string;
  filterManpower: string;
  filterRealEstate: string;
  filterOther: string;
  clearAll: string;
  confirmClear: string;
  cancel: string;
  emptyAllTitle: string;
  emptyAllDesc: string;
  emptyFilteredTitle: string;
  emptyFilteredDesc: string;
  startNewBtn: string;
  showAllBtn: string;
  copyRef: string;
  copied: string;
  downloadPdf: string;
  prefillBtn: string;
  deleteBtn: string;
  expandBtn: string;
  collapseBtn: string;
  contactLabel: string;
  timelineLabel: string;
  scopeLabel: string;
  listingLabel: string;
  briefLabel: string;
  savedLocallyNote: string;
  exportJson: string;
  exportedJson: string;
  exportSuccessDetail: (count: number, filename: string) => string;
}

const COPY: Record<Language, HistoryCopy> = {
  en: {
    heading: 'Submitted Inquiry History',
    subheading: 'Recent manpower, real estate, and advisory briefs submitted from this browser.',
    filterAll: 'All',
    filterManpower: 'Manpower',
    filterRealEstate: 'Real Estate',
    filterOther: 'Other Divisions',
    clearAll: 'Clear history',
    confirmClear: 'Confirm clear?',
    cancel: 'Cancel',
    emptyAllTitle: 'No submitted inquiries yet',
    emptyAllDesc:
      'Once you submit a manpower or real estate request, your reference number, brief summary, and PDF voucher will appear here for quick access.',
    emptyFilteredTitle: 'No inquiries in this category',
    emptyFilteredDesc:
      'You have not submitted a request matching this division filter on this device yet.',
    startNewBtn: 'Start New Inquiry',
    showAllBtn: 'Show all inquiries',
    copyRef: 'Copy Ref',
    copied: 'Copied',
    downloadPdf: 'PDF',
    prefillBtn: 'Reuse in Form',
    deleteBtn: 'Remove',
    expandBtn: 'View details',
    collapseBtn: 'Hide details',
    contactLabel: 'Contact',
    timelineLabel: 'Timeline',
    scopeLabel: 'Indicative Scope',
    listingLabel: 'Listing Reference',
    briefLabel: 'Submitted Requirements',
    savedLocallyNote: 'Stored privately in this browser’s localStorage (up to 25 most recent).',
    exportJson: 'Export JSON',
    exportedJson: 'JSON Saved',
    exportSuccessDetail: (count, filename) =>
      `Exported ${count} saved ${count === 1 ? 'inquiry' : 'inquiries'} to ${filename}`,
  },
  hi: {
    heading: 'सबमिट की गई पूछताछ का इतिहास',
    subheading: 'इस ब्राउज़र से भेजे गए हाल के मैनपावर, रियल एस्टेट और परामर्श अनुरोध।',
    filterAll: 'सभी',
    filterManpower: 'मैनपावर',
    filterRealEstate: 'रियल एस्टेट',
    filterOther: 'अन्य विभाग',
    clearAll: 'इतिहास साफ़ करें',
    confirmClear: 'साफ़ करने की पुष्टि?',
    cancel: 'रद्द करें',
    emptyAllTitle: 'अभी तक कोई पूछताछ दर्ज नहीं है',
    emptyAllDesc:
      'जब आप कोई मैनपावर या रियल एस्टेट अनुरोध सबमिट करेंगे, तो उसका संदर्भ नंबर और सारांश त्वरित उपयोग के लिए यहाँ दिखाई देगा।',
    emptyFilteredTitle: 'इस श्रेणी में कोई पूछताछ नहीं',
    emptyFilteredDesc:
      'इस डिवाइस से इस विभाग फ़िल्टर से मेल खाने वाला कोई अनुरोध अभी सबमिट नहीं किया गया है।',
    startNewBtn: 'नई पूछताछ शुरू करें',
    showAllBtn: 'सभी पूछताछ देखें',
    copyRef: 'संदर्भ कॉपी',
    copied: 'कॉपी हुआ',
    downloadPdf: 'PDF',
    prefillBtn: 'फ़ॉर्म में उपयोग करें',
    deleteBtn: 'हटाएँ',
    expandBtn: 'विवरण देखें',
    collapseBtn: 'विवरण छिपाएँ',
    contactLabel: 'संपर्क',
    timelineLabel: 'समय-सीमा',
    scopeLabel: 'अनुमानित दायरा',
    listingLabel: 'चयनित संदर्भ',
    briefLabel: 'आवश्यकता विवरण',
    savedLocallyNote: 'यह केवल इस ब्राउज़र के localStorage में सहेजा गया है (अधिकतम 25 नवीनतम)।',
    exportJson: 'JSON बैकअप',
    exportedJson: 'JSON सहेजा गया',
    exportSuccessDetail: (count, filename) =>
      `${count} सहेजी गई पूछताछ ${filename} में निर्यात की गई`,
  },
  ar: {
    heading: 'سجل الطلبات المرسلة',
    subheading: 'طلبات القوى العاملة والعقارات والاستشارات المرسلة مؤخرًا من هذا المتصفح.',
    filterAll: 'الكل',
    filterManpower: 'القوى العاملة',
    filterRealEstate: 'العقارات',
    filterOther: 'أقسام أخرى',
    clearAll: 'مسح السجل',
    confirmClear: 'تأكيد المسح؟',
    cancel: 'إلغاء',
    emptyAllTitle: 'لا توجد طلبات محفوظة بعد',
    emptyAllDesc:
      'بمجرد إرسال طلب للقوى العاملة أو العقارات، سيظهر رقم المرجع وملخص الطلب هنا للرجوع السريع.',
    emptyFilteredTitle: 'لا توجد طلبات في هذا القسم',
    emptyFilteredDesc: 'لم يتم إرسال أي طلب يطابق هذا التصنيف من هذا الجهاز بعد.',
    startNewBtn: 'بدء طلب جديد',
    showAllBtn: 'عرض جميع الطلبات',
    copyRef: 'نسخ المرجع',
    copied: 'تم النسخ',
    downloadPdf: 'PDF',
    prefillBtn: 'إعادة تعبئة النموذج',
    deleteBtn: 'حذف',
    expandBtn: 'عرض التفاصيل',
    collapseBtn: 'إخفاء التفاصيل',
    contactLabel: 'التواصل',
    timelineLabel: 'الإطار الزمني',
    scopeLabel: 'النطاق التقديري',
    listingLabel: 'مرجع العقار / الخدمة',
    briefLabel: 'تفاصيل الطلب',
    savedLocallyNote: 'محفوظ محليًا في متصفحك عبر localStorage (حتى 25 طلبًا حديثًا).',
    exportJson: 'تصدير JSON',
    exportedJson: 'تم حفظ JSON',
    exportSuccessDetail: (count, filename) =>
      `تم تصدير ${count} ${count === 1 ? 'طلب محفوظ' : 'طلبات محفوظة'} إلى ${filename}`,
  },
};

function formatSubmittedTimestamp(iso: string, language: Language): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  const locale = language === 'hi' ? 'en-IN' : language === 'ar' ? 'ar-AE' : 'en-GB';
  try {
    return parsed.toLocaleString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return parsed.toISOString().slice(0, 16).replace('T', ' ');
  }
}

interface InquiryHistoryPanelProps {
  records: StoredInquiryRecord[];
  language: Language;
  onDeleteRecord: (referenceId: string) => void;
  onClearAll: () => void;
  onReuseRecord: (record: StoredInquiryRecord) => void;
  onDownloadPdf: (record: StoredInquiryRecord) => void;
  onStartNew: (division?: StoredInquiryDivision) => void;
  onUpdateStatus?: (referenceId: string, nextStatus: InquiryStatusStage) => void;
}

export function InquiryHistoryPanel({
  records,
  language,
  onDeleteRecord,
  onClearAll,
  onReuseRecord,
  onDownloadPdf,
  onStartNew,
  onUpdateStatus,
}: InquiryHistoryPanelProps) {
  const copy = COPY[language] ?? COPY.en;
  const prefersReducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    records[0]?.referenceId ?? null
  );
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    filename: string;
    count: number;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  const counts = useMemo(() => {
    let manpower = 0;
    let realEstate = 0;
    let other = 0;
    for (const rec of records) {
      if (rec.division === 'manpower') manpower += 1;
      else if (rec.division === 'real-estate') realEstate += 1;
      else other += 1;
    }
    return { all: records.length, manpower, realEstate, other };
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (filter === 'all') return records;
    if (filter === 'manpower') return records.filter((r) => r.division === 'manpower');
    if (filter === 'real-estate') return records.filter((r) => r.division === 'real-estate');
    return records.filter(
      (r) => r.division !== 'manpower' && r.division !== 'real-estate'
    );
  }, [records, filter]);

  const handleCopyRef = async (refId: string) => {
    try {
      await navigator.clipboard.writeText(refId);
      setCopiedRef(refId);
      window.setTimeout(() => {
        setCopiedRef((prev) => (prev === refId ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  const handleExportJsonBackup = () => {
    if (records.length === 0) return;
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    const result = downloadInquiryHistoryJsonBackup(records);
    setExportFeedback(result);
    exportTimerRef.current = window.setTimeout(() => {
      exportTimerRef.current = null;
      setExportFeedback(null);
    }, 4500);
  };

  const renderDivisionIcon = (division: StoredInquiryDivision) => {
    if (division === 'manpower') {
      return <Users className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />;
    }
    if (division === 'real-estate') {
      return <Building2 className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />;
    }
    return <FileText className="w-3.5 h-3.5 text-[#525866] dark:text-[#9CA3AF] shrink-0" aria-hidden="true" />;
  };

  const filterButtons: Array<{ id: HistoryFilter; label: string; count: number }> = [
    { id: 'all', label: copy.filterAll, count: counts.all },
    { id: 'manpower', label: copy.filterManpower, count: counts.manpower },
    { id: 'real-estate', label: copy.filterRealEstate, count: counts.realEstate },
    ...(counts.other > 0
      ? [{ id: 'other' as HistoryFilter, label: copy.filterOther, count: counts.other }]
      : []),
  ];

  return (
    <div className="space-y-4">
      {/* Header & Clear All control */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
        <div>
          <h3 className="font-display text-base sm:text-lg font-bold text-[#121417] dark:text-[#F7F7F4]">
            {copy.heading}
          </h3>
          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] mt-0.5">
            {copy.subheading}
          </p>
        </div>

        {records.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            {confirmingClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmingClear(false);
                    setExpandedId(null);
                    setExportFeedback(null);
                  }}
                  className="px-2.5 py-1.5 min-h-[34px] rounded border border-[#B91C1C] bg-[#B91C1C] hover:bg-[#991B1B] text-[11px] font-semibold text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                >
                  {copy.confirmClear}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="px-2.5 py-1.5 min-h-[34px] rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] text-[11px] font-medium text-[#4B515C] dark:text-[#CBD5E1] hover:text-[#121417] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  {copy.cancel}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  aria-label={`${copy.exportJson} (${records.length})`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    exportFeedback
                      ? 'border-[#1E6B43]/60 bg-[#F0F9F4] dark:bg-[#13261C] text-[#1E6B43] dark:text-[#5BD68D]'
                      : 'border-[#9A5B13]/55 dark:border-[#D69E56]/55 bg-[#FAF7F0] dark:bg-[#231D14] hover:bg-[#9A5B13] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] text-[#121417] dark:text-[#F2C98A]'
                  }`}
                >
                  {exportFeedback ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{exportFeedback ? copy.exportedJson : copy.exportJson}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] hover:border-[#B91C1C]/60 hover:text-[#B91C1C] text-[11px] font-medium text-[#525866] dark:text-[#9CA3AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <Trash2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{copy.clearAll}</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {exportFeedback && (
        <p
          role="status"
          aria-live="polite"
          className="text-[11px] text-[#1E6B43] dark:text-[#5BD68D] flex items-center gap-1.5 print:hidden"
        >
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span className="truncate">
            {copy.exportSuccessDetail(exportFeedback.count, exportFeedback.filename)}
          </span>
        </p>
      )}

      {/* Division Filter Bar (focused on Manpower & Real Estate) */}
      <div
        role="group"
        aria-label="Filter saved inquiries by division"
        className="flex flex-wrap items-center gap-1.5 print:hidden"
      >
        {filterButtons.map((btn) => {
          const active = filter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#121417] text-white border-[#121417] dark:bg-[#D69E56] dark:text-[#121417] dark:border-[#D69E56]'
                  : 'bg-white dark:bg-[#161A20] text-[#4B515C] dark:text-[#B4BCC8] border-[#D9D8D0] dark:border-[#2F3540] hover:border-[#121417] dark:hover:border-[#D69E56]'
              }`}
            >
              <span>{btn.label}</span>
              <span
                dir="ltr"
                className={`font-mono text-[10px] tabular-nums ${
                  active
                    ? 'text-[#D69E56] dark:text-[#121417]/80'
                    : 'text-[#6B7280] dark:text-[#8E95A2]'
                }`}
              >
                ({btn.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty States */}
      {records.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#D1CFC7] dark:border-[#323842] bg-white dark:bg-[#161A20] px-6 py-10 text-center space-y-3">
          <div className="mx-auto w-10 h-10 rounded-full bg-[#FAF7F0] dark:bg-[#231D14] border border-[#9A5B13]/30 flex items-center justify-center">
            <History className="w-5 h-5 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
          </div>
          <div className="max-w-sm mx-auto space-y-1">
            <p className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
              {copy.emptyAllTitle}
            </p>
            <p className="text-xs text-[#525866] dark:text-[#9CA3AF] leading-relaxed">
              {copy.emptyAllDesc}
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onStartNew('manpower')}
              className="px-4 py-2 min-h-[38px] rounded-md bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:text-[#121417] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {copy.startNewBtn} · {copy.filterManpower}
            </button>
            <button
              type="button"
              onClick={() => onStartNew('real-estate')}
              className="px-4 py-2 min-h-[38px] rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#101317] hover:border-[#9A5B13] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors cursor-pointer"
            >
              {copy.filterRealEstate}
            </button>
          </div>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#D1CFC7] dark:border-[#323842] bg-white dark:bg-[#161A20] px-6 py-8 text-center space-y-2.5">
          <p className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
            {copy.emptyFilteredTitle}
          </p>
          <p className="text-xs text-[#525866] dark:text-[#9CA3AF] max-w-sm mx-auto">
            {copy.emptyFilteredDesc}
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="px-3.5 py-2 rounded-md border border-[#D9D8D0] dark:border-[#343942] bg-[#F7F7F4] dark:bg-[#101317] hover:border-[#121417] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] cursor-pointer"
            >
              {copy.showAllBtn}
            </button>
            {(filter === 'manpower' || filter === 'real-estate') && (
              <button
                type="button"
                onClick={() => onStartNew(filter)}
                className="px-3.5 py-2 rounded-md bg-[#121417] hover:bg-[#9A5B13] text-xs font-semibold text-white cursor-pointer"
              >
                {copy.startNewBtn}
              </button>
            )}
          </div>
        </div>
      ) : (
        <ul className="print-inquiry-history-list space-y-2.5 max-h-[540px] overflow-y-auto pe-0.5">
          {filteredRecords.map((rec) => {
            const isExpanded = expandedId === rec.referenceId;
            const resolvedStatus = resolveDefaultInquiryStatus({
              hasAppointment: Boolean(rec.appointmentSummary),
              storedStatus: rec.status,
            });
            const statusText = getInquiryStatusLabel(resolvedStatus, language);
            return (
              <li
                key={rec.referenceId}
                className="print-avoid-break rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] overflow-hidden transition-colors hover:border-[#9A5B13]/55"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId((prev) =>
                      prev === rec.referenceId ? null : rec.referenceId
                    )
                  }
                  aria-expanded={isExpanded}
                  className="w-full text-start px-4 py-3.5 flex items-start justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13]"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      <span
                        dir="ltr"
                        className="font-mono font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums"
                      >
                        {rec.referenceId}
                      </span>
                      <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#9A5B13] dark:text-[#F2C98A]">
                        {renderDivisionIcon(rec.division)}
                        <span>{rec.divisionLabel}</span>
                      </span>
                      <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
                      <span
                        className={`font-semibold whitespace-nowrap ${
                          resolvedStatus === 'contact-scheduled'
                            ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                            : 'text-[#525866] dark:text-[#CBD1DB]'
                        }`}
                      >
                        {statusText}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {rec.fullName}
                      </span>
                      {rec.organization && (
                        <span className="text-[#525866] dark:text-[#9CA3AF]">
                          ({rec.organization})
                        </span>
                      )}
                      {rec.estimatedScope && (
                        <>
                          <span aria-hidden="true" className="text-[#9CA3AF]">·</span>
                          <span
                            dir="ltr"
                            className="font-mono text-[11px] font-medium text-[#1E6B43] dark:text-[#5BD68D] tabular-nums"
                          >
                            {rec.estimatedScope}
                          </span>
                        </>
                      )}
                    </div>

                    {!isExpanded && (
                      <p className="text-xs text-[#4B515C] dark:text-[#A8AFB9] line-clamp-2 leading-relaxed">
                        {rec.requirements}
                      </p>
                    )}

                    <div className="flex items-center gap-1 text-[10px] text-[#6B7280] dark:text-[#8E95A2] font-mono tabular-nums pt-0.5">
                      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{formatSubmittedTimestamp(rec.submittedAtIso, language)}</span>
                    </div>
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 text-[#6B7280] shrink-0 mt-1 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-[#9A5B13]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
                      className="overflow-hidden border-t border-[#EBEAE4] dark:border-[#262B33] bg-[#FAFAF8] dark:bg-[#12151A]"
                    >
                      <div className="px-4 py-3.5 space-y-3 text-xs">
                        <InquiryStatusTracker
                          language={language}
                          variant="compact"
                          status={resolvedStatus}
                          referenceId={rec.referenceId}
                          division={rec.division}
                          divisionLabel={rec.divisionLabel}
                          submittedAtIso={rec.submittedAtIso}
                          statusUpdatedAtIso={rec.statusUpdatedAtIso}
                          appointmentSummary={rec.appointmentSummary}
                          isUrgentCallback={rec.isUrgentCallback}
                          onChangeStatus={
                            onUpdateStatus
                              ? (nextStatus) => onUpdateStatus(rec.referenceId, nextStatus)
                              : undefined
                          }
                        />
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <dt className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                              {copy.contactLabel}
                            </dt>
                            <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] break-all">
                              {rec.email}
                            </dd>
                            <dd dir="ltr" className="font-mono text-[11px] text-[#4B515C] dark:text-[#A8AFB9] tabular-nums">
                              {rec.phone}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                              {copy.timelineLabel}
                            </dt>
                            <dd className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                              {rec.timeline}
                            </dd>
                          </div>
                          {rec.itemRef && (
                            <div className="sm:col-span-2">
                              <dt className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                                {copy.listingLabel}
                              </dt>
                              <dd className="font-medium text-[#121417] dark:text-[#F7F7F4]">
                                {rec.itemRef}
                              </dd>
                            </div>
                          )}
                          {rec.roiSummary && (
                            <div className="sm:col-span-2 flex items-center gap-2 text-[11px] text-[#1E6B43] dark:text-[#5BD68D]">
                              <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="font-semibold">
                                ROI ({rec.roiSummary.trackLabel}):{' '}
                                <span dir="ltr" className="font-mono tabular-nums">
                                  {rec.roiSummary.headlineMetric} · {rec.roiSummary.roiPctLabel}
                                </span>
                              </span>
                            </div>
                          )}
                          {rec.appointmentSummary && (
                            <div className="sm:col-span-2 flex items-center gap-2 text-[11px] text-[#9A5B13] dark:text-[#F2C98A]">
                              <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="font-medium">{rec.appointmentSummary}</span>
                            </div>
                          )}
                        </dl>

                        <div className="pt-2 border-t border-[#E6E4DC] dark:border-[#262B33]">
                          <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF] mb-1">
                            {copy.briefLabel}
                          </p>
                          <p className="text-xs text-[#121417] dark:text-[#E5E7EB] whitespace-pre-line leading-relaxed">
                            {rec.requirements}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#E6E4DC] dark:border-[#262B33] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleCopyRef(rec.referenceId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] hover:border-[#9A5B13] text-[11px] font-medium text-[#121417] dark:text-[#F7F7F4] cursor-pointer"
                            >
                              {copiedRef === rec.referenceId ? (
                                <Check className="w-3 h-3 text-[#1E6B43]" aria-hidden="true" />
                              ) : (
                                <Copy className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                              )}
                              <span>
                                {copiedRef === rec.referenceId ? copy.copied : copy.copyRef}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDownloadPdf(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#9A5B13]/60 bg-[#FAF7F0] dark:bg-[#231D14] hover:bg-[#9A5B13] hover:text-white text-[11px] font-semibold text-[#121417] dark:text-[#F2C98A] transition-colors cursor-pointer"
                            >
                              <FileDown className="w-3 h-3" aria-hidden="true" />
                              <span>{copy.downloadPdf}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onReuseRecord(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#181C22] hover:border-[#121417] text-[11px] font-medium text-[#121417] dark:text-[#F7F7F4] cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3 text-[#525866]" aria-hidden="true" />
                              <span>{copy.prefillBtn}</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.referenceId)}
                            aria-label={`${copy.deleteBtn} ${rec.referenceId}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-medium text-[#6B7280] hover:text-[#B91C1C] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>{copy.deleteBtn}</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-[11px] text-[#6B7280] dark:text-[#8E95A2] pt-1">
        {copy.savedLocallyNote}
      </p>
    </div>
  );
}
