import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Keyboard, X } from 'lucide-react';
import { Language, useLanguage } from '../i18n/LanguageContext';

export interface SectionShortcut {
  key: string;
  sectionId: string;
  labels: Record<Language, string>;
}

export const SECTION_SHORTCUTS: readonly SectionShortcut[] = [
  {
    key: 'H',
    sectionId: 'top',
    labels: { en: 'Home / Top', hi: 'होम / शीर्ष', ar: 'الرئيسية / الأعلى' },
  },
  {
    key: 'D',
    sectionId: 'divisions',
    labels: { en: 'Business Divisions', hi: 'व्यापार प्रभाग', ar: 'قطاعات الأعمال' },
  },
  {
    key: 'P',
    sectionId: 'portfolio',
    labels: { en: 'Portfolio Catalog', hi: 'पोर्टफोलियो कैटलॉग', ar: 'كتالوج الأعمال' },
  },
  {
    key: 'V',
    sectionId: 'vehicle-sales',
    labels: { en: 'Vehicle Sales & Fleet', hi: 'वाहन बिक्री और फ्लीट', ar: 'مبيعات السيارات والأسطول' },
  },
  {
    key: 'L',
    sectionId: 'leadership',
    labels: { en: 'Leadership', hi: 'नेतृत्व', ar: 'القيادة' },
  },
  {
    key: 'T',
    sectionId: 'track-record',
    labels: { en: 'Track Record', hi: 'ट्रैक रिकॉर्ड', ar: 'سجل الإنجازات' },
  },
  {
    key: 'E',
    sectionId: 'export-certifications',
    labels: { en: 'Export Certifications', hi: 'निर्यात प्रमाणपत्र', ar: 'شهادات التصدير' },
  },
  {
    key: 'M',
    sectionId: 'operations-map',
    labels: { en: 'Operations Map', hi: 'संचालन मानचित्र', ar: 'خريطة العمليات' },
  },
  {
    key: 'J',
    sectionId: 'careers',
    labels: { en: 'Careers & Jobs', hi: 'करियर और नौकरियाँ', ar: 'الوظائف والمهن' },
  },
  {
    key: 'C',
    sectionId: 'contact',
    labels: { en: 'Contact & Consultation', hi: 'संपर्क और परामर्श', ar: 'التواصل والاستشارات' },
  },
];

const SHORTCUT_BY_KEY = new Map<string, SectionShortcut>(
  SECTION_SHORTCUTS.map((item) => [item.key.toLowerCase(), item])
);

const COPY: Record<
  Language,
  {
    jumpedPrefix: string;
    helpHint: string;
    dialogTitle: string;
    dialogSubtitle: string;
    closeLabel: string;
    sectionsHeading: string;
    toolsHeading: string;
    toolSearch: string;
    toolTheme: string;
    toolVoice: string;
    toolHelp: string;
    footerNote: string;
  }
> = {
  en: {
    jumpedPrefix: 'Jumped to',
    helpHint: '? for all',
    dialogTitle: 'Keyboard Shortcuts',
    dialogSubtitle: 'Press any key outside text inputs to jump directly to a section.',
    closeLabel: 'Close keyboard shortcuts',
    sectionsHeading: 'Section Navigation',
    toolsHeading: 'Quick Controls',
    toolSearch: 'Global search',
    toolTheme: 'Toggle light / dark theme',
    toolVoice: 'Toggle voice commands',
    toolHelp: 'Show / hide shortcuts',
    footerNote: 'Shortcuts pause automatically while typing or inside dialogs.',
  },
  hi: {
    jumpedPrefix: 'खोला गया',
    helpHint: 'सभी के लिए ?',
    dialogTitle: 'कीबोर्ड शॉर्टकट',
    dialogSubtitle: 'किसी भी अनुभाग पर तुरंत जाने के लिए टेक्स्ट फ़ील्ड के बाहर कुंजी दबाएँ।',
    closeLabel: 'कीबोर्ड शॉर्टकट बंद करें',
    sectionsHeading: 'अनुभाग नेविगेशन',
    toolsHeading: 'त्वरित नियंत्रण',
    toolSearch: 'ग्लोबल खोज',
    toolTheme: 'लाइट / डार्क थीम बदलें',
    toolVoice: 'वॉइस कमांड चालू / बंद करें',
    toolHelp: 'शॉर्टकट दिखाएँ / छिपाएँ',
    footerNote: 'टाइप करते समय या डायलॉग खुले होने पर शॉर्टकट स्वतः रुक जाते हैं।',
  },
  ar: {
    jumpedPrefix: 'الانتقال إلى',
    helpHint: '? لعرض الكل',
    dialogTitle: 'اختصارات لوحة المفاتيح',
    dialogSubtitle: 'اضغط أي مفتاح خارج حقول النص للانتقال مباشرة إلى القسم.',
    closeLabel: 'إغلاق اختصارات لوحة المفاتيح',
    sectionsHeading: 'التنقل بين الأقسام',
    toolsHeading: 'أدوات سريعة',
    toolSearch: 'البحث الشامل',
    toolTheme: 'تبديل الوضع الفاتح / الداكن',
    toolVoice: 'تفعيل / إيقاف الأوامر الصوتية',
    toolHelp: 'إظهار / إخفاء الاختصارات',
    footerNote: 'تتوقف الاختصارات تلقائياً أثناء الكتابة أو عند فتح النوافذ المنبثقة.',
  },
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"], [role="textbox"], [role="combobox"]'));
}

function hasBlockingModalOpen(ownDialogId: string): boolean {
  const dialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]');
  for (const dialog of dialogs) {
    if (dialog.id !== ownDialogId) {
      return true;
    }
  }
  return false;
}

interface GlobalKeyboardShortcutsProps {
  onNavigateSection: (sectionId: string) => void;
  disabled?: boolean;
}

const HELP_DIALOG_ID = 'global-keyboard-shortcuts-dialog';
const TOAST_DURATION_MS = 1900;

export function GlobalKeyboardShortcuts({
  onNavigateSection,
  disabled = false,
}: GlobalKeyboardShortcutsProps) {
  const { language } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY[language] ?? COPY.en;
  const isRtl = language === 'ar';

  const [helpOpen, setHelpOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ key: string; label: string; token: number } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const triggerShortcutNavigation = useCallback(
    (shortcut: SectionShortcut) => {
      onNavigateSection(shortcut.sectionId);
      setHelpOpen(false);
      clearToastTimer();
      setFeedback({
        key: shortcut.key,
        label: shortcut.labels[language] ?? shortcut.labels.en,
        token: Date.now(),
      });
      toastTimerRef.current = window.setTimeout(() => {
        toastTimerRef.current = null;
        setFeedback(null);
      }, TOAST_DURATION_MS);
    },
    [onNavigateSection, language, clearToastTimer]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;

      if (event.key === 'Escape' && helpOpen) {
        event.preventDefault();
        setHelpOpen(false);
        return;
      }

      if (disabled) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target)) return;
      if (hasBlockingModalOpen(HELP_DIALOG_ID)) return;

      // "?" (Shift + /) toggles the compact shortcut reference modal
      if (event.key === '?') {
        event.preventDefault();
        setHelpOpen((prev) => !prev);
        return;
      }

      const shortcut = SHORTCUT_BY_KEY.get(event.key.toLowerCase());
      if (!shortcut) return;

      event.preventDefault();
      triggerShortcutNavigation(shortcut);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, helpOpen, triggerShortcutNavigation]);

  useEffect(() => clearToastTimer, [clearToastTimer]);

  return (
    <>
      {/* Subtle auto-dismissing jump feedback toast */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        dir={isRtl ? 'rtl' : 'ltr'}
        className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-[95] print:hidden"
      >
        <AnimatePresence mode="wait">
          {feedback && !helpOpen && (
            <motion.div
              key={feedback.token}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
              }
              className="pointer-events-auto dark-keep-bg dark-keep-text inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-[#121417]/95 border border-[#D69E56]/55 text-[#F7F7F4] shadow-xl text-xs whitespace-nowrap"
            >
              <kbd
                dir="ltr"
                className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded bg-[#231D14] border border-[#D69E56]/70 font-mono text-[11px] font-bold text-[#F2C98A]"
              >
                {feedback.key}
              </kbd>
              <span className="text-[#CBD5E1]">{copy.jumpedPrefix}</span>
              <span className="font-semibold text-white">{feedback.label}</span>
              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="ms-1 ps-2 border-s border-white/15 font-mono text-[10px] text-[#D69E56] hover:text-[#F2C98A] cursor-pointer"
              >
                {copy.helpHint}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Compact Keyboard Shortcuts Reference Dialog (opened via "?") */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            key="shortcuts-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.18 }}
            onClick={() => setHelpOpen(false)}
            id={HELP_DIALOG_ID}
            role="dialog"
            aria-modal="true"
            aria-labelledby="keyboard-shortcuts-title"
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4 print:hidden"
          >
            <motion.div
              key="shortcuts-panel"
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: prefersReducedMotion ? 0.01 : 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl border border-[#E3E2DC] dark:border-[#2C313A] bg-[#F7F7F4] dark:bg-[#101317] text-[#121417] dark:text-[#F7F7F4] shadow-2xl overflow-hidden"
            >
              <div className="dark-keep-bg dark-keep-text bg-[#121417] text-white px-5 py-4 flex items-center justify-between gap-3 border-b border-[#D69E56]/30">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Keyboard className="w-4 h-4 text-[#D69E56] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2
                      id="keyboard-shortcuts-title"
                      className="font-display text-base font-bold tracking-tight text-white"
                    >
                      {copy.dialogTitle}
                    </h2>
                    <p className="text-[11px] text-[#CBD5E1] truncate">{copy.dialogSubtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  aria-label={copy.closeLabel}
                  className="w-8 h-8 rounded-md border border-white/15 bg-white/5 hover:bg-white/15 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2C98A] mb-2.5">
                    {copy.sectionsHeading}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SECTION_SHORTCUTS.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => triggerShortcutNavigation(item)}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[#E3E2DC] dark:border-[#2A2E35] bg-white dark:bg-[#161A20] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-xs transition-colors cursor-pointer text-start"
                      >
                        <span className="font-medium text-[#121417] dark:text-[#F7F7F4] truncate">
                          {item.labels[language] ?? item.labels.en}
                        </span>
                        <kbd
                          dir="ltr"
                          className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded border border-[#D9D8D0] dark:border-[#343942] bg-[#F7F7F4] dark:bg-[#101317] font-mono text-[11px] font-bold text-[#9A5B13] dark:text-[#F2C98A] shrink-0"
                        >
                          {item.key}
                        </kbd>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E3E2DC] dark:border-[#2A2E35]">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A5B13] dark:text-[#F2C98A] mb-2.5">
                    {copy.toolsHeading}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {[
                      { label: copy.toolSearch, keys: '/  ·  Ctrl+K' },
                      { label: copy.toolTheme, keys: 'Alt+T' },
                      { label: copy.toolVoice, keys: 'Alt+V' },
                      { label: copy.toolHelp, keys: '?' },
                    ].map((tool) => (
                      <div
                        key={tool.keys}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-white/70 dark:bg-[#161A20]/70 border border-[#EBEAE4] dark:border-[#262B33]"
                      >
                        <span className="text-[#4B515C] dark:text-[#B4BCC8] truncate">
                          {tool.label}
                        </span>
                        <kbd
                          dir="ltr"
                          className="font-mono text-[10px] font-semibold text-[#121417] dark:text-[#F7F7F4] shrink-0"
                        >
                          {tool.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-[#525866] dark:text-[#9CA3AF]">
                  {copy.footerNote}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
