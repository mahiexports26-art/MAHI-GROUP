import type { Language } from '../i18n/LanguageContext';

export type WhatsAppQuickDepartmentId = 'manpower' | 'real-estate' | 'premium-cars';

export interface WhatsAppDepartmentQuickConfig {
  id: WhatsAppQuickDepartmentId;
  shortLabel: string;
  deskLabel: string;
  quickReplies: string[];
}

export interface WhatsAppQuickReplyCopyBundle {
  popoverTitle: string;
  popoverSubtitle: string;
  selectDepartmentLabel: string;
  routedLeadPrefix: string;
  quickRepliesLabel: string;
  customMessageLabel: string;
  customMessagePlaceholder: string;
  sendBtnPrefix: string;
  closeAriaLabel: string;
  departments: Record<WhatsAppQuickDepartmentId, WhatsAppDepartmentQuickConfig>;
}

export const WHATSAPP_QUICK_REPLY_COPY: Record<Language, WhatsAppQuickReplyCopyBundle> = {
  en: {
    popoverTitle: 'Direct Department Routing',
    popoverSubtitle: 'Choose a division desk & quick inquiry to open WhatsApp directly.',
    selectDepartmentLabel: 'Select Department',
    routedLeadPrefix: 'Direct Desk',
    quickRepliesLabel: 'Quick-Reply Prompts',
    customMessageLabel: 'Your WhatsApp Message',
    customMessagePlaceholder: 'Write or refine your inquiry message...',
    sendBtnPrefix: 'Chat with',
    closeAriaLabel: 'Close WhatsApp department selector',
    departments: {
      manpower: {
        id: 'manpower',
        shortLabel: 'Manpower',
        deskLabel: 'Manpower & Trade Testing',
        quickReplies: [
          'Need trade-tested MEP & HVAC crew quote',
          'Looking for facility & site safety staffing',
          'Inquiring about India–UAE workforce deployment',
        ],
      },
      'real-estate': {
        id: 'real-estate',
        shortLabel: 'Real Estate',
        deskLabel: 'Real Estate & Land Advisory',
        quickReplies: [
          'Request commercial floor & office lease details',
          'Inquiring about Bangalore industrial / land plots',
          'Schedule a verified site walkthrough',
        ],
      },
      'premium-cars': {
        id: 'premium-cars',
        shortLabel: 'Cars',
        deskLabel: 'Premium Cars & Fleet Desk',
        quickReplies: [
          'Check pricing & 180-point inspection report',
          'Schedule a private vehicle viewing / test drive',
          'Inquire about executive fleet or custom sourcing',
        ],
      },
    },
  },
  hi: {
    popoverTitle: 'सीधा विभाग रूटिंग डेस्क',
    popoverSubtitle: 'सीधे WhatsApp चैट खोलने के लिए विभाग और त्वरित संदेश चुनें।',
    selectDepartmentLabel: 'विभाग चुनें',
    routedLeadPrefix: 'प्रमुख डेस्क',
    quickRepliesLabel: 'त्वरित संदेश विकल्प',
    customMessageLabel: 'आपका WhatsApp संदेश',
    customMessagePlaceholder: 'अपना संदेश लिखें या संपादित करें...',
    sendBtnPrefix: 'चैट करें:',
    closeAriaLabel: 'WhatsApp विभाग चयनकर्ता बंद करें',
    departments: {
      manpower: {
        id: 'manpower',
        shortLabel: 'मैनपावर',
        deskLabel: 'मैनपावर और ट्रेड टेस्टिंग',
        quickReplies: [
          'ट्रेड-टेस्टेड MEP और HVAC टीम का कोटेशन चाहिए',
          'सुविधा और साइट सुरक्षा स्टाफिंग के लिए पूछताछ',
          'भारत–UAE कार्यबल तैनाती की जानकारी चाहिए',
        ],
      },
      'real-estate': {
        id: 'real-estate',
        shortLabel: 'रियल एस्टेट',
        deskLabel: 'रियल एस्टेट एवं भूमि सलाह',
        quickReplies: [
          'कमर्शियल फ़्लोर और ऑफिस स्पेस का विवरण भेजें',
          'बेंगलुरु औद्योगिक / लैंड प्लॉट की जानकारी चाहिए',
          'साइट विज़िट / वॉकथ्रू का समय तय करें',
        ],
      },
      'premium-cars': {
        id: 'premium-cars',
        shortLabel: 'कार्स',
        deskLabel: 'प्रीमियम कार्स एवं फ़्लीट डेस्क',
        quickReplies: [
          'कीमत और 180-पॉइंट निरीक्षण रिपोर्ट साझा करें',
          'निजी वाहन व्यूइंग / टेस्ट ड्राइव बुक करें',
          'एग्ज़ीक्यूटिव फ़्लीट या विशेष कार सोर्सिंग पूछताछ',
        ],
      },
    },
  },
  ar: {
    popoverTitle: 'توجيه مباشر للأقسام',
    popoverSubtitle: 'اختر القسم والرد السريع لبدء المحادثة عبر واتساب مباشرة.',
    selectDepartmentLabel: 'اختر القسم',
    routedLeadPrefix: 'المكتب المباشر',
    quickRepliesLabel: 'رسائل سريعة جاهزة',
    customMessageLabel: 'رسالتك عبر واتساب',
    customMessagePlaceholder: 'اكتب استفسارك أو عدّل الرسالة...',
    sendBtnPrefix: 'مراسلة',
    closeAriaLabel: 'إغلاق محدد أقسام واتساب',
    departments: {
      manpower: {
        id: 'manpower',
        shortLabel: 'القوى العاملة',
        deskLabel: 'القوى العاملة والاختبار المهني',
        quickReplies: [
          'أحتاج عرض سعر لفرق MEP وHVAC معتمدة',
          'استفسار عن كوادر الصيانة والسلامة للمواقع',
          'توفير وتجهيز عمالة بين الهند والإمارات',
        ],
      },
      'real-estate': {
        id: 'real-estate',
        shortLabel: 'العقارات',
        deskLabel: 'الاستشارات العقارية والأراضي',
        quickReplies: [
          'طلب تفاصيل الطوابق التجارية والمكاتب المتاحة',
          'استفسار عن الأراضي الصناعية في بنغالور',
          'تحديد موعد معاينة ميدانية للعقار',
        ],
      },
      'premium-cars': {
        id: 'premium-cars',
        shortLabel: 'السيارات',
        deskLabel: 'مكتب السيارات الفاخرة والأسطول',
        quickReplies: [
          'الاستعلام عن السعر وتقرير الفحص من 180 نقطة',
          'حجز موعد معاينة خاصة أو تجربة قيادة',
          'استفسار عن أسطول تنفيذي أو طلب سيارة خاصة',
        ],
      },
    },
  },
};
