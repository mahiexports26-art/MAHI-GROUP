import type { Language } from '../i18n/LanguageContext';
import type { InquiryDivision } from '../components/ConsultationDesk';

export type QuickInquiryTemplateId =
  | 'bulk-manpower'
  | 'commercial-plot'
  | 'executive-fleet'
  | 'cold-chain-export'
  | 'turnkey-enterprise';

export interface QuickInquiryTemplate {
  id: QuickInquiryTemplateId;
  division: InquiryDivision;
  timeline:
    | 'Immediate (Within 14 Days)'
    | 'Within 30–60 Days'
    | 'Next Quarter Planning'
    | 'Long-Term Retainer / Advisory';
  label: string;
  hint: string;
  requirements: string;
}

const TEMPLATES_EN: QuickInquiryTemplate[] = [
  {
    id: 'bulk-manpower',
    division: 'manpower',
    timeline: 'Immediate (Within 14 Days)',
    label: 'Bulk Manpower Request',
    hint: 'Trade-tested technicians & statutory compliance',
    requirements:
      'Scope: Bulk Technical & MEP Manpower Deployment\n• Headcount required: [e.g., 45 technicians — 15 MEP Electricians, 12 HVAC Techs, 10 6G Welders, 8 Site Supervisors]\n• Project location & shift pattern: [Bangalore / Pan-India / GCC · Day & Night shifts]\n• Compliance & onboarding: EPF, ESIC, trade certification & safety induction required\n• Mobilization target: Within 14 days',
  },
  {
    id: 'commercial-plot',
    division: 'real-estate',
    timeline: 'Within 30–60 Days',
    label: 'Commercial Plot Advisory',
    hint: 'NH-44 & Aerospace Park land diligence',
    requirements:
      'Scope: Commercial Plot Acquisition & Title Advisory\n• Preferred corridor: [BB Road (NH-44) / KIADB Aerospace Park / North Bangalore]\n• Target plot size & zoning: [e.g., 15,000–40,000 sq ft commercial frontage or industrial parcel]\n• Due diligence needed: A-Khata / BIAAPA conversion check, mother-deed legal audit & joint-venture structuring\n• Site inspection preference: Weekday briefing with legal & brokerage desk',
  },
  {
    id: 'executive-fleet',
    division: 'premium-cars',
    timeline: 'Immediate (Within 14 Days)',
    label: 'Executive Vehicle Sourcing',
    hint: 'Certified luxury sedans, SUVs & enclosed transfer',
    requirements:
      'Scope: Executive Vehicle Acquisition / Corporate Fleet Transfer\n• Model class & preference: [e.g., Mercedes-Maybach / Range Rover / Lexus Hybrid · 2023–2026 low-mileage]\n• Registration & delivery route: [KA-registered delivery or enclosed carrier transfer to Mumbai / Delhi NCR]\n• Required deliverables: 180-point diagnostic inspection, verified service ledger & RTO transfer clearance',
  },
  {
    id: 'cold-chain-export',
    division: 'exports',
    timeline: 'Immediate (Within 14 Days)',
    label: 'Cold-Chain Export Lot',
    hint: 'BLR–DXB perishable freight & dry fruit imports',
    requirements:
      'Scope: Weekly Perishable Export / Dry Fruits Import Program\n• Commodity & grade: [e.g., Grade-A okra, vine tomatoes, G4 chilies or bulk Iranian/Afghan dry fruits]\n• Weekly volume: [e.g., 4–6 MT air-freight via Kempegowda Airport BLR to Dubai DXB / Doha]\n• Cold-chain & compliance: 4°C–8°C pre-cooling, APEDA / FSSAI / phytosanitary documentation',
  },
  {
    id: 'turnkey-enterprise',
    division: 'multi-division',
    timeline: 'Next Quarter Planning',
    label: 'Multi-Division Mandate',
    hint: 'Combined realty, MEP crew & executive fleet',
    requirements:
      'Scope: Integrated India–UAE Multi-Division Corporate Mandate\n• Real estate: [Commercial facility / office lease or industrial plot advisory]\n• Manpower & MEP: [On-site technical engineering, HVAC & facility safety crew]\n• Mobility & trade: [Executive fleet staging + cross-border supply coordination via Mahi Group & Najmat Group LLC]',
  },
];

const TEMPLATES_HI: QuickInquiryTemplate[] = [
  {
    id: 'bulk-manpower',
    division: 'manpower',
    timeline: 'Immediate (Within 14 Days)',
    label: 'थोक जनशक्ति अनुरोध',
    hint: 'ट्रेड-परीक्षित तकनीशियन और वैधानिक अनुपालन',
    requirements:
      'कार्य क्षेत्र: थोक तकनीकी एवं MEP जनशक्ति तैनाती\n• आवश्यक संख्या: [जैसे 45 तकनीशियन — 15 MEP इलेक्ट्रीशियन, 12 HVAC, 10 6G वेल्डर, 8 साइट सुपरवाइज़र]\n• कार्यस्थल व शिफ्ट: [बेंगलुरु / अखिल भारत / GCC]\n• अनुपालन: EPF, ESIC, ट्रेड प्रमाणन एवं सुरक्षा प्रशिक्षण अनिवार्य\n• लक्ष्य समयसीमा: 14 दिनों के भीतर',
  },
  {
    id: 'commercial-plot',
    division: 'real-estate',
    timeline: 'Within 30–60 Days',
    label: 'वाणिज्यिक प्लॉट सलाह',
    hint: 'NH-44 और एयरोस्पेस पार्क भूमि सत्यापन',
    requirements:
      'कार्य क्षेत्र: वाणिज्यिक प्लॉट अधिग्रहण एवं कानूनी जांच\n• पसंदीदा क्षेत्र: [BB रोड (NH-44) / KIADB एयरोस्पेस पार्क / उत्तरी बेंगलुरु]\n• प्लॉट आकार: [जैसे 15,000–40,000 वर्ग फुट वाणिज्यिक/औद्योगिक भूमि]\n• आवश्यक सत्यापन: A-Khata / BIAAPA स्वीकृति, मदर-डीड ऑडिट एवं संयुक्त उद्यम संरचना',
  },
  {
    id: 'executive-fleet',
    division: 'premium-cars',
    timeline: 'Immediate (Within 14 Days)',
    label: 'प्रीमियम वाहन सोर्सिंग',
    hint: 'प्रमाणित लक्ज़री SUV व सुरक्षित डिलीवरी',
    requirements:
      'कार्य क्षेत्र: एग्ज़ीक्यूटिव वाहन खरीद / कॉर्पोरेट फ़्लीट ट्रांसफ़र\n• पसंदीदा श्रेणी: [जैसे Mercedes-Maybach / Range Rover / Lexus हाइब्रिड]\n• पंजीकरण व रूट: [KA पंजीकरण या सुरक्षित एन्क्लोज़्ड कैरियर डिलीवरी]\n• आवश्यकताएँ: 180-पॉइंट डायग्नोस्टिक रिपोर्ट, सेवा इतिहास और RTO ट्रांसफ़र',
  },
  {
    id: 'cold-chain-export',
    division: 'exports',
    timeline: 'Immediate (Within 14 Days)',
    label: 'कोल्ड-चेन एक्सपोर्ट लॉट',
    hint: 'BLR–DXB ताज़ा उपज और ड्राई फ्रूट्स सप्लाई',
    requirements:
      'कार्य क्षेत्र: साप्ताहिक कृषि निर्यात / ड्राई फ्रूट्स आयात कार्यक्रम\n• उत्पाद श्रेणी: [जैसे ग्रेड-A भिंडी, टमाटर, G4 मिर्च या बल्क ड्राई फ्रूट्स]\n• साप्ताहिक मात्रा: [जैसे 4–6 MT एयर-फ़्रेट BLR से दुबई DXB / दोहा]\n• मानक: 4°C–8°C प्री-कूलिंग, APEDA व FSSAI दस्तावेज़ीकरण',
  },
  {
    id: 'turnkey-enterprise',
    division: 'multi-division',
    timeline: 'Next Quarter Planning',
    label: 'मल्टी-डिवीज़न पार्टनरशिप',
    hint: 'रियल एस्टेट, MEP टीम व फ़्लीट एक साथ',
    requirements:
      'कार्य क्षेत्र: भारत–UAE एकीकृत कॉर्पोरेट मैंडेट\n• रियल एस्टेट: [वाणिज्यिक सुविधा / औद्योगिक प्लॉट सलाह]\n• जनशक्ति व MEP: [साइट इंजीनियरिंग, HVAC और सुरक्षा टीम]\n• मोबिलिटी व व्यापार: [एग्ज़ीक्यूटिव वाहन फ़्लीट एवं Najmat Group LLC समन्वय]',
  },
];

const TEMPLATES_AR: QuickInquiryTemplate[] = [
  {
    id: 'bulk-manpower',
    division: 'manpower',
    timeline: 'Immediate (Within 14 Days)',
    label: 'طلب عمالة فنية بالجملة',
    hint: 'فنيون مختبرون وامتثال نظامي كامل',
    requirements:
      'النطاق: توفير وتوزيع عمالة فنية وهندسية (MEP) بالجملة\n• العدد المطلوب: [مثال: 45 فنياً — كهربائيون، فنيو تكييف HVAC، لحامون 6G، مشرفو مواقع]\n• الموقع والورديات: [بنغالور / عموم الهند / دول الخليج]\n• الامتثال: شهادات اختبار المهارة والسلامة المهنية والتأمين النظامي\n• موعد التعبئة المستهدف: خلال 14 يوماً',
  },
  {
    id: 'commercial-plot',
    division: 'real-estate',
    timeline: 'Within 30–60 Days',
    label: 'استشارة أراضٍ تجارية',
    hint: 'ممر المطار NH-44 ومجمع الطيران',
    requirements:
      'النطاق: الاستحواذ على أراضٍ تجارية والتدقيق القانوني للملكية\n• المنطقة المفضلة: [طريق BB NH-44 / مجمع KIADB للطيران / شمال بنغالور]\n• المساحة المستهدفة: [مثال: 15,000–40,000 قدم مربع واجهة تجارية أو صناعية]\n• المتطلبات: تدقيق سندات الملكية واعتمادات BIAAPA وهيكلة الشراكة',
  },
  {
    id: 'executive-fleet',
    division: 'premium-cars',
    timeline: 'Immediate (Within 14 Days)',
    label: 'توفير سيارات فاخرة',
    hint: 'سيارات دفع رباعي معتمدة ونقل مغلق',
    requirements:
      'النطاق: اقتناء سيارات تنفيذية أو نقل أسطول شركات\n• الفئة والطراز: [مثال: Mercedes-Maybach / Range Rover / Lexus هايبرد]\n• التسجيل ومسار التسليم: [نقل بشاحنات مغلقة وفحص فني 180 نقطة]\n• المستندات: سجل صيانة موثق وإتمام نقل الملكية لدى المرور',
  },
  {
    id: 'cold-chain-export',
    division: 'exports',
    timeline: 'Immediate (Within 14 Days)',
    label: 'شحنة تصدير مبردة',
    hint: 'شحن جوي سريع إلى دبي واستيراد فواكه مجففة',
    requirements:
      'النطاق: برنامج تصدير محاصيل طازجة أسبوعي / استيراد فواكه مجففة\n• الأصناف: [مثال: بامية وطماطم وفلفل G4 درجة أولى أو مكسرات وفواكه مجففة بالجملة]\n• الكمية الأسبوعية: [مثال: 4–6 أطنان جواً من BLR إلى دبي DXB أو الدوحة]\n• المعايير: تبريد مسبق 4°C–8°C وتخليص شهادات APEDA والصحة النباتية',
  },
  {
    id: 'turnkey-enterprise',
    division: 'multi-division',
    timeline: 'Next Quarter Planning',
    label: 'تفويض متعدد الأقسام',
    hint: 'عقارات وفرق MEP وأسطول سيارات متكامل',
    requirements:
      'النطاق: شراكة مؤسسية متكاملة بين الهند والإمارات\n• العقارات: [استشارات مجمعات تجارية أو أراضٍ صناعية]\n• القوى العاملة: [فرق صيانة MEP وتكييف وسلامة مواقع]\n• الأسطول والتجارة: [تجهيز سيارات تنفيذية وتنسيق الإمداد عبر مجموعة Mahi وNajmat Group LLC]',
  },
];

export function getQuickInquiryTemplates(language: Language): QuickInquiryTemplate[] {
  if (language === 'hi') return TEMPLATES_HI;
  if (language === 'ar') return TEMPLATES_AR;
  return TEMPLATES_EN;
}

export function getQuickTemplateUiCopy(language: Language) {
  if (language === 'hi') {
    return {
      heading: 'त्वरित पूछताछ टेम्पलेट',
      subheading: 'सामान्य अनुरोधों के लिए एक क्लिक में फ़ॉर्म भरें',
      appliedPrefix: 'टेम्पलेट लागू:',
      undoPrevious: 'पिछला विवरण वापस लाएँ',
      clearTemplate: 'साफ़ करें',
    };
  }
  if (language === 'ar') {
    return {
      heading: 'قوالب الاستفسار السريع',
      subheading: 'تعبئة فورية بنقرة واحدة للطلبات الشائعة',
      appliedPrefix: 'تم تطبيق القالب:',
      undoPrevious: 'استعادة النص السابق',
      clearTemplate: 'مسح',
    };
  }
  return {
    heading: 'Quick Inquiry Templates',
    subheading: 'One-click pre-fill for common mandates',
    appliedPrefix: 'Template applied:',
    undoPrevious: 'Restore previous text',
    clearTemplate: 'Clear',
  };
}
