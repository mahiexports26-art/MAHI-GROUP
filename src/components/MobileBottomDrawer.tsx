import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  ChevronRight,
  ChevronUp,
  FileText,
  Globe,
  Heart,
  Layers,
  MapPin,
  Menu,
  MessageSquare,
  MessageSquareQuote,
  PhoneCall,
  PlaySquare,
  Search,
  ShieldCheck,
  Star,
  TrendingUp,
  UserCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SERVICE_REVIEWS } from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useWishlist } from '../wishlist/WishlistContext';
import { GlobalCurrencySwitcher } from './CurrencySwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';
import { ThemeToggle } from './ThemeToggle';

export interface ActiveHubTabsState {
  people: 'leadership' | 'team' | 'careers';
  proof: 'track-record' | 'media' | 'operations-map' | 'testimonials' | 'reviews';
  compliance: 'iso' | 'exports' | 'brochure';
}

interface MobileBottomDrawerProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onNavigateSection: (sectionId: string) => void;
  onRequestConsultation: () => void;
  onOpenSearch: () => void;
  onOpenLiveChat: () => void;
  onOpenClientPortal?: () => void;
  isLiveChatOpen?: boolean;
  activeHubTabs?: ActiveHubTabsState;
}

type PrimarySectionKey = 'portfolio' | 'leadership' | 'contact';

interface DrawerCopy {
  dockAria: string;
  drawerAria: string;
  drawerSubtitle: string;
  dragHint: string;
  closeAria: string;
  openMenuLabel: string;
  openMenuAria: string;
  mainSectionsHeading: string;
  moreSectionsHeading: string;
  preferencesHeading: string;
  portfolioLabel: string;
  portfolioDesc: string;
  leadershipLabel: string;
  leadershipDesc: string;
  contactLabel: string;
  contactDesc: string;
  wishlistShort: string;
  wishlistTitle: string;
  wishlistEmpty: string;
  wishlistSavedOne: string;
  wishlistSavedMany: string;
  wishlistOpenAction: string;
  activeLabel: string;
  liveChatLabel: string;
  moreLinks: {
    divisions: string;
    mdProfile: string;
  };
  hubsHeading: string;
  hubGroups: {
    people: {
      title: string;
      leadership: string;
      team: string;
      careers: string;
    };
    proof: {
      title: string;
      trackRecord: string;
      media: string;
      operationsMap: string;
      testimonials: string;
      reviews: string;
    };
    compliance: {
      title: string;
      iso: string;
      exports: string;
      brochure: string;
    };
  };
}

const DRAWER_COPY: Record<'en' | 'hi' | 'ar', DrawerCopy> = {
  en: {
    dockAria: 'Mobile quick navigation',
    drawerAria: 'Mobile navigation drawer',
    drawerSubtitle: 'Quick thumb navigation',
    dragHint: 'Swipe down to close',
    closeAria: 'Close mobile menu',
    openMenuLabel: 'Menu',
    openMenuAria: 'Open bottom navigation drawer',
    mainSectionsHeading: 'Main sections',
    moreSectionsHeading: 'More sections',
    preferencesHeading: 'Display & locale',
    portfolioLabel: 'Portfolio',
    portfolioDesc: 'Real Estate · Cars · Manpower · Exports',
    leadershipLabel: 'Leadership',
    leadershipDesc: 'Division heads & executive governance',
    contactLabel: 'Contact',
    contactDesc: 'Consultation desk · Bengaluru & Dubai',
    wishlistShort: 'Wishlist',
    wishlistTitle: 'Active Wishlist',
    wishlistEmpty: 'No items saved yet — tap any heart in the catalog',
    wishlistSavedOne: '1 item shortlisted · Tap to review or export PDF',
    wishlistSavedMany: '{count} items shortlisted · Tap to review or export PDF',
    wishlistOpenAction: 'Open',
    activeLabel: 'Viewing',
    liveChatLabel: 'Live Chat',
    moreLinks: {
      divisions: 'Operating Divisions',
      mdProfile: 'MD Profile',
    },
    hubsHeading: 'Deep-page section hubs',
    hubGroups: {
      people: {
        title: '01 · Leadership & Careers',
        leadership: 'Division Heads',
        team: 'Operations Directory',
        careers: 'Careers',
      },
      proof: {
        title: '02 · Track Record & Media',
        trackRecord: 'Track Record',
        media: 'Field Reels & Cargo',
        operationsMap: 'Operations Map',
        testimonials: 'Client Stories',
        reviews: 'Reviews',
      },
      compliance: {
        title: '03 · Credentials & Brochure',
        iso: 'ISO & Excellence Awards',
        exports: 'Export Certifications',
        brochure: 'Corporate Brochure PDF',
      },
    },
  },
  hi: {
    dockAria: 'मोबाइल त्वरित नेविगेशन',
    drawerAria: 'मोबाइल नेविगेशन ड्रॉअर',
    drawerSubtitle: 'एक-हाथ से त्वरित पहुँच',
    dragHint: 'बंद करने के लिए नीचे स्वाइप करें',
    closeAria: 'मोबाइल मेनू बंद करें',
    openMenuLabel: 'मेनू',
    openMenuAria: 'निचला नेविगेशन ड्रॉअर खोलें',
    mainSectionsHeading: 'मुख्य अनुभाग',
    moreSectionsHeading: 'अन्य अनुभाग',
    preferencesHeading: 'थीम, मुद्रा और भाषा',
    portfolioLabel: 'पोर्टफोलियो',
    portfolioDesc: 'रियल एस्टेट · कारें · मैनपावर · निर्यात',
    leadershipLabel: 'नेतृत्व',
    leadershipDesc: 'विभाग प्रमुख एवं कार्यकारी नेतृत्व',
    contactLabel: 'संपर्क',
    contactDesc: 'परामर्श डेस्क · बेंगलुरु और दुबई',
    wishlistShort: 'विशलिस्ट',
    wishlistTitle: 'सक्रिय विशलिस्ट',
    wishlistEmpty: 'अभी कोई आइटम सहेजा नहीं गया है',
    wishlistSavedOne: '1 आइटम सहेजा गया · देखें या PDF निर्यात करें',
    wishlistSavedMany: '{count} आइटम सहेजे गए · देखें या PDF निर्यात करें',
    wishlistOpenAction: 'खोलें',
    activeLabel: 'सक्रिय',
    liveChatLabel: 'लाइव चैट',
    moreLinks: {
      divisions: 'संचालन प्रभाग',
      mdProfile: 'एमडी प्रोफ़ाइल',
    },
    hubsHeading: 'विस्तृत अनुभाग हब',
    hubGroups: {
      people: {
        title: '01 · नेतृत्व और करियर',
        leadership: 'प्रभाग प्रमुख',
        team: 'संचालन निर्देशिका',
        careers: 'करियर',
      },
      proof: {
        title: '02 · ट्रैक रिकॉर्ड और मीडिया',
        trackRecord: 'ट्रैक रिकॉर्ड',
        media: 'फील्ड रील्स और कार्गो',
        operationsMap: 'संचालन मानचित्र',
        testimonials: 'ग्राहक अनुभव',
        reviews: 'समीक्षाएँ',
      },
      compliance: {
        title: '03 · प्रमाणपत्र और ब्रोशर',
        iso: 'ISO और उत्कृष्टता पुरस्कार',
        exports: 'निर्यात प्रमाणपत्र',
        brochure: 'कॉर्पोरेट ब्रोशर PDF',
      },
    },
  },
  ar: {
    dockAria: 'التنقل السريع للجوال',
    drawerAria: 'قائمة التنقل السفلية للجوال',
    drawerSubtitle: 'تنقل مريح بيد واحدة',
    dragHint: 'اسحب للأسفل للإغلاق',
    closeAria: 'إغلاق قائمة الجوال',
    openMenuLabel: 'القائمة',
    openMenuAria: 'فتح قائمة التنقل السفلية',
    mainSectionsHeading: 'الأقسام الرئيسية',
    moreSectionsHeading: 'أقسام أخرى',
    preferencesHeading: 'المظهر والعملة واللغة',
    portfolioLabel: 'الأعمال والكتالوج',
    portfolioDesc: 'عقارات · سيارات · قوى عاملة · تصدير',
    leadershipLabel: 'القيادة',
    leadershipDesc: 'رؤساء الأقسام والإدارة التنفيذية',
    contactLabel: 'التواصل',
    contactDesc: 'مكتب الاستشارات · بنغالورو ودبي',
    wishlistShort: 'المفضلة',
    wishlistTitle: 'قائمة المفضلة النشطة',
    wishlistEmpty: 'لا توجد عناصر محفوظة بعد — اضغط على القلب في الكتالوج',
    wishlistSavedOne: 'عنصر واحد محفوظ · اضغط للمراجعة أو تصدير PDF',
    wishlistSavedMany: '{count} عناصر محفوظة · اضغط للمراجعة أو تصدير PDF',
    wishlistOpenAction: 'فتح',
    activeLabel: 'الحالي',
    liveChatLabel: 'محادثة مباشرة',
    moreLinks: {
      divisions: 'الأقسام التشغيلية',
      mdProfile: 'المدير العام',
    },
    hubsHeading: 'أقسام الصفحة المتعمقة',
    hubGroups: {
      people: {
        title: '01 · القيادة والوظائف',
        leadership: 'رؤساء الأقسام',
        team: 'دليل العمليات',
        careers: 'الوظائف',
      },
      proof: {
        title: '02 · سجل الإنجازات والوسائط',
        trackRecord: 'سجل الإنجازات',
        media: 'مقاطع ميدانية وشحن',
        operationsMap: 'خريطة العمليات',
        testimonials: 'قصص العملاء',
        reviews: 'التقييمات',
      },
      compliance: {
        title: '03 · الشهادات والكتيب',
        iso: 'شهادات ISO وجوائز التميز',
        exports: 'شهادات التصدير',
        brochure: 'الكتيب المؤسسي PDF',
      },
    },
  },
};

function resolveVisibleElement(ids: string[]): HTMLElement | null {
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    if (el.offsetHeight > 0) return el;
    if (el.parentElement && el.parentElement.offsetHeight > 0) return el.parentElement;
  }
  return null;
}

export function MobileBottomDrawer({
  isOpen,
  onOpen,
  onClose,
  onNavigateSection,
  onRequestConsultation,
  onOpenSearch,
  onOpenLiveChat,
  onOpenClientPortal,
  isLiveChatOpen = false,
  activeHubTabs,
}: MobileBottomDrawerProps) {
  const { language, t } = useLanguage();
  const { count, savedItems, isSidebarOpen, openSidebar } = useWishlist();
  const prefersReducedMotion = useReducedMotion();

  const isRtl = language === 'ar';
  const dir = isRtl ? 'rtl' : 'ltr';
  const copy = DRAWER_COPY[language] ?? DRAWER_COPY.en;

  const [activePrimary, setActivePrimary] = useState<PrimarySectionKey | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const sheetDragStartYRef = useRef<number | null>(null);
  const barSwipeStartYRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const clickLockRef = useRef<{ key: PrimarySectionKey; until: number } | null>(null);

  const primaryItems = useMemo<
    Array<{
      key: PrimarySectionKey;
      index: string;
      sectionId: string;
      trackIds: string[];
      label: string;
      description: string;
      Icon: LucideIcon;
    }>
  >(
    () => [
      {
        key: 'portfolio',
        index: '01',
        sectionId: 'portfolio',
        trackIds: ['portfolio'],
        label: copy.portfolioLabel,
        description: copy.portfolioDesc,
        Icon: Layers,
      },
      {
        key: 'leadership',
        index: '02',
        sectionId: 'department-leadership',
        trackIds: ['department-leadership', 'team-directory', 'careers'],
        label: copy.leadershipLabel,
        description: copy.leadershipDesc,
        Icon: UserCheck,
      },
      {
        key: 'contact',
        index: '03',
        sectionId: 'contact',
        trackIds: ['contact'],
        label: copy.contactLabel,
        description: copy.contactDesc,
        Icon: PhoneCall,
      },
    ],
    [copy]
  );

  const secondaryItems = useMemo<
    Array<{ sectionId: string; label: string; Icon: LucideIcon }>
  >(
    () => [
      { sectionId: 'divisions', label: copy.moreLinks.divisions, Icon: Building2 },
      { sectionId: 'leadership', label: copy.moreLinks.mdProfile, Icon: UserCircle2 },
    ],
    [copy.moreLinks]
  );

  const hubNavGroups = useMemo<
    Array<{
      id: keyof ActiveHubTabsState;
      title: string;
      tabs: Array<{
        tabId: string;
        sectionId: string;
        label: string;
        countText?: string;
        Icon: LucideIcon;
      }>;
    }>
  >(
    () => [
      {
        id: 'people',
        title: copy.hubGroups.people.title,
        tabs: [
          {
            tabId: 'leadership',
            sectionId: 'department-leadership',
            label: copy.hubGroups.people.leadership,
            countText: '(4)',
            Icon: UserCheck,
          },
          {
            tabId: 'team',
            sectionId: 'team-directory',
            label: copy.hubGroups.people.team,
            Icon: Users,
          },
          {
            tabId: 'careers',
            sectionId: 'careers',
            label: copy.hubGroups.people.careers,
            countText: '(4)',
            Icon: Briefcase,
          },
        ],
      },
      {
        id: 'proof',
        title: copy.hubGroups.proof.title,
        tabs: [
          {
            tabId: 'track-record',
            sectionId: 'track-record',
            label: copy.hubGroups.proof.trackRecord,
            Icon: TrendingUp,
          },
          {
            tabId: 'media',
            sectionId: 'media',
            label: copy.hubGroups.proof.media,
            Icon: PlaySquare,
          },
          {
            tabId: 'operations-map',
            sectionId: 'operations-map',
            label: copy.hubGroups.proof.operationsMap,
            Icon: MapPin,
          },
          {
            tabId: 'testimonials',
            sectionId: 'client-testimonials',
            label: copy.hubGroups.proof.testimonials,
            Icon: MessageSquareQuote,
          },
          {
            tabId: 'reviews',
            sectionId: 'reviews',
            label: copy.hubGroups.proof.reviews,
            countText: `(${SERVICE_REVIEWS.length})`,
            Icon: Star,
          },
        ],
      },
      {
        id: 'compliance',
        title: copy.hubGroups.compliance.title,
        tabs: [
          {
            tabId: 'iso',
            sectionId: 'iso-certificate',
            label: copy.hubGroups.compliance.iso,
            countText: '(8)',
            Icon: ShieldCheck,
          },
          {
            tabId: 'exports',
            sectionId: 'export-certifications',
            label: copy.hubGroups.compliance.exports,
            Icon: Globe,
          },
          {
            tabId: 'brochure',
            sectionId: 'brochure',
            label: copy.hubGroups.compliance.brochure,
            Icon: FileText,
          },
        ],
      },
    ],
    [copy.hubGroups]
  );

  // Track which primary section is currently in view (rAF throttled)
  useEffect(() => {
    let rafId = 0;

    const updateActive = () => {
      const scrollY = window.scrollY;
      const probeY = scrollY + Math.min(220, window.innerHeight * 0.28);
      const docHeight = document.documentElement.scrollHeight;
      const nearBottom = scrollY + window.innerHeight >= docHeight - 64;

      const bands: Array<{ key: PrimarySectionKey; top: number; bottom: number }> = [];

      // Also include Managing Director Profile section under Leadership highlight
      const mdEl = resolveVisibleElement(['leadership']);
      if (mdEl) {
        const rect = mdEl.getBoundingClientRect();
        const top = rect.top + scrollY;
        bands.push({ key: 'leadership', top, bottom: top + Math.max(1, rect.height) });
      }

      for (const item of primaryItems) {
        const el = resolveVisibleElement(item.trackIds);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const top = rect.top + scrollY;
        bands.push({ key: item.key, top, bottom: top + Math.max(1, rect.height) });
      }

      let next: PrimarySectionKey | null = null;
      if (nearBottom) {
        next = 'contact';
      } else {
        for (const band of bands) {
          if (probeY >= band.top && probeY <= band.bottom) {
            next = band.key;
            break;
          }
        }
      }

      const lock = clickLockRef.current;
      if (lock) {
        if (Date.now() < lock.until && next !== lock.key) {
          next = lock.key;
        } else {
          clickLockRef.current = null;
        }
      }

      setActivePrimary((prev) => (prev === next ? prev : next));
    };

    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActive);
    };

    const clearLock = () => {
      clickLockRef.current = null;
    };

    updateActive();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('touchstart', clearLock, { passive: true });
    window.addEventListener('wheel', clearLock, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('touchstart', clearLock);
      window.removeEventListener('wheel', clearLock);
    };
  }, [primaryItems]);

  // Auto-close mobile drawer when viewport widens to desktop (lg: 1024px)
  useEffect(() => {
    if (!isOpen) return;
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        onClose();
      }
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [isOpen, onClose]);

  // Escape key & body scroll lock when drawer is open
  useEffect(() => {
    if (!isOpen) {
      setDragOffsetY(0);
      setIsDragging(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleJump = useCallback(
    (sectionId: string, primaryKey?: PrimarySectionKey) => {
      if (primaryKey) {
        clickLockRef.current = { key: primaryKey, until: 800 + Date.now() };
        setActivePrimary(primaryKey);
      }
      if (isOpen) {
        onClose();
        window.setTimeout(() => onNavigateSection(sectionId), 90);
      } else {
        onNavigateSection(sectionId);
      }
    },
    [isOpen, onClose, onNavigateSection]
  );

  const handleOpenWishlist = useCallback(() => {
    if (isOpen) {
      onClose();
      window.setTimeout(() => openSidebar(), 90);
    } else {
      openSidebar();
    }
  }, [isOpen, onClose, openSidebar]);

  // Swipe-up gesture on bottom thumb bar to summon the drawer naturally
  const handleBarTouchStart = (event: React.TouchEvent<HTMLElement>) => {
    barSwipeStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleBarTouchEnd = (event: React.TouchEvent<HTMLElement>) => {
    if (barSwipeStartYRef.current === null) return;
    const endY = event.changedTouches[0]?.clientY ?? barSwipeStartYRef.current;
    const deltaY = barSwipeStartYRef.current - endY;
    barSwipeStartYRef.current = null;
    if (deltaY > 28) {
      onOpen();
    }
  };

  // Swipe-down gesture on drawer drag handle / header to dismiss
  const handleSheetTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    sheetDragStartYRef.current = event.touches[0]?.clientY ?? null;
    setIsDragging(true);
  };

  const handleSheetTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (sheetDragStartYRef.current === null) return;
    const currentY = event.touches[0]?.clientY ?? sheetDragStartYRef.current;
    const deltaY = Math.max(0, currentY - sheetDragStartYRef.current);
    setDragOffsetY(deltaY);
  };

  const handleSheetTouchEnd = () => {
    sheetDragStartYRef.current = null;
    setIsDragging(false);
    if (dragOffsetY > 72) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  const wishlistSummaryText =
    count === 0
      ? copy.wishlistEmpty
      : count === 1
        ? copy.wishlistSavedOne
        : copy.wishlistSavedMany.replace('{count}', String(count));

  const previewItems = savedItems.slice(0, 3);
  const formattedBadgeCount = count > 99 ? '99+' : String(count);
  const hideDock = isSidebarOpen || isLiveChatOpen;

  const drawerPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {isOpen && (
              <div
                dir={dir}
                className="lg:hidden fixed inset-0 z-[55] print:hidden flex flex-col justify-end"
              >
                {/* Scrim Backdrop */}
                <motion.div
                  key="mobile-drawer-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.01 : 0.2 }}
                  onClick={onClose}
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#0B0D10]/60 backdrop-blur-[3px]"
                />

                {/* Slide-In Bottom Sheet */}
                <motion.section
                  key="mobile-drawer-sheet"
                  id="mobile-bottom-navigation-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-label={copy.drawerAria}
                  initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
                  animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.08 }
                      : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
                  }
                  style={
                    dragOffsetY > 0
                      ? {
                          transform: `translateY(${dragOffsetY}px)`,
                          transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16,1,0.3,1)',
                        }
                      : undefined
                  }
                  className="relative z-10 w-full max-h-[86dvh] flex flex-col rounded-t-2xl bg-[#F7F7F4] dark:bg-[#121417] text-[#121417] dark:text-[#F7F7F4] border-t border-x border-[#D9D8D0] dark:border-[#2A2E35] shadow-[0_-18px_48px_-12px_rgba(11,13,16,0.45)] overflow-hidden"
                >
                  {/* Gold Top Accent Hairline */}
                  <div
                    aria-hidden="true"
                    className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#9A5B13] dark:via-[#D69E56] to-transparent shrink-0"
                  />

                  {/* Swipe-to-Dismiss Handle + Brand Header */}
                  <div
                    onTouchStart={handleSheetTouchStart}
                    onTouchMove={handleSheetTouchMove}
                    onTouchEnd={handleSheetTouchEnd}
                    onTouchCancel={handleSheetTouchEnd}
                    className="px-4 pt-2.5 pb-3 border-b border-[#E3E2DC] dark:border-[#252931] bg-[#FCFBF8] dark:bg-[#15181C] shrink-0 touch-none select-none"
                  >
                    <div className="flex justify-center mb-2.5">
                      <span
                        aria-hidden="true"
                        title={copy.dragHint}
                        className="w-10 h-1 rounded-full bg-[#C9C5B9] dark:bg-[#3A404B]"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg overflow-hidden bg-black border-2 border-[#D69E56] shrink-0 mahi-logo-animated">
                          <img
                            src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-[50%_45%] scale-[1.12] mahi-logo-img-animated"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold tracking-tight truncate mahi-logo-text-animated">
                            {t.nav.brand}
                          </div>
                          <div className="text-xs text-[#525866] dark:text-[#A8AFB9] truncate">
                            {copy.drawerSubtitle}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            window.setTimeout(() => onOpenSearch(), 90);
                          }}
                          aria-label={t.search.placeholder}
                          className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#1A1E24] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <Search className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
                        </button>
                        <button
                          ref={closeButtonRef}
                          type="button"
                          onClick={onClose}
                          aria-label={copy.closeAria}
                          className="w-11 h-11 inline-flex items-center justify-center rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#1A1E24] text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <X className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Scrollable Drawer Body */}
                  <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-5">
                    {/* Active Wishlist Quick Access Card */}
                    <button
                      type="button"
                      onClick={handleOpenWishlist}
                      className={`w-full min-h-[64px] px-3.5 py-3 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        count > 0
                          ? 'bg-[#121417] dark:bg-[#1C2027] text-[#F7F7F4] border-[#9A5B13]/65 dark:border-[#D69E56]/60'
                          : 'bg-white dark:bg-[#171A20] text-[#121417] dark:text-[#F7F7F4] border-[#E3E2DC] dark:border-[#2A2E35] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border ${
                            count > 0
                              ? 'bg-[#C9414A]/18 border-[#E05A63]/40'
                              : 'bg-[#FAF7F0] dark:bg-[#221E17] border-[#E3E2DC] dark:border-[#2F343E]'
                          }`}
                        >
                          <Heart
                            className={`w-[18px] h-[18px] ${
                              count > 0
                                ? 'fill-[#E05A63] text-[#E05A63]'
                                : 'text-[#9A5B13] dark:text-[#F2B766]'
                            }`}
                            aria-hidden="true"
                          />
                        </span>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold leading-tight">
                            <span className="truncate">{copy.wishlistTitle}</span>
                            <span aria-hidden="true" className="opacity-45">·</span>
                            <span
                              className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                                count > 0
                                  ? 'text-[#F2B766]'
                                  : 'text-[#525866] dark:text-[#A8AFB9]'
                              }`}
                            >
                              {count}
                            </span>
                          </div>
                          <div
                            className={`text-xs truncate mt-0.5 ${
                              count > 0
                                ? 'text-[#CBD1DB]'
                                : 'text-[#525866] dark:text-[#A8AFB9]'
                            }`}
                          >
                            {wishlistSummaryText}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {previewItems.length > 0 && (
                          <div className="hidden min-[380px]:flex items-center -space-x-2 rtl:space-x-reverse">
                            {previewItems.map((item) => (
                              <span
                                key={`mob-wl-${item.id}`}
                                className="w-7 h-7 rounded-md overflow-hidden border border-[#121417] dark:border-[#2A2E35] bg-[#242932] shrink-0"
                              >
                                <ResilientImage
                                  src={item.image}
                                  alt=""
                                  aria-hidden="true"
                                  className="w-full h-full object-cover"
                                />
                              </span>
                            ))}
                          </div>
                        )}
                        <span
                          className={`inline-flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap ${
                            count > 0
                              ? 'text-[#F2B766]'
                              : 'text-[#9A5B13] dark:text-[#F2B766]'
                          }`}
                        >
                          <span>{copy.wishlistOpenAction}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" aria-hidden="true" />
                        </span>
                      </div>
                    </button>

                    {/* Primary Main Sections: Portfolio, Leadership, Contact */}
                    <div>
                      <div className="px-1 mb-2 text-xs font-medium text-[#525866] dark:text-[#A8AFB9]">
                        {copy.mainSectionsHeading}
                      </div>
                      <nav aria-label={copy.mainSectionsHeading} className="space-y-2">
                        {primaryItems.map((item) => {
                          const isActive = activePrimary === item.key;
                          const Icon = item.Icon;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => handleJump(item.sectionId, item.key)}
                              aria-current={isActive ? 'location' : undefined}
                              className={`w-full min-h-[60px] px-3.5 py-3 rounded-xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                                isActive
                                  ? 'bg-[#FAF7F0] dark:bg-[#211C14] border-[#9A5B13]/55 dark:border-[#D69E56]/55 text-[#121417] dark:text-[#F7F7F4]'
                                  : 'bg-white dark:bg-[#171A20] border-[#E3E2DC] dark:border-[#2A2E35] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13]/50 dark:hover:border-[#D69E56]/50'
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    isActive
                                      ? 'bg-[#9A5B13] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                                      : 'bg-[#F2F1EC] dark:bg-[#22262E] text-[#9A5B13] dark:text-[#F2B766]'
                                  }`}
                                >
                                  <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 text-sm font-semibold leading-snug">
                                    <span className="font-mono text-[11px] font-medium tabular-nums text-[#7A808C] dark:text-[#8E96A4]">
                                      {item.index}.
                                    </span>
                                    <span className="truncate">{item.label}</span>
                                    {isActive && (
                                      <span className="text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766] whitespace-nowrap">
                                        · {copy.activeLabel}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-[#525866] dark:text-[#A8AFB9] truncate mt-0.5">
                                    {item.description}
                                  </div>
                                </div>
                              </div>
                              <ChevronRight
                                className={`w-4 h-4 shrink-0 rtl:rotate-180 ${
                                  isActive
                                    ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                    : 'text-[#8E94A0] dark:text-[#6F7682]'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                      </nav>
                    </div>

                    {/* Hairline Divider + Compact Secondary Overview Links */}
                    <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#252931]">
                      <div className="px-1 mb-2 text-xs font-medium text-[#525866] dark:text-[#A8AFB9]">
                        {copy.moreSectionsHeading}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {secondaryItems.map((link) => {
                          const Icon = link.Icon;
                          return (
                            <button
                              key={link.sectionId}
                              type="button"
                              onClick={() => handleJump(link.sectionId)}
                              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#E3E2DC] dark:border-[#2A2E35] bg-white/80 dark:bg-[#171A20] text-[#121417] dark:text-[#E6E8EC] hover:border-[#9A5B13] dark:hover:border-[#D69E56] flex items-center gap-2 text-xs font-medium text-start transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                            >
                              <Icon
                                className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{link.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* All CompactSectionHub Tab Quick-Navigation Groups */}
                    <nav
                      aria-label={copy.hubsHeading}
                      className="pt-4 border-t border-[#E3E2DC] dark:border-[#252931] space-y-3.5"
                    >
                      <div className="px-1 text-xs font-medium text-[#525866] dark:text-[#A8AFB9]">
                        {copy.hubsHeading}
                      </div>

                      {hubNavGroups.map((group) => {
                        const activeTabId = activeHubTabs?.[group.id];
                        const isOddCount = group.tabs.length % 2 === 1;
                        return (
                          <div key={group.id} className="space-y-1.5">
                            <div className="px-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#9A5B13] dark:text-[#F2B766]">
                              {group.title}
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {group.tabs.map((tab, idx) => {
                                const Icon = tab.Icon;
                                const isActiveTab = activeTabId === tab.tabId;
                                const spanFullRow = isOddCount && idx === group.tabs.length - 1;
                                return (
                                  <button
                                    key={tab.sectionId}
                                    type="button"
                                    onClick={() => handleJump(tab.sectionId)}
                                    aria-current={isActiveTab ? 'true' : undefined}
                                    className={`min-h-[44px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs text-start transition-colors cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                                      spanFullRow ? 'col-span-2' : ''
                                    } ${
                                      isActiveTab
                                        ? 'border-[#9A5B13]/60 dark:border-[#D69E56]/60 border-s-[3px] border-s-[#9A5B13] dark:border-s-[#F2B766] bg-[#FAF7F0] dark:bg-[#211C14] text-[#9A5B13] dark:text-[#F2B766] font-semibold'
                                        : 'border-[#E3E2DC] dark:border-[#2A2E35] bg-white/80 dark:bg-[#171A20] text-[#121417] dark:text-[#E6E8EC] hover:border-[#9A5B13] dark:hover:border-[#D69E56] font-medium'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-2 min-w-0">
                                      <Icon
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          isActiveTab
                                            ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                            : 'text-[#9A5B13]/85 dark:text-[#D69E56]/85'
                                        }`}
                                        aria-hidden="true"
                                      />
                                      <span className="truncate">{tab.label}</span>
                                    </span>
                                    {tab.countText && (
                                      <span
                                        dir="ltr"
                                        className={`font-mono text-[10px] tabular-nums shrink-0 ${
                                          isActiveTab
                                            ? 'text-[#9A5B13] dark:text-[#F2B766]'
                                            : 'text-[#6B7280] dark:text-[#8E96A4]'
                                        }`}
                                      >
                                        {tab.countText}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </nav>

                    {/* Display, Currency & Language Controls */}
                    <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#252931] space-y-2">
                      <div className="px-1 text-xs font-medium text-[#525866] dark:text-[#A8AFB9]">
                        {copy.preferencesHeading}
                      </div>
                      <ThemeToggle showFullLabel />
                      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
                        <GlobalCurrencySwitcher variant="dropdown" fullWidth placement="up" />
                        <LanguageSwitcher fullWidth placement="up" />
                      </div>
                      <PWAInstallButton variant="drawer" />
                      {onOpenClientPortal && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            window.setTimeout(() => onOpenClientPortal(), 90);
                          }}
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-[#9A5B13]/50 dark:border-[#D69E56]/50 bg-white dark:bg-[#1C2027] text-[#121417] dark:text-[#F2B766] hover:border-[#9A5B13] inline-flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                        >
                          <ShieldCheck
                            className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {language === 'hi'
                              ? 'क्लाइंट पोर्टल खोलें'
                              : language === 'ar'
                                ? 'فتح بوابة العملاء'
                                : 'Open Client Portal'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pinned Bottom Action Bar (Thumb Zone) */}
                  <div className="px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-[#E3E2DC] dark:border-[#252931] bg-[#FCFBF8] dark:bg-[#15181C] flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        window.setTimeout(() => onOpenLiveChat(), 90);
                      }}
                      className="min-h-[48px] px-3.5 rounded-lg border border-[#D9D8D0] dark:border-[#2F343E] bg-white dark:bg-[#1C2027] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] inline-flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      <MessageSquare
                        className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766]"
                        aria-hidden="true"
                      />
                      <span>{copy.liveChatLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        window.setTimeout(() => onRequestConsultation(), 90);
                      }}
                      className="flex-1 min-h-[48px] px-4 rounded-lg bg-[#121417] dark:bg-[#D69E56] hover:bg-[#272B30] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap truncate transition-colors active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13]"
                    >
                      <span className="truncate">{t.nav.requestConsultation}</span>
                    </button>
                  </div>
                </motion.section>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      {/* Fixed One-Handed Mobile Bottom Thumb Dock */}
      <nav
        dir={dir}
        aria-label={copy.dockAria}
        onTouchStart={handleBarTouchStart}
        onTouchEnd={handleBarTouchEnd}
        className={`lg:hidden fixed bottom-0 inset-x-0 z-[41] print:hidden bg-[#F7F7F4]/95 dark:bg-[#121417]/95 backdrop-blur-md border-t border-[#DCDAD2] dark:border-[#2A2E35] shadow-[0_-6px_22px_-8px_rgba(18,20,23,0.18)] dark:shadow-[0_-8px_26px_-8px_rgba(0,0,0,0.65)] pb-[env(safe-area-inset-bottom)] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          hideDock ? 'translate-y-full pointer-events-none' : 'translate-y-0'
        }`}
      >
        <div className="grid grid-cols-5 items-stretch h-14 max-w-xl mx-auto px-1">
          {primaryItems.map((item) => {
            const isActive = activePrimary === item.key && !isOpen;
            const Icon = item.Icon;
            return (
              <button
                key={`dock-${item.key}`}
                type="button"
                onClick={() => handleJump(item.sectionId, item.key)}
                aria-current={isActive ? 'location' : undefined}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] ${
                  isActive
                    ? 'text-[#9A5B13] dark:text-[#F2B766]'
                    : 'text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[2px] rounded-b-full bg-[#9A5B13] dark:bg-[#F2B766]"
                  />
                )}
                <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Direct Wishlist Tab with Live Active Count */}
          <button
            type="button"
            onClick={handleOpenWishlist}
            aria-label={`${copy.wishlistTitle} (${count})`}
            aria-expanded={isSidebarOpen}
            className="relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-[#F7F7F4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13]"
          >
            <span className="relative inline-flex items-center justify-center">
              <motion.span
                key={`dock-heart-${count}`}
                initial={prefersReducedMotion ? false : { scale: 1.24 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.18 }}
                className="inline-flex"
              >
                <Heart
                  className={`w-[18px] h-[18px] shrink-0 ${
                    count > 0
                      ? 'fill-[#C9414A] text-[#C9414A] dark:fill-[#E05A63] dark:text-[#E05A63]'
                      : ''
                  }`}
                  aria-hidden="true"
                />
              </motion.span>
              <span
                className={`absolute -top-1.5 -end-3 min-w-[16px] h-4 px-1 rounded-full font-mono text-[9px] font-bold tabular-nums leading-none inline-flex items-center justify-center ${
                  count > 0
                    ? 'bg-[#121417] dark:bg-[#D69E56] text-[#F2B766] dark:text-[#121417] ring-1 ring-[#F7F7F4] dark:ring-[#121417]'
                    : 'bg-[#E5E3DC] dark:bg-[#262B33] text-[#525866] dark:text-[#A8AFB9]'
                }`}
              >
                {formattedBadgeCount}
              </span>
            </span>
            <span
              className={`text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap truncate max-w-full ${
                count > 0 ? 'text-[#121417] dark:text-[#F7F7F4]' : ''
              }`}
            >
              {copy.wishlistShort}
            </span>
          </button>

          {/* Bottom Drawer Menu Trigger */}
          <button
            type="button"
            onClick={() => (isOpen ? onClose() : onOpen())}
            aria-expanded={isOpen}
            aria-controls="mobile-bottom-navigation-drawer"
            aria-label={isOpen ? copy.closeAria : copy.openMenuAria}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] ${
              isOpen
                ? 'text-[#9A5B13] dark:text-[#F2B766]'
                : 'text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
            }`}
          >
            {isOpen && (
              <span
                aria-hidden="true"
                className="absolute top-0 inset-x-3 h-[2px] rounded-b-full bg-[#9A5B13] dark:bg-[#F2B766]"
              />
            )}
            <span className="inline-flex items-center justify-center">
              {isOpen ? (
                <X className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
              ) : (
                <span className="relative inline-flex items-center justify-center">
                  <Menu className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <ChevronUp
                    className="w-2.5 h-2.5 absolute -top-2 text-[#9A5B13] dark:text-[#D69E56]"
                    aria-hidden="true"
                  />
                </span>
              )}
            </span>
            <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap truncate max-w-full">
              {copy.openMenuLabel}
            </span>
          </button>
        </div>
      </nav>

      {drawerPortal}
    </>
  );
}
