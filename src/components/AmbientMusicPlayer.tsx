import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Mic,
  MicOff,
  Music,
  Pause,
  Plane,
  Play,
  RotateCcw,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ambientAudioEngine, SoundscapeMood } from '../audio/ambientAudioEngine';
import {
  clearCustomBackgroundTrack,
  loadCustomBackgroundTrack,
  saveCustomBackgroundTrack,
} from '../audio/customMusicStore';
import { NarratorState, VoicePersona, welcomeNarrator } from '../audio/welcomeNarrator';
import { Language, useLanguage } from '../i18n/LanguageContext';

const STORAGE_ENABLED_KEY = 'mahi-ambient-music-enabled';
const STORAGE_VOICE_ENABLED_KEY = 'mahi-welcome-voice-enabled';
const STORAGE_VOLUME_KEY = 'mahi-ambient-music-volume';
const STORAGE_VOICE_VOLUME_KEY = 'mahi-welcome-voice-volume';
const STORAGE_MOOD_KEY = 'mahi-ambient-music-mood-v3';
const STORAGE_VOICE_PERSONA_KEY = 'mahi-welcome-voice-persona';
const STORAGE_VOICE_URI_KEY = 'mahi-welcome-voice-uri';

const VALID_MOODS: SoundscapeMood[] = [
  'emirates-sky',
  'dubai-oud',
  'mahi-welcome',
  'english-acoustic',
  'arabic-oud',
  'serene-pad',
  'executive-lounge',
  'custom-track',
];

const VALID_PERSONAS: VoicePersona[] = [
  'cabin-lady',
  'velvet-lady',
  'bright-lady',
  'executive-male',
];

const WELCOME_UI_COPY: Record<
  Language,
  {
    emiratesMoodLabel: string;
    emiratesMoodTag: string;
    dubaiOudLabel: string;
    welcomeMoodLabel: string;
    moodsHeading: string;
    uploadTrackBtn: string;
    removeTrackAria: string;
    voiceGuideLabel: string;
    voiceStyleHeading: string;
    voiceAutoLabel: string;
    voiceTestBtn: string;
    voiceOn: string;
    voiceOff: string;
    voiceVolumeLabel: string;
    nowReading: string;
    musicalInterlude: string;
    replayWelcome: string;
    nextActivity: string;
    promptTitle: string;
    promptSubtitle: string;
    promptPlayBtn: string;
    promptDismissAria: string;
    personas: Record<VoicePersona, { label: string; hint: string }>;
  }
> = {
  en: {
    emiratesMoodLabel: 'Emirates Boarding Suite',
    emiratesMoodTag: 'Harp · Felt Piano · Flute · Strings',
    dubaiOudLabel: 'Dubai Sunset Oud',
    welcomeMoodLabel: 'Welcome Theme',
    moodsHeading: 'Background Music',
    uploadTrackBtn: 'Use Own MP3 / Audio',
    removeTrackAria: 'Remove custom audio track',
    voiceGuideLabel: 'Activity Voice Narration',
    voiceStyleHeading: 'Narrator Voice',
    voiceAutoLabel: 'Auto-matched best voice',
    voiceTestBtn: 'Test',
    voiceOn: 'Voice On',
    voiceOff: 'Music Only',
    voiceVolumeLabel: 'Voice Volume',
    nowReading: 'Reading Activity',
    musicalInterlude: 'First-Class Cabin Boarding Music',
    replayWelcome: 'Replay Welcome',
    nextActivity: 'Next Activity',
    promptTitle: 'Welcome to Mahi Group',
    promptSubtitle: 'Play serene first-class airline boarding music & refined lady voice overview.',
    promptPlayBtn: 'Play Welcome',
    promptDismissAria: 'Dismiss audio welcome prompt',
    personas: {
      'cabin-lady': { label: 'Grace · Lady', hint: 'Soft Cabin' },
      'velvet-lady': { label: 'Amira · Lady', hint: 'Warm Velvet' },
      'bright-lady': { label: 'Claire · Lady', hint: 'Clear Bright' },
      'executive-male': { label: 'Executive', hint: 'Warm Male' },
    },
  },
  hi: {
    emiratesMoodLabel: 'अमीरात बोर्डिंग सुइट',
    emiratesMoodTag: 'हार्प · पियानो · बाँसुरी · स्ट्रिंग्स',
    dubaiOudLabel: 'दुबई सनसेट ऊद',
    welcomeMoodLabel: 'स्वागत संगीत',
    moodsHeading: 'पृष्ठभूमि संगीत',
    uploadTrackBtn: 'अपना MP3 / ऑडियो चुनें',
    removeTrackAria: 'कस्टम ऑडियो हटाएँ',
    voiceGuideLabel: 'मुख्य गतिविधि वॉइस विवरण',
    voiceStyleHeading: 'वाचक की आवाज़',
    voiceAutoLabel: 'स्वतः श्रेष्ठ आवाज़',
    voiceTestBtn: 'सुनें',
    voiceOn: 'आवाज़ चालू',
    voiceOff: 'केवल संगीत',
    voiceVolumeLabel: 'आवाज़ का स्तर',
    nowReading: 'पढ़ा जा रहा है',
    musicalInterlude: 'फर्स्ट-क्लास एयरलाइन बोर्डिंग संगीत',
    replayWelcome: 'स्वागत दोहराएँ',
    nextActivity: 'अगली गतिविधि',
    promptTitle: 'माही ग्रुप में स्वागत है',
    promptSubtitle: 'शांत अमीरात एयरलाइन बोर्डिंग संगीत और सौम्य महिला स्वर में मुख्य विवरण चलाएँ।',
    promptPlayBtn: 'चलाएँ',
    promptDismissAria: 'ऑडियो स्वागत संदेश बंद करें',
    personas: {
      'cabin-lady': { label: 'ग्रेस · महिला', hint: 'सौम्य केबिन' },
      'velvet-lady': { label: 'अमीरा · महिला', hint: 'मधुर मखमली' },
      'bright-lady': { label: 'क्लेयर · महिला', hint: 'स्पष्ट स्वर' },
      'executive-male': { label: 'एक्जीक्यूटिव', hint: 'पुरुष स्वर' },
    },
  },
  ar: {
    emiratesMoodLabel: 'موسيقى صعود طيران الإمارات',
    emiratesMoodTag: 'هارب · بيانو · ناي · وتريات هادئة',
    dubaiOudLabel: 'عود غروب دبي',
    welcomeMoodLabel: 'موسيقى الترحيب',
    moodsHeading: 'الموسيقى الخلفية',
    uploadTrackBtn: 'رفع ملف MP3 / صوت خاص',
    removeTrackAria: 'حذف الملف الصوتي المخصص',
    voiceGuideLabel: 'السرد الصوتي للأنشطة الرئيسية',
    voiceStyleHeading: 'صوت المعلقة',
    voiceAutoLabel: 'أفضل صوت تلقائي',
    voiceTestBtn: 'تجربة',
    voiceOn: 'الصوت مفعّل',
    voiceOff: 'موسيقى فقط',
    voiceVolumeLabel: 'مستوى الصوت',
    nowReading: 'يتم قراءة النشاط',
    musicalInterlude: 'موسيقى ضيافة الدرجة الأولى',
    replayWelcome: 'إعادة الترحيب',
    nextActivity: 'النشاط التالي',
    promptTitle: 'مرحباً بكم في مجموعة ماهي',
    promptSubtitle: 'شغّل موسيقى الصعود الهادئة بطابع طيران الإمارات مع السرد الصوتي النسائي.',
    promptPlayBtn: 'تشغيل الترحيب',
    promptDismissAria: 'إغلاق إشعار موسيقى الترحيب',
    personas: {
      'cabin-lady': { label: 'فاطمة · ناعم', hint: 'ضيافة فاخرة' },
      'velvet-lady': { label: 'أميرة · دافئ', hint: 'صوت مخملي' },
      'bright-lady': { label: 'سلمى · واضح', hint: 'نبرة مشرقة' },
      'executive-male': { label: 'تنفيذي', hint: 'صوت رجالي' },
    },
  },
};

export function AmbientMusicPlayer() {
  const { t, language } = useLanguage();
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  const uiCopy = WELCOME_UI_COPY[language] ?? WELCOME_UI_COPY.en;
  const prefersReducedMotion = useReducedMotion();

  const [userWantsMusic, setUserWantsMusic] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ENABLED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_VOICE_ENABLED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);

  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_VOLUME_KEY));
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.44;
    } catch {
      return 0.44;
    }
  });
  const [voiceVolume, setVoiceVolume] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_VOICE_VOLUME_KEY));
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.82;
    } catch {
      return 0.82;
    }
  });
  const [mood, setMood] = useState<SoundscapeMood>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_MOOD_KEY) as SoundscapeMood | null;
      return saved && VALID_MOODS.includes(saved) ? saved : 'emirates-sky';
    } catch {
      return 'emirates-sky';
    }
  });
  const [voicePersona, setVoicePersona] = useState<VoicePersona>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_VOICE_PERSONA_KEY) as VoicePersona | null;
      return saved && VALID_PERSONAS.includes(saved) ? saved : 'cabin-lady';
    } catch {
      return 'cabin-lady';
    }
  });
  const [customVoiceURI, setCustomVoiceURI] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_VOICE_URI_KEY) || null;
    } catch {
      return null;
    }
  });

  const [panelOpen, setPanelOpen] = useState(false);
  const [customTrackName, setCustomTrackName] = useState<string | null>(() =>
    ambientAudioEngine.getCustomTrackName()
  );
  const [narratorState, setNarratorState] = useState<NarratorState>(() =>
    welcomeNarrator.getState()
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const userWantsMusicRef = useRef(userWantsMusic);
  userWantsMusicRef.current = userWantsMusic;
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const overturePlayedRef = useRef(false);
  const lastOvertureAtRef = useRef(0);
  const didHydrateVoiceRef = useRef(false);

  // Restore any user-uploaded custom MP3/WAV track from IndexedDB
  useEffect(() => {
    let active = true;
    void loadCustomBackgroundTrack().then((stored) => {
      if (!active || !stored) return;
      ambientAudioEngine.setCustomTrackBlob(stored.blob, stored.name);
      setCustomTrackName(stored.name);
      if (mood === 'custom-track') {
        ambientAudioEngine.setMood('custom-track');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const triggerOvertureSafely = useCallback(() => {
    const now = Date.now();
    if (now - lastOvertureAtRef.current < 5000) return;
    lastOvertureAtRef.current = now;
    ambientAudioEngine.playWelcomeOverture();
  }, []);

  // Hydrate initial persisted voice persona / custom voice URI once without previewing
  useEffect(() => {
    if (didHydrateVoiceRef.current) return;
    didHydrateVoiceRef.current = true;
    welcomeNarrator.setPersona(voicePersona, false);
    if (customVoiceURI) {
      welcomeNarrator.setCustomVoiceURI(customVoiceURI, false);
    }
  }, [voicePersona, customVoiceURI]);

  // Sync audio ducking & chapter chimes with welcomeNarrator
  useEffect(() => {
    const unsubState = welcomeNarrator.subscribe(setNarratorState);
    const unsubDuck = welcomeNarrator.onDuck((ducked) => {
      ambientAudioEngine.setDucked(ducked);
    });
    const unsubChime = welcomeNarrator.onChime((isWelcome) => {
      if (isWelcome) {
        triggerOvertureSafely();
      } else {
        ambientAudioEngine.playActivityChime();
      }
    });
    return () => {
      unsubState();
      unsubDuck();
      unsubChime();
    };
  }, [triggerOvertureSafely]);

  // Keep narrator language synced with Navbar language dropdown (EN / HI / AR)
  useEffect(() => {
    welcomeNarrator.setLanguage(language);
  }, [language]);

  // Sync engine music volume, voice volume & mood
  useEffect(() => {
    ambientAudioEngine.setVolume(volume);
    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, String(volume));
    } catch {
      // Ignore storage errors
    }
  }, [volume]);

  useEffect(() => {
    welcomeNarrator.setVolume(voiceVolume);
    try {
      window.localStorage.setItem(STORAGE_VOICE_VOLUME_KEY, String(voiceVolume));
    } catch {
      // Ignore storage errors
    }
  }, [voiceVolume]);

  useEffect(() => {
    ambientAudioEngine.setMood(mood);
    try {
      window.localStorage.setItem(STORAGE_MOOD_KEY, mood);
    } catch {
      // Ignore storage errors
    }
  }, [mood]);

  const beginWelcomeExperience = useCallback(async (forceReplayWelcome = false): Promise<boolean> => {
    const started = await ambientAudioEngine.start();
    if (!started) {
      return false;
    }

    setIsPlaying(true);
    setAutoplayBlocked(false);

    const shouldPlayOverture = forceReplayWelcome || !overturePlayedRef.current;
    if (shouldPlayOverture) {
      overturePlayedRef.current = true;
      lastOvertureAtRef.current = Date.now();
      ambientAudioEngine.playWelcomeOverture();
    }

    if (voiceEnabledRef.current) {
      if (shouldPlayOverture) {
        welcomeNarrator.start(0, 760);
      } else {
        welcomeNarrator.start(undefined, 900);
      }
    }

    return true;
  }, []);

  // Auto-start Emirates welcome music + lady voice narration on website open (unlock on first gesture if blocked)
  useEffect(() => {
    let disposed = false;

    const removeListeners = () => {
      window.removeEventListener('pointerdown', tryGestureStart);
      window.removeEventListener('keydown', tryGestureStart);
    };

    const tryGestureStart = async () => {
      if (disposed || !userWantsMusicRef.current || ambientAudioEngine.isPlaying()) return;
      const ok = await beginWelcomeExperience(false);
      if (ok && !disposed) {
        removeListeners();
      }
    };

    if (userWantsMusicRef.current) {
      void beginWelcomeExperience(false).then((ok) => {
        if (disposed) return;
        if (ok) {
          removeListeners();
        } else {
          setAutoplayBlocked(true);
          window.addEventListener('pointerdown', tryGestureStart, { passive: true });
          window.addEventListener('keydown', tryGestureStart, { passive: true });
        }
      });
    }

    const handleVisibility = () => {
      if (document.hidden) {
        if (ambientAudioEngine.isPlaying()) {
          ambientAudioEngine.pause();
          welcomeNarrator.stop();
          setIsPlaying(false);
        }
      } else if (userWantsMusicRef.current && overturePlayedRef.current) {
        void beginWelcomeExperience(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      removeListeners();
      document.removeEventListener('visibilitychange', handleVisibility);
      welcomeNarrator.stop();
    };
  }, [beginWelcomeExperience]);

  // Close popover on outside click / Escape
  useEffect(() => {
    if (!panelOpen) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPanelOpen(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [panelOpen]);

  const handleTogglePlayback = async () => {
    if (isPlaying) {
      ambientAudioEngine.pause();
      welcomeNarrator.stop();
      setIsPlaying(false);
      setAutoplayBlocked(false);
      setUserWantsMusic(false);
      try {
        window.localStorage.setItem(STORAGE_ENABLED_KEY, 'false');
      } catch {
        // Ignore
      }
    } else {
      setUserWantsMusic(true);
      try {
        window.localStorage.setItem(STORAGE_ENABLED_KEY, 'true');
      } catch {
        // Ignore
      }
      await beginWelcomeExperience(!overturePlayedRef.current);
    }
  };

  const handleToggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    voiceEnabledRef.current = next;
    try {
      window.localStorage.setItem(STORAGE_VOICE_ENABLED_KEY, String(next));
    } catch {
      // Ignore
    }
    if (next && isPlaying) {
      welcomeNarrator.start(undefined, 320);
    } else if (!next) {
      welcomeNarrator.stop();
    }
  };

  const handleSelectPersona = (nextPersona: VoicePersona) => {
    setVoicePersona(nextPersona);
    setCustomVoiceURI(null);
    if (!voiceEnabled) {
      setVoiceEnabled(true);
      voiceEnabledRef.current = true;
      try {
        window.localStorage.setItem(STORAGE_VOICE_ENABLED_KEY, 'true');
      } catch {
        // Ignore
      }
    }
    try {
      window.localStorage.setItem(STORAGE_VOICE_PERSONA_KEY, nextPersona);
      window.localStorage.removeItem(STORAGE_VOICE_URI_KEY);
    } catch {
      // Ignore
    }
    welcomeNarrator.setPersona(nextPersona, true);
  };

  const handleSelectCustomVoice = (nextURI: string) => {
    const normalized = nextURI ? nextURI : null;
    setCustomVoiceURI(normalized);
    if (!voiceEnabled) {
      setVoiceEnabled(true);
      voiceEnabledRef.current = true;
      try {
        window.localStorage.setItem(STORAGE_VOICE_ENABLED_KEY, 'true');
      } catch {
        // Ignore
      }
    }
    try {
      if (normalized) {
        window.localStorage.setItem(STORAGE_VOICE_URI_KEY, normalized);
      } else {
        window.localStorage.removeItem(STORAGE_VOICE_URI_KEY);
      }
    } catch {
      // Ignore
    }
    welcomeNarrator.setCustomVoiceURI(normalized, true);
  };

  const handleReplayWelcome = async () => {
    setUserWantsMusic(true);
    try {
      window.localStorage.setItem(STORAGE_ENABLED_KEY, 'true');
    } catch {
      // Ignore
    }
    if (!isPlaying) {
      await beginWelcomeExperience(true);
    } else {
      lastOvertureAtRef.current = Date.now();
      ambientAudioEngine.playWelcomeOverture();
      if (voiceEnabled) {
        welcomeNarrator.replayWelcome();
      }
    }
  };

  const handleNextActivity = async () => {
    if (!isPlaying) {
      setUserWantsMusic(true);
      await beginWelcomeExperience(false);
    }
    if (!voiceEnabled) {
      setVoiceEnabled(true);
      voiceEnabledRef.current = true;
      try {
        window.localStorage.setItem(STORAGE_VOICE_ENABLED_KEY, 'true');
      } catch {
        // Ignore
      }
    }
    welcomeNarrator.nextSegment();
  };

  const handleSelectMood = async (nextMood: SoundscapeMood) => {
    setMood(nextMood);
    ambientAudioEngine.setMood(nextMood);
    if (!isPlaying) {
      setUserWantsMusic(true);
      try {
        window.localStorage.setItem(STORAGE_ENABLED_KEY, 'true');
      } catch {
        // Ignore
      }
      await beginWelcomeExperience(nextMood === 'emirates-sky' || nextMood === 'mahi-welcome');
    } else if (nextMood === 'emirates-sky' || nextMood === 'mahi-welcome') {
      lastOvertureAtRef.current = Date.now();
      ambientAudioEngine.playWelcomeOverture();
    }
  };

  const handleUploadCustomTrack = async (file: File | undefined) => {
    if (!file) return;
    try {
      const saved = await saveCustomBackgroundTrack(file);
      ambientAudioEngine.setCustomTrackBlob(saved.blob, saved.name);
      setCustomTrackName(saved.name);
      setMood('custom-track');
      ambientAudioEngine.setMood('custom-track');
      if (!isPlaying) {
        setUserWantsMusic(true);
        try {
          window.localStorage.setItem(STORAGE_ENABLED_KEY, 'true');
        } catch {
          // Ignore
        }
        await beginWelcomeExperience(false);
      }
    } catch {
      // Fallback: play directly for the current session even if IndexedDB quota is full
      ambientAudioEngine.setCustomTrackBlob(file, file.name);
      setCustomTrackName(file.name);
      setMood('custom-track');
      ambientAudioEngine.setMood('custom-track');
      if (!isPlaying) {
        await beginWelcomeExperience(false);
      }
    }
  };

  const handleRemoveCustomTrack = async () => {
    await clearCustomBackgroundTrack();
    ambientAudioEngine.clearCustomTrack();
    setCustomTrackName(null);
    if (mood === 'custom-track') {
      setMood('emirates-sky');
    }
  };

  const secondaryMoodButtons: { id: SoundscapeMood; label: string }[] = [
    { id: 'dubai-oud', label: uiCopy.dubaiOudLabel },
    { id: 'mahi-welcome', label: uiCopy.welcomeMoodLabel },
    { id: 'arabic-oud', label: t.nav.musicMoodArabic },
    { id: 'english-acoustic', label: t.nav.musicMoodEnglish },
    { id: 'serene-pad', label: t.nav.musicMoodSerene },
    { id: 'executive-lounge', label: t.nav.musicMoodLounge },
  ];

  const showUnlockPrompt =
    autoplayBlocked && !isPlaying && userWantsMusic && !promptDismissed;

  const floatingPrompt =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {showUnlockPrompt && (
              <motion.aside
                dir={dir}
                aria-label={uiCopy.promptTitle}
                initial={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }
                }
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="fixed bottom-[4.75rem] lg:bottom-5 start-4 sm:start-6 z-[46] max-w-[335px] rounded-xl border border-[#D69E56]/60 bg-[#0B0D10]/95 dark-keep-bg dark-keep-text text-[#F7F7F4] shadow-2xl backdrop-blur-md p-3.5 print:hidden"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#D69E56]/18 border border-[#D69E56]/55 text-[#F2C98A] flex items-center justify-center shrink-0 mt-0.5">
                    <Music className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-display text-xs font-bold text-[#F7F7F4] leading-snug">
                        {uiCopy.promptTitle}
                      </div>
                      <button
                        type="button"
                        onClick={() => setPromptDismissed(true)}
                        aria-label={uiCopy.promptDismissAria}
                        className="w-5 h-5 -mt-0.5 -me-1 inline-flex items-center justify-center rounded text-[#A8AFB9] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#CBD1DB] leading-relaxed mt-0.5">
                      {uiCopy.promptSubtitle}
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void beginWelcomeExperience(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#D69E56] hover:bg-[#E5B06B] text-[#121417] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>{uiCopy.promptPlayBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPromptDismissed(true);
                          setUserWantsMusic(false);
                          try {
                            window.localStorage.setItem(STORAGE_ENABLED_KEY, 'false');
                          } catch {
                            // Ignore
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-md border border-white/20 hover:border-white/40 text-[11px] font-medium text-[#CBD1DB] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {t.nav.musicOffLabel}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <div className="inline-flex items-center rounded-md bg-[#EBEAE4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#2E333C] h-[34px] overflow-hidden">
        <button
          type="button"
          onClick={handleTogglePlayback}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? t.nav.musicPauseAria : t.nav.musicPlayAria}
          title={
            isPlaying && voiceEnabled
              ? `${narratorState.segment.label} — ${t.nav.musicPauseAria}`
              : isPlaying
                ? t.nav.musicPauseAria
                : uiCopy.promptTitle
          }
          className="inline-flex items-center gap-1.5 px-2.5 h-full text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] hover:text-[#9A5B13] dark:hover:text-[#D69E56] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        >
          {isPlaying ? (
            <span className="inline-flex items-end gap-[2px] h-3.5 w-3.5 justify-center" aria-hidden="true">
              <span
                className={`w-[2px] bg-[#9A5B13] dark:bg-[#D69E56] rounded-full ${
                  prefersReducedMotion ? 'h-2.5' : 'animate-pulse h-3'
                }`}
              />
              <span
                className={`w-[2px] bg-[#9A5B13] dark:bg-[#D69E56] rounded-full ${
                  prefersReducedMotion ? 'h-3' : 'animate-bounce h-2'
                }`}
              />
              <span
                className={`w-[2px] bg-[#9A5B13] dark:bg-[#D69E56] rounded-full ${
                  prefersReducedMotion ? 'h-2' : 'animate-pulse h-3.5'
                }`}
              />
            </span>
          ) : (
            <Music
              className="w-3.5 h-3.5 text-[#525866] dark:text-[#A8AFB9]"
              aria-hidden="true"
            />
          )}
          <span className="hidden xl:inline text-[11px]">
            {isPlaying ? t.nav.musicOnLabel : t.nav.musicOffLabel}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setPanelOpen((prev) => !prev)}
          aria-expanded={panelOpen}
          aria-label={t.nav.musicSettingsAria}
          title={t.nav.musicSettingsAria}
          className="px-1.5 h-full border-s border-[#D9D8D0] dark:border-[#2E333C] text-[#525866] dark:text-[#A8AFB9] hover:text-[#9A5B13] dark:hover:text-[#D69E56] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
        >
          {volume === 0 || !isPlaying ? (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-[#9A5B13] dark:text-[#D69E56]" aria-hidden="true" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {panelOpen && (
          <motion.div
            dir={dir}
            initial={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }
            }
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute end-0 top-full mt-2 z-50 w-[336px] max-w-[calc(100vw-1.5rem)] max-h-[82vh] overflow-y-auto bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#2A2E35] rounded-lg shadow-2xl p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] truncate">
                  {uiCopy.promptTitle}
                </div>
                <div className="text-[11px] text-[#525866] dark:text-[#A8AFB9] truncate">
                  {mood === 'emirates-sky' ? uiCopy.emiratesMoodLabel : t.nav.musicPanelSubtitle}
                </div>
              </div>
              <button
                type="button"
                onClick={handleTogglePlayback}
                aria-label={isPlaying ? t.nav.musicPauseAria : t.nav.musicPlayAria}
                className="w-8 h-8 rounded-full bg-[#121417] dark:bg-[#D69E56] text-white dark:text-[#121417] flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity shrink-0"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5 ms-0.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Active Activity Narration Card */}
            <div className="rounded-md bg-[#FAF7F0] dark:bg-[#1E1B15] border border-[#9A5B13]/35 dark:border-[#D69E56]/35 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-[#9A5B13] dark:text-[#F2C98A] truncate">
                  {isPlaying && voiceEnabled && narratorState.speaking
                    ? uiCopy.nowReading
                    : uiCopy.musicalInterlude}
                </span>
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  aria-pressed={voiceEnabled}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                    voiceEnabled
                      ? 'bg-[#121417] dark:bg-[#D69E56] text-[#F2C98A] dark:text-[#121417] border-[#9A5B13]'
                      : 'bg-white dark:bg-[#16191D] text-[#525866] dark:text-[#A8AFB9] border-[#D9D8D0] dark:border-[#343942]'
                  }`}
                >
                  {voiceEnabled ? (
                    <Mic className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <MicOff className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{voiceEnabled ? uiCopy.voiceOn : uiCopy.voiceOff}</span>
                </button>
              </div>

              <div className="text-xs font-semibold text-[#121417] dark:text-[#F7F7F4] leading-snug">
                {narratorState.segment.label}
              </div>
              <p className="text-[11px] text-[#4B515C] dark:text-[#CBD1DB] leading-relaxed line-clamp-2">
                {narratorState.segment.text}
              </p>

              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => void handleReplayWelcome()}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[10.5px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                  <span>{uiCopy.replayWelcome}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleNextActivity()}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-white dark:bg-[#16191D] border border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[10.5px] font-semibold text-[#121417] dark:text-[#F7F7F4] transition-colors cursor-pointer"
                >
                  <SkipForward className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                  <span>{uiCopy.nextActivity}</span>
                </button>
              </div>
            </div>

            {/* Lady / Narrator Voice Selector */}
            {voiceEnabled && narratorState.supported && (
              <div className="space-y-1.5 pt-1 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9]">
                    {uiCopy.voiceStyleHeading}
                  </span>
                  <button
                    type="button"
                    onClick={() => welcomeNarrator.previewVoice()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-[#9A5B13] dark:text-[#F2C98A] bg-[#FAF7F0] dark:bg-[#261F14] border border-[#9A5B13]/30 dark:border-[#D69E56]/40 hover:border-[#9A5B13] transition-colors cursor-pointer"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                    <span>{uiCopy.voiceTestBtn}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {VALID_PERSONAS.map((pid) => {
                    const isSelected = voicePersona === pid && !customVoiceURI;
                    const pCopy = uiCopy.personas[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectPersona(pid)}
                        className={`px-2 py-1.5 rounded text-start border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#FAF7F0] dark:bg-[#261F14] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-[#F7F7F4]'
                            : 'bg-[#F7F7F4] dark:bg-[#1E2228] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#A8AFB9] hover:border-[#9A5B13]/60'
                        }`}
                      >
                        <div className="text-[11px] font-semibold leading-tight truncate">
                          {pCopy.label}
                        </div>
                        <div className="text-[9.5px] opacity-80 truncate mt-0.5">{pCopy.hint}</div>
                      </button>
                    );
                  })}
                </div>

                {narratorState.availableVoices.length > 1 && (
                  <select
                    aria-label={uiCopy.voiceStyleHeading}
                    value={customVoiceURI ?? ''}
                    onChange={(e) => handleSelectCustomVoice(e.target.value)}
                    className="w-full px-2 py-1.5 rounded text-[11px] bg-[#F7F7F4] dark:bg-[#1E2228] border border-[#D9D8D0] dark:border-[#2E343D] text-[#121417] dark:text-[#F7F7F4] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A5B13]"
                  >
                    <option value="">
                      {uiCopy.voiceAutoLabel}
                      {narratorState.activeVoiceName ? ` (${narratorState.activeVoiceName})` : ''}
                    </option>
                    {narratorState.availableVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.isFemaleHint ? '♀ ' : ''}
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Volume Sliders */}
            <div className="space-y-2 pt-1 border-t border-[#EBEAE4] dark:border-[#2A2E35]">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#525866] dark:text-[#A8AFB9]">
                    {t.nav.musicVolumeLabel}
                  </span>
                  <span className="font-mono text-[#9A5B13] dark:text-[#D69E56] tabular-nums">
                    {Math.round(volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={2}
                  value={Math.round(volume * 100)}
                  onChange={(e) => setVolume(Number(e.target.value) / 100)}
                  aria-label={t.nav.musicVolumeLabel}
                  className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer"
                />
              </div>

              {voiceEnabled && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#525866] dark:text-[#A8AFB9]">
                      {uiCopy.voiceVolumeLabel}
                    </span>
                    <span className="font-mono text-[#9A5B13] dark:text-[#D69E56] tabular-nums">
                      {Math.round(voiceVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={Math.round(voiceVolume * 100)}
                    onChange={(e) => setVoiceVolume(Number(e.target.value) / 100)}
                    aria-label={uiCopy.voiceVolumeLabel}
                    className="w-full accent-[#9A5B13] dark:accent-[#D69E56] cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Background Music Soundscapes */}
            <div className="pt-2 border-t border-[#EBEAE4] dark:border-[#2A2E35] space-y-1.5">
              <div className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#525866] dark:text-[#A8AFB9]">
                {uiCopy.moodsHeading}
              </div>

              {/* Featured Emirates Airline Boarding Suite Track */}
              <button
                type="button"
                aria-pressed={mood === 'emirates-sky'}
                onClick={() => void handleSelectMood('emirates-sky')}
                className={`w-full px-2.5 py-2 rounded-md border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  mood === 'emirates-sky'
                    ? 'bg-[#FAF7F0] dark:bg-[#261F14] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-white shadow-2xs'
                    : 'bg-[#F7F7F4] dark:bg-[#1E2228] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#A8AFB9] hover:border-[#9A5B13]/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold">
                    <Plane
                      className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{uiCopy.emiratesMoodLabel}</span>
                  </div>
                  <div className="text-[10px] text-[#525866] dark:text-[#A8AFB9] truncate mt-0.5">
                    {uiCopy.emiratesMoodTag}
                  </div>
                </div>
                {mood === 'emirates-sky' && (
                  <span className="font-mono text-[9.5px] font-bold uppercase text-[#9A5B13] dark:text-[#F2C98A] shrink-0">
                    DXB
                  </span>
                )}
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                {secondaryMoodButtons.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    aria-pressed={mood === btn.id}
                    onClick={() => void handleSelectMood(btn.id)}
                    className={`px-2 py-1.5 rounded text-[11px] font-medium border transition-colors cursor-pointer truncate ${
                      mood === btn.id
                        ? 'bg-[#FAF7F0] dark:bg-[#261F14] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-white font-semibold'
                        : 'bg-[#F7F7F4] dark:bg-[#1E2228] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#A8AFB9] hover:border-[#9A5B13]/60'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {/* Optional Custom Audio File (MP3 / WAV / M4A) */}
              <div className="pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleUploadCustomTrack(file);
                    e.currentTarget.value = '';
                  }}
                />
                {customTrackName ? (
                  <div
                    className={`flex items-center gap-1.5 rounded border px-2 py-1.5 text-[11px] ${
                      mood === 'custom-track'
                        ? 'bg-[#FAF7F0] dark:bg-[#261F14] border-[#9A5B13] dark:border-[#D69E56] text-[#121417] dark:text-white'
                        : 'bg-[#F7F7F4] dark:bg-[#1E2228] border-[#E3E2DC] dark:border-[#2A2E35] text-[#525866] dark:text-[#A8AFB9]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleSelectMood('custom-track')}
                      className="flex-1 min-w-0 inline-flex items-center gap-1.5 text-start font-medium cursor-pointer"
                    >
                      <Music className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A] shrink-0" aria-hidden="true" />
                      <span className="truncate">{customTrackName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title={uiCopy.uploadTrackBtn}
                      aria-label={uiCopy.uploadTrackBtn}
                      className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#525866] dark:text-[#A8AFB9] hover:text-[#9A5B13] cursor-pointer shrink-0"
                    >
                      <Upload className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveCustomTrack()}
                      title={uiCopy.removeTrackAria}
                      aria-label={uiCopy.removeTrackAria}
                      className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 text-[#525866] dark:text-[#A8AFB9] hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border border-dashed border-[#D9D8D0] dark:border-[#343942] hover:border-[#9A5B13] dark:hover:border-[#D69E56] text-[10.5px] font-medium text-[#525866] dark:text-[#A8AFB9] hover:text-[#121417] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Upload className="w-3 h-3 text-[#9A5B13] dark:text-[#F2C98A]" aria-hidden="true" />
                    <span>{uiCopy.uploadTrackBtn}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {floatingPrompt}
    </div>
  );
}
