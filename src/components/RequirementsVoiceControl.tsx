import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, CheckCircle2, Mic, MicOff, RotateCcw, Square, X } from 'lucide-react';
import { Language } from '../i18n/LanguageContext';

interface SpeechRecAlt {
  transcript: string;
  confidence?: number;
}

interface SpeechRecResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecAlt;
}

interface SpeechRecResultList {
  length: number;
  [index: number]: SpeechRecResult;
}

interface SpeechRecEvent extends Event {
  resultIndex?: number;
  results: SpeechRecResultList;
}

interface SpeechRecErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  onstart: (() => void) | null;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onerror: ((e: SpeechRecErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecCtor = new () => SpeechRecInstance;

interface SpeechRecWindow extends Window {
  SpeechRecognition?: SpeechRecCtor;
  webkitSpeechRecognition?: SpeechRecCtor;
}

export type DictationLocaleKey = 'en' | 'hi' | 'ar';

const DICTATION_BCP47: Record<DictationLocaleKey, string> = {
  en: 'en-US',
  hi: 'hi-IN',
  ar: 'ar-AE',
};

const LOCALE_SHORT_LABELS: Record<DictationLocaleKey, string> = {
  en: 'EN',
  hi: 'HI',
  ar: 'AR',
};

const LOCALE_FULL_LABELS: Record<DictationLocaleKey, string> = {
  en: 'English',
  hi: 'हिन्दी',
  ar: 'العربية',
};

interface VoiceCopy {
  idleButton: string;
  stopButton: string;
  unsupportedButton: string;
  startAria: string;
  stopAria: string;
  listeningTitle: string;
  listeningHint: string;
  addedStatus: string;
  addedWordsStatus: (count: number) => string;
  undoLabel: string;
  undoneStatus: string;
  dismissAria: string;
  langGroupAria: string;
  errors: {
    unsupported: string;
    denied: string;
    noMic: string;
    noSpeech: string;
    network: string;
    generic: string;
  };
}

const COPY: Record<Language, VoiceCopy> = {
  en: {
    idleButton: 'Voice Input',
    stopButton: 'Stop',
    unsupportedButton: 'Voice Input',
    startAria: 'Start voice-to-text dictation for requirements',
    stopAria: 'Stop voice-to-text dictation',
    listeningTitle: 'Listening…',
    listeningHint: 'Speak your inquiry details naturally. Press Stop when finished.',
    addedStatus: 'Voice transcript added to requirements.',
    addedWordsStatus: (count) =>
      count === 1 ? 'Added 1 spoken word.' : `Added ${count} spoken words.`,
    undoLabel: 'Undo',
    undoneStatus: 'Last voice input removed.',
    dismissAria: 'Dismiss voice status message',
    langGroupAria: 'Dictation language',
    errors: {
      unsupported:
        'Voice dictation is not supported in this browser. Please use Chrome, Edge, or Safari, or type your requirements below.',
      denied:
        'Microphone access was blocked. Allow microphone permission in your browser settings and try again.',
      noMic:
        'No active microphone was detected. Connect a microphone and try again.',
      noSpeech:
        'No speech was detected. Tap Voice Input and speak closer to your microphone.',
      network:
        'Speech recognition requires an active internet connection. Please check your connection and try again.',
      generic:
        'Could not start voice dictation. Please try again or type your requirements.',
    },
  },
  hi: {
    idleButton: 'वॉइस इनपुट',
    stopButton: 'रोकें',
    unsupportedButton: 'वॉइस इनपुट',
    startAria: 'आवश्यकताओं के लिए बोलकर लिखना शुरू करें',
    stopAria: 'वॉइस इनपुट बंद करें',
    listeningTitle: 'सुन रहे हैं…',
    listeningHint: 'अपनी पूछताछ का विवरण बोलें। पूरा होने पर रोकें दबाएँ।',
    addedStatus: 'बोला गया विवरण आवश्यकताओं में जोड़ा गया।',
    addedWordsStatus: (count) => `${count} बोले गए शब्द जोड़े गए।`,
    undoLabel: 'पूर्ववत करें',
    undoneStatus: 'पिछला वॉइस इनपुट हटाया गया।',
    dismissAria: 'वॉइस संदेश बंद करें',
    langGroupAria: 'बोलने की भाषा',
    errors: {
      unsupported:
        'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया Chrome, Edge या Safari का उपयोग करें या सीधे टाइप करें।',
      denied:
        'माइक्रोफ़ोन की अनुमति अस्वीकृत है। ब्राउज़र सेटिंग्स में अनुमति दें और पुनः प्रयास करें।',
      noMic:
        'कोई सक्रिय माइक्रोफ़ोन नहीं मिला। माइक्रोफ़ोन जोड़ें और पुनः प्रयास करें।',
      noSpeech:
        'कोई आवाज़ नहीं मिली। वॉइस इनपुट दबाएँ और स्पष्ट रूप से बोलें।',
      network:
        'वॉइस पहचान के लिए इंटरनेट कनेक्शन आवश्यक है। कृपया कनेक्शन जांचें।',
      generic:
        'वॉइस इनपुट शुरू नहीं हो सका। कृपया पुनः प्रयास करें या टाइप करें।',
    },
  },
  ar: {
    idleButton: 'إدخال صوتي',
    stopButton: 'إيقاف',
    unsupportedButton: 'إدخال صوتي',
    startAria: 'بدء الإملاء الصوتي لحقل المتطلبات',
    stopAria: 'إيقاف الإملاء الصوتي',
    listeningTitle: 'جارٍ الاستماع…',
    listeningHint: 'تحدث بتفاصيل طلبك بشكل طبيعي واضغط إيقاف عند الانتهاء.',
    addedStatus: 'تمت إضافة النص الصوتي إلى المتطلبات.',
    addedWordsStatus: (count) =>
      count === 1 ? 'تمت إضافة كلمة واحدة.' : `تمت إضافة ${count} كلمات صوتية.`,
    undoLabel: 'تراجع',
    undoneStatus: 'تمت إزالة آخر إدخال صوتي.',
    dismissAria: 'إغلاق رسالة الحالة الصوتية',
    langGroupAria: 'لغة الإملاء الصوتي',
    errors: {
      unsupported:
        'الإملاء الصوتي غير مدعوم في هذا المتصفح. يرجى استخدام Chrome أو Edge أو Safari أو الكتابة مباشرة.',
      denied:
        'تم رفض إذن الميكروفون. يرجى السماح بالوصول من إعدادات المتصفح والمحاولة مرة أخرى.',
      noMic:
        'لم يتم العثور على ميكروفون متصل. يرجى توصيل ميكروفون والمحاولة مجدداً.',
      noSpeech:
        'لم يتم التقاط صوت. اضغط إدخال صوتي وتحدث بوضوح.',
      network:
        'يتطلب التعرف على الصوت اتصالاً بالإنترنت. يرجى التحقق من الاتصال.',
      generic:
        'تعذر بدء الإملاء الصوتي. يرجى المحاولة مرة أخرى أو الكتابة.',
    },
  },
};

function getSpeechRecognitionCtor(): SpeechRecCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as SpeechRecWindow;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function appendSpokenSegment(existing: string, rawSegment: string, locale: DictationLocaleKey): string {
  const cleaned = rawSegment.replace(/\s+/g, ' ').trim();
  if (!cleaned) return existing;

  const trimmedEnd = existing.trimEnd();
  const startsSentence =
    trimmedEnd.length === 0 || /[.!?:\n]$/.test(trimmedEnd);

  const formatted =
    locale === 'en' && startsSentence
      ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
      : cleaned;

  if (existing.length === 0) return formatted;
  if (/[\s\n]$/.test(existing)) return `${existing}${formatted}`;
  if (/^[,.;:!?]/.test(formatted)) return `${existing}${formatted}`;
  return `${existing} ${formatted}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export type VoiceFeedbackTone = 'done' | 'warn' | 'info';

export interface RequirementsVoiceState {
  isSupported: boolean;
  isListening: boolean;
  interimTranscript: string;
  dictationLocale: DictationLocaleKey;
  feedbackMessage: string | null;
  feedbackTone: VoiceFeedbackTone;
  canUndo: boolean;
  toggleListening: () => void;
  stopListening: (options?: { silent?: boolean }) => void;
  changeDictationLocale: (next: DictationLocaleKey) => void;
  undoLastDictation: () => void;
  clearFeedback: () => void;
  notifyManualEdit: () => void;
}

interface UseRequirementsVoiceDictationOptions {
  value: string;
  onChangeValue: (next: string) => void;
  uiLanguage: Language;
  disabled?: boolean;
  onSessionStart?: () => void;
}

export function useRequirementsVoiceDictation({
  value,
  onChangeValue,
  uiLanguage,
  disabled = false,
  onSessionStart,
}: UseRequirementsVoiceDictationOptions): RequirementsVoiceState {
  const [isSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [dictationLocale, setDictationLocale] = useState<DictationLocaleKey>(uiLanguage);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [feedbackTone, setFeedbackTone] = useState<VoiceFeedbackTone>('info');
  const [canUndo, setCanUndo] = useState(false);

  const recognitionRef = useRef<SpeechRecInstance | null>(null);
  const latestValueRef = useRef(value);
  const onChangeValueRef = useRef(onChangeValue);
  const onSessionStartRef = useRef(onSessionStart);
  const dictationLocaleRef = useRef<DictationLocaleKey>(dictationLocale);
  const uiLanguageRef = useRef<Language>(uiLanguage);
  const sessionStartValueRef = useRef<string>('');
  const undoSnapshotRef = useRef<string | null>(null);
  const committedWordCountRef = useRef(0);
  const lastFinalCountRef = useRef(0);
  const lastFinalChunkRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  const latestInterimRef = useRef('');
  const suppressEndCommitRef = useRef(false);
  const hadErrorRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);

  latestValueRef.current = value;
  onChangeValueRef.current = onChangeValue;
  onSessionStartRef.current = onSessionStart;
  dictationLocaleRef.current = dictationLocale;
  uiLanguageRef.current = uiLanguage;

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  const showFeedback = useCallback(
    (message: string, tone: VoiceFeedbackTone, durationMs = 6500) => {
      clearFeedbackTimer();
      setFeedbackMessage(message);
      setFeedbackTone(tone);
      if (durationMs > 0) {
        feedbackTimerRef.current = window.setTimeout(() => {
          feedbackTimerRef.current = null;
          setFeedbackMessage(null);
          setCanUndo(false);
          undoSnapshotRef.current = null;
        }, durationMs);
      }
    },
    [clearFeedbackTimer]
  );

  const clearFeedback = useCallback(() => {
    clearFeedbackTimer();
    setFeedbackMessage(null);
    setCanUndo(false);
    undoSnapshotRef.current = null;
  }, [clearFeedbackTimer]);

  const commitTextSegment = useCallback((segment: string, locale: DictationLocaleKey) => {
    const cleaned = segment.replace(/\s+/g, ' ').trim();
    if (!cleaned) return;
    const now = Date.now();
    if (
      cleaned.toLowerCase() === lastFinalChunkRef.current.text.toLowerCase() &&
      now - lastFinalChunkRef.current.at < 250
    ) {
      return;
    }
    lastFinalChunkRef.current = { text: cleaned, at: now };
    const nextValue = appendSpokenSegment(latestValueRef.current, cleaned, locale);
    latestValueRef.current = nextValue;
    committedWordCountRef.current += countWords(cleaned);
    onChangeValueRef.current(nextValue);
  }, []);

  const stopListening = useCallback(
    (options?: { silent?: boolean }) => {
      const rec = recognitionRef.current;
      if (options?.silent) {
        suppressEndCommitRef.current = true;
      }
      if (!rec) {
        setIsListening(false);
        setInterimTranscript('');
        return;
      }
      try {
        if (options?.silent) {
          rec.abort();
        } else {
          rec.stop();
        }
      } catch {
        // Ignore browser state mismatch errors on stop/abort
      }
      if (options?.silent) {
        recognitionRef.current = null;
        setIsListening(false);
        setInterimTranscript('');
        latestInterimRef.current = '';
      }
    },
    []
  );

  const startWithLocale = useCallback(
    (locale: DictationLocaleKey, preserveSessionBaseline = false) => {
      const copy = COPY[uiLanguageRef.current] ?? COPY.en;
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setCanUndo(false);
        showFeedback(copy.errors.unsupported, 'warn', 7000);
        return;
      }

      if (recognitionRef.current) {
        suppressEndCommitRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore prior abort error
        }
        recognitionRef.current = null;
      }

      clearFeedbackTimer();
      setFeedbackMessage(null);
      if (!preserveSessionBaseline) {
        sessionStartValueRef.current = latestValueRef.current;
        committedWordCountRef.current = 0;
        setCanUndo(false);
        undoSnapshotRef.current = null;
      }
      lastFinalCountRef.current = 0;
      lastFinalChunkRef.current = { text: '', at: 0 };
      latestInterimRef.current = '';
      suppressEndCommitRef.current = false;
      hadErrorRef.current = false;
      setInterimTranscript('');

      const rec = new Ctor();
      rec.lang = DICTATION_BCP47[locale];
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        if (recognitionRef.current !== rec) return;
        setIsListening(true);
        onSessionStartRef.current?.();
      };

      rec.onresult = (event) => {
        if (recognitionRef.current !== rec) return;
        let newlyFinal = '';
        let interim = '';

        let nextFinalCursor = lastFinalCountRef.current;
        for (let i = lastFinalCountRef.current; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = res?.[0]?.transcript ?? '';
          if (res?.isFinal) {
            if (text.trim()) {
              newlyFinal = newlyFinal ? `${newlyFinal} ${text.trim()}` : text.trim();
            }
            nextFinalCursor = i + 1;
          } else {
            interim += text;
          }
        }
        lastFinalCountRef.current = nextFinalCursor;

        if (newlyFinal) {
          commitTextSegment(newlyFinal, locale);
        }

        const cleanInterim = interim.replace(/\s+/g, ' ').trim();
        latestInterimRef.current = cleanInterim;
        setInterimTranscript(cleanInterim);
      };

      rec.onerror = (event) => {
        if (recognitionRef.current !== rec) return;
        const activeCopy = COPY[uiLanguageRef.current] ?? COPY.en;
        if (event.error === 'aborted') {
          return;
        }
        hadErrorRef.current = true;
        setIsListening(false);
        setInterimTranscript('');
        latestInterimRef.current = '';

        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showFeedback(activeCopy.errors.denied, 'warn', 8000);
        } else if (event.error === 'audio-capture') {
          showFeedback(activeCopy.errors.noMic, 'warn', 7000);
        } else if (event.error === 'no-speech') {
          if (committedWordCountRef.current > 0) {
            hadErrorRef.current = false;
            return;
          }
          showFeedback(activeCopy.errors.noSpeech, 'info', 5500);
        } else if (event.error === 'network') {
          showFeedback(activeCopy.errors.network, 'warn', 7000);
        } else {
          showFeedback(activeCopy.errors.generic, 'warn', 6500);
        }
      };

      rec.onend = () => {
        if (recognitionRef.current !== rec) return;
        recognitionRef.current = null;
        setIsListening(false);

        const trailing = latestInterimRef.current;
        latestInterimRef.current = '';
        setInterimTranscript('');

        if (!suppressEndCommitRef.current && !hadErrorRef.current && trailing) {
          commitTextSegment(trailing, locale);
        }

        if (!suppressEndCommitRef.current && !hadErrorRef.current && committedWordCountRef.current > 0) {
          const activeCopy = COPY[uiLanguageRef.current] ?? COPY.en;
          undoSnapshotRef.current = sessionStartValueRef.current;
          setCanUndo(true);
          showFeedback(
            activeCopy.addedWordsStatus(committedWordCountRef.current),
            'done',
            9000
          );
        }
        suppressEndCommitRef.current = false;
      };

      recognitionRef.current = rec;
      try {
        rec.start();
        setIsListening(true);
        onSessionStartRef.current?.();
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        showFeedback(copy.errors.generic, 'warn', 6500);
      }
    },
    [clearFeedbackTimer, commitTextSegment, showFeedback]
  );

  const toggleListening = useCallback(() => {
    if (disabled) return;
    if (isListening) {
      stopListening();
    } else {
      startWithLocale(dictationLocaleRef.current, false);
    }
  }, [disabled, isListening, startWithLocale, stopListening]);

  const changeDictationLocale = useCallback(
    (next: DictationLocaleKey) => {
      setDictationLocale(next);
      dictationLocaleRef.current = next;
      if (isListening) {
        if (latestInterimRef.current) {
          commitTextSegment(latestInterimRef.current, dictationLocale);
          latestInterimRef.current = '';
        }
        startWithLocale(next, true);
      }
    },
    [commitTextSegment, dictationLocale, isListening, startWithLocale]
  );

  const undoLastDictation = useCallback(() => {
    if (undoSnapshotRef.current === null) return;
    const restored = undoSnapshotRef.current;
    undoSnapshotRef.current = null;
    setCanUndo(false);
    latestValueRef.current = restored;
    onChangeValueRef.current(restored);
    const activeCopy = COPY[uiLanguageRef.current] ?? COPY.en;
    showFeedback(activeCopy.undoneStatus, 'info', 3600);
  }, [showFeedback]);

  const notifyManualEdit = useCallback(() => {
    if (!isListening && canUndo) {
      setCanUndo(false);
      undoSnapshotRef.current = null;
    }
  }, [canUndo, isListening]);

  // Keep default dictation language synced when the user switches the site language
  useEffect(() => {
    setDictationLocale(uiLanguage);
    dictationLocaleRef.current = uiLanguage;
  }, [uiLanguage]);

  // Stop gracefully whenever the parent disables the form (e.g. during submission or tab change)
  useEffect(() => {
    if (disabled && isListening) {
      stopListening({ silent: true });
    }
  }, [disabled, isListening, stopListening]);

  // Abort active speech session & timers on unmount
  useEffect(() => {
    return () => {
      clearFeedbackTimer();
      suppressEndCommitRef.current = true;
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
    };
  }, [clearFeedbackTimer]);

  return {
    isSupported,
    isListening,
    interimTranscript,
    dictationLocale,
    feedbackMessage,
    feedbackTone,
    canUndo,
    toggleListening,
    stopListening,
    changeDictationLocale,
    undoLastDictation,
    clearFeedback,
    notifyManualEdit,
  };
}

interface VoiceDictationButtonProps {
  voice: RequirementsVoiceState;
  language: Language;
  disabled?: boolean;
}

export function VoiceDictationButton({
  voice,
  language,
  disabled = false,
}: VoiceDictationButtonProps) {
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY[language] ?? COPY.en;

  return (
    <button
      type="button"
      onClick={voice.toggleListening}
      disabled={disabled}
      aria-pressed={voice.isListening}
      aria-label={voice.isListening ? copy.stopAria : copy.startAria}
      title={voice.isListening ? copy.stopAria : copy.startAria}
      className={`print:hidden inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[30px] text-[11px] font-semibold rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13] dark:focus-visible:ring-[#D69E56] ${
        voice.isListening
          ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white border-[#B91C1C]'
          : !voice.isSupported
            ? 'bg-[#F7F7F4] dark:bg-[#1A1E24] text-[#6B7280] dark:text-[#8E95A2] border-[#D9D8D0] dark:border-[#323740] hover:border-[#9A5B13]/60'
            : 'bg-white dark:bg-[#16191D] text-[#121417] dark:text-[#F7F7F4] border-[#D9D8D0] dark:border-[#323740] hover:border-[#9A5B13] dark:hover:border-[#D69E56] hover:bg-[#FAF7F0] dark:hover:bg-[#231D14]'
      }`}
    >
      {voice.isListening ? (
        <>
          <span
            aria-hidden="true"
            className="inline-flex items-end gap-[2px] h-3 w-3 justify-center"
          >
            {[0, 0.14, 0.28].map((delay, idx) => (
              <motion.span
                key={idx}
                initial={{ scaleY: 0.45 }}
                animate={
                  prefersReducedMotion
                    ? { scaleY: idx === 1 ? 0.95 : 0.6 }
                    : { scaleY: [0.35, 1, 0.45, 0.85, 0.35] }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        repeat: Infinity,
                        duration: 0.9,
                        delay,
                        ease: 'easeInOut',
                      }
                }
                className="w-[2px] h-full rounded-full bg-white origin-bottom"
              />
            ))}
          </span>
          <Square className="w-2.5 h-2.5 fill-current shrink-0" aria-hidden="true" />
          <span>{copy.stopButton}</span>
        </>
      ) : !voice.isSupported ? (
        <>
          <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{copy.unsupportedButton}</span>
        </>
      ) : (
        <>
          <Mic className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
          <span>{copy.idleButton}</span>
        </>
      )}
    </button>
  );
}

interface VoiceDictationStatusBarProps {
  voice: RequirementsVoiceState;
  language: Language;
}

export function VoiceDictationStatusBar({
  voice,
  language,
}: VoiceDictationStatusBarProps) {
  const prefersReducedMotion = useReducedMotion();
  const copy = COPY[language] ?? COPY.en;
  const showActive = voice.isListening;
  const showFeedback = !showActive && Boolean(voice.feedbackMessage);

  return (
    <AnimatePresence initial={false} mode="wait">
      {showActive ? (
        <motion.div
          key="voice-listening-bar"
          role="status"
          aria-live="polite"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="print:hidden mt-2 rounded-md border border-[#9A5B13]/45 dark:border-[#D69E56]/45 bg-[#FAF7F0] dark:bg-[#211B13] px-3 py-2 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex items-center gap-2">
              <Mic className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#F2B766] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#121417] dark:text-[#F7F7F4] whitespace-nowrap">
                {copy.listeningTitle}
              </span>
              <span aria-hidden="true" className="text-[#848A96] dark:text-[#6B7280] hidden sm:inline">
                ·
              </span>
              <span className="text-[11px] text-[#525866] dark:text-[#CBD1DB] truncate hidden sm:inline">
                {LOCALE_FULL_LABELS[voice.dictationLocale]}
              </span>
            </div>

            <div
              role="group"
              aria-label={copy.langGroupAria}
              className="inline-flex items-center gap-0.5 rounded bg-[#EBEAE4] dark:bg-[#14171C] p-0.5 border border-[#DFDDD5] dark:border-[#2A2E35]"
            >
              {(['en', 'hi', 'ar'] as DictationLocaleKey[]).map((loc) => {
                const active = voice.dictationLocale === loc;
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => voice.changeDictationLocale(loc)}
                    aria-pressed={active}
                    title={LOCALE_FULL_LABELS[loc]}
                    className={`px-1.5 py-0.5 font-mono text-[10px] font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] ${
                      active
                        ? 'bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417]'
                        : 'text-[#525866] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F7F7F4]'
                    }`}
                  >
                    {LOCALE_SHORT_LABELS[loc]}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#4B515C] dark:text-[#CBD1DB]">
            {voice.interimTranscript ? (
              <span className="italic text-[#121417] dark:text-[#F7F7F4]">
                “{voice.interimTranscript}”
              </span>
            ) : (
              copy.listeningHint
            )}
          </p>
        </motion.div>
      ) : showFeedback ? (
        <motion.div
          key="voice-feedback-bar"
          role={voice.feedbackTone === 'warn' ? 'alert' : 'status'}
          aria-live="polite"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
          transition={{ duration: prefersReducedMotion ? 0.01 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          className={`print:hidden mt-1.5 flex items-start justify-between gap-2 text-[11.5px] leading-snug ${
            voice.feedbackTone === 'warn'
              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
              : voice.feedbackTone === 'done'
                ? 'text-[#1E6B43] dark:text-[#5BD68D]'
                : 'text-[#525866] dark:text-[#CBD1DB]'
          }`}
        >
          <span className="inline-flex items-start gap-1.5 min-w-0">
            {voice.feedbackTone === 'warn' ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : voice.feedbackTone === 'done' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Mic className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9A5B13] dark:text-[#F2B766]" aria-hidden="true" />
            )}
            <span>{voice.feedbackMessage}</span>
          </span>

          <span className="inline-flex items-center gap-2 shrink-0">
            {voice.canUndo && (
              <button
                type="button"
                onClick={voice.undoLastDictation}
                className="inline-flex items-center gap-1 font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#F2B766] underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13] rounded-xs"
              >
                <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{copy.undoLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={voice.clearFeedback}
              aria-label={copy.dismissAria}
              className="p-0.5 text-current opacity-70 hover:opacity-100 transition-opacity cursor-pointer rounded-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#9A5B13]"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
