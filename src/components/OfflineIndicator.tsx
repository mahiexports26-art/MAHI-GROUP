import { useEffect, useRef, useState } from 'react';
import { FileDown, RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage, type Language } from '../i18n/LanguageContext';
import { downloadPremiumBrochurePdf } from '../utils/brochurePdf';
import {
  applyPwaUpdate,
  dismissPwaUpdateBanner,
  subscribePwaUpdateState,
  type PwaUpdateState,
} from '../utils/offlineCache';

interface OfflineCopy {
  offlineTitle: string;
  offlineSubtitle: string;
  brochureAction: string;
  backOnline: string;
  updateReady: string;
  refreshAction: string;
  dismissAria: string;
}

const COPY_BY_LANGUAGE: Record<Language, OfflineCopy> = {
  en: {
    offlineTitle: 'Offline Mode',
    offlineSubtitle: 'Showing cached imagery & brochure for field access.',
    brochureAction: 'Brochure PDF',
    backOnline: 'Connection restored — back online.',
    updateReady: 'Updated catalog & brochure available.',
    refreshAction: 'Refresh',
    dismissAria: 'Dismiss notification',
  },
  hi: {
    offlineTitle: 'ऑफ़लाइन मोड',
    offlineSubtitle: 'फ़ील्ड उपयोग के लिए कैश्ड छवियां और ब्रोशर उपलब्ध हैं।',
    brochureAction: 'ब्रोशर PDF',
    backOnline: 'कनेक्शन बहाल — आप फिर से ऑनलाइन हैं।',
    updateReady: 'नया कैटलॉग और ब्रोशर अपडेट उपलब्ध है।',
    refreshAction: 'रीफ़्रेश करें',
    dismissAria: 'सूचना बंद करें',
  },
  ar: {
    offlineTitle: 'الوضع دون إنترنت',
    offlineSubtitle: 'يتم عرض الصور والكتيب المحفوظة للوصول الميداني.',
    brochureAction: 'الكتيب PDF',
    backOnline: 'تمت استعادة الاتصال — أنت متصل الآن.',
    updateReady: 'يتوفر تحديث جديد للكتالوج والكتيب.',
    refreshAction: 'تحديث',
    dismissAria: 'إغلاق الإشعار',
  },
};

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { language } = useLanguage();
  const copy = COPY_BY_LANGUAGE[language] ?? COPY_BY_LANGUAGE.en;
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const prefersReducedMotion = useReducedMotion();

  const wasOfflineRef = useRef(false);
  const [showReconnected, setShowReconnected] = useState(false);
  const [swState, setSwState] = useState<PwaUpdateState>({
    offlineReady: false,
    needRefresh: false,
  });

  useEffect(() => {
    return subscribePwaUpdateState(setSwState);
  }, []);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      setShowReconnected(false);
      return;
    }
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setShowReconnected(true);
      const timer = window.setTimeout(() => setShowReconnected(false), 3600);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline]);

  const activeMode = !isOnline
    ? 'offline'
    : showReconnected
      ? 'reconnected'
      : swState.needRefresh
        ? 'update'
        : null;

  return (
    <AnimatePresence>
      {activeMode && (
        <motion.div
          key={activeMode}
          dir={dir}
          role={activeMode === 'offline' ? 'status' : 'alert'}
          aria-live="polite"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          className={`fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] lg:bottom-5 start-3 sm:start-4 z-50 max-w-[calc(100vw-1.5rem)] sm:max-w-md rounded-lg border px-3.5 py-2.5 shadow-xl flex items-center gap-3 print:hidden ${
            activeMode === 'offline'
              ? 'bg-[#121417] text-[#F7F7F4] border-[#D69E56] dark-keep-bg dark-keep-text'
              : activeMode === 'reconnected'
                ? 'bg-[#126032] text-white border-[#5BD68D]/60 dark-keep-bg dark-keep-text'
                : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#9A5B13]/60 dark:border-[#D69E56]/60'
          }`}
        >
          {activeMode === 'offline' && (
            <>
              <WifiOff className="w-4 h-4 text-[#F2B766] shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="text-xs font-semibold text-[#F7F7F4]">{copy.offlineTitle}</div>
                <div className="text-[11px] text-[#CBD1DB] mt-0.5">{copy.offlineSubtitle}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void downloadPremiumBrochurePdf();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.brochureAction}</span>
              </button>
            </>
          )}

          {activeMode === 'reconnected' && (
            <>
              <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">{copy.backOnline}</span>
            </>
          )}

          {activeMode === 'update' && (
            <>
              <RefreshCw
                className="w-4 h-4 text-[#9A5B13] dark:text-[#F2B766] shrink-0"
                aria-hidden="true"
              />
              <span className="text-xs font-medium flex-1">{copy.updateReady}</span>
              <button
                type="button"
                onClick={() => {
                  void applyPwaUpdate();
                }}
                className="px-2.5 py-1.5 rounded-md bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] text-[11px] font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
              >
                {copy.refreshAction}
              </button>
              <button
                type="button"
                onClick={dismissPwaUpdateBanner}
                aria-label={copy.dismissAria}
                className="p-1 rounded text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
