import { Language } from '../i18n/LanguageContext';

export interface PremiumCarsCompareCopy {
  kicker: string;
  title: string;
  subtitle: string;
  countSuffix: string;
  onlyDiffs: string;
  copySummary: string;
  copied: string;
  reset: string;
  close: string;
  presetsLabel: string;
  addSlotTitle: string;
  addSlotSubtitle: string;
  selectPlaceholder: string;
  swapAria: string;
  removeAria: string;
  groupUploaded: string;
  groupShowroom: string;
  groupCatalog: string;
  sourceShowroom: string;
  sourceCatalog: string;
  sourceUploaded: string;
  sectionCore: string;
  sectionTechnical: string;
  rowVehicle: string;
  rowPricing: string;
  rowHorsepower: string;
  rowTransmission: string;
  rowSeating: string;
  rowEngine: string;
  rowSprint: string;
  rowFuelDrive: string;
  rowBodyYear: string;
  rowOdometer: string;
  rowLocation: string;
  rowHighlights: string;
  rowActions: string;
  lowestPrice: string;
  vsLowestSuffix: string;
  tokenHoldPrefix: string;
  rentalPrefix: string;
  perDay: string;
  highestHp: string;
  mostSeats: string;
  fastestSprint: string;
  seatsUnit: string;
  torquePrefix: string;
  bookNow: string;
  requestQuote: string;
  soldOutNote: string;
  emptyTitle: string;
  emptySubtitle: string;
  loadDefault: string;
  noDiffsNote: string;
  advisorNote: string;
  triggerLabel: string;
  addedLabel: string;
  addLabel: string;
}

export const PREMIUM_CARS_COMPARE_COPY: Record<Language, PremiumCarsCompareCopy> = {
  en: {
    kicker: 'Mahi Premium Cars · Spec Comparison',
    title: 'Compare Vehicles Side-by-Side',
    subtitle:
      'Evaluate asking price, horsepower output, transmission architecture, and seating capacity across showroom & catalog inventory.',
    countSuffix: 'vehicles',
    onlyDiffs: 'Differences only',
    copySummary: 'Copy summary',
    copied: 'Copied',
    reset: 'Reset',
    close: 'Close vehicle comparison',
    presetsLabel: 'Quick match:',
    addSlotTitle: 'Add another vehicle',
    addSlotSubtitle: 'Compare up to 4 cars side-by-side',
    selectPlaceholder: 'Choose a vehicle…',
    swapAria: 'Swap compared vehicle',
    removeAria: 'Remove vehicle from comparison',
    groupUploaded: 'Uploaded Listings',
    groupShowroom: 'Private Showroom Sales',
    groupCatalog: 'Premium Cars Catalog',
    sourceShowroom: 'Showroom',
    sourceCatalog: 'Catalog',
    sourceUploaded: 'Uploaded',
    sectionCore: 'Core Comparison Metrics',
    sectionTechnical: 'Powertrain, Provenance & Highlights',
    rowVehicle: 'Vehicle',
    rowPricing: 'Pricing',
    rowHorsepower: 'Horsepower',
    rowTransmission: 'Transmission',
    rowSeating: 'Seating Capacity',
    rowEngine: 'Engine / Powertrain',
    rowSprint: '0–100 km/h',
    rowFuelDrive: 'Fuel & Drivetrain',
    rowBodyYear: 'Body Style & Year',
    rowOdometer: 'Odometer & Status',
    rowLocation: 'Location / Transfer',
    rowHighlights: 'Verified Highlights',
    rowActions: 'Reserve or Inquire',
    lowestPrice: 'Lowest price',
    vsLowestSuffix: 'vs. lowest',
    tokenHoldPrefix: 'Token hold:',
    rentalPrefix: 'Chauffeur:',
    perDay: '/ day',
    highestHp: 'Highest output',
    mostSeats: 'Most seats',
    fastestSprint: 'Quickest',
    seatsUnit: 'Seats',
    torquePrefix: 'Torque:',
    bookNow: 'Reserve / Book',
    requestQuote: 'Request Quote',
    soldOutNote: 'Next allocation sourcing',
    emptyTitle: 'Select at least one vehicle to compare',
    emptySubtitle: 'Pick up to 4 cars from a quick preset above or add one below.',
    loadDefault: 'Load Showroom Trio',
    noDiffsNote: 'All displayed technical rows match across the selected vehicles.',
    advisorNote: '180-point diagnostic & paint-depth certified · Private Automotive Desk',
    triggerLabel: 'Compare Vehicles',
    addedLabel: 'In Compare',
    addLabel: 'Compare',
  },
  hi: {
    kicker: 'माही प्रीमियम कार्स · तकनीकी तुलना',
    title: 'वाहनों की साथ-साथ तुलना करें',
    subtitle:
      'शोरूम और कैटलॉग इन्वेंटरी में कीमत, हॉर्सपावर, ट्रांसमिशन और बैठने की क्षमता की सीधी तुलना करें।',
    countSuffix: 'वाहन',
    onlyDiffs: 'केवल अंतर दिखाएँ',
    copySummary: 'सारांश कॉपी करें',
    copied: 'कॉपी किया गया',
    reset: 'रीसेट',
    close: 'वाहन तुलना बंद करें',
    presetsLabel: 'त्वरित तुलना:',
    addSlotTitle: 'एक और वाहन जोड़ें',
    addSlotSubtitle: 'अधिकतम 4 कारों की तुलना करें',
    selectPlaceholder: 'वाहन चुनें…',
    swapAria: 'वाहन बदलें',
    removeAria: 'तुलना से वाहन हटाएँ',
    groupUploaded: 'अपलोड की गई कारें',
    groupShowroom: 'प्राइवेट शोरूम बिक्री',
    groupCatalog: 'प्रीमियम कार कैटलॉग',
    sourceShowroom: 'शोरूम',
    sourceCatalog: 'कैटलॉग',
    sourceUploaded: 'अपलोड',
    sectionCore: 'मुख्य तुलना मानदंड',
    sectionTechnical: 'पावरट्रेन, प्रमाणन और विशेषताएँ',
    rowVehicle: 'वाहन',
    rowPricing: 'कीमत',
    rowHorsepower: 'हॉर्सपावर (HP)',
    rowTransmission: 'ट्रांसमिशन',
    rowSeating: 'बैठने की क्षमता',
    rowEngine: 'इंजन / पावरट्रेन',
    rowSprint: '0–100 किमी/घंटा',
    rowFuelDrive: 'ईंधन और ड्राइवट्रेन',
    rowBodyYear: 'बॉडी स्टाइल और वर्ष',
    rowOdometer: 'ओडोमीटर और स्थिति',
    rowLocation: 'स्थान / ट्रांसफर',
    rowHighlights: 'सत्यापित विशेषताएँ',
    rowActions: 'बुकिंग या पूछताछ',
    lowestPrice: 'सबसे कम कीमत',
    vsLowestSuffix: 'न्यूनतम से अधिक',
    tokenHoldPrefix: 'टोकन होल्ड:',
    rentalPrefix: 'चॉफ़र किराया:',
    perDay: '/ दिन',
    highestHp: 'सर्वाधिक पावर',
    mostSeats: 'सर्वाधिक सीटें',
    fastestSprint: 'सबसे तेज़',
    seatsUnit: 'सीटें',
    torquePrefix: 'टॉर्क:',
    bookNow: 'रिज़र्व / बुक करें',
    requestQuote: 'कोटेशन माँगें',
    soldOutNote: 'अगला आवंटन सोर्सिंग',
    emptyTitle: 'तुलना के लिए कम से कम एक वाहन चुनें',
    emptySubtitle: 'ऊपर दिए गए प्रीसेट से चुनें या नीचे से वाहन जोड़ें।',
    loadDefault: 'शोरूम तिकड़ी लोड करें',
    noDiffsNote: 'चयनित वाहनों के बीच दिखाए गए सभी तकनीकी विवरण समान हैं।',
    advisorNote: '180-पॉइंट डायग्नोस्टिक और पेंट-डेप्थ प्रमाणित · ऑटोमोटिव डेस्क',
    triggerLabel: 'वाहनों की तुलना करें',
    addedLabel: 'तुलना में जोड़ा',
    addLabel: 'तुलना करें',
  },
  ar: {
    kicker: 'ماهي للسيارات الفاخرة · مقارنة المواصفات',
    title: 'قارن المركبات جنباً إلى جنب',
    subtitle:
      'قارن السعر وقوة الأحصنة وناقل الحركة وسعة المقاعد عبر سيارات المعرض والكتالوج مباشرة.',
    countSuffix: 'مركبات',
    onlyDiffs: 'الفروقات فقط',
    copySummary: 'نسخ الملخص',
    copied: 'تم النسخ',
    reset: 'إعادة ضبط',
    close: 'إغلاق مقارنة المركبات',
    presetsLabel: 'مقارنة سريعة:',
    addSlotTitle: 'أضف مركبة أخرى',
    addSlotSubtitle: 'قارن حتى 4 سيارات معاً',
    selectPlaceholder: 'اختر مركبة…',
    swapAria: 'تبديل المركبة',
    removeAria: 'إزالة المركبة من المقارنة',
    groupUploaded: 'المركبات المرفوعة',
    groupShowroom: 'مبيعات المعرض الخاص',
    groupCatalog: 'كتالوج السيارات الفاخرة',
    sourceShowroom: 'المعرض',
    sourceCatalog: 'الكتالوج',
    sourceUploaded: 'مرفوع',
    sectionCore: 'معايير المقارنة الأساسية',
    sectionTechnical: 'المحرك والسجل وأبرز المزايا',
    rowVehicle: 'المركبة',
    rowPricing: 'السعر',
    rowHorsepower: 'قوة الأحصنة',
    rowTransmission: 'ناقل الحركة',
    rowSeating: 'سعة المقاعد',
    rowEngine: 'المحرك / منظومة الدفع',
    rowSprint: '0–100 كم/س',
    rowFuelDrive: 'الوقود ونظام الدفع',
    rowBodyYear: 'الفئة وسنة الصنع',
    rowOdometer: 'عداد المسافة والحالة',
    rowLocation: 'الموقع / التسليم',
    rowHighlights: 'مزايا موثّقة',
    rowActions: 'الحجز أو الاستفسار',
    lowestPrice: 'الأقل سعراً',
    vsLowestSuffix: 'عن الأقل',
    tokenHoldPrefix: 'عربون الحجز:',
    rentalPrefix: 'بسائق:',
    perDay: '/ يوم',
    highestHp: 'الأعلى قوة',
    mostSeats: 'الأكثر مقاعد',
    fastestSprint: 'الأسرع',
    seatsUnit: 'مقاعد',
    torquePrefix: 'العزم:',
    bookNow: 'احجز الآن',
    requestQuote: 'اطلب عرض سعر',
    soldOutNote: 'توفير الدفعة القادمة',
    emptyTitle: 'اختر مركبة واحدة على الأقل للمقارنة',
    emptySubtitle: 'اختر مجموعة سريعة أعلاه أو أضف حتى 4 مركبات أدناه.',
    loadDefault: 'تحميل ثلاثي المعرض',
    noDiffsNote: 'تتطابق جميع الصفوف الفنية المعروضة بين المركبات المختارة.',
    advisorNote: 'فحص معتمد من 180 نقطة وقياس سماكة الطلاء · مكتب السيارات الخاص',
    triggerLabel: 'مقارنة المركبات',
    addedLabel: 'في المقارنة',
    addLabel: 'قارن',
  },
};
