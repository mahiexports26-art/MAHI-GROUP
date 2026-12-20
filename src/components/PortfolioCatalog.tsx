import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  ArrowUpRight,
  Bell,
  BellRing,
  Box,
  Camera,
  Check,
  ChevronDown,
  Compass,
  Copy,
  CreditCard,
  GalleryHorizontal,
  GalleryHorizontalEnd,
  Heart,
  Layers,
  LayoutGrid,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Phone,
  Printer,
  QrCode,
  Scale,
  Scan,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { isComparableCatalogVehicle } from '../utils/vehicleCompareCatalog';
import { PREMIUM_CARS_COMPARE_COPY } from './premiumCarsCompareCopy';
import { PREMIUM_CARS_PRICE_ALERT_COPY } from './premiumCarsPriceAlertCopy';
import {
  CATALOG_ITEMS,
  CatalogDivision,
  CatalogItem,
  DUBAI_OFFICE_CONTACT,
  EXPORTS_CONTACT,
  EXPORTS_LEGAL_ADVISOR_CONTACT,
  PREMIUM_CARS_CONTACT,
  REAL_ESTATE_BDM_CONTACT,
  REAL_ESTATE_CONTACT,
  REAL_ESTATE_SALES_HEAD_CONTACT,
} from '../data/enterpriseData';
import { useLanguage } from '../i18n/LanguageContext';
import { useCurrency } from '../currency/CurrencyContext';
import { useWishlist } from '../wishlist/WishlistContext';
import { formatEstimateRange } from '../utils/currency';
import { AnimatedStaggerGrid, AnimatedStaggerItem } from './AnimatedSection';
import { BrandHighlightText } from './BrandHighlightText';
import { CatalogArViewerModal } from './CatalogArViewerModal';
import { CatalogCardTilt } from './CatalogCardTilt';
import { CatalogCompareModal } from './CatalogCompareModal';
import { CatalogItem3DViewport } from './CatalogItem3DViewport';
import { CatalogItemImageMagnifier } from './CatalogItemImageMagnifier';
import { CatalogItemQrModal } from './CatalogItemQrModal';
import { CatalogLightboxModal } from './CatalogLightboxModal';
import {
  CatalogSearchBar,
  CatalogSearchScope,
  highlightSearchTerms,
} from './CatalogSearchBar';
import { CurrencyToggle } from './CurrencyToggle';
import { Car360CameraModal } from './Car360CameraModal';
import { CarDetail360Viewer } from './CarDetail360Viewer';
import { PortfolioCatalogSlider } from './PortfolioCatalogSlider';
import { PriceDropAlertButtonBadge } from './PriceDropAlertButtonBadge';
import { RealEstateWalkthroughModal } from './RealEstateWalkthroughModal';
import { ResilientImage } from './ResilientImage';
import {
  STOCK_ALERTS_EVENT,
  VehicleStockAlertModal,
  VehicleStockAlertRecord,
  isVehicleSoldOut,
  loadVehicleStockAlerts,
} from './VehicleStockAlertModal';

export type CatalogFilter = 'all' | CatalogDivision;
export type CatalogSortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'availability'
  | 'title-asc';

function getAvailabilityRank(availability: string): number {
  const lower = availability.toLowerCase();
  if (lower.includes('sold out') || /\bsold\b/.test(lower)) {
    return 99;
  }
  if (
    lower.includes('immediate') ||
    lower.includes('same-day') ||
    lower.includes('daily')
  ) {
    return 10;
  }
  if (
    lower.includes('showroom') ||
    lower.includes('warehouse') ||
    lower.includes('import bay')
  ) {
    return 20;
  }
  if (lower.includes('ready') || lower.includes('clear title')) {
    return 30;
  }
  const daysMatch = lower.match(/(\d+)\s*day/);
  if (daysMatch) {
    return 40 + Number(daysMatch[1]);
  }
  if (
    lower.includes('express') ||
    lower.includes('continuous') ||
    lower.includes('weekly')
  ) {
    return 60;
  }
  if (lower.includes('remaining') || lower.includes('plots') || lower.includes('lots')) {
    return 70;
  }
  if (lower.includes('seasonal') || /\bq[1-4]\b/.test(lower)) {
    return 80;
  }
  return 90;
}

interface PortfolioCatalogProps {
  activeFilter: CatalogFilter;
  onFilterChange: (filter: CatalogFilter) => void;
  onInquireItem: (item: CatalogItem) => void;
  onBookCar?: (item: CatalogItem) => void;
  onOpenLiveChat?: (division: CatalogDivision) => void;
  inspectedItem?: CatalogItem | null;
  onClearInspectedItem?: () => void;
  onOpenVehicleCompare?: (vehicleIds?: string[]) => void;
  comparedVehicleCount?: number;
  onOpenPriceDropAlerts?: (presetVehicleId?: string) => void;
  hasActivePriceAlert?: boolean;
  newPriceReductionCount?: number;
}

const FILTER_OPTIONS: { id: CatalogFilter; label: string }[] = [
  { id: 'all', label: 'All Divisions' },
  { id: 'manpower', label: 'Manpower' },
  { id: 'real-estate', label: 'Real Estate' },
  { id: 'premium-cars', label: 'Premium Cars' },
  { id: 'exports', label: 'Exports & Imports' },
];

export function PortfolioCatalog({
  activeFilter,
  onFilterChange,
  onInquireItem,
  onBookCar,
  onOpenLiveChat,
  inspectedItem,
  onClearInspectedItem,
  onOpenVehicleCompare,
  comparedVehicleCount = 0,
  onOpenPriceDropAlerts,
  hasActivePriceAlert = false,
  newPriceReductionCount = 0,
}: PortfolioCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<CatalogSearchScope>('all');
  const [sortBy, setSortBy] = useState<CatalogSortOption>('featured');
  const [layoutMode, setLayoutMode] = useState<'slider' | 'grid' | 'reel'>('slider');
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [qrModalItem, setQrModalItem] = useState<CatalogItem | null>(null);
  const [walkthroughItem, setWalkthroughItem] = useState<CatalogItem | null>(null);
  const [car360Item, setCar360Item] = useState<CatalogItem | null>(null);
  const [arViewerItem, setArViewerItem] = useState<CatalogItem | null>(null);
  const [alertTargetItem, setAlertTargetItem] = useState<CatalogItem | null>(null);
  const [savedAlerts, setSavedAlerts] = useState<Record<string, VehicleStockAlertRecord>>(() =>
    loadVehicleStockAlerts()
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [modalViewMode, setModalViewMode] = useState<'360' | 'photo' | '3d'>('photo');
  const { t, language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const { currency } = useCurrency();
  const {
    count: wishlistCount,
    isSidebarOpen: isWishlistOpen,
    isWishlisted,
    toggleWishlist,
    toggleSidebar: toggleWishlistSidebar,
  } = useWishlist();
  const prefersReducedMotion = useReducedMotion();

  const MAX_COMPARE_ITEMS = 4;

  const supports3DView = (item: CatalogItem) =>
    item.division === 'real-estate' || item.division === 'premium-cars';

  useEffect(() => {
    const syncAlerts = () => setSavedAlerts(loadVehicleStockAlerts());
    window.addEventListener(STOCK_ALERTS_EVENT, syncAlerts);
    window.addEventListener('storage', syncAlerts);
    return () => {
      window.removeEventListener(STOCK_ALERTS_EVENT, syncAlerts);
      window.removeEventListener('storage', syncAlerts);
    };
  }, []);

  const [copiedRefCode, setCopiedRefCode] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyReferenceCode = async (code: string) => {
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = code;
        textarea.setAttribute('readonly', '');
        textarea.className = 'fixed -top-[9999px] left-0 opacity-0 pointer-events-none';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedRefCode(code);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedRefCode((prev) => (prev === code ? null : prev));
        copyTimerRef.current = null;
      }, 2200);
    }
  };

  const copyRefCopy =
    language === 'hi'
      ? {
          buttonLabel: 'रेफ़रेंस कोड कॉपी करें',
          shortLabel: 'कोड कॉपी',
          copiedLabel: 'कॉपी हुआ',
          ariaCopy: (code: string) => `रेफ़रेंस कोड ${code} कॉपी करें`,
          ariaCopied: (code: string) => `रेफ़रेंस कोड ${code} क्लिपबोर्ड पर कॉपी हो गया`,
        }
      : language === 'ar'
        ? {
            buttonLabel: 'نسخ الرمز المرجعي',
            shortLabel: 'نسخ الرمز',
            copiedLabel: 'تم النسخ',
            ariaCopy: (code: string) => `نسخ الرمز المرجعي ${code}`,
            ariaCopied: (code: string) => `تم نسخ الرمز المرجعي ${code} للحافظة`,
          }
        : {
            buttonLabel: 'Copy Reference Code',
            shortLabel: 'Copy Ref',
            copiedLabel: 'Copied',
            ariaCopy: (code: string) => `Copy reference code ${code} for Consultation Desk inquiry`,
            ariaCopied: (code: string) => `Copied reference code ${code} to clipboard`,
          };

  const notifyCopy =
    language === 'hi'
      ? {
          soldOutBadge: 'बिक चुका',
          notifyCta: 'उपलब्ध होने पर सूचित करें',
          alertActive: 'अलर्ट सक्रिय · प्रबंधित करें',
        }
      : language === 'ar'
        ? {
            soldOutBadge: 'تم البيع',
            notifyCta: 'أبلغني عند التوفر',
            alertActive: 'التنبيه نشط · إدارة',
          }
        : {
            soldOutBadge: 'SOLD OUT',
            notifyCta: 'Notify me when available',
            alertActive: 'Alert Active · Manage',
          };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const arId = params.get('ar');
    if (!arId) return;
    const match = CATALOG_ITEMS.find(
      (entry) =>
        entry.id === arId &&
        (entry.division === 'premium-cars' || entry.division === 'real-estate')
    );
    if (match) {
      setArViewerItem(match);
      params.delete('ar');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const compareItems = useMemo(
    () =>
      compareIds
        .map((id) => CATALOG_ITEMS.find((entry) => entry.id === id))
        .filter((entry): entry is CatalogItem => Boolean(entry)),
    [compareIds]
  );

  const handleToggleCompare = (item: CatalogItem) => {
    setCompareIds((prev) => {
      if (prev.includes(item.id)) {
        return prev.filter((id) => id !== item.id);
      }
      if (prev.length >= MAX_COMPARE_ITEMS) {
        return prev;
      }
      return [...prev, item.id];
    });
  };

  const handleCloseInspectedModal = () => {
    setSelectedItem(null);
    onClearInspectedItem?.();
  };

  const handleBackToCatalog = () => {
    setSelectedItem(null);
    onClearInspectedItem?.();
    onFilterChange('all');
    setSearchQuery('');
    if (typeof document !== 'undefined') {
      const portfolioEl = document.getElementById('portfolio');
      if (portfolioEl) {
        portfolioEl.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }
  };

  useEffect(() => {
    if (inspectedItem) {
      setSearchQuery('');
      setSelectedItem(inspectedItem);
    }
  }, [inspectedItem]);

  useEffect(() => {
    setModalViewMode(selectedItem?.division === 'premium-cars' ? '360' : 'photo');
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
        onClearInspectedItem?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, onClearInspectedItem]);

  const matchesSearchTerms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    return (item: CatalogItem): boolean => {
      if (terms.length === 0) return true;
      const localizedCategory = `${t.catalog.filters[item.division] ?? ''} ${
        t.divisions.items[item.division]?.name ?? ''
      } ${t.divisions.items[item.division]?.shortName ?? ''}`;

      let haystack = '';
      if (searchScope === 'title') {
        haystack = `${item.title} ${item.subtitle}`;
      } else if (searchScope === 'category') {
        haystack = `${item.division} ${item.divisionLabel} ${localizedCategory}`;
      } else if (searchScope === 'location') {
        haystack = item.locationOrScope;
      } else {
        const specsText = item.specs.map((s) => `${s.label} ${s.value}`).join(' ');
        haystack = `${item.title} ${item.subtitle} ${item.division} ${item.divisionLabel} ${localizedCategory} ${item.locationOrScope} ${item.referenceCode} ${item.availability} ${item.priceOrRate} ${specsText} ${item.highlights.join(' ')}`;
      }
      const lower = haystack.toLowerCase();
      return terms.every((term) => lower.includes(term));
    };
  }, [searchQuery, searchScope, t.catalog.filters, t.divisions.items]);

  const allDivisionMatchCount = useMemo(() => {
    if (!searchQuery.trim()) return CATALOG_ITEMS.length;
    return CATALOG_ITEMS.filter(matchesSearchTerms).length;
  }, [searchQuery, matchesSearchTerms]);

  const searchSuggestions = useMemo(() => {
    if (activeFilter === 'premium-cars') {
      return [
        { label: 'Mercedes / Maybach', query: 'Mercedes', scope: 'title' as CatalogSearchScope },
        { label: 'Range Rover', query: 'Range Rover', scope: 'title' as CatalogSearchScope },
        { label: 'Dubai', query: 'Dubai', scope: 'location' as CatalogSearchScope },
        { label: 'Bangalore', query: 'Bangalore', scope: 'location' as CatalogSearchScope },
        { label: 'Chauffeur', query: 'Chauffeur', scope: 'all' as CatalogSearchScope },
      ];
    }
    if (activeFilter === 'real-estate') {
      return [
        { label: 'NH-44', query: 'NH-44', scope: 'location' as CatalogSearchScope },
        { label: 'Bangalore', query: 'Bangalore', scope: 'location' as CatalogSearchScope },
        { label: 'Dubai', query: 'Dubai', scope: 'location' as CatalogSearchScope },
        { label: 'Villa', query: 'Villa', scope: 'title' as CatalogSearchScope },
        { label: 'Commercial', query: 'Commercial', scope: 'all' as CatalogSearchScope },
      ];
    }
    if (activeFilter === 'manpower') {
      return [
        { label: 'MEP', query: 'MEP', scope: 'all' as CatalogSearchScope },
        { label: 'Logistics', query: 'Logistics', scope: 'title' as CatalogSearchScope },
        { label: 'UAE / GCC', query: 'UAE', scope: 'location' as CatalogSearchScope },
        { label: 'Hospitality', query: 'Hospitality', scope: 'all' as CatalogSearchScope },
      ];
    }
    if (activeFilter === 'exports') {
      return [
        { label: 'Mango', query: 'Mango', scope: 'title' as CatalogSearchScope },
        { label: 'Dry Fruits', query: 'Dry Fruits', scope: 'title' as CatalogSearchScope },
        { label: 'Vegetables', query: 'Vegetables', scope: 'all' as CatalogSearchScope },
        { label: 'Dubai', query: 'Dubai', scope: 'location' as CatalogSearchScope },
      ];
    }
    return [
      { label: 'Dubai', query: 'Dubai', scope: 'location' as CatalogSearchScope },
      { label: 'Bangalore', query: 'Bangalore', scope: 'location' as CatalogSearchScope },
      { label: 'Maybach', query: 'Maybach', scope: 'title' as CatalogSearchScope },
      { label: 'Manpower', query: 'Manpower', scope: 'category' as CatalogSearchScope },
      { label: 'Real Estate', query: 'Real Estate', scope: 'category' as CatalogSearchScope },
      { label: 'Mango', query: 'Mango', scope: 'title' as CatalogSearchScope },
    ];
  }, [activeFilter]);

  const filteredItems = useMemo(() => {
    const matched = CATALOG_ITEMS.filter((item) => {
      const matchesDivision = activeFilter === 'all' || item.division === activeFilter;
      if (!matchesDivision) return false;
      return matchesSearchTerms(item);
    });

    if (sortBy === 'featured') return matched;

    const sorted = [...matched];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => {
        const aPrice = a.estimateRangeInr?.minInr ?? a.rentalEstimateInr?.minInr ?? Number.POSITIVE_INFINITY;
        const bPrice = b.estimateRangeInr?.minInr ?? b.rentalEstimateInr?.minInr ?? Number.POSITIVE_INFINITY;
        if (aPrice !== bPrice) return aPrice - bPrice;
        const aMax = a.estimateRangeInr?.maxInr ?? a.rentalEstimateInr?.maxInr ?? Number.POSITIVE_INFINITY;
        const bMax = b.estimateRangeInr?.maxInr ?? b.rentalEstimateInr?.maxInr ?? Number.POSITIVE_INFINITY;
        return aMax - bMax;
      });
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => {
        const aPrice = a.estimateRangeInr?.maxInr ?? a.rentalEstimateInr?.maxInr ?? -1;
        const bPrice = b.estimateRangeInr?.maxInr ?? b.rentalEstimateInr?.maxInr ?? -1;
        if (aPrice !== bPrice) return bPrice - aPrice;
        const aMin = a.estimateRangeInr?.minInr ?? a.rentalEstimateInr?.minInr ?? -1;
        const bMin = b.estimateRangeInr?.minInr ?? b.rentalEstimateInr?.minInr ?? -1;
        return bMin - aMin;
      });
    } else if (sortBy === 'availability') {
      sorted.sort((a, b) => {
        const diff = getAvailabilityRank(a.availability) - getAvailabilityRank(b.availability);
        if (diff !== 0) return diff;
        const availCmp = a.availability.localeCompare(b.availability);
        if (availCmp !== 0) return availCmp;
        return a.title.localeCompare(b.title);
      });
    } else if (sortBy === 'title-asc') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }

    return sorted;
  }, [activeFilter, matchesSearchTerms, sortBy]);

  const marqueeCatalogItems = useMemo(() => {
    if (filteredItems.length === 0) return [];
    if (filteredItems.length >= 5) return filteredItems;
    const repeated: CatalogItem[] = [];
    while (repeated.length < 5) {
      repeated.push(...filteredItems);
    }
    return repeated;
  }, [filteredItems]);

  const useWideSpeed = marqueeCatalogItems.length > 8;

  const openLightboxForItem = (target: CatalogItem) => {
    const idx = filteredItems.findIndex((entry) => entry.id === target.id);
    if (idx >= 0) {
      setLightboxIndex(idx);
    }
  };

  const renderCatalogCard = (item: CatalogItem, cardKey: string, extraClassName = '') => {
    const isCompared = compareIds.includes(item.id);
    const compareLimitReached = compareIds.length >= MAX_COMPARE_ITEMS && !isCompared;
    const wishlisted = isWishlisted(item.id);
    const soldOut = isVehicleSoldOut(item);
    const hasAlert = Boolean(savedAlerts[item.id]);
    const trimmedQuery = searchQuery.trim();
    const matchedQueryTokens = trimmedQuery
      ? trimmedQuery
          .toLowerCase()
          .split(/\s+/)
          .filter((token) => token.length >= 2)
      : [];
    const matchedDetailSnippet =
      searchScope === 'all' && matchedQueryTokens.length > 0
        ? item.highlights.find((entry) => {
            const lowerEntry = entry.toLowerCase();
            return matchedQueryTokens.some((tok) => lowerEntry.includes(tok));
          }) ??
          (() => {
            const matchedSpec = item.specs.find((spec) => {
              const combined = `${spec.label} ${spec.value}`.toLowerCase();
              return matchedQueryTokens.some((tok) => combined.includes(tok));
            });
            return matchedSpec ? `${matchedSpec.label}: ${matchedSpec.value}` : null;
          })()
        : null;

    return (
      <article
        key={cardKey}
        dir={dir}
        className={`focus-light-card bg-white dark:bg-[#16191D] border rounded-lg overflow-hidden flex flex-col justify-between shadow-sm transition-colors duration-150 ${
          isCompared
            ? 'border-[#9A5B13] dark:border-[#D69E56] ring-1 ring-[#9A5B13]/25 dark:ring-[#D69E56]/25'
            : 'border-[#E3E2DC] dark:border-[#2A2E35]'
        } ${extraClassName}`}
      >
      <div>
        <div className="relative w-full aspect-[4/3] bg-[#EBEAE4] dark:bg-[#1E2228] overflow-hidden">
          <button
            type="button"
            onClick={() =>
              item.division === 'premium-cars'
                ? setSelectedItem(item)
                : openLightboxForItem(item)
            }
            aria-label={
              item.division === 'premium-cars'
                ? `${item.title} — Open 360° view & details`
                : `${item.title} — ${t.catalog.lightbox.openGalleryLabel}`
            }
            className={`group/img relative block w-full h-full text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#9A5B13] ${
              item.division === 'premium-cars' ? 'cursor-pointer' : 'cursor-zoom-in'
            }`}
          >
            <ResilientImage
              src={item.image}
              alt={item.imageAlt}
              division={item.division}
              fallbackLabel={item.title}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-[1.04] ${
                soldOut ? 'grayscale-[28%] contrast-[0.96]' : ''
              }`}
            />
            <span className="pointer-events-none absolute inset-0 bg-black/0 group-hover/img:bg-black/20 transition-colors duration-200" />
            {soldOut && (
              <span className="pointer-events-none absolute top-3 start-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm dark-keep-bg dark-keep-text bg-[#121417]/92 text-[#F7F7F4] text-[10px] font-mono font-bold uppercase tracking-[0.14em] border border-white/25 shadow-md">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E05A63]" aria-hidden="true" />
                <span>{notifyCopy.soldOutBadge}</span>
              </span>
            )}
            {item.division === 'premium-cars' ? (
              <span className="print:hidden pointer-events-none absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#121417]/90 text-[#F7F7F4] text-[11px] font-semibold border border-[#D69E56]/55 shadow-md dark-keep-bg dark-keep-text">
                <Compass className="w-3.5 h-3.5 text-[#D69E56]" aria-hidden="true" />
                <span>
                  {language === 'hi'
                    ? '360° व्यू'
                    : language === 'ar'
                      ? 'عرض 360°'
                      : '360° View'}
                </span>
              </span>
            ) : (
              <span className="print:hidden pointer-events-none absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#121417] text-[#F7F7F4] text-[11px] font-medium border border-white/15 opacity-0 group-hover/img:opacity-100 group-focus-visible/img:opacity-100 transition-opacity duration-200 shadow-md dark-keep-bg dark-keep-text">
                <Maximize2 className="w-3 h-3 text-[#D69E56]" aria-hidden="true" />
                <span>{t.catalog.lightbox.viewFullscreen}</span>
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(item.id)}
            aria-pressed={wishlisted}
            aria-label={`${
              wishlisted ? t.catalog.wishlist.removeAria : t.catalog.wishlist.saveAria
            } — ${item.title}`}
            title={wishlisted ? t.catalog.wishlist.removeAria : t.catalog.wishlist.saveAria}
            className={`absolute top-3 end-3 z-10 w-9 h-9 inline-flex items-center justify-center rounded-md border shadow-md transition-all duration-150 cursor-pointer print:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              wishlisted
                ? 'bg-[#121417]/95 text-[#E05A63] border-[#E05A63]/70 scale-[1.03] dark-keep-bg'
                : 'bg-[#121417]/75 hover:bg-[#121417] text-[#F7F7F4] border-white/25 hover:border-[#D69E56] dark-keep-bg dark-keep-text'
            }`}
          >
            <Heart
              className={`w-4 h-4 transition-transform duration-150 ${
                wishlisted ? 'fill-[#E05A63] text-[#E05A63] scale-110' : 'text-current'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="p-6">
          {/* Unboxed clean metadata with typographic separators */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#C4CBD6] mb-2">
            <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766]">
              {searchScope === 'all' || searchScope === 'category'
                ? highlightSearchTerms(item.divisionLabel, searchQuery)
                : item.divisionLabel}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void handleCopyReferenceCode(item.referenceCode);
              }}
              title={
                copiedRefCode === item.referenceCode
                  ? copyRefCopy.ariaCopied(item.referenceCode)
                  : copyRefCopy.ariaCopy(item.referenceCode)
              }
              aria-label={
                copiedRefCode === item.referenceCode
                  ? copyRefCopy.ariaCopied(item.referenceCode)
                  : copyRefCopy.ariaCopy(item.referenceCode)
              }
              className={`group/ref inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded border font-mono tabular-nums transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] print:border-0 print:px-0 print:bg-transparent ${
                copiedRefCode === item.referenceCode
                  ? 'bg-[#1E6B43]/10 dark:bg-[#5BD68D]/15 border-[#1E6B43]/45 dark:border-[#5BD68D]/50 text-[#1E6B43] dark:text-[#5BD68D]'
                  : 'bg-[#FAF9F5] dark:bg-[#1A1E24] border-[#DFDDD5] dark:border-[#2E3440] text-[#121417] dark:text-[#E2E5EA] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
              }`}
            >
              <span dir="ltr">
                {searchScope === 'all'
                  ? highlightSearchTerms(item.referenceCode, searchQuery)
                  : item.referenceCode}
              </span>
              {copiedRefCode === item.referenceCode ? (
                <>
                  <Check className="w-3 h-3 shrink-0 print:hidden" aria-hidden="true" />
                  <span className="font-sans text-[10px] font-semibold print:hidden">
                    {copyRefCopy.copiedLabel}
                  </span>
                </>
              ) : (
                <>
                  <Copy
                    className="w-3 h-3 shrink-0 text-[#9A5B13] dark:text-[#F2B766] opacity-75 group-hover/ref:opacity-100 transition-opacity print:hidden"
                    aria-hidden="true"
                  />
                  <span className="sr-only">{copyRefCopy.buttonLabel}</span>
                </>
              )}
            </button>
            <span aria-hidden="true">·</span>
            <span className={soldOut ? 'text-[#9A2C2C] dark:text-[#F08A8A] font-semibold' : ''}>
              {searchScope === 'all'
                ? highlightSearchTerms(item.availability, searchQuery)
                : item.availability}
            </span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug mb-1">
            {searchScope === 'all' || searchScope === 'title'
              ? highlightSearchTerms(item.title, searchQuery)
              : item.title}
          </h3>
          <p className="text-sm text-[#4B515C] dark:text-[#DCE0E8] mb-3">
            {searchScope === 'all' || searchScope === 'title'
              ? highlightSearchTerms(item.subtitle, searchQuery)
              : item.subtitle}
          </p>
          {matchedDetailSnippet && (
            <p className="mb-3 px-2.5 py-1.5 rounded bg-[#FAF7F0] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2E3440] text-[11px] text-[#4B515C] dark:text-[#DCE0E8] leading-snug">
              {highlightSearchTerms(matchedDetailSnippet, searchQuery)}
            </p>
          )}

          <dl className="space-y-2 pt-4 border-t border-[#EBEAE4] dark:border-[#2A2E35] text-xs">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[#525866] dark:text-[#B4BCC8]">{t.catalog.scopeLocation}</dt>
              <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] text-end">
                {searchScope === 'all' || searchScope === 'location'
                  ? highlightSearchTerms(item.locationOrScope, searchQuery)
                  : item.locationOrScope}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[#525866] dark:text-[#B4BCC8]">{t.catalog.commercialBasis}</dt>
              <dd className="font-medium text-[#121417] dark:text-[#F7F7F4] text-end tabular-nums">
                {searchScope === 'all'
                  ? highlightSearchTerms(item.priceOrRate, searchQuery)
                  : item.priceOrRate}
              </dd>
            </div>
            {item.estimateRangeInr && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#525866] dark:text-[#B4BCC8]">
                  {item.division === 'real-estate'
                    ? t.currency.packageEstimateLabel
                    : t.currency.indicativeEstimate}
                </dt>
                <dd className="font-semibold text-[#9A5B13] dark:text-[#F2B766] text-end tabular-nums">
                  <span dir="ltr" className="font-mono">
                    {formatEstimateRange(item.estimateRangeInr, currency)}
                  </span>{' '}
                  <span className="text-[11px] font-normal text-[#525866] dark:text-[#B4BCC8]">
                    · {t.currency.units[item.estimateRangeInr.unitKey]}
                  </span>
                </dd>
              </div>
            )}
            {item.rentalEstimateInr && (
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#525866] dark:text-[#B4BCC8]">{t.currency.rentalRateLabel}</dt>
                <dd className="font-semibold text-[#9A5B13] dark:text-[#F2B766] text-end tabular-nums">
                  <span dir="ltr" className="font-mono">
                    {formatEstimateRange(item.rentalEstimateInr, currency)}
                  </span>{' '}
                  <span className="text-[11px] font-normal text-[#525866] dark:text-[#B4BCC8]">
                    · {t.currency.units[item.rentalEstimateInr.unitKey]}
                  </span>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="px-6 py-4 bg-[#FAFAF8] dark:bg-[#121519] border-t border-[#EBEAE4] dark:border-[#2A2E35] space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedItem(item)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] rounded-sm"
          >
            {item.division === 'premium-cars' && (
              <Compass className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            )}
            <span>
              {item.division === 'premium-cars'
                ? language === 'hi'
                  ? '360° विवरण'
                  : language === 'ar'
                    ? 'تفاصيل 360°'
                    : '360° Details'
                : t.catalog.inspectSpecs}
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <label
              title={compareLimitReached ? t.catalog.compare.limitReached : t.catalog.compare.addButton}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 select-none has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#9A5B13] ${
                isCompared
                  ? 'bg-[#FAF7F0] dark:bg-[#242932] text-[#9A5B13] dark:text-[#F2B766] border-[#9A5B13] dark:border-[#D69E56] cursor-pointer'
                  : compareLimitReached
                    ? 'bg-[#F2F1EC]/70 dark:bg-[#14171C] text-[#8E95A2] border-[#E3E2DC] dark:border-[#262A33] cursor-not-allowed opacity-65'
                    : 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766] cursor-pointer'
              }`}
            >
              <input
                type="checkbox"
                checked={isCompared}
                disabled={compareLimitReached}
                onChange={() => handleToggleCompare(item)}
                aria-label={`${t.catalog.compare.addButton} — ${item.title}`}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`w-3.5 h-3.5 rounded-[3px] border inline-flex items-center justify-center shrink-0 transition-colors ${
                  isCompared
                    ? 'bg-[#9A5B13] border-[#9A5B13] dark:bg-[#D69E56] dark:border-[#D69E56] text-white dark:text-[#121417]'
                    : 'bg-white dark:bg-[#14171C] border-[#B6B5AC] dark:border-[#4B5260]'
                }`}
              >
                {isCompared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              <span>{t.catalog.compare.addButton}</span>
            </label>

            <button
              type="button"
              onClick={() => setQrModalItem(item)}
              aria-label={`${t.catalog.qrButton} — ${item.title}`}
              title={t.catalog.qrModal.kicker}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <QrCode className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>{t.catalog.qrButton}</span>
            </button>
          </div>
        </div>

        {item.division === 'real-estate' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setWalkthroughItem(item)}
              aria-label={`Virtual Walkthrough 360° — ${item.title}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[38px] text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-[#FAF7F0] hover:bg-[#9A5B13] hover:text-white dark:bg-[#1E1A13] dark:hover:bg-[#D69E56] dark:hover:text-[#121417] border border-[#9A5B13]/55 dark:border-[#D69E56]/55 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? '360° टूर'
                  : language === 'ar'
                    ? 'جولة 360°'
                    : '360° Tour'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setArViewerItem(item)}
              aria-label={`View in AR — ${item.title}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[38px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white hover:bg-[#121417] hover:text-white dark:bg-[#1C2129] dark:hover:bg-[#F7F7F4] dark:hover:text-[#121417] border border-[#D9D8D0] dark:border-[#3A414D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Scan className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? 'AR में देखें'
                  : language === 'ar'
                    ? 'عرض AR'
                    : 'View in AR'}
              </span>
            </button>
          </div>
        )}

        {item.division === 'premium-cars' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCar360Item(item)}
              aria-label={`360° Camera Video — ${item.title}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[38px] text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-[#FAF7F0] hover:bg-[#9A5B13] hover:text-white dark:bg-[#1E1A13] dark:hover:bg-[#D69E56] dark:hover:text-[#121417] border border-[#9A5B13]/55 dark:border-[#D69E56]/55 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? '360° वीडियो'
                  : language === 'ar'
                    ? 'فيديو 360°'
                    : '360° Video'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setArViewerItem(item)}
              aria-label={`View in AR — ${item.title}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-2 min-h-[38px] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white hover:bg-[#121417] hover:text-white dark:bg-[#1C2129] dark:hover:bg-[#F7F7F4] dark:hover:text-[#121417] border border-[#D9D8D0] dark:border-[#3A414D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Scan className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? 'AR में देखें'
                  : language === 'ar'
                    ? 'عرض AR'
                    : 'View in AR'}
              </span>
            </button>
          </div>
        )}

        {soldOut ? (
          <button
            type="button"
            onClick={() => setAlertTargetItem(item)}
            aria-label={`${hasAlert ? notifyCopy.alertActive : notifyCopy.notifyCta} — ${item.title}`}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
              hasAlert
                ? 'dark-keep-bg dark-keep-text bg-[#145C36] hover:bg-[#0F492A] text-white border border-[#2EB872]/50'
                : 'dark-keep-bg dark-keep-text bg-[#9A5B13] hover:bg-[#7F4A0E] text-white border border-[#D69E56]/60'
            }`}
          >
            {hasAlert ? (
              <BellRing className="w-3.5 h-3.5 text-[#9AE6B4] shrink-0" aria-hidden="true" />
            ) : (
              <Bell className="w-3.5 h-3.5 text-[#FCE3B8] shrink-0" aria-hidden="true" />
            )}
            <span>{hasAlert ? notifyCopy.alertActive : notifyCopy.notifyCta}</span>
          </button>
        ) : item.division === 'premium-cars' && onBookCar ? (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onBookCar(item)}
              title="Book Now — Pay via Card or UPI"
              aria-label={`Book Now via Card or UPI — ${item.title}`}
              className="dark-keep-bg dark-keep-text w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#9A5B13] hover:bg-[#7E490D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#FCE3B8] shrink-0" aria-hidden="true" />
              <span>
                {language === 'hi'
                  ? 'बुक करें'
                  : language === 'ar'
                    ? 'احجز الآن'
                    : 'Book Now'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onInquireItem(item)}
              title={item.actionLabel}
              aria-label={`${t.catalog.quickQuote} — ${item.title}`}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#1E2228] dark:hover:bg-[#2A3039] dark:text-[#F7F7F4] dark:border dark:border-[#3A414D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
            >
              <Zap className="w-3.5 h-3.5 text-[#D69E56] shrink-0" aria-hidden="true" />
              <span>{t.catalog.quickQuote}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onInquireItem(item)}
            title={item.actionLabel}
            aria-label={`${t.catalog.quickQuote} — ${item.title}`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
          >
            <Zap className="w-3.5 h-3.5 text-[#D69E56] dark:text-[#121417] shrink-0" aria-hidden="true" />
            <span>{t.catalog.quickQuote}</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
    );
  };

  return (
    <section
      id="portfolio"
      className="py-8 sm:py-10 lg:py-12 bg-[#F7F7F4] dark:bg-[#0B0D10] text-[#121417] dark:text-[#F7F7F4] transition-colors duration-200"
    >
      <span className="sr-only" role="status" aria-live="polite">
        {copiedRefCode ? copyRefCopy.ariaCopied(copiedRefCode) : ''}
      </span>
      <div className="max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#9A5B13] dark:text-[#F2B766] tracking-wide mb-2">
              <BrandHighlightText text={t.catalog.kicker} />
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#121417] dark:text-[#F7F7F4] text-balance">
              <BrandHighlightText text={t.catalog.headline} />
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 print:hidden">
            {/* Segmented Filter Control with Sliding Bar */}
            <div
              role="tablist"
              aria-label="Filter catalog by division"
              className="inline-flex items-center gap-1 p-1 bg-[#EBEAE4] dark:bg-[#16191D] border border-transparent dark:border-[#2A2E35] rounded-lg overflow-x-auto"
            >
              {FILTER_OPTIONS.map((option) => {
                const active = activeFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onFilterChange(option.id)}
                    className={`relative px-3.5 py-2 min-h-[36px] text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                      active
                        ? 'text-[#121417] dark:text-[#F7F7F4] font-semibold'
                        : 'text-[#525866] dark:text-[#C4CBD6] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="catalog-filter-sliding-pill"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        className="absolute inset-0 bg-white dark:bg-[#242932] rounded-md shadow-xs border-b-2 border-[#9A5B13] dark:border-[#D69E56]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{t.catalog.filters[option.id]}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56]"
            >
              <Printer className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
              <span>{t.catalog.printCatalog}</span>
            </button>
          </div>
        </div>

        {/* Dedicated Real-Time Keyword Search Bar (Title, Category, Location & All Fields) */}
        <CatalogSearchBar
          query={searchQuery}
          onQueryChange={setSearchQuery}
          scope={searchScope}
          onScopeChange={setSearchScope}
          matchCount={filteredItems.length}
          allDivisionMatchCount={allDivisionMatchCount}
          isDivisionFiltered={activeFilter !== 'all'}
          onSearchAllDivisions={() => onFilterChange('all')}
          suggestions={searchSuggestions}
          language={language}
        />

        {/* Results Count & Currency Controls Line */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#525866] dark:text-[#CBD1DB] pb-4 mb-6 border-b border-[#E3E2DC] dark:border-[#2A2E35]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums font-medium dark:text-[#E2E5EA]">
              {t.catalog.showingPrefix} {filteredItems.length} {t.catalog.ofWord}{' '}
              {CATALOG_ITEMS.length} {t.catalog.listingsWord}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#D9D8D0] dark:text-[#343942]">
              |
            </span>
            <div className="inline-flex flex-wrap items-center gap-2">
              <CurrencyToggle layoutId="catalog-currency-toggle" showRateHint />
            </div>
            <span aria-hidden="true" className="hidden sm:inline text-[#D9D8D0] dark:text-[#343942]">
              |
            </span>
            <div className="inline-flex items-center gap-1.5 print:hidden">
              <label
                htmlFor="catalog-sort-select"
                className="text-xs font-medium text-[#525866] dark:text-[#B4BCC8] whitespace-nowrap"
              >
                {t.catalog.sort.label}:
              </label>
              <div className="relative inline-flex items-center">
                <ArrowUpDown
                  className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] absolute start-2.5 pointer-events-none"
                  aria-hidden="true"
                />
                <select
                  id="catalog-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as CatalogSortOption)}
                  aria-label={t.catalog.sort.ariaLabel}
                  className={`appearance-none ps-8 pe-7 py-1.5 min-h-[32px] text-xs font-semibold rounded-md border transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                    sortBy !== 'featured'
                      ? 'bg-[#FAF7F0] dark:bg-[#22262E] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13]/65 dark:border-[#D69E56]/65'
                      : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                  }`}
                >
                  <option value="featured">{t.catalog.sort.featured}</option>
                  <option value="price-asc">{t.catalog.sort.priceAsc}</option>
                  <option value="price-desc">{t.catalog.sort.priceDesc}</option>
                  <option value="availability">{t.catalog.sort.availability}</option>
                  <option value="title-asc">{t.catalog.sort.titleAsc}</option>
                </select>
                <ChevronDown
                  className="w-3.5 h-3.5 text-[#525866] dark:text-[#B4BCC8] absolute end-2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
            <span aria-hidden="true" className="hidden sm:inline text-[#D9D8D0] dark:text-[#343942]">
              |
            </span>
            <button
              type="button"
              onClick={toggleWishlistSidebar}
              aria-expanded={isWishlistOpen}
              aria-controls="persistent-wishlist-sidebar"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer print:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
                isWishlistOpen || wishlistCount > 0
                  ? 'bg-[#FAF7F0] dark:bg-[#22262E] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13]/60 dark:border-[#D69E56]/60 hover:border-[#9A5B13] dark:hover:border-[#F2B766]'
                  : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  wishlistCount > 0
                    ? 'fill-[#C9414A] text-[#C9414A] dark:fill-[#E05A63] dark:text-[#E05A63]'
                    : 'text-[#9A5B13] dark:text-[#F2B766]'
                }`}
                aria-hidden="true"
              />
              <span>{t.catalog.wishlist.openButton}</span>
              <span className="font-mono text-[11px] font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                ({wishlistCount})
              </span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {activeFilter === 'real-estate' && (
              <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#121417] dark:text-[#F7F7F4]">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-[#525866] dark:text-[#CBD1DB]">{REAL_ESTATE_BDM_CONTACT.role}:</span>
                  <span className="font-semibold dark:text-white">{REAL_ESTATE_BDM_CONTACT.name}</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={REAL_ESTATE_BDM_CONTACT.phoneHref}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                  >
                    <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{REAL_ESTATE_BDM_CONTACT.phoneDisplay}</span>
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${REAL_ESTATE_BDM_CONTACT.email}`}
                    className="font-mono font-medium text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white transition-colors"
                  >
                    {REAL_ESTATE_BDM_CONTACT.email}
                  </a>
                  {onOpenLiveChat && (
                    <button
                      type="button"
                      onClick={() => onOpenLiveChat('real-estate')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#22262E] border border-[#9A5B13]/45 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                      <span>{t.footer.liveChat}</span>
                    </button>
                  )}
                </span>
                <span aria-hidden="true" className="text-[#9A5B13] dark:text-[#D69E56]">
                  |
                </span>
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-[#525866] dark:text-[#CBD1DB]">{REAL_ESTATE_CONTACT.role}:</span>
                  <span className="font-semibold dark:text-white">{REAL_ESTATE_CONTACT.name}</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${REAL_ESTATE_CONTACT.email}`}
                    className="font-mono font-medium text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white transition-colors"
                  >
                    {REAL_ESTATE_CONTACT.email}
                  </a>
                  {REAL_ESTATE_CONTACT.phoneDisplay && REAL_ESTATE_CONTACT.phoneHref && (
                    <>
                      <span aria-hidden="true">·</span>
                      <a
                        href={REAL_ESTATE_CONTACT.phoneHref}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                        <span>{REAL_ESTATE_CONTACT.phoneDisplay}</span>
                      </a>
                    </>
                  )}
                </span>
                <span aria-hidden="true" className="text-[#9A5B13] dark:text-[#D69E56]">
                  |
                </span>
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-[#525866] dark:text-[#CBD1DB]">
                    {REAL_ESTATE_SALES_HEAD_CONTACT.role}:
                  </span>
                  <span className="font-semibold dark:text-white">
                    {REAL_ESTATE_SALES_HEAD_CONTACT.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={REAL_ESTATE_SALES_HEAD_CONTACT.phoneHref}
                    dir="ltr"
                    className="inline-flex items-center gap-1 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                  >
                    <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{REAL_ESTATE_SALES_HEAD_CONTACT.phoneDisplay}</span>
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${REAL_ESTATE_SALES_HEAD_CONTACT.email}`}
                    className="font-mono font-medium text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white transition-colors"
                  >
                    {REAL_ESTATE_SALES_HEAD_CONTACT.email}
                  </a>
                  <a
                    href={REAL_ESTATE_SALES_HEAD_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg dark-keep-text inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-[11px] font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t.teamDirectory.whatsappAction}</span>
                  </a>
                  {onOpenLiveChat && (
                    <button
                      type="button"
                      onClick={() => onOpenLiveChat('real-estate')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#22262E] border border-[#9A5B13]/45 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                      <span>{t.footer.liveChat}</span>
                    </button>
                  )}
                </span>
              </div>
            )}
            {activeFilter === 'premium-cars' && (
              <div className="inline-flex flex-wrap items-center gap-2 text-xs text-[#121417] dark:text-[#F7F7F4]">
                <span className="text-[#525866] dark:text-[#CBD1DB]">{PREMIUM_CARS_CONTACT.role}:</span>
                <span className="font-semibold dark:text-white">{PREMIUM_CARS_CONTACT.name}</span>
                <span aria-hidden="true">·</span>
                <a
                  href={`mailto:${PREMIUM_CARS_CONTACT.email}`}
                  className="font-mono font-medium text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white transition-colors"
                >
                  {PREMIUM_CARS_CONTACT.email}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={PREMIUM_CARS_CONTACT.phoneHref}
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span>{PREMIUM_CARS_CONTACT.phoneDisplay}</span>
                </a>
                {onOpenVehicleCompare && (
                  <button
                    type="button"
                    onClick={() => onOpenVehicleCompare()}
                    className="print:hidden inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded-md bg-[#FAF7F0] dark:bg-[#221E17] border border-[#9A5B13]/50 dark:border-[#D69E56]/60 hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-[11px] font-semibold text-[#9A5B13] dark:text-[#F2B766] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {(PREMIUM_CARS_COMPARE_COPY[language] ?? PREMIUM_CARS_COMPARE_COPY.en).triggerLabel}
                    </span>
                    {comparedVehicleCount > 0 && (
                      <span className="font-mono tabular-nums">({comparedVehicleCount})</span>
                    )}
                  </button>
                )}
                {onOpenPriceDropAlerts && (
                  <button
                    type="button"
                    onClick={() => onOpenPriceDropAlerts()}
                    aria-label={
                      newPriceReductionCount > 0
                        ? `${
                            hasActivePriceAlert
                              ? (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                                  .triggerActiveLabel
                              : (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                                  .triggerLabel
                          } — ${(PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en).priceDropBadgeAria(newPriceReductionCount)}`
                        : undefined
                    }
                    className={`relative print:hidden inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded-md border text-[11px] font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                      newPriceReductionCount > 0
                        ? 'text-[#B42318] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2A1517] border-[#DC2626]/65 dark:border-[#F87171]/60 shadow-[0_0_16px_-4px_rgba(220,38,38,0.4)] dark:shadow-[0_0_18px_-4px_rgba(248,113,113,0.42)]'
                        : hasActivePriceAlert
                          ? 'text-[#1E6B43] dark:text-[#5BD68D] bg-[#F0F9F4] dark:bg-[#13261C] border-[#1E6B43]/50'
                          : 'text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#16191D] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
                    }`}
                  >
                    {hasActivePriceAlert ? (
                      <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Bell
                        className={`w-3.5 h-3.5 shrink-0 ${
                          newPriceReductionCount > 0
                            ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                            : 'text-[#9A5B13] dark:text-[#F2B766]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {hasActivePriceAlert
                        ? (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                            .triggerActiveLabel
                        : (PREMIUM_CARS_PRICE_ALERT_COPY[language] ?? PREMIUM_CARS_PRICE_ALERT_COPY.en)
                            .triggerLabel}
                    </span>
                    <PriceDropAlertButtonBadge count={newPriceReductionCount} />
                  </button>
                )}
              </div>
            )}
            {activeFilter === 'exports' && (
              <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#121417] dark:text-[#F7F7F4]">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-[#525866] dark:text-[#CBD1DB]">{EXPORTS_LEGAL_ADVISOR_CONTACT.role}:</span>
                  <span className="font-semibold dark:text-white">{EXPORTS_LEGAL_ADVISOR_CONTACT.name}</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href={EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay}</span>
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={`mailto:${EXPORTS_LEGAL_ADVISOR_CONTACT.email}`}
                    className="font-mono font-medium text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white transition-colors"
                  >
                    {EXPORTS_LEGAL_ADVISOR_CONTACT.email}
                  </a>
                  <a
                    href={EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dark-keep-bg inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold transition-colors"
                  >
                    <span>WhatsApp</span>
                    <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                  </a>
                </span>
                <span aria-hidden="true" className="text-[#9A5B13] dark:text-[#D69E56]">
                  |
                </span>
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-[#525866] dark:text-[#CBD1DB]">Exports:</span>
                  <a
                    href={`mailto:${EXPORTS_CONTACT.email}`}
                    className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors"
                  >
                    {EXPORTS_CONTACT.email}
                  </a>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#525866] dark:text-[#CBD1DB]">Imports:</span>
                  <a
                    href={`mailto:${DUBAI_OFFICE_CONTACT.email}`}
                    className="font-mono font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] transition-colors"
                  >
                    {DUBAI_OFFICE_CONTACT.email}
                  </a>
                </span>
              </div>
            )}
            {searchQuery.trim() !== '' && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] underline underline-offset-4 cursor-pointer print:hidden"
              >
                {t.catalog.clearSearch}
              </button>
            )}
          </div>
        </div>

        {/* Interactive Side-by-Side Comparison Tray */}
        <AnimatePresence initial={false}>
          {compareItems.length > 0 && (
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mb-6 rounded-xl border border-[#9A5B13]/45 dark:border-[#D69E56]/50 bg-[#FAF7F0] dark:bg-[#191611] px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 print:hidden"
            >
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] shrink-0">
                  <Scale className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                  <span className="tabular-nums">
                    {t.catalog.compare.trayTitle} ({compareItems.length}/{MAX_COMPARE_ITEMS})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {Array.from({ length: MAX_COMPARE_ITEMS }, (_, slotIdx) => {
                    const slotItem = compareItems[slotIdx];
                    if (!slotItem) {
                      return (
                        <div
                          key={`empty-slot-${slotIdx}`}
                          className="h-9 px-3 rounded-md border border-dashed border-[#D9D8D0] dark:border-[#343942] bg-white/50 dark:bg-[#121519]/60 inline-flex items-center text-[11px] text-[#6B7280] dark:text-[#8E95A2]"
                        >
                          {t.catalog.compare.emptySlotLabel} {slotIdx + 1}
                        </div>
                      );
                    }

                    return (
                      <div
                        key={slotItem.id}
                        className="h-9 ps-1.5 pe-2 rounded-md border border-[#9A5B13]/40 dark:border-[#D69E56]/45 bg-white dark:bg-[#16191D] inline-flex items-center gap-2 max-w-[205px]"
                      >
                        <div className="w-6 h-6 rounded overflow-hidden shrink-0 bg-[#EBEAE4] dark:bg-[#1E2228]">
                          <ResilientImage
                            src={slotItem.image}
                            alt={slotItem.imageAlt}
                            division={slotItem.division}
                            fallbackLabel={slotItem.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                          {slotItem.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(slotItem)}
                          aria-label={`${t.catalog.compare.removeAria} — ${slotItem.title}`}
                          className="w-5 h-5 inline-flex items-center justify-center rounded text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors shrink-0 cursor-pointer"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {compareItems.length < 2 && (
                  <span className="text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                    {t.catalog.compare.selectMoreHint}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="px-3 py-2 min-h-[36px] text-xs font-medium text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.catalog.compare.clearAll}
                </button>
                <button
                  type="button"
                  disabled={compareItems.length < 2}
                  onClick={() => {
                    if (
                      onOpenVehicleCompare &&
                      compareItems.length >= 2 &&
                      compareItems.every(isComparableCatalogVehicle)
                    ) {
                      onOpenVehicleCompare(compareItems.map((c) => c.id));
                    } else {
                      setCompareModalOpen(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    compareItems.length >= 2
                      ? 'bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417] cursor-pointer'
                      : 'bg-[#EBEAE4] dark:bg-[#1E2228] text-[#8E95A2] cursor-not-allowed'
                  }`}
                >
                  <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {t.catalog.compare.compareSelectedCta} ({compareItems.length})
                  </span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredItems.length === 0 ? (
          <div className="bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-12 text-center">
            <h3 className="font-display text-lg font-semibold text-[#121417] dark:text-[#F7F7F4] mb-2">
              {t.catalog.noResultsTitle}
            </h3>
            <p className="text-sm text-[#525866] dark:text-[#CBD1DB] mb-6 max-w-md mx-auto">
              {t.catalog.noResultsBody}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {activeFilter !== 'all' && searchQuery.trim() !== '' && allDivisionMatchCount > 0 && (
                <button
                  type="button"
                  onClick={() => onFilterChange('all')}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#9A5B13] hover:bg-[#7E490D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {language === 'hi'
                    ? `सभी विभागों में देखें (${allDivisionMatchCount})`
                    : language === 'ar'
                      ? `عرض النتائج في جميع الأقسام (${allDivisionMatchCount})`
                      : `Show ${allDivisionMatchCount} in All Divisions`}
                </button>
              )}
              {searchScope !== 'all' && searchQuery.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setSearchScope('all')}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {language === 'hi'
                    ? 'सभी फ़ील्ड में खोजें'
                    : language === 'ar'
                      ? 'البحث في جميع الحقول'
                      : 'Search All Fields'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onFilterChange('all');
                  setSearchQuery('');
                  setSearchScope('all');
                  setSortBy('featured');
                }}
                className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.catalog.resetFilters}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5" aria-label={t.catalog.portfolioMarqueeKicker}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                <span className="w-6 h-6 rounded-md bg-[#FAF7F0] dark:bg-[#22262E] border border-[#9A5B13]/35 dark:border-[#D69E56]/45 flex items-center justify-center text-[#9A5B13] dark:text-[#F2B766] shrink-0">
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <span>{t.catalog.portfolioMarqueeKicker}</span>
                <span className="font-mono text-[11px] font-medium text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                  ({filteredItems.length})
                </span>
                {searchQuery.trim() !== '' && (
                  <span className="text-[11px] font-normal text-[#525866] dark:text-[#B4BCC8]">
                    · “{searchQuery.trim()}”
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 print:hidden">
                {layoutMode === 'reel' && (
                  <p className="hidden sm:block text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                    {t.catalog.portfolioMarqueeHint}
                  </p>
                )}
                <div
                  role="tablist"
                  aria-label="Catalog layout view"
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EBEAE4] dark:bg-[#16191D] border border-[#D9D8D0]/80 dark:border-[#2A2E35]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={layoutMode === 'slider'}
                    onClick={() => setLayoutMode('slider')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      layoutMode === 'slider'
                        ? 'bg-white dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                        : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    <GalleryHorizontal className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi' ? 'स्लाइडर' : language === 'ar' ? 'سلايدر' : 'Slider'}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={layoutMode === 'grid'}
                    onClick={() => setLayoutMode('grid')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      layoutMode === 'grid'
                        ? 'bg-white dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                        : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi' ? 'ग्रिड' : language === 'ar' ? 'شبكة' : 'Grid'}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={layoutMode === 'reel'}
                    onClick={() => setLayoutMode('reel')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      layoutMode === 'reel'
                        ? 'bg-white dark:bg-[#242932] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                        : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    <GalleryHorizontalEnd className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi' ? 'रील' : language === 'ar' ? 'شريط' : 'Reel'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {layoutMode === 'slider' ? (
              <PortfolioCatalogSlider
                items={filteredItems}
                resetKey={`${activeFilter}-${sortBy}-${searchScope}-${searchQuery.trim().toLowerCase()}`}
                language={language}
                renderCard={renderCatalogCard}
              />
            ) : layoutMode === 'grid' ? (
              <AnimatedStaggerGrid
                key={`catalog-grid-${activeFilter}-${sortBy}-${searchScope}`}
                resetKey={`${activeFilter}-${sortBy}-${searchScope}-${searchQuery.trim().toLowerCase()}`}
                columns={{ base: 1, md: 2, lg: 3 }}
                rowStaggerDelay={0.055}
                maxDelay={0.42}
                threshold={0.04}
                rootMargin="0px 0px -24px 0px"
                className="print-catalog-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6 items-stretch"
              >
                {filteredItems.map((item, idx) => (
                  <AnimatedStaggerItem
                    key={`grid-card-${item.id}`}
                    index={idx}
                    className="flex hover:z-10 focus-within:z-10"
                  >
                    <CatalogCardTilt maxTiltDeg={4.2} hoverScale={1.024} hoverLiftPx={4}>
                      {renderCatalogCard(
                        item,
                        `portfolio-grid-${item.id}`,
                        'w-full h-full group-hover/tilt:border-[#9A5B13]/65 dark:group-hover/tilt:border-[#D69E56]/65 transition-colors duration-200'
                      )}
                    </CatalogCardTilt>
                  </AnimatedStaggerItem>
                ))}
              </AnimatedStaggerGrid>
            ) : (
              <div
                dir="ltr"
                className="relative overflow-hidden rounded-xl border border-[#E3E2DC] dark:border-[#2A2E35] bg-[#EFECE4]/70 dark:bg-[#101317] py-5 group"
              >
                <div
                  key={`marquee-track-${activeFilter}-${sortBy}`}
                  className={`flex w-max ${
                    useWideSpeed ? 'animate-catalog-marquee-wide' : 'animate-catalog-marquee'
                  } group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]`}
                >
                  {[0, 1].map((dup) => (
                    <div
                      key={dup}
                      className={
                        dup === 0
                          ? 'print-catalog-grid flex items-stretch gap-5 px-2.5 shrink-0'
                          : 'flex items-stretch gap-5 px-2.5 shrink-0 print:hidden'
                      }
                    >
                      {marqueeCatalogItems.map((item, idx) =>
                        dup === 0 && idx < 5 && !prefersReducedMotion ? (
                          <AnimatedStaggerItem
                            key={`portfolio-marquee-wrap-${dup}-${item.id}-${idx}`}
                            index={idx}
                            variant="fade-up"
                            distance={18}
                            scale={0.985}
                            duration={0.42}
                            delay={idx * 0.065}
                            easing="snappy"
                            threshold={0.02}
                            rootMargin="0px 120px 0px 0px"
                            className="flex shrink-0"
                          >
                            {renderCatalogCard(
                              item,
                              `portfolio-marquee-${dup}-${item.id}-${idx}`,
                              'w-[310px] sm:w-[355px] h-full shrink-0'
                            )}
                          </AnimatedStaggerItem>
                        ) : (
                          renderCatalogCard(
                            item,
                            `portfolio-marquee-${dup}-${item.id}-${idx}`,
                            'w-[310px] sm:w-[355px] shrink-0'
                          )
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Specification Detail Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-item-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          onClick={handleCloseInspectedModal}
        >
          <div
            dir={dir}
            className={`bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl ${
              selectedItem.division === 'premium-cars' ? 'max-w-3xl' : 'max-w-2xl'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E3E2DC] dark:border-[#2A2E35] sticky top-0 bg-white dark:bg-[#16191D] z-20">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleBackToCatalog}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-[#F7F7F4] dark:bg-[#1E2228] hover:bg-[#FAF7F0] dark:hover:bg-[#242932] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" aria-hidden="true" />
                  <span>{t.catalog.backToCatalog}</span>
                </button>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#C4CBD6] min-w-0">
                  <span className="font-semibold text-[#9A5B13] dark:text-[#F2B766] truncate">{selectedItem.divisionLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr" className="font-mono tabular-nums dark:text-[#E2E5EA] shrink-0">{selectedItem.referenceCode}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyReferenceCode(selectedItem.referenceCode)}
                    aria-label={
                      copiedRefCode === selectedItem.referenceCode
                        ? copyRefCopy.ariaCopied(selectedItem.referenceCode)
                        : copyRefCopy.ariaCopy(selectedItem.referenceCode)
                    }
                    className={`inline-flex items-center gap-1 px-2 py-0.5 min-h-[26px] rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] print:hidden ${
                      copiedRefCode === selectedItem.referenceCode
                        ? 'bg-[#1E6B43]/12 dark:bg-[#5BD68D]/15 border-[#1E6B43]/45 dark:border-[#5BD68D]/50 text-[#1E6B43] dark:text-[#5BD68D]'
                        : 'bg-[#FAF9F5] dark:bg-[#1E2228] border-[#D9D8D0] dark:border-[#343942] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
                    }`}
                  >
                    {copiedRefCode === selectedItem.referenceCode ? (
                      <>
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{copyRefCopy.copiedLabel}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 shrink-0 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                        <span className="hidden sm:inline">{copyRefCopy.buttonLabel}</span>
                        <span className="sm:hidden">{copyRefCopy.shortLabel}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseInspectedModal}
                aria-label="Close specifications modal"
                className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#F7F7F4] dark:hover:bg-[#22262E] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {supports3DView(selectedItem) && (
              <div className="px-6 py-2.5 bg-[#FAFAF8] dark:bg-[#121519] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label={`${selectedItem.title} view mode`}
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EBEAE4] dark:bg-[#1B1F26] border border-[#D9D8D0]/60 dark:border-[#2E3440]"
                >
                  {selectedItem.division === 'premium-cars' && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={modalViewMode === '360'}
                      onClick={() => setModalViewMode('360')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                        modalViewMode === '360'
                          ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                          : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                      <span>
                        {language === 'hi'
                          ? '360° व्यू'
                          : language === 'ar'
                            ? 'عرض 360°'
                            : '360° View'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalViewMode === '3d'}
                    onClick={() => setModalViewMode('3d')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      modalViewMode === '3d'
                        ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                        : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{t.catalog.view3d.interactive3dView}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalViewMode === 'photo'}
                    onClick={() => setModalViewMode('photo')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      modalViewMode === 'photo'
                        ? 'bg-white dark:bg-[#272D37] text-[#121417] dark:text-[#F7F7F4] shadow-xs'
                        : 'text-[#525866] dark:text-[#B4BCC8] hover:text-[#121417] dark:hover:text-white'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                    <span>{t.catalog.view3d.photoView}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[11px] text-[#525866] dark:text-[#B4BCC8] hidden sm:inline">
                    {modalViewMode === '360'
                      ? language === 'hi'
                        ? 'ड्रैग करें या 0°–360° स्लाइडर चलाएँ'
                        : language === 'ar'
                          ? 'اسحب أو حرّك شريط 0°–360°'
                          : 'Drag to orbit · Click + hotspots'
                      : modalViewMode === '3d'
                        ? t.catalog.view3d.interactiveHint
                        : t.catalog.lightbox.panHint}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = selectedItem;
                      handleCloseInspectedModal();
                      setArViewerItem(chosen);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] text-xs font-semibold text-[#F7F7F4] bg-[#121417] hover:bg-[#9A5B13] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <Scan className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'hi'
                        ? 'AR में देखें'
                        : language === 'ar'
                          ? 'عرض بالواقع المعزز'
                          : 'View in AR'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {modalViewMode === '360' && selectedItem.division === 'premium-cars' ? (
              <CarDetail360Viewer
                item={selectedItem}
                onOpenTheater360={() => {
                  const chosen = selectedItem;
                  handleCloseInspectedModal();
                  setCar360Item(chosen);
                }}
              />
            ) : modalViewMode === '3d' && supports3DView(selectedItem) ? (
              <CatalogItem3DViewport item={selectedItem} />
            ) : (
              <CatalogItemImageMagnifier
                item={selectedItem}
                onOpenFullscreen={() => openLightboxForItem(selectedItem)}
              />
            )}

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h3
                  id="modal-item-title"
                  className="font-display text-2xl font-bold text-[#121417] dark:text-[#F7F7F4] mb-1"
                >
                  {searchQuery.trim()
                    ? highlightSearchTerms(selectedItem.title, searchQuery)
                    : selectedItem.title}
                </h3>
                <p className="text-sm text-[#525866] dark:text-[#CBD1DB]">
                  {searchQuery.trim()
                    ? highlightSearchTerms(selectedItem.subtitle, searchQuery)
                    : selectedItem.subtitle}{' '}
                  ·{' '}
                  {searchQuery.trim() && searchScope === 'all'
                    ? highlightSearchTerms(selectedItem.availability, searchQuery)
                    : selectedItem.availability}
                </p>
              </div>

              <div className="border-t border-[#E3E2DC] dark:border-[#2A2E35] pt-5">
                <h4 className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-3">
                  {t.catalog.verifiedSpecs}
                </h4>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedItem.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="bg-[#F7F7F4] dark:bg-[#1E2228] p-3.5 rounded-md border border-[#E3E2DC] dark:border-[#2E3440]"
                    >
                      <dt className="text-xs text-[#525866] dark:text-[#B4BCC8] mb-1">
                        {searchQuery.trim() && searchScope === 'all'
                          ? highlightSearchTerms(spec.label, searchQuery)
                          : spec.label}
                      </dt>
                      <dd className="text-sm font-medium text-[#121417] dark:text-[#F7F7F4] tabular-nums">
                        {searchQuery.trim() && searchScope === 'all'
                          ? highlightSearchTerms(spec.value, searchQuery)
                          : spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="border-t border-[#E3E2DC] dark:border-[#2A2E35] pt-5">
                <h4 className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] mb-3">
                  {t.catalog.auditHighlights}
                </h4>
                <ul className="space-y-2.5">
                  {selectedItem.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2.5 text-sm text-[#4B515C] dark:text-[#DCE0E8]">
                      <Check className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0 mt-0.5" />
                      <span>
                        {searchQuery.trim() && searchScope === 'all'
                          ? highlightSearchTerms(highlight, searchQuery)
                          : highlight}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs text-[#525866] dark:text-[#B4BCC8]">
                    {t.catalog.commercialBasis}:{' '}
                    <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {searchQuery.trim() && searchScope === 'all'
                        ? highlightSearchTerms(selectedItem.priceOrRate, searchQuery)
                        : selectedItem.priceOrRate}
                    </span>
                  </div>
                  {(selectedItem.estimateRangeInr || selectedItem.rentalEstimateInr) && (
                    <div className="space-y-1.5">
                      {selectedItem.estimateRangeInr && (
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="text-[#525866] dark:text-[#B4BCC8]">
                            {t.currency.indicativeEstimate}:{' '}
                            <span dir="ltr" className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                              {formatEstimateRange(selectedItem.estimateRangeInr, currency)}
                            </span>{' '}
                            <span className="text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                              · {t.currency.units[selectedItem.estimateRangeInr.unitKey]}
                            </span>
                          </span>
                          <CurrencyToggle layoutId="modal-currency-toggle" compact />
                        </div>
                      )}
                      {selectedItem.rentalEstimateInr && (
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="text-[#525866] dark:text-[#B4BCC8]">
                            {t.currency.rentalRateLabel}:{' '}
                            <span dir="ltr" className="font-mono font-semibold text-[#9A5B13] dark:text-[#F2B766] tabular-nums">
                              {formatEstimateRange(selectedItem.rentalEstimateInr, currency)}
                            </span>{' '}
                            <span className="text-[11px] text-[#525866] dark:text-[#B4BCC8]">
                              · {t.currency.units[selectedItem.rentalEstimateInr.unitKey]}
                            </span>
                          </span>
                          {!selectedItem.estimateRangeInr && (
                            <CurrencyToggle layoutId="modal-currency-toggle" compact />
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {selectedItem.division === 'real-estate' && (
                    <div className="space-y-1 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#CBD1DB]">
                        <span>{REAL_ESTATE_BDM_CONTACT.role}:</span>
                        <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                          {REAL_ESTATE_BDM_CONTACT.name}
                        </span>
                        <a
                          href={REAL_ESTATE_BDM_CONTACT.phoneHref}
                          className="inline-flex items-center gap-1 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] tabular-nums"
                        >
                          <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                          <span>{REAL_ESTATE_BDM_CONTACT.phoneDisplay}</span>
                        </a>
                        <a
                          href={`mailto:${REAL_ESTATE_BDM_CONTACT.email}`}
                          className="font-mono text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white"
                        >
                          {REAL_ESTATE_BDM_CONTACT.email}
                        </a>
                        {onOpenLiveChat && (
                          <button
                            type="button"
                            onClick={() => {
                              handleCloseInspectedModal();
                              onOpenLiveChat('real-estate');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#22262E] border border-[#9A5B13]/45 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                            <span>{t.footer.liveChat}</span>
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#CBD1DB]">
                        <span>{REAL_ESTATE_CONTACT.role}:</span>
                        <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                          {REAL_ESTATE_CONTACT.name}
                        </span>
                        <a
                          href={`mailto:${REAL_ESTATE_CONTACT.email}`}
                          className="font-mono text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white"
                        >
                          {REAL_ESTATE_CONTACT.email}
                        </a>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#CBD1DB]">
                        <span>{REAL_ESTATE_SALES_HEAD_CONTACT.role}:</span>
                        <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                          {REAL_ESTATE_SALES_HEAD_CONTACT.name}
                        </span>
                        <a
                          href={REAL_ESTATE_SALES_HEAD_CONTACT.phoneHref}
                          dir="ltr"
                          className="inline-flex items-center gap-1 font-mono font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] tabular-nums"
                        >
                          <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                          <span>{REAL_ESTATE_SALES_HEAD_CONTACT.phoneDisplay}</span>
                        </a>
                        <a
                          href={`mailto:${REAL_ESTATE_SALES_HEAD_CONTACT.email}`}
                          className="font-mono text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white"
                        >
                          {REAL_ESTATE_SALES_HEAD_CONTACT.email}
                        </a>
                        <a
                          href={REAL_ESTATE_SALES_HEAD_CONTACT.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="dark-keep-bg dark-keep-text inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-[11px] font-semibold text-white transition-colors whitespace-nowrap"
                        >
                          <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{t.teamDirectory.whatsappAction}</span>
                        </a>
                        {onOpenLiveChat && (
                          <button
                            type="button"
                            onClick={() => {
                              handleCloseInspectedModal();
                              onOpenLiveChat('real-estate');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF7F0] dark:bg-[#22262E] border border-[#9A5B13]/45 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-[11px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                            <span>{t.footer.liveChat}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {selectedItem.division === 'exports' && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#CBD1DB] pt-0.5">
                      <span>{EXPORTS_LEGAL_ADVISOR_CONTACT.role}:</span>
                      <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {EXPORTS_LEGAL_ADVISOR_CONTACT.name}
                      </span>
                      <a
                        href={EXPORTS_LEGAL_ADVISOR_CONTACT.phoneHref}
                        className="inline-flex items-center gap-1 font-mono font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] tabular-nums"
                      >
                        <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                        <span>{EXPORTS_LEGAL_ADVISOR_CONTACT.phoneDisplay}</span>
                      </a>
                      <a
                        href={`mailto:${EXPORTS_LEGAL_ADVISOR_CONTACT.email}`}
                        className="font-mono text-[#9A5B13] dark:text-[#F2B766] hover:text-[#121417] dark:hover:text-white"
                      >
                        {EXPORTS_LEGAL_ADVISOR_CONTACT.email}
                      </a>
                      <a
                        href={EXPORTS_LEGAL_ADVISOR_CONTACT.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="dark-keep-bg inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#126032] hover:bg-[#0D4A26] text-white text-[11px] font-semibold"
                      >
                        WhatsApp
                      </a>
                    </div>
                  )}
                  {selectedItem.division === 'premium-cars' && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#525866] dark:text-[#CBD1DB]">
                      <span>{PREMIUM_CARS_CONTACT.role}:</span>
                      <span className="font-semibold text-[#121417] dark:text-[#F7F7F4]">
                        {PREMIUM_CARS_CONTACT.name}
                      </span>
                      <a
                        href={`mailto:${PREMIUM_CARS_CONTACT.email}`}
                        className="font-mono text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white"
                      >
                        {PREMIUM_CARS_CONTACT.email}
                      </a>
                      <a
                        href={PREMIUM_CARS_CONTACT.phoneHref}
                        className="inline-flex items-center gap-1 font-mono font-medium text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] tabular-nums"
                      >
                        <Phone className="w-3 h-3 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                        <span>{PREMIUM_CARS_CONTACT.phoneDisplay}</span>
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-pressed={isWishlisted(selectedItem.id)}
                    onClick={() => toggleWishlist(selectedItem.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] ${
                      isWishlisted(selectedItem.id)
                        ? 'bg-[#FAF1F1] dark:bg-[#2A1B1E] text-[#B42318] dark:text-[#F07178] border-[#C9414A]/55 dark:border-[#E05A63]/60'
                        : 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#C9414A] dark:hover:border-[#E05A63]'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isWishlisted(selectedItem.id)
                          ? 'fill-[#C9414A] text-[#C9414A] dark:fill-[#E05A63] dark:text-[#E05A63]'
                          : 'text-[#9A5B13] dark:text-[#F2B766]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {isWishlisted(selectedItem.id)
                        ? t.catalog.wishlist.savedButton
                        : t.catalog.wishlist.saveButton}
                    </span>
                  </button>
                  <label
                    title={
                      compareIds.length >= MAX_COMPARE_ITEMS && !compareIds.includes(selectedItem.id)
                        ? t.catalog.compare.limitReached
                        : t.catalog.compare.addButton
                    }
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap select-none has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#9A5B13] ${
                      compareIds.includes(selectedItem.id)
                        ? 'bg-[#FAF7F0] dark:bg-[#242932] text-[#9A5B13] dark:text-[#F2B766] border-[#9A5B13] dark:border-[#D69E56] cursor-pointer'
                        : compareIds.length >= MAX_COMPARE_ITEMS
                          ? 'bg-[#F2F1EC] dark:bg-[#14171C] text-[#8E95A2] border-[#E3E2DC] dark:border-[#262A33] cursor-not-allowed opacity-70'
                          : 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={compareIds.includes(selectedItem.id)}
                      disabled={
                        compareIds.length >= MAX_COMPARE_ITEMS &&
                        !compareIds.includes(selectedItem.id)
                      }
                      onChange={() => handleToggleCompare(selectedItem)}
                      aria-label={`${t.catalog.compare.addButton} — ${selectedItem.title}`}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 rounded-[3px] border inline-flex items-center justify-center shrink-0 transition-colors ${
                        compareIds.includes(selectedItem.id)
                          ? 'bg-[#9A5B13] border-[#9A5B13] dark:bg-[#D69E56] dark:border-[#D69E56] text-white dark:text-[#121417]'
                          : 'bg-white dark:bg-[#14171C] border-[#B6B5AC] dark:border-[#4B5260]'
                      }`}
                    >
                      {compareIds.includes(selectedItem.id) && (
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      )}
                    </span>
                    <span>{t.catalog.compare.addButton}</span>
                  </label>
                  {selectedItem.division === 'real-estate' && (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = selectedItem;
                        handleCloseInspectedModal();
                        setWalkthroughItem(chosen);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-[#FAF7F0] dark:bg-[#1E1A13] border border-[#9A5B13]/60 dark:border-[#D69E56]/60 hover:bg-[#9A5B13] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {language === 'hi'
                          ? 'वर्चुअल वॉकथ्रू'
                          : language === 'ar'
                            ? 'جولة افتراضية'
                            : 'Virtual Walkthrough'}
                      </span>
                    </button>
                  )}
                  {selectedItem.division === 'premium-cars' && (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = selectedItem;
                        handleCloseInspectedModal();
                        setCar360Item(chosen);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#9A5B13] dark:text-[#F2B766] bg-[#FAF7F0] dark:bg-[#1E1A13] border border-[#9A5B13]/60 dark:border-[#D69E56]/60 hover:bg-[#9A5B13] hover:text-white dark:hover:bg-[#D69E56] dark:hover:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {language === 'hi'
                          ? '360° कैमरा वीडियो'
                          : language === 'ar'
                            ? 'فيديو كاميرا 360°'
                            : '360° Camera Video'}
                      </span>
                    </button>
                  )}
                  {supports3DView(selectedItem) && (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = selectedItem;
                        handleCloseInspectedModal();
                        setArViewerItem(chosen);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#9A5B13]/60 dark:border-[#D69E56]/60 hover:bg-[#121417] hover:text-white dark:hover:bg-[#F7F7F4] dark:hover:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Scan className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                      <span>
                        {language === 'hi'
                          ? 'AR में देखें'
                          : language === 'ar'
                            ? 'عرض AR'
                            : 'View in AR'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = selectedItem;
                      handleCloseInspectedModal();
                      setQrModalItem(chosen);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] bg-white dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <QrCode className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
                    <span>{t.catalog.qrButton}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseInspectedModal}
                    className="px-4 py-2.5 min-h-[40px] text-xs font-medium text-[#121417] dark:text-[#F7F7F4] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#121417] dark:hover:border-[#D69E56] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.catalog.close}
                  </button>
                  {isVehicleSoldOut(selectedItem) ? (
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = selectedItem;
                        handleCloseInspectedModal();
                        setAlertTargetItem(chosen);
                      }}
                      className={`inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[40px] text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap dark-keep-bg dark-keep-text ${
                        savedAlerts[selectedItem.id]
                          ? 'bg-[#145C36] hover:bg-[#0F492A] text-white'
                          : 'bg-[#9A5B13] hover:bg-[#7F4A0E] text-white'
                      }`}
                    >
                      {savedAlerts[selectedItem.id] ? (
                        <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {savedAlerts[selectedItem.id]
                          ? notifyCopy.alertActive
                          : notifyCopy.notifyCta}
                      </span>
                    </button>
                  ) : (
                    <>
                      {selectedItem.division === 'premium-cars' && onBookCar && (
                        <button
                          type="button"
                          onClick={() => {
                            const chosen = selectedItem;
                            handleCloseInspectedModal();
                            onBookCar(chosen);
                          }}
                          className="dark-keep-bg dark-keep-text inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#9A5B13] hover:bg-[#7E490D] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#FCE3B8]" aria-hidden="true" />
                          <span>
                            {language === 'hi'
                              ? 'बुक करें · कार्ड / UPI'
                              : language === 'ar'
                                ? 'احجز الآن · بطاقة / UPI'
                                : 'Book Now · Card / UPI'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const chosen = selectedItem;
                          handleCloseInspectedModal();
                          onInquireItem(chosen);
                        }}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[40px] text-xs font-semibold text-white bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] dark:text-[#121417] rounded-md transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{selectedItem.actionLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Real Estate Interactive 360° Virtual Walkthrough Modal */}
      <RealEstateWalkthroughModal
        item={walkthroughItem}
        onClose={() => setWalkthroughItem(null)}
        onInspectSpecs={(item) => setSelectedItem(item)}
        onInquireItem={onInquireItem}
      />
      {/* Premium Cars Interactive 360° Camera Video Modal */}
      <Car360CameraModal
        item={car360Item}
        onClose={() => setCar360Item(null)}
        onInspectSpecs={(item) => setSelectedItem(item)}
        onInquireItem={onInquireItem}
      />
      {/* Interactive Augmented Reality (AR) Viewer Modal for Cars & Real Estate */}
      <CatalogArViewerModal
        item={arViewerItem}
        onClose={() => setArViewerItem(null)}
        onInspectSpecs={(item) => setSelectedItem(item)}
        onInquireItem={onInquireItem}
      />
      {/* Sold-Out Vehicle Stock Alert Modal */}
      <VehicleStockAlertModal
        vehicle={alertTargetItem}
        onClose={() => setAlertTargetItem(null)}
      />
      {/* Catalog Item Mobile QR Modal */}
      <CatalogItemQrModal
        item={qrModalItem}
        onClose={() => setQrModalItem(null)}
        onQuickQuote={onInquireItem}
      />
      {/* Fullscreen Zoomable Lightbox Gallery */}
      <CatalogLightboxModal
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
        onInspectSpecs={(item) => setSelectedItem(item)}
        onInquireItem={onInquireItem}
      />
      {/* Persistent Floating 'Compare Selected' Button Bar (visible when 2+ items selected) */}
      <AnimatePresence>
        {compareItems.length >= 2 && !compareModalOpen && (
          <motion.div
            role="region"
            aria-label={t.catalog.compare.trayTitle}
            dir={dir}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-[4.75rem] lg:bottom-5 left-1/2 -translate-x-1/2 z-[42] max-w-[calc(100vw-8.5rem)] print:hidden"
          >
            <div className="dark-keep-bg dark-keep-text bg-[#121417] dark:bg-[#1E2228] text-[#F7F7F4] border border-[#D69E56]/60 rounded-lg shadow-2xl ps-2.5 pe-1.5 py-1.5 flex items-center gap-2.5">
              <div className="hidden sm:flex items-center -space-x-1.5 rtl:space-x-reverse shrink-0">
                {compareItems.map((entry) => (
                  <div
                    key={`dock-thumb-${entry.id}`}
                    className="w-7 h-7 rounded overflow-hidden border border-[#121417] dark:border-[#1E2228] bg-[#242932] shrink-0"
                    title={entry.title}
                  >
                    <ResilientImage
                      src={entry.image}
                      alt={entry.imageAlt}
                      division={entry.division}
                      fallbackLabel={entry.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>

              <span className="hidden md:inline text-xs font-medium text-[#D6DCE5] tabular-nums whitespace-nowrap shrink-0">
                {compareItems.length}/{MAX_COMPARE_ITEMS} {t.catalog.compare.selectedCountLabel}
              </span>

              <button
                type="button"
                onClick={() => {
                  if (
                    onOpenVehicleCompare &&
                    compareItems.length >= 2 &&
                    compareItems.every(isComparableCatalogVehicle)
                  ) {
                    onOpenVehicleCompare(compareItems.map((c) => c.id));
                  } else {
                    setCompareModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] text-xs font-semibold text-[#121417] bg-[#D69E56] hover:bg-[#E5B06B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t.catalog.compare.compareSelectedCta} ({compareItems.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCompareIds([])}
                aria-label={t.catalog.compare.clearAll}
                title={t.catalog.compare.clearAll}
                className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#B4BCC8] hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D69E56]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Side-by-Side Specification Compare Modal */}
      <CatalogCompareModal
        items={compareItems}
        maxItems={MAX_COMPARE_ITEMS}
        isOpen={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        onRemoveItem={(itemId) => {
          const next = compareIds.filter((id) => id !== itemId);
          setCompareIds(next);
          if (next.length === 0) {
            setCompareModalOpen(false);
          }
        }}
        onClearAll={() => setCompareIds([])}
        onInspectItem={(item) => setSelectedItem(item)}
        onInquireItem={onInquireItem}
      />
    </section>
  );
}
