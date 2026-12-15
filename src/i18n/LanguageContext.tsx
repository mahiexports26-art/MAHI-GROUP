import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { DivisionId } from '../data/enterpriseData';
import { EstimateUnitKey } from '../utils/currency';

export type Language = 'en' | 'hi' | 'ar';

export interface ClientTestimonialStory {
  id: string;
  division: DivisionId;
  divisionLabel: string;
  rating: number;
  headline: string;
  quote: string;
  impactMetric: string;
  timeframe: string;
  clientName: string;
  clientRole: string;
  organization: string;
  location: string;
  verifiedDate: string;
}

const STORAGE_KEY = 'mahi-group-lang';

interface TranslationBundle {
  nav: {
    brand: string;
    divisions: string;
    catalog: string;
    videos: string;
    careers: string;
    contact: string;
    requestConsultation: string;
    languageLabel: string;
    switchToDark: string;
    switchToLight: string;
    themeLightChip: string;
    themeDarkChip: string;
    scrollTopLabel: string;
    musicOnLabel: string;
    musicOffLabel: string;
    musicPlayAria: string;
    musicPauseAria: string;
    musicSettingsAria: string;
    musicPanelTitle: string;
    musicPanelSubtitle: string;
    musicVolumeLabel: string;
    musicMoodSerene: string;
    musicMoodLounge: string;
    musicMoodEnglish: string;
    musicMoodArabic: string;
    languageChangedMessage: string;
  };
  search: {
    triggerLabel: string;
    placeholder: string;
    tabs: {
      all: string;
      divisions: string;
      catalog: string;
      leadership: string;
      careers: string;
      contacts: string;
    };
    kindLabels: {
      division: string;
      catalog: string;
      leadership: string;
      career: string;
      contact: string;
    };
    openDivisionAction: string;
    viewCatalogAction: string;
    inspectItemAction: string;
    inquireItemAction: string;
    viewProfileAction: string;
    applyNowAction: string;
    callAction: string;
    emailAction: string;
    goToContactAction: string;
    emptyTitle: string;
    emptyBody: string;
    clearQuery: string;
    shortcutHint: string;
    resultsFoundSrOnly: string;
  };
  hero: {
    kickerBrand: string;
    kickerEntities: string;
    headline: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    downloadBrochure: string;
    kpis: { value: string; label: string; detail: string }[];
  };
  trust: {
    items: Record<string, { label: string; detail: string }>;
  };
  leadership: {
    kicker: string;
    headline: string;
    paragraphs: string[];
    title: string;
    roleSuffix: string;
    connectCta: string;
    liveChatCta: string;
    downloadProfileCta: string;
    generatingProfileCta: string;
    profileDownloadedLabel: string;
  };
  departmentLeadership: {
    kicker: string;
    headline: string;
    subtext: string;
    consultDeskLabel: string;
    linkedinLabel: string;
    linkedinPlaceholderTitle: string;
    expertiseHeading: string;
    backgroundHeading: string;
    milestonesHeading: string;
    languagesLabel: string;
    flipHint: string;
    flipBackHint: string;
    items: Record<
      string,
      {
        name: string;
        role: string;
        department: string;
        location: string;
        experience: string;
        expertiseSummary: string;
        competencies: string[];
        detailedBackground: string;
        careerMilestones: string[];
        jurisdictionBadge: string;
        languagesSpoken: string;
      }
    >;
  };
  partnerLogos: {
    kicker: string;
    heading: string;
    hoverPauseHint: string;
  };
  teamDirectory: {
    kicker: string;
    headline: string;
    subtext: string;
    orgApexLabel: string;
    orgApexName: string;
    orgApexRole: string;
    orgApexLocation: string;
    orgTierLabel: string;
    reportsToLabel: string;
    divisionDeskLabel: string;
    directPhoneLabel: string;
    directEmailLabel: string;
    whatsappAction: string;
    liveChatAction: string;
    inquireAction: string;
    filters: {
      all: string;
      manpower: string;
      'real-estate': string;
      'premium-cars': string;
      exports: string;
    };
    items: Record<
      string,
      {
        name: string;
        role: string;
        department: string;
        tier: string;
        reportsTo: string;
        location: string;
        scopeSummary: string;
      }
    >;
  };
  divisions: {
    kicker: string;
    headline: string;
    helper: string;
    selectedLabel: string;
    inspectLabel: string;
    requestProposalPrefix: string;
    requestProposalSuffix: string;
    items: Record<
      DivisionId,
      {
        name: string;
        shortName: string;
        headline: string;
        summary: string;
        guarantee: string;
        coverage: string;
        actionLabel: string;
        capabilities: string[];
      }
    >;
    roiCalculator: {
      kicker: string;
      title: string;
      subtitle: string;
      headcountLabel: string;
      personnelUnit: string;
      tierLabel: string;
      tiers: {
        facility: { label: string; note: string };
        mep: { label: string; note: string };
        engineering: { label: string; note: string };
      };
      annualSavingsLabel: string;
      monthlySavingsLabel: string;
      daysSavedLabel: string;
      daysUnit: string;
      turnoverReductionLabel: string;
      breakdownTitle: string;
      recruitmentSavingsLabel: string;
      complianceAttritionLabel: string;
      ctaLabel: string;
      benchmarkNote: string;
      industryLabel: string;
      industries: {
        construction: { label: string; note: string };
        manufacturing: { label: string; note: string };
        logistics: { label: string; note: string };
        facility: { label: string; note: string };
      };
      attritionLabel: string;
      retentionLabel: string;
      horizonLabel: string;
      monthsUnit: string;
      netRoiLabel: string;
      chartTabCumulative: string;
      chartTabBreakdown: string;
      chartCumulativeTitle: string;
      chartBreakdownTitle: string;
      seriesConventional: string;
      seriesMahiTurnkey: string;
      seriesNetSavings: string;
      pillarSourcing: string;
      pillarAttrition: string;
      pillarCompliance: string;
      pillarDowntime: string;
      projectionModelLabel: string;
      projectionModels: {
        aggressive: { label: string; note: string };
        conservative: { label: string; note: string };
      };
      tooltips: {
        whatIf: { title: string; body: string };
        projectionModel: { title: string; body: string };
        industry: { title: string; body: string };
        headcount: { title: string; body: string };
        attrition: { title: string; body: string };
        retention: { title: string; body: string };
        horizon: { title: string; body: string };
        tier: { title: string; body: string };
      };
      whatIfLabel: string;
      whatIfScenarios: {
        optimistic: { label: string; note: string };
        baseline: { label: string; note: string };
        'stress-test': { label: string; note: string };
      };
      downloadReportLabel: string;
      downloadPdfOption: string;
      downloadCsvOption: string;
      downloadJsonOption: string;
      reportDownloadedLabel: string;
      resetSimulationLabel: string;
      resetConfirmedLabel: string;
      retainedValueTitle: string;
      retainedValueSubtitle: string;
      retainedValueYear5Label: string;
      retainedValueYearPrefix: string;
      retainedValueCrossHint: string;
    };
    segmentFilter: {
      menuLabel: string;
      all: string;
      commercial: string;
      residential: string;
      commercialLabel: string;
      residentialLabel: string;
      showingPrefix: string;
      offeringsSuffix: string;
      sectionTitle: string;
      focusActiveDivision: string;
      allDivisionsScope: string;
      inspectDivision: string;
      requestProposal: string;
    };
  };
  catalog: {
    kicker: string;
    headline: string;
    filters: {
      all: string;
      manpower: string;
      'real-estate': string;
      'premium-cars': string;
      exports: string;
    };
    searchPlaceholder: string;
    printCatalog: string;
    showingPrefix: string;
    ofWord: string;
    listingsWord: string;
    clearSearch: string;
    noResultsTitle: string;
    noResultsBody: string;
    resetFilters: string;
    scopeLocation: string;
    commercialBasis: string;
    inspectSpecs: string;
    quickQuote: string;
    qrButton: string;
    portfolioMarqueeKicker: string;
    portfolioMarqueeHint: string;
    qrModal: {
      kicker: string;
      scanHint: string;
      mobileUrlLabel: string;
      copyLink: string;
      linkCopied: string;
      downloadSvg: string;
      quickQuoteCta: string;
      closeAria: string;
    };
    close: string;
    backToCatalog: string;
    verifiedSpecs: string;
    auditHighlights: string;
    lightbox: {
      openGalleryLabel: string;
      viewFullscreen: string;
      zoomIn: string;
      zoomOut: string;
      resetZoom: string;
      previousItem: string;
      nextItem: string;
      closeGallery: string;
      panHint: string;
    };
    compare: {
      addButton: string;
      addedButton: string;
      removeAria: string;
      limitReached: string;
      trayTitle: string;
      selectMoreHint: string;
      compareNowCta: string;
      compareSelectedCta: string;
      selectedCountLabel: string;
      clearAll: string;
      modalTitle: string;
      modalSubtitle: string;
      highlightDiffs: string;
      sectionPricing: string;
      sectionSpecs: string;
      noDifferencesNote: string;
      rowAsset: string;
      rowEstimate: string;
      rowRental: string;
      rowBasis: string;
      rowLocation: string;
      rowAvailability: string;
      rowHighlights: string;
      rowActions: string;
      emptySlotLabel: string;
    };
    view3d: {
      photoView: string;
      interactive3dView: string;
      interactiveHint: string;
      spinOn: string;
      spinPaused: string;
      presetHero: string;
      presetProfile: string;
      presetTop: string;
      presetReset: string;
      hideControls: string;
      showControls: string;
      finishObsidian: string;
      finishPearl: string;
      finishChampagne: string;
      finishGraphite: string;
      lightingDay: string;
      lightingTwilight: string;
      fallbackNotice: string;
    };
    wishlist: {
      railLabel: string;
      openButton: string;
      saveAria: string;
      removeAria: string;
      saveButton: string;
      savedButton: string;
      sidebarTitle: string;
      sidebarSubtitle: string;
      savedCountSingular: string;
      savedCountPlural: string;
      localSavedNote: string;
      allFilter: string;
      pinAria: string;
      unpinAria: string;
      pinLabel: string;
      pinnedLabel: string;
      closeAria: string;
      emptyTitle: string;
      emptyBody: string;
      browseCatalogCta: string;
      inspectCta: string;
      quoteCta: string;
      copySummaryCta: string;
      copiedSummaryLabel: string;
      exportPdfCta: string;
      exportingPdfLabel: string;
      exportedPdfLabel: string;
      clearAll: string;
      confirmClear: string;
      cancelClear: string;
      estimatedTotalLabel: string;
    };
    sort: {
      label: string;
      ariaLabel: string;
      featured: string;
      priceAsc: string;
      priceDesc: string;
      availability: string;
      titleAsc: string;
    };
  };
  media: {
    kicker: string;
    headline: string;
    allVideos: string;
    flightKicker: string;
    flightHeadline: string;
    flightDescription: string;
    playReel: string;
    pauseReel: string;
  };
  trackRecord: {
    kicker: string;
    headline: string;
    subtext: string;
    stats: Record<string, { suffix?: string; label: string; detail: string }>;
    challenge: string;
    execution: string;
    result: string;
    ongoingProgress: {
      kicker: string;
      heading: string;
      completedWord: string;
      items: {
        id: string;
        category: string;
        percentage: number;
        title: string;
        metricSummary: string;
        stageLabel: string;
        tone: 'gold' | 'emerald';
      }[];
    };
  };
  clientTestimonials: {
    kicker: string;
    headline: string;
    subtext: string;
    aggregateLabel: string;
    allDivisionsLabel: string;
    filterAria: string;
    verifiedOutcomeLabel: string;
    impactLabel: string;
    timelineLabel: string;
    consultCtaPrefix: string;
    ofWord: string;
    prevAria: string;
    nextAria: string;
    playAria: string;
    pauseAria: string;
    autoAdvanceLabel: string;
    pausedLabel: string;
    storySelectAriaPrefix: string;
    stories: ClientTestimonialStory[];
  };
  reviews: {
    kicker: string;
    headline: string;
    subtext: string;
    verifiedBadge: string;
    allServices: string;
    showingPrefix: string;
    ofWord: string;
    fiveStarWord: string;
    showFeatured: string;
    viewAll: string;
    collapse: string;
    showAll: string;
  };
  certificates: {
    kicker: string;
    headline: string;
    subtext: string;
    filterAll: string;
    filterAppreciation: string;
    filterAwards: string;
    filterCompliance: string;
    print: string;
    galleryTitle: string;
    gallerySubtitle: string;
    issuedLabel: string;
    validUntilLabel: string;
    statusActiveLabel: string;
    clickToInspectHint: string;
  };
  vegCerts: {
    kicker: string;
    headline: string;
    requestQuote: string;
    inspectOfficial: string;
    printPdf: string;
    operationsMap: {
      kicker: string;
      headline: string;
      subtext: string;
      mapAlt: string;
      allCorridors: string;
      zoomIn: string;
      zoomOut: string;
      resetView: string;
      selectedHubBadge: string;
      hoursLabel: string;
      addressLabel: string;
      directDeskLabel: string;
      localContactsLabel: string;
      primaryLineLabel: string;
      secondaryLineLabel: string;
      liveTimeLabel: string;
      openNowLabel: string;
      afterHoursLabel: string;
      closePopover: string;
      transitLabel: string;
      interactiveHint: string;
      hubs: {
        bangalore: { title: string; role: string; detail: string; transit: string; hours: string };
        dubai: { title: string; role: string; detail: string; transit: string; hours: string };
        london: { title: string; role: string; detail: string; transit: string; hours: string };
      };
    };
  };
  brochure: {
    kicker: string;
    headline: string;
    description: string;
    highlights: string[];
    editionLabel: string;
    downloadBtn: string;
    downloadedBtn: string;
    preparingBtn: string;
    instantNote: string;
    printDossier: string;
    interactiveTitle: string;
    tabs: {
      overview: string;
      divisions: string;
      contacts: string;
    };
  };
  careers: {
    kicker: string;
    headline: string;
    subtext: string;
    applyForJobsCta: string;
    allOpenings: string;
    openRolesCount: string;
    applyRoleCta: string;
    emailCvCta: string;
  };
  consultation: {
    kicker: string;
    headline: string;
    description: string;
    leadershipLine: string;
    liveChatDesk: string;
    officialWebsite: string;
    dubaiOffice: string;
    indiaOffice: string;
    formTitle: string;
    fullName: string;
    organization: string;
    email: string;
    phone: string;
    division: string;
    timeline: string;
    requirements: string;
    responseSla: string;
    submitBtn: string;
    confirmedTitle: string;
    submitAnother: string;
    calendar: {
      sectionTitle: string;
      includeSlotLabel: string;
      assignedLeadLabel: string;
      selectDateLabel: string;
      selectTimeLabel: string;
      meetingModeLabel: string;
      modes: {
        phone: string;
        office: string;
      };
      bookedTag: string;
      selectedSummaryPrefix: string;
      downloadIcsLabel: string;
      icsDownloadedLabel: string;
      appointmentConfirmedLabel: string;
      skipNote: string;
      prevMonthAria: string;
      nextMonthAria: string;
    };
    qrCard: {
      kicker: string;
      subtitle: string;
      scanHint: string;
      saveVcard: string;
      vcardSaved: string;
      qrAriaPrefix: string;
    };
    websiteQr: {
      kicker: string;
      scanHint: string;
      title: string;
      subtitle: string;
      copyLink: string;
      copiedLink: string;
      downloadQr: string;
      qrAria: string;
    };
  };
  footer: {
    description: string;
    divisionsHeading: string;
    quickLinksHeading: string;
    navigationHeading: string;
    quickLinks: {
      roiCalculator: string;
      careers: string;
      consultationDesk: string;
      applyJobs: string;
      brochureSection: string;
      certifications: string;
    };
    liveChat: string;
    downloadBrochure: string;
    copyright: string;
    tagline: string;
    indiaOfficeLabel: string;
    followUs: string;
    followUsSubtext: string;
    timeZones: {
      title: string;
      subtitle: string;
      openLabel: string;
      hubs: {
        bangalore: { city: string; role: string };
        dubai: { city: string; role: string };
        london: { city: string; role: string };
      };
    };
  };
  chat: {
    title: string;
    openLabel: string;
    closeLabel: string;
    phonePlaceholder: string;
    messagePlaceholder: string;
    sendLabel: string;
  };
  whatsapp: {
    buttonLabel: string;
    ariaLabel: string;
    generalFocus: string;
    messageTemplate: string;
  };
  toast: {
    dismissLabel: string;
    inquiryBadge: string;
    milestoneBadge: string;
    items: {
      division: DivisionId;
      kind: 'inquiry' | 'milestone';
      title: string;
      detail: string;
      timeAgo: string;
    }[];
  };
  currency: {
    switcherLabel: string;
    switcherAria: string;
    indicativeEstimate: string;
    consultationHeading: string;
    consultationDivisionPrefix: string;
    consultationSelectedPrefix: string;
    careersScopeNote: string;
    conversionBasisPrefix: string;
    receiptEstimateLabel: string;
    toggleAria: string;
    inrLabel: string;
    usdLabel: string;
    localBadge: string;
    useLocalCta: string;
    autoDetectedHint: string;
    moreCurrenciesLabel: string;
    pricingShowcaseKicker: string;
    pricingShowcaseTitle: string;
    pricingShowcaseSubtitle: string;
    realEstateGroupTitle: string;
    vehicleRentalGroupTitle: string;
    packageEstimateLabel: string;
    rentalRateLabel: string;
    bookPackageCta: string;
    units: Record<EstimateUnitKey, string>;
  };
  voiceNav: {
    buttonLabel: string;
    startAria: string;
    stopAria: string;
    listeningTitle: string;
    listeningPrompt: string;
    unsupportedNotice: string;
    permissionDenied: string;
    unrecognizedPrefix: string;
    navigatingPrefix: string;
    sampleCommandsLabel: string;
    closeAria: string;
    commands: {
      consultation: string;
      portfolio: string;
      divisions: string;
      testimonials: string;
      operations: string;
      careers: string;
      darkMode: string;
    };
  };
  readingProgress: {
    readingLabel: string;
    sectionOfWord: string;
    progressAria: string;
    minReadSuffix: string;
    minLeftSuffix: string;
    lessThanMinLeft: string;
    compactMinSuffix: string;
    readingTimeAriaPrefix: string;
    sections: {
      leadership: string;
      departmentLeadership: string;
      teamDirectory: string;
      divisions: string;
      portfolio: string;
      media: string;
      trackRecord: string;
      operationsMap: string;
      testimonials: string;
      reviews: string;
      isoCerts: string;
      exportCerts: string;
      brochure: string;
      careers: string;
      qrAccess: string;
      contact: string;
    };
  };
  accessibility: {
    buttonLabel: string;
    openAria: string;
    closeAria: string;
    panelTitle: string;
    panelSubtitle: string;
    fontSizeLabel: string;
    decreaseAria: string;
    increaseAria: string;
    scaleLabels: [string, string, string, string];
    highContrastLabel: string;
    highContrastDesc: string;
    highContrastOn: string;
    highContrastOff: string;
    resetLabel: string;
    shortcutHint: string;
    statusFontUpdated: string;
    statusContrastEnabled: string;
    statusContrastDisabled: string;
    statusReset: string;
  };
  quickLinks: {
    triggerLabel: string;
    openAria: string;
    closeAria: string;
    menuTitle: string;
    menuSubtitle: string;
    topLabel: string;
    shortcutHint: string;
  };
  qrSection: {
    kicker: string;
    heading: string;
    subheading: string;
    brochureCard: {
      badge: string;
      title: string;
      description: string;
      modeViewLabel: string;
      modePdfLabel: string;
      scanHintView: string;
      scanHintPdf: string;
      qrAria: string;
      openBrochureBtn: string;
      downloadPdfBtn: string;
      copyLinkBtn: string;
      copiedLinkBtn: string;
      downloadQrBtn: string;
    };
    contactCard: {
      badge: string;
      title: string;
      description: string;
      deskLabel: string;
      modePageLabel: string;
      modeVcardLabel: string;
      scanHintPage: string;
      scanHintVcard: string;
      qrAriaPrefix: string;
      openContactBtn: string;
      saveVcfBtn: string;
      vcfSavedBtn: string;
      copyLinkBtn: string;
      copiedLinkBtn: string;
      downloadQrBtn: string;
      desks: {
        'multi-division': string;
        manpower: string;
        'real-estate': string;
        'premium-cars': string;
        exports: string;
      };
    };
  };
}

const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    nav: {
      brand: 'Mahi Group',
      divisions: 'Divisions',
      catalog: 'Catalog',
      videos: 'Videos',
      careers: 'Careers in Mahi Group',
      contact: 'Contact',
      requestConsultation: 'Request Consultation',
      languageLabel: 'Switch language',
      switchToDark: 'Switch to dark mode',
      switchToLight: 'Switch to light mode',
      themeLightChip: 'Light',
      themeDarkChip: 'Dark',
      scrollTopLabel: 'Back to Top',
      musicOnLabel: 'Calm Audio',
      musicOffLabel: 'Audio',
      musicPlayAria: 'Play peaceful background music',
      musicPauseAria: 'Pause peaceful background music',
      musicSettingsAria: 'Background music volume & mood',
      musicPanelTitle: 'Peaceful Soundscape',
      musicPanelSubtitle: 'Soft ambient harmonies',
      musicVolumeLabel: 'Volume',
      musicMoodSerene: 'Golden Horizon',
      musicMoodLounge: 'Velvet Lounge',
      musicMoodEnglish: 'English Acoustic',
      musicMoodArabic: 'Arabic Oud & Ney',
      languageChangedMessage: 'Interface language set to English',
    },
    search: {
      triggerLabel: 'Search',
      placeholder: 'Search divisions, catalog items, or leadership profiles...',
      tabs: {
        all: 'All',
        divisions: 'Divisions',
        catalog: 'Catalog Items',
        leadership: 'Leadership',
        careers: 'Job Roles',
        contacts: 'Contacts',
      },
      kindLabels: {
        division: 'Division',
        catalog: 'Catalog',
        leadership: 'Leadership',
        career: 'Job Role',
        contact: 'Contact',
      },
      openDivisionAction: 'View Division',
      viewCatalogAction: 'Catalog',
      inspectItemAction: 'Inspect Item',
      inquireItemAction: 'Inquire',
      viewProfileAction: 'View Profile',
      applyNowAction: 'Apply Now',
      callAction: 'Call',
      emailAction: 'Email',
      goToContactAction: 'Contact Desk',
      emptyTitle: 'No matching divisions, catalog items, or leadership profiles found',
      emptyBody: 'Try searching for Manpower, Real Estate, Maybach, Mangoes, Mohammed Imran, Chetan Kumar, Shahid Pasha, or Dubai.',
      clearQuery: 'Clear search',
      shortcutHint: 'Esc',
      resultsFoundSrOnly: 'matching results found',
    },
    hero: {
      kickerBrand: 'Mahi Group · Mahi Enterprises',
      kickerEntities: 'Mahi Enterprises · Najmat Al Najom Trading LLC Dubai',
      headline: 'Mahi Group corporate catalog built for decisive execution.',
      description:
        'Operating under Mahi Enterprises, Mahi Group partners with industrial operators, global importers, corporate occupiers, and private buyers to deliver vetted manpower, fresh produce exports, verified real estate, and imported luxury cars under one accountable leadership team.',
      primaryCta: 'Schedule Consultation',
      secondaryCta: 'Explore Divisions',
      downloadBrochure: 'Download Mahi Group India Brochure (PDF)',
      kpis: [
        {
          value: '1,850+',
          label: 'Active Workforce Deployed',
          detail: 'Certified technical, MEP, and facility personnel on contract',
        },
        {
          value: '420,000 sq ft',
          label: 'Managed Property Portfolio',
          detail: 'Commercial floors, residential residences, and logistics hubs',
        },
        {
          value: '200+',
          label: 'Vehicles Delivered',
          detail: 'Multi-point inspected luxury sedans and flagship SUVs annually',
        },
        {
          value: '14 Years',
          label: 'Multi-Sector Operations',
          detail: 'Direct execution across staffing, property, and automotive',
        },
      ],
    },
    trust: {
      items: {
        'iso-certified': {
          label: 'ISO 9001 Certified',
          detail: 'Audited safety & statutory compliance',
        },
        'years-experience': {
          label: '14+ Years Operations',
          detail: 'Multi-sector principal track record',
        },
        'rera-verified': {
          label: 'RERA-Verified Titles',
          detail: 'Clear legal diligence on every asset',
        },
        'auto-qc': {
          label: '180-Point Auto QC',
          detail: 'Certified odometer & service dossiers',
        },
        'rapid-sla': {
          label: '48-Hr Deployment SLA',
          detail: 'Standby technical & supervisory pool',
        },
      },
    },
    leadership: {
      kicker:
        "Managing Director's Message · Bangalore (India) & Najmat Group LLC (Dubai, UAE)",
      headline: 'Built on written accountability, verified quality, and cross-border trust.',
      paragraphs: [
        'At Mahi Group and Mahi Enterprises, our guiding principle has always been straightforward: every client engagement—whether mobilizing a 180-member engineering crew, verifying clear A-Khata and BIAPPA titles on North Bangalore land parcels, clearing an imported luxury vehicle, or dispatching cold-chain fresh produce by air freight—deserves direct leadership oversight.',
        'Operating seamlessly between our India office in Bangalore and our Dubai head office under Najmat Group LLC, we eliminate fragmented intermediaries. Our teams control trade testing, legal title due diligence, 180-point automotive diagnostics, and 4°C–8°C export cold-chain logistics under unified ISO 9001:2015 governance.',
        'Thank you for trusting Mahi Group as your operational partner. My desk and our division leads remain directly reachable to structure transparent, on-schedule execution for your business.',
      ],
      title: 'Managing Director · Mahi Enterprises & Mahi Group',
      roleSuffix: 'Managing Director · Mahi Enterprises',
      connectCta: 'Connect with Managing Director',
      liveChatCta: 'Live Chat Desk',
      downloadProfileCta: 'Download Profile',
      generatingProfileCta: 'Generating PDF...',
      profileDownloadedLabel: 'Profile PDF Downloaded',
    },
    departmentLeadership: {
      kicker: 'Department Heads · Mahi Enterprises',
      headline: 'Experienced division directors leading hands-on execution.',
      subtext:
        'Each operating vertical is governed by a specialist department head accountable for technical quality, statutory compliance, and on-schedule delivery.',
      consultDeskLabel: 'Consult Desk',
      linkedinLabel: 'LinkedIn',
      linkedinPlaceholderTitle: 'LinkedIn Profile Placeholder',
      expertiseHeading: 'Core Expertise',
      backgroundHeading: 'Professional Background',
      milestonesHeading: 'Verified Track Record',
      languagesLabel: 'Languages',
      flipHint: 'Hover for background dossier',
      flipBackHint: 'Front Profile',
      items: {
        'mohammed-noor': {
          name: 'Mohammed Noor Ul Haq',
          role: 'Director · GCC Operations & MEPC Contracts',
          department: 'Najmat Group LLC & Global Exports',
          location: 'Dubai, UAE · GCC Corridor',
          experience: '14+ Years',
          expertiseSummary:
            'Leads Dubai head-office contracting, cross-border MEPC project execution, air-freighted fresh produce exports, and bulk dry-fruit import compliance.',
          competencies: [
            'GCC MEPC Contracting',
            'Cold-Chain Air & Sea Freight',
            'Dry Fruits Import Compliance',
          ],
          detailedBackground:
            'Over 14 years steering cross-border commercial operations between the UAE and India. Directs Najmat Group LLC in Deira, Dubai—overseeing Jebel Ali port clearances, wide-body BLR–DXB–LHR perishable air-freight corridors, and institutional GCC procurement partnerships.',
          careerMilestones: [
            'Structured 28+ multi-year MEPC & industrial supply contracts across UAE',
            'Built 4°C–8°C APEDA-to-Dubai Municipality cold-chain clearance workflow',
            'Directs high-volume pistachio, almond & Medjool date bulk imports',
          ],
          jurisdictionBadge: 'Dubai Municipality & GCC Trade Governance',
          languagesSpoken: 'English · Arabic · Hindi · Urdu',
        },
        'shahid-pasha': {
          name: 'Shahid Pasha',
          role: 'Head · Premium Cars & Fleet Logistics',
          department: 'Mahi Premium Automotive',
          location: 'Bangalore & Pan-India',
          experience: '12+ Years',
          expertiseSummary:
            'Directs CBU luxury car import sourcing, Indian executive SUV curation, 180-point mechanical and paint diagnostics, and enclosed hydraulic carrier dispatches.',
          competencies: [
            'CBU Luxury Imports',
            '180-Point Vehicle Diagnostics',
            'Enclosed Carrier Logistics',
          ],
          detailedBackground:
            '12+ years in bespoke luxury automotive sourcing, customs homologation, and corporate executive fleet curation. Personally signs off on every 180-point paint-depth, OBD telemetry, and service-history dossier prior to enclosed hydraulic delivery.',
          careerMilestones: [
            '200+ flagship SUVs & luxury sedans delivered annually with zero transit claims',
            'End-to-end customs & port clearance across UAE, UK & European CBU specs',
            'Pan-India RTO transfer, corporate leasing & air-freight vehicle logistics',
          ],
          jurisdictionBadge: 'Pan-India RTO & CBU Import Customs Desk',
          languagesSpoken: 'English · Hindi · Kannada · Urdu',
        },
        'chetan-kumar': {
          name: 'Chetan Kumar',
          role: 'Head · Real Estate & Land Advisory',
          department: 'Bangalore Commercial & Industrial Lands',
          location: 'Bangalore Rural, India',
          experience: '16+ Years',
          expertiseSummary:
            'Oversees A-Khata and BIAPPA legal title due diligence, NH-44 and Aerospace Park land acquisitions, KIADB industrial zoning, and developer joint ventures.',
          competencies: [
            'A-Khata & BIAPPA Due Diligence',
            'KIADB & STRR Corridors',
            'Joint-Venture Structuring',
          ],
          detailedBackground:
            '16+ years structuring clear-title land acquisitions, DC conversions, and institutional corporate real estate across North Bangalore growth corridors. Leads multi-decade mother-deed audits and encumbrance verification for 420,000+ sq ft of managed holdings.',
          careerMilestones: [
            '100% clear-title A-Khata, BIAPPA & RERA diligence across 60+ land parcels',
            'Advised logistics hubs & industrial parks along NH-44 & STRR belts',
            'Structured joint-development & Grade-A commercial floor mandates',
          ],
          jurisdictionBadge: 'BIAPPA · RERA · KIADB Regulatory Advisory',
          languagesSpoken: 'English · Kannada · Hindi · Telugu',
        },
        'noor-ur-rahaman': {
          name: 'Noor Ur Rahaman',
          role: 'Head · Industrial Manpower & Trade Testing',
          department: 'Technical Staffing & Compliance',
          location: 'Pan-India & Dubai Deployment',
          experience: '13+ Years',
          expertiseSummary:
            'Manages hands-on trade testing, turnkey MEP and civil crew mobilization, statutory PF/ESIC payroll governance, and ISO 9001:2015 site safety audits.',
          competencies: [
            'Trade-Tested MEP Crews',
            'Statutory Payroll & ESIC',
            'ISO 9001:2015 Site Safety',
          ],
          detailedBackground:
            '13+ years directing large-scale technical workforce mobilization across infrastructure, manufacturing, and MEP contracting sites. Runs practical trade-test bays, standby replacement pools, and 100% statutory PF/ESIC payroll compliance under ISO 9001:2015.',
          careerMilestones: [
            'Deployed 1,850+ certified MEP, HVAC, electrical & civil specialists',
            'Maintains 48-hour standby replacement SLA on mission-critical projects',
            'Zero statutory non-compliance across audited Pan-India & GCC sites',
          ],
          jurisdictionBadge: 'ISO 9001:2015 · Statutory PF / ESIC Governance',
          languagesSpoken: 'English · Hindi · Kannada · Tamil',
        },
      },
    },
    partnerLogos: {
      kicker: 'Trusted Corporate Partners & Trade Alliances',
      heading: 'Chosen by industrial operators, GCC importers & institutional property groups.',
      hoverPauseHint: 'Hover to pause',
    },
    teamDirectory: {
      kicker: 'Organizational Structure · Department Leads Beyond the Director',
      headline: 'Transparent department leadership & direct operational contacts.',
      subtext:
        'Reporting directly into executive governance, our department leads, business development managers, and legal advisors handle day-to-day execution across every division.',
      orgApexLabel: 'Executive Governance',
      orgApexName: 'Mohammed Imran',
      orgApexRole: 'Managing Director · Mahi Enterprises & Najmat Group LLC',
      orgApexLocation: 'Bangalore (India) & Dubai (UAE)',
      orgTierLabel: 'Department Leads & Functional Specialists (6)',
      reportsToLabel: 'Reports to:',
      divisionDeskLabel: 'Division:',
      directPhoneLabel: 'Direct Line',
      directEmailLabel: 'Email',
      whatsappAction: 'WhatsApp',
      liveChatAction: 'Live Chat',
      inquireAction: 'Consult Desk',
      filters: {
        all: 'All Departments (6)',
        manpower: 'Manpower',
        'real-estate': 'Real Estate',
        'premium-cars': 'Premium Cars',
        exports: 'Exports & Legal',
      },
      items: {
        'mohammed-noor': {
          name: 'Mohammed Noor Ul Haq',
          role: 'Director · GCC Operations & MEPC Contracts',
          department: 'Najmat Group LLC & Global Exports',
          tier: 'Regional Director',
          reportsTo: 'Mohammed Imran, Managing Director',
          location: 'Dubai, UAE · GCC Corridor',
          scopeSummary:
            'Oversees Dubai head-office contracting, MEPC project mobilization, Jebel Ali port clearance, and bulk dry-fruit imports.',
        },
        'noor-ur-rahaman': {
          name: 'Noor Ur Rahaman',
          role: 'Head · Industrial Manpower & Trade Testing',
          department: 'Technical Staffing & Compliance',
          tier: 'Department Lead',
          reportsTo: 'Mohammed Imran, Managing Director',
          location: 'Pan-India & Dubai Deployment',
          scopeSummary:
            'Leads trade-testing bays, turnkey MEP/civil crew deployment, 48-hour replacement SLAs, and statutory PF/ESIC compliance.',
        },
        'chetan-kumar': {
          name: 'Chetan Kumar',
          role: 'Head · Real Estate & Land Advisory',
          department: 'Commercial, BIAPPA & Industrial Lands',
          tier: 'Department Lead',
          reportsTo: 'Mohammed Imran, Managing Director',
          location: 'Bangalore Rural, India',
          scopeSummary:
            'Directs A-Khata and BIAPPA legal title due diligence, NH-44 corridor land parcels, STRR industrial zones, and JV structuring.',
        },
        'nishath-sultana': {
          name: 'Nishath Sultana',
          role: 'Business Development Manager',
          department: 'Real Estate Growth & Client Acquisitions',
          tier: 'Business Development',
          reportsTo: 'Chetan Kumar & Managing Director',
          location: 'Bangalore, India',
          scopeSummary:
            'Manages investor relations, commercial land buyer mandates, Aerospace Park plot advisory, and corporate leasing partnerships.',
        },
        'shahid-pasha': {
          name: 'Shahid Pasha',
          role: 'Head · Premium Cars & Fleet Logistics',
          department: 'Mahi Premium Automotive',
          tier: 'Department Lead',
          reportsTo: 'Mohammed Imran, Managing Director',
          location: 'Bangalore & Pan-India',
          scopeSummary:
            'Directs CBU luxury imports, Indian executive fleet curation, 180-point diagnostics, customs release, and enclosed carrier transfers.',
        },
        'sunil-g': {
          name: 'Sunil G',
          role: 'Export & Import Documentation and Legal Advisor',
          department: 'Trade Compliance, APEDA & Customs Desk',
          tier: 'Legal & Documentation',
          reportsTo: 'Mohammed Imran, Managing Director & Exports Desk',
          location: 'India & International Trade Corridors',
          scopeSummary:
            'Handles APEDA RCMC, phytosanitary clearances, export/import customs contracts, regulatory documentation, and legal advisory.',
        },
      },
    },
    divisions: {
      kicker: 'Operating Verticals',
      headline: 'Specialized divisions operating with unified governance.',
      helper:
        'Select a division to inspect operational scope, compliance standards, and active availability.',
      selectedLabel: 'Selected',
      inspectLabel: 'Inspect',
      requestProposalPrefix: 'Request',
      requestProposalSuffix: 'Proposal',
      items: {
        manpower: {
          name: 'Manpower Solutions',
          shortName: 'Manpower',
          headline: 'Skilled technical teams mobilized with verified compliance.',
          summary:
            'We recruit, trade-test, and deploy certified engineers, MEP technicians, site supervisors, and facility crews on turnkey project contracts or long-term payroll management.',
          guarantee: '100% Trade-Tested & Background Verified',
          coverage: 'Pan-India Industrial Corridors & Metro Hubs',
          actionLabel: 'View Available Crews',
          capabilities: [
            'MEP, Civil & Industrial Trade Mobilization',
            'Statutory Payroll, PF/ESIC & Safety Compliance',
            'Dedicated Site Supervisors & Shift Rostering',
            '48-Hour Replacement Guarantee on Critical Roles',
          ],
        },
        'real-estate': {
          name: 'Real Estate Advisory',
          shortName: 'Real Estate',
          headline: 'Bangalore land parcels, commercial assets, and vetted holdings.',
          summary:
            'Headquartered in Bangalore, India, we specialize in BIAPPA-approved airport corridor lands, Aerospace Park residential plots, STRR industrial parcels, Nandi foothills farm estates, and Grade-A corporate floors with clear legal due diligence.',
          guarantee: 'Clear Title, A-Khata & RERA-Verified Inventory',
          coverage: 'Bangalore, NH-44 Corridor & Growth Suburbs',
          actionLabel: 'Explore Bangalore Lands & Properties',
          capabilities: [
            'North Bangalore NH-44 Airport Corridor Commercial Lands',
            'BIAPPA & RERA-Approved Residential Villa Plots',
            'STRR Industrial & Logistics Land Parcels (Bangalore)',
            'End-to-End A-Khata, DC Conversion & Title Verification',
          ],
        },
        'premium-cars': {
          name: 'Premium Cars',
          shortName: 'Premium Cars',
          headline: 'Import & Indian executive cars, customs clearance, and enclosed transfers.',
          summary:
            'We supply both CBU imported luxury cars (UAE, UK & Europe spec) and verified Indian-registered executive SUVs, sedans, and corporate fleets—managing customs clearance, enclosed carrier transport, and pan-India RTO ownership transfers.',
          guarantee: 'Insured Enclosed Transit & Clear Transfer Paperwork',
          coverage: 'Global CBU Imports · Pan-India Domestic Fleet & Delivery',
          actionLabel: 'Browse Cars & Transfers',
          capabilities: [
            'CBU Import Cars Sourcing & Port Customs Clearance',
            'Verified Indian-Spec Executive SUVs, MPVs & Sedans',
            'Enclosed Hydraulic Carrier Transport & RTO Transfers',
            '180-Point Mechanical Inspection & Verified Service History',
          ],
        },
        exports: {
          name: 'Global Exports & Dry Fruits Import',
          shortName: 'Exports & Imports',
          headline: 'Global supplier of fresh vegetables, export-quality fruits, and imported dry fruits.',
          summary:
            'Operating across India and Najmat Group LLC (Dubai, UAE), we are a global supplier exporting export-quality Alphonso mangoes, pomegranates, grapes, bananas, and fresh vegetables while importing premium almonds, pistachios, cashews, walnuts, and Medjool dates.',
          guarantee: '4°C–8°C Cold-Chain & Global Supplier Traceability',
          coverage: 'India · Dubai (UAE) · GCC & Europe Freight Corridors',
          actionLabel: 'Browse Exports & Dry Fruits',
          capabilities: [
            'Export-Quality Fruits: Mangoes, Pomegranates, Grapes & Bananas',
            'Fresh Vegetable Exports: Tomatoes, Onions, Okra & Chilies',
            'Dry Fruits Import: Almonds, Pistachios, Cashews & Medjool Dates',
            'APEDA, Phytosanitary, Dubai Port & Customs Clearance',
          ],
        },
      },
      roiCalculator: {
        kicker: 'Manpower ROI Calculator',
        title: 'Estimate annual savings with Mahi turnkey workforce deployment.',
        subtitle:
          'Adjust workforce size and crew tier to benchmark direct recruiting, trade-testing, payroll admin, and attrition savings versus conventional in-house hiring.',
        headcountLabel: 'Workforce Size',
        personnelUnit: 'personnel',
        tierLabel: 'Crew Category',
        tiers: {
          facility: {
            label: 'Facility & Logistics',
            note: 'Warehouse, loading & campus teams',
          },
          mep: {
            label: 'MEP & Technical',
            note: 'Trade-tested HVAC, electrical & plumbing',
          },
          engineering: {
            label: 'Engineering & Site Lead',
            note: 'Supervisors, QA & site engineers',
          },
        },
        annualSavingsLabel: 'Estimated Annual Savings',
        monthlySavingsLabel: 'Monthly Cost Reduction',
        daysSavedLabel: 'Mobilization Time Saved',
        daysUnit: 'days faster',
        turnoverReductionLabel: 'Attrition & Rework Drop',
        breakdownTitle: 'Tangible Benefit Analysis',
        recruitmentSavingsLabel: 'Recruitment, Trade Testing & Onboarding',
        complianceAttritionLabel: 'Statutory Payroll, ESIC & Downtime Protection',
        ctaLabel: 'Request Manpower Proposal',
        benchmarkNote:
          'Estimates based on ISO 9001:2015 client benchmarks across Pan-India & GCC deployments.',
        industryLabel: 'Industry Sector',
        industries: {
          construction: {
            label: 'MEP & Construction',
            note: 'High safety & trade-test rigor',
          },
          manufacturing: {
            label: 'Manufacturing & CNC',
            note: '3-shift line downtime sensitivity',
          },
          logistics: {
            label: '3PL & Warehousing',
            note: 'Forklift & seasonal surge agility',
          },
          facility: {
            label: 'Corporate Facilities',
            note: 'Campus security & MEP maintenance',
          },
        },
        attritionLabel: 'In-House Annual Attrition',
        retentionLabel: 'Target Retention',
        horizonLabel: 'Projection Horizon',
        monthsUnit: 'Months',
        netRoiLabel: 'Projected ROI Efficiency',
        chartTabCumulative: 'Cumulative ROI Curve',
        chartTabBreakdown: 'Cost Pillar Breakdown',
        chartCumulativeTitle: 'Cumulative Cost & Net ROI Savings Over Horizon',
        chartBreakdownTitle: 'Annual Recruitment & Operations Cost Pillars',
        seriesConventional: 'Conventional In-House Cost',
        seriesMahiTurnkey: 'Mahi Turnkey Cost',
        seriesNetSavings: 'Cumulative Net Savings',
        pillarSourcing: 'Sourcing & Testing',
        pillarAttrition: 'Attrition Re-Hiring',
        pillarCompliance: 'PF/ESIC Compliance',
        pillarDowntime: 'Vacancy Downtime',
        projectionModelLabel: 'Projection Model',
        projectionModels: {
          aggressive: {
            label: 'Aggressive Recruitment',
            note: 'Rapid ramp-up & max sourcing leverage',
          },
          conservative: {
            label: 'Conservative Retention',
            note: 'Phased stability & compliance buffer',
          },
        },
        tooltips: {
          whatIf: {
            title: 'What-If Market Environment',
            body: 'Toggling between Optimistic, Baseline, and Stress-Test automatically adjusts attrition risk, target retention, agency fee inflation, and vacancy downtime multipliers.',
          },
          projectionModel: {
            title: 'Projection Model Weighting',
            body: 'Aggressive Recruitment accelerates early sourcing & mobilization cost savings (+24% sourcing leverage), while Conservative Retention shifts weight toward multi-quarter retention stability and statutory PF/ESIC risk buffers.',
          },
          industry: {
            title: 'Sector Downtime & Risk Profile',
            body: 'Each sector applies empirically weighted vacancy downtime, trade-testing rigor, and statutory audit multipliers—raising savings where unplanned shift gaps cost more.',
          },
          headcount: {
            title: 'Mobilization Scale & Fee Amortization',
            body: 'Larger deployments amortize trade-testing, medical screening, and onboarding mobilization costs across cohorts while eliminating per-hire agency commissions.',
          },
          attrition: {
            title: 'Baseline In-House Churn',
            body: 'Higher baseline attrition multiplies repeat recruiting, training rework, and unplanned vacancy downtime under conventional hiring.',
          },
          retention: {
            title: 'Target Workforce Retention Impact',
            body: 'Raising target retention directly cuts repeat re-hiring, statutory onboarding rework, and shift downtime—lifting monthly net ROI and widening cumulative savings.',
          },
          horizon: {
            title: 'Compounding Horizon Window',
            body: 'Longer horizons (12M–24M) capture cumulative savings beyond initial M1–M2 mobilization lags, widening the net gap between conventional turnover and steady turnkey payroll.',
          },
          tier: {
            title: 'Mobilization Cost & Crew Skill Tier',
            body: 'Specialized MEP and Engineering tiers carry higher conventional recruitment & mobilization costs per worker—increasing both absolute rupee savings and faster deployment speed.',
          },
        },
        whatIfLabel: 'What-If Market Scenario',
        whatIfScenarios: {
          optimistic: {
            label: 'Optimistic',
            note: 'High retention & smooth ramp',
          },
          baseline: {
            label: 'Baseline',
            note: 'Standard industry market',
          },
          'stress-test': {
            label: 'Stress-Test',
            note: 'Tight labor & surge churn',
          },
        },
        downloadReportLabel: 'Download Report',
        downloadPdfOption: 'Executive PDF Report (.pdf)',
        downloadCsvOption: 'Simulation Data (.csv)',
        downloadJsonOption: 'Structured Data (.json)',
        reportDownloadedLabel: 'Report Downloaded',
        resetSimulationLabel: 'Reset Simulation',
        resetConfirmedLabel: 'Baseline Restored',
        retainedValueTitle: '5-Year Retained Investment Value',
        retainedValueSubtitle: 'Cumulative investment retention trajectory over 5 years',
        retainedValueYear5Label: 'Year 5 Retained Value',
        retainedValueYearPrefix: 'Yr',
        retainedValueCrossHint: 'Active model vs. alternate strategy dashed curve',
      },
      segmentFilter: {
        menuLabel: 'Service Offerings Filter',
        all: 'All Offerings',
        commercial: 'Commercial',
        residential: 'Residential',
        commercialLabel: 'Commercial',
        residentialLabel: 'Residential',
        showingPrefix: 'Showing',
        offeringsSuffix: 'service offerings',
        sectionTitle: 'Commercial & Residential Service Offerings',
        focusActiveDivision: 'Active Division Only',
        allDivisionsScope: 'All Divisions',
        inspectDivision: 'Open Division',
        requestProposal: 'Request Proposal',
      },
    },
    catalog: {
      kicker: 'Mahi Group Official Catalog · Mahi Enterprises',
      headline: 'Mahi Group Catalog across all operating divisions.',
      filters: {
        all: 'All Divisions',
        manpower: 'Manpower',
        'real-estate': 'Real Estate',
        'premium-cars': 'Premium Cars',
        exports: 'Exports & Imports',
      },
      searchPlaceholder: 'Search catalog items...',
      printCatalog: 'Print Catalog',
      showingPrefix: 'Showing',
      ofWord: 'of',
      listingsWord: 'Mahi Group catalog listings',
      clearSearch: 'Clear search',
      noResultsTitle: 'No matching listings found',
      noResultsBody:
        'Adjust your division filter or search keyword, or submit a custom requirement to our advisory desk.',
      resetFilters: 'Reset Filters',
      scopeLocation: 'Scope / Location',
      commercialBasis: 'Commercial Basis',
      inspectSpecs: 'Inspect Specifications',
      quickQuote: 'Quick Quote',
      qrButton: 'Mobile QR',
      portfolioMarqueeKicker: 'Live Moving Portfolio & Catalog',
      portfolioMarqueeHint: 'Hover or focus any listing card to pause and inspect',
      qrModal: {
        kicker: 'Mobile Quick-Scan Catalog Card',
        scanHint: 'Scan with any smartphone camera to open this exact catalog specification & quote desk on mobile.',
        mobileUrlLabel: 'Direct Mobile Listing Link',
        copyLink: 'Copy Link',
        linkCopied: 'Link Copied',
        downloadSvg: 'Download QR',
        quickQuoteCta: 'Quick Quote',
        closeAria: 'Close catalog item QR code',
      },
      close: 'Close',
      backToCatalog: 'Back to Catalog',
      verifiedSpecs: 'Verified Specifications',
      auditHighlights: 'Audit & Delivery Highlights',
      lightbox: {
        openGalleryLabel: 'Open zoomable gallery',
        viewFullscreen: 'Fullscreen Gallery',
        zoomIn: 'Zoom In',
        zoomOut: 'Zoom Out',
        resetZoom: 'Reset Zoom',
        previousItem: 'Previous item',
        nextItem: 'Next item',
        closeGallery: 'Close lightbox gallery',
        panHint: 'Click image or use +/- to zoom · Drag when zoomed',
      },
      compare: {
        addButton: 'Compare',
        addedButton: 'Added',
        removeAria: 'Remove from comparison',
        limitReached: 'Up to 4 items can be compared at once',
        trayTitle: 'Compare Catalog Items',
        selectMoreHint: 'Select 2 or more catalog items to compare side-by-side',
        compareNowCta: 'Compare Side-by-Side',
        compareSelectedCta: 'Compare Selected',
        selectedCountLabel: 'selected',
        clearAll: 'Clear All',
        modalTitle: 'Side-by-Side Comparison',
        modalSubtitle:
          'Compare verified specifications, live converted pricing, availability, and key features across your selected items.',
        highlightDiffs: 'Only Differences',
        sectionPricing: 'Pricing & Commercial Terms',
        sectionSpecs: 'Verified Specifications',
        noDifferencesNote: 'All shared specifications match across the selected items.',
        rowAsset: 'Catalog Item',
        rowEstimate: 'Price / Valuation',
        rowRental: 'Rental / Lease Rate',
        rowBasis: 'Commercial Basis',
        rowLocation: 'Scope / Location',
        rowAvailability: 'Availability',
        rowHighlights: 'Key Features & Highlights',
        rowActions: 'Actions',
        emptySlotLabel: 'Select item',
      },
      view3d: {
        photoView: 'Studio Photo',
        interactive3dView: '3D · 360° View',
        interactiveHint: 'Drag to orbit 360° · Scroll to zoom',
        spinOn: '360° Spin',
        spinPaused: 'Paused',
        presetHero: '3/4 Hero',
        presetProfile: 'Profile',
        presetTop: 'Top',
        presetReset: 'Reset',
        hideControls: 'Hide Controls',
        showControls: 'Show Controls',
        finishObsidian: 'Obsidian',
        finishPearl: 'Pearl',
        finishChampagne: 'Champagne',
        finishGraphite: 'Graphite',
        lightingDay: 'Daylight',
        lightingTwilight: 'Twilight',
        fallbackNotice: 'Interactive 360° Turntable Preview',
      },
      wishlist: {
        railLabel: 'Wishlist',
        openButton: 'Saved Wishlist',
        saveAria: 'Save to wishlist',
        removeAria: 'Remove from wishlist',
        saveButton: 'Save',
        savedButton: 'Saved',
        sidebarTitle: 'Saved Wishlist',
        sidebarSubtitle: 'Stored locally in your browser across visits.',
        savedCountSingular: 'saved item',
        savedCountPlural: 'saved items',
        localSavedNote: 'Saved on this device',
        allFilter: 'All',
        pinAria: 'Keep wishlist sidebar pinned open',
        unpinAria: 'Unpin wishlist sidebar',
        pinLabel: 'Keep open',
        pinnedLabel: 'Pinned',
        closeAria: 'Close wishlist sidebar',
        emptyTitle: 'Your wishlist is empty',
        emptyBody:
          'Tap the heart icon on any vehicle, land parcel, manpower unit, or export lot in the catalog to build your shortlist.',
        browseCatalogCta: 'Browse Catalog',
        inspectCta: 'Inspect',
        quoteCta: 'Quick Quote',
        copySummaryCta: 'Copy Shortlist',
        copiedSummaryLabel: 'Shortlist Copied',
        exportPdfCta: 'Export Wishlist as PDF',
        exportingPdfLabel: 'Generating PDF...',
        exportedPdfLabel: 'PDF Exported',
        clearAll: 'Clear All',
        confirmClear: 'Confirm Clear',
        cancelClear: 'Cancel',
        estimatedTotalLabel: 'Combined Indicative Range',
      },
      sort: {
        label: 'Sort',
        ariaLabel: 'Sort catalog listings',
        featured: 'Featured Order',
        priceAsc: 'Price: Low to High',
        priceDesc: 'Price: High to Low',
        availability: 'Availability: Ready First',
        titleAsc: 'Name: A to Z',
      },
    },
    media: {
      kicker: 'Mahi Group Video Gallery',
      headline: 'Cars, exports, and manpower operations in motion.',
      allVideos: 'All Videos',
      flightKicker: 'Air Cargo & Flight Transportation',
      flightHeadline: 'International cargo freighters, vehicle air-freight & cold-chain flights.',
      flightDescription:
        'Scheduled wide-body ULD flights and charter air-freight connecting Bangalore (BLR), Mumbai, and Dubai (DXB) for perishable exports and express car imports.',
      playReel: 'Play Reel',
      pauseReel: 'Pause Reel',
    },
    trackRecord: {
      kicker: 'Delivered Outcomes',
      headline: 'Measurable execution across staffing, property, and fleet delivery.',
      subtext:
        'Every division is accountable to written mobilization timelines, verified legal title, and documented inspection standards.',
      stats: {
        'years-legacy': {
          suffix: '+ Years',
          label: 'Combined Group Experience',
          detail: 'Leadership execution across India & Dubai (UAE) corridors',
        },
        'total-projects': {
          suffix: '+',
          label: 'Total Projects Delivered',
          detail: 'Completed manpower mobilizations, land closures, fleet & export contracts',
        },
        'active-workforce': {
          suffix: '+',
          label: 'Specialists Deployed',
          detail: 'Trade-tested MEP engineers, facility staff & logistics operators',
        },
        'land-property-area': {
          suffix: ' sq ft',
          label: 'Managed Property & Land',
          detail: 'North Bangalore land parcels, Grade-A corporate floors & warehouses',
        },
      },
      challenge: 'Challenge:',
      execution: 'Execution:',
      result: 'Result:',
      ongoingProgress: {
        kicker: 'Ongoing Project Execution · Live Milestones',
        heading: 'Real Estate & Manpower Mobilization Progress',
        completedWord: 'Complete',
        items: [
          {
            id: 'mp-mep-crew',
            category: 'Manpower Mobilization',
            percentage: 88,
            title: 'North Bangalore Aerospace MEP Crew Rollout',
            metricSummary: '158 / 180 certified HVAC & electrical specialists onboarded',
            stageLabel: 'Phase 3 Trade Induction',
            tone: 'emerald',
          },
          {
            id: 're-nh44-audit',
            category: 'Real Estate Advisory',
            percentage: 92,
            title: 'NH-44 Commercial Corridor A-Khata Audit',
            metricSummary: '46 / 50 acres BIAPPA & mother-deed diligence finalized',
            stageLabel: 'Final Registration Stage',
            tone: 'gold',
          },
          {
            id: 'mp-gcc-mepc',
            category: 'Manpower Mobilization',
            percentage: 76,
            title: 'Dubai MEPC & Facility Crew Deployment',
            metricSummary: '114 / 150 trade-tested technicians visa & safety cleared',
            stageLabel: 'Mobilization Window Active',
            tone: 'emerald',
          },
          {
            id: 're-strr-park',
            category: 'Real Estate Advisory',
            percentage: 84,
            title: 'STRR Logistics Park Land & DC Conversion',
            metricSummary: '210,000 / 250,000 sq ft industrial zoning approved',
            stageLabel: 'Handover Preparation',
            tone: 'gold',
          },
        ],
      },
    },
    clientTestimonials: {
      kicker: 'Mahi Group · Client Success Stories',
      headline: 'Proven Outcomes Across Global Trade, Manpower, Fleet & Property',
      subtext:
        'Enterprise partners share how each Mahi Group division turned operational bottlenecks into measurable commercial reliability across India, Dubai, and international corridors.',
      aggregateLabel: '5.0 Average Partner Rating · 8 Featured Case Outcomes',
      allDivisionsLabel: 'All Divisions',
      filterAria: 'Filter client success stories by division',
      verifiedOutcomeLabel: 'Verified Client Outcome',
      impactLabel: 'Measured Impact',
      timelineLabel: 'Delivery Window',
      consultCtaPrefix: 'Consult',
      ofWord: 'of',
      prevAria: 'Previous client success story',
      nextAria: 'Next client success story',
      playAria: 'Resume story carousel auto-advance',
      pauseAria: 'Pause story carousel auto-advance',
      autoAdvanceLabel: 'Auto-advancing',
      pausedLabel: 'Paused',
      storySelectAriaPrefix: 'Select client story',
      stories: [
        {
          id: 'story-exports-london',
          division: 'exports',
          divisionLabel: 'Exports & Imports',
          rating: 5,
          headline: 'Seamless Weekly Air Cargo of Fresh Indian Produce to London Heathrow & Spitalfields',
          quote:
            'Mohammed Imran’s exports team transformed our London tropical produce line. Pre-cooled baby okra, G4 chilies, curry leaves, and Alphonso mangoes depart Bengaluru on wide-body flights with complete APEDA phytosanitary dossiers and UK IPAFFS pre-clearance, reaching New Spitalfields wholesalers at 5°C with zero arrival claims.',
          impactMetric: '99.6% Fresh Arrival · Weekly Heathrow ULD Programs',
          timeframe: '14-Hour Air Transit · Multi-Year UK Supply',
          clientName: 'Oliver Bennett',
          clientRole: 'Head of Exotic & Tropical Procurement',
          organization: 'Thames Fresh Produce Importers Ltd.',
          location: 'London, UK',
          verifiedDate: 'November 2026',
        },
        {
          id: 'story-exports-dubai',
          division: 'exports',
          divisionLabel: 'Exports & Imports',
          rating: 5,
          headline: 'Direct BLR–DXB Cold-Chain & Jebel Ali Reefer Consolidation for Al Aweer Market',
          quote:
            'Having Mohammed Imran oversee origin packing in Karnataka alongside Najmat Group LLC in Deira removes every blind spot in our Dubai supply chain. Daily air pallets and 40ft reefers clear Dubai Municipality without holds, giving our Al Aweer wholesale stalls consistent grade calibration all year.',
          impactMetric: '0 Customs Holds · 4°C–6°C Verified Telemetry',
          timeframe: 'Year-Round BLR–DXB Corridor',
          clientName: 'Khalid Al Suwaidi',
          clientRole: 'Procurement Director',
          organization: 'Emirates Al Aweer Fresh Trading LLC',
          location: 'Dubai, UAE',
          verifiedDate: 'November 2026',
        },
        {
          id: 'story-exports-1',
          division: 'exports',
          divisionLabel: 'Exports & Imports',
          rating: 5,
          headline: 'Zero Cold-Chain Spoilage Across 140 Annual Reefer Containers to Dubai',
          quote:
            'Before partnering with Mahi Enterprises, our GCC supermarket chain dealt with inconsistent grading and customs clearance delays at Al Aweer. Mahi installed farm-gate pre-cooling protocols, phytosanitary audits, and synchronized reefer scheduling out of Bengaluru—cutting arrival rejections to near zero while doubling seasonal volume.',
          impactMetric: '99.4% Fresh Arrival · 140 Reefer Containers / Year',
          timeframe: '12 Months · Ongoing Annual Contract',
          clientName: 'Rashid Al-Mansoor',
          clientRole: 'Director of Fresh Produce Procurement',
          organization: 'Crescent Gulf Hypermarkets LLC',
          location: 'Dubai, UAE',
          verifiedDate: 'March 2026',
        },
        {
          id: 'story-manpower-1',
          division: 'manpower',
          divisionLabel: 'Manpower Supply',
          rating: 5,
          headline: '180 Trade-Tested MEP Technicians Mobilized Inside 21 Days',
          quote:
            'When our automated industrial park expansion accelerated ahead of schedule, regional agencies quoted a three-month staffing backlog. Mahi Manpower executed practical skill trials, medical clearances, and statutory payroll onboarding for 180 certified electricians, welders, and HVAC technicians without a single shift delay.',
          impactMetric: '180 Certified Technicians · 98.6% 12-Month Retention',
          timeframe: '21-Day Mobilization · Multi-Year SLA',
          clientName: 'Vikramaditya Kulkarni',
          clientRole: 'VP of Plant Operations',
          organization: 'Deccan Precision Mobility Systems',
          location: 'Bengaluru, India',
          verifiedDate: 'February 2026',
        },
        {
          id: 'story-real-estate-1',
          division: 'real-estate',
          divisionLabel: 'Real Estate Advisory',
          rating: 5,
          headline: 'Title-Verified 124,000 sq ft Grade-A Logistics Hub Delivered on Schedule',
          quote:
            'Acquiring compliant industrial land along North Bengaluru highway corridors typically drags through fragmented title checks and zoning approvals. Mahi Real Estate completed a clean 30-year encumbrance audit, RERA alignment, and institutional lease structuring so our regional fulfilment hub went live six weeks ahead of forecast.',
          impactMetric: '124,000 sq ft Commissioned · 100% RERA & Fire NOC',
          timeframe: '14 Weeks End-to-End Advisory',
          clientName: 'Ananya Deshmukh',
          clientRole: 'Head of Infrastructure & Expansion',
          organization: 'Meridian Cold Logistics Pvt. Ltd.',
          location: 'North Bengaluru Corridor, India',
          verifiedDate: 'January 2026',
        },
        {
          id: 'story-premium-cars-1',
          division: 'premium-cars',
          divisionLabel: 'Premium Cars',
          rating: 5,
          headline: '14 Inspection-Certified Luxury Executive Fleet Units Deployed in 48 Hours',
          quote:
            'Hosting visiting sovereign delegates and board directors across Bengaluru and Dubai required matched executive sedans and luxury SUVs backed by verifiable service records. Mahi Premium Cars supplied 14 multi-point inspected vehicles with uniform-trained chauffeurs and turnkey insurance transfer in under 48 hours.',
          impactMetric: '14 Executive Fleet Vehicles · 100% On-Time Protocol',
          timeframe: '48-Hour Rapid Dispatch · Retained Fleet',
          clientName: 'Karthik Subramanian',
          clientRole: 'Chief Administrative Officer',
          organization: 'Vanguard Sovereign Advisory Partners',
          location: 'Bengaluru & Dubai',
          verifiedDate: 'February 2026',
        },
        {
          id: 'story-exports-2',
          division: 'exports',
          divisionLabel: 'Exports & Imports',
          rating: 5,
          headline: 'Air-Freighted Alphonso Mangoes & Spices Cleared Same-Day into Doha & Jeddah',
          quote:
            'Premium seasonal produce loses shelf value by the hour if export documentation stalls. Mahi Group handled APEDA traceability, pesticide residue lab certificates, and temperature-logged air cargo uplifts directly from Karnataka orchards to our wholesale terminals in Doha and Jeddah.',
          impactMetric: '+62% Retail Margin Lift · 18-Hour Farm-to-Shelf Transit',
          timeframe: 'Peak Export Season · 2025–2026',
          clientName: 'Faisal Al-Harbi',
          clientRole: 'Managing Partner, Food Imports',
          organization: 'Al-Bahr Fine Produce Trading Co.',
          location: 'Jeddah, Saudi Arabia',
          verifiedDate: 'March 2026',
        },
        {
          id: 'story-manpower-2',
          division: 'manpower',
          divisionLabel: 'Manpower Supply',
          rating: 5,
          headline: 'Zero-Accident Facility Maintenance Crew Across 3 Hospital Campuses',
          quote:
            'Healthcare infrastructure demands disciplined shift coverage, background-verified personnel, and strict compliance audits. Over two years of partnership, Mahi Manpower has maintained 100% shift continuity across our biomedical utility and facility engineering teams with zero safety incidents.',
          impactMetric: '100% Shift Continuity · 0 Safety Incidents in 24 Months',
          timeframe: '24 Months · Ongoing Enterprise Contract',
          clientName: 'Dr. Meera Raghavan',
          clientRole: 'Director of Hospital Infrastructure',
          organization: 'Surya Multispecialty Health Network',
          location: 'Bengaluru, India',
          verifiedDate: 'January 2026',
        },
      ],
    },
    reviews: {
      kicker: 'www.mahi-group.com · Verified Client Feedback',
      headline: '24 Five-Star Client Reviews Across All Services',
      subtext:
        'Verified 5.0-rated feedback from global vegetable & fruit importers, corporate vehicle buyers, industrial plant heads, and commercial real estate occupiers.',
      verifiedBadge: 'Verified 5-Star Reviews',
      allServices: 'All Services',
      showingPrefix: 'Showing',
      ofWord: 'of',
      fiveStarWord: 'five-star reviews',
      showFeatured: 'Show Featured 6 Reviews',
      viewAll: 'View All',
      collapse: 'Collapse to 6 Featured Reviews',
      showAll: 'Show All',
    },
    certificates: {
      kicker: 'Mahi Group · Quality, Compliance & Recognition',
      headline: 'Official Certificates, Quality Awards & Appreciation — Mahi Enterprises',
      subtext:
        'Every division under Mahi Enterprises and Mahi Group operates under ISO 9001:2015, Quality Approved verification, industry excellence awards, and cross-border trade appreciation across Bangalore, India, and Dubai (UAE).',
      filterAll: 'All Certificates (8)',
      filterAppreciation: 'Appreciation (3)',
      filterAwards: 'Excellence Awards (3)',
      filterCompliance: 'ISO & Quality (2)',
      print: 'Print',
      galleryTitle: 'Enterprise Document Gallery',
      gallerySubtitle:
        'Hover or focus any credential card to preview exact validation, issue, and expiry dates.',
      issuedLabel: 'Validation / Issue Date',
      validUntilLabel: 'Expiry / Validity Term',
      statusActiveLabel: 'Active & Verified Credential',
      clickToInspectHint: 'Click card to inspect full certificate',
    },
    vegCerts: {
      kicker: 'www.mahi-group.com · Mahi Exports ISO 9001:2015 & Produce Awards',
      headline: 'Mahi Exports ISO 9001:2015 & Vegetable Export Certifications',
      requestQuote: 'Request Vegetable Export Quote',
      inspectOfficial: 'Inspect Official Certificate',
      printPdf: 'Print / Save PDF',
      operationsMap: {
        kicker: 'Global Export Operations Corridor',
        headline: 'India · Dubai · London Air & Cold-Chain Network',
        subtext:
          'Direct farm-to-gateway air and sea cold-chain operations linking our India sorting facility with our Dubai head office and London UK distribution hub.',
        mapAlt:
          'Interactive global operations map connecting India, Dubai, and London',
        allCorridors: 'Global Corridor',
        zoomIn: 'Zoom in map',
        zoomOut: 'Zoom out map',
        resetView: 'Reset global view',
        selectedHubBadge: 'Active Operations Hub',
        hoursLabel: 'Operational Hours',
        addressLabel: 'Office / Hub',
        directDeskLabel: 'Direct Desk',
        localContactsLabel: 'Local Contact Numbers',
        primaryLineLabel: 'Primary Desk',
        secondaryLineLabel: 'Dispatch Desk',
        liveTimeLabel: 'Local Time',
        openNowLabel: 'Open Now',
        afterHoursLabel: 'After Hours',
        closePopover: 'Close office details',
        transitLabel: 'Air Corridor',
        interactiveHint: 'Click any map marker for office hours & local contacts · Drag or scroll to explore',
        hubs: {
          bangalore: {
            title: 'India',
            role: 'Origin Packhouse & Quality Grading HQ',
            detail: 'India sorting packhouse, APEDA inspection & international air-cargo dispatch.',
            transit: 'BLR ↔ DXB · 4h 05m Cold-Chain Air',
            hours: '09:30 – 19:00 IST (Mon–Sat)',
          },
          dubai: {
            title: 'Dubai, UAE',
            role: 'Najmat Group LLC · GCC Logistics Hub',
            detail: 'Deira head office, cold-room staging, port clearance & dry-fruit imports.',
            transit: 'DXB ↔ LHR · 7h 20m Air-Freight',
            hours: '09:00 – 18:30 GST (Mon–Sat)',
          },
          london: {
            title: 'London, UK',
            role: 'European Air-Freight Gateway',
            detail: 'Direct UK & Europe fresh vegetable, tropical fruit & cold-chain delivery.',
            transit: 'BLR / DXB → LHR · Daily ULD Dispatch',
            hours: '08:00 – 17:30 GMT/BST (Mon–Sat)',
          },
        },
      },
    },
    brochure: {
      kicker: 'www.mahi-group.com · 2026 Corporate Dossier',
      headline: 'Download the Mahi Group India Brochure (PDF)',
      description:
        'Share our complete 3-page executive brochure with your procurement, real estate, or corporate leadership team—covering North Bangalore land parcels, manpower SLAs, luxury car imports, air-cargo logistics, and ISO 9001:2015 certifications.',
      highlights: [
        'Executive overview across India (Bangalore) & Dubai (Najmat Group LLC)',
        'North Bangalore NH-44 commercial lands, Aerospace Park villa plots & STRR industrial parcels',
        'Premium CBU import & Indian luxury car fleet with enclosed & air-freight delivery',
        'Global produce exports, bulk dry fruits import, cold-chain ULD air cargo & ISO awards',
      ],
      editionLabel: 'PDF · 3 PAGES · A4 PRINT READY',
      downloadBtn: 'Download Mahi Group India Brochure (PDF)',
      downloadedBtn: 'Mahi Group India Brochure Downloaded',
      preparingBtn: 'Preparing Mahi Group India Brochure...',
      instantNote: 'Instant client-side PDF · Ready for email & print',
      printDossier: 'Print Web Dossier',
      interactiveTitle: 'Mahi Group Interactive Corporate Brochure',
      tabs: {
        overview: '01. Corporate & Images',
        divisions: '02. Business Divisions & Map',
        contacts: '03. Offices & Contact Directory',
      },
    },
    careers: {
      kicker: 'Careers in Mahi Group · Bangalore & Dubai',
      headline: 'Join our engineering, realty, automotive & global trade teams.',
      subtext:
        'Explore open roles across Mahi Enterprises (Bangalore, India) and Najmat Group LLC (Dubai, UAE). Apply online or email your resume directly to info@mahi-group.com.',
      applyForJobsCta: 'Apply for Jobs',
      allOpenings: 'All Openings',
      openRolesCount: 'Open Positions',
      applyRoleCta: 'Apply for Job',
      emailCvCta: 'Email CV to info@mahi-group.com',
    },
    consultation: {
      kicker: 'Direct Advisory Desk',
      headline: 'Start a conversation with the relevant division lead.',
      description:
        'Submit your manpower headcount brief, property acquisition criteria, vegetable export order, or luxury car import and transport transfer request. Division heads respond within one business day.',
      leadershipLine: 'Leadership Direct Line',
      liveChatDesk: 'Live Chat Desk',
      officialWebsite: 'Official Website:',
      dubaiOffice: 'Dubai Head Office (UAE)',
      indiaOffice: 'India Branch Office (Bangalore)',
      formTitle: 'Request a Division Consultation',
      fullName: 'Full Name',
      organization: 'Organization / Company',
      email: 'Business or Personal Email',
      phone: 'Phone Number',
      division: 'Division of Interest',
      timeline: 'Target Timeline',
      requirements: 'Requirement Brief',
      responseSla: 'Direct response within 1 business day.',
      submitBtn: 'Submit Consultation Request',
      confirmedTitle: 'Consultation Request Confirmed',
      submitAnother: 'Submit Another Inquiry',
      calendar: {
        sectionTitle: 'Schedule Direct Division Head Slot',
        includeSlotLabel: 'Book Appointment Slot',
        assignedLeadLabel: 'Assigned Division Head',
        selectDateLabel: 'Select Business Date (Mon–Sat)',
        selectTimeLabel: 'Available 30-Min Slots',
        meetingModeLabel: 'Meeting Format',
        modes: {
          phone: 'Phone Brief',
          office: 'In-Person Office',
        },
        bookedTag: 'Booked',
        selectedSummaryPrefix: 'Reserved Slot:',
        downloadIcsLabel: 'Add to Calendar (.ics)',
        icsDownloadedLabel: 'Calendar Invite Downloaded',
        appointmentConfirmedLabel: 'Confirmed Appointment Slot',
        skipNote:
          'Appointment scheduling is optional—toggle "Book Appointment Slot" if you prefer a direct scheduled call or meeting.',
        prevMonthAria: 'Previous month',
        nextMonthAria: 'Next month',
      },
      qrCard: {
        kicker: 'Direct Mobile Contact QR',
        subtitle: 'Scan with phone camera to save vCard',
        scanHint: 'Updates live per selected division lead',
        saveVcard: 'Save vCard (.vcf)',
        vcardSaved: 'vCard Downloaded',
        qrAriaPrefix: 'Scannable vCard QR code for',
      },
      websiteQr: {
        kicker: 'Whole Website QR Code',
        scanHint: 'Scan to open full website',
        title: 'Mahi Group — Official Website',
        subtitle: 'Instant mobile access to all divisions, catalog, certifications & direct contacts.',
        copyLink: 'Copy Website Link',
        copiedLink: 'Link Copied',
        downloadQr: 'Download QR (.svg)',
        qrAria: 'Scannable QR code for the entire Mahi Group website',
      },
    },
    footer: {
      description:
        'Mahi Group (Mahi Enterprises) — multi-division operations group specializing in industrial manpower, global produce exports, verified real estate, and premium cars.',
      divisionsHeading: 'Divisions',
      quickLinksHeading: 'Quick Links',
      navigationHeading: 'Navigation',
      quickLinks: {
        roiCalculator: 'Manpower ROI Calculator',
        careers: 'Career Opportunities',
        consultationDesk: 'Consultation Desk',
        applyJobs: 'Apply for Jobs',
        brochureSection: 'Corporate Brochure',
        certifications: 'ISO & Quality Certificates',
      },
      liveChat: 'Live Chat',
      downloadBrochure: 'Download Mahi Group India Brochure (PDF)',
      copyright: '© 2026 Mahi Group (Mahi Enterprises). All rights reserved.',
      tagline: 'Manpower · Exports · Real Estate · Premium Cars',
      indiaOfficeLabel: 'India Office:',
      followUs: 'Follow Us',
      followUsSubtext: 'Connect with Mahi Group across our official channels',
      timeZones: {
        title: 'Global Operations Time Zones',
        subtitle: 'Live local hours across our India, UAE & UK corridors',
        openLabel: 'Desk Active',
        hubs: {
          bangalore: { city: 'Bangalore', role: 'India HQ' },
          dubai: { city: 'Dubai', role: 'Najmat Group LLC' },
          london: { city: 'London', role: 'UK Gateway' },
        },
      },
    },
    chat: {
      title: 'Mahi Group Live Chat',
      openLabel: 'Open Live Chat',
      closeLabel: 'Close Live Chat',
      phonePlaceholder: 'Your phone / callback number (optional)',
      messagePlaceholder: 'Type your message for our desk...',
      sendLabel: 'Send live chat message',
    },
    whatsapp: {
      buttonLabel: 'WhatsApp Us',
      ariaLabel: 'Chat with Mahi Group on WhatsApp',
      generalFocus: 'Manpower, Real Estate, Premium Cars, or Global Exports',
      messageTemplate:
        'Hello Mahi Group, I would like to connect regarding {division}. Please share details, availability, and consultation slots.',
    },
    toast: {
      dismissLabel: 'Dismiss notification',
      inquiryBadge: 'Recent Inquiry',
      milestoneBadge: 'Service Milestone',
      items: [
        {
          division: 'real-estate',
          kind: 'inquiry',
          title: 'North Bangalore NH-44 Land Inquiry',
          detail: 'A-Khata commercial parcel inspection scheduled in Bangalore.',
          timeAgo: '4 mins ago',
        },
        {
          division: 'exports',
          kind: 'milestone',
          title: 'BLR–DXB Cold-Chain Dispatch',
          detail: '14 MT fresh vegetables & Alphonso mangoes cleared for Dubai.',
          timeAgo: '18 mins ago',
        },
        {
          division: 'premium-cars',
          kind: 'milestone',
          title: 'Enclosed Luxury Car Transfer',
          detail: 'CBU Land Cruiser 180-point QC & RTO delivery completed.',
          timeAgo: '32 mins ago',
        },
        {
          division: 'manpower',
          kind: 'inquiry',
          title: 'Industrial MEP Crew Request',
          detail: '45 certified HVAC & electrical technicians requested for Pune.',
          timeAgo: '1 hr ago',
        },
        {
          division: 'exports',
          kind: 'milestone',
          title: 'Bulk Dry Fruits Import Cleared',
          detail: 'Najmat Group LLC container of Iranian pistachios & dates arrived.',
          timeAgo: '2 hrs ago',
        },
      ],
    },
    currency: {
      switcherLabel: 'Estimate Currency',
      switcherAria: 'Select display currency for indicative estimates',
      indicativeEstimate: 'Indicative Estimate',
      consultationHeading: 'Indicative Engagement Estimate',
      consultationDivisionPrefix: 'Division benchmark:',
      consultationSelectedPrefix: 'Selected catalog listing:',
      careersScopeNote:
        'Recruitment & executive applications are reviewed transparently based on role tier, experience, and Bangalore or Dubai posting.',
      conversionBasisPrefix: 'Indicative rate',
      receiptEstimateLabel: 'Indicative Estimate Scope',
      toggleAria: 'Toggle pricing currency between Indian Rupee (INR) and US Dollar (USD)',
      inrLabel: 'INR (₹)',
      usdLabel: 'USD ($)',
      localBadge: 'Local',
      useLocalCta: 'Use Local',
      autoDetectedHint: 'Auto-detected local currency',
      moreCurrenciesLabel: 'More currencies',
      pricingShowcaseKicker: 'Live Global Currency Pricing · Real Estate & Fleet',
      pricingShowcaseTitle: 'Real Estate Advisory Packages & Premium Vehicle Rentals',
      pricingShowcaseSubtitle:
        'View live pricing in your local currency or switch across INR, USD, AED, GBP, EUR, and other corridor currencies to compare advisory retainers and luxury vehicle rentals.',
      realEstateGroupTitle: 'Real Estate Advisory Packages',
      vehicleRentalGroupTitle: 'Premium Vehicle Rentals & Corporate Fleet',
      packageEstimateLabel: 'Indicative Fee / Tariff',
      rentalRateLabel: 'Rental Tariff',
      bookPackageCta: 'Inquire Package',
      units: {
        monthlyContract: 'per month',
        outrightValue: 'indicative asset value',
        annualLease: 'per year (lease)',
        unitPrice: 'per vehicle',
        transferFee: 'per transfer / SLA',
        exportLot: 'per container / lot',
        airFreightLot: 'per air-cargo dispatch',
        customScope: 'custom multi-division brief',
        advisoryRetainer: 'advisory package',
        dailyRental: 'per day (8h / 80 km)',
        monthlyRental: 'per month (chauffeur lease)',
      },
    },
    voiceNav: {
      buttonLabel: 'Voice',
      startAria: 'Start voice navigation commands (Alt+V)',
      stopAria: 'Stop listening for voice commands',
      listeningTitle: 'Voice Navigation Active',
      listeningPrompt: 'Speak a section name such as "Consultation", "Portfolio", "Divisions", or "Careers".',
      unsupportedNotice: 'Web Speech voice recognition is not supported in this browser. Click any quick destination below:',
      permissionDenied: 'Microphone permission denied. Please allow microphone access or select a destination below:',
      unrecognizedPrefix: 'Heard:',
      navigatingPrefix: 'Navigating to',
      sampleCommandsLabel: 'Supported Voice Commands',
      closeAria: 'Close voice navigation panel',
      commands: {
        consultation: 'Consultation',
        portfolio: 'Portfolio',
        divisions: 'Divisions',
        testimonials: 'Testimonials',
        operations: 'Operations',
        careers: 'Careers',
        darkMode: 'Dark Mode',
      },
    },
    readingProgress: {
      readingLabel: 'Reading',
      sectionOfWord: 'of',
      progressAria: 'Section reading progress',
      minReadSuffix: 'min read',
      minLeftSuffix: 'min left',
      lessThanMinLeft: '< 1 min left',
      compactMinSuffix: 'm read',
      readingTimeAriaPrefix: 'Estimated reading time:',
      sections: {
        leadership: 'Managing Director Letter',
        departmentLeadership: 'Division Leadership',
        teamDirectory: 'Operations Team Directory',
        divisions: 'Business Divisions',
        portfolio: 'Portfolio & Catalog',
        media: 'Operations Media Reels',
        trackRecord: 'Track Record & Case Studies',
        operationsMap: 'Operations Map (Bangalore & Global)',
        testimonials: 'Client Success Stories',
        reviews: 'Verified Client Reviews',
        isoCerts: 'ISO 9001:2015 & Quality Awards',
        exportCerts: 'Export Certifications & Corridor Map',
        brochure: 'Corporate Brochure & Dossier',
        careers: 'Careers in Mahi Group',
        qrAccess: 'Mobile QR Access',
        contact: 'Consultation Desk',
      },
    },
    accessibility: {
      buttonLabel: 'Accessibility',
      openAria: 'Open accessibility display controls (Alt+A)',
      closeAria: 'Close accessibility controls',
      panelTitle: 'Accessibility Controls',
      panelSubtitle: 'Text scale & contrast preferences',
      fontSizeLabel: 'Font Size',
      decreaseAria: 'Decrease font size',
      increaseAria: 'Increase font size',
      scaleLabels: ['100%', '112%', '125%', '138%'],
      highContrastLabel: 'High-Contrast Mode',
      highContrastDesc: 'Maximum contrast inks, crisp borders & focus outlines',
      highContrastOn: 'On',
      highContrastOff: 'Off',
      resetLabel: 'Reset',
      shortcutHint: 'Shortcut: Alt+A',
      statusFontUpdated: 'Font size set to',
      statusContrastEnabled: 'High-contrast mode enabled',
      statusContrastDisabled: 'High-contrast mode disabled',
      statusReset: 'Accessibility settings reset to default',
    },
    quickLinks: {
      triggerLabel: 'Quick Links',
      openAria: 'Open Quick Links section navigator (Alt+Q)',
      closeAria: 'Close Quick Links menu',
      menuTitle: 'Quick Links',
      menuSubtitle: 'One-click section navigation',
      topLabel: 'Top · Overview',
      shortcutHint: 'Alt+Q',
    },
    qrSection: {
      kicker: 'Instant Mobile Handoff',
      heading: 'Scan QR for Brochure & Direct Contact',
      subheading:
        'Point any smartphone camera to open the Mahi Group Corporate Brochure, trigger a PDF download, or jump directly to the consultation desk on mobile.',
      brochureCard: {
        badge: 'Corporate Brochure',
        title: 'Digital Brochure & PDF Dossier',
        description:
          'Toggle between the interactive executive brochure spread and instant PDF download for offline sharing.',
        modeViewLabel: 'Interactive Brochure',
        modePdfLabel: 'Direct PDF Download',
        scanHintView: 'Opens brochure section on mobile',
        scanHintPdf: 'Auto-downloads 2026 PDF dossier',
        qrAria: 'Scannable QR code for the Mahi Group corporate brochure',
        openBrochureBtn: 'Open Brochure',
        downloadPdfBtn: 'Download PDF',
        copyLinkBtn: 'Copy Link',
        copiedLinkBtn: 'Copied',
        downloadQrBtn: 'Save QR SVG',
      },
      contactCard: {
        badge: 'Contact & Desk Access',
        title: 'Mobile Consultation & Contact Card',
        description:
          'Select any Mahi Group division desk to route straight to the pre-selected mobile contact form or save the vCard.',
        deskLabel: 'Select Desk',
        modePageLabel: 'Contact Page URL',
        modeVcardLabel: 'Save Contact (vCard)',
        scanHintPage: 'Opens mobile contact form for selected desk',
        scanHintVcard: 'Saves phone, email & address to phone contacts',
        qrAriaPrefix: 'Scannable QR code for contacting',
        openContactBtn: 'Open Contact Page',
        saveVcfBtn: 'Save .vcf',
        vcfSavedBtn: 'Saved .vcf',
        copyLinkBtn: 'Copy Link',
        copiedLinkBtn: 'Copied',
        downloadQrBtn: 'Save QR SVG',
        desks: {
          'multi-division': 'HQ · All Desks',
          manpower: 'Manpower',
          'real-estate': 'Real Estate',
          'premium-cars': 'Premium Cars',
          exports: 'Exports & Dry Fruits',
        },
      },
    },
  },
  hi: {
    nav: {
      brand: 'माही ग्रुप',
      divisions: 'विभाग',
      catalog: 'कैटलॉग',
      videos: 'वीडियो',
      careers: 'माही ग्रुप में करियर',
      contact: 'संपर्क',
      requestConsultation: 'परामर्श अनुरोध',
      languageLabel: 'भाषा बदलें',
      switchToDark: 'डार्क मोड चालू करें',
      switchToLight: 'लाइट मोड चालू करें',
      themeLightChip: 'लाइट',
      themeDarkChip: 'डार्क',
      scrollTopLabel: 'शीर्ष पर लौटें',
      musicOnLabel: 'शांत संगीत',
      musicOffLabel: 'संगीत',
      musicPlayAria: 'शांत पृष्ठभूमि संगीत चलाएं',
      musicPauseAria: 'पृष्ठभूमि संगीत रोकें',
      musicSettingsAria: 'संगीत वॉल्यूम और मूड',
      musicPanelTitle: 'शांत संगीत वातावरण',
      musicPanelSubtitle: 'सौम्य परिवेशी ध्वनि',
      musicVolumeLabel: 'वॉल्यूम',
      musicMoodSerene: 'गोल्डन होराइज़न',
      musicMoodLounge: 'वेल्वेट लाउंज',
      musicMoodEnglish: 'इंग्लिश एकॉस्टिक',
      musicMoodArabic: 'अरबी ऊद एवं नेय',
      languageChangedMessage: 'इंटरफ़ेस भाषा हिंदी (Hindi) पर सेट की गई',
    },
    search: {
      triggerLabel: 'खोजें',
      placeholder: 'विभाग, कैटलॉग आइटम या नेतृत्व प्रोफ़ाइल खोजें...',
      tabs: {
        all: 'सभी',
        divisions: 'विभाग',
        catalog: 'कैटलॉग आइटम',
        leadership: 'नेतृत्व',
        careers: 'नौकरी पद',
        contacts: 'संपर्क',
      },
      kindLabels: {
        division: 'विभाग',
        catalog: 'कैटलॉग',
        leadership: 'नेतृत्व',
        career: 'नौकरी',
        contact: 'संपर्क',
      },
      openDivisionAction: 'विभाग देखें',
      viewCatalogAction: 'कैटलॉग',
      inspectItemAction: 'विवरण देखें',
      inquireItemAction: 'पूछताछ करें',
      viewProfileAction: 'प्रोफ़ाइल देखें',
      applyNowAction: 'आवेदन करें',
      callAction: 'कॉल करें',
      emailAction: 'ईमेल',
      goToContactAction: 'संपर्क डेस्क',
      emptyTitle: 'कोई संबंधित विभाग, कैटलॉग आइटम या नेतृत्व प्रोफ़ाइल नहीं मिली',
      emptyBody: 'मैनपावर, रियल एस्टेट, मेबैक, आम, मोहम्मद इमरान, चेतन कुमार, शाहिद पाशा या दुबई लिखकर खोजें।',
      clearQuery: 'खोज साफ़ करें',
      shortcutHint: 'Esc',
      resultsFoundSrOnly: 'परिणाम मिले',
    },
    hero: {
      kickerBrand: 'माही ग्रुप · माही एंटरप्राइजेज',
      kickerEntities: 'माही एंटरप्राइजेज · नजमत अल नजोम ट्रेडिंग LLC दुबई',
      headline: 'निर्णायक निष्पादन के लिए निर्मित माही ग्रुप कॉर्पोरेट कैटलॉग।',
      description:
        'माही एंटरप्राइजेज के अंतर्गत संचालित माही ग्रुप औद्योगिक संचालकों, वैश्विक आयातकों, कॉर्पोरेट ग्राहकों और निजी खरीदारों के साथ मिलकर प्रमाणित जनशक्ति, ताज़ा कृषि निर्यात, सत्यापित रियल एस्टेट और इम्पोर्टेड लग्जरी कार सेवाएं प्रदान करता है।',
      primaryCta: 'परामर्श बुक करें',
      secondaryCta: 'विभाग देखें',
      downloadBrochure: 'माही ग्रुप इंडिया ब्रोशर डाउनलोड करें (PDF)',
      kpis: [
        {
          value: '1,850+',
          label: 'सक्रिय कार्यबल तैनात',
          detail: 'अनुबंध पर प्रमाणित तकनीकी, एमईपी और सुविधा कर्मी',
        },
        {
          value: '420,000 sq ft',
          label: 'प्रबंधित संपत्ति पोर्टफोलियो',
          detail: 'वाणिज्यिक फ़्लोर, आवासीय संपत्तियाँ और लॉजिस्टिक्स हब',
        },
        {
          value: '200+',
          label: 'वाहन डिलीवर',
          detail: 'प्रति वर्ष मल्टी-पॉइंट जाँचे गए लग्जरी सेडान और एसयूवी',
        },
        {
          value: '14 Years',
          label: 'बहु-क्षेत्रीय संचालन',
          detail: 'स्टाफिंग, प्रॉपर्टी और ऑटोमोटिव में प्रत्यक्ष निष्पादन',
        },
      ],
    },
    trust: {
      items: {
        'iso-certified': {
          label: 'ISO 9001 प्रमाणित',
          detail: 'ऑडिटेड सुरक्षा एवं वैधानिक अनुपालन',
        },
        'years-experience': {
          label: '14+ वर्षों का अनुभव',
          detail: 'बहु-क्षेत्रीय प्रमुख कार्य ट्रैक रिकॉर्ड',
        },
        'rera-verified': {
          label: 'RERA-सत्यापित टाइटल',
          detail: 'हर संपत्ति पर स्पष्ट कानूनी जांच',
        },
        'auto-qc': {
          label: '180-पॉइंट ऑटो QC',
          detail: 'सत्यापित ओडोमीटर और सर्विस रिकॉर्ड',
        },
        'rapid-sla': {
          label: '48-घंटे तैनाती SLA',
          detail: 'स्टैंडबाय तकनीकी एवं पर्यवेक्षी टीम',
        },
      },
    },
    leadership: {
      kicker: 'प्रबंध निदेशक का संदेश · बेंगलुरु (भारत) एवं नजमत ग्रुप LLC (दुबई, यूएई)',
      headline: 'लिखित जवाबदेही, सत्यापित गुणवत्ता और सीमा-पार विश्वास पर आधारित।',
      paragraphs: [
        'माही ग्रुप और माही एंटरप्राइजेज में हमारा सिद्धांत हमेशा स्पष्ट रहा है: हर ग्राहक कार्य—चाहे वह 180-सदस्यीय इंजीनियरिंग टीम की तैनाती हो, उत्तर बेंगलुरु भूमि पार्सल पर स्पष्ट A-Khata और BIAPPA टाइटल की जांच हो, इम्पोर्टेड लग्जरी वाहन का क्लियरेंस हो या एयर कार्गो से कोल्ड-चेन उत्पाद भेजना हो—प्रत्यक्ष नेतृत्व निगरानी का हकदार है।',
        'बेंगलुरु स्थित हमारे भारत कार्यालय और दुबई में नजमत ग्रुप LLC के मुख्यालय के बीच सहज समन्वय से हम अनावश्यक मध्यस्थों को समाप्त करते हैं। हमारी टीमें ISO 9001:2015 मानकों के अंतर्गत ट्रेड टेस्टिंग, कानूनी जांच, 180-पॉइंट ऑटो डायग्नोस्टिक्स और 4°C–8°C कोल्ड-चेन लॉजिस्टिक्स का संचालन करती हैं।',
        'माही ग्रुप पर आपके विश्वास के लिए धन्यवाद। आपके व्यवसाय के लिए पारदर्शी और समयबद्ध निष्पादन सुनिश्चित करने हेतु मैं और हमारे सभी विभाग प्रमुख सीधे उपलब्ध हैं।',
      ],
      title: 'प्रबंध निदेशक · माही एंटरप्राइजेज एवं माही ग्रुप',
      roleSuffix: 'प्रबंध निदेशक · माही एंटरप्राइजेज',
      connectCta: 'प्रबंध निदेशक से जुड़ें',
      liveChatCta: 'लाइव चैट डेस्क',
      downloadProfileCta: 'प्रोफ़ाइल डाउनलोड करें',
      generatingProfileCta: 'PDF तैयार हो रही है...',
      profileDownloadedLabel: 'प्रोफ़ाइल PDF डाउनलोड हो गई',
    },
    departmentLeadership: {
      kicker: 'विभाग प्रमुख · माही एंटरप्राइजेज',
      headline: 'प्रत्यक्ष निष्पादन का नेतृत्व करने वाले अनुभवी विभाग प्रमुख।',
      subtext:
        'प्रत्येक संचालन विभाग का नेतृत्व एक विशेषज्ञ प्रमुख द्वारा किया जाता है जो तकनीकी गुणवत्ता, वैधानिक अनुपालन और समयबद्ध डिलीवरी के लिए उत्तरदायी है।',
      consultDeskLabel: 'विभाग से संपर्क करें',
      linkedinLabel: 'LinkedIn',
      linkedinPlaceholderTitle: 'LinkedIn प्रोफ़ाइल प्लेसहोल्डर',
      expertiseHeading: 'प्रमुख विशेषज्ञता',
      backgroundHeading: 'पेशेवर पृष्ठभूमि',
      milestonesHeading: 'प्रमुख उपलब्धियाँ',
      languagesLabel: 'भाषाएँ',
      flipHint: 'विस्तृत विवरण के लिए होवर करें',
      flipBackHint: 'मुख्य प्रोफ़ाइल',
      items: {
        'mohammed-noor': {
          name: 'मोहम्मद नूर उल हक',
          role: 'निदेशक · GCC संचालन एवं MEPC अनुबंध',
          department: 'नजमत ग्रुप LLC एवं ग्लोबल एक्सपोर्ट्स',
          location: 'दुबई, यूएई · GCC कॉरिडोर',
          experience: '14+ वर्ष',
          expertiseSummary:
            'दुबई मुख्यालय के अनुबंध, सीमा-पार MEPC परियोजना निष्पादन, एयर-फ्रेट ताजा उत्पाद निर्यात और थोक ड्राई-फ्रूट आयात अनुपालन का नेतृत्व करते हैं।',
          competencies: [
            'GCC MEPC अनुबंध प्रबंधन',
            'कोल्ड-चेन एयर और सी फ्रेट',
            'ड्राई फ्रूट्स आयात अनुपालन',
          ],
          detailedBackground:
            'UAE और भारत के बीच 14+ वर्षों का सीमा-पार वाणिज्यिक संचालन अनुभव। दुबई के देरा स्थित नजमत ग्रुप LLC का नेतृत्व करते हुए जेबेल अली पोर्ट क्लियरेंस, BLR–DXB–LHR एयर-कार्गो और संस्थागत खरीद साझेदारी का संचालन करते हैं।',
          careerMilestones: [
            'UAE में 28+ बहु-वर्षीय MEPC एवं औद्योगिक आपूर्ति अनुबंधों का संचालन',
            '4°C–8°C APEDA से दुबई म्युनिसिपैलिटी कोल्ड-चेन कार्यप्रणाली स्थापित की',
            'पिस्ता, बादाम एवं मेडजूल खजूर के थोक आयात का प्रत्यक्ष नेतृत्व',
          ],
          jurisdictionBadge: 'दुबई म्युनिसिपैलिटी एवं GCC व्यापार शासन',
          languagesSpoken: 'अंग्रेज़ी · अरबी · हिंदी · उर्दू',
        },
        'shahid-pasha': {
          name: 'शाहिद पाशा',
          role: 'प्रमुख · प्रीमियम कारें एवं फ्लीट लॉजिस्टिक्स',
          department: 'माही प्रीमियम ऑटोमोटिव',
          location: 'बेंगलुरु एवं पैन-इंडिया',
          experience: '12+ वर्ष',
          expertiseSummary:
            'CBU लग्जरी कार आयात, भारतीय एग्जीक्यूटिव SUV चयन, 180-पॉइंट मैकेनिकल और पेंट डायग्नोस्टिक्स और एन्क्लोज्ड कैरियर परिवहन का संचालन करते हैं।',
          competencies: [
            'CBU लग्जरी कार आयात',
            '180-पॉइंट वाहन डायग्नोस्टिक्स',
            'एन्क्लोज्ड कैरियर लॉजिस्टिक्स',
          ],
          detailedBackground:
            'लग्जरी ऑटोमोटिव सोर्सिंग, कस्टम्स होमोलोगेशन और कॉर्पोरेट फ्लीट प्रबंधन में 12+ वर्षों का अनुभव। एन्क्लोज्ड हाइड्रॉलिक डिलीवरी से पहले हर वाहन की 180-पॉइंट पेंट, OBD टेलीमेट्री और सर्विस रिकॉर्ड रिपोर्ट की व्यक्तिगत पुष्टि करते हैं।',
          careerMilestones: [
            'शून्य ट्रांजिट क्लेम के साथ प्रति वर्ष 200+ प्रमुख SUV एवं सेडान की डिलीवरी',
            'UAE, UK और यूरोप स्पेक CBU वाहनों का संपूर्ण पोर्ट कस्टम्स क्लियरेंस',
            'पैन-इंडिया RTO ट्रांसफर एवं एयर-फ्रेट वाहन लॉजिस्टिक्स का प्रबंधन',
          ],
          jurisdictionBadge: 'पैन-इंडिया RTO एवं CBU इम्पोर्ट कस्टम्स डेस्क',
          languagesSpoken: 'अंग्रेज़ी · हिंदी · कन्नड़ · उर्दू',
        },
        'chetan-kumar': {
          name: 'चेतन कुमार',
          role: 'प्रमुख · रियल एस्टेट एवं भूमि सलाहकार',
          department: 'बेंगलुरु वाणिज्यिक एवं औद्योगिक भूमि',
          location: 'बेंगलुरु ग्रामीण, भारत',
          experience: '16+ वर्ष',
          expertiseSummary:
            'A-Khata और BIAPPA कानूनी टाइटल जांच, NH-44 और एयरोस्पेस पार्क भूमि अधिग्रहण, KIADB औद्योगिक जोनिंग और जॉइंट वेंचर का मार्गदर्शन करते हैं।',
          competencies: [
            'A-Khata और BIAPPA टाइटल जांच',
            'KIADB एवं STRR कॉरिडोर',
            'जॉइंट वेंचर संरचना',
          ],
          detailedBackground:
            'उत्तर बेंगलुरु ग्रोथ कॉरिडोर में क्लियर-टाइटल भूमि अधिग्रहण, DC रूपांतरण और संस्थागत रियल एस्टेट में 16+ वर्षों का अनुभव। 4,20,000+ वर्ग फुट प्रबंधित संपत्तियों के लिए बहु-दशकीय मदर-डीड ऑडिट का नेतृत्व करते हैं।',
          careerMilestones: [
            '60+ भूमि पार्सल पर 100% स्पष्ट A-Khata, BIAPPA एवं RERA जांच',
            'NH-44 और STRR कॉरिडोर पर लॉजिस्टिक्स हब व औद्योगिक पार्क सलाहकार',
            'जॉइंट-डेवलपमेंट और ग्रेड-A वाणिज्यिक फ़्लोर सौदों की संरचना',
          ],
          jurisdictionBadge: 'BIAPPA · RERA · KIADB नियामक सलाहकार',
          languagesSpoken: 'अंग्रेज़ी · कन्नड़ · हिंदी · तेलुगु',
        },
        'noor-ur-rahaman': {
          name: 'नूर उर रहमान',
          role: 'प्रमुख · औद्योगिक मैनपावर एवं ट्रेड टेस्टिंग',
          department: 'तकनीकी स्टाफिंग एवं अनुपालन',
          location: 'पैन-इंडिया एवं दुबई तैनाती',
          experience: '13+ वर्ष',
          expertiseSummary:
            'प्रैक्टिकल ट्रेड टेस्टिंग, टर्नकी MEP एवं सिविल टीम तैनाती, वैधानिक PF/ESIC पेरोल और ISO 9001:2015 साइट सुरक्षा ऑडिट का प्रबंधन करते हैं।',
          competencies: [
            'ट्रेड-टेस्टेड MEP टीमें',
            'वैधानिक पेरोल एवं ESIC',
            'ISO 9001:2015 साइट सुरक्षा',
          ],
          detailedBackground:
            'इंफ्रास्ट्रक्चर, मैन्युफैक्चरिंग और MEP अनुबंध स्थलों पर बड़े पैमाने पर तकनीकी कार्यबल तैनाती में 13+ वर्षों का अनुभव। ISO 9001:2015 के अंतर्गत प्रैक्टिकल ट्रेड-टेस्ट केंद्र, स्टैंडबाय टीम और 100% PF/ESIC पेरोल का संचालन करते हैं।',
          careerMilestones: [
            '1,850+ प्रमाणित MEP, HVAC, इलेक्ट्रिकल और सिविल विशेषज्ञों की तैनाती',
            'महत्वपूर्ण परियोजनाओं पर 48-घंटे स्टैंडबाय रिप्लेसमेंट SLA का पालन',
            'पैन-इंडिया और GCC साइटों पर शून्य वैधानिक अनुपालन त्रुटि रिकॉर्ड',
          ],
          jurisdictionBadge: 'ISO 9001:2015 · वैधानिक PF / ESIC प्रशासन',
          languagesSpoken: 'अंग्रेज़ी · हिंदी · कन्नड़ · तमिल',
        },
      },
    },
    partnerLogos: {
      kicker: 'विश्वसनीय कॉर्पोरेट साझेदार एवं व्यापार गठबंधन',
      heading: 'औद्योगिक संचालकों, GCC आयातकों और संस्थागत रियल्टी समूहों का विश्वास।',
      hoverPauseHint: 'रोकने के लिए होवर करें',
    },
    teamDirectory: {
      kicker: 'संगठनात्मक संरचना · निदेशक के अतिरिक्त विभाग प्रमुख',
      headline: 'पारदर्शी विभागीय नेतृत्व एवं प्रत्यक्ष संपर्क निर्देशिका।',
      subtext:
        'प्रबंध निदेशक के मार्गदर्शन में कार्यरत हमारे विभाग प्रमुख, बिज़नेस डेवलपमेंट मैनेजर और कानूनी सलाहकार प्रत्येक सेवा का दैनिक निष्पादन संभालते हैं।',
      orgApexLabel: 'कार्यकारी नेतृत्व',
      orgApexName: 'मोहम्मद इमरान',
      orgApexRole: 'प्रबंध निदेशक · माही एंटरप्राइजेज एवं नजमत ग्रुप LLC',
      orgApexLocation: 'बेंगलुरु (भारत) और दुबई (यूएई)',
      orgTierLabel: 'विभाग प्रमुख एवं कार्यात्मक विशेषज्ञ (6)',
      reportsToLabel: 'रिपोर्टिंग:',
      divisionDeskLabel: 'विभाग:',
      directPhoneLabel: 'सीधा फ़ोन',
      directEmailLabel: 'ईमेल',
      whatsappAction: 'WhatsApp',
      liveChatAction: 'लाइव चैट',
      inquireAction: 'विभाग से संपर्क',
      filters: {
        all: 'सभी विभाग (6)',
        manpower: 'मैनपावर',
        'real-estate': 'रियल एस्टेट',
        'premium-cars': 'प्रीमियम कार्स',
        exports: 'निर्यात व कानूनी',
      },
      items: {
        'mohammed-noor': {
          name: 'मोहम्मद नूर उल हक',
          role: 'निदेशक · GCC संचालन एवं MEPC अनुबंध',
          department: 'नजमत ग्रुप LLC एवं ग्लोबल एक्सपोर्ट्स',
          tier: 'क्षेत्रीय निदेशक',
          reportsTo: 'मोहम्मद इमरान, प्रबंध निदेशक',
          location: 'दुबई, यूएई · GCC कॉरिडोर',
          scopeSummary:
            'दुबई मुख्यालय के अनुबंध, MEPC परियोजना निष्पादन, जेबेल अली पोर्ट क्लियरेंस और थोक ड्राई-फ्रूट आयात का संचालन।',
        },
        'noor-ur-rahaman': {
          name: 'नूर उर रहमान',
          role: 'प्रमुख · औद्योगिक मैनपावर एवं ट्रेड टेस्टिंग',
          department: 'तकनीकी स्टाफिंग एवं अनुपालन',
          tier: 'विभाग प्रमुख',
          reportsTo: 'मोहम्मद इमरान, प्रबंध निदेशक',
          location: 'पैन-इंडिया एवं दुबई तैनाती',
          scopeSummary:
            'ट्रेड-टेस्टिंग केंद्र, टर्नकी MEP/सिविल टीम तैनाती, 48-घंटे रिप्लेसमेंट SLA और वैधानिक PF/ESIC अनुपालन का नेतृत्व।',
        },
        'chetan-kumar': {
          name: 'चेतन कुमार',
          role: 'प्रमुख · रियल एस्टेट एवं भूमि सलाहकार',
          department: 'वाणिज्यिक, BIAPPA एवं औद्योगिक भूमि',
          tier: 'विभाग प्रमुख',
          reportsTo: 'मोहम्मद इमरान, प्रबंध निदेशक',
          location: 'बेंगलुरु ग्रामीण, भारत',
          scopeSummary:
            'A-Khata और BIAPPA टाइटल जांच, NH-44 कॉरिडोर भूमि, STRR औद्योगिक क्षेत्र और जॉइंट-वेंचर संरचना का संचालन।',
        },
        'nishath-sultana': {
          name: 'निशात सुल्ताना',
          role: 'बिज़नेस डेवलपमेंट मैनेजर',
          department: 'रियल एस्टेट विस्तार एवं ग्राहक अधिग्रहण',
          tier: 'बिज़नेस डेवलपमेंट',
          reportsTo: 'चेतन कुमार एवं प्रबंध निदेशक',
          location: 'बेंगलुरु, भारत',
          scopeSummary:
            'निवेशक संबंध, वाणिज्यिक भूमि खरीदार सलाह, एयरोस्पेस पार्क प्लॉट परामर्श और कॉर्पोरेट लीज़िंग साझेदारी का प्रबंधन।',
        },
        'shahid-pasha': {
          name: 'शाहिद पाशा',
          role: 'प्रमुख · प्रीमियम कारें एवं फ्लीट लॉजिस्टिक्स',
          department: 'माही प्रीमियम ऑटोमोटिव',
          tier: 'विभाग प्रमुख',
          reportsTo: 'मोहम्मद इमरान, प्रबंध निदेशक',
          location: 'बेंगलुरु एवं पैन-इंडिया',
          scopeSummary:
            'CBU लग्जरी कार आयात, भारतीय एग्जीक्यूटिव फ्लीट, 180-पॉइंट जांच, कस्टम्स क्लियरेंस और एन्क्लोज्ड कैरियर डिलीवरी।',
        },
        'sunil-g': {
          name: 'सुनील जी',
          role: 'निर्यात एवं आयात दस्तावेज़ीकरण व कानूनी सलाहकार',
          department: 'व्यापार अनुपालन, APEDA एवं कस्टम्स डेस्क',
          tier: 'कानूनी एवं दस्तावेज़ीकरण',
          reportsTo: 'मोहम्मद इमरान, प्रबंध निदेशक एवं एक्सपोर्ट्स डेस्क',
          location: 'भारत एवं अंतरराष्ट्रीय व्यापार कॉरिडोर',
          scopeSummary:
            'APEDA RCMC, फाइटोसैनिटरी क्लियरेंस, निर्यात/आयात कस्टम्स अनुबंध, नियामक दस्तावेज़ और कानूनी परामर्श।',
        },
      },
    },
    divisions: {
      kicker: 'संचालन विभाग',
      headline: 'एकीकृत शासन के साथ कार्य करने वाले विशिष्ट विभाग।',
      helper: 'कार्यक्षेत्र, गुणवत्ता मानक और सक्रिय उपलब्धता देखने के लिए एक विभाग चुनें।',
      selectedLabel: 'चयनित',
      inspectLabel: 'देखें',
      requestProposalPrefix: 'अनुरोध:',
      requestProposalSuffix: 'प्रस्ताव',
      items: {
        manpower: {
          name: 'मैनपावर सॉल्यूशंस',
          shortName: 'मैनपावर',
          headline: 'सत्यापित अनुपालन के साथ कुशल तकनीकी टीमों की तैनाती।',
          summary:
            'हम प्रमाणित इंजीनियरों, एमईपी तकनीशियनों, साइट सुपरवाइजरों और सुविधा कर्मियों की भर्ती, ट्रेड-टेस्टिंग और टर्नकी अनुबंधों पर तैनाती करते हैं।',
          guarantee: '100% ट्रेड-टेस्टेड एवं बैकग्राउंड सत्यापित',
          coverage: 'पैन-इंडिया औद्योगिक कॉरिडोर एवं मेट्रो हब',
          actionLabel: 'उपलब्ध टीमें देखें',
          capabilities: [
            'एमईपी, सिविल और औद्योगिक ट्रेड मोबिलाइजेशन',
            'वैधानिक पेरोल, PF/ESIC एवं सुरक्षा अनुपालन',
            'समर्पित साइट सुपरवाइजर और शिफ्ट रोस्टरिंग',
            'प्रमुख भूमिकाओं पर 48-घंटे रिप्लेसमेंट गारंटी',
          ],
        },
        'real-estate': {
          name: 'रियल एस्टेट एडवाइजरी',
          shortName: 'रियल एस्टेट',
          headline: 'बेंगलुरु भूमि पार्सल, वाणिज्यिक संपत्तियां और सत्यापित होल्डिंग्स।',
          summary:
            'बेंगलुरु (भारत) में मुख्यालय के साथ, हम BIAPPA-अनुमोदित एयरपोर्ट कॉरिडोर भूमि, एयरोस्पेस पार्क विला प्लॉट्स, STRR औद्योगिक भूमि और नंदी हिल्स फ़ार्म एस्टेट में विशेषज्ञ हैं।',
          guarantee: 'क्लियर टाइटल, A-Khata एवं RERA-सत्यापित इन्वेंटरी',
          coverage: 'बेंगलुरु, NH-44 कॉरिडोर और ग्रोथ उपनगर',
          actionLabel: 'बेंगलुरु भूमि एवं संपत्तियां देखें',
          capabilities: [
            'उत्तर बेंगलुरु NH-44 एयरपोर्ट कॉरिडोर वाणिज्यिक भूमि',
            'BIAPPA एवं RERA-अनुमोदित आवासीय विला प्लॉट्स',
            'STRR औद्योगिक एवं लॉजिस्टिक्स भूमि पार्सल (बेंगलुरु)',
            'संपूर्ण A-Khata, DC रूपांतरण और टाइटल सत्यापन',
          ],
        },
        'premium-cars': {
          name: 'प्रीमियम कार्स',
          shortName: 'प्रीमियम कार्स',
          headline: 'इम्पोर्टेड एवं भारतीय एग्जीक्यूटिव कारें, कस्टम्स और एन्क्लोज्ड ट्रांसफर।',
          summary:
            'हम CBU इम्पोर्टेड लग्जरी कारों (UAE, UK और यूरोप स्पेक) तथा सत्यापित भारतीय-पंजीकृत एग्जीक्यूटिव SUV, सेडान और कॉर्पोरेट फ्लीट की आपूर्ति एवं पैन-इंडिया RTO ट्रांसफर करते हैं।',
          guarantee: 'बीमित एन्क्लोज्ड ट्रांजिट और स्पष्ट ट्रांसफर दस्तावेज',
          coverage: 'ग्लोबल CBU इम्पोर्ट्स · पैन-इंडिया घरेलू फ्लीट एवं डिलीवरी',
          actionLabel: 'कारें एवं ट्रांसफर देखें',
          capabilities: [
            'CBU इम्पोर्ट कार सोर्सिंग और पोर्ट कस्टम्स क्लियरेंस',
            'सत्यापित भारतीय-स्पेक एग्जीक्यूटिव SUV, MPV और सेडान',
            'एन्क्लोज्ड हाइड्रॉलिक कैरियर ट्रांसपोर्ट और RTO ट्रांसफर',
            '180-पॉइंट मैकेनिकल जांच एवं प्रमाणित सर्विस इतिहास',
          ],
        },
        exports: {
          name: 'ग्लोबल एक्सपोर्ट्स एवं ड्राई फ्रूट्स इम्पोर्ट',
          shortName: 'एक्सपोर्ट और इम्पोर्ट',
          headline: 'ताज़ी सब्जियां, निर्यात-गुणवत्ता वाले फल और इम्पोर्टेड ड्राई फ्रूट्स के वैश्विक आपूर्तिकर्ता।',
          summary:
            'भारत और नजमत ग्रुप LLC (दुबई, यूएई) के माध्यम से हम अल्फांसो आम, अनार, अंगूर, केला और ताज़ी सब्जियों का निर्यात तथा बादाम, पिस्ता, काजू, अखरोट और मेडजूल खजूर का थोक आयात करते हैं।',
          guarantee: '4°C–8°C कोल्ड-चेन और वैश्विक सप्लायर ट्रेसबिलिटी',
          coverage: 'भारत · दुबई (UAE) · GCC और यूरोप फ्रेट कॉरिडोर',
          actionLabel: 'एक्सपोर्ट और ड्राई फ्रूट्स देखें',
          capabilities: [
            'निर्यात-गुणवत्ता फल: आम, अनार, अंगूर और केले',
            'ताज़ी सब्जी निर्यात: टमाटर, प्याज, भिंडी और हरी मिर्च',
            'ड्राई फ्रूट्स आयात: बादाम, पिस्ता, काजू और मेडजूल खजूर',
            'APEDA, फाइटोसैनिटरी, दुबई पोर्ट एवं कस्टम्स क्लियरेंस',
          ],
        },
      },
      roiCalculator: {
        kicker: 'मैनपावर ROI कैलकुलेटर',
        title: 'माही टर्नकी वर्कफोर्स तैनाती के साथ वार्षिक बचत का अनुमान लगाएं।',
        subtitle:
          'पारंपरिक इन-हाउस भर्ती की तुलना में सीधी भर्ती, ट्रेड-टेस्टिंग, पेरोल प्रशासन और एट्रिशन बचत देखने के लिए टीम का आकार और श्रेणी चुनें।',
        headcountLabel: 'कार्यबल संख्या',
        personnelUnit: 'कर्मी',
        tierLabel: 'टीम श्रेणी',
        tiers: {
          facility: {
            label: 'सुविधा एवं लॉजिस्टिक्स',
            note: 'वेयरहाउस, लोडिंग और कैंपस टीमें',
          },
          mep: {
            label: 'MEP एवं तकनीकी',
            note: 'ट्रेड-टेस्टेड HVAC, इलेक्ट्रिकल और प्लंबिंग',
          },
          engineering: {
            label: 'इंजीनियरिंग एवं साइट लीड',
            note: 'सुपरवाइजर, QA और साइट इंजीनियर',
          },
        },
        annualSavingsLabel: 'अनुमानित वार्षिक बचत',
        monthlySavingsLabel: 'मासिक लागत में कमी',
        daysSavedLabel: 'तैनाती समय की बचत',
        daysUnit: 'दिन तेज़',
        turnoverReductionLabel: 'एट्रिशन और रीवर्क में कमी',
        breakdownTitle: 'ठोस लाभ विश्लेषण',
        recruitmentSavingsLabel: 'भर्ती, ट्रेड टेस्टिंग एवं ऑनबोर्डिंग बचत',
        complianceAttritionLabel: 'वैधानिक पेरोल, ESIC और डाउनटाइम सुरक्षा',
        ctaLabel: 'मैनपावर प्रस्ताव प्राप्त करें',
        benchmarkNote:
          'पैन-इंडिया और GCC परियोजनाओं के ISO 9001:2015 क्लाइंट बेंचमार्क पर आधारित अनुमान।',
        industryLabel: 'उद्योग क्षेत्र (Industry)',
        industries: {
          construction: {
            label: 'MEP एवं निर्माण',
            note: 'उच्च सुरक्षा व ट्रेड-टेस्टिंग मानक',
          },
          manufacturing: {
            label: 'विनिर्माण एवं CNC',
            note: '3-शिफ्ट उत्पादन डाउनटाइम संवेदनशीलता',
          },
          logistics: {
            label: '3PL एवं वेयरहाउसिंग',
            note: 'फोर्कलिफ्ट और मौसमी मांग लचीलापन',
          },
          facility: {
            label: 'कॉर्पोरेट सुविधाएं',
            note: 'कैंपस सुरक्षा व MEP रखरखाव',
          },
        },
        attritionLabel: 'इन-हाउस वार्षिक एट्रिशन दर',
        retentionLabel: 'लक्ष्य प्रतिधारण दर (Retention)',
        horizonLabel: 'अनुमान अवधि',
        monthsUnit: 'महीने',
        netRoiLabel: 'अनुमानित ROI दक्षता',
        chartTabCumulative: 'संचयी ROI वक्र',
        chartTabBreakdown: 'लागत स्तंभ तुलना',
        chartCumulativeTitle: 'चयनित अवधि में संचयी लागत और शुद्ध ROI बचत',
        chartBreakdownTitle: 'वार्षिक भर्ती एवं संचालन लागत स्तंभ',
        seriesConventional: 'पारंपरिक इन-हाउस लागत',
        seriesMahiTurnkey: 'माही टर्नकी लागत',
        seriesNetSavings: 'संचयी शुद्ध बचत',
        pillarSourcing: 'सोर्सिंग व टेस्टिंग',
        pillarAttrition: 'एट्रिशन पुनः भर्ती',
        pillarCompliance: 'PF/ESIC अनुपालन',
        pillarDowntime: 'रिक्ति डाउनटाइम',
        projectionModelLabel: 'प्रोजेक्शन मॉडल',
        projectionModels: {
          aggressive: {
            label: 'आक्रामक भर्ती',
            note: 'तेज़ तैनाती व अधिकतम सोर्सिंग बचत',
          },
          conservative: {
            label: 'रूढ़िवादी प्रतिधारण',
            note: 'चरणबद्ध स्थिरता व अनुपालन बफर',
          },
        },
        tooltips: {
          whatIf: {
            title: 'व्हाट-इफ मार्केट परिदृश्य',
            body: 'आशावादी, बेसलाइन और स्ट्रेस-टेस्ट के बीच बदलने से एट्रिशन जोखिम, लक्ष्य प्रतिधारण दर, एजेंसी शुल्क और रिक्ति डाउनटाइम गुणक स्वतः समायोजित हो जाते हैं।',
          },
          projectionModel: {
            title: 'प्रोजेक्शन मॉडल भार',
            body: 'आक्रामक भर्ती शुरुआती सोर्सिंग और मोबिलाइजेशन बचत (+24%) को तेज़ करती है, जबकि रूढ़िवादी प्रतिधारण दीर्घकालिक स्थिरता और वैधानिक PF/ESIC बफर को प्राथमिकता देता है।',
          },
          industry: {
            title: 'उद्योग डाउनटाइम व जोखिम गुणक',
            body: 'प्रत्येक क्षेत्र अपने ट्रेड-टेस्टिंग मानकों, शिफ्ट रिक्ति नुकसान और अनुपालन जोखिम के अनुसार बचत गुणक लागू करता है।',
          },
          headcount: {
            title: 'मोबिलाइजेशन स्केल व लागत विभाजन',
            body: 'बड़ी टीमों पर ट्रेड-टेस्टिंग और ऑनबोर्डिंग मोबिलाइजेशन लागत प्रति कर्मी कम हो जाती है और एजेंसी शुल्क की सीधी बचत बढ़ती है।',
          },
          attrition: {
            title: 'इन-हाउस एट्रिशन प्रभाव',
            body: 'उच्च एट्रिशन से पारंपरिक भर्ती में बार-बार हायरिंग, प्रशिक्षण और शिफ्ट रिक्ति की लागत बढ़ती है।',
          },
          retention: {
            title: 'लक्ष्य कार्यबल प्रतिधारण (Retention) प्रभाव',
            body: 'प्रतिधारण प्रतिशत बढ़ाने से बार-बार पुनः भर्ती, ऑनबोर्डिंग लागत और डाउनटाइम कम होता है—जिससे मासिक शुद्ध ROI और संचयी बचत सीधे बढ़ती है।',
          },
          horizon: {
            title: 'संचयी अनुमान अवधि',
            body: '12M–24M की लंबी अवधि शुरुआती मोबिलाइजेशन अंतर के बाद संचयी शुद्ध बचत के वास्तविक विस्तार को दर्शाती है।',
          },
          tier: {
            title: 'मोबिलाइजेशन लागत व कौशल श्रेणी',
            body: 'विशेषज्ञ MEP और इंजीनियरिंग श्रेणियों में पारंपरिक भर्ती व मोबिलाइजेशन लागत अधिक होती है, जिससे प्रति कर्मी कुल बचत और तैनाती गति बढ़ती है।',
          },
        },
        whatIfLabel: 'व्हाट-इफ मार्केट परिदृश्य',
        whatIfScenarios: {
          optimistic: {
            label: 'आशावादी',
            note: 'उच्च प्रतिधारण व सुगम तैनाती',
          },
          baseline: {
            label: 'बेसलाइन',
            note: 'मानक बाज़ार परिस्थिति',
          },
          'stress-test': {
            label: 'स्ट्रेस-टेस्ट',
            note: 'कठिन श्रम बाज़ार व उच्च टर्नओवर',
          },
        },
        downloadReportLabel: 'रिपोर्ट डाउनलोड करें',
        downloadPdfOption: 'कार्यकारी PDF रिपोर्ट (.pdf)',
        downloadCsvOption: 'सिमुलेशन डेटा (.csv)',
        downloadJsonOption: 'संरचित डेटा (.json)',
        reportDownloadedLabel: 'रिपोर्ट डाउनलोड हो गई',
        resetSimulationLabel: 'सिमुलेशन रीसेट करें',
        resetConfirmedLabel: 'डिफ़ॉल्ट पर रीसेट',
        retainedValueTitle: '5-वर्षीय संचित निवेश मूल्य (Retained Value)',
        retainedValueSubtitle: '5 वर्षों में संचयी निवेश प्रतिधारण प्रक्षेपवक्र',
        retainedValueYear5Label: 'वर्ष 5 संचित मूल्य',
        retainedValueYearPrefix: 'वर्ष',
        retainedValueCrossHint: 'चयनित मॉडल बनाम वैकल्पिक रणनीति (डैश रेखा)',
      },
      segmentFilter: {
        menuLabel: 'सेवा श्रेणी फ़िल्टर',
        all: 'सभी सेवाएं',
        commercial: 'वाणिज्यिक (Commercial)',
        residential: 'आवासीय (Residential)',
        commercialLabel: 'वाणिज्यिक',
        residentialLabel: 'आवासीय',
        showingPrefix: 'दिखा रहे हैं',
        offeringsSuffix: 'सेवा पेशकशें',
        sectionTitle: 'वाणिज्यिक एवं आवासीय सेवा पेशकशें',
        focusActiveDivision: 'केवल चयनित विभाग',
        allDivisionsScope: 'सभी विभाग',
        inspectDivision: 'विभाग खोलें',
        requestProposal: 'प्रस्ताव मांगें',
      },
    },
    catalog: {
      kicker: 'माही ग्रुप आधिकारिक कैटलॉग · माही एंटरप्राइजेज',
      headline: 'सभी संचालन विभागों में माही ग्रुप कैटलॉग।',
      filters: {
        all: 'सभी विभाग',
        manpower: 'मैनपावर',
        'real-estate': 'रियल एस्टेट',
        'premium-cars': 'प्रीमियम कार्स',
        exports: 'एक्सपोर्ट और इम्पोर्ट',
      },
      searchPlaceholder: 'कैटलॉग में खोजें...',
      printCatalog: 'कैटलॉग प्रिंट करें',
      showingPrefix: 'दिखा रहे हैं',
      ofWord: 'में से',
      listingsWord: 'माही ग्रुप कैटलॉग सूची',
      clearSearch: 'खोज साफ़ करें',
      noResultsTitle: 'कोई मिलान सूची नहीं मिली',
      noResultsBody:
        'अपना विभाग फ़िल्टर या खोज शब्द बदलें, या हमारे एडवाइजरी डेस्क को कस्टम आवश्यकता भेजें।',
      resetFilters: 'फ़िल्टर रीसेट करें',
      scopeLocation: 'कार्यक्षेत्र / स्थान',
      commercialBasis: 'वाणिज्यिक आधार',
      inspectSpecs: 'विवरण जांचें',
      quickQuote: 'त्वरित कोटेशन',
      qrButton: 'मोबाइल QR',
      portfolioMarqueeKicker: 'लाइव मूविंग पोर्टफोलियो और कैटलॉग',
      portfolioMarqueeHint: 'रुकने और जांचने के लिए किसी भी कार्ड पर होवर करें',
      qrModal: {
        kicker: 'मोबाइल क्विक-स्कैन कैटलॉग कार्ड',
        scanHint: 'अपने मोबाइल पर इस आइटम के पूरे विवरण और कोटेशन डेस्क को खोलने के लिए किसी भी फोन कैमरे से स्कैन करें।',
        mobileUrlLabel: 'सीधा मोबाइल सूची लिंक',
        copyLink: 'लिंक कॉपी करें',
        linkCopied: 'लिंक कॉपी हुआ',
        downloadSvg: 'QR डाउनलोड करें',
        quickQuoteCta: 'त्वरित कोटेशन',
        closeAria: 'कैटलॉग QR कोड बंद करें',
      },
      close: 'बंद करें',
      backToCatalog: 'कैटलॉग पर वापस जाएं',
      verifiedSpecs: 'सत्यापित विनिर्देश',
      auditHighlights: 'ऑडिट और डिलीवरी मुख्य बिंदु',
      lightbox: {
        openGalleryLabel: 'ज़ूम करने योग्य गैलरी खोलें',
        viewFullscreen: 'फुलस्क्रीन गैलरी',
        zoomIn: 'ज़ूम इन',
        zoomOut: 'ज़ूम आउट',
        resetZoom: 'ज़ूम रीसेट करें',
        previousItem: 'पिछली छवि',
        nextItem: 'अगली छवि',
        closeGallery: 'गैलरी बंद करें',
        panHint: 'ज़ूम करने के लिए क्लिक करें या +/- दबाएं · ज़ूम के बाद ड्रैग करें',
      },
      compare: {
        addButton: 'तुलना करें',
        addedButton: 'चयनित',
        removeAria: 'तुलना सूची से हटाएं',
        limitReached: 'अधिकतम 4 आइटम की तुलना की जा सकती है',
        trayTitle: 'कैटलॉग तुलना',
        selectMoreHint: 'साथ-साथ तुलना के लिए 2 या अधिक कैटलॉग आइटम चुनें',
        compareNowCta: 'साथ-साथ तुलना देखें',
        compareSelectedCta: 'चयनित की तुलना करें',
        selectedCountLabel: 'चयनित',
        clearAll: 'साफ़ करें',
        modalTitle: 'साथ-साथ तुलना',
        modalSubtitle:
          'चयनित कैटलॉग आइटम के सत्यापित विनिर्देश, लाइव मूल्य, उपलब्धता और मुख्य विशेषताओं की तुलना करें।',
        highlightDiffs: 'केवल अंतर दिखाएं',
        sectionPricing: 'मूल्य और वाणिज्यिक शर्तें',
        sectionSpecs: 'सत्यापित विनिर्देश',
        noDifferencesNote: 'चयनित आइटम के सभी साझा विनिर्देश समान हैं।',
        rowAsset: 'कैटलॉग आइटम',
        rowEstimate: 'मूल्य / अनुमानित दर',
        rowRental: 'किराया / लीज़ दर',
        rowBasis: 'वाणिज्यिक आधार',
        rowLocation: 'स्थान / कार्यक्षेत्र',
        rowAvailability: 'उपलब्धता',
        rowHighlights: 'प्रमुख विशेषताएँ और बिंदु',
        rowActions: 'कार्रवाई',
        emptySlotLabel: 'आइटम चुनें',
      },
      view3d: {
        photoView: 'स्टूडियो फ़ोटो',
        interactive3dView: '3D · 360° व्यू',
        interactiveHint: '360° घुमाने के लिए ड्रैग करें · ज़ूम के लिए स्क्रॉल करें',
        spinOn: '360° स्पिन',
        spinPaused: 'रुका हुआ',
        presetHero: '3/4 हीरो',
        presetProfile: 'साइड व्यू',
        presetTop: 'टॉप व्यू',
        presetReset: 'रीसेट',
        hideControls: 'कंट्रोल छिपाएं',
        showControls: 'कंट्रोल दिखाएं',
        finishObsidian: 'ऑब्सिडियन',
        finishPearl: 'पर्ल व्हाइट',
        finishChampagne: 'शैम्पेन',
        finishGraphite: 'ग्रेफाइट',
        lightingDay: 'डेलाइट',
        lightingTwilight: 'ट्वाइलाइट',
        fallbackNotice: 'इंटरैक्टिव 360° टर्नटेबल पूर्वावलोकन',
      },
      wishlist: {
        railLabel: 'विशलिस्ट',
        openButton: 'सहेजी विशलिस्ट',
        saveAria: 'विशलिस्ट में सहेजें',
        removeAria: 'विशलिस्ट से हटाएं',
        saveButton: 'सहेजें',
        savedButton: 'सहेजा गया',
        sidebarTitle: 'सहेजी गई विशलिस्ट',
        sidebarSubtitle: 'आपकी पसंद इस ब्राउज़र में सुरक्षित रहती है।',
        savedCountSingular: 'सहेजा आइटम',
        savedCountPlural: 'सहेजे आइटम',
        localSavedNote: 'इस डिवाइस पर सहेजा गया',
        allFilter: 'सभी',
        pinAria: 'साइडबार खुला पिन करें',
        unpinAria: 'साइडबार अनपिन करें',
        pinLabel: 'पिन करें',
        pinnedLabel: 'पिन किया गया',
        closeAria: 'विशलिस्ट साइडबार बंद करें',
        emptyTitle: 'आपकी विशलिस्ट खाली है',
        emptyBody:
          'अपनी शॉर्टलिस्ट बनाने के लिए कैटलॉग में किसी भी वाहन, प्रॉपर्टी, जनशक्ति टीम या निर्यात लॉट पर हार्ट आइकन दबाएं।',
        browseCatalogCta: 'कैटलॉग देखें',
        inspectCta: 'विवरण',
        quoteCta: 'त्वरित कोट',
        copySummaryCta: 'सूची कॉपी करें',
        copiedSummaryLabel: 'सूची कॉपी हुई',
        exportPdfCta: 'विशलिस्ट PDF डाउनलोड करें',
        exportingPdfLabel: 'PDF बन रहा है...',
        exportedPdfLabel: 'PDF डाउनलोड हुआ',
        clearAll: 'सभी हटाएं',
        confirmClear: 'हटाने की पुष्टि',
        cancelClear: 'रद्द करें',
        estimatedTotalLabel: 'कुल अनुमानित मूल्य सीमा',
      },
      sort: {
        label: 'क्रमबद्ध करें',
        ariaLabel: 'कैटलॉग सूची क्रमबद्ध करें',
        featured: 'फ़ीचर्ड क्रम',
        priceAsc: 'मूल्य: कम से अधिक',
        priceDesc: 'मूल्य: अधिक से कम',
        availability: 'उपलब्धता: तुरंत तैयार पहले',
        titleAsc: 'नाम: A से Z',
      },
    },
    media: {
      kicker: 'माही ग्रुप वीडियो गैलरी',
      headline: 'कारें, निर्यात और जनशक्ति संचालन की झलक।',
      allVideos: 'सभी वीडियो',
      flightKicker: 'एयर कार्गो एवं फ्लाइट ट्रांसपोर्टेशन',
      flightHeadline: 'अंतरराष्ट्रीय कार्गो फ्रेटर, वाहन एयर-फ्रेट और कोल्ड-चेन उड़ानें।',
      flightDescription:
        'ताज़ा निर्यात और एक्सप्रेस कार आयात के लिए बेंगलुरु (BLR), मुंबई और दुबई (DXB) को जोड़ने वाली वाइड-बॉडी ULD और चार्टर फ्लाइट सेवाएं।',
      playReel: 'रील चलाएं',
      pauseReel: 'रील रोकें',
    },
    trackRecord: {
      kicker: 'प्रदर्शित परिणाम',
      headline: 'स्टाफिंग, प्रॉपर्टी और फ्लीट डिलीवरी में मापनीय निष्पादन।',
      subtext:
        'प्रत्येक विभाग लिखित समय-सीमा, सत्यापित कानूनी स्वामित्व और दस्तावेजी जांच मानकों के प्रति उत्तरदायी है।',
      stats: {
        'years-legacy': {
          suffix: '+ वर्ष',
          label: 'समूह का संयुक्त अनुभव',
          detail: 'भारत एवं दुबई (UAE) कॉरिडोर में नेतृत्व निष्पादन',
        },
        'total-projects': {
          suffix: '+',
          label: 'कुल पूर्ण परियोजनाएं',
          detail: 'पूर्ण जनशक्ति तैनाती, भूमि सौदे, फ्लीट और निर्यात अनुबंध',
        },
        'active-workforce': {
          suffix: '+',
          label: 'तैनात विशेषज्ञ',
          detail: 'ट्रेड-टेस्टेड एमईपी इंजीनियर, सुविधा कर्मी और लॉजिस्टिक्स ऑपरेटर',
        },
        'land-property-area': {
          suffix: ' sq ft',
          label: 'प्रबंधित संपत्ति और भूमि',
          detail: 'उत्तर बेंगलुरु भूमि पार्सल, ग्रेड-A कॉर्पोरेट फ़्लोर और वेयरहाउस',
        },
      },
      challenge: 'चुनौती:',
      execution: 'निष्पादन:',
      result: 'परिणाम:',
      ongoingProgress: {
        kicker: 'चालू परियोजना प्रगति · लाइव माइलस्टोन',
        heading: 'रियल एस्टेट और मैनपावर मोबिलाइजेशन प्रगति',
        completedWord: 'पूर्ण',
        items: [
          {
            id: 'mp-mep-crew',
            category: 'मैनपावर मोबिलाइजेशन',
            percentage: 88,
            title: 'उत्तर बेंगलुरु एयरोस्पेस MEP टीम तैनाती',
            metricSummary: '158 / 180 प्रमाणित HVAC एवं इलेक्ट्रिकल विशेषज्ञ तैनात',
            stageLabel: 'चरण 3 ट्रेड इंडक्शन',
            tone: 'emerald',
          },
          {
            id: 're-nh44-audit',
            category: 'रियल एस्टेट एडवाइजरी',
            percentage: 92,
            title: 'NH-44 वाणिज्यिक कॉरिडोर A-Khata ऑडिट',
            metricSummary: '46 / 50 एकड़ BIAPPA और मदर-डीड जांच पूर्ण',
            stageLabel: 'अंतिम पंजीकरण चरण',
            tone: 'gold',
          },
          {
            id: 'mp-gcc-mepc',
            category: 'मैनपावर मोबिलाइजेशन',
            percentage: 76,
            title: 'दुबई MEPC एवं सुविधा स्टाफ तैनाती',
            metricSummary: '114 / 150 ट्रेड-टेस्टेड तकनीशियन वीज़ा व सुरक्षा स्वीकृत',
            stageLabel: 'सक्रिय तैनाती चरण',
            tone: 'emerald',
          },
          {
            id: 're-strr-park',
            category: 'रियल एस्टेट एडवाइजरी',
            percentage: 84,
            title: 'STRR लॉजिस्टिक्स पार्क भूमि एवं DC रूपांतरण',
            metricSummary: '2,10,000 / 2,50,000 वर्ग फुट औद्योगिक जोनिंग स्वीकृत',
            stageLabel: 'हैंडओवर तैयारी',
            tone: 'gold',
          },
        ],
      },
    },
    clientTestimonials: {
      kicker: 'माही ग्रुप · ग्राहक सफलता गाथाएं',
      headline: 'वैश्विक व्यापार, मैनपावर, फ्लीट और प्रॉपर्टी में प्रमाणित परिणाम',
      subtext:
        'हमारे एंटरप्राइज़ साझेदार साझा करते हैं कि कैसे माही ग्रुप के प्रत्येक विभाग ने भारत, दुबई और अंतरराष्ट्रीय कॉरिडोर में परिचालन चुनौतियों को मापनीय व्यावसायिक सफलता में बदला।',
      aggregateLabel: '5.0 औसत पार्टनर रेटिंग · 8 प्रमुख केस परिणाम',
      allDivisionsLabel: 'सभी विभाग',
      filterAria: 'विभाग के अनुसार ग्राहक सफलता गाथाएं फ़िल्टर करें',
      verifiedOutcomeLabel: 'सत्यापित ग्राहक परिणाम',
      impactLabel: 'मापनीय प्रभाव',
      timelineLabel: 'डिलीवरी समय-सीमा',
      consultCtaPrefix: 'परामर्श लें:',
      ofWord: 'में से',
      prevAria: 'पिछली ग्राहक सफलता गाथा',
      nextAria: 'अगली ग्राहक सफलता गाथा',
      playAria: 'स्टोरी कैरोसेल ऑटो-प्ले शुरू करें',
      pauseAria: 'स्टोरी कैरोसेल ऑटो-प्ले रोकें',
      autoAdvanceLabel: 'स्वतः आगे बढ़ रहा है',
      pausedLabel: 'रोका गया',
      storySelectAriaPrefix: 'ग्राहक गाथा चुनें',
      stories: [
        {
          id: 'story-exports-london',
          division: 'exports',
          divisionLabel: 'निर्यात एवं आयात',
          rating: 5,
          headline: 'लंदन हीथ्रो और स्पिटलफील्ड्स के लिए ताज़ा भारतीय उपज का साप्ताहिक एयर कार्गो',
          quote:
            'मोहम्मद इमरान की एक्सपोर्ट्स टीम ने हमारी लंदन ट्रॉपिकल प्रोड्यूस सप्लाई को पूरी तरह भरोसेमंद बना दिया। प्री-कूल्ड भिंडी, G4 हरी मिर्च, करी पत्ता और अल्फांसो आम APEDA फाइटोसैनिटरी दस्तावेज़ और UK IPAFFS प्री-क्लियरेंस के साथ 5°C पर न्यू स्पिटलफील्ड्स पहुँचते हैं।',
          impactMetric: '99.6% फ्रेश अराइवल · साप्ताहिक हीथ्रो ULD प्रोग्राम',
          timeframe: '14-घंटे एयर ट्रांज़िट · बहु-वर्षीय UK सप्लाई',
          clientName: 'ओलिवर बेनेट',
          clientRole: 'प्रमुख, एग्ज़ॉटिक व ट्रॉपिकल प्रोक्योरमेंट',
          organization: 'थेम्स फ्रेश प्रोड्यूस इम्पोर्टर्स लि.',
          location: 'लंदन, यूके',
          verifiedDate: 'नवंबर 2026',
        },
        {
          id: 'story-exports-dubai',
          division: 'exports',
          divisionLabel: 'निर्यात एवं आयात',
          rating: 5,
          headline: 'अल अवीर मार्केट के लिए सीधा BLR–DXB कोल्ड-चेन व जेबेल अली रीफर कंसोलिडेशन',
          quote:
            'कर्नाटक में पैकिंग से लेकर दुबई के देरा स्थित नजमत ग्रुप LLC के समन्वय तक मोहम्मद इमरान की सीधी निगरानी ने हमारी सप्लाई चेन की हर अड़चन हटा दी। दैनिक एयर पैलेट्स और 40ft रीफर बिना किसी देरी के दुबई म्युनिसिपैलिटी क्लियर करते हैं।',
          impactMetric: '0 कस्टम होल्ड · 4°C–6°C सत्यापित टेलीमेट्री',
          timeframe: 'साल-भर चलने वाला BLR–DXB कॉरिडोर',
          clientName: 'खालिद अल सुवैदी',
          clientRole: 'प्रोक्योरमेंट निदेशक',
          organization: 'अमीरात अल अवीर फ्रेश ट्रेडिंग LLC',
          location: 'दुबई, यूएई',
          verifiedDate: 'नवंबर 2026',
        },
        {
          id: 'story-exports-1',
          division: 'exports',
          divisionLabel: 'निर्यात एवं आयात',
          rating: 5,
          headline: 'दुबई भेजे गए 140 वार्षिक रीफर कंटेनरों में शून्य कोल्ड-चेन क्षति',
          quote:
            'माही एंटरप्राइजेज के साथ जुड़ने से पहले, हमारी GCC सुपरमार्केट श्रृंखला को अल अवीर में अनियमित ग्रेडिंग और कस्टम क्लियरेंस की देरी झेलनी पड़ती थी। माही ने फार्म-गेट प्री-कूलिंग, फाइटोसैनिटरी ऑडिट और बेंगलुरु से समयबद्ध रीफर शेड्यूलिंग लागू की—जिससे रिजेक्शन लगभग शून्य हो गए और वॉल्यूम दोगुना हो गया।',
          impactMetric: '99.4% फ्रेश अराइवल · 140 रीफर कंटेनर / वर्ष',
          timeframe: '12 माह · निरंतर वार्षिक अनुबंध',
          clientName: 'राशिद अल-मंसूर',
          clientRole: 'निदेशक, फ्रेश प्रोड्यूस प्रोक्योरमेंट',
          organization: 'क्रिसेंट गल्फ हाइपरमार्केट्स LLC',
          location: 'दुबई, यूएई',
          verifiedDate: 'मार्च 2026',
        },
        {
          id: 'story-manpower-1',
          division: 'manpower',
          divisionLabel: 'मैनपावर सप्लाई',
          rating: 5,
          headline: '21 दिनों के भीतर 180 ट्रेड-टेस्टेड MEP तकनीशियनों की तैनाती',
          quote:
            'जब हमारे ऑटोमेटेड इंडस्ट्रियल पार्क विस्तार का समय आगे बढ़ा, तो क्षेत्रीय एजेंसियों ने तीन महीने की प्रतीक्षा बताई। माही मैनपावर ने बिना किसी शिफ्ट देरी के 180 प्रमाणित इलेक्ट्रीशियन, वेल्डर और HVAC तकनीशियनों का स्किल टेस्ट, मेडिकल और वैधानिक पेरोल ऑनबोर्डिंग पूरा किया।',
          impactMetric: '180 प्रमाणित तकनीशियन · 98.6% 12-माह प्रतिधारण',
          timeframe: '21-दिवसीय तैनाती · बहु-वर्षीय SLA',
          clientName: 'विक्रमादित्य कुलकर्णी',
          clientRole: 'वीपी, प्लांट ऑपरेशंस',
          organization: 'डेक्कन प्रिसिजन मोबिलिटी सिस्टम्स',
          location: 'बेंगलुरु, भारत',
          verifiedDate: 'फ़रवरी 2026',
        },
        {
          id: 'story-real-estate-1',
          division: 'real-estate',
          divisionLabel: 'रियल एस्टेट एडवाइजरी',
          rating: 5,
          headline: 'समय पर डिलीवर किया गया 1,24,000 वर्ग फुट का टाइटल-सत्यापित ग्रेड-A लॉजिस्टिक्स हब',
          quote:
            'उत्तरी बेंगलुरु हाईवे कॉरिडोर में औद्योगिक भूमि अधिग्रहण अक्सर जटिल टाइटल जांच और ज़ोनिंग अनुमोदनों में अटक जाता है। माही रियल एस्टेट ने 30-वर्षीय भार-मुक्त ऑडिट, RERA समन्वय और संस्थागत लीज़ संरचना पूरी की जिससे हमारा हब तय समय से छह सप्ताह पहले शुरू हो गया।',
          impactMetric: '1,24,000 वर्ग फुट चालू · 100% RERA एवं फायर NOC',
          timeframe: '14 सप्ताह एंड-टू-एंड एडवाइजरी',
          clientName: 'अनन्या देशमुख',
          clientRole: 'प्रमुख, इंफ्रास्ट्रक्चर एवं विस्तार',
          organization: 'मेरिडियन कोल्ड लॉजिस्टिक्स प्रा. लि.',
          location: 'उत्तरी बेंगलुरु कॉरिडोर, भारत',
          verifiedDate: 'जनवरी 2026',
        },
        {
          id: 'story-premium-cars-1',
          division: 'premium-cars',
          divisionLabel: 'प्रीमियम कारें',
          rating: 5,
          headline: '48 घंटों में 14 निरीक्षण-प्रमाणित लक्ज़री एग्जीक्यूटिव फ्लीट वाहनों की तैनाती',
          quote:
            'बेंगलुरु और दुबई में आए बोर्ड निदेशकों और प्रतिनिधिमंडलों के लिए सत्यापित सर्विस रिकॉर्ड वाले लग्जरी सेडान और SUV बेड़े की आवश्यकता थी। माही प्रीमियम कार्स ने 48 घंटे के भीतर प्रशिक्षित ड्राइवरों और पूर्ण बीमा ट्रांसफर के साथ 14 वाहन उपलब्ध कराए।',
          impactMetric: '14 एग्जीक्यूटिव फ्लीट वाहन · 100% ऑन-टाइम प्रोटोकॉल',
          timeframe: '48-घंटे त्वरित डिस्पैच · अनुबंधित बेड़ा',
          clientName: 'कार्तिक सुब्रमण्यम',
          clientRole: 'मुख्य प्रशासनिक अधिकारी',
          organization: 'वैनगार्ड सॉवरेन एडवाइजरी पार्टनर्स',
          location: 'बेंगलुरु और दुबई',
          verifiedDate: 'फ़रवरी 2026',
        },
        {
          id: 'story-exports-2',
          division: 'exports',
          divisionLabel: 'निर्यात एवं आयात',
          rating: 5,
          headline: 'दोहा और जेद्दा में उसी दिन एयर-फ्रेट अल्फांसो आम व मसालों की क्लियरेंस',
          quote:
            'यदि निर्यात दस्तावेज़ में देरी हो तो प्रीमियम मौसमी उत्पादों की शेल्फ वैल्यू घटती है। माही ग्रुप ने कर्नाटक के बागानों से सीधे दोहा और जेद्दा के हमारे होलसेल टर्मिनलों तक APEDA ट्रेसेबिलिटी, लैब प्रमाणन और तापमान-नियंत्रित एयर कार्गो का संचालन किया।',
          impactMetric: '+62% रिटेल मार्जिन वृद्धि · 18-घंटे फार्म-टू-शेल्फ ट्रांजिट',
          timeframe: 'पीक एक्सपोर्ट सीज़न · 2025–2026',
          clientName: 'फैसल अल-हरबी',
          clientRole: 'मैनेजिंग पार्टनर, फूड इम्पोर्ट्स',
          organization: 'अल-बहर फाइन प्रोड्यूस ट्रेडिंग कं.',
          location: 'जेद्दा, सऊदी अरब',
          verifiedDate: 'मार्च 2026',
        },
        {
          id: 'story-manpower-2',
          division: 'manpower',
          divisionLabel: 'मैनपावर सप्लाई',
          rating: 5,
          headline: '3 अस्पताल परिसरों में शून्य-दुर्घटना फैसिलिटी मेंटेनेंस टीम',
          quote:
            'हेल्थकेयर इंफ्रास्ट्रक्चर के लिए अनुशासित शिफ्ट कवरेज, पृष्ठभूमि-सत्यापित स्टाफ और सख्त अनुपालन ऑडिट अनिवार्य है। दो वर्षों की साझेदारी में माही मैनपावर ने शून्य सुरक्षा घटनाओं के साथ हमारी बायोमेडिकल यूटिलिटी टीमों में 100% शिफ्ट निरंतरता बनाए रखी है।',
          impactMetric: '100% शिफ्ट निरंतरता · 24 माह में 0 सुरक्षा घटनाएं',
          timeframe: '24 माह · निरंतर एंटरप्राइज़ अनुबंध',
          clientName: 'डॉ. मीरा राघवन',
          clientRole: 'निदेशक, हॉस्पिटल इंफ्रास्ट्रक्चर',
          organization: 'सूर्या मल्टीस्पेशलिटी हेल्थ नेटवर्क',
          location: 'बेंगलुरु, भारत',
          verifiedDate: 'जनवरी 2026',
        },
      ],
    },
    reviews: {
      kicker: 'www.mahi-group.com · सत्यापित ग्राहक समीक्षाएं',
      headline: 'सभी सेवाओं में 24 फाइव-स्टार ग्राहक समीक्षाएं',
      subtext:
        'वैश्विक सब्जी व फल आयातकों, कॉर्पोरेट वाहन खरीदारों, औद्योगिक प्लांट प्रमुखों और वाणिज्यिक रियल एस्टेट ग्राहकों की सत्यापित 5.0-रेटेड प्रतिक्रिया।',
      verifiedBadge: 'सत्यापित 5-स्टार समीक्षाएं',
      allServices: 'सभी सेवाएं',
      showingPrefix: 'दिखा रहे हैं',
      ofWord: 'में से',
      fiveStarWord: 'फाइव-स्टार समीक्षाएं',
      showFeatured: 'प्रमुख 6 समीक्षाएं दिखाएं',
      viewAll: 'सभी देखें',
      collapse: '6 प्रमुख समीक्षाओं पर समेटें',
      showAll: 'सभी दिखाएं',
    },
    certificates: {
      kicker: 'माही ग्रुप · गुणवत्ता, अनुपालन और सम्मान',
      headline: 'आधिकारिक प्रमाणपत्र, गुणवत्ता पुरस्कार और प्रशंसा पत्र — माही एंटरप्राइजेज',
      subtext:
        'माही एंटरप्राइजेज और माही ग्रुप का प्रत्येक विभाग बेंगलुरु (भारत) और दुबई (UAE) में ISO 9001:2015, क्वालिटी अप्रूव्ड और उद्योग उत्कृष्टता पुरस्कारों के अंतर्गत कार्य करता है।',
      filterAll: 'सभी प्रमाणपत्र (8)',
      filterAppreciation: 'प्रशंसा पत्र (3)',
      filterAwards: 'उत्कृष्टता पुरस्कार (3)',
      filterCompliance: 'ISO एवं गुणवत्ता (2)',
      print: 'प्रिंट करें',
      galleryTitle: 'एंटरप्राइज दस्तावेज़ गैलरी',
      gallerySubtitle:
        'प्रत्येक प्रमाणपत्र की वैधता, जारी होने की तिथि और समाप्ति अवधि देखने के लिए कार्ड पर होवर करें।',
      issuedLabel: 'जारी / सत्यापन तिथि',
      validUntilLabel: 'वैधता / समाप्ति अवधि',
      statusActiveLabel: 'सक्रिय एवं सत्यापित प्रमाणपत्र',
      clickToInspectHint: 'पूर्ण प्रमाणपत्र देखने के लिए क्लिक करें',
    },
    vegCerts: {
      kicker: 'www.mahi-group.com · माही एक्सपोर्ट्स ISO 9001:2015 एवं कृषि पुरस्कार',
      headline: 'माही एक्सपोर्ट्स ISO 9001:2015 और सब्जी निर्यात प्रमाणपत्र',
      requestQuote: 'सब्जी निर्यात कोटेशन मांगें',
      inspectOfficial: 'आधिकारिक प्रमाणपत्र देखें',
      printPdf: 'प्रिंट / PDF सहेजें',
      operationsMap: {
        kicker: 'वैश्विक निर्यात संचालन कॉरिडोर',
        headline: 'भारत · दुबई · लंदन एयर एवं कोल्ड-चेन नेटवर्क',
        subtext:
          'भारत पैकहाउस को दुबई मुख्यालय और लंदन UK वितरण गेटवे से जोड़ने वाला प्रत्यक्ष एयर और सी कोल्ड-चेन निर्यात नेटवर्क।',
        mapAlt:
          'भारत, दुबई और लंदन को जोड़ने वाला इंटरैक्टिव वैश्विक संचालन मानचित्र',
        allCorridors: 'वैश्विक कॉरिडोर',
        zoomIn: 'मानचित्र ज़ूम इन करें',
        zoomOut: 'मानचित्र ज़ूम आउट करें',
        resetView: 'वैश्विक दृश्य रीसेट करें',
        selectedHubBadge: 'सक्रिय संचालन केंद्र',
        hoursLabel: 'कार्यालय समय',
        addressLabel: 'कार्यालय / केंद्र',
        directDeskLabel: 'सीधा संपर्क',
        localContactsLabel: 'स्थानीय संपर्क नंबर',
        primaryLineLabel: 'मुख्य डेस्क',
        secondaryLineLabel: 'डिस्पैच डेस्क',
        liveTimeLabel: 'स्थानीय समय',
        openNowLabel: 'अभी खुला है',
        afterHoursLabel: 'कार्य समय समाप्त',
        closePopover: 'कार्यालय विवरण बंद करें',
        transitLabel: 'एयर कॉरिडोर',
        interactiveHint: 'कार्यालय समय व संपर्क के लिए किसी भी पिन पर क्लिक करें · ड्रैग या स्क्रॉल करें',
        hubs: {
          bangalore: {
            title: 'भारत',
            role: 'मूल पैकहाउस एवं गुणवत्ता ग्रेडिंग मुख्यालय',
            detail: 'भारत छंटाई केंद्र, APEDA जांच और अंतरराष्ट्रीय एयर-कार्गो डिस्पैच।',
            transit: 'BLR ↔ DXB · 4 घंटे 05 मिनट कोल्ड-चेन',
            hours: '09:30 – 19:00 IST (सोम–शनि)',
          },
          dubai: {
            title: 'दुबई, यूएई',
            role: 'नजमत ग्रुप LLC · GCC लॉजिस्टिक्स हब',
            detail: 'देरा मुख्यालय, कोल्ड-रूम स्टेजिंग, पोर्ट क्लियरेंस और ड्राई-फ्रूट आयात।',
            transit: 'DXB ↔ LHR · 7 घंटे 20 मिनट एयर-फ्रेट',
            hours: '09:00 – 18:30 GST (सोम–शनि)',
          },
          london: {
            title: 'लंदन, यूके',
            role: 'यूरोपीय एयर-फ्रेट गेटवे',
            detail: 'यूके और यूरोप के लिए ताज़ी सब्जियां, फल और कोल्ड-चेन डिलीवरी।',
            transit: 'BLR / DXB → LHR · दैनिक ULD प्रेषण',
            hours: '08:00 – 17:30 GMT/BST (सोम–शनि)',
          },
        },
      },
    },
    brochure: {
      kicker: 'www.mahi-group.com · 2026 कॉर्पोरेट डोजियर',
      headline: 'माही ग्रुप इंडिया ब्रोशर डाउनलोड करें (PDF)',
      description:
        'अपनी खरीद, रियल एस्टेट या कॉर्पोरेट टीम के साथ हमारा 3-पृष्ठ का आधिकारिक ब्रोशर साझा करें—जिसमें उत्तर बेंगलुरु भूमि पार्सल, मैनपावर SLA, लग्जरी कार आयात, एयर-कार्गो लॉजिस्टिक्स और ISO 9001:2015 प्रमाणपत्र शामिल हैं।',
      highlights: [
        'भारत (बेंगलुरु) और दुबई (नजमत ग्रुप LLC) का कार्यकारी परिचय',
        'उत्तर बेंगलुरु NH-44 वाणिज्यिक भूमि, एयरोस्पेस पार्क विला प्लॉट्स एवं STRR औद्योगिक भूमि',
        'एन्क्लोज्ड और एयर-फ्रेट डिलीवरी के साथ CBU इम्पोर्ट एवं भारतीय लग्जरी कार फ्लीट',
        'वैश्विक कृषि निर्यात, ड्राई फ्रूट्स आयात, कोल्ड-चेन एयर कार्गो एवं ISO पुरस्कार',
      ],
      editionLabel: 'PDF · 3 पृष्ठ · A4 प्रिंट तैयार',
      downloadBtn: 'माही ग्रुप इंडिया ब्रोशर डाउनलोड करें (PDF)',
      downloadedBtn: 'माही ग्रुप इंडिया ब्रोशर डाउनलोड हो गया',
      preparingBtn: 'माही ग्रुप इंडिया ब्रोशर तैयार हो रहा है...',
      instantNote: 'तत्काल क्लाइंट-साइड PDF · ईमेल और प्रिंट के लिए तैयार',
      printDossier: 'वेब डोजियर प्रिंट करें',
      interactiveTitle: 'माही ग्रुप इंटरैक्टिव कॉर्पोरेट ब्रोशर',
      tabs: {
        overview: '01. कॉर्पोरेट परिचय व छवियां',
        divisions: '02. व्यवसाय विभाग व मानचित्र',
        contacts: '03. कार्यालय व संपर्क निर्देशिका',
      },
    },
    careers: {
      kicker: 'माही ग्रुप में करियर · बेंगलुरु और दुबई',
      headline: 'हमारी इंजीनियरिंग, रियल एस्टेट, ऑटोमोटिव और वैश्विक व्यापार टीमों से जुड़ें।',
      subtext:
        'माही एंटरप्राइजेज (बेंगलुरु, भारत) और नजमत ग्रुप LLC (दुबई, UAE) में उपलब्ध अवसरों के लिए ऑनलाइन आवेदन करें या अपना रिज्यूमे सीधे info@mahi-group.com पर भेजें।',
      applyForJobsCta: 'नौकरियों के लिए आवेदन करें',
      allOpenings: 'सभी पद',
      openRolesCount: 'उपलब्ध पद',
      applyRoleCta: 'इस पद पर आवेदन करें',
      emailCvCta: 'info@mahi-group.com पर CV भेजें',
    },
    consultation: {
      kicker: 'प्रत्यक्ष परामर्श डेस्क',
      headline: 'संबंधित विभाग प्रमुख से सीधे संवाद शुरू करें।',
      description:
        'अपनी मैनपावर आवश्यकता, संपत्ति या भूमि जांच, सब्जी निर्यात ऑर्डर या लग्जरी कार इम्पोर्ट व ट्रांसफर अनुरोध सबमिट करें। विभाग प्रमुख एक कार्यदिवस में उत्तर देते हैं।',
      leadershipLine: 'नेतृत्व प्रत्यक्ष लाइन',
      liveChatDesk: 'लाइव चैट डेस्क',
      officialWebsite: 'आधिकारिक वेबसाइट:',
      dubaiOffice: 'दुबई मुख्यालय (UAE)',
      indiaOffice: 'भारत शाखा कार्यालय (बेंगलुरु)',
      formTitle: 'विभाग परामर्श का अनुरोध करें',
      fullName: 'पूरा नाम',
      organization: 'संस्था / कंपनी',
      email: 'व्यावसायिक या व्यक्तिगत ईमेल',
      phone: 'फ़ोन नंबर',
      division: 'रुचि का विभाग',
      timeline: 'लक्षित समय-सीमा',
      requirements: 'आवश्यकता विवरण',
      responseSla: '1 कार्यदिवस के भीतर सीधा उत्तर।',
      submitBtn: 'परामर्श अनुरोध सबमिट करें',
      confirmedTitle: 'परामर्श अनुरोध की पुष्टि हो गई',
      submitAnother: 'एक और पूछताछ भेजें',
      calendar: {
        sectionTitle: 'विभाग प्रमुख के साथ सीधे अपॉइंटमेंट स्लॉट बुक करें',
        includeSlotLabel: 'अपॉइंटमेंट स्लॉट बुक करें',
        assignedLeadLabel: 'नियुक्त विभाग प्रमुख',
        selectDateLabel: 'कार्य दिवस चुनें (सोम–शनि)',
        selectTimeLabel: 'उपलब्ध 30-मिनट स्लॉट',
        meetingModeLabel: 'मीटिंग का माध्यम',
        modes: {
          phone: 'फ़ोन चर्चा',
          office: 'कार्यालय भेंट',
        },
        bookedTag: 'बुक',
        selectedSummaryPrefix: 'चयनित स्लॉट:',
        downloadIcsLabel: 'कैलेंडर में जोड़ें (.ics)',
        icsDownloadedLabel: 'कैलेंडर आमंत्रण डाउनलोड हो गया',
        appointmentConfirmedLabel: 'पुष्ट अपॉइंटमेंट स्लॉट',
        skipNote:
          'अपॉइंटमेंट स्लॉट वैकल्पिक है—यदि आप निर्धारित कॉल या मीटिंग चाहते हैं तो "अपॉइंटमेंट स्लॉट बुक करें" चालू रखें।',
        prevMonthAria: 'पिछला महीना',
        nextMonthAria: 'अगला महीना',
      },
      qrCard: {
        kicker: 'सीधा मोबाइल संपर्क QR',
        subtitle: 'संपर्क सेव करने के लिए फोन कैमरे से स्कैन करें',
        scanHint: 'चयनित विभाग प्रमुख के अनुसार स्वतः अपडेट होता है',
        saveVcard: 'vCard सहेजें (.vcf)',
        vcardSaved: 'vCard डाउनलोड हो गया',
        qrAriaPrefix: 'के लिए स्कैन करने योग्य vCard QR कोड',
      },
      websiteQr: {
        kicker: 'संपूर्ण वेबसाइट QR कोड',
        scanHint: 'पूरी वेबसाइट खोलने के लिए स्कैन करें',
        title: 'माही ग्रुप — आधिकारिक वेबसाइट',
        subtitle: 'किसी भी मोबाइल पर सभी विभाग, कैटलॉग, प्रमाणपत्र और संपर्क तुरंत खोलें।',
        copyLink: 'वेबसाइट लिंक कॉपी करें',
        copiedLink: 'लिंक कॉपी हो गया',
        downloadQr: 'QR डाउनलोड करें (.svg)',
        qrAria: 'संपूर्ण माही ग्रुप वेबसाइट के लिए स्कैन करने योग्य QR कोड',
      },
    },
    footer: {
      description:
        'माही ग्रुप (माही एंटरप्राइजेज) — औद्योगिक जनशक्ति, वैश्विक कृषि निर्यात, सत्यापित रियल एस्टेट और प्रीमियम कारों में विशेषज्ञ बहु-विभागीय समूह।',
      divisionsHeading: 'विभाग',
      quickLinksHeading: 'त्वरित लिंक',
      navigationHeading: 'नेविगेशन',
      quickLinks: {
        roiCalculator: 'मैनपावर ROI कैलकुलेटर',
        careers: 'करियर के अवसर',
        consultationDesk: 'परामर्श डेस्क',
        applyJobs: 'नौकरी के लिए आवेदन',
        brochureSection: 'कॉर्पोरेट ब्रोशर',
        certifications: 'ISO और गुणवत्ता प्रमाणपत्र',
      },
      liveChat: 'लाइव चैट',
      downloadBrochure: 'माही ग्रुप इंडिया ब्रोशर डाउनलोड करें (PDF)',
      copyright: '© 2026 माही ग्रुप (माही एंटरप्राइजेज)। सर्वाधिकार सुरक्षित।',
      tagline: 'मैनपावर · एक्सपोर्ट्स · रियल एस्टेट · प्रीमियम कार्स',
      indiaOfficeLabel: 'भारत कार्यालय:',
      followUs: 'हमें फ़ॉलो करें',
      followUsSubtext: 'हमारे आधिकारिक चैनलों पर माही ग्रुप से जुड़ें',
      timeZones: {
        title: 'वैश्विक संचालन समय क्षेत्र',
        subtitle: 'भारत, यूएई और यूके कॉरिडोर का लाइव स्थानीय समय',
        openLabel: 'डेस्क सक्रिय',
        hubs: {
          bangalore: { city: 'बेंगलुरु', role: 'भारत मुख्यालय' },
          dubai: { city: 'दुबई', role: 'नजमत ग्रुप LLC' },
          london: { city: 'लंदन', role: 'यूके गेटवे' },
        },
      },
    },
    chat: {
      title: 'माही ग्रुप लाइव चैट',
      openLabel: 'लाइव चैट खोलें',
      closeLabel: 'लाइव चैट बंद करें',
      phonePlaceholder: 'आपका फ़ोन / कॉलबैक नंबर (वैकल्पिक)',
      messagePlaceholder: 'हमारे डेस्क के लिए अपना संदेश लिखें...',
      sendLabel: 'लाइव चैट संदेश भेजें',
    },
    whatsapp: {
      buttonLabel: 'WhatsApp Us',
      ariaLabel: 'WhatsApp पर माही ग्रुप से चैट करें',
      generalFocus: 'मैनपावर, रियल एस्टेट, प्रीमियम कार्स या वैश्विक निर्यात',
      messageTemplate:
        'नमस्ते माही ग्रुप, मुझे {division} के संबंध में जानकारी चाहिए। कृपया विवरण और परामर्श समय साझा करें।',
    },
    toast: {
      dismissLabel: 'सूचना बंद करें',
      inquiryBadge: 'ताज़ा पूछताछ',
      milestoneBadge: 'सेवा उपलब्धि',
      items: [
        {
          division: 'real-estate',
          kind: 'inquiry',
          title: 'उत्तर बेंगलुरु NH-44 भूमि पूछताछ',
          detail: 'बेंगलुरु में A-Khata वाणिज्यिक भूमि निरीक्षण निर्धारित।',
          timeAgo: '4 मिनट पहले',
        },
        {
          division: 'exports',
          kind: 'milestone',
          title: 'BLR–DXB कोल्ड-चेन डिस्पैच',
          detail: 'दुबई के लिए 14 टन ताज़ी सब्जियाँ और अल्फांसो आम रवाना।',
          timeAgo: '18 मिनट पहले',
        },
        {
          division: 'premium-cars',
          kind: 'milestone',
          title: 'लग्जरी कार एन्क्लोज्ड डिलीवरी',
          detail: 'CBU लैंड क्रूज़र 180-पॉइंट QC और RTO ट्रांसफर पूर्ण।',
          timeAgo: '32 मिनट पहले',
        },
        {
          division: 'manpower',
          kind: 'inquiry',
          title: 'औद्योगिक MEP टीम अनुरोध',
          detail: 'पुणे साइट के लिए 45 प्रमाणित HVAC और इलेक्ट्रिकल तकनीशियन।',
          timeAgo: '1 घंटे पहले',
        },
        {
          division: 'exports',
          kind: 'milestone',
          title: 'थोक ड्राई फ्रूट्स इम्पोर्ट क्लियर',
          detail: 'नजमत ग्रुप LLC से पिस्ता व मेडजूल खजूर कंसाइनमेंट प्राप्त।',
          timeAgo: '2 घंटे पहले',
        },
      ],
    },
    currency: {
      switcherLabel: 'अनुमान मुद्रा',
      switcherAria: 'अनुमानित मूल्य दिखाने के लिए मुद्रा चुनें',
      indicativeEstimate: 'अनुमानित मूल्य',
      consultationHeading: 'अनुमानित अनुबंध / मूल्य सीमा',
      consultationDivisionPrefix: 'विभाग बेंचमार्क:',
      consultationSelectedPrefix: 'चयनित कैटलॉग सूची:',
      careersScopeNote:
        'भर्ती और करियर आवेदन भूमिका स्तर, अनुभव और बेंगलुरु या दुबई नियुक्ति के आधार पर पारदर्शी रूप से समीक्षित किए जाते हैं।',
      conversionBasisPrefix: 'अनुमानित दर',
      receiptEstimateLabel: 'अनुमानित मूल्य सीमा',
      toggleAria: 'भारतीय रुपया (INR) और अमेरिकी डॉलर (USD) के बीच मूल्य मुद्रा बदलें',
      inrLabel: 'INR (₹)',
      usdLabel: 'USD ($)',
      localBadge: 'स्थानीय',
      useLocalCta: 'स्थानीय चुनें',
      autoDetectedHint: 'स्वतः पहचानी गई स्थानीय मुद्रा',
      moreCurrenciesLabel: 'अन्य मुद्राएं',
      pricingShowcaseKicker: 'लाइव वैश्विक मुद्रा मूल्य · रियल एस्टेट और वाहन',
      pricingShowcaseTitle: 'रियल एस्टेट सलाहकार पैकेज और प्रीमियम वाहन किराया',
      pricingShowcaseSubtitle:
        'अपनी स्थानीय मुद्रा में लाइव मूल्य देखें या INR, USD, AED, GBP और EUR के बीच स्विच करके सलाहकार रिटेनर व लग्ज़री वाहन किराया दरों की तुलना करें।',
      realEstateGroupTitle: 'रियल एस्टेट सलाहकार पैकेज',
      vehicleRentalGroupTitle: 'प्रीमियम वाहन किराया और कॉर्पोरेट फ्लीट',
      packageEstimateLabel: 'अनुमानित शुल्क / दर',
      rentalRateLabel: 'किराया दर',
      bookPackageCta: 'पैकेज पूछताछ करें',
      units: {
        monthlyContract: 'प्रति माह',
        outrightValue: 'अनुमानित संपत्ति मूल्य',
        annualLease: 'प्रति वर्ष (लीज़)',
        unitPrice: 'प्रति वाहन',
        transferFee: 'प्रति ट्रांसफर / SLA',
        exportLot: 'प्रति कंटेनर / लॉट',
        airFreightLot: 'प्रति एयर-कार्गो प्रेषण',
        customScope: 'कस्टम बहु-विभागीय प्रस्ताव',
        advisoryRetainer: 'सलाहकार पैकेज',
        dailyRental: 'प्रति दिन (8 घंटे / 80 किमी)',
        monthlyRental: 'प्रति माह (शॉफ़र लीज़)',
      },
    },
    voiceNav: {
      buttonLabel: 'वॉइस',
      startAria: 'वॉइस नेविगेशन कमांड शुरू करें (Alt+V)',
      stopAria: 'वॉइस सुनना बंद करें',
      listeningTitle: 'वॉइस नेविगेशन सक्रिय',
      listeningPrompt: 'बोलें: "Consultation", "Portfolio", "Divisions", "Careers" या "Operations"।',
      unsupportedNotice: 'इस ब्राउज़र में Web Speech वॉइस पहचान समर्थित नहीं है। नीचे किसी अनुभाग पर क्लिक करें:',
      permissionDenied: 'माइक्रोफ़ोन अनुमति अस्वीकृत है। अनुमति दें या नीचे से अनुभाग चुनें:',
      unrecognizedPrefix: 'सुना गया:',
      navigatingPrefix: 'जा रहे हैं:',
      sampleCommandsLabel: 'समर्थित वॉइस कमांड',
      closeAria: 'वॉइस नेविगेशन पैनल बंद करें',
      commands: {
        consultation: 'Consultation',
        portfolio: 'Portfolio',
        divisions: 'Divisions',
        testimonials: 'Testimonials',
        operations: 'Operations',
        careers: 'Careers',
        darkMode: 'Dark Mode',
      },
    },
    readingProgress: {
      readingLabel: 'पठन स्थिति',
      sectionOfWord: 'में से',
      progressAria: 'अनुभाग पठन प्रगति',
      minReadSuffix: 'मिनट पठन',
      minLeftSuffix: 'मिनट शेष',
      lessThanMinLeft: '< 1 मिनट शेष',
      compactMinSuffix: 'मि.',
      readingTimeAriaPrefix: 'अनुमानित पठन समय:',
      sections: {
        leadership: 'प्रबंध निदेशक का संदेश',
        departmentLeadership: 'विभागीय नेतृत्व',
        teamDirectory: 'ऑपरेशंस टीम निर्देशिका',
        divisions: 'व्यापार विभाग',
        portfolio: 'पोर्टफोलियो एवं कैटलॉग',
        media: 'ऑपरेशंस वीडियो गैलरी',
        trackRecord: 'ट्रैक रिकॉर्ड व केस स्टडी',
        operationsMap: 'संचालन मानचित्र (बेंगलुरु और वैश्विक)',
        testimonials: 'ग्राहक सफलता गाथाएं',
        reviews: 'सत्यापित ग्राहक समीक्षाएं',
        isoCerts: 'ISO 9001:2015 एवं गुणवत्ता सम्मान',
        exportCerts: 'निर्यात प्रमाणन एवं कॉरिडोर मानचित्र',
        brochure: 'कॉर्पोरेट ब्रोशर एवं डोजियर',
        careers: 'माही ग्रुप में करियर',
        qrAccess: 'मोबाइल QR एक्सेस',
        contact: 'परामर्श डेस्क',
      },
    },
    accessibility: {
      buttonLabel: 'सुगम्यता',
      openAria: 'सुगम्यता डिस्प्ले नियंत्रण खोलें (Alt+A)',
      closeAria: 'सुगम्यता नियंत्रण बंद करें',
      panelTitle: 'सुगम्यता नियंत्रण',
      panelSubtitle: 'फ़ॉन्ट आकार और उच्च-कंट्रास्ट मोड',
      fontSizeLabel: 'फ़ॉन्ट आकार',
      decreaseAria: 'फ़ॉन्ट आकार घटाएं',
      increaseAria: 'फ़ॉन्ट आकार बढ़ाएं',
      scaleLabels: ['100%', '112%', '125%', '138%'],
      highContrastLabel: 'उच्च-कंट्रास्ट मोड',
      highContrastDesc: 'बेहतर पठनीयता के लिए अधिकतम कंट्रास्ट और स्पष्ट बॉर्डर',
      highContrastOn: 'चालू',
      highContrastOff: 'बंद',
      resetLabel: 'रीसेट करें',
      shortcutHint: 'शॉर्टकट: Alt+A',
      statusFontUpdated: 'फ़ॉन्ट आकार सेट किया गया',
      statusContrastEnabled: 'उच्च-कंट्रास्ट मोड चालू किया गया',
      statusContrastDisabled: 'उच्च-कंट्रास्ट मोड बंद किया गया',
      statusReset: 'सुगम्यता सेटिंग्स डिफ़ॉल्ट पर रीसेट की गईं',
    },
    quickLinks: {
      triggerLabel: 'त्वरित लिंक',
      openAria: 'त्वरित अनुभाग नेविगेटर खोलें (Alt+Q)',
      closeAria: 'त्वरित लिंक मेनू बंद करें',
      menuTitle: 'त्वरित अनुभाग लिंक',
      menuSubtitle: 'एक-क्लिक में मुख्य अनुभागों पर जाएं',
      topLabel: 'शीर्ष · परिचय',
      shortcutHint: 'Alt+Q',
    },
    qrSection: {
      kicker: 'त्वरित मोबाइल एक्सेस',
      heading: 'ब्रोशर और सीधे संपर्क के लिए QR स्कैन करें',
      subheading:
        'माही ग्रुप कॉर्पोरेट ब्रोशर खोलने, PDF डाउनलोड करने या सीधे मोबाइल पर परामर्श डेस्क से जुड़ने के लिए अपने फ़ोन के कैमरे से स्कैन करें।',
      brochureCard: {
        badge: 'कॉर्पोरेट ब्रोशर',
        title: 'डिजिटल ब्रोशर एवं PDF डोजियर',
        description:
          'इंटरैक्टिव ब्रोशर व्यू और तुरंत PDF डाउनलोड मोड के बीच चुनें ताकि मोबाइल पर आसानी से साझा किया जा सके।',
        modeViewLabel: 'इंटरैक्टिव ब्रोशर',
        modePdfLabel: 'डायरेक्ट PDF डाउनलोड',
        scanHintView: 'मोबाइल पर ब्रोशर अनुभाग खोलता है',
        scanHintPdf: '2026 PDF डोजियर तुरंत डाउनलोड करता है',
        qrAria: 'माही ग्रुप कॉर्पोरेट ब्रोशर के लिए स्कैन करने योग्य QR कोड',
        openBrochureBtn: 'ब्रोशर खोलें',
        downloadPdfBtn: 'PDF डाउनलोड करें',
        copyLinkBtn: 'लिंक कॉपी करें',
        copiedLinkBtn: 'कॉपी हो गया',
        downloadQrBtn: 'QR SVG सहेजें',
      },
      contactCard: {
        badge: 'संपर्क एवं डेस्क एक्सेस',
        title: 'मोबाइल परामर्श और संपर्क कार्ड',
        description:
          'प्री-सेलेक्टेड मोबाइल संपर्क फ़ॉर्म खोलने या फ़ोन में vCard सहेजने के लिए कोई भी माही ग्रुप डिवीज़न डेस्क चुनें।',
        deskLabel: 'डेस्क चुनें',
        modePageLabel: 'संपर्क पेज लिंक',
        modeVcardLabel: 'संपर्क सहेजें (vCard)',
        scanHintPage: 'चयनित डेस्क के लिए मोबाइल संपर्क पेज खोलता है',
        scanHintVcard: 'फ़ोन, ईमेल और पता सीधे कॉन्टैक्ट्स में सहेजता है',
        qrAriaPrefix: 'संपर्क करने के लिए स्कैन योग्य QR कोड:',
        openContactBtn: 'संपर्क पेज खोलें',
        saveVcfBtn: '.vcf सहेजें',
        vcfSavedBtn: '.vcf सहेजा गया',
        copyLinkBtn: 'लिंक कॉपी करें',
        copiedLinkBtn: 'कॉपी हो गया',
        downloadQrBtn: 'QR SVG सहेजें',
        desks: {
          'multi-division': 'मुख्यालय · सभी डेस्क',
          manpower: 'मैनपावर',
          'real-estate': 'रियल एस्टेट',
          'premium-cars': 'प्रीमियम कारें',
          exports: 'निर्यात व ड्राई फ्रूट्स',
        },
      },
    },
  },
  ar: {
    nav: {
      brand: 'مجموعة ماهي',
      divisions: 'الأقسام',
      catalog: 'الكتالوج',
      videos: 'الفيديو',
      careers: 'الوظائف في مجموعة ماهي',
      contact: 'اتصل بنا',
      requestConsultation: 'طلب استشارة',
      languageLabel: 'تغيير اللغة',
      switchToDark: 'التبديل إلى الوضع الداكن',
      switchToLight: 'التبديل إلى الوضع الفاتح',
      themeLightChip: 'فاتح',
      themeDarkChip: 'داكن',
      scrollTopLabel: 'العودة إلى الأعلى',
      musicOnLabel: 'موسيقى هادئة',
      musicOffLabel: 'الموسيقى',
      musicPlayAria: 'تشغيل موسيقى خلفية هادئة',
      musicPauseAria: 'إيقاف الموسيقى مؤقتاً',
      musicSettingsAria: 'مستوى الصوت ونمط الموسيقى',
      musicPanelTitle: 'موسيقى خلفية هادئة',
      musicPanelSubtitle: 'أنغام مريحة وهادئة',
      musicVolumeLabel: 'مستوى الصوت',
      musicMoodSerene: 'الأفق الذهبي',
      musicMoodLounge: 'صالة مخملية',
      musicMoodEnglish: 'موسيقى إنجليزية هادئة',
      musicMoodArabic: 'عزف عود وناي عربي',
      languageChangedMessage: 'تم تعيين لغة الواجهة إلى العربية (Arabic)',
    },
    search: {
      triggerLabel: 'بحث',
      placeholder: 'ابحث عن الأقسام أو عناصر الكتالوج أو ملفات القيادة...',
      tabs: {
        all: 'الكل',
        divisions: 'الأقسام',
        catalog: 'عناصر الكتالوج',
        leadership: 'القيادة',
        careers: 'الوظائف',
        contacts: 'جهات الاتصال',
      },
      kindLabels: {
        division: 'قسم',
        catalog: 'كتالوج',
        leadership: 'القيادة',
        career: 'وظيفة',
        contact: 'اتصال',
      },
      openDivisionAction: 'عرض القسم',
      viewCatalogAction: 'الكتالوج',
      inspectItemAction: 'معاينة العنصر',
      inquireItemAction: 'استفسار',
      viewProfileAction: 'عرض الملف',
      applyNowAction: 'تقديم الآن',
      callAction: 'اتصال',
      emailAction: 'بريد',
      goToContactAction: 'مكتب الاتصال',
      emptyTitle: 'لم يتم العثور على أقسام أو عناصر كتالوج أو ملفات قيادة مطابقة',
      emptyBody: 'جرّب البحث عن القوى العاملة أو العقارات أو مايباخ أو محمد عمران أو شيتان كومار أو شهيد باشا أو دبي.',
      clearQuery: 'مسح البحث',
      shortcutHint: 'Esc',
      resultsFoundSrOnly: 'نتيجة مطابقة',
    },
    hero: {
      kickerBrand: 'مجموعة ماهي · ماهي إنتربرايزس',
      kickerEntities: 'ماهي إنتربرايزس · نجمة النجوم للتجارة ذ.م.م دبي',
      headline: 'كتالوج مجموعة ماهي المؤسسي المصمم للتنفيذ الحاسم.',
      description:
        'تحت مظلة ماهي إنتربرايزس، تتعاون مجموعة ماهي مع المشغلين الصناعيين والمستوردين العالميين والشركات والمشترين لتقديم قوى عاملة معتمدة، وصادرات المنتجات الطازجة، والعقارات الموثقة، والسيارات الفاخرة المستوردة تحت قيادة واحدة مسؤولة.',
      primaryCta: 'حجز استشارة',
      secondaryCta: 'استكشاف الأقسام',
      downloadBrochure: 'تحميل كتيب مجموعة ماهي الهند (PDF)',
      kpis: [
        {
          value: '1,850+',
          label: 'قوى عاملة نشطة وموزعة',
          detail: 'كوادر فنية وهندسية ومرافق معتمدة بعقود رسمية',
        },
        {
          value: '420,000 sq ft',
          label: 'محفظة عقارية مدارة',
          detail: 'طوابق تجارية، وحدات سكنية، ومراكز لوجستية',
        },
        {
          value: '200+',
          label: 'مركبات مسلمة',
          detail: 'سيارات سيدان ودفع رباعي فاخرة مفحوصة متعدد النقاط سنوياً',
        },
        {
          value: '14 Years',
          label: 'عمليات متعددة القطاعات',
          detail: 'تنفيذ مباشر في التوظيف والعقارات والسيارات',
        },
      ],
    },
    trust: {
      items: {
        'iso-certified': {
          label: 'معتمد ISO 9001',
          detail: 'تدقيق السلامة والامتثال النظامي',
        },
        'years-experience': {
          label: 'خبرة +14 عاماً',
          detail: 'سجل قيادي في قطاعات متعددة',
        },
        'rera-verified': {
          label: 'سندات موثقة RERA',
          detail: 'تدقيق قانوني واضح لكل أصل عقاري',
        },
        'auto-qc': {
          label: 'فحص سيارات 180 نقطة',
          detail: 'عداد وسجلات صيانة معتمدة',
        },
        'rapid-sla': {
          label: 'تعبئة خلال 48 ساعة',
          detail: 'فرق فنية وإشرافية جاهزة فوراً',
        },
      },
    },
    leadership: {
      kicker:
        'رسالة المدير العام · بنغالور (الهند) ومجموعة نجمات ذ.م.م (دبي، الإمارات)',
      headline: 'مبنية على المساءلة المكتوبة، والجودة الموثقة، والثقة العابرة للحدود.',
      paragraphs: [
        'في مجموعة ماهي وماهي إنتربرايزس، ظل مبدؤنا واضحاً دائماً: كل التزام مع عميل—سواء كان تعبئة فريق هندسي من 180 فرداً، أو التحقق من سندات A-Khata وBIAPPA للأراضي في شمال بنغالور، أو التخليص الجمركي لسيارة فاخرة مستوردة، أو شحن المنتجات الطازجة المبردة جواً—يستحق إشرافاً قيادياً مباشراً.',
        'من خلال العمل المتكامل بين مكتبنا في بنغالور ومقرنا الرئيسي في دبي عبر مجموعة نجمات ذ.م.م، نزيل الوسطاء المشتتين. تدير فرقنا اختبارات الحرفيين والتدقيق القانوني للعقارات وفحص السيارات من 180 نقطة واللوجستيات المبردة بدرجة 4–8 مئوية وفق معيار ISO 9001:2015.',
        'شكراً لثقتكم بمجموعة ماهي كشريك تشغيلي. مكتبي ورؤساء أقسامنا متاحون مباشرة لضمان تنفيذ شفاف ومجدول لأعمالكم.',
      ],
      title: 'المدير العام · ماهي إنتربرايزس ومجموعة ماهي',
      roleSuffix: 'المدير العام · ماهي إنتربرايزس',
      connectCta: 'التواصل مع المدير العام',
      liveChatCta: 'مكتب المحادثة المباشرة',
      downloadProfileCta: 'تحميل الملف الشخصي',
      generatingProfileCta: 'جارٍ إنشاء PDF...',
      profileDownloadedLabel: 'تم تحميل ملف المدير العام',
    },
    departmentLeadership: {
      kicker: 'رؤساء الأقسام · ماهي إنتربرايزس',
      headline: 'مديرو قطاعات ذوو خبرة يقودون التنفيذ الميداني المباشر.',
      subtext:
        'يُدار كل قطاع تشغيلي بواسطة رئيس قسم متخصص مسؤول عن الجودة الفنية، والامتثال النظامي، والتسليم في المواعيد المحددة.',
      consultDeskLabel: 'استشارة القسم',
      linkedinLabel: 'LinkedIn',
      linkedinPlaceholderTitle: 'رابط ملف LinkedIn',
      expertiseHeading: 'الخبرات الأساسية',
      backgroundHeading: 'الخلفية المهنية',
      milestonesHeading: 'الإنجازات الموثقة',
      languagesLabel: 'اللغات',
      flipHint: 'مرر لعرض السيرة المهنية',
      flipBackHint: 'الواجهة الأمامية',
      items: {
        'mohammed-noor': {
          name: 'محمد نور الحق',
          role: 'مدير · عمليات الخليج وعقود MEPC',
          department: 'مجموعة نجمات ذ.م.م والصادرات العالمية',
          location: 'دبي، الإمارات · ممر الخليج',
          experience: '14+ عاماً',
          expertiseSummary:
            'يقود عقود المقر الرئيسي في دبي، وتنفيذ مشاريع MEPC العابرة للحدود، وصادرات المنتجات الطازجة جواً، وامتثال استيراد المكسرات والفواكه المجففة.',
          competencies: [
            'عقود MEPC في الخليج',
            'الشحن المبرد الجوي والبحري',
            'امتثال استيراد الفواكه المجففة',
          ],
          detailedBackground:
            'أكثر من 14 عاماً في قيادة العمليات التجارية العابرة للحدود بين الإمارات والهند. يشرف على مجموعة نجمات ذ.م.م في ديرة بدبي، بما يشمل التخليص في ميناء جبل علي وممرات الشحن الجوي المبرد BLR–DXB–LHR.',
          careerMilestones: [
            'هيكلة 28+ عقداً متعدد السنوات في مشاريع MEPC والتوريد الصناعي بالإمارات',
            'تأسيس مسار تخليص سلسلة التبريد 4°C–8°C من الهند إلى بلدية دبي',
            'إدارة واردات الفستق واللوز وتمر المجدول بكميات تجارية',
          ],
          jurisdictionBadge: 'حوكمة بلدية دبي والتجارة الخليجية',
          languagesSpoken: 'الإنجليزية · العربية · الهندية · الأردية',
        },
        'shahid-pasha': {
          name: 'شاهد باشا',
          role: 'رئيس · السيارات الفاخرة ولوجستيات الأساطيل',
          department: 'ماهي للسيارات الفاخرة',
          location: 'بنغالور وعموم الهند',
          experience: '12+ عاماً',
          expertiseSummary:
            'يشرف على استيراد السيارات الفاخرة CBU، وانتقاء سيارات الدفع الرباعي التنفيذية، وفحوصات الـ 180 نقطة، والنقل الهيدروليكي المغلق.',
          competencies: [
            'استيراد السيارات الفاخرة CBU',
            'فحص المركبات من 180 نقطة',
            'لوجستيات الناقلات المغلقة',
          ],
          detailedBackground:
            'خبرة تتجاوز 12 عاماً في توريد السيارات الفاخرة والمطابقة الجمركية وإدارة أساطيل الشركات. يعتمد شخصياً تقارير فحص الطلاء والأنظمة من 180 نقطة وسجل الصيانة قبل الشحن بالناقلات المغلقة.',
          careerMilestones: [
            'تسليم 200+ سيارة دفع رباعي وسيدان فاخرة سنوياً دون أي مطالبات نقل',
            'تخليص جمركي متكامل لمواصفات CBU من الإمارات وبريطانيا وأوروبا',
            'إدارة نقل ملكية RTO والشحن الجوي للمركبات في عموم الهند',
          ],
          jurisdictionBadge: 'مكتب جمارك استيراد CBU وإجراءات RTO الهندية',
          languagesSpoken: 'الإنجليزية · الهندية · الكنادية · الأردية',
        },
        'chetan-kumar': {
          name: 'شيتان كومار',
          role: 'رئيس · الاستشارات العقارية والأراضي',
          department: 'أراضي بنغالور التجارية والصناعية',
          location: 'ريف بنغالور، الهند',
          experience: '16+ عاماً',
          expertiseSummary:
            'يدير التدقيق القانوني لسندات A-Khata وBIAPPA، والاستحواذ على أراضي NH-44 ومجمع الطيران، وتصنيف KIADB الصناعي وهيكلة الشراكات العقارية.',
          competencies: [
            'تدقيق سندات A-Khata وBIAPPA',
            'ممرات KIADB وSTRR',
            'هيكلة المشاريع المشتركة',
          ],
          detailedBackground:
            'أكثر من 16 عاماً في هيكلة استحواذات الأراضي صافية الملكية والتحويلات العقارية في ممرات النمو بشمال بنغالور. يقود تدقيق الصكوك التاريخية لأكثر من 420,000 قدم مربع من الأصول العقارية المدارة.',
          careerMilestones: [
            'تدقيق قانوني 100% لسندات A-Khata وBIAPPA وRERA في 60+ قطعة أرض',
            'استشاري مراكز لوجستية ومناطق صناعية على محاور NH-44 وSTRR',
            'هيكلة عقود التطوير المشترك والطوابق المكتبية من الفئة الممتازة',
          ],
          jurisdictionBadge: 'الاستشارات التنظيمية BIAPPA · RERA · KIADB',
          languagesSpoken: 'الإنجليزية · الكنادية · الهندية · التيلوغوية',
        },
        'noor-ur-rahaman': {
          name: 'نور الرحمن',
          role: 'رئيس · القوى العاملة الصناعية والاختبارات المهنية',
          department: 'التوظيف الفني والامتثال',
          location: 'الهند والانتشار في دبي',
          experience: '13+ عاماً',
          expertiseSummary:
            'يدير الاختبارات المهنية العملية، وتعبئة فرق MEP والإنشاءات، وحوكمة الرواتب والتأمينات النظامية، وتدقيق السلامة الميدانية ISO 9001:2015.',
          competencies: [
            'فرق MEP المختبرة مهنياً',
            'الرواتب النظامية والتأمينات',
            'سلامة المواقع ISO 9001:2015',
          ],
          detailedBackground:
            'أكثر من 13 عاماً في قيادة تعبئة القوى العاملة الفنية الكبرى لمشاريع البنية التحتية والمصانع وأنظمة MEP. يشرف على مراكز الاختبار العملي واحتياطي الاستبدال وامتثال الرواتب والتأمينات وفق معيار ISO 9001:2015.',
          careerMilestones: [
            'تعبئة 1,850+ متخصصاً معتمداً في أعمال MEP والتكييف والكهرباء والإنشاءات',
            'الالتزام بضمان الاستبدال خلال 48 ساعة في المشاريع الحرجة',
            'سجل خالٍ من المخالفات النظامية عبر مواقع العمل في الهند والخليج',
          ],
          jurisdictionBadge: 'حوكمة الجودة ISO 9001:2015 والتأمينات النظامية',
          languagesSpoken: 'الإنجليزية · الهندية · الكنادية · التاميلية',
        },
      },
    },
    partnerLogos: {
      kicker: 'شركاء مؤسسيون وتحالفات تجارية موثوقة',
      heading: 'خيار المشغلين الصناعيين ومستوردي الخليج والمؤسسات العقارية الكبرى.',
      hoverPauseHint: 'مرر لإيقاف العرض مؤقتاً',
    },
    teamDirectory: {
      kicker: 'الهيكل التنظيمي · قادة الأقسام إلى جانب المدير العام',
      headline: 'قيادة أقسام شفافة وبيانات اتصال تشغيلية مباشرة.',
      subtext:
        'تحت مظلة الإدارة التنفيذية، يتولى رؤساء الأقسام ومديرو تطوير الأعمال والمستشارون القانونيون التنفيذ اليومي في كل قطاع.',
      orgApexLabel: 'الحوكمة التنفيذية',
      orgApexName: 'محمد عمران',
      orgApexRole: 'المدير العام · ماهي إنتربرايزس ومجموعة نجمات ذ.م.م',
      orgApexLocation: 'بنغالور (الهند) ودبي (الإمارات)',
      orgTierLabel: 'رؤساء الأقسام والمتخصصون الوظيفيون (6)',
      reportsToLabel: 'يتبع إلى:',
      divisionDeskLabel: 'القسم:',
      directPhoneLabel: 'الخط المباشر',
      directEmailLabel: 'البريد الإلكتروني',
      whatsappAction: 'واتساب',
      liveChatAction: 'محادثة مباشرة',
      inquireAction: 'استشارة القسم',
      filters: {
        all: 'جميع الأقسام (6)',
        manpower: 'القوى العاملة',
        'real-estate': 'العقارات',
        'premium-cars': 'السيارات الفاخرة',
        exports: 'التصدير والقانونية',
      },
      items: {
        'mohammed-noor': {
          name: 'محمد نور الحق',
          role: 'مدير · عمليات الخليج وعقود MEPC',
          department: 'مجموعة نجمات ذ.م.م والصادرات العالمية',
          tier: 'مدير إقليمي',
          reportsTo: 'محمد عمران، المدير العام',
          location: 'دبي، الإمارات · ممر الخليج',
          scopeSummary:
            'يشرف على عقود المقر الرئيسي في دبي، وتعبئة مشاريع MEPC، والتخليص الجمركي في جبل علي، واستيراد المكسرات والفواكه المجففة.',
        },
        'noor-ur-rahaman': {
          name: 'نور الرحمن',
          role: 'رئيس · القوى العاملة الصناعية والاختبارات المهنية',
          department: 'التوظيف الفني والامتثال',
          tier: 'رئيس قسم',
          reportsTo: 'محمد عمران، المدير العام',
          location: 'الهند والانتشار في دبي',
          scopeSummary:
            'يدير مراكز الاختبار المهني، وتعبئة فرق MEP والإنشاءات، وضمان الاستبدال خلال 48 ساعة، والامتثال النظامي.',
        },
        'chetan-kumar': {
          name: 'شيتان كومار',
          role: 'رئيس · الاستشارات العقارية والأراضي',
          department: 'أراضي بنغالور التجارية والصناعية',
          tier: 'رئيس قسم',
          reportsTo: 'محمد عمران، المدير العام',
          location: 'ريف بنغالور، الهند',
          scopeSummary:
            'يدير التدقيق القانوني لسندات A-Khata وBIAPPA، وأراضي ممر NH-44، والمناطق الصناعية STRR، وهيكلة الشراكات.',
        },
        'nishath-sultana': {
          name: 'نشاط سلطانة',
          role: 'مديرة تطوير الأعمال',
          department: 'نمو العقارات واستقطاب العملاء',
          tier: 'تطوير الأعمال',
          reportsTo: 'شيتان كومار والمدير العام',
          location: 'بنغالور، الهند',
          scopeSummary:
            'تدير علاقات المستثمرين وطلبات شراء الأراضي التجارية واستشارات قسائم Aerospace Park وشراكات التأجير المؤسسي.',
        },
        'shahid-pasha': {
          name: 'شاهد باشا',
          role: 'رئيس · السيارات الفاخرة ولوجستيات الأساطيل',
          department: 'ماهي للسيارات الفاخرة',
          tier: 'رئيس قسم',
          reportsTo: 'محمد عمران، المدير العام',
          location: 'بنغالور وعموم الهند',
          scopeSummary:
            'يشرف على استيراد السيارات الفاخرة CBU، وأساطيل الشركات، وفحص 180 نقطة، والتخليص الجمركي، والنقل المغلق.',
        },
        'sunil-g': {
          name: 'سونيل جي',
          role: 'مستشار وثائق التصدير والاستيراد والشؤون القانونية',
          department: 'مكتب الامتثال التجاري APEDA والجمارك',
          tier: 'الشؤون القانونية والتوثيق',
          reportsTo: 'محمد عمران، المدير العام ومكتب الصادرات',
          location: 'الهند وممرات التجارة الدولية',
          scopeSummary:
            'يتولى تسجيل APEDA RCMC، وشهادات الصحة النباتية، وعقود الجمارك للتصدير والاستيراد، والامتثال التنظيمي والقانوني.',
        },
      },
    },
    divisions: {
      kicker: 'القطاعات التشغيلية',
      headline: 'أقسام متخصصة تعمل بحوكمة موحدة.',
      helper: 'اختر قسماً للاطلاع على نطاق العمل ومعايير الجودة والتوفر الحالي.',
      selectedLabel: 'محدد',
      inspectLabel: 'استعراض',
      requestProposalPrefix: 'طلب عرض',
      requestProposalSuffix: '',
      items: {
        manpower: {
          name: 'حلول القوى العاملة',
          shortName: 'القوى العاملة',
          headline: 'تعبئة فرق فنية ماهرة بامتثال نظامي موثق.',
          summary:
            'نقوم باستقطاب واختبار ونشر المهندسين المعتمدين وفنيي الأنظمة الكهروميكانيكية ومشرفي المواقع وفرق المرافق بعقود تسليم مفتاح أو إدارة رواتب طويلة الأمد.',
          guarantee: 'اختبار مهني وتدقيق أمني 100%',
          coverage: 'الممرات الصناعية والمدن الكبرى في الهند والخليج',
          actionLabel: 'عرض الفرق المتاحة',
          capabilities: [
            'تعبئة كوادر MEP والإنشاءات والصناعة',
            'الرواتب النظامية والتأمينات وامتثال السلامة',
            'مشرفو مواقع مخصصون وجدولة الورديات',
            'ضمان الاستبدال خلال 48 ساعة للوظائف الحرجة',
          ],
        },
        'real-estate': {
          name: 'الاستشارات العقارية',
          shortName: 'العقارات',
          headline: 'أراضي بنغالور والأصول التجارية والمحافظ الموثقة.',
          summary:
            'انطلاقاً من مقرنا في بنغالور، الهند، نتخصص في أراضي ممر المطار المعتمدة من BIAPPA، وقسائم الفلل السكنية في Aerospace Park، والأراضي الصناعية على طريق STRR، ومزارع سفوح ناندي بتدقيق قانوني كامل.',
          guarantee: 'ملكية صافية وسندات A-Khata وRERA موثقة',
          coverage: 'بنغالور وممر NH-44 ومناطق النمو',
          actionLabel: 'استكشاف أراضي وعقارات بنغالور',
          capabilities: [
            'أراضٍ تجارية على ممر المطار NH-44 في شمال بنغالور',
            'قسائم فلل سكنية معتمدة من BIAPPA وRERA',
            'أراضٍ صناعية ولوجستية على طريق STRR في بنغالور',
            'تدقيق شامل لسندات A-Khata والتحويل العقاري',
          ],
        },
        'premium-cars': {
          name: 'السيارات الفاخرة',
          shortName: 'السيارات الفاخرة',
          headline: 'سيارات تنفيذية مستوردة ومحلية، تخليص جمركي، ونقل مغلق.',
          summary:
            'نوفر سيارات فاخرة مستوردة CBU (بمواصفات الإمارات والمملكة المتحدة وأوروبا) بالإضافة إلى سيارات الدفع الرباعي والسيدان التنفيذية المسجلة في الهند، مع إدارة الجمارك والناقلات المغلقة ونقل الملكية.',
          guarantee: 'نقل مغلق مؤمّن ومعاملات نقل ملكية واضحة',
          coverage: 'استيراد عالمي CBU · أسطول وتوصيل في عموم الهند',
          actionLabel: 'تصفح السيارات وخدمات النقل',
          capabilities: [
            'توريد سيارات مستوردة CBU والتخليص الجمركي بالموانئ',
            'سيارات دفع رباعي وMPV وسيدان تنفيذية بمواصفات هندية',
            'نقل بناقلات هيدروليكية مغلقة وإجراءات RTO',
            'فحص ميكانيكي من 180 نقطة وسجل صيانة موثق',
          ],
        },
        exports: {
          name: 'الصادرات العالمية واستيراد الفواكه المجففة',
          shortName: 'التصدير والاستيراد',
          headline: 'مورّد عالمي للخضروات الطازجة والفواكه التصديرية والفواكه المجففة المستوردة.',
          summary:
            'من خلال عملياتنا في الهند ومجموعة نجمات ذ.م.م (دبي، الإمارات)، نصدر مانجو ألفونسو والرمان والعنب والموز والخضروات الطازجة، ونستورد اللوز والفستق والكاجو والجوز وتمر المجدول بالجملة.',
          guarantee: 'سلسلة تبريد 4°C–8°C وتتبع عالمي للمصدر',
          coverage: 'الهند · دبي (الإمارات) · ممرات الشحن لدول الخليج وأوروبا',
          actionLabel: 'تصفح الصادرات والفواكه المجففة',
          capabilities: [
            'فواكه عالية الجودة للتصدير: المانجو، الرمان، العنب والموز',
            'صادرات الخضروات الطازجة: الطماطم، البصل، البامية والفلفل',
            'استيراد المكسرات والتمر: اللوز، الفستق، الكاجو وتمر المجدول',
            'شهادات APEDA والصحة النباتية والتخليص في ميناء دبي',
          ],
        },
      },
      roiCalculator: {
        kicker: 'حاسبة عائد الاستثمار للقوى العاملة',
        title: 'قدّر الوفورات السنوية مع تعبئة القوى العاملة المتكاملة من ماهي.',
        subtitle:
          'اضبط حجم القوى العاملة وفئة الفريق لقياس الوفورات المباشرة في التوظيف والاختبار المهني وإدارة الرواتب وتقليل التسرب الوظيفي.',
        headcountLabel: 'حجم القوى العاملة',
        personnelUnit: 'موظفاً',
        tierLabel: 'فئة الفريق',
        tiers: {
          facility: {
            label: 'المرافق واللوجستيات',
            note: 'فرق المستودعات والتحميل والمجمعات',
          },
          mep: {
            label: 'MEP والفنيون',
            note: 'فنيو التكييف والكهرباء والسباكة المختبرون',
          },
          engineering: {
            label: 'الهندسة وقيادة المواقع',
            note: 'المشرفون ومهندسو الجودة والمواقع',
          },
        },
        annualSavingsLabel: 'الوفورات السنوية المقدرة',
        monthlySavingsLabel: 'تخفيض التكلفة الشهرية',
        daysSavedLabel: 'توفير وقت التعبئة',
        daysUnit: 'يوماً أسرع',
        turnoverReductionLabel: 'انخفاض التسرب وإعادة العمل',
        breakdownTitle: 'تحليل الفوائد الملموسة',
        recruitmentSavingsLabel: 'وفورات التوظيف والاختبار المهني والتهيئة',
        complianceAttritionLabel: 'الرواتب النظامية وحماية وقت التوقف',
        ctaLabel: 'طلب عرض للقوى العاملة',
        benchmarkNote:
          'تقديرات مبنية على معايير عملاء ISO 9001:2015 في الهند ودول الخليج.',
        industryLabel: 'القطاع الصناعي',
        industries: {
          construction: {
            label: 'MEP والإنشاءات',
            note: 'معايير سلامة واختبار مهني عالية',
          },
          manufacturing: {
            label: 'التصنيع وخطوط CNC',
            note: 'حساسية توقف خطوط الإنتاج',
          },
          logistics: {
            label: 'الخدمات اللوجستية والمستودعات',
            note: 'مرونة الذروة ومشغلي الرافعات',
          },
          facility: {
            label: 'المرافق المؤسسية',
            note: 'أمن المجمعات وصيانة MEP',
          },
        },
        attritionLabel: 'معدل التسرب الوظيفي السنوي',
        retentionLabel: 'نسبة الاحتفاظ المستهدفة',
        horizonLabel: 'أفق المحاكاة',
        monthsUnit: 'أشهر',
        netRoiLabel: 'كفاءة العائد المتوقعة',
        chartTabCumulative: 'منحنى العائد التراكمي',
        chartTabBreakdown: 'تحليل محاور التكلفة',
        chartCumulativeTitle: 'التكلفة التراكمية وصافي وفورات العائد عبر الفترة',
        chartBreakdownTitle: 'محاور تكلفة التوظيف والتشغيل السنوية',
        seriesConventional: 'التكلفة التقليدية الداخلية',
        seriesMahiTurnkey: 'تكلفة ماهي المتكاملة',
        seriesNetSavings: 'صافي الوفورات التراكمي',
        pillarSourcing: 'الاستقطاب والاختبار',
        pillarAttrition: 'إعادة التوظيف للتسرب',
        pillarCompliance: 'الامتثال والرواتب',
        pillarDowntime: 'خسائر الشواغر والتوقف',
        projectionModelLabel: 'نموذج التوقعات',
        projectionModels: {
          aggressive: {
            label: 'التوظيف المكثف',
            note: 'تعبئة سريعة ووفر أعلى في الاستقطاب',
          },
          conservative: {
            label: 'الاستبقاء المتحفظ',
            note: 'استقرار تدريجي وتركيز على الاحتفاظ',
          },
        },
        tooltips: {
          whatIf: {
            title: 'سيناريوهات السوق الافتراضية',
            body: 'التبديل بين المتفائل والأساسي واختبار الإجهاد يعدل تلقائياً معدل التسرب ونسبة الاحتفاظ وتكلفة الاستقطاب ومضاعفات التوقف.',
          },
          projectionModel: {
            title: 'توزيع نموذج التوقعات',
            body: 'يعزز التوظيف المكثف وفورات الاستقطاب والتعبئة المبكرة (+24%)، بينما يركز الاستبقاء المتحفظ على استقرار الاحتفاظ بالموظفين وحماية الامتثال النظامي.',
          },
          industry: {
            title: 'مضاعفات التوقف ومخاطر القطاع',
            body: 'يطبق كل قطاع معاملات دقيقة لخسائر الشواغر وصرامة الاختبار المهني والامتثال، مما يرفع الوفورات في البيئات عالية الحساسية.',
          },
          headcount: {
            title: 'حجم التعبئة وتوزيع التكلفة',
            body: 'توزع الفرق الأكبر تكاليف الاختبار المهني والتعبئة الأولية عبر أعداد أكبر مع إلغاء عمولات الاستقطاب التقليدية لكل موظف.',
          },
          attrition: {
            title: 'أثر التسرب الوظيفي الأساسي',
            body: 'يزيد ارتفاع التسرب السنوي من تكاليف إعادة التوظيف والتدريب والتوقف التشغيلي في التوظيف التقليدي.',
          },
          retention: {
            title: 'أثر الاحتفاظ بالقوى العاملة (Retention)',
            body: 'رفع نسبة الاحتفاظ يخفض مباشرة إعادة التوظيف وتكرار التهيئة وتوقف الورديات، مما يعزز صافي العائد التراكمي شهرياً.',
          },
          horizon: {
            title: 'أفق التراكم الزمني',
            body: 'تُظهر الفترات الأطول (12–24 شهراً) الفجوة التراكمية المتزايدة لصافي العائد بعد تجاوز تكاليف التعبئة في الأشهر الأولى.',
          },
          tier: {
            title: 'تكلفة التعبئة وفئة المهارة',
            body: 'تحمل فئات MEP والهندسة المتخصصة تكاليف تعبئة واختبار أعلى تقليدياً، مما يرفع الوفورات المطلقة ويسرّع الجاهزية الميدانية.',
          },
        },
        whatIfLabel: 'سيناريو السوق (What-If)',
        whatIfScenarios: {
          optimistic: {
            label: 'متفائل',
            note: 'احتفاظ مرتفع وتعبئة سلسة',
          },
          baseline: {
            label: 'أساسي',
            note: 'ظروف السوق القياسية',
          },
          'stress-test': {
            label: 'اختبار إجهاد',
            note: 'شح العمالة وتقلب مرتفع',
          },
        },
        downloadReportLabel: 'تنزيل التقرير',
        downloadPdfOption: 'تقرير تنفيذي بصيغة PDF (.pdf)',
        downloadCsvOption: 'بيانات المحاكاة (.csv)',
        downloadJsonOption: 'بيانات منظمة (.json)',
        reportDownloadedLabel: 'تم تنزيل التقرير',
        resetSimulationLabel: 'إعادة ضبط المحاكاة',
        resetConfirmedLabel: 'تمت الاستعادة',
        retainedValueTitle: 'القيمة الاستثمارية المحتفظ بها (5 سنوات)',
        retainedValueSubtitle: 'مسار الاحتفاظ التراكمي بالاستثمار على مدى 5 سنوات',
        retainedValueYear5Label: 'قيمة السنة الخامسة',
        retainedValueYearPrefix: 'سنة',
        retainedValueCrossHint: 'النموذج النشط مقابل الاستراتيجية البديلة',
      },
      segmentFilter: {
        menuLabel: 'تصفية فئة الخدمات',
        all: 'جميع الخدمات',
        commercial: 'تجاري (Commercial)',
        residential: 'سكني (Residential)',
        commercialLabel: 'تجاري',
        residentialLabel: 'سكني',
        showingPrefix: 'عرض',
        offeringsSuffix: 'باقات خدمة',
        sectionTitle: 'باقات الخدمات التجارية والسكنية',
        focusActiveDivision: 'القسم النشط فقط',
        allDivisionsScope: 'جميع الأقسام',
        inspectDivision: 'استعراض القسم',
        requestProposal: 'طلب عرض سعر',
      },
    },
    catalog: {
      kicker: 'الكتالوج الرسمي لمجموعة ماهي · ماهي إنتربرايزس',
      headline: 'كتالوج مجموعة ماهي عبر جميع الأقسام التشغيلية.',
      filters: {
        all: 'جميع الأقسام',
        manpower: 'القوى العاملة',
        'real-estate': 'العقارات',
        'premium-cars': 'السيارات الفاخرة',
        exports: 'التصدير والاستيراد',
      },
      searchPlaceholder: 'ابحث في الكتالوج...',
      printCatalog: 'طباعة الكتالوج',
      showingPrefix: 'عرض',
      ofWord: 'من أصل',
      listingsWord: 'عنصر في كتالوج مجموعة ماهي',
      clearSearch: 'مسح البحث',
      noResultsTitle: 'لم يتم العثور على نتائج مطابقة',
      noResultsBody:
        'قم بتعديل فلتر القسم أو كلمة البحث، أو أرسل متطلباتك المخصصة إلى مكتب الاستشارات.',
      resetFilters: 'إعادة ضبط الفلاتر',
      scopeLocation: 'النطاق / الموقع',
      commercialBasis: 'الأساس التجاري',
      inspectSpecs: 'عرض المواصفات',
      quickQuote: 'عرض سعر سريع',
      qrButton: 'رمز QR',
      portfolioMarqueeKicker: 'معرض المحفظة والكتالوج المتحرك',
      portfolioMarqueeHint: 'مرّر المؤشر على أي بطاقة لإيقاف الحركة ومعاينة التفاصيل',
      qrModal: {
        kicker: 'بطاقة الكتالوج السريعة للجوال',
        scanHint: 'امسح الرمز بكاميرا الهاتف لفتح تفاصيل هذا العنصر ومكتب عروض الأسعار مباشرة على جهازك المحمول.',
        mobileUrlLabel: 'الرابط المباشر للعنصر',
        copyLink: 'نسخ الرابط',
        linkCopied: 'تم النسخ',
        downloadSvg: 'تحميل QR',
        quickQuoteCta: 'عرض سعر سريع',
        closeAria: 'إغلاق رمز QR للعنصر',
      },
      close: 'إغلاق',
      backToCatalog: 'العودة إلى الكتالوج',
      verifiedSpecs: 'المواصفات الموثقة',
      auditHighlights: 'أبرز نقاط التدقيق والتسليم',
      lightbox: {
        openGalleryLabel: 'فتح معرض الصور القابل للتكبير',
        viewFullscreen: 'عرض بملء الشاشة',
        zoomIn: 'تكبير',
        zoomOut: 'تصغير',
        resetZoom: 'إعادة ضبط التكبير',
        previousItem: 'العنصر السابق',
        nextItem: 'العنصر التالي',
        closeGallery: 'إغلاق معرض الصور',
        panHint: 'انقر على الصورة أو استخدم +/- للتكبير · اسحب للتحريك عند التكبير',
      },
      compare: {
        addButton: 'مقارنة',
        addedButton: 'مُضاف',
        removeAria: 'إزالة من المقارنة',
        limitReached: 'يمكن مقارنة 4 عناصر كحد أقصى',
        trayTitle: 'مقارنة عناصر الكتالوج',
        selectMoreHint: 'اختر عنصرين أو أكثر من الكتالوج للمقارنة جنباً إلى جنب',
        compareNowCta: 'مقارنة جنباً إلى جنب',
        compareSelectedCta: 'مقارنة المحدد',
        selectedCountLabel: 'محدد',
        clearAll: 'مسح الكل',
        modalTitle: 'المقارنة جنباً إلى جنب',
        modalSubtitle:
          'قارن المواصفات الموثقة والأسعار الحية بالعملة المحلية والتوفر وأبرز المزايا عبر العناصر المختارة.',
        highlightDiffs: 'الاختلافات فقط',
        sectionPricing: 'التسعير والشروط التجارية',
        sectionSpecs: 'المواصفات الموثقة',
        noDifferencesNote: 'تتطابق جميع المواصفات المشتركة عبر العناصر المحددة.',
        rowAsset: 'عنصر الكتالوج',
        rowEstimate: 'السعر / التقييم',
        rowRental: 'تعريفة الإيجار',
        rowBasis: 'الأساس التجاري',
        rowLocation: 'الموقع / النطاق',
        rowAvailability: 'التوفر',
        rowHighlights: 'المزايا الرئيسية',
        rowActions: 'الإجراءات',
        emptySlotLabel: 'اختر عنصراً',
      },
      view3d: {
        photoView: 'صورة الاستوديو',
        interactive3dView: 'عرض 3D · 360°',
        interactiveHint: 'اسحب للتدوير 360° · مرّر للتكبير',
        spinOn: 'دوران 360°',
        spinPaused: 'متوقف',
        presetHero: 'زاوية 3/4',
        presetProfile: 'جانبي',
        presetTop: 'علوي',
        presetReset: 'إعادة ضبط',
        hideControls: 'إخفاء الأدوات',
        showControls: 'إظهار الأدوات',
        finishObsidian: 'أسود أوبسيديان',
        finishPearl: 'لؤلؤي',
        finishChampagne: 'شمبانيا',
        finishGraphite: 'جرافيت',
        lightingDay: 'إضاءة نهارية',
        lightingTwilight: 'إضاءة مسائية',
        fallbackNotice: 'معاينة تفاعلية بزاوية 360°',
      },
      wishlist: {
        railLabel: 'المفضلة',
        openButton: 'قائمة المفضلة',
        saveAria: 'إضافة إلى المفضلة',
        removeAria: 'إزالة من المفضلة',
        saveButton: 'حفظ',
        savedButton: 'محفوظ',
        sidebarTitle: 'قائمة المفضلة المحفوظة',
        sidebarSubtitle: 'يتم حفظ اختياراتك محلياً في متصفحك تلقائياً.',
        savedCountSingular: 'عنصر محفوظ',
        savedCountPlural: 'عناصر محفوظة',
        localSavedNote: 'محفوظ على هذا الجهاز',
        allFilter: 'الكل',
        pinAria: 'تثبيت الشريط الجانبي مفتوحاً',
        unpinAria: 'إلغاء تثبيت الشريط الجانبي',
        pinLabel: 'تثبيت',
        pinnedLabel: 'مثبّت',
        closeAria: 'إغلاق شريط المفضلة',
        emptyTitle: 'قائمة المفضلة فارغة',
        emptyBody:
          'انقر على أيقونة القلب في أي مركبة أو عقار أو وحدة قوى عاملة أو شحنة تصدير في الكتالوج لحفظها هنا.',
        browseCatalogCta: 'تصفح الكتالوج',
        inspectCta: 'المواصفات',
        quoteCta: 'عرض سعر',
        copySummaryCta: 'نسخ القائمة',
        copiedSummaryLabel: 'تم النسخ',
        exportPdfCta: 'تصدير المفضلة كـ PDF',
        exportingPdfLabel: 'جارٍ إنشاء PDF...',
        exportedPdfLabel: 'تم تصدير PDF',
        clearAll: 'مسح الكل',
        confirmClear: 'تأكيد المسح',
        cancelClear: 'إلغاء',
        estimatedTotalLabel: 'النطاق التقديري الإجمالي',
      },
      sort: {
        label: 'ترتيب',
        ariaLabel: 'ترتيب عناصر الكتالوج',
        featured: 'الترتيب المميز',
        priceAsc: 'السعر: من الأقل إلى الأعلى',
        priceDesc: 'السعر: من الأعلى إلى الأقل',
        availability: 'التوفر: الجاهز أولاً',
        titleAsc: 'الاسم: أ إلى ي',
      },
    },
    media: {
      kicker: 'معرض فيديو مجموعة ماهي',
      headline: 'السيارات والصادرات وعمليات القوى العاملة في الميدان.',
      allVideos: 'جميع الفيديوهات',
      flightKicker: 'الشحن الجوي والنقل بالطائرات',
      flightHeadline: 'طائرات الشحن الدولية ونقل السيارات جواً والرحلات المبردة.',
      flightDescription:
        'رحلات شحن مجدولة وطائرات مستأجرة تربط بنغالور (BLR) ومومباي بدبي (DXB) للصادرات الطازجة واستيراد السيارات السريع.',
      playReel: 'تشغيل المقطع',
      pauseReel: 'إيقاف مؤقت',
    },
    trackRecord: {
      kicker: 'نتائج محققة',
      headline: 'تنفيذ قابل للقياس في التوظيف والعقارات وتسليم الأساطيل.',
      subtext:
        'يلتزم كل قسم بجداول تعبئة مكتوبة وسندات ملكية موثقة ومعايير فحص موثقة.',
      stats: {
        'years-legacy': {
          suffix: '+ عاماً',
          label: 'الخبرة المجمعة للمجموعة',
          detail: 'تنفيذ قيادي عبر ممرات الهند ودبي (الإمارات)',
        },
        'total-projects': {
          suffix: '+',
          label: 'إجمالي المشاريع المنجزة',
          detail: 'عقود قوى عاملة، صفقات أراضٍ، تسليم أساطيل وتصدير',
        },
        'active-workforce': {
          suffix: '+',
          label: 'متخصصون في الميدان',
          detail: 'مهندسون كهروميكانيكيون، موظفو مرافق ومشغلو لوجستيات',
        },
        'land-property-area': {
          suffix: ' sq ft',
          label: 'المساحات العقارية المدارة',
          detail: 'أراضي شمال بنغالور، مكاتب الفئة الممتازة ومستودعات',
        },
      },
      challenge: 'التحدي:',
      execution: 'التنفيذ:',
      result: 'النتيجة:',
      ongoingProgress: {
        kicker: 'المشاريع الجارية · مؤشرات الإنجاز',
        heading: 'نسب إنجاز مشاريع العقارات وتعبئة القوى العاملة',
        completedWord: 'مكتمل',
        items: [
          {
            id: 'mp-mep-crew',
            category: 'تعبئة القوى العاملة',
            percentage: 88,
            title: 'تعبئة فرق MEP لمشاريع الطيران في شمال بنغالور',
            metricSummary: 'تجهيز 158 / 180 مهندساً وفنياً معتمداً للتشغيل',
            stageLabel: 'المرحلة الثالثة للتأهيل',
            tone: 'emerald',
          },
          {
            id: 're-nh44-audit',
            category: 'الاستشارات العقارية',
            percentage: 92,
            title: 'تدقيق سندات A-Khata على محور NH-44 التجاري',
            metricSummary: 'اكتمال تدقيق 46 / 50 فداناً وفق BIAPPA والصكوك',
            stageLabel: 'مرحلة التسجيل النهائي',
            tone: 'gold',
          },
          {
            id: 'mp-gcc-mepc',
            category: 'تعبئة القوى العاملة',
            percentage: 76,
            title: 'تعبئة فرق MEPC وصيانة المرافق في دبي',
            metricSummary: 'اعتماد تأشيرات وسلامة 114 / 150 فنياً مختبراً مهنياً',
            stageLabel: 'نافذة التعبئة نشطة',
            tone: 'emerald',
          },
          {
            id: 're-strr-park',
            category: 'الاستشارات العقارية',
            percentage: 84,
            title: 'تحويل أراضي ومستودعات حديقة STRR اللوجستية',
            metricSummary: 'اعتماد 210,000 / 250,000 قدم مربع للتصنيف الصناعي',
            stageLabel: 'التجهيز للتسليم',
            tone: 'gold',
          },
        ],
      },
    },
    clientTestimonials: {
      kicker: 'مجموعة ماهي · قصص نجاح العملاء',
      headline: 'نتائج موثقة في التجارة العالمية والقوى العاملة والأسطول والعقارات',
      subtext:
        'يشارك شركاؤنا من المؤسسات كيف حوّلت أقسام مجموعة ماهي التحديات التشغيلية إلى موثوقية تجارية قابلة للقياس عبر الهند ودبي والممرات الدولية.',
      aggregateLabel: 'متوسط تقييم الشركاء 5.0 · 8 دراسات حالة مميزة',
      allDivisionsLabel: 'جميع الأقسام',
      filterAria: 'تصفية قصص نجاح العملاء حسب القسم',
      verifiedOutcomeLabel: 'نتيجة عميل موثقة',
      impactLabel: 'الأثر المحقق',
      timelineLabel: 'مدة التسليم',
      consultCtaPrefix: 'استشارة قسم',
      ofWord: 'من',
      prevAria: 'قصة النجاح السابقة',
      nextAria: 'قصة النجاح التالية',
      playAria: 'استئناف العرض التلقائي للقصص',
      pauseAria: 'إيقاف العرض التلقائي للقصص مؤقتاً',
      autoAdvanceLabel: 'تبديل تلقائي',
      pausedLabel: 'متوقف مؤقتاً',
      storySelectAriaPrefix: 'اختيار قصة العميل',
      stories: [
        {
          id: 'story-exports-london',
          division: 'exports',
          divisionLabel: 'الصادرات والواردات',
          rating: 5,
          headline: 'شحن جوي أسبوعي سلس للمنتجات الهندية الطازجة إلى مطار هيثرو وسبيتالفيلدز في لندن',
          quote:
            'أحدث فريق الصادرات بقيادة محمد عمران نقلة نوعية في خط توريد المنتجات الاستوائية إلى لندن. تصل شحنات البامية والفلفل الأخضر G4 وأوراق الكاري ومانجو ألفونسو من بنغالور بوثائق APEDA الكاملة والتخليص المسبق UK IPAFFS بدرجة تبريد مستقرة 5°C دون أي تلف.',
          impactMetric: '99.6% وصول طازج · برامج ULD أسبوعية إلى هيثرو',
          timeframe: '14 ساعة شحن جوي · توريد سنوي مستمر لبريطانيا',
          clientName: 'أوليفر بينيت',
          clientRole: 'رئيس مشتريات المنتجات الاستوائية',
          organization: 'ثيمز فريش بروديوس إمبورترز المحدودة',
          location: 'لندن، المملكة المتحدة',
          verifiedDate: 'نوفمبر 2026',
        },
        {
          id: 'story-exports-dubai',
          division: 'exports',
          divisionLabel: 'الصادرات والواردات',
          rating: 5,
          headline: 'تجميع سلسلة التبريد المباشر BLR–DXB وحاويات جبل علي المبردة لسوق العوير',
          quote:
            'إشراف محمد عمران المباشر على التعبئة في كارناتاكا بالتنسيق مع نجمة جروب ذ.م.م في ديرة أزال كافة العقبات في سلسلة التوريد بدبي. تعبر الشحنات الجوية اليومية والحاويات المبردة 40 قدماً بلدية دبي بسلاسة تامة وبأعلى معايير الفرز.',
          impactMetric: '0 تأخير جمركي · قياس تبريد موثق 4°C–6°C',
          timeframe: 'ممر BLR–DXB على مدار العام',
          clientName: 'خالد السويدي',
          clientRole: 'مدير المشتريات',
          organization: 'الإمارات العوير فريش تريدينغ ذ.م.م',
          location: 'دبي، الإمارات العربية المتحدة',
          verifiedDate: 'نوفمبر 2026',
        },
        {
          id: 'story-exports-1',
          division: 'exports',
          divisionLabel: 'الصادرات والواردات',
          rating: 5,
          headline: 'صفر تلف في سلسلة التبريد عبر 140 حاوية مبردة سنوياً إلى دبي',
          quote:
            'قبل شراكتنا مع ماهي إنتربرايزس، واجهت سلسلة متاجرنا في الخليج تبايناً في الفرز وتأخيراً في التخليص الجمركي بسوق العوير. طبّقت ماهي بروتوكولات التبريد المسبق في المزرعة وفحوصات الصحة النباتية وجدولة الشحن المبرد من بنغالور—ما خفّض المرتجعات إلى شبه الصفر وضاعف حجم التوريد.',
          impactMetric: '99.4% وصول طازج · 140 حاوية مبردة / سنة',
          timeframe: '12 شهراً · عقد سنوي مستمر',
          clientName: 'راشد المنصور',
          clientRole: 'مدير مشتريات المنتجات الطازجة',
          organization: 'كريسنت غلف هايبرماركتس ذ.م.م',
          location: 'دبي، الإمارات العربية المتحدة',
          verifiedDate: 'مارس 2026',
        },
        {
          id: 'story-manpower-1',
          division: 'manpower',
          divisionLabel: 'توريد القوى العاملة',
          rating: 5,
          headline: 'تعبئة 180 فنياً مختبراً مهنياً في أعمال MEP خلال 21 يوماً فقط',
          quote:
            'عندما تسارع جدول توسعة مجمعنا الصناعي الآلي، قدّرت الوكالات الإقليمية فترة انتظار تصل إلى ثلاثة أشهر. نفّذ قسم ماهي للقوى العاملة الاختبارات العملية والفحوصات الطبية وإجراءات الرواتب القانونية لـ 180 كهربائياً ولحاماً وفني تكييف معتمد دون أي تأخير في الورديات.',
          impactMetric: '180 فنياً معتمداً · 98.6% استبقاء خلال 12 شهراً',
          timeframe: 'تعبئة خلال 21 يوماً · اتفاقية متعددة السنوات',
          clientName: 'فيكراماديتيا كولكارني',
          clientRole: 'نائب الرئيس لعمليات المصانع',
          organization: 'ديكان بريسيجن موبيليتي سيستمز',
          location: 'بنغالور، الهند',
          verifiedDate: 'فبراير 2026',
        },
        {
          id: 'story-real-estate-1',
          division: 'real-estate',
          divisionLabel: 'الاستشارات العقارية',
          rating: 5,
          headline: 'تسليم مركز لوجستي من الفئة A بمساحة 124,000 قدم مربع موثق الملكية في موعده',
          quote:
            'غالباً ما يتعثر الاستحواذ على أراضٍ صناعية مطابقة للمواصفات في ممرات شمال بنغالور بسبب تدقيق الصكوك وموافقات التصنيف. أنجزت ماهي للعقارات تدقيق خلو من النزاعات لـ 30 عاماً ومواءمة RERA وهيكلة الإيجار المؤسسي قبل الموعد بستة أسابيع.',
          impactMetric: '124,000 قدم مربع قيد التشغيل · اعتماد 100% RERA والدفاع المدني',
          timeframe: '14 أسبوعاً استشارات شاملة',
          clientName: 'أنانيا ديشموك',
          clientRole: 'رئيسة البنية التحتية والتوسع',
          organization: 'ميريديان كولد لوجيستكس الخاصة المحدودة',
          location: 'ممر شمال بنغالور، الهند',
          verifiedDate: 'يناير 2026',
        },
        {
          id: 'story-premium-cars-1',
          division: 'premium-cars',
          divisionLabel: 'السيارات الفاخرة',
          rating: 5,
          headline: 'تجهيز أسطول من 14 سيارة تنفيذية فاخرة مفحوصة بالكامل خلال 48 ساعة',
          quote:
            'استضافة الوفود الزائرة وأعضاء مجالس الإدارة بين بنغالور ودبي تطلبت سيارات سيدان فاخرة ودفع رباعي متطابقة بسجلات صيانة موثقة. وفّرت ماهي للسيارات الفاخرة 14 مركبة مفحوصة متعدد النقاط مع سائقين محترفين ونقل تأمين متكامل في أقل من 48 ساعة.',
          impactMetric: '14 مركبة أسطول تنفيذي · التزام بالوقت 100%',
          timeframe: 'إرسال سريع خلال 48 ساعة · أسطول متعاقد',
          clientName: 'كارثيك سوبرامانيام',
          clientRole: 'رئيس الشؤون الإدارية',
          organization: 'فانغارد سوفرين أدفايزري بارتنرز',
          location: 'بنغالور ودبي',
          verifiedDate: 'فبراير 2026',
        },
        {
          id: 'story-exports-2',
          division: 'exports',
          divisionLabel: 'الصادرات والواردات',
          rating: 5,
          headline: 'تخليص جوي فوري لمانجو ألفونسو والتوابل في نفس اليوم إلى الدوحة وجدة',
          quote:
            'تفقد المنتجات الموسمية الفاخرة قيمتها التسويقية بالساعة عند تعطل وثائق التصدير. تولّت مجموعة ماهي تتبع APEDA وشهادات مختبرات بقايا المبيدات والشحن الجوي المبرد مباشرة من مزارع كارناتاكا إلى محطاتنا في الدوحة وجدة.',
          impactMetric: '+62% تحسن هامش التجزئة · 18 ساعة من المزرعة إلى المتجر',
          timeframe: 'موسم التصدير الذروة · 2025–2026',
          clientName: 'فيصل الحربي',
          clientRole: 'الشريك الإداري لواردات الأغذية',
          organization: 'شركة البحر لتجارة المنتجات الفاخرة',
          location: 'جدة، المملكة العربية السعودية',
          verifiedDate: 'مارس 2026',
        },
        {
          id: 'story-manpower-2',
          division: 'manpower',
          divisionLabel: 'توريد القوى العاملة',
          rating: 5,
          headline: 'فريق صيانة مرافق بصفر حوادث عبر 3 مجمعات مستشفيات كبرى',
          quote:
            'تتطلب البنية التحتية للرعاية الصحية تغطية منضبطة للورديات وموظفين مدققي الخلفيات وتدقيق امتثال صارم. على مدى عامين من الشراكة، حافظت ماهي للقوى العاملة على استمرارية الورديات بنسبة 100% في فرق الهندسة الطبية والمرافق دون أي حادث سلامة.',
          impactMetric: '100% استمرارية الورديات · 0 حوادث سلامة في 24 شهراً',
          timeframe: '24 شهراً · عقد مؤسسي مستمر',
          clientName: 'د. ميرا راغافان',
          clientRole: 'مديرة البنية التحتية للمستشفيات',
          organization: 'شبكة سوريا الصحية متعددة التخصصات',
          location: 'بنغالور، الهند',
          verifiedDate: 'يناير 2026',
        },
      ],
    },
    reviews: {
      kicker: 'www.mahi-group.com · آراء عملاء موثقة',
      headline: '24 تقييم خمس نجوم من العملاء عبر جميع الخدمات',
      subtext:
        'تقييمات 5.0 موثقة من مستوردي الخضروات والفواكه العالميين ومشتري السيارات التنفيذية ومديري المصانع والشركات العقارية.',
      verifiedBadge: 'تقييمات 5 نجوم موثقة',
      allServices: 'جميع الخدمات',
      showingPrefix: 'عرض',
      ofWord: 'من',
      fiveStarWord: 'تقييمات خمس نجوم',
      showFeatured: 'عرض أبرز 6 تقييمات',
      viewAll: 'عرض الكل',
      collapse: 'طي إلى 6 تقييمات مميزة',
      showAll: 'عرض جميع',
    },
    certificates: {
      kicker: 'مجموعة ماهي · الجودة والامتثال والتقدير',
      headline: 'الشهادات الرسمية وجوائز الجودة والتقدير — ماهي إنتربرايزس',
      subtext:
        'تعمل جميع أقسام ماهي إنتربرايزس ومجموعة ماهي وفق شهادة ISO 9001:2015 واعتماد الجودة وجوائز التميز وشهادات التقدير التجارية في بنغالور (الهند) ودبي (الإمارات).',
      filterAll: 'جميع الشهادات (8)',
      filterAppreciation: 'شهادات التقدير (3)',
      filterAwards: 'جوائز التميز (3)',
      filterCompliance: 'ISO والجودة (2)',
      print: 'طباعة',
      galleryTitle: 'معرض وثائق المؤسسة',
      gallerySubtitle:
        'مرّر المؤشر أو ركّز على أي بطاقة شهادة لمعاينة تواريخ الاعتماد والإصدار والصلاحية بدقة.',
      issuedLabel: 'تاريخ الإصدار والاعتماد',
      validUntilLabel: 'تاريخ الانتهاء / الصلاحية',
      statusActiveLabel: 'شهادة سارية ومعتمدة',
      clickToInspectHint: 'انقر لفتح الشهادة الكاملة',
    },
    vegCerts: {
      kicker: 'www.mahi-group.com · شهادة ISO 9001:2015 لماهي إكسبورتس وجوائز التصدير',
      headline: 'شهادة ISO 9001:2015 لماهي إكسبورتس وشهادات تصدير الخضروات',
      requestQuote: 'طلب عرض سعر لتصدير الخضروات',
      inspectOfficial: 'عرض الشهادة الرسمية',
      printPdf: 'طباعة / حفظ PDF',
      operationsMap: {
        kicker: 'ممر عمليات التصدير العالمية',
        headline: 'شبكة الشحن الجوي والتبريد: الهند · دبي · لندن',
        subtext:
          'عمليات شحن جوي وبحري مبردة مباشرة تربط محطة الفرز في الهند بمقرنا الرئيسي في دبي وبوابة التوزيع في لندن.',
        mapAlt:
          'خريطة عمليات تفاعلية عالمية تربط الهند ودبي ولندن',
        allCorridors: 'الممر العالمي',
        zoomIn: 'تكبير الخريطة',
        zoomOut: 'تصغير الخريطة',
        resetView: 'إعادة ضبط العرض العالمي',
        selectedHubBadge: 'مركز العمليات النشط',
        hoursLabel: 'ساعات العمل التشغيلية',
        addressLabel: 'المقر / المركز',
        directDeskLabel: 'مكتب الاتصال',
        localContactsLabel: 'أرقام الاتصال المحلية',
        primaryLineLabel: 'المكتب الرئيسي',
        secondaryLineLabel: 'مكتب الشحن',
        liveTimeLabel: 'التوقيت المحلي',
        openNowLabel: 'مفتوح الآن',
        afterHoursLabel: 'خارج أوقات الدوام',
        closePopover: 'إغلاق تفاصيل المكتب',
        transitLabel: 'الممر الجوي',
        interactiveHint: 'انقر على أي علامة على الخريطة لعرض ساعات العمل وأرقام الاتصال · اسحب للاستكشاف',
        hubs: {
          bangalore: {
            title: 'الهند',
            role: 'المقر الرئيسي للتعبئة وفرز الجودة',
            detail: 'مركز الفرز في الهند، وفحص APEDA، والشحن الجوي الدولي.',
            transit: 'BLR ↔ DXB · 4 ساعات و5 دقائق شحن مبرد',
            hours: '09:30 – 19:00 IST (الإثنين–السبت)',
          },
          dubai: {
            title: 'دبي، الإمارات',
            role: 'مجموعة نجمات ذ.م.م · مركز لوجستيات الخليج',
            detail: 'المقر الرئيسي في ديرة، وغرف التبريد، والتخليص الجمركي، واستيراد المكسرات.',
            transit: 'DXB ↔ LHR · 7 ساعات و20 دقيقة شحن جوي',
            hours: '09:00 – 18:30 GST (الإثنين–السبت)',
          },
          london: {
            title: 'لندن، المملكة المتحدة',
            role: 'البوابة الأوروبية للشحن الجوي',
            detail: 'توصيل مباشر للخضروات الطازجة والفواكه المبردة إلى بريطانيا وأوروبا.',
            transit: 'BLR / DXB → LHR · إرساليات ULD يومية',
            hours: '08:00 – 17:30 GMT/BST (الإثنين–السبت)',
          },
        },
      },
    },
    brochure: {
      kicker: 'www.mahi-group.com · الملف التعريفي 2026',
      headline: 'تحميل كتيب مجموعة ماهي الهند (PDF)',
      description:
        'شارك كتيبنا التنفيذي الكامل المكون من 3 صفحات مع فريق المشتريات أو العقارات أو الإدارة—ويشمل أراضي شمال بنغالور، واتفاقيات القوى العاملة، واستيراد السيارات الفاخرة، والشحن الجوي، وشهادات ISO 9001:2015.',
      highlights: [
        'ملخص تنفيذي لعمليات الهند (بنغالور) ودبي (مجموعة نجمات ذ.م.م)',
        'أراضي NH-44 التجارية وقسائم الفلل في Aerospace Park والأراضي الصناعية STRR',
        'أسطول السيارات المستوردة CBU والمحلية مع الشحن المغلق والجوي',
        'صادرات المنتجات الطازجة واستيراد الفواكه المجففة والشحن الجوي المبرد وجوائز ISO',
      ],
      editionLabel: 'PDF · 3 صفحات · جاهز للطباعة A4',
      downloadBtn: 'تحميل كتيب مجموعة ماهي الهند (PDF)',
      downloadedBtn: 'تم تحميل كتيب مجموعة ماهي الهند',
      preparingBtn: 'جارٍ تجهيز كتيب مجموعة ماهي الهند...',
      instantNote: 'ملف PDF فوري · جاهز للبريد الإلكتروني والطباعة',
      printDossier: 'طباعة الملف التعريفي',
      interactiveTitle: 'الكتيب المؤسسي التفاعلي لمجموعة ماهي',
      tabs: {
        overview: '01. الملف التعريفي والصور',
        divisions: '02. أقسام الأعمال والخريطة',
        contacts: '03. المكاتب ودليل الاتصال',
      },
    },
    careers: {
      kicker: 'الوظائف في مجموعة ماهي · بنغالور ودبي',
      headline: 'انضم إلى فرق الهندسة والعقارات والسيارات والتجارة العالمية لدينا.',
      subtext:
        'تصفح الوظائف المتاحة في ماهي إنتربرايزس (بنغالور، الهند) ومجموعة نجمات ذ.م.م (دبي، الإمارات). قدّم عبر الإنترنت أو أرسل سيرتك الذاتية إلى info@mahi-group.com.',
      applyForJobsCta: 'التقديم على الوظائف',
      allOpenings: 'جميع الوظائف',
      openRolesCount: 'وظائف متاحة',
      applyRoleCta: 'التقديم للوظيفة',
      emailCvCta: 'إرسال السيرة الذاتية إلى info@mahi-group.com',
    },
    consultation: {
      kicker: 'مكتب الاستشارات المباشر',
      headline: 'ابدأ محادثة مباشرة مع رئيس القسم المختص.',
      description:
        'أرسل احتياجات القوى العاملة، أو معايير شراء العقارات، أو طلب تصدير الخضروات، أو استيراد ونقل السيارات الفاخرة. يرد رؤساء الأقسام خلال يوم عمل واحد.',
      leadershipLine: 'الخط المباشر للقيادة',
      liveChatDesk: 'مكتب المحادثة المباشرة',
      officialWebsite: 'الموقع الرسمي:',
      dubaiOffice: 'المقر الرئيسي في دبي (الإمارات)',
      indiaOffice: 'فرع الهند (بنغالور)',
      formTitle: 'طلب استشارة قسم',
      fullName: 'الاسم الكامل',
      organization: 'الشركة / المؤسسة',
      email: 'البريد الإلكتروني',
      phone: 'رقم الهاتف',
      division: 'القسم المطلوب',
      timeline: 'الجدول الزمني المستهدف',
      requirements: 'تفاصيل الطلب',
      responseSla: 'رد مباشر خلال يوم عمل واحد.',
      submitBtn: 'إرسال طلب الاستشارة',
      confirmedTitle: 'تم تسجيل طلب الاستشارة بنجاح',
      submitAnother: 'إرسال استفسار آخر',
      calendar: {
        sectionTitle: 'احجز موعداً مباشراً مع رئيس القسم المختص',
        includeSlotLabel: 'حجز موعد استشارة',
        assignedLeadLabel: 'رئيس القسم المسؤول',
        selectDateLabel: 'اختر يوم العمل (الإثنين–السبت)',
        selectTimeLabel: 'المواعيد المتاحة (30 دقيقة)',
        meetingModeLabel: 'طريقة الاجتماع',
        modes: {
          phone: 'مكالمة هاتفية',
          office: 'لقاء بالمكتب',
        },
        bookedTag: 'محجوز',
        selectedSummaryPrefix: 'الموعد المحدد:',
        downloadIcsLabel: 'إضافة للتقويم (.ics)',
        icsDownloadedLabel: 'تم تنزيل دعوة التقويم',
        appointmentConfirmedLabel: 'موعد الاستشارة المؤكد',
        skipNote:
          'حجز الموعد اختياري—فعّل خيار "حجز موعد استشارة" إذا كنت تفضل تحديد وقت مباشر للمكالمة أو الاجتماع.',
        prevMonthAria: 'الشهر السابق',
        nextMonthAria: 'الشهر التالي',
      },
      qrCard: {
        kicker: 'رمز QR للاتصال المباشر بالجوال',
        subtitle: 'امسح بالكاميرا لحفظ بطاقة التواصل vCard',
        scanHint: 'يتحدّث تلقائياً حسب رئيس القسم المختار',
        saveVcard: 'حفظ بطاقة التواصل (.vcf)',
        vcardSaved: 'تم تنزيل البطاقة',
        qrAriaPrefix: 'رمز QR قابل للمسح لـ',
      },
      websiteQr: {
        kicker: 'رمز QR للموقع الكامل',
        scanHint: 'امسح لفتح الموقع الكامل',
        title: 'مجموعة ماهي — الموقع الرسمي',
        subtitle: 'وصول فوري عبر الجوال لجميع الأقسام والكتالوج والشهادات وجهات الاتصال.',
        copyLink: 'نسخ رابط الموقع',
        copiedLink: 'تم نسخ الرابط',
        downloadQr: 'تنزيل رمز QR (.svg)',
        qrAria: 'رمز QR قابل للمسح لموقع مجموعة ماهي الكامل',
      },
    },
    footer: {
      description:
        'مجموعة ماهي (ماهي إنتربرايزس) — مجموعة عمليات متعددة الأقسام متخصصة في القوى العاملة الصناعية، والصادرات العالمية، والعقارات الموثقة، والسيارات الفاخرة.',
      divisionsHeading: 'الأقسام',
      quickLinksHeading: 'روابط سريعة',
      navigationHeading: 'التنقل',
      quickLinks: {
        roiCalculator: 'حاسبة عائد القوى العاملة',
        careers: 'الفرص الوظيفية',
        consultationDesk: 'مكتب الاستشارات',
        applyJobs: 'التقديم للوظائف',
        brochureSection: 'الكتيب المؤسسي',
        certifications: 'شهادات الأيزو والجودة',
      },
      liveChat: 'المحادثة المباشرة',
      downloadBrochure: 'تحميل كتيب مجموعة ماهي الهند (PDF)',
      copyright: '© 2026 مجموعة ماهي (ماهي إنتربرايزس). جميع الحقوق محفوظة.',
      tagline: 'القوى العاملة · الصادرات · العقارات · السيارات الفاخرة',
      indiaOfficeLabel: 'مكتب الهند:',
      followUs: 'تابعونا',
      followUsSubtext: 'تواصلوا مع مجموعة ماهي عبر قنواتنا الرسمية',
      timeZones: {
        title: 'المناطق الزمنية للعمليات العالمية',
        subtitle: 'التوقيت المحلي المباشر عبر مكاتب الهند والإمارات والمملكة المتحدة',
        openLabel: 'المكتب متاح',
        hubs: {
          bangalore: { city: 'بنغالور', role: 'المقر الهندي' },
          dubai: { city: 'دبي', role: 'مجموعة نجمات ذ.م.م' },
          london: { city: 'لندن', role: 'البوابة الأوروبية' },
        },
      },
    },
    chat: {
      title: 'المحادثة المباشرة لمجموعة ماهي',
      openLabel: 'فتح المحادثة المباشرة',
      closeLabel: 'إغلاق المحادثة المباشرة',
      phonePlaceholder: 'رقم هاتفك / للاتصال بك (اختياري)',
      messagePlaceholder: 'اكتب رسالتك لمكتبنا...',
      sendLabel: 'إرسال رسالة المحادثة المباشرة',
    },
    whatsapp: {
      buttonLabel: 'WhatsApp Us',
      ariaLabel: 'تواصل مع مجموعة ماهي عبر واتساب',
      generalFocus: 'القوى العاملة أو العقارات أو السيارات الفاخرة أو الصادرات العالمية',
      messageTemplate:
        'مرحباً مجموعة ماهي، أود الاستفسار بخصوص {division}. يرجى مشاركة التفاصيل ومواعيد الاستشارة المتاحة.',
    },
    toast: {
      dismissLabel: 'إغلاق الإشعار',
      inquiryBadge: 'استفسار حديث',
      milestoneBadge: 'إنجاز خدمة',
      items: [
        {
          division: 'real-estate',
          kind: 'inquiry',
          title: 'استفسار أرض NH-44 شمال بنغالور',
          detail: 'تمت جدولة معاينة قطعة أرض تجارية بصك A-Khata في بنغالور.',
          timeAgo: 'منذ 4 دقائق',
        },
        {
          division: 'exports',
          kind: 'milestone',
          title: 'شحنة مبردة BLR–DXB',
          detail: 'تخليص وشحن 14 طن خضروات طازجة ومانجو ألفونسو إلى دبي.',
          timeAgo: 'منذ 18 دقيقة',
        },
        {
          division: 'premium-cars',
          kind: 'milestone',
          title: 'تسليم سيارة فاخرة مغلق',
          detail: 'اكتمال فحص 180 نقطة ونقل ملكية لاند كروزر مستوردة CBU.',
          timeAgo: 'منذ 32 دقيقة',
        },
        {
          division: 'manpower',
          kind: 'inquiry',
          title: 'طلب فريق كهروميكانيك صناعي',
          detail: 'طلب 45 فني تكييف وكهرباء معتمدين لمشروع في بيون.',
          timeAgo: 'منذ ساعة',
        },
        {
          division: 'exports',
          kind: 'milestone',
          title: 'تخليص استيراد فواكه مجففة',
          detail: 'وصول شحنة فستق وتمر مجدول عبر مجموعة نجمات ذ.م.م.',
          timeAgo: 'منذ ساعتين',
        },
      ],
    },
    currency: {
      switcherLabel: 'عملة التقدير',
      switcherAria: 'اختر عملة عرض التقديرات الاسترشادية',
      indicativeEstimate: 'التقدير الاسترشادي',
      consultationHeading: 'نطاق التقدير التجاري الاسترشادي',
      consultationDivisionPrefix: 'متوسط القسم:',
      consultationSelectedPrefix: 'العنصر المختار:',
      careersScopeNote:
        'تُراجع طلبات التوظيف بشفافية وفقاً للمستوى المهني والخبرة ومقر العمل في بنغالور أو دبي.',
      conversionBasisPrefix: 'السعر الاسترشادي',
      receiptEstimateLabel: 'التقدير التجاري المختار',
      toggleAria: 'تبديل عملة الأسعار بين الروبية الهندية (INR) والدولار الأمريكي (USD)',
      inrLabel: 'INR (₹)',
      usdLabel: 'USD ($)',
      localBadge: 'محلية',
      useLocalCta: 'استخدام المحلية',
      autoDetectedHint: 'عملة محلية مكتشفة تلقائياً',
      moreCurrenciesLabel: 'عملات إضافية',
      pricingShowcaseKicker: 'الأسعار الحية بالعملة العالمية · العقارات والمركبات',
      pricingShowcaseTitle: 'باقات الاستشارات العقارية وتأجير المركبات الفاخرة',
      pricingShowcaseSubtitle:
        'اعرض الأسعار الحية بعملتك المحلية أو بدّل بين INR وUSD وAED وGBP وEUR لمقارنة رسوم الاستشارات العقارية وتعريفات تأجير السيارات الفاخرة.',
      realEstateGroupTitle: 'باقات الاستشارات العقارية',
      vehicleRentalGroupTitle: 'تأجير المركبات الفاخرة والأسطول التنفيذي',
      packageEstimateLabel: 'الرسوم / التعريفة التقديرية',
      rentalRateLabel: 'تعريفة الإيجار',
      bookPackageCta: 'استفسر عن الباقة',
      units: {
        monthlyContract: 'شهرياً',
        outrightValue: 'القيمة الاسترشادية للأصل',
        annualLease: 'سنوياً (إيجار)',
        unitPrice: 'للسيارة الواحدة',
        transferFee: 'لكل عملية نقل / تخليص',
        exportLot: 'لكل حاوية / شحنة',
        airFreightLot: 'لكل شحنة جوية',
        customScope: 'نطاق متعدد الأقسام',
        advisoryRetainer: 'باقة استشارية',
        dailyRental: 'يومياً (8 ساعات / 80 كم)',
        monthlyRental: 'شهرياً (تأجير مع سائق)',
      },
    },
    voiceNav: {
      buttonLabel: 'صوت',
      startAria: 'بدء أوامر التنقل الصوتي (Alt+V)',
      stopAria: 'إيقاف الاستماع للأوامر الصوتية',
      listeningTitle: 'التنقل الصوتي نشط',
      listeningPrompt: 'انطق اسم القسم مثل "Consultation" أو "Portfolio" أو "Divisions" أو "Careers".',
      unsupportedNotice: 'التعرف الصوتي غير مدعوم في هذا المتصفح. يمكنك اختيار القسم مباشرة أدناه:',
      permissionDenied: 'تم رفض إذن الميكروفون. يرجى السماح بالوصول أو اختيار قسم أدناه:',
      unrecognizedPrefix: 'المسموع:',
      navigatingPrefix: 'الانتقال إلى',
      sampleCommandsLabel: 'الأوامر الصوتية المدعومة',
      closeAria: 'إغلاق لوحة التنقل الصوتي',
      commands: {
        consultation: 'Consultation',
        portfolio: 'Portfolio',
        divisions: 'Divisions',
        testimonials: 'Testimonials',
        operations: 'Operations',
        careers: 'Careers',
        darkMode: 'Dark Mode',
      },
    },
    readingProgress: {
      readingLabel: 'القسم الحالي',
      sectionOfWord: 'من',
      progressAria: 'مؤشر التقدم في قراءة القسم',
      minReadSuffix: 'دقائق قراءة',
      minLeftSuffix: 'دقائق متبقية',
      lessThanMinLeft: 'أقل من دقيقة',
      compactMinSuffix: 'د',
      readingTimeAriaPrefix: 'وقت القراءة التقديري:',
      sections: {
        leadership: 'رسالة المدير العام',
        departmentLeadership: 'قيادة الأقسام',
        teamDirectory: 'دليل فريق العمليات',
        divisions: 'أقسام الأعمال',
        portfolio: 'المحفظة والكتالوج',
        media: 'مقاطع العمليات الميدانية',
        trackRecord: 'سجل الإنجازات ودراسات الحالة',
        operationsMap: 'خريطة العمليات (بنغالور والعالم)',
        testimonials: 'قصص نجاح العملاء',
        reviews: 'تقييمات العملاء الموثقة',
        isoCerts: 'شهادة ISO 9001:2015 والجوائز',
        exportCerts: 'شهادات التصدير وخريطة الممر',
        brochure: 'الكتيب المؤسسي والملف التعريفي',
        careers: 'الوظائف في مجموعة ماهي',
        qrAccess: 'الوصول السريع عبر QR',
        contact: 'مكتب الاستشارات',
      },
    },
    accessibility: {
      buttonLabel: 'إمكانية الوصول',
      openAria: 'فتح عناصر التحكم في إمكانية الوصول (Alt+A)',
      closeAria: 'إغلاق عناصر التحكم في إمكانية الوصول',
      panelTitle: 'إعدادات القراءة والوصول',
      panelSubtitle: 'حجم الخط ووضع التباين العالي',
      fontSizeLabel: 'حجم الخط',
      decreaseAria: 'تصغير حجم الخط',
      increaseAria: 'تكبير حجم الخط',
      scaleLabels: ['100%', '112%', '125%', '138%'],
      highContrastLabel: 'وضع التباين العالي',
      highContrastDesc: 'ألوان عالية التباين وحدود واضحة لتسهيل القراءة',
      highContrastOn: 'مفعّل',
      highContrastOff: 'متوقف',
      resetLabel: 'إعادة ضبط',
      shortcutHint: 'الاختصار: Alt+A',
      statusFontUpdated: 'تم ضبط حجم الخط على',
      statusContrastEnabled: 'تم تفعيل وضع التباين العالي',
      statusContrastDisabled: 'تم إيقاف وضع التباين العالي',
      statusReset: 'تمت إعادة ضبط إعدادات الوصول إلى الافتراضي',
    },
    quickLinks: {
      triggerLabel: 'روابط سريعة',
      openAria: 'فتح قائمة التنقل السريع بين الأقسام (Alt+Q)',
      closeAria: 'إغلاق قائمة الروابط السريعة',
      menuTitle: 'روابط سريعة',
      menuSubtitle: 'انتقال مباشر إلى أقسام الموقع',
      topLabel: 'الأعلى · نظرة عامة',
      shortcutHint: 'Alt+Q',
    },
    qrSection: {
      kicker: 'وصول فوري عبر الهاتف',
      heading: 'امسح رمز QR للكتيب التعريفي والتواصل المباشر',
      subheading:
        'وجّه كاميرا هاتفك الذكي لفتح الكتيب المؤسسي لمجموعة ماهي، أو تنزيل ملف PDF، أو الانتقال مباشرة إلى صفحة الاستشارات والتواصل.',
      brochureCard: {
        badge: 'الكتيب المؤسسي',
        title: 'الكتيب الرقمي وملف PDF التعريفي',
        description:
          'بدّل بين عرض الكتيب التفاعلي أو تنزيل ملف PDF مباشرة للمشاركة الفورية عبر الهاتف.',
        modeViewLabel: 'الكتيب التفاعلي',
        modePdfLabel: 'تنزيل PDF مباشرة',
        scanHintView: 'يفتح قسم الكتيب على الهاتف',
        scanHintPdf: 'ينزّل ملف PDF المؤسسي لعام 2026 تلقائياً',
        qrAria: 'رمز QR قابل للمسح الضوئي لفتح الكتيب المؤسسي لمجموعة ماهي',
        openBrochureBtn: 'فتح الكتيب',
        downloadPdfBtn: 'تنزيل PDF',
        copyLinkBtn: 'نسخ الرابط',
        copiedLinkBtn: 'تم النسخ',
        downloadQrBtn: 'حفظ QR SVG',
      },
      contactCard: {
        badge: 'التواصل ومكتب الاستشارات',
        title: 'صفحة التواصل السريع وبطاقة الاتصال',
        description:
          'اختر أي قسم من أقسام مجموعة ماهي للانتقال مباشرة إلى نموذج التواصل عبر الهاتف أو حفظ بطاقة vCard.',
        deskLabel: 'اختر القسم',
        modePageLabel: 'رابط صفحة التواصل',
        modeVcardLabel: 'حفظ جهة الاتصال (vCard)',
        scanHintPage: 'يفتح نموذج التواصل عبر الهاتف للقسم المحدد',
        scanHintVcard: 'يحفظ الهاتف والبريد الإلكتروني والعنوان في جهات الاتصال',
        qrAriaPrefix: 'رمز QR قابل للمسح الضوئي للتواصل مع',
        openContactBtn: 'فتح صفحة التواصل',
        saveVcfBtn: 'حفظ .vcf',
        vcfSavedBtn: 'تم حفظ .vcf',
        copyLinkBtn: 'نسخ الرابط',
        copiedLinkBtn: 'تم النسخ',
        downloadQrBtn: 'حفظ QR SVG',
        desks: {
          'multi-division': 'المقر · جميع الأقسام',
          manpower: 'القوى العاملة',
          'real-estate': 'العقارات',
          'premium-cars': 'السيارات الفاخرة',
          exports: 'الصادرات والفواكه المجففة',
        },
      },
    },
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: TranslationBundle;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window === 'undefined') return 'en';
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'hi' || stored === 'ar') return stored;
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [language]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === 'en' || event.newValue === 'hi' || event.newValue === 'ar') {
        setLanguageState(event.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setLanguage = (lang: Language) => setLanguageState(lang);
  const toggleLanguage = () =>
    setLanguageState((prev) => (prev === 'en' ? 'hi' : prev === 'hi' ? 'ar' : 'en'));

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
