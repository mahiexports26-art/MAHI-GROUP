import { useEffect, useState } from 'react';
import { Clock, Pause, Play } from 'lucide-react';
import { Language, useLanguage } from '../i18n/LanguageContext';

type HubId =
  | 'bangalore'
  | 'dubai'
  | 'london'
  | 'riyadh'
  | 'singapore'
  | 'newyork'
  | 'frankfurt'
  | 'sydney';

interface HubTimeZoneConfig {
  id: HubId;
  timeZone: string;
  zoneAbbr: string;
  offsetLabel: string;
  openHour: number;
  closeHour: number;
  localizedLabel?: Record<Language, { city: string; role: string }>;
}

const HUB_TIMEZONES: HubTimeZoneConfig[] = [
  {
    id: 'bangalore',
    timeZone: 'Asia/Kolkata',
    zoneAbbr: 'IST',
    offsetLabel: 'UTC+5:30',
    openHour: 9.5,
    closeHour: 19,
  },
  {
    id: 'dubai',
    timeZone: 'Asia/Dubai',
    zoneAbbr: 'GST',
    offsetLabel: 'UTC+4:00',
    openHour: 9,
    closeHour: 19,
  },
  {
    id: 'london',
    timeZone: 'Europe/London',
    zoneAbbr: 'GMT',
    offsetLabel: 'UTC+0:00',
    openHour: 8.5,
    closeHour: 18,
  },
  {
    id: 'riyadh',
    timeZone: 'Asia/Riyadh',
    zoneAbbr: 'AST',
    offsetLabel: 'UTC+3:00',
    openHour: 9,
    closeHour: 18,
    localizedLabel: {
      en: { city: 'Riyadh', role: 'GCC Trade Desk' },
      hi: { city: 'रियाद', role: 'जीसीसी ट्रेड डेस्क' },
      ar: { city: 'الرياض', role: 'مكتب تجارة الخليج' },
    },
  },
  {
    id: 'singapore',
    timeZone: 'Asia/Singapore',
    zoneAbbr: 'SGT',
    offsetLabel: 'UTC+8:00',
    openHour: 9,
    closeHour: 18.5,
    localizedLabel: {
      en: { city: 'Singapore', role: 'APAC Maritime' },
      hi: { city: 'सिंगापुर', role: 'एशिया-प्रशांत डेस्क' },
      ar: { city: 'سنغافورة', role: 'مكتب آسيا والمحيط' },
    },
  },
  {
    id: 'frankfurt',
    timeZone: 'Europe/Berlin',
    zoneAbbr: 'CET',
    offsetLabel: 'UTC+1:00',
    openHour: 9,
    closeHour: 18,
    localizedLabel: {
      en: { city: 'Frankfurt', role: 'EU Advisory' },
      hi: { city: 'फ्रैंकफर्ट', role: 'यूरोप सलाहकार' },
      ar: { city: 'فرانكفورت', role: 'الاستشارات الأوروبية' },
    },
  },
  {
    id: 'newyork',
    timeZone: 'America/New_York',
    zoneAbbr: 'EST',
    offsetLabel: 'UTC-5:00',
    openHour: 9,
    closeHour: 18,
    localizedLabel: {
      en: { city: 'New York', role: 'Americas Desk' },
      hi: { city: 'न्यूयॉर्क', role: 'अमेरिका डेस्क' },
      ar: { city: 'نيويورك', role: 'مكتب الأمريكيتين' },
    },
  },
  {
    id: 'sydney',
    timeZone: 'Australia/Sydney',
    zoneAbbr: 'AEDT',
    offsetLabel: 'UTC+11:00',
    openHour: 9,
    closeHour: 17.5,
    localizedLabel: {
      en: { city: 'Sydney', role: 'Oceania Corridor' },
      hi: { city: 'सिडनी', role: 'ओशिनिया कॉरिडोर' },
      ar: { city: 'سيدني', role: 'ممر أوقيانوسيا' },
    },
  },
];

function getLocaleForLang(language: Language): string {
  if (language === 'hi') return 'hi-IN';
  if (language === 'ar') return 'ar-AE';
  return 'en-GB';
}

function getHubSnapshot(now: Date, hub: HubTimeZoneConfig, locale: string) {
  const timeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: hub.timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hh = timeParts.find((p) => p.type === 'hour')?.value ?? '00';
  const mm = timeParts.find((p) => p.type === 'minute')?.value ?? '00';
  const ss = timeParts.find((p) => p.type === 'second')?.value ?? '00';
  const secondNum = Number(ss) || 0;

  const dateFormatted = new Intl.DateTimeFormat(locale, {
    timeZone: hub.timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);

  // Determine whether local office hours (Mon–Sat) are currently active
  const localParts = new Intl.DateTimeFormat('en-US', {
    timeZone: hub.timeZone,
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const weekdayStr = localParts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hourNum = Number(localParts.find((p) => p.type === 'hour')?.value ?? '0');
  const minNum = Number(localParts.find((p) => p.type === 'minute')?.value ?? '0');
  const decimalHour = hourNum + minNum / 60;
  const isBusinessDay = weekdayStr !== 'Sun';
  const isOpen = isBusinessDay && decimalHour >= hub.openHour && decimalHour < hub.closeHour;

  return { hh, mm, ss, secondNum, dateFormatted, isOpen };
}

export function GlobalTimeZonesWidget() {
  const { language, t } = useLanguage();
  const [now, setNow] = useState<Date>(() => new Date());
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const locale = getLocaleForLang(language);
  const pauseLabel =
    language === 'hi'
      ? paused
        ? 'चलाएं'
        : 'रोकें'
      : language === 'ar'
        ? paused
          ? 'تشغيل'
          : 'إيقاف مؤقت'
        : paused
          ? 'Resume'
          : 'Pause';

  const getHubCopy = (hub: HubTimeZoneConfig) => {
    if (hub.id === 'bangalore' || hub.id === 'dubai' || hub.id === 'london') {
      return t.footer.timeZones.hubs[hub.id];
    }
    return hub.localizedLabel?.[language] ?? { city: hub.id, role: hub.zoneAbbr };
  };

  const renderHubCard = (hub: HubTimeZoneConfig, duplicateKey: string, isClone: boolean) => {
    const snapshot = getHubSnapshot(now, hub, locale);
    const hubCopy = getHubCopy(hub);
    const secondProgressPct = Math.max(2, ((snapshot.secondNum + 1) / 60) * 100);
    const colonDim = snapshot.secondNum % 2 === 1;

    return (
      <div
        key={`${duplicateKey}-${hub.id}`}
        aria-hidden={isClone || undefined}
        className="relative overflow-hidden bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35] hover:border-[#9A5B13]/60 dark:hover:border-[#D69E56]/60 rounded-lg px-4 py-2.5 flex items-center justify-between gap-4 min-w-[238px] sm:min-w-[254px] shrink-0 transition-colors shadow-2xs"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
            <span>{hubCopy.city}</span>
            <span className="font-mono text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2B766]">
              {hub.zoneAbbr}
            </span>
          </div>
          <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9] truncate mt-0.5">
            {hubCopy.role} · {snapshot.dateFormatted}
          </div>
        </div>

        <div className="text-end shrink-0">
          <div
            dir="ltr"
            className="font-mono text-sm sm:text-base font-bold text-[#121417] dark:text-[#F7F7F4] tabular-nums tracking-tight leading-tight inline-flex items-baseline"
          >
            <span>{snapshot.hh}</span>
            <span
              className={`transition-opacity duration-200 ${
                colonDim ? 'opacity-35' : 'opacity-100'
              }`}
            >
              :
            </span>
            <span>{snapshot.mm}</span>
            <span
              className={`transition-opacity duration-200 ${
                colonDim ? 'opacity-35' : 'opacity-100'
              }`}
            >
              :
            </span>
            <span className="text-[#9A5B13] dark:text-[#F2B766] text-xs sm:text-sm">
              {snapshot.ss}
            </span>
          </div>
          <div
            className={`text-[10px] font-medium mt-0.5 ${
              snapshot.isOpen
                ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            {snapshot.isOpen ? t.footer.timeZones.openLabel : hub.offsetLabel}
          </div>
        </div>

        {/* Subtle bottom live-second sweep bar */}
        <span
          aria-hidden="true"
          className="absolute bottom-0 inset-x-0 h-[2px] bg-[#EBEAE4] dark:bg-[#23272E]"
        >
          <span
            className="block h-full bg-[#9A5B13]/75 dark:bg-[#D69E56]/80 transition-[width] duration-700 ease-linear"
            style={{ width: `${secondProgressPct}%` }}
          />
        </span>
      </div>
    );
  };

  return (
    <div className="py-6 border-b border-[#E3E2DC] dark:border-[#2A2E35] space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Clock
            className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
              {t.footer.timeZones.title}
            </div>
            <p className="text-xs text-[#525866] dark:text-[#A8AFB9] mt-0.5">
              {t.footer.timeZones.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-pressed={paused}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-md border border-[#D9D8D0] dark:border-[#2E343D] bg-white dark:bg-[#16191D] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        >
          {paused ? (
            <Play className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
          ) : (
            <Pause className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
          )}
          <span>{pauseLabel}</span>
        </button>
      </div>

      {/* Continuously scrolling seamless marquee of live ticking global hubs */}
      <div
        role="region"
        aria-label={t.footer.timeZones.title}
        dir="ltr"
        className="group relative overflow-hidden -mx-1 px-1 py-0.5 [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]"
      >
        <div
          className={`flex w-max animate-global-timing-marquee group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] ${
            paused ? '[animation-play-state:paused]' : ''
          }`}
        >
          <div className="flex items-stretch gap-3 pr-3 shrink-0">
            {HUB_TIMEZONES.map((hub) => renderHubCard(hub, 'primary', false))}
          </div>
          <div className="flex items-stretch gap-3 pr-3 shrink-0" aria-hidden="true">
            {HUB_TIMEZONES.map((hub) => renderHubCard(hub, 'clone', true))}
          </div>
        </div>
      </div>
    </div>
  );
}
