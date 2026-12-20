/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  FileText,
  Globe,
  MapPin,
  MessageSquareQuote,
  PlaySquare,
  ShieldCheck,
  Star,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { TrustIndicators } from './components/TrustIndicators';
import { ManagingDirectorProfile } from './components/ManagingDirectorProfile';
import { Leadership } from './components/Leadership';
import { TeamMembersSection } from './components/TeamMembersSection';
import { DivisionsSection } from './components/DivisionsSection';
import { CatalogFilter, PortfolioCatalog } from './components/PortfolioCatalog';
import { VehicleSalesSection } from './components/VehicleSalesSection';
import { MediaReelsSection } from './components/MediaReelsSection';
import { TrackRecordSection } from './components/TrackRecordSection';
import { ClientTestimonials } from './components/ClientTestimonials';
import { ServiceReviewsSection } from './components/ServiceReviewsSection';
import {
  EnterpriseCertificateKind,
  IsoCertificateModal,
  IsoCertificateSection,
} from './components/IsoCertificateSection';
import { VegetableExportCertifications } from './components/VegetableExportCertifications';
import { PremiumBrochureSection } from './components/PremiumBrochureSection';
import { ServicesSummaryPdfModal } from './components/ServicesSummaryPdfModal';
import { ClientPortalModal } from './components/ClientPortalModal';
import { CareersSection } from './components/CareersSection';
import { ConsultationDesk, InquiryDivision } from './components/ConsultationDesk';
import { CarBookingPaymentModal } from './components/CarBookingPaymentModal';
import {
  MAX_COMPARED_VEHICLES,
  PremiumCarsCompareModal,
} from './components/PremiumCarsCompareModal';
import { PremiumCarsPriceDropModal } from './components/PremiumCarsPriceDropModal';
import { CarBookingTarget } from './utils/carBookingTypes';
import {
  PRICE_ALERTS_EVENT,
  PRICE_REDUCTIONS_EVENT,
  VehiclePriceReductionEntry,
  acknowledgePriceReductions,
  detectAndRecordVehiclePriceReductions,
  loadPriceDropSubscription,
  loadUnacknowledgedPriceReductions,
} from './utils/priceDropAlerts';
import {
  loadPriceDropAudioChimeEnabled,
  playPriceDropChime,
} from './audio/priceDropChime';
import {
  ComparableVehicle,
  DEFAULT_COMPARED_VEHICLE_IDS,
  buildBaseComparableVehicles,
} from './utils/vehicleCompareCatalog';
import { Footer } from './components/Footer';
import { LiveChatWidget } from './components/LiveChatWidget';
import {
  CATALOG_ITEMS,
  CatalogItem,
  DIRECTOR_CONTACT,
  DivisionId,
  DUBAI_OFFICE_CONTACT,
  OFFICE_LOCATION,
  SERVICE_REVIEWS,
  TrustIndicator,
} from './data/enterpriseData';
import { Language, LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { CurrencyProvider } from './currency/CurrencyContext';
import { ThemeProvider } from './theme/ThemeContext';
import { WishlistProvider } from './wishlist/WishlistContext';
import { WishlistSidebar } from './components/WishlistSidebar';
import { MobileBottomDrawer } from './components/MobileBottomDrawer';
import { PremiumMovingBackdrop } from './components/PremiumMovingBackdrop';
import { ActivityToast } from './components/ActivityToast';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { AnimatedSection } from './components/AnimatedSection';
import { LuxuryTickerRibbon } from './components/LuxuryTickerRibbon';
import { PartnerLogosMarquee } from './components/PartnerLogosMarquee';
import { CustomerLoyaltyMarquee } from './components/CustomerLoyaltyMarquee';
import { LanguageChangeToast } from './components/LanguageChangeToast';
import { CurrencyChangeToast } from './components/CurrencyChangeToast';
import { AccessibilityControlsWidget } from './components/AccessibilityControlsWidget';
import { QuickLinksMenu } from './components/QuickLinksMenu';
import { OperationsMapSection } from './components/OperationsMapSection';
import { FocusLightingOverlay } from './components/FocusLightingOverlay';
import { GoldSectionDivider } from './components/GoldSectionDivider';
import { CompactSectionHub } from './components/CompactSectionHub';
import { QuickScanQrSection } from './components/QuickScanQrSection';
import { GlobalKeyboardShortcuts } from './components/GlobalKeyboardShortcuts';
import { OfflineIndicator } from './components/OfflineIndicator';
import { downloadPremiumBrochurePdf } from './utils/brochurePdf';

type PeopleHubTab = 'leadership' | 'team' | 'careers';
type ProofHubTab = 'track-record' | 'media' | 'operations-map' | 'testimonials' | 'reviews';
type ComplianceHubTab = 'iso' | 'exports' | 'brochure';

const HUB_COPY: Record<
  Language,
  {
    peopleKicker: string;
    peopleTitle: string;
    tabLeadership: string;
    tabTeam: string;
    tabCareers: string;
    proofKicker: string;
    proofTitle: string;
    tabTrackRecord: string;
    tabMedia: string;
    tabMap: string;
    tabStories: string;
    tabReviews: string;
    complianceKicker: string;
    complianceTitle: string;
    tabIso: string;
    tabExports: string;
    tabBrochure: string;
  }
> = {
  en: {
    peopleKicker: 'Governance, Talent & Open Roles',
    peopleTitle: 'Leadership, Team Directory & Careers',
    tabLeadership: 'Division Heads',
    tabTeam: 'Operations Directory',
    tabCareers: 'Careers',
    proofKicker: 'Operational Proof & Client Feedback',
    proofTitle: 'Track Record, Reels, Operations Map & Reviews',
    tabTrackRecord: 'Track Record',
    tabMedia: 'Field Reels & Cargo',
    tabMap: 'Operations Map',
    tabStories: 'Client Stories',
    tabReviews: 'Reviews',
    complianceKicker: 'Accreditation & Documentation',
    complianceTitle: 'ISO Credentials, Export Awards & Corporate Brochure',
    tabIso: 'ISO & Excellence Awards',
    tabExports: 'Export Certifications',
    tabBrochure: 'Corporate Brochure PDF',
  },
  hi: {
    peopleKicker: 'शासन, प्रतिभा और खुली भूमिकाएँ',
    peopleTitle: 'नेतृत्व, टीम निर्देशिका और करियर',
    tabLeadership: 'प्रभाग प्रमुख',
    tabTeam: 'संचालन निर्देशिका',
    tabCareers: 'करियर',
    proofKicker: 'परिचालन प्रमाण और ग्राहक प्रतिक्रिया',
    proofTitle: 'ट्रैक रिकॉर्ड, रील्स, संचालन मानचित्र और समीक्षाएँ',
    tabTrackRecord: 'ट्रैक रिकॉर्ड',
    tabMedia: 'फील्ड रील्स और कार्गो',
    tabMap: 'संचालन मानचित्र',
    tabStories: 'ग्राहक अनुभव',
    tabReviews: 'समीक्षाएँ',
    complianceKicker: 'मान्यता और दस्तावेज़ीकरण',
    complianceTitle: 'ISO प्रमाणपत्र, निर्यात पुरस्कार और कॉर्पोरेट ब्रोशर',
    tabIso: 'ISO और उत्कृष्टता पुरस्कार',
    tabExports: 'निर्यात प्रमाणपत्र',
    tabBrochure: 'कॉर्पोरेट ब्रोशर PDF',
  },
  ar: {
    peopleKicker: 'الحوكمة والكفاءات والوظائف المتاحة',
    peopleTitle: 'القيادة ودليل الفريق والوظائف',
    tabLeadership: 'رؤساء الأقسام',
    tabTeam: 'دليل العمليات',
    tabCareers: 'الوظائف',
    proofKicker: 'الإثبات التشغيلي وآراء العملاء',
    proofTitle: 'سجل الإنجازات والمقاطع وخريطة العمليات والتقييمات',
    tabTrackRecord: 'سجل الإنجازات',
    tabMedia: 'مقاطع ميدانية وشحن',
    tabMap: 'خريطة العمليات',
    tabStories: 'قصص العملاء',
    tabReviews: 'التقييمات',
    complianceKicker: 'الاعتماد والوثائق الرسمية',
    complianceTitle: 'شهادات ISO وجوائز التصدير والكتيب المؤسسي',
    tabIso: 'شهادات ISO وجوائز التميز',
    tabExports: 'شهادات التصدير',
    tabBrochure: 'الكتيب المؤسسي PDF',
  },
};

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <CurrencyProvider>
          <WishlistProvider>
            <AppContent />
          </WishlistProvider>
        </CurrencyProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function AppContent() {
  const { language } = useLanguage();
  const hubCopy = HUB_COPY[language] ?? HUB_COPY.en;
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all');
  const [inquiryDivision, setInquiryDivision] = useState<InquiryDivision>('manpower');
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [inspectedCatalogItem, setInspectedCatalogItem] = useState<CatalogItem | null>(null);
  const [selectedJobRole, setSelectedJobRole] = useState<string | null>(null);
  const [focusedDivision, setFocusedDivision] = useState<DivisionId | null>(null);
  const [forceExpandRoi, setForceExpandRoi] = useState(false);
  const [activeCertificate, setActiveCertificate] = useState<EnterpriseCertificateKind | null>(
    null
  );
  const [liveChatOpen, setLiveChatOpen] = useState(false);
  const [liveChatDivision, setLiveChatDivision] = useState<DivisionId | null>(null);
  const [servicesPdfOpen, setServicesPdfOpen] = useState(false);
  const [servicesPdfInitialDivision, setServicesPdfInitialDivision] =
    useState<DivisionId | null>(null);
  const [clientPortalOpen, setClientPortalOpen] = useState(false);
  const [isPortalAuthenticated, setIsPortalAuthenticated] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [navbarSearchSignal, setNavbarSearchSignal] = useState(0);
  const [bookingCarTarget, setBookingCarTarget] = useState<CarBookingTarget | null>(null);
  const [carCompareOpen, setCarCompareOpen] = useState(false);
  const [priceAlertModalOpen, setPriceAlertModalOpen] = useState(false);
  const [priceAlertPresetVehicleId, setPriceAlertPresetVehicleId] = useState<string | null>(null);
  const [hasActivePriceAlert, setHasActivePriceAlert] = useState<boolean>(() =>
    Boolean(loadPriceDropSubscription())
  );
  const [detectedPriceReductions, setDetectedPriceReductions] = useState<
    VehiclePriceReductionEntry[]
  >(() => loadUnacknowledgedPriceReductions());
  const [comparedVehicleIds, setComparedVehicleIds] = useState<string[]>(
    DEFAULT_COMPARED_VEHICLE_IDS
  );
  const [uploadedComparableVehicles, setUploadedComparableVehicles] = useState<
    ComparableVehicle[]
  >([]);
  const [isUrgentCallback, setIsUrgentCallback] = useState(false);
  const [urgentCallbackSignal, setUrgentCallbackSignal] = useState(0);

  useEffect(() => {
    const syncAlertState = () => {
      setHasActivePriceAlert(Boolean(loadPriceDropSubscription()));
    };
    window.addEventListener(PRICE_ALERTS_EVENT, syncAlertState);
    window.addEventListener('storage', syncAlertState);
    return () => {
      window.removeEventListener(PRICE_ALERTS_EVENT, syncAlertState);
      window.removeEventListener('storage', syncAlertState);
    };
  }, []);

  const baseComparableVehicles = useMemo(() => buildBaseComparableVehicles(), []);
  const allComparableVehicles = useMemo(
    () => [...uploadedComparableVehicles, ...baseComparableVehicles],
    [uploadedComparableVehicles, baseComparableVehicles]
  );

  const seenReductionKeysRef = useRef<Set<string>>(
    new Set(
      loadUnacknowledgedPriceReductions().map(
        (entry) => `${entry.vehicleId}:${entry.newPriceInr}:${entry.detectedAtIso}`
      )
    )
  );

  useEffect(() => {
    const syncReductions = () => {
      const nextReductions = detectAndRecordVehiclePriceReductions(allComparableVehicles);
      const nextKeys = new Set(
        nextReductions.map(
          (entry) => `${entry.vehicleId}:${entry.newPriceInr}:${entry.detectedAtIso}`
        )
      );
      const hasBrandNewDrop = Array.from(nextKeys).some(
        (key) => !seenReductionKeysRef.current.has(key)
      );
      seenReductionKeysRef.current = nextKeys;
      setDetectedPriceReductions(nextReductions);

      if (hasBrandNewDrop && loadPriceDropAudioChimeEnabled()) {
        playPriceDropChime();
      }
    };
    syncReductions();
    window.addEventListener(PRICE_REDUCTIONS_EVENT, syncReductions);
    window.addEventListener('storage', syncReductions);
    window.addEventListener('focus', syncReductions);
    return () => {
      window.removeEventListener(PRICE_REDUCTIONS_EVENT, syncReductions);
      window.removeEventListener('storage', syncReductions);
      window.removeEventListener('focus', syncReductions);
    };
  }, [allComparableVehicles]);

  const handleOpenVehicleCompare = useCallback((presetIds?: string[]) => {
    if (presetIds && presetIds.length > 0) {
      setComparedVehicleIds(presetIds.slice(0, MAX_COMPARED_VEHICLES));
    }
    setCarCompareOpen(true);
  }, []);

  const handleOpenPriceDropAlerts = useCallback((presetVehicleId?: string) => {
    setPriceAlertPresetVehicleId(presetVehicleId ?? null);
    setPriceAlertModalOpen(true);
  }, []);

  const handleAcknowledgePriceReductions = useCallback(() => {
    seenReductionKeysRef.current = new Set();
    acknowledgePriceReductions();
    setDetectedPriceReductions([]);
  }, []);

  const handleClosePriceDropModal = useCallback(() => {
    setPriceAlertModalOpen(false);
    if (detectedPriceReductions.length > 0) {
      seenReductionKeysRef.current = new Set();
      acknowledgePriceReductions();
      setDetectedPriceReductions([]);
    }
  }, [detectedPriceReductions.length]);

  const handleToggleCompareVehicle = useCallback((vehicleId: string) => {
    setComparedVehicleIds((prev) => {
      if (prev.includes(vehicleId)) {
        return prev.filter((id) => id !== vehicleId);
      }
      if (prev.length >= MAX_COMPARED_VEHICLES) {
        return [...prev.slice(1), vehicleId];
      }
      return [...prev, vehicleId];
    });
  }, []);

  const [peopleHubTab, setPeopleHubTab] = useState<PeopleHubTab>('leadership');
  const [proofHubTab, setProofHubTab] = useState<ProofHubTab>('track-record');
  const [complianceHubTab, setComplianceHubTab] = useState<ComplianceHubTab>('iso');

  const openLiveChatFor = (division?: DivisionId) => {
    if (division) {
      setLiveChatDivision(division);
    }
    setLiveChatOpen(true);
  };

  const openServicesPdfModal = (division?: DivisionId) => {
    setServicesPdfInitialDivision(division ?? null);
    setServicesPdfOpen(true);
  };

  const activateTargetContexts = useCallback((id: string): boolean => {
    let switched = false;

    if (id === 'department-leadership') {
      setPeopleHubTab('leadership');
      switched = true;
    } else if (id === 'team-directory') {
      setPeopleHubTab('team');
      switched = true;
    } else if (id === 'careers') {
      setPeopleHubTab('careers');
      switched = true;
    } else if (id === 'track-record') {
      setProofHubTab('track-record');
      switched = true;
    } else if (id === 'media') {
      setProofHubTab('media');
      switched = true;
    } else if (id === 'operations-map') {
      setProofHubTab('operations-map');
      switched = true;
    } else if (id === 'client-testimonials') {
      setProofHubTab('testimonials');
      switched = true;
    } else if (id === 'reviews') {
      setProofHubTab('reviews');
      switched = true;
    } else if (
      id === 'iso-certificate' ||
      id === 'appreciation-certificate' ||
      id === 'quality-award-certificate'
    ) {
      setComplianceHubTab('iso');
      switched = true;
    } else if (id === 'export-certifications' || id === 'mahi-exports-iso') {
      setComplianceHubTab('exports');
      switched = true;
    } else if (id === 'brochure') {
      setComplianceHubTab('brochure');
      switched = true;
    } else if (id === 'manpower-roi-calculator') {
      setForceExpandRoi(true);
      switched = true;
    }

    return switched;
  }, []);

  const scrollToSection = useCallback(
    (id: string) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';

      if (id === 'top') {
        window.scrollTo({ top: 0, behavior });
        return;
      }

      const switched = activateTargetContexts(id);
      const scrollWithOffset = (el: HTMLElement) => {
        const targetEl =
          el.offsetHeight > 0
            ? el.closest<HTMLElement>('[data-section-hub="true"]') ?? el
            : el.parentElement ?? el;
        const headerEl = document.querySelector<HTMLElement>('header[data-primary-navbar="true"]');
        const headerHeight = headerEl?.getBoundingClientRect().height ?? 98;
        const targetTop = Math.max(
          0,
          targetEl.getBoundingClientRect().top + window.scrollY - headerHeight - 4
        );
        window.scrollTo({ top: targetTop, behavior });
      };

      const attemptScroll = (retriesLeft: number) => {
        const el = document.getElementById(id);
        if (el && (el.offsetHeight > 0 || el.closest('[data-section-hub="true"]'))) {
          scrollWithOffset(el);
          return;
        }
        if (retriesLeft > 0) {
          window.setTimeout(() => attemptScroll(retriesLeft - 1), 90);
        }
      };

      if (switched) {
        window.requestAnimationFrame(() => {
          window.setTimeout(() => attemptScroll(4), 60);
        });
      } else {
        attemptScroll(1);
      }
    },
    [activateTargetContexts]
  );

  // Sync URL hash changes & in-page anchor links so compact hub tabs switch automatically
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash) {
        activateTargetContexts(hash);
      }
    };

    const handleHashLinkClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const targetId = href.slice(1);
      if (activateTargetContexts(targetId)) {
        event.preventDefault();
        scrollToSection(targetId);
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    document.addEventListener('click', handleHashLinkClick);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      document.removeEventListener('click', handleHashLinkClick);
    };
  }, [activateTargetContexts, scrollToSection]);

  // Support mobile QR deep-links (?item=...#portfolio, ?brochure=download#brochure, ?division=...#contact)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);

    const itemId = params.get('item');
    if (itemId) {
      const matched = CATALOG_ITEMS.find((entry) => entry.id === itemId);
      if (matched) {
        setCatalogFilter(matched.division);
        setInspectedCatalogItem(matched);
        const timer = window.setTimeout(() => {
          document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 180);
        return () => window.clearTimeout(timer);
      }
    }

    const brochureParam = params.get('brochure');
    if (brochureParam === 'download') {
      const clientParam = params.get('client') || params.get('watermark') || '';
      setComplianceHubTab('brochure');
      void downloadPremiumBrochurePdf(
        clientParam.trim()
          ? { includeWatermark: true, clientWatermark: clientParam.trim() }
          : undefined
      );
      const timer = window.setTimeout(() => {
        document.getElementById('brochure')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 180);
      return () => window.clearTimeout(timer);
    }

    const divisionParam = params.get('division') as InquiryDivision | null;
    const validDivisions: InquiryDivision[] = [
      'manpower',
      'real-estate',
      'premium-cars',
      'exports',
      'multi-division',
      'careers',
    ];
    if (divisionParam && validDivisions.includes(divisionParam)) {
      setInquiryDivision(divisionParam);
      const timer = window.setTimeout(() => {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const handleSelectDivisionForCatalog = (division: DivisionId) => {
    setCatalogFilter(division);
    scrollToSection('portfolio');
  };

  const handleInquireDivision = (division: InquiryDivision) => {
    setInquiryDivision(division);
    setSelectedItem(null);
    scrollToSection('contact');
  };

  const handleInquireItem = (item: CatalogItem) => {
    setInquiryDivision(item.division);
    setSelectedItem(item);
    scrollToSection('contact');
  };

  const handleBookCatalogCar = (item: CatalogItem) => {
    const unitKey = item.estimateRangeInr?.unitKey;
    const isRentalOnly = unitKey === 'dailyRental' || unitKey === 'monthlyRental';
    const baseVehiclePrice = isRentalOnly
      ? unitKey === 'monthlyRental'
        ? 24_000_000
        : 18_500_000
      : (item.estimateRangeInr?.minInr ?? 14_000_000);
    const derivedDaily =
      item.rentalEstimateInr?.minInr ??
      (unitKey === 'dailyRental'
        ? item.estimateRangeInr?.minInr ?? 38_000
        : unitKey === 'monthlyRental'
          ? Math.round((item.estimateRangeInr?.minInr ?? 480_000) / 20)
          : Math.min(Math.max(Math.round((baseVehiclePrice * 0.0032) / 1000) * 1000, 18_000), 120_000));

    setBookingCarTarget({
      id: item.id,
      referenceCode: item.referenceCode,
      title: item.title,
      subtitle: item.subtitle,
      location: item.locationOrScope,
      image: item.image,
      imageAlt: item.imageAlt,
      vehiclePriceInr: baseVehiclePrice,
      dailyRentalInr: derivedDaily,
      isRentalPackage: isRentalOnly,
    });
  };

  const handleRequestQuoteFromBooking = (target: CarBookingTarget) => {
    const matchedCatalog = CATALOG_ITEMS.find((entry) => entry.id === target.id);
    if (matchedCatalog) {
      handleInquireItem(matchedCatalog);
    } else {
      handleInquireDivision('premium-cars');
    }
  };

  const handleSelectTrustIndicator = (indicator: TrustIndicator) => {
    if (indicator.id === 'iso-certified') {
      setActiveCertificate('iso');
      return;
    }
    if (indicator.targetSection === 'portfolio' && indicator.targetDivision) {
      setCatalogFilter(indicator.targetDivision);
    }
    scrollToSection(indicator.targetSection);
  };

  const handleCareers = () => {
    scrollToSection('careers');
  };

  const handleApplyForJob = (jobTitle?: string) => {
    setInquiryDivision('careers');
    setSelectedItem(null);
    setSelectedJobRole(jobTitle ?? 'General Application — Mahi Group');
    scrollToSection('contact');
  };

  const handleRequestUrgentCallback = useCallback(() => {
    setIsUrgentCallback(true);
    setUrgentCallbackSignal((prev) => prev + 1);
    scrollToSection('contact');
  }, [scrollToSection]);

  const handleSearchDivision = (division: DivisionId) => {
    setFocusedDivision(division);
    scrollToSection('divisions');
  };

  const handleInspectCatalogFromSearch = (item: CatalogItem) => {
    setCatalogFilter(item.division);
    setInspectedCatalogItem(item);
    scrollToSection('portfolio');
  };

  return (
    <div className="relative min-h-screen flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0 bg-[#F7F7F4] dark:bg-[#0B0D10] text-[#121417] dark:text-[#F7F7F4] transition-colors duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
            <PremiumMovingBackdrop />
            <FocusLightingOverlay />
            <ScrollProgressBar />
            <Navbar
              onRequestConsultation={() => scrollToSection('contact')}
              onCareers={handleCareers}
              onNavigateSection={(sectionId) => scrollToSection(sectionId)}
              onSearchDivision={handleSearchDivision}
              onSearchDivisionCatalog={handleSelectDivisionForCatalog}
              onInspectCatalogItem={handleInspectCatalogFromSearch}
              onInquireCatalogItem={handleInquireItem}
              onApplyForJob={handleApplyForJob}
              isMobileDrawerOpen={mobileDrawerOpen}
              onToggleMobileDrawer={() => setMobileDrawerOpen((prev) => !prev)}
              externalSearchSignal={navbarSearchSignal}
              onOpenClientPortal={() => setClientPortalOpen(true)}
              isPortalAuthenticated={isPortalAuthenticated}
            />

            {/* Print-Only Corporate Masthead (Navbar is hidden in print) */}
            <header className="hidden print:flex items-center justify-between gap-4 pb-3 mb-4 border-b-2 border-[#9A5B13]">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/Screenshot_20260413_002953_Chrome_3212aecc.jpg"
                  alt="Mahi Group emblem"
                  className="w-9 h-9 rounded-full object-cover border border-[#9A5B13]"
                />
                <div>
                  <div className="font-display text-base font-bold tracking-tight text-[#121417]">
                    MAHI GROUP · MAHI ENTERPRISES
                  </div>
                  <div className="text-[10px] text-[#525866]">
                    Manpower · Real Estate · Premium Cars · Global Exports &amp; Dry Fruits Import
                  </div>
                </div>
              </div>
              <div className="text-end font-mono text-[10px] text-[#374151] leading-snug">
                <div>
                  India: {DIRECTOR_CONTACT.phoneDisplay} · GSTIN: {OFFICE_LOCATION.gstNumber}
                </div>
                <div>
                  Dubai ({DUBAI_OFFICE_CONTACT.company}): {DUBAI_OFFICE_CONTACT.phoneDisplay}
                </div>
                <div className="text-[#9A5B13] font-semibold">
                  {DIRECTOR_CONTACT.email} · www.mahi-group.com
                </div>
              </div>
            </header>

            <main className="relative z-10 flex-1 transition-colors duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
              <HeroSection
                onPrimaryAction={() => scrollToSection('contact')}
                onExploreDivisions={() => scrollToSection('divisions')}
                onSelectDivision={handleSearchDivision}
                onOpenServicesPdf={() => openServicesPdfModal()}
                onOpenClientPortal={() => setClientPortalOpen(true)}
              />

              <GoldSectionDivider revealed />

              <AnimatedSection variant="fade" showDivider={false} delay={0.04} duration={0.55}>
                <LuxuryTickerRibbon />
              </AnimatedSection>

              <AnimatedSection variant="slide-right" distance={20} showDivider enableParallax={false}>
                <PartnerLogosMarquee onSelectPartnerDivision={handleSearchDivision} />
              </AnimatedSection>

              <AnimatedSection variant="zoom-in" scale={0.97} showDivider enableParallax={false}>
                <TrustIndicators onSelectIndicator={handleSelectTrustIndicator} />
              </AnimatedSection>

              <AnimatedSection variant="slide-right" distance={24}>
                <ManagingDirectorProfile
                  onScheduleConsultation={() => scrollToSection('contact')}
                  onOpenLiveChat={() => setLiveChatOpen(true)}
                />
              </AnimatedSection>

              <AnimatedSection variant="clip-reveal" distance={16}>
                <DivisionsSection
                  focusedDivision={focusedDivision}
                  forceExpandRoi={forceExpandRoi}
                  onSelectDivisionForCatalog={handleSelectDivisionForCatalog}
                  onInquireDivision={handleInquireDivision}
                  onInquireItem={handleInquireItem}
                  onBookCarPackage={setBookingCarTarget}
                  onOpenLiveChat={openLiveChatFor}
                  onOpenServicesPdf={openServicesPdfModal}
                  onOpenVehicleCompare={handleOpenVehicleCompare}
                  comparedVehicleCount={comparedVehicleIds.length}
                  onOpenPriceDropAlerts={handleOpenPriceDropAlerts}
                  hasActivePriceAlert={hasActivePriceAlert}
                  newPriceReductionCount={detectedPriceReductions.length}
                />
              </AnimatedSection>

              <AnimatedSection
                variant="fade-up"
                distance={20}
                threshold={0.01}
                staggerChildren={0.075}
                delayChildren={0.04}
                staggerVariant="fade-up"
                staggerDistance={26}
                staggerScale={0.975}
                staggerDuration={0.48}
                staggerEasing="snappy"
              >
                <PortfolioCatalog
                  activeFilter={catalogFilter}
                  onFilterChange={setCatalogFilter}
                  onInquireItem={handleInquireItem}
                  onBookCar={handleBookCatalogCar}
                  onOpenLiveChat={openLiveChatFor}
                  inspectedItem={inspectedCatalogItem}
                  onClearInspectedItem={() => setInspectedCatalogItem(null)}
                  onOpenVehicleCompare={handleOpenVehicleCompare}
                  comparedVehicleCount={comparedVehicleIds.length}
                  onOpenPriceDropAlerts={handleOpenPriceDropAlerts}
                  hasActivePriceAlert={hasActivePriceAlert}
                  newPriceReductionCount={detectedPriceReductions.length}
                />
              </AnimatedSection>

              <AnimatedSection variant="zoom-in" scale={0.965} distance={14}>
                <VehicleSalesSection
                  onInquireVehicle={handleInquireItem}
                  onBookVehicle={setBookingCarTarget}
                  onOpenLiveChat={openLiveChatFor}
                  comparedVehicleIds={comparedVehicleIds}
                  onToggleCompareVehicle={handleToggleCompareVehicle}
                  onOpenVehicleCompare={handleOpenVehicleCompare}
                  onUploadedVehiclesChange={setUploadedComparableVehicles}
                  onOpenPriceDropAlerts={handleOpenPriceDropAlerts}
                  hasActivePriceAlert={hasActivePriceAlert}
                  newPriceReductionCount={detectedPriceReductions.length}
                />
              </AnimatedSection>

              {/* Compact Tabbed Hub 1: Leadership, Operations Directory & Careers */}
              <AnimatedSection variant="slide-left" distance={24} enableParallax={false}>
                <CompactSectionHub
                  kicker={hubCopy.peopleKicker}
                  title={hubCopy.peopleTitle}
                  layoutId="people-careers-hub-pill"
                  activeTab={peopleHubTab}
                  onSelectTab={setPeopleHubTab}
                  tone="stone"
                  tabs={[
                    {
                      id: 'leadership',
                      label: hubCopy.tabLeadership,
                      anchorIds: ['department-leadership'],
                      Icon: UserCheck,
                      badgeText: '(4)',
                    },
                    {
                      id: 'team',
                      label: hubCopy.tabTeam,
                      anchorIds: ['team-directory'],
                      Icon: Users,
                    },
                    {
                      id: 'careers',
                      label: hubCopy.tabCareers,
                      anchorIds: ['careers'],
                      Icon: Briefcase,
                      badgeText: '(4)',
                    },
                  ]}
                >
                  {peopleHubTab === 'leadership' && (
                    <Leadership
                      onInquireDivision={handleInquireDivision}
                      onOpenLiveChat={openLiveChatFor}
                    />
                  )}
                  {peopleHubTab === 'team' && (
                    <TeamMembersSection
                      onInquireDivision={handleInquireDivision}
                      onOpenLiveChat={openLiveChatFor}
                    />
                  )}
                  {peopleHubTab === 'careers' && (
                    <CareersSection onApplyForJob={handleApplyForJob} />
                  )}
                </CompactSectionHub>
              </AnimatedSection>

              {/* Compact Tabbed Hub 2: Track Record, Field Reels, Operations Map & Reviews */}
              <AnimatedSection variant="blur-in" distance={12} enableParallax={false}>
                <CompactSectionHub
                  kicker={hubCopy.proofKicker}
                  title={hubCopy.proofTitle}
                  layoutId="proof-media-hub-pill"
                  activeTab={proofHubTab}
                  onSelectTab={setProofHubTab}
                  tone="obsidian"
                  tabs={[
                    {
                      id: 'track-record',
                      label: hubCopy.tabTrackRecord,
                      anchorIds: ['track-record'],
                      Icon: TrendingUp,
                    },
                    {
                      id: 'media',
                      label: hubCopy.tabMedia,
                      anchorIds: ['media'],
                      Icon: PlaySquare,
                    },
                    {
                      id: 'operations-map',
                      label: hubCopy.tabMap,
                      anchorIds: ['operations-map'],
                      Icon: MapPin,
                    },
                    {
                      id: 'testimonials',
                      label: hubCopy.tabStories,
                      anchorIds: ['client-testimonials'],
                      Icon: MessageSquareQuote,
                    },
                    {
                      id: 'reviews',
                      label: hubCopy.tabReviews,
                      anchorIds: ['reviews'],
                      Icon: Star,
                      badgeText: `(${SERVICE_REVIEWS.length})`,
                    },
                  ]}
                >
                  {proofHubTab === 'track-record' && (
                    <TrackRecordSection
                      onStartInquiry={(div) =>
                        handleInquireDivision(div ?? 'multi-division')
                      }
                    />
                  )}
                  {proofHubTab === 'media' && (
                    <MediaReelsSection
                      onInquireCategory={handleInquireDivision}
                      onOpenLiveChat={openLiveChatFor}
                    />
                  )}
                  {proofHubTab === 'operations-map' && (
                    <OperationsMapSection
                      onInquireDivision={handleInquireDivision}
                      onOpenLiveChat={openLiveChatFor}
                    />
                  )}
                  {proofHubTab === 'testimonials' && (
                    <ClientTestimonials onInquireDivision={handleInquireDivision} />
                  )}
                  {proofHubTab === 'reviews' && <ServiceReviewsSection />}
                </CompactSectionHub>
              </AnimatedSection>

              {/* Compact Tabbed Hub 3: ISO Certificates, Export Awards & Brochure */}
              <AnimatedSection variant="slide-right" distance={24} enableParallax={false}>
                <CompactSectionHub
                  kicker={hubCopy.complianceKicker}
                  title={hubCopy.complianceTitle}
                  layoutId="compliance-brochure-hub-pill"
                  activeTab={complianceHubTab}
                  onSelectTab={setComplianceHubTab}
                  tone="white"
                  tabs={[
                    {
                      id: 'iso',
                      label: hubCopy.tabIso,
                      anchorIds: [
                        'iso-certificate',
                        'appreciation-certificate',
                        'quality-award-certificate',
                      ],
                      Icon: ShieldCheck,
                      badgeText: '(8)',
                    },
                    {
                      id: 'exports',
                      label: hubCopy.tabExports,
                      anchorIds: ['export-certifications', 'mahi-exports-iso'],
                      Icon: Globe,
                    },
                    {
                      id: 'brochure',
                      label: hubCopy.tabBrochure,
                      anchorIds: ['brochure'],
                      Icon: FileText,
                    },
                  ]}
                >
                  {complianceHubTab === 'iso' && (
                    <IsoCertificateSection onOpenCertificate={setActiveCertificate} />
                  )}
                  {complianceHubTab === 'exports' && (
                    <VegetableExportCertifications
                      onRequestExportQuote={() => handleInquireDivision('exports')}
                      onOpenLiveChat={() => openLiveChatFor('exports')}
                    />
                  )}
                  {complianceHubTab === 'brochure' && (
                    <PremiumBrochureSection
                      onOpenLiveChat={openLiveChatFor}
                      onOpenServicesPdf={openServicesPdfModal}
                    />
                  )}
                </CompactSectionHub>
              </AnimatedSection>

              <AnimatedSection variant="zoom-in" scale={0.96} showDivider={false} enableParallax={false}>
                <QuickScanQrSection
                  onOpenBrochure={() => scrollToSection('brochure')}
                  onOpenContact={(div) => handleInquireDivision(div)}
                />
              </AnimatedSection>

              <AnimatedSection variant="fade" showDivider={false} enableParallax={false}>
                <CustomerLoyaltyMarquee
                  onSelectDivision={handleInquireDivision}
                  onViewTrackRecord={() => {
                    setProofHubTab('track-record');
                    scrollToSection('track-record');
                  }}
                />
              </AnimatedSection>

              <AnimatedSection variant="fade-up" distance={22}>
                <ConsultationDesk
                  preselectedDivision={inquiryDivision}
                  preselectedItem={selectedItem}
                  preselectedJobRole={selectedJobRole}
                  onClearPreselectedItem={() => setSelectedItem(null)}
                  onClearPreselectedJobRole={() => setSelectedJobRole(null)}
                  onOpenLiveChat={(div) => openLiveChatFor(div)}
                  urgentCallbackSignal={urgentCallbackSignal}
                  isUrgentCallback={isUrgentCallback}
                  onClearUrgentCallback={() => setIsUrgentCallback(false)}
                />
              </AnimatedSection>
            </main>

            <AnimatedSection
              variant="fade"
              duration={0.55}
              enableParallax={false}
              enableExitFade={false}
              className="relative z-10"
            >
              <Footer
                onJumpToDivisionCatalog={handleSelectDivisionForCatalog}
                onOpenLiveChat={openLiveChatFor}
                onCareers={handleCareers}
                onApplyForJobs={() => handleApplyForJob()}
                onRequestCallback={handleRequestUrgentCallback}
                isCallbackActive={isUrgentCallback}
                onOpenClientPortal={() => setClientPortalOpen(true)}
              />
            </AnimatedSection>

            <IsoCertificateModal
              certificateKind={activeCertificate}
              onClose={() => setActiveCertificate(null)}
            />

            <ServicesSummaryPdfModal
              isOpen={servicesPdfOpen}
              onClose={() => setServicesPdfOpen(false)}
              initialDivision={servicesPdfInitialDivision}
            />

            <ClientPortalModal
              isOpen={clientPortalOpen}
              onClose={() => setClientPortalOpen(false)}
              onAuthStateChange={setIsPortalAuthenticated}
            />

            <ActivityToast onSelectDivision={handleInquireDivision} />
            <AccessibilityControlsWidget />
            <QuickLinksMenu
              isLiveChatOpen={liveChatOpen}
              onJumpToSection={scrollToSection}
            />
            <LanguageChangeToast />
            <CurrencyChangeToast />
            <OfflineIndicator />

            <ScrollToTopButton isLiveChatOpen={liveChatOpen} />

            <WhatsAppFloatingButton
              activeDivision={catalogFilter}
              isLiveChatOpen={liveChatOpen}
            />

            <LiveChatWidget
              isOpen={liveChatOpen}
              onToggle={() => setLiveChatOpen((prev) => !prev)}
              onClose={() => setLiveChatOpen(false)}
              activeDivision={
                liveChatDivision ?? (catalogFilter === 'all' ? 'real-estate' : catalogFilter)
              }
            />
            <WishlistSidebar
              onInspectItem={handleInspectCatalogFromSearch}
              onInquireItem={handleInquireItem}
              onBrowseCatalog={() => scrollToSection('portfolio')}
            />
            <MobileBottomDrawer
              isOpen={mobileDrawerOpen}
              onOpen={() => setMobileDrawerOpen(true)}
              onClose={() => setMobileDrawerOpen(false)}
              onNavigateSection={scrollToSection}
              onRequestConsultation={() => scrollToSection('contact')}
              onOpenSearch={() => setNavbarSearchSignal((prev) => prev + 1)}
              onOpenLiveChat={() => setLiveChatOpen(true)}
              onOpenClientPortal={() => setClientPortalOpen(true)}
              isLiveChatOpen={liveChatOpen}
              activeHubTabs={{
                people: peopleHubTab,
                proof: proofHubTab,
                compliance: complianceHubTab,
              }}
            />
            <CarBookingPaymentModal
              target={bookingCarTarget}
              onClose={() => setBookingCarTarget(null)}
              onRequestCustomQuote={handleRequestQuoteFromBooking}
            />
            <PremiumCarsCompareModal
              isOpen={carCompareOpen}
              onClose={() => setCarCompareOpen(false)}
              allVehicles={allComparableVehicles}
              selectedIds={comparedVehicleIds}
              onChangeSelectedIds={setComparedVehicleIds}
              onBookCar={setBookingCarTarget}
              onInquireVehicle={handleInquireItem}
            />
            <PremiumCarsPriceDropModal
              isOpen={priceAlertModalOpen}
              onClose={handleClosePriceDropModal}
              allVehicles={allComparableVehicles}
              presetVehicleId={priceAlertPresetVehicleId}
              detectedReductions={detectedPriceReductions}
              onAcknowledgeReductions={handleAcknowledgePriceReductions}
            />
            <GlobalKeyboardShortcuts
              onNavigateSection={scrollToSection}
              disabled={Boolean(
                bookingCarTarget ||
                  carCompareOpen ||
                  priceAlertModalOpen ||
                  activeCertificate ||
                  mobileDrawerOpen ||
                  liveChatOpen ||
                  clientPortalOpen ||
                  servicesPdfOpen
              )}
            />
    </div>
  );
}
