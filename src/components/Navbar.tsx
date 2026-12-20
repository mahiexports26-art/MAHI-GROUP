import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { CatalogItem, DivisionId } from '../data/enterpriseData';
import { ScrollSpyTarget, useScrollSpy } from '../hooks/useScrollSpy';
import { useLanguage } from '../i18n/LanguageContext';
import { AmbientMusicPlayer } from './AmbientMusicPlayer';
import { BrandHighlightText } from './BrandHighlightText';
import { GlobalCurrencySwitcher } from './CurrencySwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NavbarSearchBar } from './NavbarSearchBar';
import { PWAInstallButton } from './PWAInstallButton';
import { ReadingOrientationStrip } from './ScrollProgressBar';
import { ThemeToggle } from './ThemeToggle';
import { VoiceCommandControl } from './VoiceCommandControl';

interface NavbarProps {
  onRequestConsultation: () => void;
  onCareers?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onSearchDivision: (division: DivisionId) => void;
  onSearchDivisionCatalog: (division: DivisionId) => void;
  onInspectCatalogItem?: (item: CatalogItem) => void;
  onInquireCatalogItem?: (item: CatalogItem) => void;
  onApplyForJob: (jobTitle?: string) => void;
  isMobileDrawerOpen?: boolean;
  onToggleMobileDrawer?: () => void;
  externalSearchSignal?: number;
  onOpenClientPortal?: () => void;
  isPortalAuthenticated?: boolean;
}

interface NavLinkConfig {
  label: string;
  href: string;
  sectionId: string;
  /** Additional section IDs grouped into the same scroll-spy band */
  trackIds?: string[];
  /** Track the enclosing CompactSectionHub wrapper for consistent bounds across tab switches */
  matchHubContainer?: boolean;
  isCareers?: boolean;
}

export function Navbar({
  onRequestConsultation,
  onCareers,
  onNavigateSection,
  onSearchDivision,
  onSearchDivisionCatalog,
  onInspectCatalogItem,
  onInquireCatalogItem,
  onApplyForJob,
  isMobileDrawerOpen,
  onToggleMobileDrawer,
  externalSearchSignal = 0,
  onOpenClientPortal,
  isPortalAuthenticated = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpenSignal, setSearchOpenSignal] = useState(0);
  const [voiceSearchQuery, setVoiceSearchQuery] = useState<{ text: string; seq: number } | null>(null);
  const usesExternalDrawer = typeof onToggleMobileDrawer === 'function';
  const drawerExpanded = usesExternalDrawer ? Boolean(isMobileDrawerOpen) : mobileOpen;
  const effectiveSearchSignal = searchOpenSignal + externalSearchSignal;
  const [hoveredNavHref, setHoveredNavHref] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const compactStripRef = useRef<HTMLElement | null>(null);
  const compactLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const { t, language } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const portalLabel =
    language === 'hi'
      ? 'क्लाइंट पोर्टल'
      : language === 'ar'
        ? 'بوابة العملاء'
        : 'Client Portal';
  const portalShortLabel =
    language === 'hi' ? 'पोर्टल' : language === 'ar' ? 'البوابة' : 'Portal';

  // Ordered to match exact top-to-bottom page flow so the scroll-spy bar glides monotonically
  const navLinks: NavLinkConfig[] = useMemo(
    () => [
      { label: t.nav.divisions, href: '#divisions', sectionId: 'divisions' },
      {
        label: t.nav.catalog,
        href: '#portfolio',
        sectionId: 'portfolio',
        trackIds: ['vehicle-sales'],
      },
      {
        label: t.nav.careers,
        href: '#careers',
        sectionId: 'careers',
        trackIds: ['department-leadership', 'team-directory'],
        matchHubContainer: true,
        isCareers: true,
      },
      {
        label: t.nav.videos,
        href: '#media',
        sectionId: 'media',
        trackIds: ['track-record', 'operations-map', 'client-testimonials', 'reviews'],
        matchHubContainer: true,
      },
      { label: t.nav.contact, href: '#contact', sectionId: 'contact' },
    ],
    [t.nav.divisions, t.nav.catalog, t.nav.careers, t.nav.videos, t.nav.contact]
  );

  const spyTargets: ScrollSpyTarget[] = useMemo(
    () =>
      navLinks.map((link) => ({
        id: link.href,
        sectionIds: [link.sectionId, ...(link.trackIds ?? [])],
        matchHubContainer: link.matchHubContainer,
      })),
    [navLinks]
  );

  const {
    activeId: activeHref,
    sectionProgress,
    isScrolled,
    lockActiveId,
    clearLock,
  } = useScrollSpy({
    targets: spyTargets,
    headerRef,
    strictBounds: true,
    bandPaddingPx: 32,
  });

  // Gently keep the active link horizontally centered in the tablet/mobile navbar strip
  useEffect(() => {
    if (!activeHref) return;
    const strip = compactStripRef.current;
    const activeEl = compactLinkRefs.current[activeHref];
    if (!strip || !activeEl || strip.offsetParent === null) return;

    const stripRect = strip.getBoundingClientRect();
    const linkRect = activeEl.getBoundingClientRect();
    const delta =
      linkRect.left - stripRect.left - (stripRect.width / 2 - linkRect.width / 2);
    if (Math.abs(delta) < 12) return;

    strip.scrollTo({
      left: strip.scrollLeft + delta,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [activeHref, prefersReducedMotion]);

  const handleNavLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    link: NavLinkConfig,
    closeDrawer = false
  ) => {
    if (closeDrawer) {
      setMobileOpen(false);
    }

    lockActiveId(link.href, 950);

    if (link.isCareers && onCareers) {
      event.preventDefault();
      onCareers();
      return;
    }

    if (onNavigateSection) {
      event.preventDefault();
      onNavigateSection(link.sectionId);
    }
  };

  const activeBarScale = Math.max(0.18, sectionProgress);
  const activePct = Math.round(sectionProgress * 100);

  const headerLines = [
    `${t.nav.brand.toUpperCase()} · MAHI ENTERPRISES`,
    'NAJMAT GROUP LLC (DUBAI, UAE)',
    'ISO 9001:2015 CERTIFIED',
    t.divisions.items.manpower.name.toUpperCase(),
    t.divisions.items['real-estate'].name.toUpperCase(),
    t.divisions.items['premium-cars'].name.toUpperCase(),
    t.divisions.items.exports.name.toUpperCase(),
    'INDIA · UAE · UK CORRIDOR',
  ];

  return (
    <header
      ref={headerRef}
      data-primary-navbar="true"
      className={`sticky top-0 z-40 pt-[3px] bg-[#F7F7F4]/95 dark:bg-[#121417]/95 backdrop-blur-md border-b border-[#E3E2DC] dark:border-[#2A2E35] transition-[background-color,box-shadow,border-color] duration-200 print:hidden ${
        isScrolled ? 'shadow-[0_6px_20px_-8px_rgba(18,20,23,0.18)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.55)]' : ''
      }`}
    >
      {/* Moving Mahi Group Header Line Strip */}
      <div
        dir="ltr"
        aria-hidden="true"
        className="hidden sm:block relative bg-[#0B0D10] dark-keep-bg text-[#F7F7F4] py-1 overflow-hidden border-b border-[#9A5B13]/45 select-none"
      >
        <div className="flex w-max animate-luxury-marquee">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 shrink-0 pe-6">
              {headerLines.map((line, idx) => (
                <span
                  key={`${dup}-${idx}`}
                  className="inline-flex items-center gap-6 text-[10px] font-mono uppercase tracking-[0.18em] text-[#E6DFD1] whitespace-nowrap"
                >
                  <span>
                    <BrandHighlightText text={line} />
                  </span>
                  <span className="w-1 h-1 rounded-full bg-[#D69E56] shrink-0" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 2xl:px-10 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4 xl:gap-6">
        {/* Zone 1: Brand emblem + wordmark */}
        <a
          href="#top"
          aria-current={activeHref === null ? 'page' : undefined}
          onClick={(e) => {
            clearLock();
            if (onNavigateSection) {
              e.preventDefault();
              onNavigateSection('top');
            }
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-[#121417] dark:text-[#F2B766] whitespace-nowrap min-w-0 shrink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
        >
          <span className="w-7 h-7 rounded-full overflow-hidden bg-black border-2 border-[#D69E56] shrink-0 mahi-logo-animated">
            <img
              src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-110 mahi-logo-img-animated"
            />
          </span>
          <span className="mahi-logo-text-animated transition-colors duration-200 truncate">{t.nav.brand}</span>
        </a>

        {/* Zone 2: Single-line navigation links with live scroll-spy indicator & section progress bar */}
        <nav
          aria-label="Primary"
          onMouseLeave={() => setHoveredNavHref(null)}
          className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-sm font-medium text-[#525866] dark:text-[#A8AFB9]"
        >
          {navLinks.map((link) => {
            const isActive = activeHref === link.href;
            const isHovered = hoveredNavHref === link.href;
            return (
              <a
                key={link.sectionId}
                href={link.href}
                data-nav-section={link.sectionId}
                data-active={isActive ? 'true' : 'false'}
                aria-current={isActive ? 'location' : undefined}
                onMouseEnter={() => setHoveredNavHref(link.href)}
                onFocus={() => setHoveredNavHref(link.href)}
                onBlur={() => setHoveredNavHref(null)}
                onClick={(e) => handleNavLinkClick(e, link)}
                className={`relative px-2.5 xl:px-3 py-2 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  isActive
                    ? 'text-[#8A4F0E] dark:text-[#F2B766] font-semibold'
                    : 'hover:text-[#121417] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-scrollspy-bg"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 36 }
                    }
                    aria-hidden="true"
                    className="absolute inset-0 z-0 rounded-md bg-[#9A5B13]/12 dark:bg-[#F2B766]/16 border border-[#9A5B13]/35 dark:border-[#F2B766]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] dark:shadow-none"
                  />
                )}

                <span className="relative z-10">{link.label}</span>

                {/* Active Scroll-Spy Sliding Underline with Live In-Section Progress Fill */}
                {isActive && (
                  <motion.span
                    layoutId="navbar-sliding-bar"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute bottom-0 inset-x-2 z-10 h-[2.5px] rounded-full bg-[#9A5B13]/25 dark:bg-[#F2B766]/25 overflow-hidden"
                    aria-hidden="true"
                  >
                    <motion.span
                      animate={{ scaleX: activeBarScale }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.14, ease: 'easeOut' }
                      }
                      className="block w-full h-full origin-left rtl:origin-right rounded-full bg-[#9A5B13] dark:bg-[#F2B766] will-change-transform"
                    />
                  </motion.span>
                )}

                {/* Independent subtle hover underline (never hides the active scroll-spy indicator) */}
                {!isActive && isHovered && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-2.5 h-[2px] rounded-full bg-[#121417]/25 dark:bg-white/30"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Quick search + Visible Theme toggle + Language switcher + 1 primary action */}
        <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
          <NavbarSearchBar
            onSelectDivision={onSearchDivision}
            onSelectDivisionCatalog={onSearchDivisionCatalog}
            onSelectLeadership={(sectionId) => {
              if (onNavigateSection) {
                onNavigateSection(sectionId);
              } else {
                document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
            onInspectCatalogItem={onInspectCatalogItem}
            onInquireCatalogItem={onInquireCatalogItem}
            onGoToCareers={() => (onCareers ? onCareers() : undefined)}
            onApplyForJob={onApplyForJob}
            onGoToContact={onRequestConsultation}
            openSignal={effectiveSearchSignal}
            externalVoiceQuery={voiceSearchQuery}
          />
          <div className="hidden md:inline-flex lg:hidden xl:inline-flex items-center">
            <VoiceCommandControl
              onNavigateSection={(sectionId) => {
                if (onNavigateSection) {
                  onNavigateSection(sectionId);
                  return;
                }
                if (sectionId === 'top') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              onSelectDivisionCatalog={onSearchDivisionCatalog}
              onVoiceSearchQuery={(spoken) =>
                setVoiceSearchQuery((prev) => ({ text: spoken, seq: (prev?.seq ?? 0) + 1 }))
              }
            />
          </div>
          <div className="hidden xl:inline-flex items-center">
            <AmbientMusicPlayer />
          </div>
          <div className="inline-flex items-center">
            <ThemeToggle />
          </div>
          <div className="hidden md:inline-flex items-center">
            <GlobalCurrencySwitcher variant="navbar-toggle" />
          </div>
          <div className="hidden sm:inline-flex items-center">
            <LanguageSwitcher />
          </div>
          <div className="hidden xl:inline-flex items-center">
            <PWAInstallButton variant="navbar" />
          </div>

          {onOpenClientPortal && (
            <button
              type="button"
              onClick={onOpenClientPortal}
              aria-label={portalLabel}
              title={portalLabel}
              className={`hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 xl:px-3 py-2 min-h-[38px] rounded-md border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                isPortalAuthenticated
                  ? 'border-[#126032]/60 dark:border-[#6EE7A8]/55 bg-[#EDF7F1] dark:bg-[#0F271A] text-[#126032] dark:text-[#6EE7A8]'
                  : 'border-[#D9D8D0] dark:border-[#343942] bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
              }`}
            >
              {isPortalAuthenticated ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">{portalShortLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRequestConsultation}
            className="hidden sm:inline-flex items-center justify-center px-3.5 xl:px-4 py-2 min-h-[40px] text-xs font-semibold text-white dark:text-[#121417] bg-[#121417] dark:bg-[#D69E56] hover:bg-[#272B30] dark:hover:bg-[#E5B06B] rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] animate-cta-pulse"
          >
            {t.nav.requestConsultation}
          </button>

          <button
            type="button"
            onClick={() => {
              if (onToggleMobileDrawer) {
                onToggleMobileDrawer();
              } else {
                setMobileOpen((prev) => !prev);
              }
            }}
            aria-expanded={drawerExpanded}
            aria-controls={usesExternalDrawer ? 'mobile-bottom-navigation-drawer' : undefined}
            aria-label={drawerExpanded ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#121417] dark:text-[#F7F7F4] hover:bg-[#EBEAE4] dark:hover:bg-[#1E2228] rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
          >
            {drawerExpanded ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Compact Tablet Scroll-Spy Link Strip (hidden on phones to stay within sticky height budget) */}
      <nav
        ref={compactStripRef}
        aria-label="Section navigation"
        className="hidden md:block lg:hidden border-t border-[#E3E2DC]/80 dark:border-[#242830] bg-[#FAF9F5]/95 dark:bg-[#14171C]/95 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 flex items-center gap-1 h-9 w-max min-w-full">
          {navLinks.map((link) => {
            const isActive = activeHref === link.href;
            return (
              <a
                key={`compact-${link.sectionId}`}
                ref={(node) => {
                  compactLinkRefs.current[link.href] = node;
                }}
                href={link.href}
                data-nav-section={link.sectionId}
                data-active={isActive ? 'true' : 'false'}
                aria-current={isActive ? 'location' : undefined}
                onClick={(e) => handleNavLinkClick(e, link)}
                className={`relative inline-flex items-center px-2.5 h-full text-xs whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] ${
                  isActive
                    ? 'text-[#8A4F0E] dark:text-[#F2B766] font-semibold'
                    : 'text-[#525866] dark:text-[#A8AFB9] font-medium hover:text-[#121417] dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-compact-scrollspy-bg"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 36 }
                    }
                    aria-hidden="true"
                    className="absolute inset-x-0.5 inset-y-1 rounded bg-[#9A5B13]/10 dark:bg-[#F2B766]/14"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="navbar-compact-sliding-bar"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-1.5 h-[2px] rounded-full bg-[#9A5B13]/25 dark:bg-[#F2B766]/25 overflow-hidden"
                  >
                    <motion.span
                      animate={{ scaleX: activeBarScale }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.14, ease: 'easeOut' }
                      }
                      className="block w-full h-full origin-left rtl:origin-right rounded-full bg-[#9A5B13] dark:bg-[#F2B766]"
                    />
                  </motion.span>
                )}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Bottom Moving Gold Header Accent Line */}
      <div
        aria-hidden="true"
        className="relative h-[2px] w-full bg-[#E3E2DC]/60 dark:bg-[#2A2E35] overflow-hidden"
      >
        <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#9A5B13] dark:via-[#F2B766] to-transparent animate-header-line-reverse" />
      </div>

      {/* Top-of-Viewport Section Reading Progress Orientation Strip */}
      <ReadingOrientationStrip />

      {/* Fallback Mobile / Tablet Dropdown (only when external bottom drawer isn't mounted) */}
      {!usesExternalDrawer && mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden bg-[#F7F7F4] dark:bg-[#121417] border-t border-[#E3E2DC] dark:border-[#2A2E35] px-4 py-4 space-y-1.5"
        >
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setSearchOpenSignal((prev) => prev + 1);
            }}
            className="w-full mb-2 flex items-center gap-2.5 px-3 py-2.5 rounded-md bg-[#EBEAE4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#2E333C] text-xs text-[#525866] dark:text-[#A8AFB9] hover:border-[#9A5B13] dark:hover:border-[#D69E56] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.search.placeholder}</span>
          </button>
          {navLinks.map((link) => {
            const isActive = activeHref === link.href;
            return (
              <a
                key={link.sectionId}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                onClick={(e) => handleNavLinkClick(e, link, true)}
                className={`flex items-center justify-between gap-3 py-2.5 px-3 text-sm rounded-md transition-colors whitespace-nowrap border-s-[3px] ${
                  isActive
                    ? 'border-[#9A5B13] dark:border-[#F2B766] bg-[#FAF7F0] dark:bg-[#221D15] text-[#9A5B13] dark:text-[#F2B766] font-semibold'
                    : 'border-transparent font-medium text-[#121417] dark:text-[#F7F7F4] hover:bg-[#EBEAE4] dark:hover:bg-[#1E2228]'
                }`}
              >
                <span>{link.label}</span>
                {isActive && (
                  <span className="font-mono text-[11px] font-semibold tabular-nums opacity-90">
                    {activePct}%
                  </span>
                )}
              </a>
            );
          })}
          <div className="pt-2 space-y-2">
            <ThemeToggle showFullLabel />
            <GlobalCurrencySwitcher variant="dropdown" fullWidth />
            <LanguageSwitcher fullWidth />
            <PWAInstallButton variant="drawer" />
          </div>
          {onOpenClientPortal && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenClientPortal();
              }}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-md border border-[#9A5B13]/55 dark:border-[#D69E56]/55 bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F2B766] hover:border-[#9A5B13] transition-colors cursor-pointer"
            >
              {isPortalAuthenticated ? (
                <ShieldCheck className="w-4 h-4 text-[#126032] dark:text-[#6EE7A8]" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
              )}
              <span>{portalLabel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onRequestConsultation();
            }}
            className="w-full mt-2 px-4 py-3 min-h-[44px] text-sm font-semibold text-white dark:text-[#121417] bg-[#121417] dark:bg-[#D69E56] hover:bg-[#272B30] dark:hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap cursor-pointer animate-cta-pulse"
          >
            {t.nav.requestConsultation}
          </button>
        </nav>
      )}
    </header>
  );
}
