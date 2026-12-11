import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Phone,
} from 'lucide-react';
import {
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DivisionId,
  OFFICE_LOCATION,
  DUBAI_OFFICE_CONTACT,
} from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';

export type InquiryDivisionKey = DivisionId | 'multi-division' | 'careers';
export type MeetingMode = 'phone' | 'office';

export interface TimeSlotDefinition {
  id: string;
  hour24: number;
  minute: number;
  label: string;
}

export interface BookedAppointmentSelection {
  enabled: boolean;
  leaderId: string;
  leaderName: string;
  leaderRole: string;
  leaderInitials: string;
  leaderEmail: string;
  leaderPhoneDisplay: string;
  dateIso: string; // YYYY-MM-DD
  dateLabel: string;
  slotId: string;
  slotHour24: number;
  slotMinute: number;
  slotLabel: string;
  timezoneLabel: string;
  utcOffsetHours: number;
  meetingMode: MeetingMode;
  officeLocationLabel: string;
}

const TIME_SLOTS: TimeSlotDefinition[] = [
  { id: '1000', hour24: 10, minute: 0, label: '10:00 AM' },
  { id: '1130', hour24: 11, minute: 30, label: '11:30 AM' },
  { id: '1400', hour24: 14, minute: 0, label: '02:00 PM' },
  { id: '1530', hour24: 15, minute: 30, label: '03:30 PM' },
  { id: '1700', hour24: 17, minute: 0, label: '05:00 PM' },
  { id: '1815', hour24: 18, minute: 15, label: '06:15 PM' },
];

function toDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNextBusinessDay(base: Date): Date {
  const candidate = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
  if (candidate.getDay() === 0) {
    candidate.setDate(candidate.getDate() + 1);
  }
  return candidate;
}

function getReservedSlotIds(division: InquiryDivisionKey, dateIso: string): Set<string> {
  const seedStr = `${division}:${dateIso}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const firstIdx = hash % TIME_SLOTS.length;
  const secondIdx = (hash + 3) % TIME_SLOTS.length;
  const set = new Set<string>([TIME_SLOTS[firstIdx].id]);
  if (hash % 2 === 0 && secondIdx !== firstIdx) {
    set.add(TIME_SLOTS[secondIdx].id);
  }
  return set;
}

function getLocaleForLanguage(language: Language): string {
  if (language === 'hi') return 'hi-IN';
  if (language === 'ar') return 'ar-AE';
  return 'en-US';
}

export function generateAppointmentIcs(params: {
  referenceId: string;
  fullName: string;
  email: string;
  divisionLabel: string;
  appointment: BookedAppointmentSelection;
}): string {
  const { referenceId, fullName, email, divisionLabel, appointment } = params;
  const [year, month, day] = appointment.dateIso.split('-').map(Number);

  // Convert local slot time to UTC using appointment utcOffsetHours (IST +5.5, GST +4)
  const totalOffsetMinutes = Math.round(appointment.utcOffsetHours * 60);
  const startUtcMs =
    Date.UTC(year, month - 1, day, appointment.slotHour24, appointment.slotMinute, 0) -
    totalOffsetMinutes * 60 * 1000;
  const endUtcMs = startUtcMs + 30 * 60 * 1000;

  const formatIcsUtc = (ms: number) => {
    const dt = new Date(ms);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dt.getUTCDate()).padStart(2, '0');
    const h = String(dt.getUTCHours()).padStart(2, '0');
    const min = String(dt.getUTCMinutes()).padStart(2, '0');
    const s = String(dt.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${d}T${h}${min}${s}Z`;
  };

  const escapeText = (val: string) =>
    val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const locationStr =
    appointment.meetingMode === 'office'
      ? appointment.officeLocationLabel
      : `Direct Phone Brief (${appointment.leaderPhoneDisplay})`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mahi Group//Consultation Desk//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${referenceId}@mahi-group.com`,
    `DTSTAMP:${formatIcsUtc(Date.now())}`,
    `DTSTART:${formatIcsUtc(startUtcMs)}`,
    `DTEND:${formatIcsUtc(endUtcMs)}`,
    `SUMMARY:${escapeText(`Mahi Group Consultation — ${divisionLabel} (${appointment.leaderName})`)}`,
    `DESCRIPTION:${escapeText(
      `Reference: ${referenceId}\nClient: ${fullName} (${email})\nDivision Head: ${appointment.leaderName} (${appointment.leaderRole})\nDirect Contact: ${appointment.leaderPhoneDisplay}`
    )}`,
    `LOCATION:${escapeText(locationStr)}`,
    `ORGANIZER;CN="${escapeText(appointment.leaderName)}":mailto:${appointment.leaderEmail}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

interface DivisionAppointmentCalendarProps {
  division: InquiryDivisionKey;
  onChange: (selection: BookedAppointmentSelection) => void;
  initialDraft?: {
    enabled: boolean;
    dateIso: string;
    slotId: string;
    meetingMode: MeetingMode;
  } | null;
}

export function DivisionAppointmentCalendar({
  division,
  onChange,
  initialDraft,
}: DivisionAppointmentCalendarProps) {
  const { language, t } = useLanguage();
  const locale = getLocaleForLanguage(language);
  const calCopy = t.consultation.calendar;

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const maxDate = useMemo(() => {
    return new Date(today.getFullYear(), today.getMonth() + 2, today.getDate());
  }, [today]);

  const initialDate = useMemo(() => {
    if (initialDraft?.dateIso) {
      const [y, m, d] = initialDraft.dateIso.split('-').map(Number);
      const parsed = new Date(y, m - 1, d);
      if (
        Number.isFinite(parsed.getTime()) &&
        parsed >= today &&
        parsed <= maxDate &&
        parsed.getDay() !== 0
      ) {
        return parsed;
      }
    }
    return getNextBusinessDay(today);
  }, [initialDraft?.dateIso, maxDate, today]);

  const [enabled, setEnabled] = useState(() =>
    typeof initialDraft?.enabled === 'boolean' ? initialDraft.enabled : true
  );
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [selectedDateIso, setSelectedDateIso] = useState(() => toDateIso(initialDate));
  const [selectedSlotId, setSelectedSlotId] = useState<string>(() =>
    initialDraft?.slotId && TIME_SLOTS.some((s) => s.id === initialDraft.slotId)
      ? initialDraft.slotId
      : '1000'
  );
  const [meetingMode, setMeetingMode] = useState<MeetingMode>(() =>
    initialDraft?.meetingMode === 'office' ? 'office' : 'phone'
  );

  // Resolve the assigned Division Head based on the active inquiry division
  const assignedHead = useMemo(() => {
    if (division === 'multi-division') {
      return {
        id: 'mohammed-imran',
        initials: 'MI',
        name: DIRECTOR_CONTACT.name,
        role: DIRECTOR_CONTACT.role,
        email: DIRECTOR_CONTACT.email,
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        timezoneLabel: 'IST (UTC+5:30)',
        utcOffsetHours: 5.5,
        officeLocationLabel: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
      };
    }

    const mappedDivision: DivisionId = division === 'careers' ? 'manpower' : division;
    const leader =
      DEPARTMENT_LEADERS.find((item) => item.division === mappedDivision) ??
      DEPARTMENT_LEADERS[0];
    const localized = t.departmentLeadership.items[leader.id];
    const isDubai = leader.division === 'exports';

    return {
      id: leader.id,
      initials: leader.initials,
      name: localized?.name ?? leader.name,
      role:
        division === 'careers'
          ? `${localized?.role ?? leader.role} · Talent Desk`
          : localized?.role ?? leader.role,
      email: isDubai
        ? DIRECTOR_CONTACT.exportsEmail
        : division === 'careers'
          ? 'info@mahi-group.com'
          : DIRECTOR_CONTACT.email,
      phoneDisplay: leader.phoneDisplay ?? DIRECTOR_CONTACT.phoneDisplay,
      timezoneLabel: isDubai ? 'GST Dubai (UTC+4:00)' : 'IST (UTC+5:30)',
      utcOffsetHours: isDubai ? 4 : 5.5,
      officeLocationLabel: isDubai
        ? `${DUBAI_OFFICE_CONTACT.company}, ${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.cityCountry}`
        : `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
    };
  }, [division, t]);

  const reservedSlots = useMemo(
    () => getReservedSlotIds(division, selectedDateIso),
    [division, selectedDateIso]
  );

  // Ensure selectedSlotId is always an available (non-reserved) slot when switching division or date
  useEffect(() => {
    if (reservedSlots.has(selectedSlotId)) {
      const firstAvailable = TIME_SLOTS.find((slot) => !reservedSlots.has(slot.id));
      if (firstAvailable) {
        setSelectedSlotId(firstAvailable.id);
      }
    }
  }, [reservedSlots, selectedSlotId]);

  const selectedDateLabel = useMemo(() => {
    const [y, m, d] = selectedDateIso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dt);
  }, [selectedDateIso, locale]);

  const activeSlot = useMemo(
    () => TIME_SLOTS.find((s) => s.id === selectedSlotId) ?? TIME_SLOTS[0],
    [selectedSlotId]
  );

  const isSlotBookingDisabled =
    assignedHead.id === 'noor-ur-rahaman' ||
    assignedHead.id === 'chetan-kumar' ||
    division === 'manpower' ||
    division === 'real-estate' ||
    division === 'careers';
  const effectiveEnabled = isSlotBookingDisabled ? false : enabled;

  useEffect(() => {
    onChange({
      enabled: effectiveEnabled,
      leaderId: assignedHead.id,
      leaderName: assignedHead.name,
      leaderRole: assignedHead.role,
      leaderInitials: assignedHead.initials,
      leaderEmail: assignedHead.email,
      leaderPhoneDisplay: assignedHead.phoneDisplay,
      dateIso: selectedDateIso,
      dateLabel: selectedDateLabel,
      slotId: activeSlot.id,
      slotHour24: activeSlot.hour24,
      slotMinute: activeSlot.minute,
      slotLabel: activeSlot.label,
      timezoneLabel: assignedHead.timezoneLabel,
      utcOffsetHours: assignedHead.utcOffsetHours,
      meetingMode,
      officeLocationLabel: assignedHead.officeLocationLabel,
    });
  }, [
    effectiveEnabled,
    assignedHead,
    selectedDateIso,
    selectedDateLabel,
    activeSlot,
    meetingMode,
    onChange,
  ]);

  // Month grid generation (Monday-first 7-column calendar)
  const monthGrid = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const leadingEmpty = (firstOfMonth.getDay() + 6) % 7;

    const cells: {
      key: string;
      dayNum: number | null;
      dateIso?: string;
      disabled?: boolean;
      isSunday?: boolean;
      isToday?: boolean;
    }[] = [];

    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push({ key: `empty-${i}`, dayNum: null });
    }

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
      const cellDate = new Date(year, month, dayNum);
      const iso = toDateIso(cellDate);
      const isSunday = cellDate.getDay() === 0;
      const isPast = cellDate < today;
      const isTooFar = cellDate > maxDate;
      const isToday = iso === toDateIso(today);

      cells.push({
        key: iso,
        dayNum,
        dateIso: iso,
        disabled: isSunday || isPast || isTooFar,
        isSunday,
        isToday,
      });
    }

    return cells;
  }, [viewMonth, today, maxDate]);

  const weekdayHeaders = useMemo(() => {
    // 2026-11-30 is a Monday
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(2026, 10, 30 + i);
      return new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(dt);
    });
  }, [locale]);

  const monthTitle = useMemo(() => {
    return new Intl.DateTimeFormat(locale, {
      month: 'long',
      year: 'numeric',
    }).format(viewMonth);
  }, [locale, viewMonth]);

  const canGoPrevMonth =
    viewMonth.getFullYear() > today.getFullYear() ||
    (viewMonth.getFullYear() === today.getFullYear() && viewMonth.getMonth() > today.getMonth());

  const canGoNextMonth =
    viewMonth.getFullYear() < maxDate.getFullYear() ||
    (viewMonth.getFullYear() === maxDate.getFullYear() &&
      viewMonth.getMonth() < maxDate.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    if (!canGoNextMonth) return;
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const modeOptions: { id: MeetingMode; label: string; icon: typeof Phone }[] = [
    { id: 'phone', label: calCopy.modes.phone, icon: Phone },
    { id: 'office', label: calCopy.modes.office, icon: Building2 },
  ];

  if (isSlotBookingDisabled) {
    return null;
  }

  return (
    <div className="bg-white border border-[#D9D8D0] rounded-lg p-4 sm:p-5 space-y-4">
      {/* Widget Header & Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EBEAE4]">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/35 flex items-center justify-center text-[#9A5B13] shrink-0">
            <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs font-semibold text-[#121417]">{calCopy.sectionTitle}</div>
            <div className="text-[11px] text-[#525866] font-mono">
              {assignedHead.timezoneLabel}
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-4 h-4 accent-[#9A5B13] rounded cursor-pointer"
          />
          <span className="text-xs font-semibold text-[#121417]">
            {calCopy.includeSlotLabel}
          </span>
        </label>
      </div>

      {/* Assigned Division Head Dynamic Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-[#F7F7F4] border border-[#E3E2DC]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/40 flex items-center justify-center font-display text-xs font-bold text-[#9A5B13] shrink-0">
            {assignedHead.initials}
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#9A5B13]">
              {calCopy.assignedLeadLabel}
            </div>
            <div className="text-xs font-bold text-[#121417] truncate">
              {assignedHead.name}
            </div>
            <div className="text-[11px] text-[#525866] truncate">{assignedHead.role}</div>
          </div>
        </div>

        <div className="text-end font-mono text-[11px] text-[#121417] tabular-nums shrink-0">
          {assignedHead.phoneDisplay}
        </div>
      </div>

      {enabled ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            {/* Left: Interactive Business Date Calendar (6 cols) */}
            <div className="md:col-span-6 border border-[#E3E2DC] rounded-md p-3 bg-[#FCFBF8]">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-semibold text-[#121417]">
                  {monthTitle}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    disabled={!canGoPrevMonth}
                    aria-label={calCopy.prevMonthAria}
                    className="p-1 rounded border border-[#E3E2DC] bg-white text-[#121417] hover:border-[#9A5B13] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    disabled={!canGoNextMonth}
                    aria-label={calCopy.nextMonthAria}
                    className="p-1 rounded border border-[#E3E2DC] bg-white text-[#121417] hover:border-[#9A5B13] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {weekdayHeaders.map((day, idx) => (
                  <div
                    key={`${day}-${idx}`}
                    className="text-[10px] font-mono font-medium text-[#525866] py-1"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {monthGrid.map((cell) => {
                  if (cell.dayNum === null || !cell.dateIso) {
                    return <div key={cell.key} className="h-8" />;
                  }

                  const isSelected = cell.dateIso === selectedDateIso;

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={cell.disabled}
                      onClick={() => setSelectedDateIso(cell.dateIso!)}
                      aria-pressed={isSelected}
                      className={`h-8 rounded text-xs font-mono tabular-nums transition-all cursor-pointer flex items-center justify-center ${
                        isSelected
                          ? 'bg-[#121417] text-white font-bold shadow-xs ring-1 ring-[#9A5B13]'
                          : cell.disabled
                            ? 'text-[#B5B9C2] cursor-not-allowed line-through opacity-50'
                            : cell.isToday
                              ? 'bg-[#FAF7F0] text-[#9A5B13] border border-[#9A5B13]/40 font-semibold hover:border-[#9A5B13]'
                              : 'bg-white text-[#121417] border border-transparent hover:border-[#9A5B13]/60 hover:bg-[#FAF7F0]'
                      }`}
                    >
                      {cell.dayNum}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 text-[10px] text-[#525866]">{calCopy.selectDateLabel}</div>
            </div>

            {/* Right: Time Slots & Meeting Mode (6 cols) */}
            <div className="md:col-span-6 space-y-3.5">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#121417]">
                    <Clock className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
                    <span>{calCopy.selectTimeLabel}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const isReserved = reservedSlots.has(slot.id);
                    const isSelected = slot.id === selectedSlotId && !isReserved;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={isReserved}
                        onClick={() => setSelectedSlotId(slot.id)}
                        aria-pressed={isSelected}
                        className={`px-2.5 py-2 rounded-md border text-xs font-mono tabular-nums transition-colors flex items-center justify-between gap-1 ${
                          isReserved
                            ? 'bg-[#F7F7F4] border-[#EBEAE4] text-[#9CA3AF] cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#121417] text-white border-[#121417] font-semibold cursor-pointer'
                              : 'bg-white text-[#121417] border-[#D9D8D0] hover:border-[#9A5B13] cursor-pointer'
                        }`}
                      >
                        <span>{slot.label}</span>
                        {isReserved && (
                          <span className="text-[9px] uppercase tracking-wider text-[#9CA3AF]">
                            {calCopy.bookedTag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-[#121417] mb-2">
                  {calCopy.meetingModeLabel}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {modeOptions.map((mode) => {
                    const ModeIcon = mode.icon;
                    const active = meetingMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setMeetingMode(mode.id)}
                        aria-pressed={active}
                        className={`px-2 py-2 rounded-md border text-[11px] font-medium transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer ${
                          active
                            ? 'bg-[#FAF7F0] border-[#9A5B13] text-[#121417] font-semibold'
                            : 'bg-white border-[#D9D8D0] text-[#525866] hover:border-[#9A5B13] hover:text-[#121417]'
                        }`}
                      >
                        <ModeIcon className="w-3.5 h-3.5 text-[#9A5B13]" aria-hidden="true" />
                        <span className="truncate max-w-full">{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Live Selected Appointment Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-md bg-[#FAF7F0] border border-[#9A5B13]/35 text-xs">
            <span className="font-medium text-[#9A5B13]">
              {calCopy.selectedSummaryPrefix}{' '}
              <strong className="text-[#121417] font-semibold">
                {selectedDateLabel} · {activeSlot.label}
              </strong>{' '}
              <span className="font-mono text-[11px] text-[#525866]">
                ({assignedHead.timezoneLabel})
              </span>
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#121417]">
              {calCopy.modes[meetingMode]} · {assignedHead.name}
            </span>
          </div>
        </>
      ) : (
        <p className="text-xs text-[#525866]">{calCopy.skipNote}</p>
      )}
    </div>
  );
}
