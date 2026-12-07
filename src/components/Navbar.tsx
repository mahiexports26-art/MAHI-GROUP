import { useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { CatalogItem, DivisionId } from '../data/enterpriseData';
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
}

interface NavLinkConfig {
  label: string;
  href: string;
  sectionId: string;
  /** Additional section IDs grouped inside the same CompactSectionHub band */
  hubFallbackIds?: string[];
  isCareers?: boolean;
}

interface ScrollSpyState {
  activeHref: string | null;
  sectionProgress: number; // 0..1 within active section band
  isScrolled: boolean;
}

/**
 * Resolves the visible DOM container for a section anchor, handling
 * zero-height inactive anchor spans rendered by CompactSectionHub.
 */
function resolveTrackedElement(link: NavLinkConfig): HTMLElement | null {
  const direct = document.getElementById(link.sectionId);
  if (direct) {
    if (direct.offsetHeight > 0) {
      return direct;
    }
    if (direct.parentElement && direct.parentElement.offsetHeight > 0) {
      return direct.parentElement;
    }
  }
  if (link.hubFallbackIds) {
    for (const fallbackId of link.hubFallbackIds) {
      const candidate = document.getElementById(fallbackId);
      if (candidate && candidate.offsetHeight > 0) {
        return candidate;
      }
    }
  }
  return null;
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
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpenSignal, setSearchOpenSignal] = useState(0);
  const [voiceSearchQuery, setVoiceSearchQuery] = useState<{ text: string; seq: number } | null>(null);
  const usesExternalDrawer = typeof onToggleMobileDrawer === 'function';
  const drawerExpanded = usesExternalDrawer ? Boolean(isMobileDrawerOpen) : mobileOpen;
  const effectiveSearchSignal = searchOpenSignal + externalSearchSignal;
  const [spyState, setSpyState] = useState<ScrollSpyState>({
    activeHref: null,
    sectionProgress: 0,
    isScrolled: false,
  });
  const [hoveredNavHref, setHoveredNavHref] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const clickLockRef = useRef<{ href: string; until: number } | null>(null);
  const { t, language } = useLanguage();
  const isRtl = language === 'ar';
  const prefersReducedMotion = useReducedMotion();

  // Ordered to match exact top-to-bottom page flow so the scroll-spy bar glides monotonically
  const navLinks: NavLinkConfig[] = useMemo(
    () => [
      { label: t.nav.divisions, href: '#divisions', sectionId: 'divisions' },
      { label: t.nav.catalog, href: '#portfolio', sectionId: 'portfolio' },
      {
        label: t.nav.careers,
        href: '#careers',
        sectionId: 'careers',
        hubFallbackIds: ['department-leadership', 'team-directory'],
        isCareers: true,
      },
      {
        label: t.nav.videos,
        href: '#media',
        sectionId: 'media',
        hubFallbackIds: ['track-record', 'operations-map', 'client-testimonials', 'reviews'],
      },
      { label: t.nav.contact, href: '#contact', sectionId: 'contact' },
    ],
    [t.nav.divisions, t.nav.catalog, t.nav.careers, t.nav.videos, t.nav.contact]
  );

  useEffect(() => {
    let rafId = 0;

    const computeScrollSpy = () => {
      const scrollY = window.scrollY;
      const isScrolled = scrollY > 12;
      const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 98;
      const probeY = scrollY + headerHeight + Math.min(140, window.innerHeight * 0.22);

      const docHeight = document.documentElement.scrollHeight;
      const nearBottom = scrollY + window.innerHeight >= docHeight - 48;

      const bands = navLinks
        .map((link) => {
          const el = resolveTrackedElement(link);
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          const top = rect.top + scrollY;
          const height = Math.max(1, rect.height);
          return { href: link.href, top, bottom: top + height, height };
        })
        .filter((b): b is { href: string; top: number; bottom: number; height: number } => b !== null)
        .sort((a, b) => a.top - b.top);

      let nextHref: string | null = null;
      let nextProgress = 0;

      if (bands.length > 0) {
        if (nearBottom) {
          const last = bands[bands.length - 1];
          nextHref = last.href;
          nextProgress = 1;
        } else if (probeY < bands[0].top) {
          // Still inside Hero / Trust / MD Profile band above the first nav section
          nextHref = null;
          nextProgress = 0;
        } else {
          let activeBandIndex = 0;
          for (let i = 0; i < bands.length; i += 1) {
            if (probeY >= bands[i].top) {
              activeBandIndex = i;
            }
          }
          const band = bands[activeBandIndex];
          const nextBand = bands[activeBandIndex + 1];
          const spanEnd = nextBand ? nextBand.top : Math.max(band.bottom, docHeight - window.innerHeight * 0.5);
          const spanLen = Math.max(1, spanEnd - band.top);
          nextHref = band.href;
          nextProgress = Math.min(1, Math.max(0, (probeY - band.top) / spanLen));
        }
      }

      // Respect temporary click lock while smooth-scrolling to a chosen nav link
      const lock = clickLockRef.current;
      if (lock) {
        if (Date.now() < lock.until && nextHref !== lock.href) {
          nextHref = lock.href;
          nextProgress = 0.25;
        } else {
          clickLockRef.current = null;
        }
      }

      setSpyState((prev) => {
        const prevPct = Math.round(prev.sectionProgress * 100);
        const nextPct = Math.round(nextProgress * 100);
        if (
          prev.activeHref === nextHref &&
          prev.isScrolled === isScrolled &&
          prevPct === nextPct
        ) {
          return prev;
        }
        return {
          activeHref: nextHref,
          sectionProgress: nextProgress,
          isScrolled,
        };
      });
    };

    const scheduleUpdate = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(computeScrollSpy);
    };

    const cancelClickLockOnManualInput = () => {
      clickLockRef.current = null;
    };

    computeScrollSpy();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('wheel', cancelClickLockOnManualInput, { passive: true });
    window.addEventListener('touchstart', cancelClickLockOnManualInput, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => scheduleUpdate())
        : null;
    if (resizeObserver && document.body) {
      resizeObserver.observe(document.body);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('wheel', cancelClickLockOnManualInput);
      window.removeEventListener('touchstart', cancelClickLockOnManualInput);
      resizeObserver?.disconnect();
    };
  }, [navLinks]);

  const handleNavLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    link: NavLinkConfig,
    closeDrawer = false
  ) => {
    if (closeDrawer) {
      setMobileOpen(false);
    }

    clickLockRef.current = { href: link.href, until: Date.now() + 750 };
    setSpyState((prev) => ({ ...prev, activeHref: link.href, sectionProgress: 0.22 }));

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

  const { activeHref, sectionProgress, isScrolled } = spyState;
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
      className={`sticky top-0 z-40 pt-[3px] bg-[#F7F7F4]/95 dark:bg-[#121417]/95 backdrop-blur-md border-b border-[#E3E2DC] dark:border-[#2A2E35] transition-[background-color,box-shadow,border-color] duration-200 print:hidden ${
        isScrolled ? 'shadow-[0_6px_20px_-8px_rgba(18,20,23,0.18)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.55)]' : ''
      }`}
    >
      {/* Moving Mahi Group Header Line Strip */}
      <div
        dir="ltr"
        aria-hidden="true"
        className="relative bg-[#0B0D10] dark-keep-bg text-[#F7F7F4] py-1 overflow-hidden border-b border-[#9A5B13]/45 select-none"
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

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2.5 sm:gap-5">
        {/* Zone 1: Brand emblem + wordmark */}
        <a
          href="#top"
          aria-current={activeHref === null ? 'page' : undefined}
          onClick={(e) => {
            clickLockRef.current = null;
            if (onNavigateSection) {
              e.preventDefault();
              onNavigateSection('top');
            }
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#121417] dark:text-[#F2B766] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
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
          <span className="mahi-logo-text-animated transition-colors duration-200">{t.nav.brand}</span>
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
                aria-current={isActive ? 'location' : undefined}
                onMouseEnter={() => setHoveredNavHref(link.href)}
                onFocus={() => setHoveredNavHref(link.href)}
                onBlur={() => setHoveredNavHref(null)}
                onClick={(e) => handleNavLinkClick(e, link)}
                className={`relative px-2.5 xl:px-3 py-2 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                  isActive
                    ? 'text-[#9A5B13] dark:text-[#F2B766] font-semibold'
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
                    className="absolute inset-0 z-0 rounded-md bg-[#9A5B13]/10 dark:bg-[#F2B766]/14 border border-[#9A5B13]/30 dark:border-[#F2B766]/30"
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
                    <span
                      style={{
                        transform: `scaleX(${activeBarScale})`,
                        transformOrigin: isRtl ? 'right center' : 'left center',
                      }}
                      className="block w-full h-full rounded-full bg-[#9A5B13] dark:bg-[#F2B766] transition-transform duration-150 ease-out will-change-transform"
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
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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
          <AmbientMusicPlayer />
          <ThemeToggle />
          <GlobalCurrencySwitcher variant="navbar-toggle" />
          <LanguageSwitcher />
          <PWAInstallButton variant="navbar" />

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
