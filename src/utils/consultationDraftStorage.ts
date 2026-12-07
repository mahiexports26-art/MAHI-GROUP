import { StoredInquiryDivision } from '../components/InquiryHistoryPanel';
import { MeetingMode } from '../components/DivisionAppointmentCalendar';
import { RoiProjectionSnapshot } from '../components/ConsultationRoiVisualizer';

export const CONSULTATION_DRAFT_STORAGE_KEY = 'mahi-group-consultation-draft-v1';
export const DEFAULT_CONSULTATION_TIMELINE = 'Immediate (Within 14 Days)';
export const URGENT_CALLBACK_TIMELINE = 'Urgent Callback (Same Day)';

const DRAFT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const DATE_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const VALID_DIVISIONS: ReadonlySet<string> = new Set([
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
  'multi-division',
  'careers',
]);

const VALID_TIMELINES: ReadonlySet<string> = new Set([
  URGENT_CALLBACK_TIMELINE,
  'Immediate (Within 14 Days)',
  'Within 30–60 Days',
  'Next Quarter Planning',
  'Long-Term Retainer / Advisory',
]);

const VALID_SLOT_IDS: ReadonlySet<string> = new Set([
  '1000',
  '1130',
  '1400',
  '1530',
  '1700',
  '1815',
]);

export interface AppointmentDraftSelection {
  enabled: boolean;
  dateIso: string;
  slotId: string;
  meetingMode: MeetingMode;
}

export interface StoredConsultationDraft {
  version: 1;
  updatedAtIso: string;
  division: StoredInquiryDivision;
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  timeline: string;
  requirements: string;
  focusedStep: 1 | 2 | null;
  attachedProjection: RoiProjectionSnapshot | null;
  appointmentDraft: AppointmentDraftSelection | null;
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

function sanitizeRoiSnapshot(raw: unknown): RoiProjectionSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const track = obj.track;
  if (track !== 'manpower' && track !== 'real-estate' && track !== 'combined') {
    return null;
  }
  if (
    typeof obj.trackLabel !== 'string' ||
    typeof obj.headlineMetric !== 'string' ||
    typeof obj.roiPctLabel !== 'string' ||
    typeof obj.criteriaSummary !== 'string' ||
    typeof obj.briefText !== 'string'
  ) {
    return null;
  }
  const currency =
    obj.currency === 'INR' ||
    obj.currency === 'USD' ||
    obj.currency === 'AED' ||
    obj.currency === 'GBP'
      ? obj.currency
      : 'INR';

  const result: RoiProjectionSnapshot = {
    track,
    trackLabel: clampString(obj.trackLabel, 120),
    headlineMetric: clampString(obj.headlineMetric, 120),
    roiPctLabel: clampString(obj.roiPctLabel, 60),
    criteriaSummary: clampString(obj.criteriaSummary, 280),
    briefText: clampString(obj.briefText, 2400),
    currency,
  };

  if (typeof obj.scenarioLabel === 'string') {
    result.scenarioLabel = clampString(obj.scenarioLabel, 80);
  }
  if (typeof obj.chartTitle === 'string') {
    result.chartTitle = clampString(obj.chartTitle, 140);
  }
  if (Array.isArray(obj.metrics)) {
    result.metrics = obj.metrics
      .filter(
        (m): m is Record<string, unknown> =>
          Boolean(m) && typeof m === 'object' && !Array.isArray(m)
      )
      .slice(0, 8)
      .map((m) => ({
        label: clampString(m.label, 80),
        value: clampString(m.value, 80),
        ...(typeof m.sublabel === 'string'
          ? { sublabel: clampString(m.sublabel, 100) }
          : {}),
        ...(m.emphasis === 'positive' || m.emphasis === 'gold' || m.emphasis === 'neutral'
          ? { emphasis: m.emphasis }
          : {}),
      }));
  }
  return result;
}

function sanitizeAppointmentDraft(raw: unknown): AppointmentDraftSelection | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.enabled !== 'boolean') return null;
  if (typeof obj.dateIso !== 'string' || !DATE_ISO_PATTERN.test(obj.dateIso)) return null;
  if (typeof obj.slotId !== 'string' || !VALID_SLOT_IDS.has(obj.slotId)) return null;
  if (obj.meetingMode !== 'phone' && obj.meetingMode !== 'office') return null;
  return {
    enabled: obj.enabled,
    dateIso: obj.dateIso,
    slotId: obj.slotId,
    meetingMode: obj.meetingMode,
  };
}

export function hasDraftFieldContent(
  draft: Pick<
    StoredConsultationDraft,
    'fullName' | 'organization' | 'email' | 'phone' | 'requirements' | 'timeline' | 'attachedProjection'
  >
): boolean {
  return (
    draft.fullName.trim().length > 0 ||
    draft.organization.trim().length > 0 ||
    draft.email.trim().length > 0 ||
    draft.phone.trim().length > 0 ||
    draft.requirements.trim().length > 0 ||
    Boolean(draft.attachedProjection) ||
    draft.timeline !== DEFAULT_CONSULTATION_TIMELINE
  );
}

export function loadConsultationDraft(): StoredConsultationDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSULTATION_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (obj.version !== 1) return null;
    if (typeof obj.updatedAtIso !== 'string') return null;
    const updatedMs = Date.parse(obj.updatedAtIso);
    if (!Number.isFinite(updatedMs) || Date.now() - updatedMs > DRAFT_MAX_AGE_MS) {
      window.localStorage.removeItem(CONSULTATION_DRAFT_STORAGE_KEY);
      return null;
    }
    if (typeof obj.division !== 'string' || !VALID_DIVISIONS.has(obj.division)) {
      return null;
    }

    const timeline =
      typeof obj.timeline === 'string' && VALID_TIMELINES.has(obj.timeline)
        ? obj.timeline
        : DEFAULT_CONSULTATION_TIMELINE;

    const focusedStep: 1 | 2 | null =
      obj.focusedStep === 1 ? 1 : obj.focusedStep === 2 ? 2 : null;

    const draft: StoredConsultationDraft = {
      version: 1,
      updatedAtIso: obj.updatedAtIso,
      division: obj.division as StoredInquiryDivision,
      fullName: clampString(obj.fullName, 200),
      organization: clampString(obj.organization, 200),
      email: clampString(obj.email, 240),
      phone: clampString(obj.phone, 60),
      timeline,
      requirements: clampString(obj.requirements, 8000),
      focusedStep,
      attachedProjection: sanitizeRoiSnapshot(obj.attachedProjection),
      appointmentDraft: sanitizeAppointmentDraft(obj.appointmentDraft),
    };

    if (!hasDraftFieldContent(draft)) {
      return null;
    }

    return draft;
  } catch {
    return null;
  }
}

export function persistConsultationDraft(draft: StoredConsultationDraft): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(CONSULTATION_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    // Gracefully ignore storage quota or private-browsing failures
    return false;
  }
}

export function clearConsultationDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CONSULTATION_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function formatDraftSavedTime(iso: string, language: 'en' | 'hi' | 'ar'): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 15) {
    return language === 'hi' ? 'अभी-अभी' : language === 'ar' ? 'الآن' : 'just now';
  }
  if (diffSec < 60) {
    return language === 'hi'
      ? `${diffSec} सेकंड पहले`
      : language === 'ar'
        ? `منذ ${diffSec} ث`
        : `${diffSec}s ago`;
  }
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) {
    return language === 'hi'
      ? `${diffMin} मिनट पहले`
      : language === 'ar'
        ? `منذ ${diffMin} د`
        : `${diffMin}m ago`;
  }
  const locale = language === 'hi' ? 'hi-IN' : language === 'ar' ? 'ar-AE' : 'en-US';
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}
