import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Compass,
  FileText,
  Globe,
  Layers,
  ListTree,
  MapPin,
  MessageSquareQuote,
  PhoneCall,
  PlaySquare,
  QrCode,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { estimateSectionReadMinutes } from '../utils/readingTime';

interface QuickLinksMenuProps {
  isLiveChatOpen?: boolean;
  onJumpToSection?: (id: string) => void;
}

type SectionKey =
  | 'leadership'
  | 'departmentLeadership'
  | 'teamDirectory'
  | 'divisions'
  | 'portfolio'
  | 'media'
  | 'trackRecord'
  | 'operationsMap'
  | 'testimonials'
  | 'reviews'
  | 'isoCerts'
  | 'exportCerts'
  | 'brochure'
  | 'careers'
  | 'qrAccess'
  | 'contact';

interface QuickSectionItem {
  id: string;
  index: string;
  sectionKey?: SectionKey;
  Icon: LucideIcon;
  isTop?: boolean;
}

const QUICK_SECTIONS: QuickSectionItem[] = [
  { id: 'top', index: '00', Icon: Compass, isTop: true },
  { id: 'leadership', index: '01', sectionKey: 'leadership', Icon: FileText },
  { id: 'department-leadership', index: '02', sectionKey: 'departmentLeadership', Icon: UserCheck },
  { id: 'team-directory', index: '03', sectionKey: 'teamDirectory', Icon: Users },
  { id: 'divisions', index: '04', sectionKey: 'divisions', Icon: Building2 },
  { id: 'portfolio', index: '05', sectionKey: 'portfolio', Icon: Layers },
  { id: 'media', index: '06', sectionKey: 'media', Icon: PlaySquare },
  { id: 'track-record', index: '07', sectionKey: 'trackRecord', Icon: TrendingUp },
  { id: 'operations-map', index: '08', sectionKey: 'operationsMap', Icon: MapPin },
  { id: 'client-testimonials', index: '09', sectionKey: 'testimonials', Icon: MessageSquareQuote },
  { id: 'iso-certificate', index: '10', sectionKey: 'isoCerts', Icon: ShieldCheck },
  { id: 'export-certifications', index: '11', sectionKey: 'exportCerts', Icon: Globe },
  { id: 'brochure', index: '12', sectionKey: 'brochure', Icon: Award },
  { id: 'careers', index: '13', sectionKey: 'careers', Icon: Briefcase },
  { id: 'qr-access', index: '14', sectionKey: 'qrAccess', Icon: QrCode },
  { id: 'contact', index: '15', sectionKey: 'contact', Icon: PhoneCall },
];

export function QuickLinksMenu({ isLiveChatOpen = false, onJumpToSection }: QuickLinksMenuProps) {
  const { language, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('top');
  const [sectionMinutes, setSectionMinutes] = useState<Record<string, number>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isRtl = language === 'ar';

  useEffect(() => {
    let rafId = 0;

    const updateActiveSection = () => {
      const anchorY = window.scrollY + Math.min(240, window.innerHeight * 0.3);
      let current = 'top';

      for (const item of QUICK_SECTIONS) {
        if (item.isTop) continue;
        const el = document.getElementById(item.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (anchorY >= top) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      const nextMap: Record<string, number> = {};
      for (const item of QUICK_SECTIONS) {
        if (item.isTop) continue;
        const el = document.getElementById(item.id);
        if (el) {
          nextMap[item.id] = estimateSectionReadMinutes(el);
        }
      }
      setSectionMinutes(nextMap);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, language]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === 'q') {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen]);

  const handleJumpTo = (id: string) => {
    setIsOpen(false);
    if (onJumpToSection) {
      onJumpToSection(id);
      return;
    }
    if (id === 'top') {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
      return;
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  if (isLiveChatOpen) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      className="hidden md:flex fixed top-1/2 -translate-y-1/2 end-3 sm:end-5 z-40 print:hidden items-center"
    >
      <AnimatePresence>
        {isOpen && (
          <motion.nav
            id="quick-links-drawer"
            aria-label={t.quickLinks.menuTitle}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, x: isRtl ? -12 : 12, scale: 0.98 }
            }
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: isRtl ? -10 : 10, scale: 0.98 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.01 }
                : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
            }
            className="me-2.5 w-[280px] sm:w-[310px] max-w-[calc(100vw-4.5rem)] max-h-[72vh] flex flex-col rounded-xl bg-white/95 dark:bg-[#16191D]/95 backdrop-blur-md border border-[#D9D8D0] dark:border-[#2E343D] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FCFBF8] dark:bg-[#121519] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <div className="font-display text-xs font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
                  {t.quickLinks.menuTitle}
                </div>
                <div className="text-[11px] text-[#525866] dark:text-[#CBD1DB] truncate">
                  {t.quickLinks.menuSubtitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t.quickLinks.closeAria}
                className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Links List */}
            <ul className="p-2 overflow-y-auto space-y-1 flex-1">
              {QUICK_SECTIONS.map((item) => {
                const isActive = activeId === item.id;
                const label = item.isTop
                  ? t.quickLinks.topLabel
                  : t.readingProgress.sections[item.sectionKey!];
                const minutes = sectionMinutes[item.id];
                const Icon = item.Icon;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleJumpTo(item.id)}
                      aria-current={isActive ? 'location' : undefined}
                      className={`w-full text-start px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        isActive
                          ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] font-semibold'
                          : 'text-[#4B515C] dark:text-[#DCE0E8] hover:bg-[#F7F7F4] dark:hover:bg-[#20242C] hover:text-[#121417] dark:hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive
                              ? 'text-[#F2B766] dark:text-[#121417]'
                              : 'text-[#9A5B13] dark:text-[#F2B766]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-[10px] opacity-75 tabular-nums shrink-0">
                          {item.index}
                        </span>
                        <span className="truncate">{label}</span>
                      </span>

                      {minutes !== undefined && (
                        <span
                          className={`font-mono text-[10px] tabular-nums shrink-0 ${
                            isActive
                              ? 'text-[#F2B766] dark:text-[#121417]/80'
                              : 'text-[#7A808C] dark:text-[#9CA3AF]'
                          }`}
                        >
                          ~{minutes}
                          {t.readingProgress.compactMinSuffix}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Footer hint */}
            <div className="px-3.5 py-2 border-t border-[#E3E2DC] dark:border-[#2A2E35] bg-[#FAF9F5] dark:bg-[#121519] flex items-center justify-between text-[10px] font-mono text-[#525866] dark:text-[#9CA3AF] shrink-0">
              <span>{t.nav.brand}</span>
              <span>{t.quickLinks.shortcutHint}</span>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Compact Floating Trigger Dock */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="quick-links-drawer"
        aria-label={isOpen ? t.quickLinks.closeAria : t.quickLinks.openAria}
        title={t.quickLinks.openAria}
        className={`group flex flex-col items-center justify-center gap-1.5 px-2 py-3 min-w-[40px] rounded-lg border shadow-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
          isOpen
            ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] border-[#9A5B13] dark:border-[#D69E56]'
            : 'bg-white/95 dark:bg-[#16191D]/95 text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#2E343D] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
        }`}
      >
        <ListTree
          className={`w-4 h-4 shrink-0 ${
            isOpen
              ? 'text-[#F2B766] dark:text-[#121417]'
              : 'text-[#9A5B13] dark:text-[#F2B766]'
          }`}
          aria-hidden="true"
        />
        <span className="hidden sm:inline font-mono text-[10px] font-semibold uppercase tracking-wider [writing-mode:vertical-rl] rotate-180 whitespace-nowrap">
          {t.quickLinks.triggerLabel}
        </span>
      </button>
    </div>
  );
}
