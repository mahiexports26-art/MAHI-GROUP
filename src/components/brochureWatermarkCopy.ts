import type { Language } from '../i18n/LanguageContext';

export interface BrochureWatermarkCopy {
  sectionLabel: string;
  toggleLabel: string;
  clientInputLabel: string;
  clientPlaceholder: string;
  styleLabel: string;
  styleDiagonal: string;
  styleTiled: string;
  clearBtn: string;
  activeBadge: string;
  helperText: string;
  quickCustomizeToggle: string;
  generatingLabel: string;
  livePreviewToggleOn: string;
  livePreviewToggleOff: string;
  previewHeaderTitle: string;
  previewHeaderSubtitle: string;
  previewModePages: string;
  previewModePdf: string;
  previewAllPagesBtn: string;
  previewCoverLabel: string;
  previewInteriorOneLabel: string;
  previewInteriorTwoLabel: string;
  previewStatusWatermarked: string;
  previewStatusClean: string;
  previewCompiledHint: string;
  previewCompiledLoading: string;
  previewInspectHint: string;
  presetsBtnLabel: string;
  presetsDropdownTitle: string;
  presetsCustomGroup: string;
  presetsStandardGroup: string;
  savePresetBtn: string;
  savedPresetFeedback: string;
  removePresetAria: string;
  restoreDefaultsBtn: string;
  presetSelectPlaceholder: string;
  usedCountLabel: string;
  emptyPresetsHint: string;
  exportJsonBtn: string;
  exportedJsonFeedback: string;
  exportJsonAria: string;
  importJsonBtn: string;
  importedJsonFeedback: string;
  importJsonError: string;
  importJsonAria: string;
  quickResetBtn: string;
  quickResetFeedback: string;
  quickResetAria: string;
  resetConfirmTitle: string;
  resetConfirmDescription: string;
  resetConfirmCustomCountLabel: string;
  resetConfirmRestoreCountLabel: string;
  resetConfirmAlreadyCleanNote: string;
  resetConfirmCancelBtn: string;
  resetConfirmActionBtn: string;
  presetSearchPlaceholder: string;
  presetSearchAria: string;
  presetSearchEmpty: string;
  presetSearchClearBtn: string;
}

const EN_COPY: BrochureWatermarkCopy = {
  sectionLabel: 'Client Watermark Customization',
  toggleLabel: 'Include client name watermark',
  clientInputLabel: 'Client / Organization Name',
  clientPlaceholder: 'e.g. Prestige Infrastructure Ltd.',
  styleLabel: 'Pattern',
  styleDiagonal: 'Diagonal Stamp',
  styleTiled: 'Tiled Grid',
  clearBtn: 'Clear',
  activeBadge: 'Watermarked PDF Ready',
  helperText:
    'Adds a translucent client-name watermark and "Prepared Exclusively For" attribution across every brochure PDF page.',
  quickCustomizeToggle: 'Client Watermark',
  generatingLabel: 'Preparing PDF...',
  livePreviewToggleOn: 'Hide Live PDF Preview',
  livePreviewToggleOff: 'Live PDF Preview',
  previewHeaderTitle: 'Real-Time PDF Cover & Interior Page Preview',
  previewHeaderSubtitle:
    'Instant miniature sheet rendering showing exact watermark placement across A4 Page 01 (Cover) and Interior Pages 02–03.',
  previewModePages: 'Cover & Interior Sheets',
  previewModePdf: 'Compiled PDF Stream',
  previewAllPagesBtn: 'All 3 Pages',
  previewCoverLabel: 'Page 01 · Cover',
  previewInteriorOneLabel: 'Page 02 · Interior (Divisions)',
  previewInteriorTwoLabel: 'Page 03 · Interior (Directory & ISO)',
  previewStatusWatermarked: 'Watermark Active on All 3 Pages',
  previewStatusClean: 'Standard Edition (No Watermark)',
  previewCompiledHint:
    'Live jsPDF binary output updated automatically with your client watermark settings.',
  previewCompiledLoading: 'Rendering live PDF stream...',
  previewInspectHint: 'Click any A4 page to zoom & inspect watermark placement',
  presetsBtnLabel: 'Presets',
  presetsDropdownTitle: 'Frequent Clients & Watermark Presets',
  presetsCustomGroup: 'Saved & Frequent Clients',
  presetsStandardGroup: 'Corporate Presets',
  savePresetBtn: 'Save Preset',
  savedPresetFeedback: 'Saved',
  removePresetAria: 'Remove saved preset',
  restoreDefaultsBtn: 'Restore defaults',
  presetSelectPlaceholder: 'Quick-select saved client or preset...',
  usedCountLabel: 'used',
  emptyPresetsHint: 'No saved presets. Enter a client name and click Save Preset.',
  exportJsonBtn: 'Export JSON',
  exportedJsonFeedback: 'Backup Saved',
  exportJsonAria: 'Download saved watermark presets and client history as a JSON backup file',
  importJsonBtn: 'Import JSON',
  importedJsonFeedback: 'Restored',
  importJsonError: 'Could not restore: invalid or empty watermark backup JSON file.',
  importJsonAria: 'Restore watermark presets and client history from a saved JSON backup file',
  quickResetBtn: 'Quick Reset',
  quickResetFeedback: 'Defaults Restored',
  quickResetAria: 'Quick reset custom watermark history and restore default sample presets',
  resetConfirmTitle: 'Restore Default Sample Presets?',
  resetConfirmDescription:
    'If your saved client watermark history has become cluttered, this will clear all custom entries and usage counts from this browser and restore the 5 default corporate sample presets.',
  resetConfirmCustomCountLabel: 'Custom / used entries to clear',
  resetConfirmRestoreCountLabel: 'Default sample presets restored',
  resetConfirmAlreadyCleanNote:
    'Your list already matches the 5 default sample presets. Confirming will cleanly refresh them.',
  resetConfirmCancelBtn: 'Cancel',
  resetConfirmActionBtn: 'Restore Default Presets',
  presetSearchPlaceholder: 'Search saved clients or pattern...',
  presetSearchAria: 'Filter saved client watermark presets',
  presetSearchEmpty: 'No saved presets match',
  presetSearchClearBtn: 'Clear search',
};

const HI_COPY: BrochureWatermarkCopy = {
  sectionLabel: 'क्लाइंट वॉटरमार्क कस्टमाइज़ेशन',
  toggleLabel: 'क्लाइंट नाम वॉटरमार्क शामिल करें',
  clientInputLabel: 'क्लाइंट / कंपनी का नाम',
  clientPlaceholder: 'उदा. प्रेस्टीज इन्फ्रास्ट्रक्चर लि.',
  styleLabel: 'पैटर्न',
  styleDiagonal: 'डायगोनल स्टैम्प',
  styleTiled: 'टाइल्ड ग्रिड',
  clearBtn: 'साफ़ करें',
  activeBadge: 'वॉटरमार्क PDF तैयार',
  helperText:
    'ब्रोशर के प्रत्येक PDF पृष्ठ पर पारदर्शी क्लाइंट नाम वॉटरमार्क और "Prepared Exclusively For" अंकन जोड़ता है।',
  quickCustomizeToggle: 'क्लाइंट वॉटरमार्क',
  generatingLabel: 'PDF तैयार हो रहा है...',
  livePreviewToggleOn: 'लाइव PDF पूर्वावलोकन छिपाएं',
  livePreviewToggleOff: 'लाइव PDF पूर्वावलोकन',
  previewHeaderTitle: 'रियल-टाइम PDF कवर और आंतरिक पृष्ठ पूर्वावलोकन',
  previewHeaderSubtitle:
    'A4 पृष्ठ 01 (कवर) और आंतरिक पृष्ठों 02–03 पर सटीक वॉटरमार्क प्लेसमेंट का त्वरित लाइव पूर्वावलोकन।',
  previewModePages: 'कवर और आंतरिक पृष्ठ',
  previewModePdf: 'संकलित PDF फ़ाइल',
  previewAllPagesBtn: 'सभी 3 पृष्ठ',
  previewCoverLabel: 'पृष्ठ 01 · कवर',
  previewInteriorOneLabel: 'पृष्ठ 02 · आंतरिक (विभाग)',
  previewInteriorTwoLabel: 'पृष्ठ 03 · आंतरिक (संपर्क और ISO)',
  previewStatusWatermarked: 'सभी 3 पृष्ठों पर वॉटरमार्क सक्रिय',
  previewStatusClean: 'मानक संस्करण (बिना वॉटरमार्क)',
  previewCompiledHint:
    'आपकी क्लाइंट वॉटरमार्क सेटिंग्स के साथ लाइव जनरेट की गई वास्तविक PDF फ़ाइल।',
  previewCompiledLoading: 'लाइव PDF स्ट्रीम तैयार हो रहा है...',
  previewInspectHint: 'ज़ूम करने और वॉटरमार्क जांचने के लिए किसी भी A4 पृष्ठ पर क्लिक करें',
  presetsBtnLabel: 'प्रीसेट',
  presetsDropdownTitle: 'प्रमुख क्लाइंट और वॉटरमार्क प्रीसेट',
  presetsCustomGroup: 'सहेजे गए और अक्सर उपयोग किए जाने वाले',
  presetsStandardGroup: 'कॉर्पोरेट प्रीसेट',
  savePresetBtn: 'प्रीसेट सहेजें',
  savedPresetFeedback: 'सहेजा गया',
  removePresetAria: 'प्रीसेट हटाएं',
  restoreDefaultsBtn: 'डिफ़ॉल्ट पुनर्स्थापित करें',
  presetSelectPlaceholder: 'सहेजा गया क्लाइंट या प्रीसेट चुनें...',
  usedCountLabel: 'बार उपयोग',
  emptyPresetsHint: 'कोई प्रीसेट सहेजा नहीं गया है। क्लाइंट नाम दर्ज करके प्रीसेट सहेजें।',
  exportJsonBtn: 'JSON निर्यात',
  exportedJsonFeedback: 'बैकअप डाउनलोड हुआ',
  exportJsonAria: 'सहेजे गए वॉटरमार्क प्रीसेट और क्लाइंट इतिहास को JSON बैकअप फ़ाइल के रूप में डाउनलोड करें',
  importJsonBtn: 'JSON आयात',
  importedJsonFeedback: 'पुनर्स्थापित',
  importJsonError: 'पुनर्स्थापित नहीं किया जा सका: अमान्य या रिक्त वॉटरमार्क बैकअप JSON फ़ाइल।',
  importJsonAria: 'सहेजी गई JSON बैकअप फ़ाइल से वॉटरमार्क प्रीसेट और क्लाइंट इतिहास पुनर्स्थापित करें',
  quickResetBtn: 'त्वरित रीसेट',
  quickResetFeedback: 'डिफ़ॉल्ट बहाल',
  quickResetAria: 'कस्टम वॉटरमार्क इतिहास साफ़ करें और डिफ़ॉल्ट सैंपल प्रीसेट बहाल करें',
  resetConfirmTitle: 'डिफ़ॉल्ट सैंपल प्रीसेट पुनर्स्थापित करें?',
  resetConfirmDescription:
    'यदि आपका सहेजा गया क्लाइंट वॉटरमार्क इतिहास अव्यवस्थित हो गया है, तो यह इस ब्राउज़र से सभी कस्टम प्रविष्टियां और उपयोग गणना साफ़ कर देगा और 5 डिफ़ॉल्ट कॉर्पोरेट सैंपल प्रीसेट बहाल करेगा।',
  resetConfirmCustomCountLabel: 'हटाई जाने वाली कस्टम / उपयोग प्रविष्टियां',
  resetConfirmRestoreCountLabel: 'बहाल किए जाने वाले डिफ़ॉल्ट प्रीसेट',
  resetConfirmAlreadyCleanNote:
    'आपकी सूची पहले से ही 5 डिफ़ॉल्ट सैंपल प्रीसेट से मेल खाती है। पुष्टि करने पर वे रीफ्रेश हो जाएंगे।',
  resetConfirmCancelBtn: 'रद्द करें',
  resetConfirmActionBtn: 'डिफ़ॉल्ट प्रीसेट बहाल करें',
  presetSearchPlaceholder: 'सहेजे गए क्लाइंट या पैटर्न खोजें...',
  presetSearchAria: 'सहेजे गए क्लाइंट वॉटरमार्क प्रीसेट फ़िल्टर करें',
  presetSearchEmpty: 'कोई सहेजा गया प्रीसेट मेल नहीं खाया',
  presetSearchClearBtn: 'खोज साफ़ करें',
};

const AR_COPY: BrochureWatermarkCopy = {
  sectionLabel: 'تخصيص العلامة المائية للعميل',
  toggleLabel: 'تضمين علامة مائية باسم العميل',
  clientInputLabel: 'اسم العميل / المؤسسة',
  clientPlaceholder: 'مثال: شركة برستيج للمشاريع المحدودة',
  styleLabel: 'النمط',
  styleDiagonal: 'ختم مائل',
  styleTiled: 'شبكة متكررة',
  clearBtn: 'مسح',
  activeBadge: 'ملف PDF بالعلامة المائية جاهز',
  helperText:
    'يضيف علامة مائية شفافة باسم العميل وإشارة "مُعدّ حصرياً لـ" عبر جميع صفحات الكتيب بصيغة PDF.',
  quickCustomizeToggle: 'علامة مائية للعميل',
  generatingLabel: 'جارٍ تجهيز PDF...',
  livePreviewToggleOn: 'إخفاء المعاينة المباشرة لـ PDF',
  livePreviewToggleOff: 'معاينة PDF المباشرة',
  previewHeaderTitle: 'معاينة فورية لغلاف وصفحات الكتيب الداخلية (PDF)',
  previewHeaderSubtitle:
    'عرض فوري لموضع العلامة المائية عبر صفحة الغلاف 01 والصفحات الداخلية 02–03 بمقاس A4.',
  previewModePages: 'الغلاف والصفحات الداخلية',
  previewModePdf: 'ملف PDF المُجمّع',
  previewAllPagesBtn: 'الصفحات الثلاث',
  previewCoverLabel: 'صفحة 01 · الغلاف',
  previewInteriorOneLabel: 'صفحة 02 · داخلية (الأقسام)',
  previewInteriorTwoLabel: 'صفحة 03 · داخلية (الاتصال وISO)',
  previewStatusWatermarked: 'العلامة المائية مفعّلة على جميع الصفحات الثلاث',
  previewStatusClean: 'الإصدار القياسي (بدون علامة مائية)',
  previewCompiledHint:
    'معاينة مباشرة لملف PDF الفعلي المُنشأ تلقائياً بإعدادات العلامة المائية الخاصة بك.',
  previewCompiledLoading: 'جارٍ تجهيز ملف PDF المباشر...',
  previewInspectHint: 'انقر على أي صفحة A4 للتكبير ومعاينة موضع العلامة المائية',
  presetsBtnLabel: 'الإعدادات المحفوظة',
  presetsDropdownTitle: 'العملاء المتكررون وإعدادات العلامة المائية',
  presetsCustomGroup: 'العملاء المحفوظون والمتكررون',
  presetsStandardGroup: 'الإعدادات المؤسسية الجاهزة',
  savePresetBtn: 'حفظ كإعداد',
  savedPresetFeedback: 'تم الحفظ',
  removePresetAria: 'حذف الإعداد المحفوظ',
  restoreDefaultsBtn: 'استعادة الافتراضي',
  presetSelectPlaceholder: 'اختيار سريع لعميل أو إعداد محفوظ...',
  usedCountLabel: 'مرات الاستخدام',
  emptyPresetsHint: 'لا توجد إعدادات محفوظة. أدخل اسم العميل ثم انقر حفظ كإعداد.',
  exportJsonBtn: 'تصدير JSON',
  exportedJsonFeedback: 'تم تنزيل النسخة',
  exportJsonAria: 'تنزيل إعدادات العلامة المائية المحفوظة وسجل العملاء كملف نسخة احتياطية JSON',
  importJsonBtn: 'استيراد JSON',
  importedJsonFeedback: 'تمت الاستعادة',
  importJsonError: 'تعذرت الاستعادة: ملف النسخة الاحتياطية JSON غير صالح أو فارغ.',
  importJsonAria: 'استعادة إعدادات العلامة المائية وسجل العملاء من ملف نسخة احتياطية JSON محفوظ',
  quickResetBtn: 'إعادة ضبط سريعة',
  quickResetFeedback: 'تمت الاستعادة',
  quickResetAria: 'إعادة ضبط سجل العلامات المائية المخصص واستعادة الإعدادات الافتراضية',
  resetConfirmTitle: 'استعادة الإعدادات النموذجية الافتراضية؟',
  resetConfirmDescription:
    'إذا أصبح سجل العلامات المائية للعملاء مزدحماً، فسيؤدي هذا الإجراء إلى مسح جميع الإدخالات المخصصة وسجل الاستخدام من هذا المتصفح واستعادة الإعدادات النموذجية الافتراضية الخمسة.',
  resetConfirmCustomCountLabel: 'الإدخالات المخصصة التي سيتم مسحها',
  resetConfirmRestoreCountLabel: 'الإعدادات الافتراضية المستعادة',
  resetConfirmAlreadyCleanNote:
    'تطابق قائمتك حالياً الإعدادات الافتراضية الخمسة. سيؤدي التأكيد إلى تحديثها.',
  resetConfirmCancelBtn: 'إلغاء',
  resetConfirmActionBtn: 'استعادة الإعدادات الافتراضية',
  presetSearchPlaceholder: 'ابحث عن عميل محفوظ أو نمط...',
  presetSearchAria: 'تصفية إعدادات العلامة المائية المحفوظة للعملاء',
  presetSearchEmpty: 'لا توجد إعدادات محفوظة تطابق',
  presetSearchClearBtn: 'مسح البحث',
};

export function getBrochureWatermarkCopy(language: Language): BrochureWatermarkCopy {
  if (language === 'hi') return HI_COPY;
  if (language === 'ar') return AR_COPY;
  return EN_COPY;
}
