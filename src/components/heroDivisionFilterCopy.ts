import type { DivisionId, KpiMetric } from '../data/enterpriseData';
import type { Language } from '../i18n/LanguageContext';

export type HeroDivisionFilterId = 'all' | DivisionId;

export interface HeroDivisionFilterCopyBundle {
  filterKicker: string;
  tabListAriaLabel: string;
  allTabLabel: string;
  capabilitiesHeading: string;
  allCapabilitiesSubtitle: string;
  inspectDivisionCtaPrefix: string;
  divisionGuaranteeLabel: string;
  tabs: Record<HeroDivisionFilterId, string>;
  divisionKpis: Record<DivisionId, KpiMetric[]>;
}

export const HERO_DIVISION_FILTER_ORDER: HeroDivisionFilterId[] = [
  'all',
  'manpower',
  'real-estate',
  'premium-cars',
  'exports',
];

export const HERO_DIVISION_FILTER_COPY: Record<
  Language,
  HeroDivisionFilterCopyBundle
> = {
  en: {
    filterKicker: 'Quick-Filter by Division',
    tabListAriaLabel: 'Filter hero statistics and capabilities by division',
    allTabLabel: 'All Divisions',
    capabilitiesHeading: 'Featured Division Capabilities',
    allCapabilitiesSubtitle: 'Core operational strength across all four verticals',
    inspectDivisionCtaPrefix: 'Open',
    divisionGuaranteeLabel: 'Standard',
    tabs: {
      all: 'All Divisions',
      manpower: 'Manpower',
      'real-estate': 'Real Estate',
      'premium-cars': 'Premium Cars',
      exports: 'Exports & Imports',
    },
    divisionKpis: {
      manpower: [
        {
          value: '1,850+',
          label: 'Deployed Specialists',
          detail: 'Trade-tested MEP, HVAC, civil & facility teams on active site contracts',
        },
        {
          value: '48 hrs',
          label: 'Mobilization SLA',
          detail: 'Guaranteed standby replacement for mission-critical plant and project roles',
        },
        {
          value: '100%',
          label: 'Statutory Compliance',
          detail: 'Verified PF/ESIC payroll, safety audits, and background screening',
        },
        {
          value: '14 Years',
          label: 'Turnkey Workforce Track',
          detail: 'Cross-border industrial staffing across India and GCC corridors',
        },
      ],
      'real-estate': [
        {
          value: '420,000 sq ft',
          label: 'Managed Asset Footprint',
          detail: 'Corporate floors, commercial complexes, and logistics spaces under mandate',
        },
        {
          value: '100%',
          label: 'Clear Title & A-Khata',
          detail: 'BIAPPA, RERA, and DC-converted Bangalore corridor due diligence',
        },
        {
          value: '28+',
          label: 'Vetted Land & Commercial Lots',
          detail: 'NH-44 Airport corridor, Aerospace Park, and STRR industrial holdings',
        },
        {
          value: '14 Years',
          label: 'Advisory Execution',
          detail: 'Direct landlord negotiation, legal vetting, and closing coordination',
        },
      ],
      'premium-cars': [
        {
          value: '200+',
          label: 'Executive Vehicles Delivered',
          detail: 'Flagship SUVs, luxury sedans, and corporate MPVs delivered annually',
        },
        {
          value: '180-Pt',
          label: 'Diagnostic Audit',
          detail: 'Multi-point mechanical, chassis, and service history verification',
        },
        {
          value: '48 hrs',
          label: 'Enclosed Carrier Dispatch',
          detail: 'Insured hydraulic carrier logistics and pan-India RTO ownership transfer',
        },
        {
          value: '100%',
          label: 'Clear Customs & RTO Title',
          detail: 'CBU port clearance (UAE/UK/EU) and verified Indian-spec registration',
        },
      ],
      exports: [
        {
          value: '4°C–8°C',
          label: 'Continuous Cold-Chain',
          detail: 'Pre-cooled packhouse grading for export-grade fruits and vegetables',
        },
        {
          value: '99.2%',
          label: 'Arrival Freshness Integrity',
          detail: 'Sub-4-hour farm-to-chiller dispatch across BLR–DXB–GCC corridors',
        },
        {
          value: '24+',
          label: 'Produce & Dry Fruit Lines',
          detail: 'Alphonso mangoes, pomegranates, almonds, pistachios, and Medjool dates',
        },
        {
          value: '100%',
          label: 'APEDA & Dubai Customs Cleared',
          detail: 'Phytosanitary certification coordinated with Najmat Group LLC Dubai',
        },
      ],
    },
  },
  hi: {
    filterKicker: 'विभाग के अनुसार त्वरित फ़िल्टर',
    tabListAriaLabel: 'विभाग के अनुसार प्रमुख आंकड़े और क्षमताएं फ़िल्टर करें',
    allTabLabel: 'सभी विभाग',
    capabilitiesHeading: 'प्रमुख विभागीय क्षमताएं',
    allCapabilitiesSubtitle: 'सभी चार कार्यक्षेत्रों में मुख्य परिचालन क्षमताएं',
    inspectDivisionCtaPrefix: 'खोलें:',
    divisionGuaranteeLabel: 'मानक',
    tabs: {
      all: 'सभी विभाग',
      manpower: 'मैनपावर',
      'real-estate': 'रियल एस्टेट',
      'premium-cars': 'प्रीमियम कार्स',
      exports: 'निर्यात व आयात',
    },
    divisionKpis: {
      manpower: [
        {
          value: '1,850+',
          label: 'तैनात तकनीकी विशेषज्ञ',
          detail: 'सक्रिय अनुबंधों पर ट्रेड-टेस्टेड MEP, HVAC, सिविल और सुविधा कर्मी',
        },
        {
          value: '48 hrs',
          label: 'रिप्लेसमेंट SLA',
          detail: 'महत्वपूर्ण प्रोजेक्ट भूमिकाओं पर 48 घंटे के भीतर गारंटीड प्रतिस्थापन',
        },
        {
          value: '100%',
          label: 'वैधानिक अनुपालन',
          detail: 'सत्यापित PF/ESIC पेरोल, सुरक्षा ऑडिट और पृष्ठभूमि सत्यापन',
        },
        {
          value: '14 Years',
          label: 'कार्यबल निष्पादन अनुभव',
          detail: 'भारत और खाड़ी (GCC) कॉरिडोर में निरंतर औद्योगिक स्टाफिंग',
        },
      ],
      'real-estate': [
        {
          value: '420,000 sq ft',
          label: 'प्रबंधित संपत्ति क्षेत्र',
          detail: 'कॉर्पोरेट फ़्लोर, कमर्शियल कॉम्प्लेक्स और लॉजिस्टिक्स हब',
        },
        {
          value: '100%',
          label: 'स्पष्ट टाइटल व A-Khata',
          detail: 'BIAPPA, RERA और DC रूपांतरण के साथ पूर्ण कानूनी जांच',
        },
        {
          value: '28+',
          label: 'सत्यापित भूमि व प्लॉट',
          detail: 'NH-44 एयरपोर्ट कॉरिडोर, एयरोस्पेस पार्क और STRR औद्योगिक ज़मीन',
        },
        {
          value: '14 Years',
          label: 'संपत्ति सलाह अनुभव',
          detail: 'प्रत्यक्ष सौदा समन्वय, दस्तावेज़ सत्यापन और रजिस्ट्रेशन',
        },
      ],
      'premium-cars': [
        {
          value: '200+',
          label: 'एग्ज़ीक्यूटिव वाहन डिलीवर',
          detail: 'प्रति वर्ष लग्जरी एसयूवी, सेडान और कॉर्पोरेट MPV डिलीवरी',
        },
        {
          value: '180-Pt',
          label: 'डायग्नोस्टिक निरीक्षण',
          detail: 'मल्टी-पॉइंट मैकेनिकल, चेसिस और सर्विस इतिहास सत्यापन',
        },
        {
          value: '48 hrs',
          label: 'एनक्लोज़्ड कैरियर डिस्पैच',
          detail: 'बीमित हाइड्रोलिक कैरियर ट्रांसपोर्ट और अखिल भारतीय RTO ट्रांसफर',
        },
        {
          value: '100%',
          label: 'स्पष्ट कस्टम्स व RTO पेपरवर्क',
          detail: 'CBU पोर्ट क्लीयरेंस (UAE/UK/EU) और सत्यापित भारतीय पंजीकरण',
        },
      ],
      exports: [
        {
          value: '4°C–8°C',
          label: 'निरंतर कोल्ड-चेन',
          detail: 'निर्यात-ग्रेड फलों और सब्जियों के लिए प्री-कूल्ड पैकहाउस ग्रेडिंग',
        },
        {
          value: '99.2%',
          label: 'ताज़गी आगमन दर',
          detail: 'BLR–DXB–GCC मार्गों पर 4 घंटे के भीतर फार्म-टू-चिलर डिस्पैच',
        },
        {
          value: '24+',
          label: 'कृषि व ड्राई फ्रूट्स श्रेणियां',
          detail: 'अल्फांसो आम, अनार, बादाम, पिस्ता, काजू और मेजूल खजूर',
        },
        {
          value: '100%',
          label: 'APEDA व दुबई कस्टम्स प्रमाणित',
          detail: 'नजमत ग्रुप LLC दुबई के साथ फाइटोसैनिटरी और बंदरगाह क्लीयरेंस',
        },
      ],
    },
  },
  ar: {
    filterKicker: 'تصفية سريعة حسب القسم',
    tabListAriaLabel: 'تصفية الإحصائيات والقدرات الرئيسية حسب القسم',
    allTabLabel: 'جميع الأقسام',
    capabilitiesHeading: 'أبرز قدرات القسم المختار',
    allCapabilitiesSubtitle: 'القدرات التشغيلية الأساسية عبر القطاعات الأربعة',
    inspectDivisionCtaPrefix: 'استكشاف',
    divisionGuaranteeLabel: 'المعيار',
    tabs: {
      all: 'جميع الأقسام',
      manpower: 'القوى العاملة',
      'real-estate': 'العقارات',
      'premium-cars': 'السيارات الفاخرة',
      exports: 'الصادرات والواردات',
    },
    divisionKpis: {
      manpower: [
        {
          value: '1,850+',
          label: 'كادر فني موزّع',
          detail: 'فرق MEP وHVAC وإنشاءات ومرافق معتمدة بعقود تشغيلية',
        },
        {
          value: '48 hrs',
          label: 'سرعة التجهيز والبديل',
          detail: 'ضمان الاستبدال خلال 48 ساعة للأدوار الهندسية الحرجة',
        },
        {
          value: '100%',
          label: 'امتثال نظامي ورواتب',
          detail: 'إدارة رواتب PF/ESIC وتدقيق سلامة وفحص خلفيات معتمد',
        },
        {
          value: '14 Years',
          label: 'خبرة توريد الكوادر',
          detail: 'تنفيذ مباشر للتوظيف الصناعي بين الهند ودول الخليج',
        },
      ],
      'real-estate': [
        {
          value: '420,000 sq ft',
          label: 'مساحات عقارية مدارة',
          detail: 'طوابق شركات ومجمعات تجارية ومراكز لوجستية معتمدة',
        },
        {
          value: '100%',
          label: 'صكوك موثقة وA-Khata',
          detail: 'فحص قانوني كامل وفق BIAPPA وRERA والتحويل النظامي',
        },
        {
          value: '28+',
          label: 'أراضٍ وعقارات معتمدة',
          detail: 'ممر مطار بنغالور NH-44 وAerospace Park وأراضي STRR الصناعية',
        },
        {
          value: '14 Years',
          label: 'تنفيذ استشاري عقاري',
          detail: 'تفاوض مباشر وتدقيق سندات الملكية وإتمام الصفقات',
        },
      ],
      'premium-cars': [
        {
          value: '200+',
          label: 'مركبة فاخرة مسلّمة',
          detail: 'سيارات دفع رباعي وسيدان تنفيذية وأساطيل شركات سنوياً',
        },
        {
          value: '180-Pt',
          label: 'فحص تشخيصي شامل',
          detail: 'فحص ميكانيكي وهيكلي وسجل صيانة معتمد متعدد النقاط',
        },
        {
          value: '48 hrs',
          label: 'شحن بناقلات مغلقة',
          detail: 'نقل هيدروليكي مؤمّن وإتمام إجراءات نقل الملكية RTO',
        },
        {
          value: '100%',
          label: 'تخليص جمركي وملكية واضحة',
          detail: 'استيراد CBU (الإمارات/أوروبا) وتسجيل مواصفات محلية معتمد',
        },
      ],
      exports: [
        {
          value: '4°C–8°C',
          label: 'سلسلة تبريد مستمرة',
          detail: 'فرز وتبريد مسبق للخضروات والفواكه بمعايير التصدير العالمية',
        },
        {
          value: '99.2%',
          label: 'سلامة الوصول الطازج',
          detail: 'شحن سريع من المزرعة للتبريد عبر خطوط بنغالور–دبي–الخليج',
        },
        {
          value: '24+',
          label: 'خطوط منتجات ومكسرات',
          detail: 'مانجو ألفونسو ورمان ولوز وفستق وكاجو وتمر المجدول',
        },
        {
          value: '100%',
          label: 'تخليص APEDA وجمارك دبي',
          detail: 'شهادات صحة نباتية وتنسيق مباشر عبر نجمة نجمات في دبي',
        },
      ],
    },
  },
};
