import type { Language } from '../i18n/LanguageContext';
import type { PriceAlertFrequency, PriceAlertScope } from '../utils/priceDropAlerts';

export type VehicleTierTabId =
  | 'all'
  | 'ultra-luxury'
  | 'luxury-suvs'
  | 'executive-sedans'
  | 'performance-coupes';

export interface PriceAlertCopyBundle {
  triggerLabel: string;
  triggerActiveLabel: string;
  kicker: string;
  title: string;
  confirmedTitle: string;
  subtitle: string;
  monitoredCountLabel: (count: number) => string;
  emailLabel: string;
  emailPlaceholder: string;
  nameLabel: string;
  namePlaceholder: string;
  scopeLabel: string;
  scopes: Record<PriceAlertScope, string>;
  pickVehiclesLabel: string;
  tierTabsLabel: string;
  tierTabs: Record<VehicleTierTabId, string>;
  selectTierBtn: string;
  clearTierBtn: string;
  tierModelsCount: (count: number) => string;
  tierEmptyLabel: string;
  tierClickHint: string;
  reducedTag: string;
  thresholdLabel: string;
  thresholds: Record<5 | 10 | 15, string>;
  frequencyLabel: string;
  frequencies: Record<PriceAlertFrequency, string>;
  submitBtn: string;
  updateBtn: string;
  submittingBtn: string;
  cancelBtn: string;
  closeBtn: string;
  doneBtn: string;
  editBtn: string;
  addAnotherBtn: string;
  exportCsvBtn: string;
  exportedCsvBtn: string;
  exportCsvTitle: string;
  exportCsvSuccessDetail: (count: number, filename: string) => string;
  importCsvBtn: string;
  importCsvTitle: string;
  importCsvSuccessDetail: (imported: number, skipped: number) => string;
  importCsvErrorEmpty: string;
  importCsvErrorSize: string;
  activeCountLabel: (count: number) => string;
  priceDropBadgeAria: (count: number) => string;
  reductionsDetectedTitle: (count: number) => string;
  reductionsDetectedSubtitle: string;
  markReviewedBtn: string;
  savedAlertsListLabel: string;
  unsubscribeBtn: string;
  unsubscribingBtn: string;
  confirmedHeading: string;
  confirmedBody: string;
  confirmedOfflineNote: string;
  subscriptionIdLabel: string;
  emailSummaryLabel: string;
  coverageLabel: string;
  thresholdSummaryLabel: string;
  cadenceSummaryLabel: string;
  emailToggleTitle: string;
  emailToggleEnabledDesc: string;
  emailTogglePausedDesc: string;
  emailToggleOnBadge: string;
  emailToggleOffBadge: string;
  emailAlertsSummaryLabel: string;
  emailAlertsActiveText: string;
  emailAlertsPausedText: string;
  smsPhoneLabel: string;
  smsPhonePlaceholder: string;
  smsToggleTitle: string;
  smsToggleEnabledDesc: string;
  smsToggleDisabledDesc: string;
  smsToggleOnBadge: string;
  smsToggleOffBadge: string;
  smsAlertsSummaryLabel: string;
  smsAlertsActiveText: (phone: string) => string;
  smsAlertsPausedText: string;
  chimeToggleTitle: string;
  chimeToggleEnabledDesc: string;
  chimeToggleMutedDesc: string;
  chimeToggleOnBadge: string;
  chimeToggleOffBadge: string;
  chimePreviewBtn: string;
  testAlertBtn: string;
  testAlertHeader: string;
  testAlertDismiss: string;
  testAlertEmailTitle: string;
  testAlertSmsTitle: string;
  testAlertChannelActive: string;
  testAlertChannelPaused: string;
  testAlertEmailSubject: (vehicleTitle: string, dropPct: number) => string;
  testAlertEmailBody: (
    vehicleTitle: string,
    previousPrice: string,
    newPrice: string,
    dropPct: number
  ) => string;
  testAlertSmsBody: (
    vehicleTitle: string,
    newPrice: string,
    dropPct: number
  ) => string;
  deskContactNote: string;
  errors: {
    invalidEmail: string;
    invalidPhone: string;
    selectVehicle: string;
  };
}

export const PREMIUM_CARS_PRICE_ALERT_COPY: Record<Language, PriceAlertCopyBundle> = {
  en: {
    triggerLabel: 'Price Drop Alerts',
    triggerActiveLabel: 'Price Alerts Active',
    kicker: 'Premium Automotive · Private Markdown Desk',
    title: 'Vehicle Catalog Price Drop Alerts',
    confirmedTitle: 'Price Drop Subscription Active',
    subtitle:
      'Subscribe with your email to be notified first whenever showroom asking prices are reduced, seasonal luxury lease rates drop, or direct CBU allocations receive markdown pricing.',
    monitoredCountLabel: (count) => `${count} Monitored Vehicles`,
    emailLabel: 'Notification Email Address',
    emailPlaceholder: 'you@company.com',
    nameLabel: 'Your Name (Optional)',
    namePlaceholder: 'e.g., Arjun Malhotra',
    scopeLabel: 'Catalog Coverage',
    scopes: {
      'all-catalog': 'All Catalog Discounts',
      'luxury-suvs': 'Luxury SUVs',
      'executive-sedans': 'Executive Sedans',
      'imported-cbu': 'Imported CBU Fleet',
      'specific-models': 'Specific Models',
    },
    pickVehiclesLabel: 'Select vehicles to watch',
    tierTabsLabel: 'Filter vehicles by tier',
    tierTabs: {
      all: 'All Tiers',
      'ultra-luxury': 'Ultra-Luxury',
      'luxury-suvs': 'Luxury SUVs',
      'executive-sedans': 'Executive & MPV',
      'performance-coupes': 'Performance GT',
    },
    selectTierBtn: 'Watch Visible',
    clearTierBtn: 'Clear Visible',
    tierModelsCount: (count) => `${count} ${count === 1 ? 'model' : 'models'}`,
    tierEmptyLabel: 'No catalog vehicles currently listed in this tier.',
    tierClickHint: 'Click any model to pin it to your custom watchlist',
    reducedTag: 'Price Drop',
    thresholdLabel: 'Minimum Price Reduction',
    thresholds: {
      5: '5%+ Any Reduction',
      10: '10%+ Major Markdown',
      15: '15%+ Priority Clearance',
    },
    frequencyLabel: 'Notification Cadence',
    frequencies: {
      instant: 'Instant Alert on Price Drop',
      'weekly-digest': 'Weekly Catalog Discount Digest',
    },
    submitBtn: 'Subscribe to Price Alerts',
    updateBtn: 'Update Alert Subscription',
    submittingBtn: 'Activating Alert…',
    cancelBtn: 'Cancel',
    closeBtn: 'Close modal',
    doneBtn: 'Done',
    editBtn: 'Edit Preferences',
    addAnotherBtn: 'Add Another Email',
    exportCsvBtn: 'Export CSV',
    exportedCsvBtn: 'CSV Saved',
    exportCsvTitle: 'Export all active price drop subscriptions as a CSV file',
    exportCsvSuccessDetail: (count, filename) =>
      `Exported ${count} active price drop ${count === 1 ? 'subscription' : 'subscriptions'} to ${filename}`,
    importCsvBtn: 'Import CSV',
    importCsvTitle: 'Import previously saved price drop subscriptions from a CSV file',
    importCsvSuccessDetail: (imported, skipped) =>
      skipped > 0
        ? `Imported ${imported} price drop ${imported === 1 ? 'subscription' : 'subscriptions'} (${skipped} skipped)`
        : `Imported ${imported} price drop ${imported === 1 ? 'subscription' : 'subscriptions'} from CSV`,
    importCsvErrorEmpty: 'No valid active price drop subscriptions were found in this CSV file.',
    importCsvErrorSize: 'Please choose a CSV file smaller than 1 MB.',
    activeCountLabel: (count) =>
      `${count} Active ${count === 1 ? 'Subscription' : 'Subscriptions'}`,
    priceDropBadgeAria: (count) =>
      `${count} new vehicle price ${count === 1 ? 'reduction' : 'reductions'} detected`,
    reductionsDetectedTitle: (count) =>
      `${count} New Vehicle Price ${count === 1 ? 'Reduction' : 'Reductions'} Detected`,
    reductionsDetectedSubtitle:
      'Lowered showroom or catalog pricing was detected in saved storage since your last check.',
    markReviewedBtn: 'Mark Reviewed',
    savedAlertsListLabel: 'Saved Active Price Drop Subscriptions',
    unsubscribeBtn: 'Unsubscribe',
    unsubscribingBtn: 'Removing…',
    confirmedHeading: 'You are subscribed to catalog markdowns',
    confirmedBody:
      'We have registered your notification rules. Whenever a qualifying price reduction or seasonal discount posts, an alert will be dispatched immediately ahead of public listing updates.',
    confirmedOfflineNote:
      'Saved locally in this browser; server sync will complete when connectivity resumes.',
    subscriptionIdLabel: 'Subscription ID',
    emailSummaryLabel: 'Alert Email',
    coverageLabel: 'Watch Scope',
    thresholdSummaryLabel: 'Discount Trigger',
    cadenceSummaryLabel: 'Delivery Cadence',
    emailToggleTitle: 'Instant Email Notifications',
    emailToggleEnabledDesc:
      'Receive instant email alerts whenever subscribed vehicles or selected categories drop in price.',
    emailTogglePausedDesc:
      'Email dispatches are paused; your saved watchlist and local storage tracking remain active.',
    emailToggleOnBadge: 'Enabled',
    emailToggleOffBadge: 'Paused',
    emailAlertsSummaryLabel: 'Email Notifications',
    emailAlertsActiveText: 'Instant Email Alerts Active',
    emailAlertsPausedText: 'Paused (Local Tracking Only)',
    smsPhoneLabel: 'SMS Alert Mobile Number (Optional)',
    smsPhonePlaceholder: '+91 98450 12345',
    smsToggleTitle: 'Instant SMS Alerts',
    smsToggleEnabledDesc:
      'Receive urgent SMS dispatch alerts directly on your mobile phone when prices drop.',
    smsToggleDisabledDesc:
      'Optional SMS alerts are disabled; add a mobile number and switch on to enable.',
    smsToggleOnBadge: 'Enabled',
    smsToggleOffBadge: 'Off',
    smsAlertsSummaryLabel: 'SMS Notifications',
    smsAlertsActiveText: (phone) => `SMS Active (${phone})`,
    smsAlertsPausedText: 'Not Enabled',
    chimeToggleTitle: 'Price-Drop Audio Chime',
    chimeToggleEnabledDesc:
      'Play a subtle chime whenever pulsing badge notifications detect newly dropped vehicle prices.',
    chimeToggleMutedDesc:
      'Audio chime muted; pulsing badge notifications remain visible silently.',
    chimeToggleOnBadge: 'Sound On',
    chimeToggleOffBadge: 'Muted',
    chimePreviewBtn: 'Test Chime',
    testAlertBtn: 'Test Alert',
    testAlertHeader: 'Simulated Notification Preview',
    testAlertDismiss: 'Dismiss preview',
    testAlertEmailTitle: 'Email Dispatch',
    testAlertSmsTitle: 'SMS Dispatch',
    testAlertChannelActive: 'Enabled',
    testAlertChannelPaused: 'Simulated (Disabled)',
    testAlertEmailSubject: (vehicleTitle, dropPct) =>
      `Price Drop Alert (-${dropPct}%): ${vehicleTitle}`,
    testAlertEmailBody: (vehicleTitle, previousPrice, newPrice, dropPct) =>
      `Markdown detected on ${vehicleTitle}: reduced from ${previousPrice} to ${newPrice} (-${dropPct}%). Priority showroom allocation is open.`,
    testAlertSmsBody: (vehicleTitle, newPrice, dropPct) =>
      `Mahi Group Cars: ${vehicleTitle} dropped -${dropPct}% to ${newPrice}. Reply INFO for priority showroom hold.`,
    deskContactNote: 'Managed by Mahi Group Automotive Sales Desk',
    errors: {
      invalidEmail: 'Please enter a valid email address.',
      invalidPhone: 'Please enter a valid mobile phone number to enable SMS notifications.',
      selectVehicle: 'Please select at least one vehicle model to watch, or switch to All Catalog Discounts.',
    },
  },
  hi: {
    triggerLabel: 'कीमत गिरावट अलर्ट',
    triggerActiveLabel: 'कीमत अलर्ट सक्रिय',
    kicker: 'प्रीमियम ऑटोमोटिव · प्राइवेट डिस्काउंट डेस्क',
    title: 'वाहन कैटलॉग कीमत गिरावट अलर्ट',
    confirmedTitle: 'कीमत गिरावट सदस्यता सक्रिय',
    subtitle:
      'भविष्य में शोरूम कीमतों में कटौती, लक्ज़री लीज़ दरों में छूट या CBU आवंटन डिस्काउंट की सबसे पहले सूचना पाने के लिए अपना ईमेल दर्ज करें।',
    monitoredCountLabel: (count) => `${count} निगरानी वाले वाहन`,
    emailLabel: 'सूचना ईमेल पता',
    emailPlaceholder: 'you@company.com',
    nameLabel: 'आपका नाम (वैकल्पिक)',
    namePlaceholder: 'जैसे अर्जुन मल्होत्रा',
    scopeLabel: 'कैटलॉग कवरेज',
    scopes: {
      'all-catalog': 'सभी कैटलॉग छूट',
      'luxury-suvs': 'लक्ज़री SUV',
      'executive-sedans': 'एग्ज़ीक्यूटिव सेडान',
      'imported-cbu': 'इम्पोर्टेड CBU फ़्लीट',
      'specific-models': 'विशिष्ट मॉडल चुनें',
    },
    pickVehiclesLabel: 'निगरानी के लिए वाहन चुनें',
    tierTabsLabel: 'वाहन श्रेणी के अनुसार फ़िल्टर करें',
    tierTabs: {
      all: 'सभी श्रेणियाँ',
      'ultra-luxury': 'अल्ट्रा-लक्ज़री',
      'luxury-suvs': 'लक्ज़री SUV',
      'executive-sedans': 'एग्ज़ीक्यूटिव व MPV',
      'performance-coupes': 'परफॉर्मेंस GT',
    },
    selectTierBtn: 'दृश्य चुनें',
    clearTierBtn: 'दृश्य हटाएँ',
    tierModelsCount: (count) => `${count} मॉडल`,
    tierEmptyLabel: 'इस श्रेणी में अभी कोई कैटलॉग वाहन उपलब्ध नहीं है।',
    tierClickHint: 'कस्टम वॉचलिस्ट में जोड़ने के लिए किसी भी मॉडल पर क्लिक करें',
    reducedTag: 'कीमत घटी',
    thresholdLabel: 'न्यूनतम कीमत कटौती',
    thresholds: {
      5: '5%+ कोई भी छूट',
      10: '10%+ बड़ी कटौती',
      15: '15%+ विशेष क्लीयरेंस',
    },
    frequencyLabel: 'सूचना आवृत्ति',
    frequencies: {
      instant: 'कीमत घटते ही तुरंत ईमेल',
      'weekly-digest': 'साप्ताहिक छूट सारांश',
    },
    submitBtn: 'कीमत अलर्ट सब्सक्राइब करें',
    updateBtn: 'प्राथमिकताएँ अपडेट करें',
    submittingBtn: 'अलर्ट सक्रिय हो रहा है…',
    cancelBtn: 'रद्द करें',
    closeBtn: 'बंद करें',
    doneBtn: 'पूर्ण',
    editBtn: 'प्राथमिकताएँ बदलें',
    addAnotherBtn: 'एक और ईमेल जोड़ें',
    exportCsvBtn: 'CSV निर्यात करें',
    exportedCsvBtn: 'CSV सहेजा गया',
    exportCsvTitle: 'सभी सक्रिय कीमत गिरावट सदस्यताएँ CSV फ़ाइल के रूप में निर्यात करें',
    exportCsvSuccessDetail: (count, filename) =>
      `${count} सक्रिय कीमत गिरावट सदस्यता ${filename} में निर्यात की गई`,
    importCsvBtn: 'CSV आयात करें',
    importCsvTitle: 'पहले सहेजी गई कीमत गिरावट सदस्यताएँ CSV फ़ाइल से आयात करें',
    importCsvSuccessDetail: (imported, skipped) =>
      skipped > 0
        ? `CSV से ${imported} सक्रिय कीमत अलर्ट आयात किए गए (${skipped} छोड़े गए)`
        : `CSV से ${imported} सक्रिय कीमत अलर्ट सफलतापूर्वक आयात किए गए`,
    importCsvErrorEmpty: 'इस CSV फ़ाइल में कोई मान्य सक्रिय कीमत गिरावट सदस्यता नहीं मिली।',
    importCsvErrorSize: 'कृपया 1 MB से छोटी CSV फ़ाइल चुनें।',
    activeCountLabel: (count) => `${count} सक्रिय सदस्यता`,
    priceDropBadgeAria: (count) => `${count} नई वाहन कीमत कटौती मिली`,
    reductionsDetectedTitle: (count) => `${count} नई वाहन कीमत कटौती मिली`,
    reductionsDetectedSubtitle:
      'आपकी पिछली जाँच के बाद स्थानीय स्टोरेज में कम वाहन कीमत दर्ज की गई है।',
    markReviewedBtn: 'समीक्षित मानें',
    savedAlertsListLabel: 'सहेजी गई सक्रिय कीमत अलर्ट सदस्यताएँ',
    unsubscribeBtn: 'सदस्यता समाप्त करें',
    unsubscribingBtn: 'हटाया जा रहा है…',
    confirmedHeading: 'आप कैटलॉग छूट अलर्ट के लिए पंजीकृत हैं',
    confirmedBody:
      'आपकी प्राथमिकताएँ सहेज ली गई हैं। किसी भी पात्र वाहन की कीमत कम होते ही आपको सार्वजनिक लिस्टिंग से पहले ईमेल प्राप्त होगा।',
    confirmedOfflineNote: 'यह इस ब्राउज़र में सहेजा गया है।',
    subscriptionIdLabel: 'सदस्यता ID',
    emailSummaryLabel: 'अलर्ट ईमेल',
    coverageLabel: 'निगरानी श्रेणी',
    thresholdSummaryLabel: 'छूट सीमा',
    cadenceSummaryLabel: 'ईमेल आवृत्ति',
    emailToggleTitle: 'तत्काल ईमेल सूचनाएँ',
    emailToggleEnabledDesc:
      'सदस्यता वाले वाहनों की कीमत घटते ही तुरंत ईमेल अलर्ट प्राप्त करें।',
    emailTogglePausedDesc:
      'ईमेल भेजना रोका गया है; आपकी वॉचलिस्ट और स्थानीय स्टोरेज निगरानी सक्रिय रहेगी।',
    emailToggleOnBadge: 'सक्रिय',
    emailToggleOffBadge: 'रुका हुआ',
    emailAlertsSummaryLabel: 'ईमेल सूचनाएँ',
    emailAlertsActiveText: 'तत्काल ईमेल अलर्ट सक्रिय',
    emailAlertsPausedText: 'रोका गया (केवल स्थानीय)',
    smsPhoneLabel: 'SMS अलर्ट मोबाइल नंबर (वैकल्पिक)',
    smsPhonePlaceholder: '+91 98450 12345',
    smsToggleTitle: 'तत्काल SMS अलर्ट',
    smsToggleEnabledDesc:
      'कीमत घटते ही सीधे अपने मोबाइल नंबर पर त्वरित SMS अलर्ट प्राप्त करें।',
    smsToggleDisabledDesc:
      'वैकल्पिक SMS अलर्ट बंद है; सक्रिय करने के लिए मोबाइल नंबर दर्ज करें और स्विच चालू करें।',
    smsToggleOnBadge: 'सक्रिय',
    smsToggleOffBadge: 'बंद',
    smsAlertsSummaryLabel: 'SMS सूचनाएँ',
    smsAlertsActiveText: (phone) => `SMS सक्रिय (${phone})`,
    smsAlertsPausedText: 'सक्रिय नहीं',
    chimeToggleTitle: 'कीमत कटौती ऑडियो चाइम',
    chimeToggleEnabledDesc:
      'जब पल्सिंग बैज सूचनाएँ वाहन की नई घटी कीमत पहचानें, तो हल्की घंटी ध्वनि बजाएँ।',
    chimeToggleMutedDesc:
      'ध्वनि बंद है; पल्सिंग बैज अलर्ट बिना आवाज़ के दिखते रहेंगे।',
    chimeToggleOnBadge: 'ध्वनि चालू',
    chimeToggleOffBadge: 'म्यूट',
    chimePreviewBtn: 'ध्वनि जाँचें',
    testAlertBtn: 'अलर्ट टेस्ट करें',
    testAlertHeader: 'नकली सूचना पूर्वावलोकन',
    testAlertDismiss: 'पूर्वावलोकन बंद करें',
    testAlertEmailTitle: 'ईमेल संदेश',
    testAlertSmsTitle: 'SMS संदेश',
    testAlertChannelActive: 'सक्रिय',
    testAlertChannelPaused: 'सिमुलेशन (बंद)',
    testAlertEmailSubject: (vehicleTitle, dropPct) =>
      `कीमत गिरावट अलर्ट (-${dropPct}%): ${vehicleTitle}`,
    testAlertEmailBody: (vehicleTitle, previousPrice, newPrice, dropPct) =>
      `${vehicleTitle} की कीमत ${previousPrice} से घटकर ${newPrice} (-${dropPct}%) हो गई है। प्राथमिकता शोरूम बुकिंग उपलब्ध है।`,
    testAlertSmsBody: (vehicleTitle, newPrice, dropPct) =>
      `Mahi Group Cars: ${vehicleTitle} की कीमत -${dropPct}% घटकर ${newPrice} हुई। होल्ड के लिए संपर्क करें।`,
    deskContactNote: 'Mahi Group ऑटोमोटिव सेल्स डेस्क द्वारा प्रबंधित',
    errors: {
      invalidEmail: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
      invalidPhone: 'SMS सूचनाएँ सक्षम करने के लिए कृपया एक मान्य मोबाइल नंबर दर्ज करें।',
      selectVehicle: 'कृपया कम से कम एक वाहन चुनें या सभी कैटलॉग छूट चुनें।',
    },
  },
  ar: {
    triggerLabel: 'تنبيهات انخفاض الأسعار',
    triggerActiveLabel: 'تنبيهات الأسعار مفعّلة',
    kicker: 'السيارات الفاخرة · مكتب الخصومات الخاص',
    title: 'تنبيهات خصومات وانخفاض أسعار السيارات',
    confirmedTitle: 'تم تفعيل اشتراك تنبيهات الأسعار',
    subtitle:
      'اشترك ببريدك الإلكتروني لتكون أول من يتلقى إشعارات عند تخفيض أسعار المعرض أو خصومات التأجير التنفيذي أو عروض سيارات CBU المستوردة.',
    monitoredCountLabel: (count) => `${count} مركبة قيد المتابعة`,
    emailLabel: 'البريد الإلكتروني للإشعارات',
    emailPlaceholder: 'you@company.com',
    nameLabel: 'الاسم (اختياري)',
    namePlaceholder: 'مثال: أرجون مالهوترا',
    scopeLabel: 'نطاق المتابعة',
    scopes: {
      'all-catalog': 'جميع خصومات الكتالوج',
      'luxury-suvs': 'سيارات الدفع الرباعي الفاخرة',
      'executive-sedans': 'السيدان التنفيذية',
      'imported-cbu': 'أسطول CBU المستورد',
      'specific-models': 'طرازات محددة',
    },
    pickVehiclesLabel: 'اختر المركبات لمتابعتها',
    tierTabsLabel: 'تصفية المركبات حسب الفئة',
    tierTabs: {
      all: 'جميع الفئات',
      'ultra-luxury': 'فائقة الفخامة',
      'luxury-suvs': 'الدفع الرباعي الفاخر',
      'executive-sedans': 'التنفيذية و MPV',
      'performance-coupes': 'الأداء الرياضي GT',
    },
    selectTierBtn: 'متابعة المعروض',
    clearTierBtn: 'مسح المعروض',
    tierModelsCount: (count) => `${count} طراز`,
    tierEmptyLabel: 'لا توجد مركبات مدرجة حالياً ضمن هذه الفئة.',
    tierClickHint: 'انقر على أي طراز لإضافته إلى قائمة المتابعة المخصصة',
    reducedTag: 'انخفاض السعر',
    thresholdLabel: 'الحد الأدنى لنسبة الخصم',
    thresholds: {
      5: '5%+ أي تخفيض',
      10: '10%+ خصم كبير',
      15: '15%+ تصفية أولوية',
    },
    frequencyLabel: 'معدل الإشعارات',
    frequencies: {
      instant: 'إشعار فوري عند انخفاض السعر',
      'weekly-digest': 'ملخص أسبوعي للخصومات',
    },
    submitBtn: 'اشترك في تنبيهات الأسعار',
    updateBtn: 'تحديث الاشتراك',
    submittingBtn: 'جارٍ تفعيل التنبيه…',
    cancelBtn: 'إلغاء',
    closeBtn: 'إغلاق',
    doneBtn: 'تم',
    editBtn: 'تعديل التفضيلات',
    addAnotherBtn: 'إضافة بريد آخر',
    exportCsvBtn: 'تصدير CSV',
    exportedCsvBtn: 'تم حفظ CSV',
    exportCsvTitle: 'تصدير جميع اشتراكات تنبيهات الأسعار النشطة كملف CSV',
    exportCsvSuccessDetail: (count, filename) =>
      `تم تصدير ${count} اشتراك نشط في تنبيهات الأسعار إلى ${filename}`,
    importCsvBtn: 'استيراد CSV',
    importCsvTitle: 'استيراد اشتراكات تنبيهات الأسعار المحفوظة مسبقاً من ملف CSV',
    importCsvSuccessDetail: (imported, skipped) =>
      skipped > 0
        ? `تم استيراد ${imported} اشتراك تنبيه أسعار من CSV (تم تخطي ${skipped})`
        : `تم استيراد ${imported} اشتراك تنبيه أسعار بنجاح من CSV`,
    importCsvErrorEmpty: 'لم يتم العثور على اشتراكات تنبيه أسعار نشطة صالحة في ملف CSV هذا.',
    importCsvErrorSize: 'يرجى اختيار ملف CSV بحجم أقل من 1 ميجابايت.',
    activeCountLabel: (count) => `${count} اشتراك نشط`,
    priceDropBadgeAria: (count) => `تم رصد ${count} تخفيض جديد في أسعار المركبات`,
    reductionsDetectedTitle: (count) => `تم رصد ${count} تخفيض جديد في الأسعار`,
    reductionsDetectedSubtitle:
      'تم اكتشاف أسعار مخفضة جديدة في التخزين المحلي منذ آخر مراجعة لك.',
    markReviewedBtn: 'تمت المراجعة',
    savedAlertsListLabel: 'اشتراكات تنبيهات الأسعار المحفوظة',
    unsubscribeBtn: 'إلغاء الاشتراك',
    unsubscribingBtn: 'جارٍ الإلغاء…',
    confirmedHeading: 'تم تسجيل اشتراكك في تنبيهات الخصومات',
    confirmedBody:
      'تم حفظ قواعد الإشعار الخاصة بك. فور تطبيق أي تخفيض مؤهل على الأسعار، سيصلك تنبيه عبر البريد الإلكتروني قبل النشر العام.',
    confirmedOfflineNote: 'تم الحفظ محلياً في هذا المتصفح.',
    subscriptionIdLabel: 'رقم الاشتراك',
    emailSummaryLabel: 'بريد التنبيهات',
    coverageLabel: 'نطاق المتابعة',
    thresholdSummaryLabel: 'حد الخصم',
    cadenceSummaryLabel: 'معدل الإرسال',
    emailToggleTitle: 'إشعارات البريد الإلكتروني الفورية',
    emailToggleEnabledDesc:
      'تلقَّ تنبيهات بريد إلكتروني فورية فور انخفاض أسعار المركبات المشترك بها.',
    emailTogglePausedDesc:
      'تم إيقاف رسائل البريد مؤقتاً مع بقاء قائمة المتابعة والتنبيهات المحلية مفعّلة.',
    emailToggleOnBadge: 'مفعّل',
    emailToggleOffBadge: 'متوقف مؤقتاً',
    emailAlertsSummaryLabel: 'إشعارات البريد',
    emailAlertsActiveText: 'التنبيهات الفورية مفعّلة',
    emailAlertsPausedText: 'متوقف مؤقتاً (محلي فقط)',
    smsPhoneLabel: 'رقم الجوال لتنبيهات SMS (اختياري)',
    smsPhonePlaceholder: '+971 50 123 4567',
    smsToggleTitle: 'تنبيهات SMS الفورية',
    smsToggleEnabledDesc:
      'استلم رسائل SMS فورية مباشرة على جوالك فور انخفاض أسعار المركبات.',
    smsToggleDisabledDesc:
      'تنبيهات SMS الاختيارية متوقفة؛ أدخل رقم الجوال وفعّل المفتاح للتفعيل.',
    smsToggleOnBadge: 'مفعّل',
    smsToggleOffBadge: 'متوقف',
    smsAlertsSummaryLabel: 'تنبيهات SMS',
    smsAlertsActiveText: (phone) => `SMS مفعّل (${phone})`,
    smsAlertsPausedText: 'غير مفعّل',
    chimeToggleTitle: 'نغمة تنبيه انخفاض الأسعار',
    chimeToggleEnabledDesc:
      'تشغيل نغمة هادئة عند رصد شارات التنبيه النابضة لتخفيضات جديدة في أسعار المركبات.',
    chimeToggleMutedDesc:
      'التنبيه الصوتي مكتوم؛ ستبقى شارات التنبيه النابضة مرئية بصمت.',
    chimeToggleOnBadge: 'الصوت مفعّل',
    chimeToggleOffBadge: 'مكتوم',
    chimePreviewBtn: 'تجربة النغمة',
    testAlertBtn: 'اختبار التنبيه',
    testAlertHeader: 'معاينة الإشعارات التجريبية',
    testAlertDismiss: 'إغلاق المعاينة',
    testAlertEmailTitle: 'رسالة البريد الإلكتروني',
    testAlertSmsTitle: 'رسالة SMS',
    testAlertChannelActive: 'مفعّل',
    testAlertChannelPaused: 'محاكاة (متوقف)',
    testAlertEmailSubject: (vehicleTitle, dropPct) =>
      `تنبيه انخفاض السعر (-${dropPct}%): ${vehicleTitle}`,
    testAlertEmailBody: (vehicleTitle, previousPrice, newPrice, dropPct) =>
      `تم تخفيض سعر ${vehicleTitle} من ${previousPrice} إلى ${newPrice} (-${dropPct}%). الأولوية متاحة الآن للحجز في المعرض.`,
    testAlertSmsBody: (vehicleTitle, newPrice, dropPct) =>
      `مجموعة ماهي للسيارات: انخفض سعر ${vehicleTitle} بنسبة -${dropPct}% ليصبح ${newPrice}.`,
    deskContactNote: 'بإدارة مكتب مبيعات السيارات في مجموعة ماهي',
    errors: {
      invalidEmail: 'يرجى إدخال عنوان بريد إلكتروني صحيح.',
      invalidPhone: 'يرجى إدخال رقم هاتف جوال صحيح لتفعيل تنبيهات SMS.',
      selectVehicle: 'يرجى اختيار طراز واحد على الأقل أو اختيار جميع خصومات الكتالوج.',
    },
  },
};
