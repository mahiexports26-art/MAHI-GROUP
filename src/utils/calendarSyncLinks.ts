import { BookedAppointmentSelection } from '../components/DivisionAppointmentCalendar';
import {
  DIRECTOR_CONTACT,
  DUBAI_OFFICE_CONTACT,
  OFFICE_LOCATION,
} from '../data/enterpriseData';

export interface ConsultationCalendarEventInput {
  referenceId: string;
  fullName: string;
  organization?: string;
  email: string;
  phone: string;
  division: string;
  divisionLabel: string;
  requirements?: string;
  itemRef?: string;
  estimatedScope?: string;
  appointment?: BookedAppointmentSelection;
}

export interface BuiltCalendarLinks {
  isScheduledSlot: boolean;
  title: string;
  summaryWindowLabel: string;
  durationMinutes: number;
  timezoneName: string;
  googleUrl: string;
  outlookPersonalUrl: string;
  outlookOfficeUrl: string;
  icsContent: string;
  icsFilename: string;
}

const DURATION_MINUTES = 30;

function formatCompactUtc(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const h = String(dt.getUTCHours()).padStart(2, '0');
  const min = String(dt.getUTCMinutes()).padStart(2, '0');
  const s = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function formatIsoUtc(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const h = String(dt.getUTCHours()).padStart(2, '0');
  const min = String(dt.getUTCMinutes()).padStart(2, '0');
  const s = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:${min}:${s}Z`;
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function getNextBusinessDayYmd(): { year: number; month: number; day: number; label: string } {
  const now = new Date();
  const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (candidate.getDay() === 0) {
    candidate.setDate(candidate.getDate() + 1);
  }
  const label = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(candidate);
  return {
    year: candidate.getFullYear(),
    month: candidate.getMonth() + 1,
    day: candidate.getDate(),
    label,
  };
}

function truncateBrief(text: string | undefined, maxLen = 360): string | null {
  if (!text) return null;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

export function buildConsultationCalendarLinks(
  input: ConsultationCalendarEventInput
): BuiltCalendarLinks {
  const {
    referenceId,
    fullName,
    organization,
    email,
    phone,
    division,
    divisionLabel,
    requirements,
    itemRef,
    estimatedScope,
    appointment,
  } = input;

  const isDubai = division === 'exports' || appointment?.utcOffsetHours === 4;
  const utcOffsetHours = appointment ? appointment.utcOffsetHours : isDubai ? 4 : 5.5;
  const timezoneName = isDubai ? 'Asia/Dubai' : 'Asia/Kolkata';
  const timezoneShort = appointment
    ? appointment.timezoneLabel
    : isDubai
      ? 'GST Dubai (UTC+4:00)'
      : 'IST (UTC+5:30)';

  let startUtcMs: number;
  let summaryWindowLabel: string;

  if (appointment) {
    const [year, month, day] = appointment.dateIso.split('-').map(Number);
    const totalOffsetMinutes = Math.round(utcOffsetHours * 60);
    startUtcMs =
      Date.UTC(year, month - 1, day, appointment.slotHour24, appointment.slotMinute, 0) -
      totalOffsetMinutes * 60 * 1000;
    summaryWindowLabel = `${appointment.dateLabel} · ${appointment.slotLabel} (${timezoneShort})`;
  } else {
    const nextBiz = getNextBusinessDayYmd();
    const totalOffsetMinutes = Math.round(utcOffsetHours * 60);
    // Default 10:30 AM local business time follow-up briefing window
    startUtcMs =
      Date.UTC(nextBiz.year, nextBiz.month - 1, nextBiz.day, 10, 30, 0) -
      totalOffsetMinutes * 60 * 1000;
    summaryWindowLabel = `${nextBiz.label} · 10:30 AM (${timezoneShort})`;
  }

  const endUtcMs = startUtcMs + DURATION_MINUTES * 60 * 1000;

  const leaderName = appointment
    ? appointment.leaderName
    : isDubai
      ? DUBAI_OFFICE_CONTACT.contactName
      : DIRECTOR_CONTACT.name;
  const leaderRole = appointment
    ? appointment.leaderRole
    : isDubai
      ? DUBAI_OFFICE_CONTACT.deskRole
      : DIRECTOR_CONTACT.role;
  const leaderEmail = appointment
    ? appointment.leaderEmail
    : isDubai
      ? DIRECTOR_CONTACT.exportsEmail
      : DIRECTOR_CONTACT.email;
  const leaderPhone = appointment
    ? appointment.leaderPhoneDisplay
    : isDubai
      ? DUBAI_OFFICE_CONTACT.phoneDisplay
      : DIRECTOR_CONTACT.phoneDisplay;

  const location = appointment
    ? appointment.meetingMode === 'office'
      ? appointment.officeLocationLabel
      : `Direct Phone Brief (${leaderPhone})`
    : isDubai
      ? `Phone / Office Follow-Up — ${DUBAI_OFFICE_CONTACT.company}, ${DUBAI_OFFICE_CONTACT.cityCountry} (${leaderPhone})`
      : `Phone / Office Follow-Up — ${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2} (${leaderPhone})`;

  const title = appointment
    ? `Mahi Group Consultation — ${divisionLabel} (${leaderName})`
    : `Mahi Group Follow-Up — ${divisionLabel} (${referenceId})`;

  const briefExcerpt = truncateBrief(requirements);
  const descLines = [
    `Reference ID: ${referenceId}`,
    `Division: ${divisionLabel}`,
    `Client: ${fullName}${organization ? ` (${organization})` : ''}`,
    `Client Contact: ${email} · ${phone}`,
    `Advisory Contact: ${leaderName} (${leaderRole})`,
    `Direct Desk Line: ${leaderPhone} · ${leaderEmail}`,
    ...(itemRef ? [`Selected Listing: ${itemRef}`] : []),
    ...(estimatedScope ? [`Indicative Scope: ${estimatedScope}`] : []),
    ...(briefExcerpt ? ['', `Inquiry Notes: ${briefExcerpt}`] : []),
    '',
    'Mahi Group · www.mahi-group.com',
  ];
  const description = descLines.join('\n');

  const compactStart = formatCompactUtc(startUtcMs);
  const compactEnd = formatCompactUtc(endUtcMs);
  const isoStart = formatIsoUtc(startUtcMs);
  const isoEnd = formatIsoUtc(endUtcMs);

  // Google Calendar Web Template URL
  const googleParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${compactStart}/${compactEnd}`,
    details: description,
    location,
    ctz: timezoneName,
    add: leaderEmail,
  });
  const googleUrl = `https://calendar.google.com/calendar/render?${googleParams.toString()}`;

  // Outlook Web Deeplink Compose (Personal outlook.live.com & Work/M365 outlook.office.com)
  const outlookParams = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: title,
    startdt: isoStart,
    enddt: isoEnd,
    body: description,
    location,
  });
  const outlookPersonalUrl = `https://outlook.live.com/calendar/0/deeplink/compose?${outlookParams.toString()}`;
  const outlookOfficeUrl = `https://outlook.office.com/calendar/0/deeplink/compose?${outlookParams.toString()}`;

  // Universal RFC 5545 .ics calendar payload (Apple Calendar, Outlook Desktop, etc.)
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mahi Group//Consultation Desk//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${referenceId}@mahi-group.com`,
    `DTSTAMP:${formatCompactUtc(Date.now())}`,
    `DTSTART:${compactStart}`,
    `DTEND:${compactEnd}`,
    `SUMMARY:${escapeIcsText(title)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `ORGANIZER;CN="${escapeIcsText(leaderName)}":mailto:${leaderEmail}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  return {
    isScheduledSlot: Boolean(appointment),
    title,
    summaryWindowLabel,
    durationMinutes: DURATION_MINUTES,
    timezoneName,
    googleUrl,
    outlookPersonalUrl,
    outlookOfficeUrl,
    icsContent,
    icsFilename: `Mahi-Group-${referenceId}.ics`,
  };
}
