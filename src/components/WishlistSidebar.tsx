import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  FileDown,
  Heart,
  Loader2,
  Pin,
  PinOff,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CatalogDivision, CatalogItem } from '../data/enterpriseData';
import { useCurrency } from '../currency/CurrencyContext';
import { useLanguage } from '../i18n/LanguageContext';
import { formatEstimateRange } from '../utils/currency';
import { downloadWishlistPdf } from '../utils/wishlistPdf';
import { useWishlist } from '../wishlist/WishlistContext';
import { CurrencyToggle } from './CurrencyToggle';
import { ResilientImage } from './ResilientImage';

interface WishlistSidebarProps {
  onInspectItem: (item: CatalogItem) => void;
  onInquireItem: (item: CatalogItem) => void;
  onBrowseCatalog: () => void;
}

type DivisionFilter = 'all' | CatalogDivision;

export function WishlistSidebar({
  onInspectItem,
  onInquireItem,
  onBrowseCatalog,
}: WishlistSidebarProps) {
  const {
    savedItems,
    count,
    isSidebarOpen,
    isSidebarPinned,
    lastChangedId,
    removeFromWishlist,
    clearWishlist,
    closeSidebar,
    toggleSidebar,
    togglePinSidebar,
  } = useWishlist();
  const { t, language } = useLanguage();
  const { currency } = useCurrency();
  const prefersReducedMotion = useReducedMotion();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const isRtl = dir === 'rtl';

  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportedPdf, setExportedPdf] = useState(false);

  const presentDivisions = useMemo(() => {
    const order: CatalogDivision[] = ['real-estate', 'premium-cars', 'manpower', 'exports'];
    const present = new Set(savedItems.map((item) => item.division));
    return order.filter((div) => present.has(div));
  }, [savedItems]);

  // Reset filter if current division becomes empty
  useEffect(() => {
    if (divisionFilter !== 'all' && !presentDivisions.includes(divisionFilter)) {
      setDivisionFilter('all');
    }
  }, [divisionFilter, presentDivisions]);

  // Reset inline clear confirmation whenever count hits 0 or sidebar closes
  useEffect(() => {
    if (count === 0 || !isSidebarOpen) {
      setConfirmClearOpen(false);
    }
  }, [count, isSidebarOpen]);

  // Close unpinned sidebar on Escape
  useEffect(() => {
    if (!isSidebarOpen || isSidebarPinned) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen, isSidebarPinned, closeSidebar]);

  const visibleItems = useMemo(() => {
    if (divisionFilter === 'all') return savedItems;
    return savedItems.filter((item) => item.division === divisionFilter);
  }, [savedItems, divisionFilter]);

  const handleCopyShortlist = async () => {
    if (savedItems.length === 0) return;
    const lines = savedItems.map((item, idx) => {
      const estimate = item.estimateRangeInr
        ? ` | ${formatEstimateRange(item.estimateRangeInr, currency)} (${
            t.currency.units[item.estimateRangeInr.unitKey]
          })`
        : '';
      return `${idx + 1}. ${item.title} [${item.referenceCode}] — ${item.divisionLabel}${estimate}`;
    });
    const text = `${t.catalog.wishlist.sidebarTitle} (${savedItems.length})\n${lines.join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Fallback copy via textarea for restricted iframe contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedSummary(true);
        window.setTimeout(() => setCopiedSummary(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleExportPdf = async () => {
    if (savedItems.length === 0 || exportingPdf) return;
    setExportingPdf(true);
    try {
      await downloadWishlistPdf(savedItems, currency);
      setExportedPdf(true);
      window.setTimeout(() => setExportedPdf(false), 2600);
    } finally {
      setExportingPdf(false);
    }
  };

  const countLabel =
    count === 1
      ? `1 ${t.catalog.wishlist.savedCountSingular}`
      : `${count} ${t.catalog.wishlist.savedCountPlural}`;

  const slideHiddenX = isRtl ? '100%' : '-100%';

  return (
    <>
      {/* Persistent Start-Edge Handle Tab (always reachable across scroll positions) */}
      <button
        type="button"
        onClick={toggleSidebar}
        aria-expanded={isSidebarOpen}
        aria-controls="persistent-wishlist-sidebar"
        aria-label={`${t.catalog.wishlist.openButton} (${count})`}
        className={`hidden lg:flex fixed top-1/2 -translate-y-1/2 start-0 z-40 print:hidden flex-col items-center justify-center gap-1.5 px-2.5 py-3.5 rounded-e-lg border border-s-0 shadow-lg transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
          isSidebarOpen
            ? 'opacity-0 pointer-events-none -translate-x-2 rtl:translate-x-2'
            : count > 0
              ? 'bg-[#121417] dark:bg-[#1A1D23] text-[#F7F7F4] border-[#D69E56]/65 hover:bg-[#1E2228] hover:px-3'
              : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#2E3440] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:px-3'
        }`}
      >
        <motion.span
          key={count}
          initial={prefersReducedMotion ? false : { scale: 1.28 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.2 }}
          className="inline-flex items-center justify-center"
        >
          <Heart
            className={`w-4 h-4 ${
              count > 0
                ? 'fill-[#C9414A] text-[#C9414A] dark:fill-[#E05A63] dark:text-[#E05A63]'
                : 'text-[#9A5B13] dark:text-[#F2B766]'
            }`}
            aria-hidden="true"
          />
        </motion.span>
        <span
          className={`font-mono text-[11px] font-bold tabular-nums leading-none ${
            count > 0
              ? 'text-[#F2B766]'
              : 'text-[#525866] dark:text-[#B4BCC8]'
          }`}
        >
          {count}
        </span>
        <span className="hidden sm:block text-[10px] font-semibold tracking-wide [writing-mode:vertical-rl] rotate-180 leading-none opacity-90 whitespace-nowrap">
          {t.catalog.wishlist.railLabel}
        </span>
      </button>

      {/* Mobile / Unpinned Backdrop (on lg+ unpinned stays clickable so user can heart cards live while viewing sidebar) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            key="wishlist-mobile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
            onClick={closeSidebar}
            aria-hidden="true"
            className="lg:hidden fixed inset-0 z-[44] bg-black/55 print:hidden"
          />
        )}
      </AnimatePresence>

      {/* Persistent Slide-Over Wishlist Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.aside
            key="wishlist-sidebar-panel"
            id="persistent-wishlist-sidebar"
            dir={dir}
            aria-label={t.catalog.wishlist.sidebarTitle}
            initial={prefersReducedMotion ? { opacity: 0 } : { x: slideHiddenX, opacity: 0.96 }}
            animate={{ x: 0, opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: slideHiddenX, opacity: 0.96 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.08 }
                : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
            }
            className="fixed inset-y-0 start-0 z-[45] w-[min(372px,calc(100vw-0.75rem))] lg:top-[96px] bg-[#F7F7F4] dark:bg-[#111418] text-[#121417] dark:text-[#F7F7F4] border-e border-[#D9D8D0] dark:border-[#2A2E35] shadow-2xl flex flex-col print:hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white dark:bg-[#16191D] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Heart
                    className={`w-4 h-4 shrink-0 ${
                      count > 0
                        ? 'fill-[#C9414A] text-[#C9414A] dark:fill-[#E05A63] dark:text-[#E05A63]'
                        : 'text-[#9A5B13] dark:text-[#F2B766]'
                    }`}
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-base font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] truncate">
                    {t.catalog.wishlist.sidebarTitle}
                  </h2>
                </div>
                <p className="mt-1 text-[11px] text-[#525866] dark:text-[#B4BCC8] flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                    {countLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{t.catalog.wishlist.localSavedNote}</span>
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={togglePinSidebar}
                  aria-pressed={isSidebarPinned}
                  aria-label={
                    isSidebarPinned ? t.catalog.wishlist.unpinAria : t.catalog.wishlist.pinAria
                  }
                  title={
                    isSidebarPinned ? t.catalog.wishlist.unpinAria : t.catalog.wishlist.pinAria
                  }
                  className={`hidden lg:inline-flex items-center gap-1 px-2.5 h-8 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    isSidebarPinned
                      ? 'bg-[#FAF7F0] dark:bg-[#242932] text-[#9A5B13] dark:text-[#F2B766] border-[#9A5B13]/60 dark:border-[#D69E56]/60'
                      : 'bg-transparent text-[#525866] dark:text-[#B4BCC8] border-transparent hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] hover:text-[#121417] dark:hover:text-white'
                  }`}
                >
                  {isSidebarPinned ? (
                    <PinOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Pin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isSidebarPinned
                      ? t.catalog.wishlist.pinnedLabel
                      : t.catalog.wishlist.pinLabel}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={closeSidebar}
                  aria-label={t.catalog.wishlist.closeAria}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Secondary Controls: Division Filter (only when 2+ divisions saved) & Compact Currency Switch */}
            {count > 0 && (
              <div className="px-5 py-2.5 bg-[#FAFAF8] dark:bg-[#14171C] border-b border-[#E3E2DC] dark:border-[#2A2E35] space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#525866] dark:text-[#B4BCC8] truncate">
                    {t.catalog.wishlist.sidebarSubtitle}
                  </span>
                  <CurrencyToggle layoutId="wishlist-sidebar-currency" compact />
                </div>

                {presentDivisions.length >= 2 && (
                  <div
                    role="tablist"
                    aria-label="Filter saved wishlist by division"
                    className="flex items-center gap-1 p-0.5 bg-[#EBEAE4] dark:bg-[#1B1F26] rounded-md overflow-x-auto"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={divisionFilter === 'all'}
                      onClick={() => setDivisionFilter('all')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        divisionFilter === 'all'
                          ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] font-semibold shadow-xs'
                          : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                      }`}
                    >
                      {t.catalog.wishlist.allFilter} ({count})
                    </button>
                    {presentDivisions.map((divId) => {
                      const divCount = savedItems.filter((entry) => entry.division === divId).length;
                      const active = divisionFilter === divId;
                      return (
                        <button
                          key={divId}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setDivisionFilter(divId)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] font-semibold shadow-xs'
                              : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                          }`}
                        >
                          {t.catalog.filters[divId]} ({divCount})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Saved Items Scrollable List or Empty State */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {count === 0 ? (
                <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-5 py-10">
                  <div className="w-12 h-12 rounded-full bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#D9D8D0] dark:border-[#2E3440] flex items-center justify-center mb-4">
                    <Heart
                      className="w-5 h-5 text-[#9A5B13] dark:text-[#F2B766]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
                    {t.catalog.wishlist.emptyTitle}
                  </h3>
                  <p className="text-xs text-[#525866] dark:text-[#B4BCC8] leading-relaxed mb-6 max-w-[260px]">
                    {t.catalog.wishlist.emptyBody}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSidebarPinned) closeSidebar();
                      onBrowseCatalog();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.catalog.wishlist.browseCatalogCta}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {visibleItems.map((item) => {
                    const isRecentlyAdded = lastChangedId === item.id;
                    return (
                      <motion.article
                        key={item.id}
                        layout={!prefersReducedMotion}
                        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: isRtl ? 20 : -20 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                        className={`bg-white dark:bg-[#16191D] rounded-lg border overflow-hidden transition-colors ${
                          isRecentlyAdded
                            ? 'border-[#9A5B13] dark:border-[#F2B766]'
                            : 'border-[#E3E2DC] dark:border-[#2A2E35]'
                        }`}
                      >
                        <div className="p-3 flex gap-3">
                          <button
                            type="button"
                            onClick={() => onInspectItem(item)}
                            aria-label={`${t.catalog.wishlist.inspectCta} — ${item.title}`}
                            className="w-20 h-20 rounded-md overflow-hidden bg-[#EBEAE4] dark:bg-[#1E2228] shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                          >
                            <ResilientImage
                              src={item.image}
                              alt={item.imageAlt}
                              division={item.division}
                              fallbackLabel={item.title}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                            />
                          </button>

                          <div className="min-w-0 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#525866] dark:text-[#B4BCC8] leading-tight">
                                  <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766]">
                                    {t.catalog.filters[item.division]}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {item.referenceCode}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeFromWishlist(item.id)}
                                  aria-label={`${t.catalog.wishlist.removeAria} — ${item.title}`}
                                  title={t.catalog.wishlist.removeAria}
                                  className="w-6 h-6 -mt-0.5 -me-1 inline-flex items-center justify-center rounded text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#C9414A] dark:hover:text-[#F07178] hover:bg-[#FAF1F1] dark:hover:bg-[#2A1B1E] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => onInspectItem(item)}
                                className="mt-1 block text-start font-display text-sm font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] leading-snug line-clamp-2 transition-colors cursor-pointer"
                              >
                                {item.title}
                              </button>
                            </div>

                            <div className="mt-1.5 text-[11px]">
                              {item.estimateRangeInr ? (
                                <p className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums truncate">
                                  <span dir="ltr">
                                    {formatEstimateRange(item.estimateRangeInr, currency)}
                                  </span>{' '}
                                  <span className="font-sans font-normal text-[#525866] dark:text-[#B4BCC8]">
                                    · {t.currency.units[item.estimateRangeInr.unitKey]}
                                  </span>
                                </p>
                              ) : (
                                <p className="text-[#525866] dark:text-[#B4BCC8] truncate">
                                  {item.priceOrRate}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="px-3 py-2 bg-[#FAFAF8] dark:bg-[#121519] border-t border-[#EBEAE4] dark:border-[#242830] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectItem(item)}
                            className="text-[11px] font-semibold text-[#121417] dark:text-[#E2E5EA] hover:text-[#9A5B13] dark:hover:text-[#F2B766] py-1 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t.catalog.wishlist.inspectCta}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!isSidebarPinned) closeSidebar();
                              onInquireItem(item);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[28px] text-[11px] font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{t.catalog.wishlist.quoteCta}</span>
                          </button>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>

            {/* Footer Actions */}
            {count > 0 && (
              <div className="px-4 py-3.5 bg-white dark:bg-[#16191D] border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-2 shrink-0">
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={() => {
                    void handleExportPdf();
                  }}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                    exportingPdf
                      ? 'bg-[#272B30] dark:bg-[#B88642] text-white/90 dark:text-[#121417] cursor-wait'
                      : 'text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] cursor-pointer'
                  }`}
                >
                  {exportingPdf ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" aria-hidden="true" />
                      <span>{t.catalog.wishlist.exportingPdfLabel}</span>
                    </>
                  ) : exportedPdf ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.catalog.wishlist.exportedPdfLabel}</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {t.catalog.wishlist.exportPdfCta} ({count})
                      </span>
                    </>
                  )}
                </button>

                {confirmClearOpen ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearWishlist();
                        setConfirmClearOpen(false);
                      }}
                      className="flex-1 px-3 py-2 min-h-[36px] text-xs font-semibold text-white bg-[#B42318] hover:bg-[#912018] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.catalog.wishlist.confirmClear}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(false)}
                      className="flex-1 px-3 py-2 min-h-[36px] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.catalog.wishlist.cancelClear}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyShortlist}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#FAF9F5] dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766] border border-[#D9D8D0] dark:border-[#343942] rounded-md transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      {copiedSummary ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#1E6B43] dark:text-[#5BD68D] shrink-0" aria-hidden="true" />
                          <span className="truncate">{t.catalog.wishlist.copiedSummaryLabel}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                          <span className="truncate">{t.catalog.wishlist.copySummaryCta}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] text-xs font-medium text-[#525866] dark:text-[#B4BCC8] hover:text-[#B42318] dark:hover:text-[#F07178] hover:bg-[#FAF1F1] dark:hover:bg-[#2A1B1E] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-md transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t.catalog.wishlist.clearAll}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
