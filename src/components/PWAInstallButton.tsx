import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Download,
  FileText,
  HardDriveDownload,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLanguage, type Language } from '../i18n/LanguageContext';
import {
  getOfflineCacheSnapshot,
  warmEssentialOfflineAssets,
  type OfflineCacheSnapshot,
} from '../utils/offlineCache';
import { BROCHURE_FILENAME, downloadPremiumBrochurePdf } from '../utils/brochurePdf';

export interface PWAInstallButtonProps {
  variant?: 'navbar' | 'footer' | 'drawer';
  className?: string;
}

interface InstallCopy {
  installShort: string;
  installIosShort: string;
  installFull: string;
  installSubline: string;
  installIosFull: string;
  ariaInstall: string;
  modalKicker: string;
  modalTitleIos: string;
  modalTitleGeneral: string;
  modalSubtitle: string;
  iosStep1: string;
  iosStep2: string;
  iosStep3: string;
  browserStep1: string;
  browserStep2: string;
  offlinePackHeading: string;
  offlinePackDesc: string;
  saveOfflineBtn: string;
  savingOfflineBtn: string;
  savedOfflineBtn: string;
  cachedProgress: string;
  downloadBrochureBtn: string;
  closeLabel: string;
}

const COPY_BY_LANGUAGE: Record<Language, InstallCopy> = {
  en: {
    installShort: 'Install',
    installIosShort: 'Install',
    installFull: 'Install Offline App',
    installSubline: 'PWA · Works on site visits without signal',
    installIosFull: 'Install on iPhone / iPad',
    ariaInstall: 'Install Mahi Group offline app (PWA)',
    modalKicker: 'OFFLINE FIELD APP · PWA',
    modalTitleIos: 'Install on iPhone or iPad',
    modalTitleGeneral: 'Install Mahi Group App',
    modalSubtitle:
      'Launch Mahi Group from your home screen with cached corporate brochure PDF and division photography for travel or low-signal site visits.',
    iosStep1: 'Open this page in Safari on your iPhone or iPad.',
    iosStep2: 'Tap the Share icon in Safari’s bottom toolbar.',
    iosStep3: 'Scroll down and tap “Add to Home Screen”, then tap Add.',
    browserStep1: 'Open your browser menu (Chrome, Edge, or Brave) or check the address bar icon.',
    browserStep2: 'Choose “Install Mahi Group” or “Add to Home Screen” for standalone offline access.',
    offlinePackHeading: 'Offline Site-Visit Pack',
    offlinePackDesc:
      'Pre-cache the 2026 Corporate Brochure PDF, North Bangalore real estate photography, and division assets on this device.',
    saveOfflineBtn: 'Save Pack for Offline',
    savingOfflineBtn: 'Caching assets…',
    savedOfflineBtn: 'Offline Pack Ready',
    cachedProgress: '{cached} of {total} assets cached',
    downloadBrochureBtn: 'Brochure PDF',
    closeLabel: 'Close',
  },
  hi: {
    installShort: 'इंस्टॉल',
    installIosShort: 'इंस्टॉल',
    installFull: 'ऑफ़लाइन ऐप इंस्टॉल करें',
    installSubline: 'PWA · बिना नेटवर्क साइट विज़िट के लिए तैयार',
    installIosFull: 'iPhone / iPad पर इंस्टॉल करें',
    ariaInstall: 'Mahi Group ऑफ़लाइन ऐप (PWA) इंस्टॉल करें',
    modalKicker: 'ऑफ़लाइन फ़ील्ड ऐप · PWA',
    modalTitleIos: 'iPhone या iPad पर इंस्टॉल करें',
    modalTitleGeneral: 'Mahi Group ऐप इंस्टॉल करें',
    modalSubtitle:
      'यात्रा या कम नेटवर्क वाली साइट विज़िट के दौरान कैश्ड कॉर्पोरेट ब्रोशर PDF और छवियों के साथ होम स्क्रीन से सीधे ऐप खोलें।',
    iosStep1: 'इस पेज को अपने iPhone या iPad पर Safari में खोलें।',
    iosStep2: 'Safari टूलबार में Share आइकन पर टैप करें।',
    iosStep3: 'नीचे स्क्रॉल करें और “Add to Home Screen” चुनें, फिर Add टैप करें।',
    browserStep1: 'अपने ब्राउज़र मेनू (Chrome, Edge या Brave) या एड्रेस बार आइकन को खोलें।',
    browserStep2: 'ऑफ़लाइन उपयोग के लिए “Install Mahi Group” या “Add to Home Screen” चुनें।',
    offlinePackHeading: 'ऑफ़लाइन साइट-विज़िट पैक',
    offlinePackDesc:
      'इस डिवाइस पर 2026 कॉर्पोरेट ब्रोशर PDF, नॉर्थ बेंगलुरु रियल एस्टेट फ़ोटो और मुख्य डिवीजन छवियां पहले से सेव करें।',
    saveOfflineBtn: 'ऑफ़लाइन के लिए सेव करें',
    savingOfflineBtn: 'कैश किया जा रहा है…',
    savedOfflineBtn: 'ऑफ़लाइन पैक तैयार',
    cachedProgress: '{total} में से {cached} फ़ाइलें कैश्ड',
    downloadBrochureBtn: 'ब्रोशर PDF',
    closeLabel: 'बंद करें',
  },
  ar: {
    installShort: 'تثبيت',
    installIosShort: 'تثبيت',
    installFull: 'تثبيت التطبيق دون إنترنت',
    installSubline: 'PWA · يعمل أثناء الزيارات الميدانية بلا تغطية',
    installIosFull: 'التثبيت على iPhone / iPad',
    ariaInstall: 'تثبيت تطبيق Mahi Group للعمل دون إنترنت',
    modalKicker: 'تطبيق ميداني دون إنترنت · PWA',
    modalTitleIos: 'التثبيت على iPhone أو iPad',
    modalTitleGeneral: 'تثبيت تطبيق Mahi Group',
    modalSubtitle:
      'افتح مجموعة ماهي من الشاشة الرئيسية مع الكتيب المؤسسي PDF والصور الأساسية المحفوظة محلياً للسفر وزيارات المواقع العقارية.',
    iosStep1: 'افتح هذه الصفحة في متصفح Safari على جهاز iPhone أو iPad.',
    iosStep2: 'اضغط على أيقونة المشاركة (Share) في شريط Safari.',
    iosStep3: 'مرّر للأسفل واختر "إضافة إلى الشاشة الرئيسية" ثم اضغط إضافة.',
    browserStep1: 'افتح قائمة المتصفح (Chrome أو Edge أو Brave) أو أيقونة شريط العنوان.',
    browserStep2: 'اختر "تثبيت Mahi Group" أو "إضافة إلى الشاشة الرئيسية" للوصول دون إنترنت.',
    offlinePackHeading: 'حزمة الزيارات الميدانية دون إنترنت',
    offlinePackDesc:
      'احفظ الكتيب المؤسسي PDF لعام 2026 وصور عقارات شمال بنغالور والأقسام الأساسية مسبقاً على هذا الجهاز.',
    saveOfflineBtn: 'حفظ الحزمة دون إنترنت',
    savingOfflineBtn: 'جارٍ الحفظ…',
    savedOfflineBtn: 'الحزمة جاهزة دون إنترنت',
    cachedProgress: 'تم حفظ {cached} من {total} ملفاً',
    downloadBrochureBtn: 'الكتيب PDF',
    closeLabel: 'إغلاق',
  },
};

export function PWAInstallButton({
  variant = 'navbar',
  className = '',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { language } = useLanguage();
  const copy = COPY_BY_LANGUAGE[language] ?? COPY_BY_LANGUAGE.en;
  const dir = language === 'ar' ? 'rtl' : 'ltr';

  const [guideOpen, setGuideOpen] = useState(false);
  const [caching, setCaching] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [snapshot, setSnapshot] = useState<OfflineCacheSnapshot | null>(null);

  useEffect(() => {
    if (!guideOpen) return;
    let active = true;
    void getOfflineCacheSnapshot().then((snap) => {
      if (active) setSnapshot(snap);
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setGuideOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [guideOpen]);

  // Suppress install trigger when already running in standalone installed PWA mode
  if (isInstalled) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setGuideOpen(true);
  };

  const handleWarmOfflinePack = async () => {
    if (caching) return;
    setCaching(true);
    try {
      const result = await warmEssentialOfflineAssets((done, total) => {
        setProgress({ done, total });
      });
      setSnapshot(result);
    } finally {
      setCaching(false);
    }
  };

  const cachedNum = progress && caching ? progress.done : snapshot?.cachedCount ?? 0;
  const totalNum = progress && caching ? progress.total : snapshot?.totalCount ?? 24;
  const progressText = copy.cachedProgress
    .replace('{cached}', String(cachedNum))
    .replace('{total}', String(totalNum));

  const guideModal =
    guideOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mahi-pwa-install-title"
            dir={dir}
            onClick={() => setGuideOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px] print:hidden"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-xl bg-white dark:bg-[#16191D] border border-[#E3E2DC] dark:border-[#2A2E35] shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 bg-[#FAF9F5] dark:bg-[#121519] border-b border-[#E3E2DC] dark:border-[#2A2E35] flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-[#9A5B13] dark:text-[#F2B766]">
                  <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.modalKicker}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label={copy.closeLabel}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#525866] dark:text-[#CBD1DB] hover:text-[#121417] dark:hover:text-white hover:bg-[#EBEAE4] dark:hover:bg-[#22262E] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-5">
                <div className="flex items-start gap-3.5">
                  <img
                    src="/pwa-192x192.png"
                    alt="Mahi Group app icon"
                    className="w-12 h-12 rounded-xl border border-[#D69E56]/60 shrink-0 object-cover bg-[#0B0D10]"
                  />
                  <div className="min-w-0">
                    <h3
                      id="mahi-pwa-install-title"
                      className="font-display text-lg font-bold text-[#121417] dark:text-[#F7F7F4] leading-snug"
                    >
                      {isIOS ? copy.modalTitleIos : copy.modalTitleGeneral}
                    </h3>
                    <p className="mt-1 text-xs text-[#4B515C] dark:text-[#B9C0CC] leading-relaxed">
                      {copy.modalSubtitle}
                    </p>
                  </div>
                </div>

                {/* Guided installation steps */}
                <ol className="space-y-2.5 text-xs text-[#121417] dark:text-[#E5E8EE] bg-[#FAF9F5] dark:bg-[#121519] border border-[#E3E2DC] dark:border-[#2A2E35] rounded-lg p-4">
                  {(isIOS
                    ? [copy.iosStep1, copy.iosStep2, copy.iosStep3]
                    : [copy.browserStep1, copy.browserStep2]
                  ).map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="font-mono text-[11px] font-bold text-[#9A5B13] dark:text-[#F2B766] tabular-nums shrink-0 mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span className="flex-1">
                        {step}
                        {isIOS && idx === 1 && (
                          <Share
                            className="inline-block w-3.5 h-3.5 ms-1.5 text-[#9A5B13] dark:text-[#F2B766] align-text-bottom"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </li>
                  ))}
                </ol>

                {/* Direct offline site-visit asset pack caching */}
                <div className="pt-4 border-t border-[#E3E2DC] dark:border-[#2A2E35] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4]">
                      {copy.offlinePackHeading}
                    </div>
                    {snapshot?.supported !== false && (
                      <span className="font-mono text-[10.5px] text-[#525866] dark:text-[#A8AFB9] tabular-nums">
                        {progressText}
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-[#525866] dark:text-[#A8AFB9] leading-relaxed">
                    {copy.offlinePackDesc}
                  </p>

                  {totalNum > 0 && (
                    <div className="h-1.5 w-full rounded-full bg-[#EBEAE4] dark:bg-[#232830] overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, Math.round((cachedNum / totalNum) * 100))}%` }}
                        className="h-full bg-[#9A5B13] dark:bg-[#D69E56] transition-[width] duration-200"
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={caching}
                      onClick={() => {
                        void handleWarmOfflinePack();
                      }}
                      className={`flex-1 min-w-[165px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-70 ${
                        snapshot?.isComplete
                          ? 'bg-[#126032] text-white hover:bg-[#0E4D28] dark-keep-bg dark-keep-text'
                          : 'bg-[#121417] hover:bg-[#272B30] dark:bg-[#D69E56] dark:hover:bg-[#E5B06B] text-white dark:text-[#121417]'
                      }`}
                    >
                      {snapshot?.isComplete ? (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <HardDriveDownload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {caching
                          ? copy.savingOfflineBtn
                          : snapshot?.isComplete
                            ? copy.savedOfflineBtn
                            : copy.saveOfflineBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        void downloadPremiumBrochurePdf();
                      }}
                      aria-label={`${copy.downloadBrochureBtn} (${BROCHURE_FILENAME})`}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-md border border-[#D9D8D0] dark:border-[#323842] bg-white dark:bg-[#1E2228] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
                      <span>{copy.downloadBrochureBtn}</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="w-full py-2 min-h-[38px] rounded-md bg-[#EBEAE4] dark:bg-[#232830] hover:bg-[#DFDDD5] dark:hover:bg-[#2B313B] text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                >
                  {copy.closeLabel}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (variant === 'footer') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            void handlePrimaryClick();
          }}
          aria-label={copy.ariaInstall}
          className={`group w-full inline-flex items-center gap-3 ps-2.5 pe-4 py-2.5 rounded-lg bg-white dark:bg-[#16191D] hover:bg-[#FAF7F0] dark:hover:bg-[#1E232A] text-[#121417] dark:text-[#F7F7F4] border border-[#9A5B13]/55 dark:border-[#D69E56]/55 hover:border-[#9A5B13] dark:hover:border-[#F2B766] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] print:hidden ${className}`}
        >
          <span className="w-9 h-9 rounded-lg bg-[#121417] dark:bg-[#D69E56] text-[#F2B766] dark:text-[#121417] inline-flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="text-start leading-tight min-w-0">
            <span className="block font-display text-xs font-bold text-[#121417] dark:text-[#F7F7F4] group-hover:text-[#9A5B13] dark:group-hover:text-[#F2B766] transition-colors truncate">
              {isIOS && !isInstallable ? copy.installIosFull : copy.installFull}
            </span>
            <span className="block text-[10px] text-[#525866] dark:text-[#A8AFB9] truncate mt-0.5">
              {copy.installSubline}
            </span>
          </span>
        </button>
        {guideModal}
      </>
    );
  }

  if (variant === 'drawer') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            void handlePrimaryClick();
          }}
          aria-label={copy.ariaInstall}
          className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#9A5B13]/45 dark:border-[#D69E56]/45 bg-[#FAF7F0] dark:bg-[#1B1E24] hover:border-[#9A5B13] dark:hover:border-[#F2B766] text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] print:hidden ${className}`}
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <Download className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
            <span className="text-start leading-tight min-w-0">
              <span className="block text-xs font-semibold truncate">
                {isIOS && !isInstallable ? copy.installIosFull : copy.installFull}
              </span>
              <span className="block text-[10px] text-[#525866] dark:text-[#A8AFB9] truncate">
                {copy.installSubline}
              </span>
            </span>
          </span>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9A5B13] dark:text-[#F2B766] shrink-0">
            PWA
          </span>
        </button>
        {guideModal}
      </>
    );
  }

  // Compact navbar utility trigger — never wraps, never widens bar excessively
  return (
    <>
      <button
        type="button"
        onClick={() => {
          void handlePrimaryClick();
        }}
        aria-label={copy.ariaInstall}
        title={isIOS && !isInstallable ? copy.installIosFull : copy.installFull}
        className={`hidden md:inline-flex items-center justify-center gap-1.5 w-9 xl:w-auto xl:px-2.5 min-h-[38px] rounded-md border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] print:hidden ${
          isInstallable
            ? 'bg-[#9A5B13]/12 dark:bg-[#D69E56]/18 border-[#9A5B13] dark:border-[#D69E56] text-[#9A5B13] dark:text-[#F2B766] hover:bg-[#9A5B13]/20 dark:hover:bg-[#D69E56]/28'
            : 'bg-transparent border-[#D9D8D0] dark:border-[#2E333C] text-[#121417] dark:text-[#E6E8EC] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] dark:hover:text-[#F2B766]'
        } ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden xl:inline">
          {isIOS && !isInstallable ? copy.installIosShort : copy.installShort}
        </span>
      </button>
      {guideModal}
    </>
  );
}
