import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DivisionId } from '../data/enterpriseData';
import { Language, useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

interface VoiceWindow extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

export type VoiceTargetSection =
  | 'top'
  | 'divisions'
  | 'portfolio'
  | 'media'
  | 'track-record'
  | 'client-testimonials'
  | 'reviews'
  | 'iso-certificate'
  | 'export-certifications'
  | 'brochure'
  | 'careers'
  | 'contact';

interface VoiceCommandControlProps {
  onNavigateSection: (sectionId: VoiceTargetSection) => void;
  onSelectDivisionCatalog: (division: DivisionId) => void;
  onVoiceSearchQuery?: (query: string) => void;
}

function getSpeechLocale(language: Language): string {
  if (language === 'hi') return 'hi-IN';
  if (language === 'ar') return 'ar-AE';
  return 'en-US';
}

export function VoiceCommandControl({
  onNavigateSection,
  onSelectDivisionCatalog,
  onVoiceSearchQuery,
}: VoiceCommandControlProps) {
  const { language, t } = useLanguage();
  const { setTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const [panelOpen, setPanelOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'neutral' | 'success' | 'warn'>('neutral');

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dismissTimerRef = useRef<number | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean((window as VoiceWindow).SpeechRecognition || (window as VoiceWindow).webkitSpeechRecognition);

  const clearDismissTimer = () => {
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  };

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped instance errors
    }
    setIsListening(false);
  }, []);

  const scheduleAutoClose = useCallback(() => {
    clearDismissTimer();
    dismissTimerRef.current = window.setTimeout(() => {
      setPanelOpen(false);
      setStatusMessage(null);
    }, 3400);
  }, []);

  const executeSpokenIntent = useCallback(
    (rawText: string): boolean => {
      const normalized = rawText.toLowerCase().trim();
      if (!normalized) return false;

      const finish = (label: string, action: () => void) => {
        action();
        setStatusTone('success');
        setStatusMessage(`${t.voiceNav.navigatingPrefix} ${label}`);
        stopListening();
        scheduleAutoClose();
        return true;
      };

      // Theme switching
      if (/\b(dark\s*mode|night\s*mode|dark\s*theme)\b/.test(normalized) || normalized.includes('डार्क') || normalized.includes('داكن')) {
        return finish(t.voiceNav.commands.darkMode, () => setTheme('dark'));
      }
      if (/\b(light\s*mode|day\s*mode|light\s*theme)\b/.test(normalized) || normalized.includes('लाइट') || normalized.includes('فاتح')) {
        return finish(t.nav.themeLightChip, () => setTheme('light'));
      }

      // Division-filtered catalog voice shortcuts
      if (/\b(manpower|staffing|technicians|labor|labour|workers)\b/.test(normalized) || normalized.includes('मैनपावर') || normalized.includes('القوى العاملة')) {
        return finish(t.catalog.filters.manpower, () => onSelectDivisionCatalog('manpower'));
      }
      if (/\b(real\s*estate|property|properties|land|warehouse|plots)\b/.test(normalized) || normalized.includes('रियल एस्टेट') || normalized.includes('العقار')) {
        return finish(t.catalog.filters['real-estate'], () => onSelectDivisionCatalog('real-estate'));
      }
      if (/\b(cars|vehicles|automotive|luxury\s*car|fleet)\b/.test(normalized) || normalized.includes('कार') || normalized.includes('السيارات')) {
        return finish(t.catalog.filters['premium-cars'], () => onSelectDivisionCatalog('premium-cars'));
      }
      if (/\b(exports|imports|vegetables|fruits|dry\s*fruits|produce)\b/.test(normalized) || normalized.includes('निर्यात') || normalized.includes('التصدير') || normalized.includes('الصادرات')) {
        return finish(t.catalog.filters.exports, () => onSelectDivisionCatalog('exports'));
      }

      // Primary sections
      if (/\b(consultation|consult|contact|quote|book|inquire|inquiry|desk)\b/.test(normalized) || normalized.includes('परामर्श') || normalized.includes('संपर्क') || normalized.includes('استشارة') || normalized.includes('اتصل')) {
        return finish(t.voiceNav.commands.consultation, () => onNavigateSection('contact'));
      }
      if (/\b(portfolio|catalog|catalogue|listings|inventory|products)\b/.test(normalized) || normalized.includes('कैटलॉग') || normalized.includes('पोर्टफोलियो') || normalized.includes('الكتالوج')) {
        return finish(t.voiceNav.commands.portfolio, () => onNavigateSection('portfolio'));
      }
      if (/\b(divisions|services|business|departments)\b/.test(normalized) || normalized.includes('विभाग') || normalized.includes('الأقسام')) {
        return finish(t.voiceNav.commands.divisions, () => onNavigateSection('divisions'));
      }
      if (/\b(testimonials|stories|case\s*studies|clients)\b/.test(normalized) || normalized.includes('प्रशंसापत्र') || normalized.includes('قصص')) {
        return finish(t.voiceNav.commands.testimonials, () => onNavigateSection('client-testimonials'));
      }
      if (/\b(reviews|ratings|feedback)\b/.test(normalized) || normalized.includes('समीक्षा') || normalized.includes('التقييم')) {
        return finish(t.reviews.verifiedBadge, () => onNavigateSection('reviews'));
      }
      if (/\b(operations|map|corridor|locations|global\s*map)\b/.test(normalized) || normalized.includes('मानचित्र') || normalized.includes('संचालन') || normalized.includes('الخريطة') || normalized.includes('العمليات')) {
        return finish(t.voiceNav.commands.operations, () => onNavigateSection('export-certifications'));
      }
      if (/\b(certificates|iso|certifications|compliance|awards)\b/.test(normalized) || normalized.includes('प्रमाणपत्र') || normalized.includes('الشهادات')) {
        return finish(t.nav.brand, () => onNavigateSection('iso-certificate'));
      }
      if (/\b(careers|jobs|hiring|apply|openings)\b/.test(normalized) || normalized.includes('करियर') || normalized.includes('नौकरी') || normalized.includes('الوظائف')) {
        return finish(t.voiceNav.commands.careers, () => onNavigateSection('careers'));
      }
      if (/\b(brochure|pdf|dossier|download)\b/.test(normalized) || normalized.includes('ब्रोशर') || normalized.includes('الكتيب')) {
        return finish(t.footer.quickLinks.brochureSection, () => onNavigateSection('brochure'));
      }
      if (/\b(videos|media|reels)\b/.test(normalized) || normalized.includes('वीडियो') || normalized.includes('الفيديو')) {
        return finish(t.nav.videos, () => onNavigateSection('media'));
      }
      if (/\b(top|home|hero|start|beginning)\b/.test(normalized) || normalized.includes('होम') || normalized.includes('البداية')) {
        return finish(t.nav.scrollTopLabel, () => onNavigateSection('top'));
      }

      return false;
    },
    [
      onNavigateSection,
      onSelectDivisionCatalog,
      scheduleAutoClose,
      setTheme,
      stopListening,
      t,
    ],
  );

  const startListening = useCallback(() => {
    clearDismissTimer();
    setPanelOpen(true);
    setTranscript('');

    if (!isSupported) {
      setIsListening(false);
      setStatusTone('warn');
      setStatusMessage(t.voiceNav.unsupportedNotice);
      return;
    }

    const win = window as VoiceWindow;
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setStatusTone('warn');
      setStatusMessage(t.voiceNav.unsupportedNotice);
      return;
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort errors
    }

    const recognition = new RecognitionCtor();
    recognition.lang = getSpeechLocale(language);
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 3;

    recognition.onresult = (event) => {
      const resultList = event.results;
      const latestIndex = resultList.length - 1;
      if (latestIndex < 0) return;

      const latest = resultList[latestIndex];
      const primaryText = latest[0]?.transcript ?? '';
      setTranscript(primaryText);

      if (latest.isFinal) {
        let matched = false;
        for (let altIdx = 0; altIdx < latest.length; altIdx += 1) {
          const candidate = latest[altIdx]?.transcript ?? '';
          if (executeSpokenIntent(candidate)) {
            matched = true;
            break;
          }
        }
        if (!matched) {
          const cleaned = primaryText
            .replace(/^(search\s+for|find|show\s+me|look\s+for)\s+/i, '')
            .trim();
          if (cleaned && onVoiceSearchQuery) {
            stopListening();
            setPanelOpen(false);
            setStatusMessage(null);
            onVoiceSearchQuery(cleaned);
          } else {
            setStatusTone('warn');
            setStatusMessage(`${t.voiceNav.unrecognizedPrefix} "${primaryText}"`);
            setIsListening(false);
          }
        }
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setStatusTone('warn');
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatusMessage(t.voiceNav.permissionDenied);
      } else {
        setStatusMessage(t.voiceNav.listeningPrompt);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setStatusTone('neutral');
    setStatusMessage(t.voiceNav.listeningPrompt);

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setStatusTone('warn');
      setStatusMessage(t.voiceNav.unsupportedNotice);
    }
  }, [executeSpokenIntent, isSupported, language, onVoiceSearchQuery, stopListening, t]);

  const handleToggleVoice = () => {
    if (isListening) {
      stopListening();
      setPanelOpen(false);
      return;
    }
    if (panelOpen && !isListening) {
      setPanelOpen(false);
      return;
    }
    startListening();
  };

  // Keyboard shortcut Alt+V
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        if (isListening) {
          stopListening();
        } else {
          startListening();
        }
      } else if (e.key === 'Escape' && panelOpen) {
        stopListening();
        setPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isListening, panelOpen, startListening, stopListening]);

  // Close outside click
  useEffect(() => {
    if (!panelOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        stopListening();
        setPanelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [panelOpen, stopListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearDismissTimer();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const quickChips: { label: string; onTrigger: () => void }[] = [
    {
      label: t.voiceNav.commands.consultation,
      onTrigger: () => executeSpokenIntent('consultation'),
    },
    {
      label: t.voiceNav.commands.portfolio,
      onTrigger: () => executeSpokenIntent('portfolio'),
    },
    {
      label: t.voiceNav.commands.divisions,
      onTrigger: () => executeSpokenIntent('divisions'),
    },
    {
      label: t.voiceNav.commands.testimonials,
      onTrigger: () => executeSpokenIntent('testimonials'),
    },
    {
      label: t.voiceNav.commands.operations,
      onTrigger: () => executeSpokenIntent('operations'),
    },
    {
      label: t.voiceNav.commands.careers,
      onTrigger: () => executeSpokenIntent('careers'),
    },
  ];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={handleToggleVoice}
        aria-pressed={isListening}
        aria-expanded={panelOpen}
        aria-label={isListening ? t.voiceNav.stopAria : t.voiceNav.startAria}
        title={isListening ? t.voiceNav.stopAria : t.voiceNav.startAria}
        className={`inline-flex items-center justify-center gap-1.5 px-2.5 min-h-[38px] rounded-md border text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#9A5B13] ${
          isListening
            ? 'bg-[#9A5B13] text-white border-[#9A5B13] shadow-xs'
            : 'bg-white dark:bg-[#1E2228] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#343943] hover:border-[#9A5B13] dark:hover:border-[#D69E56]'
        }`}
      >
        {isListening ? (
          <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Mic className="w-4 h-4 text-[#9A5B13] dark:text-[#D69E56] shrink-0" aria-hidden="true" />
        )}
        <span className="hidden xl:inline">{t.voiceNav.buttonLabel}</span>
      </button>

      <AnimatePresence>
        {panelOpen && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute end-0 mt-2 w-[310px] sm:w-[340px] rounded-xl bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2E343D] shadow-2xl p-4 z-50"
          >
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#EBEAE4] dark:border-[#2A2E35]">
              <div className="flex items-center gap-2 min-w-0">
                <Volume2
                  className={`w-4 h-4 shrink-0 ${
                    isListening ? 'text-[#9A5B13] dark:text-[#F2B766]' : 'text-[#525866] dark:text-[#A8AFB9]'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-display text-xs font-bold text-[#121417] dark:text-[#F7F7F4] truncate">
                  {t.voiceNav.listeningTitle}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  stopListening();
                  setPanelOpen(false);
                }}
                aria-label={t.voiceNav.closeAria}
                className="w-6 h-6 inline-flex items-center justify-center rounded text-[#525866] hover:text-[#121417] dark:text-[#A8AFB9] dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="py-3 space-y-2">
              {statusMessage && (
                <p
                  className={`text-xs leading-relaxed ${
                    statusTone === 'success'
                      ? 'font-semibold text-[#1E6B43] dark:text-[#5BD68D]'
                      : statusTone === 'warn'
                        ? 'text-[#9A5B13] dark:text-[#F2B766]'
                        : 'text-[#4B515C] dark:text-[#C8CDD6]'
                  }`}
                >
                  {statusMessage}
                </p>
              )}

              {transcript && (
                <div className="px-2.5 py-1.5 rounded bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#2E343D] font-mono text-xs text-[#121417] dark:text-[#F7F7F4]">
                  “{transcript}”
                </div>
              )}
            </div>

            <div className="pt-2.5 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
              <div className="text-[11px] font-medium text-[#525866] dark:text-[#A8AFB9] mb-2">
                {t.voiceNav.sampleCommandsLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {quickChips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.onTrigger}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#E3E2DC] dark:border-[#343943] text-[#121417] dark:text-[#F7F7F4] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:text-[#9A5B13] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    “{chip.label}”
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
