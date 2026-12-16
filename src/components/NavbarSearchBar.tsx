import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Car,
  Layers,
  Mail,
  MapPin,
  Mic,
  MicOff,
  Package,
  Phone,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCurrency } from '../currency/CurrencyContext';
import { highlightSearchTerms } from './CatalogSearchBar';
import {
  CATALOG_ITEMS,
  CatalogItem,
  DEPARTMENT_LEADERS,
  DIRECTOR_CONTACT,
  DIVISIONS,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  MANAGING_DIRECTOR_PROFILE,
  OFFICE_LOCATION,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
  TEAM_MEMBERS,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import { CAREER_OPENINGS } from './CareersSection';

type SearchCategory = 'all' | 'divisions' | 'catalog' | 'leadership' | 'careers' | 'contacts';

interface SearchEntry {
  id: string;
  category: Exclude<SearchCategory, 'all'>;
  title: string;
  subtitle: string;
  meta: string;
  keywords: string;
  divisionId?: DivisionId;
  targetSectionId?: string;
  initials?: string;
  catalogItem?: CatalogItem;
  estimateDisplay?: string;
  jobTitle?: string;
  phoneHref?: string;
  phoneDisplay?: string;
  email?: string;
}

interface SpeechRecAlt {
  transcript: string;
}
interface SpeechRecResult {
  isFinal: boolean;
  [index: number]: SpeechRecAlt;
}
interface SpeechRecResultList {
  length: number;
  [index: number]: SpeechRecResult;
}
interface SpeechRecEvent extends Event {
  results: SpeechRecResultList;
}
interface SpeechRecErrorEvent extends Event {
  error: string;
}
interface SpeechRecInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onerror: ((e: SpeechRecErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
interface SpeechRecWindow extends Window {
  SpeechRecognition?: new () => SpeechRecInstance;
  webkitSpeechRecognition?: new () => SpeechRecInstance;
}

const VOICE_SEARCH_COPY = {
  en: {
    startAria: 'Voice search — speak catalog item or division',
    stopAria: 'Stop voice search listening',
    listening: 'Listening… speak a car, property, division, or keyword',
    unsupported: 'Voice input is not supported in this browser. Type your search or pick a suggestion below.',
    denied: 'Microphone permission denied. Please allow mic access in your browser settings.',
    noSpeech: 'No speech detected. Tap the microphone to try again.',
    heardPrefix: 'Voice query:',
    samples: ['Maybach', 'Devanahalli plots', 'Real Estate', 'Range Rover', 'Fresh vegetables'],
  },
  hi: {
    startAria: 'वॉइस सर्च — कैटलॉग आइटम या डिवीजन बोलें',
    stopAria: 'वॉइस सर्च बंद करें',
    listening: 'सुन रहे हैं… कार, प्रॉपर्टी, डिवीजन या कीवर्ड बोलें',
    unsupported: 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया टाइप करें या सुझाव चुनें।',
    denied: 'माइक्रोफ़ोन की अनुमति अस्वीकृत है। ब्राउज़र सेटिंग्स में अनुमति दें।',
    noSpeech: 'कोई आवाज़ नहीं मिली। फिर से प्रयास करने के लिए माइक दबाएँ।',
    heardPrefix: 'वॉइस खोज:',
    samples: ['Maybach', 'Devanahalli plots', 'Real Estate', 'Range Rover', 'Fresh vegetables'],
  },
  ar: {
    startAria: 'البحث الصوتي — انطق اسم عنصر أو قسم',
    stopAria: 'إيقاف البحث الصوتي',
    listening: 'جارٍ الاستماع… انطق سيارة أو عقار أو قسم أو كلمة مفتاحية',
    unsupported: 'البحث الصوتي غير مدعوم في هذا المتصفح. اكتب للبحث أو اختر اقتراحاً.',
    denied: 'تم رفض إذن الميكروفون. يرجى السماح بالوصول من إعدادات المتصفح.',
    noSpeech: 'لم يتم التقاط صوت. اضغط الميكروفون للمحاولة مرة أخرى.',
    heardPrefix: 'بحث صوتي:',
    samples: ['Maybach', 'Devanahalli plots', 'Real Estate', 'Range Rover', 'Fresh vegetables'],
  },
} as const;

interface NavbarSearchBarProps {
  onSelectDivision: (division: DivisionId) => void;
  onSelectDivisionCatalog: (division: DivisionId) => void;
  onSelectLeadership?: (sectionId: string) => void;
  onInspectCatalogItem?: (item: CatalogItem) => void;
  onInquireCatalogItem?: (item: CatalogItem) => void;
  onGoToCareers: () => void;
  onApplyForJob: (jobTitle?: string) => void;
  onGoToContact: () => void;
  openSignal?: number;
  externalVoiceQuery?: { text: string; seq: number } | null;
}

export function NavbarSearchBar({
  onSelectDivision,
  onSelectDivisionCatalog,
  onSelectLeadership,
  onInspectCatalogItem,
  onInquireCatalogItem,
  onGoToCareers,
  onApplyForJob,
  onGoToContact,
  openSignal = 0,
  externalVoiceQuery = null,
}: NavbarSearchBarProps) {
  const { t, language } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const voiceCopy = VOICE_SEARCH_COPY[language] ?? VOICE_SEARCH_COPY.en;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchCategory>('all');
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [voiceFeedbackTone, setVoiceFeedbackTone] = useState<'active' | 'warn' | 'done'>('active');

  const inlineInputRef = useRef<HTMLInputElement | null>(null);
  const modalInputRef = useRef<HTMLInputElement | null>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const speechRecRef = useRef<SpeechRecInstance | null>(null);

  const listboxId = 'navbar-global-search-listbox';

  const allEntries = useMemo<SearchEntry[]>(() => {
    const divisionEntries: SearchEntry[] = DIVISIONS.map((div) => {
      const localized = t.divisions.items[div.id];
      return {
        id: `div-${div.id}`,
        category: 'divisions',
        title: localized.name,
        subtitle: localized.headline,
        meta: `${div.index} · ${localized.coverage}`,
        keywords: `${div.id} ${div.name} ${div.shortName} ${div.headline} ${div.summary} ${div.capabilities.join(' ')} ${localized.name} ${localized.headline} ${localized.summary} ${localized.capabilities.join(' ')} service division`.toLowerCase(),
        divisionId: div.id,
      };
    });

    const catalogEntries: SearchEntry[] = CATALOG_ITEMS.map((item) => {
      const specsText = item.specs.map((s) => `${s.label} ${s.value}`).join(' ');
      const estimateDisplay = item.estimateRangeInr
        ? formatEstimateRange(item.estimateRangeInr, currency)
        : undefined;
      return {
        id: `cat-${item.id}`,
        category: 'catalog',
        title: item.title,
        subtitle: `${item.referenceCode} · ${item.subtitle}`,
        meta: `${item.locationOrScope} · ${item.priceOrRate}`,
        keywords: `${item.referenceCode} ${item.title} ${item.subtitle} ${item.division} ${item.divisionLabel} ${item.locationOrScope} ${item.priceOrRate} ${item.availability} ${specsText} ${item.highlights.join(' ')} catalog listing`.toLowerCase(),
        divisionId: item.division,
        catalogItem: item,
        estimateDisplay,
      };
    });

    const leadershipEntries: SearchEntry[] = [
      {
        id: 'leader-managing-director',
        category: 'leadership',
        title: MANAGING_DIRECTOR_PROFILE.name,
        subtitle: `${t.leadership.title} · ${MANAGING_DIRECTOR_PROFILE.headquarters}`,
        meta: t.leadership.headline,
        initials: 'MI',
        targetSectionId: 'leadership',
        phoneHref: DIRECTOR_CONTACT.phoneHref,
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        email: DIRECTOR_CONTACT.exportsEmail,
        keywords: `${MANAGING_DIRECTOR_PROFILE.name} ${MANAGING_DIRECTOR_PROFILE.title} ${t.leadership.title} ${t.leadership.headline} ${MANAGING_DIRECTOR_PROFILE.headquarters} ${DIRECTOR_CONTACT.phoneDisplay} ${DIRECTOR_CONTACT.email} ${DIRECTOR_CONTACT.exportsEmail} leadership profile director founder letter`.toLowerCase(),
      },
      ...DEPARTMENT_LEADERS.map((leader) => {
        const localized = t.departmentLeadership.items[leader.id];
        const name = localized?.name ?? leader.name;
        const role = localized?.role ?? leader.role;
        const department = localized?.department ?? leader.department;
        const location = localized?.location ?? leader.location;
        const competencies = localized?.competencies ?? leader.competencies;
        const milestones = localized?.careerMilestones ?? leader.careerMilestones;
        const background = localized?.detailedBackground ?? leader.detailedBackground;
        const jurisdiction = localized?.jurisdictionBadge ?? leader.jurisdictionBadge;
        const languages = localized?.languagesSpoken ?? leader.languagesSpoken;

        return {
          id: `leader-${leader.id}`,
          category: 'leadership' as const,
          title: name,
          subtitle: `${role} · ${department}`,
          meta: `${leader.experience} · ${location} · ${competencies.slice(0, 2).join(' · ')}`,
          initials: leader.initials,
          divisionId: leader.division,
          targetSectionId: 'department-leadership',
          phoneHref: leader.phoneHref,
          phoneDisplay: leader.phoneDisplay,
          email: leader.email,
          keywords: `${leader.id} ${leader.name} ${name} ${leader.role} ${role} ${leader.department} ${department} ${leader.location} ${location} ${competencies.join(' ')} ${milestones.join(' ')} ${background} ${jurisdiction} ${languages} ${leader.phoneDisplay ?? ''} ${leader.email} leadership profile division head`.toLowerCase(),
        };
      }),
      ...TEAM_MEMBERS.filter(
        (member) => !DEPARTMENT_LEADERS.some((dl) => dl.id === member.id)
      ).map((member) => {
        const localized = t.teamDirectory.items[member.id];
        const name = localized?.name ?? member.name;
        const role = localized?.role ?? member.role;
        const department = localized?.department ?? member.department;
        const tier = localized?.tier ?? member.tier;
        const location = localized?.location ?? member.location;
        const scopeSummary = localized?.scopeSummary ?? member.scopeSummary;

        return {
          id: `leader-team-${member.id}`,
          category: 'leadership' as const,
          title: name,
          subtitle: `${role} · ${department}`,
          meta: `${tier} · ${location}`,
          initials: member.initials,
          divisionId: member.division,
          targetSectionId: 'team-directory',
          phoneHref: member.phoneHref,
          phoneDisplay: member.phoneDisplay,
          email: member.email,
          keywords: `${member.id} ${member.name} ${name} ${member.role} ${role} ${member.department} ${department} ${tier} ${location} ${scopeSummary} ${member.phoneDisplay ?? ''} ${member.email} leadership profile team directory`.toLowerCase(),
        };
      }),
    ];

    const careerEntries: SearchEntry[] = CAREER_OPENINGS.map((job) => ({
      id: `job-${job.id}`,
      category: 'careers',
      title: job.title,
      subtitle: `${job.divisionLabel} · ${job.location}`,
      meta: `${job.code} · ${job.experience}`,
      keywords: `${job.code} ${job.title} ${job.division} ${job.divisionLabel} ${job.location} ${job.type} ${job.experience} ${job.summary} ${job.highlights.join(' ')} careers jobs role apply hiring`.toLowerCase(),
      jobTitle: job.title,
      divisionId: job.division,
    }));

    const manpowerLeader = DEPARTMENT_LEADERS.find((l) => l.division === 'manpower');

    const contactEntries: SearchEntry[] = [
      {
        id: 'contact-director',
        category: 'contacts',
        title: `${DIRECTOR_CONTACT.name} — ${DIRECTOR_CONTACT.role}`,
        subtitle: `${DIRECTOR_CONTACT.phoneDisplay} · ${DIRECTOR_CONTACT.email}`,
        meta: `Exports & Executive Desk · ${DIRECTOR_CONTACT.exportsEmail}`,
        keywords: `mohammed imran managing director exports desk ${DIRECTOR_CONTACT.phoneDisplay} ${DIRECTOR_CONTACT.secondaryPhoneDisplay} ${DIRECTOR_CONTACT.email} ${DIRECTOR_CONTACT.exportsEmail} phone email contact mahi enterprises`.toLowerCase(),
        phoneHref: DIRECTOR_CONTACT.phoneHref,
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        email: DIRECTOR_CONTACT.email,
      },
      {
        id: 'contact-dubai',
        category: 'contacts',
        title: `${DUBAI_OFFICE_CONTACT.company} — Dubai Head Office`,
        subtitle: `${DUBAI_OFFICE_CONTACT.contactName} (${DUBAI_OFFICE_CONTACT.deskRole})`,
        meta: `${DUBAI_OFFICE_CONTACT.phoneDisplay} · ${DUBAI_OFFICE_CONTACT.addressLine}, ${DUBAI_OFFICE_CONTACT.cityCountry}`,
        keywords: `dubai uae najmat group mohammed noor ul haq mepc imports deira galadhari ${DUBAI_OFFICE_CONTACT.phoneDisplay} ${DUBAI_OFFICE_CONTACT.email} contact office`.toLowerCase(),
        phoneHref: DUBAI_OFFICE_CONTACT.phoneHref,
        phoneDisplay: DUBAI_OFFICE_CONTACT.phoneDisplay,
        email: DUBAI_OFFICE_CONTACT.email,
      },
      {
        id: 'contact-india-office',
        category: 'contacts',
        title: 'Mahi Enterprises — India Branch Office',
        subtitle: `${OFFICE_LOCATION.line1}, ${OFFICE_LOCATION.line2}`,
        meta: `GSTIN ${OFFICE_LOCATION.gstNumber} · ${OFFICE_LOCATION.hours}`,
        keywords: `india branch office devanahalli bangalore bb road gstin ${OFFICE_LOCATION.gstNumber} address location contact`.toLowerCase(),
        phoneHref: DIRECTOR_CONTACT.phoneHref,
        phoneDisplay: DIRECTOR_CONTACT.phoneDisplay,
        email: DIRECTOR_CONTACT.email,
      },
      {
        id: 'contact-cars',
        category: 'contacts',
        title: `${PREMIUM_CARS_CONTACT.name} — ${PREMIUM_CARS_CONTACT.role}`,
        subtitle: `${PREMIUM_CARS_CONTACT.phoneDisplay} · ${PREMIUM_CARS_CONTACT.email}`,
        meta: 'CBU Luxury Car Imports, Indian Fleet & Enclosed Transfers',
        keywords: `shahid pasha premium cars luxury import suv sedan ${PREMIUM_CARS_CONTACT.phoneDisplay} ${PREMIUM_CARS_CONTACT.email} contact`.toLowerCase(),
        phoneHref: PREMIUM_CARS_CONTACT.phoneHref,
        phoneDisplay: PREMIUM_CARS_CONTACT.phoneDisplay,
        email: PREMIUM_CARS_CONTACT.email,
      },
      {
        id: 'contact-realestate',
        category: 'contacts',
        title: `${REAL_ESTATE_CONTACT.name} — ${REAL_ESTATE_CONTACT.role}`,
        subtitle: `${REAL_ESTATE_CONTACT.phoneDisplay ?? ''} · ${REAL_ESTATE_CONTACT.email}`,
        meta: 'Bangalore Lands, BIAPPA Plots & Commercial Assets',
        keywords: `chetan kumar real estate bangalore land biappa plots commercial ${REAL_ESTATE_CONTACT.phoneDisplay ?? ''} ${REAL_ESTATE_CONTACT.email} contact`.toLowerCase(),
        phoneHref: REAL_ESTATE_CONTACT.phoneHref,
        phoneDisplay: REAL_ESTATE_CONTACT.phoneDisplay,
        email: REAL_ESTATE_CONTACT.email,
      },
      {
        id: 'contact-realestate-bdm',
        category: 'contacts',
        title: `${REAL_ESTATE_BDM_CONTACT.name} — ${REAL_ESTATE_BDM_CONTACT.role}`,
        subtitle: `${REAL_ESTATE_BDM_CONTACT.phoneDisplay} · ${REAL_ESTATE_BDM_CONTACT.email}`,
        meta: 'Real Estate Business Development, Commercial Lands & Advisory',
        keywords: `nishath sultana business development manager real estate bangalore land commercial ${REAL_ESTATE_BDM_CONTACT.phoneDisplay} +918431761023 8431761023 ${REAL_ESTATE_BDM_CONTACT.email} whatsapp live chat contact`.toLowerCase(),
        phoneHref: REAL_ESTATE_BDM_CONTACT.phoneHref,
        phoneDisplay: REAL_ESTATE_BDM_CONTACT.phoneDisplay,
        email: REAL_ESTATE_BDM_CONTACT.email,
      },
      {
        id: 'contact-exports-legal',
        category: 'contacts',
        title: `${EXPORTS_LEGAL_ADVISOR_CONTACT.name} — ${EXPORTS_LEGAL_ADVISOR_CONTACT.role}`,
        subtitle: `${EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay} · ${EXPORTS_LEGAL_ADVISOR_CONTACT.email}`,
        meta: 'Export/Import Documentation, Customs, APEDA & Legal Compliance',
        keywords: `sunil g export import documentation legal advisor customs apeda ${EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay} +919901743411 ${EXPORTS_LEGAL_ADVISOR_CONTACT.email} whatsapp contact`.toLowerCase(),
        phoneHref: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref,
        phoneDisplay: EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay,
        email: EXPORTS_LEGAL_ADVISOR_CONTACT.email,
      },
      ...(manpowerLeader
        ? [
            {
              id: 'contact-manpower',
              category: 'contacts' as const,
              title: `${manpowerLeader.name} — ${manpowerLeader.role}`,
              subtitle: `${manpowerLeader.department} · ${manpowerLeader.location}`,
              meta: manpowerLeader.competencies.join(' · '),
              keywords: `noor ur rahaman manpower industrial staffing mep trade testing ${manpowerLeader.location} contact`.toLowerCase(),
              email: DIRECTOR_CONTACT.email,
            },
          ]
        : []),
      {
        id: 'contact-careers-desk',
        category: 'contacts',
        title: 'Careers & Recruitment Desk',
        subtitle: 'info@mahi-group.com',
        meta: 'Direct Applications · All 4 Operating Divisions',
        keywords:
          'careers jobs recruitment hr cv resume application info@mahi-group.com contact'.toLowerCase(),
        email: 'info@mahi-group.com',
      },
    ];

    return [
      ...divisionEntries,
      ...catalogEntries,
      ...leadershipEntries,
      ...careerEntries,
      ...contactEntries,
    ];
  }, [t, currency]);

  const filteredEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return allEntries.filter((item) => {
      if (activeTab !== 'all' && item.category !== activeTab) return false;
      if (!normalizedQuery) return true;
      const terms = normalizedQuery.split(/\s+/);
      return terms.every(
        (term) =>
          item.keywords.includes(term) ||
          item.title.toLowerCase().includes(term) ||
          item.subtitle.toLowerCase().includes(term) ||
          item.meta.toLowerCase().includes(term)
      );
    });
  }, [allEntries, activeTab, query]);

  useEffect(() => {
    if (openSignal > 0) {
      setIsOpen(true);
    }
  }, [openSignal]);

  // Accept spoken fallback queries piped from VoiceCommandControl
  useEffect(() => {
    if (externalVoiceQuery && externalVoiceQuery.text.trim()) {
      setQuery(externalVoiceQuery.text.trim());
      setActiveTab('all');
      setVoiceFeedback(`${voiceCopy.heardPrefix} “${externalVoiceQuery.text.trim()}”`);
      setVoiceFeedbackTone('done');
      setIsOpen(true);
    }
  }, [externalVoiceQuery, voiceCopy.heardPrefix]);

  const stopVoiceSearch = () => {
    try {
      speechRecRef.current?.stop();
    } catch {
      // Ignore already stopped recognition
    }
    setIsVoiceListening(false);
  };

  const startVoiceSearch = () => {
    setIsOpen(true);
    if (isVoiceListening) {
      stopVoiceSearch();
      setVoiceFeedback(null);
      return;
    }

    const win = typeof window !== 'undefined' ? (window as SpeechRecWindow) : null;
    const Ctor = win?.SpeechRecognition || win?.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceFeedback(voiceCopy.unsupported);
      setVoiceFeedbackTone('warn');
      setIsVoiceListening(false);
      return;
    }

    try {
      speechRecRef.current?.abort();
    } catch {
      // Ignore abort errors
    }

    const rec = new Ctor();
    rec.lang = language === 'hi' ? 'hi-IN' : language === 'ar' ? 'ar-AE' : 'en-US';
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (event) => {
      let combined = '';
      let hasFinal = false;
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        combined += res[0]?.transcript ?? '';
        if (res.isFinal) hasFinal = true;
      }
      const cleaned = combined
        .replace(/^(search\s+for|find|show\s+me|look\s+for)\s+/i, '')
        .trim();
      setQuery(cleaned);
      setActiveTab('all');
      if (hasFinal && cleaned) {
        setVoiceFeedback(`${voiceCopy.heardPrefix} “${cleaned}”`);
        setVoiceFeedbackTone('done');
        setIsVoiceListening(false);
      }
    };

    rec.onerror = (event) => {
      setIsVoiceListening(false);
      setVoiceFeedbackTone('warn');
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceFeedback(voiceCopy.denied);
      } else if (event.error === 'no-speech') {
        setVoiceFeedback(voiceCopy.noSpeech);
      } else {
        setVoiceFeedback(voiceCopy.unsupported);
      }
    };

    rec.onend = () => {
      setIsVoiceListening(false);
    };

    speechRecRef.current = rec;
    setVoiceFeedback(voiceCopy.listening);
    setVoiceFeedbackTone('active');

    try {
      rec.start();
      setIsVoiceListening(true);
    } catch {
      setIsVoiceListening(false);
      setVoiceFeedback(voiceCopy.unsupported);
      setVoiceFeedbackTone('warn');
    }
  };

  useEffect(() => {
    return () => {
      try {
        speechRecRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query, activeTab, isOpen]);

  // Keep active keyboard option scrolled into view
  useEffect(() => {
    if (!isOpen) return;
    const node = optionRefs.current[highlightedIdx];
    node?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIdx, isOpen]);

  // Global keyboard shortcuts: Cmd/Ctrl + K and "/"
  useEffect(() => {
    const handleGlobalShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsOpen((prev) => !prev);
        return;
      }

      if (event.key === '/' && !isOpen) {
        const target = event.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && tag !== 'select' && !target?.isContentEditable) {
          event.preventDefault();
          setIsOpen(true);
        }
      }
    };

    document.addEventListener('keydown', handleGlobalShortcut);
    return () => document.removeEventListener('keydown', handleGlobalShortcut);
  }, [isOpen]);

  // Focus modal input on open and bind Escape / Arrow / Enter navigation
  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      const el = modalInputRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        if (inlineInputRef.current && window.getComputedStyle(inlineInputRef.current).display !== 'none') {
          inlineInputRef.current.blur();
        } else {
          mobileTriggerRef.current?.focus();
        }
      } else if (event.key === 'ArrowDown' && filteredEntries.length > 0) {
        event.preventDefault();
        setHighlightedIdx((prev) => (prev + 1) % filteredEntries.length);
      } else if (event.key === 'ArrowUp' && filteredEntries.length > 0) {
        event.preventDefault();
        setHighlightedIdx((prev) => (prev - 1 + filteredEntries.length) % filteredEntries.length);
      } else if (event.key === 'Enter' && filteredEntries[highlightedIdx]) {
        const activeEl = document.activeElement;
        if (activeEl === modalInputRef.current || activeEl === inlineInputRef.current) {
          event.preventDefault();
          handleSelectEntry(filteredEntries[highlightedIdx]);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, filteredEntries, highlightedIdx]);

  const closeSearch = () => {
    stopVoiceSearch();
    setVoiceFeedback(null);
    setIsOpen(false);
  };

  const handleSelectEntry = (entry: SearchEntry) => {
    closeSearch();
    if (entry.category === 'catalog' && entry.catalogItem) {
      if (onInspectCatalogItem) {
        onInspectCatalogItem(entry.catalogItem);
      } else if (entry.divisionId) {
        onSelectDivisionCatalog(entry.divisionId);
      }
      return;
    }
    if (entry.category === 'divisions' && entry.divisionId) {
      onSelectDivision(entry.divisionId);
      return;
    }
    if (entry.category === 'leadership') {
      const targetId = entry.targetSectionId ?? 'department-leadership';
      if (onSelectLeadership) {
        onSelectLeadership(targetId);
      } else {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (entry.category === 'careers') {
      onGoToCareers();
      return;
    }
    onGoToContact();
  };

  const renderEntryIcon = (entry: SearchEntry) => {
    if (entry.category === 'leadership') {
      if (entry.initials) {
        return (
          <span className="font-display text-[11px] font-bold text-[#9A5B13] dark:text-[#F2B766]">
            {entry.initials}
          </span>
        );
      }
      return (
        <UserCheck
          className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
          aria-hidden="true"
        />
      );
    }
    if (entry.category === 'catalog') {
      return (
        <Layers
          className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
          aria-hidden="true"
        />
      );
    }
    if (entry.category === 'careers') {
      return (
        <Briefcase
          className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
          aria-hidden="true"
        />
      );
    }
    if (entry.category === 'contacts') {
      return (
        <Phone
          className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
          aria-hidden="true"
        />
      );
    }
    switch (entry.divisionId) {
      case 'manpower':
        return (
          <Users
            className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
            aria-hidden="true"
          />
        );
      case 'premium-cars':
        return (
          <Car
            className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
            aria-hidden="true"
          />
        );
      case 'exports':
        return (
          <Package
            className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
            aria-hidden="true"
          />
        );
      default:
        return (
          <Building2
            className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
            aria-hidden="true"
          />
        );
    }
  };

  const getBadgeLabel = (category: SearchEntry['category']) => {
    if (category === 'divisions') return t.search.kindLabels.division;
    if (category === 'catalog') return t.search.kindLabels.catalog;
    if (category === 'leadership') return t.search.kindLabels.leadership;
    if (category === 'careers') return t.search.kindLabels.career;
    return t.search.kindLabels.contact;
  };

  const activeDescendantId =
    isOpen && filteredEntries[highlightedIdx]
      ? `search-option-${filteredEntries[highlightedIdx].id}`
      : undefined;

  return (
    <>
      {/* Desktop / Tablet Inline Navbar Search Input with Voice-to-Text Microphone */}
      <div className="hidden md:flex items-center relative w-[160px] xl:w-[238px] shrink-0">
        <Search
          className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inlineInputRef}
          type="search"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendantId}
          aria-autocomplete="list"
          aria-label={t.search.placeholder}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          placeholder={`${t.search.triggerLabel}...`}
          className="w-full ps-8 pe-14 xl:pe-[4.5rem] h-[34px] text-xs rounded-md bg-[#EBEAE4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#2E333C] text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#525866] dark:placeholder:text-[#A8AFB9] hover:border-[#9A5B13] dark:hover:border-[#D69E56] focus:outline-none focus:border-[#9A5B13] focus:ring-1 focus:ring-[#9A5B13] transition-colors [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute end-1 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setVoiceFeedback(null);
                inlineInputRef.current?.focus();
              }}
              aria-label={t.search.clearQuery}
              className="w-6 h-6 inline-flex items-center justify-center rounded text-[#525866] hover:text-[#121417] dark:text-[#A8AFB9] dark:hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="hidden xl:inline-flex items-center px-1 py-0.5 text-[9.5px] font-mono bg-white/80 dark:bg-[#121417] border border-[#D9D8D0] dark:border-[#343942] rounded text-[#525866] dark:text-[#A8AFB9] pointer-events-none"
            >
              ⌘K
            </kbd>
          )}
          <button
            type="button"
            onClick={startVoiceSearch}
            aria-pressed={isVoiceListening}
            aria-label={isVoiceListening ? voiceCopy.stopAria : voiceCopy.startAria}
            title={isVoiceListening ? voiceCopy.stopAria : voiceCopy.startAria}
            className={`w-6 h-6 inline-flex items-center justify-center rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              isVoiceListening
                ? 'bg-[#C9414A] text-white'
                : 'text-[#9A5B13] dark:text-[#D69E56] hover:bg-white/80 dark:hover:bg-[#2A2F38]'
            }`}
          >
            {isVoiceListening ? (
              <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Compact Search Trigger */}
      <button
        ref={mobileTriggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={t.search.triggerLabel}
        title={`${t.search.triggerLabel} (Ctrl+K)`}
        className="md:hidden inline-flex items-center justify-center w-9 h-[34px] rounded-md bg-[#EBEAE4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#2E333C] text-[#525866] dark:text-[#A8AFB9] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#121417] dark:hover:text-white transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
      >
        <Search className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
      </button>

      {/* Screen-reader live region for matching count */}
      <div role="status" aria-live="polite" className="sr-only">
        {isOpen ? `${filteredEntries.length} ${t.search.resultsFoundSrOnly}` : ''}
      </div>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 print:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.15 }}
              onClick={closeSearch}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            {/* Anchored Global Search Palette */}
            <div className="relative z-10 max-w-[840px] mx-auto px-3 sm:px-6 pt-3 sm:pt-4">
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={t.search.triggerLabel}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35] rounded-xl shadow-2xl overflow-hidden"
              >
                {/* Search Input Row */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
                  <Search
                    className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                    aria-hidden="true"
                  />
                  <input
                    ref={modalInputRef}
                    type="search"
                    role="combobox"
                    aria-expanded={isOpen}
                    aria-controls={listboxId}
                    aria-activedescendant={activeDescendantId}
                    aria-autocomplete="list"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.search.placeholder}
                    aria-label={t.search.placeholder}
                    className="flex-1 min-w-0 bg-transparent text-sm text-[#121417] dark:text-[#F7F7F4] placeholder:text-[#6B7280] dark:placeholder:text-[#8E95A2] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setVoiceFeedback(null);
                      }}
                      aria-label={t.search.clearQuery}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[#525866] hover:text-[#121417] hover:bg-[#EBEAE4] dark:text-[#A8AFB9] dark:hover:text-white dark:hover:bg-[#22262D] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startVoiceSearch}
                    aria-pressed={isVoiceListening}
                    aria-label={isVoiceListening ? voiceCopy.stopAria : voiceCopy.startAria}
                    title={isVoiceListening ? voiceCopy.stopAria : voiceCopy.startAria}
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isVoiceListening
                        ? 'bg-[#C9414A] border-[#C9414A] text-white'
                        : 'bg-[#FAF7F0] dark:bg-[#1E2228] border-[#D9D8D0] dark:border-[#343942] text-[#9A5B13] dark:text-[#F2B766] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                    }`}
                  >
                    {isVoiceListening ? (
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={closeSearch}
                    className="px-2 py-1 text-[11px] font-mono text-[#525866] dark:text-[#A8AFB9] bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2A2E35] rounded hover:border-[#9A5B13] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.search.shortcutHint}
                  </button>
                </div>

                {/* Live Voice-to-Text Status & Quick Spoken Suggestions Strip */}
                {(isVoiceListening || voiceFeedback) && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`px-4 py-2 border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-2 text-xs ${
                      voiceFeedbackTone === 'active'
                        ? 'bg-[#FAF7F0] dark:bg-[#221C14] text-[#9A5B13] dark:text-[#F2B766]'
                        : voiceFeedbackTone === 'warn'
                          ? 'bg-[#FDF4F4] dark:bg-[#241618] text-[#9E2A32] dark:text-[#F29BA2]'
                          : 'bg-[#F2F7F4] dark:bg-[#132019] text-[#1E6B43] dark:text-[#5BD68D]'
                    }`}
                  >
                    <div className="inline-flex items-center gap-2 min-w-0">
                      {isVoiceListening && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-[#C9414A] animate-pulse shrink-0"
                        />
                      )}
                      <span className="font-medium truncate">{voiceFeedback}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {voiceFeedbackTone !== 'done' &&
                        voiceCopy.samples.slice(0, 3).map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => {
                              stopVoiceSearch();
                              setQuery(sample);
                              setActiveTab('all');
                              setVoiceFeedback(`${voiceCopy.heardPrefix} “${sample}”`);
                              setVoiceFeedbackTone('done');
                            }}
                            className="px-2 py-0.5 text-[11px] font-medium rounded border border-current/25 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            “{sample}”
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={() => {
                          stopVoiceSearch();
                          setVoiceFeedback(null);
                        }}
                        aria-label="Dismiss voice status"
                        className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Category Filter Bar */}
                <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#FCFBF8] dark:bg-[#121519] border-b border-[#E3E2DC] dark:border-[#2A2E35] overflow-x-auto">
                  <div
                    role="tablist"
                    aria-label="Search categories"
                    className="inline-flex items-center gap-1.5"
                  >
                    {(
                      [
                        { id: 'all', label: t.search.tabs.all },
                        { id: 'divisions', label: t.search.tabs.divisions },
                        { id: 'catalog', label: t.search.tabs.catalog },
                        { id: 'leadership', label: t.search.tabs.leadership },
                        { id: 'careers', label: t.search.tabs.careers },
                        { id: 'contacts', label: t.search.tabs.contacts },
                      ] as { id: SearchCategory; label: string }[]
                    ).map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                            active
                              ? 'bg-[#121417] text-white dark:bg-[#D69E56] dark:text-[#121417]'
                              : 'text-[#525866] dark:text-[#A8AFB9] hover:bg-[#EBEAE4] dark:hover:bg-[#1E2228] hover:text-[#121417] dark:hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <span className="text-[11px] font-mono text-[#525866] dark:text-[#8E95A2] tabular-nums shrink-0">
                    {filteredEntries.length}
                  </span>
                </div>

                {/* Accessible Results Listbox */}
                <div
                  id={listboxId}
                  role="listbox"
                  aria-label={t.search.triggerLabel}
                  className="max-h-[62vh] overflow-y-auto divide-y divide-[#EBEAE4] dark:divide-[#242830]"
                >
                  {filteredEntries.length === 0 ? (
                    <div className="p-8 text-center space-y-2">
                      <p className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4]">
                        {t.search.emptyTitle}
                      </p>
                      <p className="text-xs text-[#525866] dark:text-[#A8AFB9] max-w-md mx-auto">
                        {t.search.emptyBody}
                      </p>
                      {query && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setActiveTab('all');
                          }}
                          className="mt-2 inline-flex items-center px-3 py-1.5 text-xs font-semibold text-[#9A5B13] dark:text-[#D69E56] border border-[#9A5B13]/40 rounded-md hover:bg-[#FAF7F0] dark:hover:bg-[#1E2228] transition-colors cursor-pointer"
                        >
                          {t.search.clearQuery}
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredEntries.map((entry, idx) => {
                      const isHighlighted = idx === highlightedIdx;
                      return (
                        <div
                          key={entry.id}
                          id={`search-option-${entry.id}`}
                          ref={(el) => {
                            optionRefs.current[idx] = el;
                          }}
                          role="option"
                          aria-selected={isHighlighted}
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          className={`p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                            isHighlighted
                              ? 'bg-[#FAF7F0] dark:bg-[#1C2026]'
                              : 'hover:bg-[#FCFBF8] dark:hover:bg-[#191D23]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectEntry(entry)}
                            className="flex items-start gap-3 text-start flex-1 min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded"
                          >
                            <div className="mt-0.5 w-8 h-8 rounded-md bg-[#EBEAE4] dark:bg-[#22262D] flex items-center justify-center shrink-0">
                              {renderEntryIcon(entry)}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
                                  {highlightSearchTerms(entry.title, query)}
                                </span>
                                <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider rounded bg-[#EBEAE4] dark:bg-[#252A32] text-[#9A5B13] dark:text-[#D69E56] shrink-0">
                                  {getBadgeLabel(entry.category)}
                                </span>
                                {entry.estimateDisplay && (
                                  <span
                                    dir="ltr"
                                    className="font-mono text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums shrink-0"
                                  >
                                    {entry.estimateDisplay}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[#4B515C] dark:text-[#C7CCD4] mt-0.5 line-clamp-1">
                                {highlightSearchTerms(entry.subtitle, query)}
                              </div>
                              <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#8E95A2] mt-0.5 line-clamp-1">
                                {highlightSearchTerms(entry.meta, query)}
                              </div>
                            </div>
                          </button>

                          {/* Quick Contextual Actions */}
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0 ps-11 sm:ps-0">
                            {entry.category === 'divisions' && entry.divisionId && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeSearch();
                                    onSelectDivision(entry.divisionId!);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] rounded hover:bg-[#272B30] dark:hover:bg-[#E5B06B] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>{t.search.openDivisionAction}</span>
                                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeSearch();
                                    onSelectDivisionCatalog(entry.divisionId!);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#343942] rounded hover:border-[#9A5B13] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>{t.search.viewCatalogAction}</span>
                                </button>
                              </>
                            )}

                            {entry.category === 'catalog' && entry.catalogItem && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeSearch();
                                    if (onInspectCatalogItem) {
                                      onInspectCatalogItem(entry.catalogItem!);
                                    } else if (entry.divisionId) {
                                      onSelectDivisionCatalog(entry.divisionId);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#343942] rounded hover:border-[#9A5B13] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>{t.search.inspectItemAction}</span>
                                </button>
                                {onInquireCatalogItem && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      closeSearch();
                                      onInquireCatalogItem(entry.catalogItem!);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] rounded hover:bg-[#272B30] dark:hover:bg-[#E5B06B] transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <span>{t.search.inquireItemAction}</span>
                                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                )}
                              </>
                            )}

                            {entry.category === 'leadership' && (
                              <>
                                {entry.phoneHref && (
                                  <a
                                    href={entry.phoneHref}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#EBEAE4] dark:bg-[#22262D] text-[#121417] dark:text-[#F7F7F4] rounded hover:border-[#9A5B13] border border-transparent transition-colors whitespace-nowrap"
                                  >
                                    <Phone
                                      className="w-3 h-3 text-[#9A5B13] dark:text-[#D69E56]"
                                      aria-hidden="true"
                                    />
                                    <span>{t.search.callAction}</span>
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeSearch();
                                    const targetId = entry.targetSectionId ?? 'department-leadership';
                                    if (onSelectLeadership) {
                                      onSelectLeadership(targetId);
                                    } else {
                                      document
                                        .getElementById(targetId)
                                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] rounded hover:bg-[#272B30] dark:hover:bg-[#E5B06B] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <span>{t.search.viewProfileAction}</span>
                                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </>
                            )}

                            {entry.category === 'careers' && (
                              <button
                                type="button"
                                onClick={() => {
                                  closeSearch();
                                  onApplyForJob(entry.jobTitle);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] rounded hover:bg-[#272B30] dark:hover:bg-[#E5B06B] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <span>{t.search.applyNowAction}</span>
                                <ArrowRight className="w-3 h-3" aria-hidden="true" />
                              </button>
                            )}

                            {entry.category === 'contacts' && (
                              <>
                                {entry.phoneHref && (
                                  <a
                                    href={entry.phoneHref}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#EBEAE4] dark:bg-[#22262D] text-[#121417] dark:text-[#F7F7F4] rounded hover:border-[#9A5B13] border border-transparent transition-colors whitespace-nowrap"
                                  >
                                    <Phone
                                      className="w-3 h-3 text-[#9A5B13] dark:text-[#D69E56]"
                                      aria-hidden="true"
                                    />
                                    <span>{t.search.callAction}</span>
                                  </a>
                                )}
                                {entry.email && (
                                  <a
                                    href={`mailto:${entry.email}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#EBEAE4] dark:bg-[#22262D] text-[#121417] dark:text-[#F7F7F4] rounded hover:border-[#9A5B13] border border-transparent transition-colors whitespace-nowrap"
                                  >
                                    <Mail
                                      className="w-3 h-3 text-[#9A5B13] dark:text-[#D69E56]"
                                      aria-hidden="true"
                                    />
                                    <span>{t.search.emailAction}</span>
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeSearch();
                                    onGoToContact();
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] rounded hover:bg-[#272B30] dark:hover:bg-[#E5B06B] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <MapPin className="w-3 h-3" aria-hidden="true" />
                                  <span>{t.search.goToContactAction}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
