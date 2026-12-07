import { Language } from '../i18n/LanguageContext';

export type VoicePersona = 'cabin-lady' | 'velvet-lady' | 'bright-lady' | 'executive-male';

export interface ActivityScriptSegment {
  id: string;
  label: string;
  text: string;
  pauseAfterMs: number;
  isWelcome?: boolean;
}

export interface AvailableVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  isFemaleHint: boolean;
}

const SCRIPTS_BY_LANGUAGE: Record<Language, ActivityScriptSegment[]> = {
  en: [
    {
      id: 'welcome',
      label: 'Welcome to Mahi Group',
      text: 'Welcome to Mahi Group — Mahi Enterprises. Operating seamlessly between Bangalore, India and Dubai under Najmat Group L L C, united by I S O 9001 2015 certified quality governance.',
      pauseAfterMs: 3600,
      isWelcome: true,
    },
    {
      id: 'manpower',
      label: '01 · Industrial & Skilled Manpower',
      text: 'Our first main activity is trade-tested industrial and skilled manpower supply — mobilizing certified engineers, technicians, construction crews, manufacturing staff, and hospitality specialists across India and international corridors.',
      pauseAfterMs: 4200,
    },
    {
      id: 'real-estate',
      label: '02 · Real Estate & Development',
      text: 'Our second main activity is RERA-verified real estate and development — offering commercial office towers, gated luxury villas, residential estate plots, industrial parks, and end-to-end title advisory in Bangalore and Dubai.',
      pauseAfterMs: 4200,
    },
    {
      id: 'premium-cars',
      label: '03 · 200+ Premium & Import Cars',
      text: 'Our third main activity is our flagship showcase of over two hundred executive, luxury, and C B U import vehicles — each delivered with a one hundred eighty point inspection, three hundred sixty degree viewing, and augmented reality preview.',
      pauseAfterMs: 4200,
    },
    {
      id: 'exports',
      label: '04 · Global Exports & Dry Fruits Imports',
      text: 'Our fourth main activity is global cold-chain exports of farm-fresh vegetables and tropical fruits, alongside bulk imports of premium almonds, pistachios, cashews, walnuts, and Medjool dates.',
      pauseAfterMs: 4200,
    },
    {
      id: 'outro',
      label: 'Direct Consultation Desk',
      text: 'Explore our live catalog, estimate your return on investment, download a custom PDF summary, or schedule a direct consultation with our division heads. Welcome once again to Mahi Group.',
      pauseAfterMs: 8500,
    },
  ],
  hi: [
    {
      id: 'welcome',
      label: 'माही ग्रुप में आपका स्वागत है',
      text: 'माही ग्रुप — माही एंटरप्राइजेज में आपका हार्दिक स्वागत है। बेंगलुरु, भारत और दुबई में नजमत ग्रुप एल एल सी के साथ आई एस ओ 9001 2015 प्रमाणित गुणवत्ता संचालन।',
      pauseAfterMs: 3600,
      isWelcome: true,
    },
    {
      id: 'manpower',
      label: '01 · औद्योगिक और कुशल जनशक्ति',
      text: 'हमारी पहली मुख्य गतिविधि ट्रेड-टेस्टेड औद्योगिक और कुशल जनशक्ति आपूर्ति है — इंजीनियर, तकनीशियन, निर्माण और हॉस्पिटैलिटी विशेषज्ञों की त्वरित तैनाती।',
      pauseAfterMs: 4200,
    },
    {
      id: 'real-estate',
      label: '02 · रियल एस्टेट और विकास',
      text: 'हमारी दूसरी मुख्य गतिविधि रेरा-सत्यापित रियल एस्टेट और विकास है — बेंगलुरु और दुबई में कमर्शियल टावर, लग्जरी विला, प्लॉट और सुरक्षित प्रॉपर्टी सलाह।',
      pauseAfterMs: 4200,
    },
    {
      id: 'premium-cars',
      label: '03 · 200+ प्रीमियम और इम्पोर्ट कारें',
      text: 'हमारी तीसरी मुख्य गतिविधि दो सौ से अधिक प्रीमियम, एक्जीक्यूटिव और इम्पोर्ट कारों का संग्रह है — 180-पॉइंट जांच, 360 डिग्री व्यू और ए आर प्रीव्यू के साथ।',
      pauseAfterMs: 4200,
    },
    {
      id: 'exports',
      label: '04 · वैश्विक निर्यात और ड्राई फ्रूट्स आयात',
      text: 'हमारी चौथी मुख्य गतिविधि ताज़ी सब्ज़ियों और उष्णकटिबंधीय फलों का कोल्ड-चेन निर्यात तथा प्रीमियम बादाम, पिस्ता, काजू, अखरोट और खजूर का थोक आयात है।',
      pauseAfterMs: 4200,
    },
    {
      id: 'outro',
      label: 'प्रत्यक्ष परामर्श डेस्क',
      text: 'हमारा कैटलॉग देखें, आर ओ आई कैलकुलेट करें, पीडीएफ सारांश डाउनलोड करें या हमारे विभाग प्रमुखों से सीधे परामर्श बुक करें। माही ग्रुप में पुनः स्वागत है।',
      pauseAfterMs: 8500,
    },
  ],
  ar: [
    {
      id: 'welcome',
      label: 'مرحباً بكم في مجموعة ماهي',
      text: 'مرحباً بكم في مجموعة ماهي — ماهي إنتربرايزز. نعمل بانسيابية بين بنغالور في الهند ودبي تحت مظلة مجموعة نجمة ذ.م.م بحوكمة جودة معتمدة وفق معيار أيزو 9001 لعام 2015.',
      pauseAfterMs: 3600,
      isWelcome: true,
    },
    {
      id: 'manpower',
      label: '01 · القوى العاملة الصناعية والماهرة',
      text: 'نشاطنا الرئيسي الأول هو توريد القوى العاملة الصناعية والفنية المختبرة — من مهندسين وفنيين وفرق إنشاءات وضيافة في الهند ودولة الإمارات والأسواق العالمية.',
      pauseAfterMs: 4200,
    },
    {
      id: 'real-estate',
      label: '02 · العقارات والتطوير العقاري',
      text: 'نشاطنا الرئيسي الثاني هو العقارات الموثقة والتطوير العقاري — أبراج تجارية وفلل فاخرة وأراضٍ استثمارية واستشارات عقارية متكاملة في بنغالور ودبي.',
      pauseAfterMs: 4200,
    },
    {
      id: 'premium-cars',
      label: '03 · أكثر من 200 سيارة فاخرة ومستوردة',
      text: 'نشاطنا الرئيسي الثالث هو معرضنا الذي يضم أكثر من مئتي سيارة تنفيذية وفاخرة ومستوردة — مفحوصة عبر مئة وثمانين نقطة مع عرض 360 درجة ومعاينة الواقع المعزز.',
      pauseAfterMs: 4200,
    },
    {
      id: 'exports',
      label: '04 · التصدير العالمي واستيراد الفواكه المجففة',
      text: 'نشاطنا الرئيسي الرابع هو تصدير الخضروات والفواكه الطازجة بسلسلة التبريد العالمية، إلى جانب استيراد أفخر أنواع اللوز والفستق والكاجو والجوز وتمور المجدول.',
      pauseAfterMs: 4200,
    },
    {
      id: 'outro',
      label: 'مكتب الاستشارات المباشرة',
      text: 'تصفحوا الكتالوج المباشر واحسبوا العائد على الاستثمار وحمّلوا ملخصاً بصيغة بي دي إف أو احجزوا استشارة مباشرة مع رؤساء الأقسام. أهلاً بكم مجدداً في مجموعة ماهي.',
      pauseAfterMs: 8500,
    },
  ],
};

const PREVIEW_SAMPLE_BY_LANGUAGE: Record<Language, string> = {
  en: 'Welcome to Mahi Group. Enjoy our Emirates lounge music while exploring Bangalore and Dubai.',
  hi: 'माही ग्रुप में आपका हार्दिक स्वागत है। अमीरात संगीत के साथ हमारी प्रमुख सेवाओं का अनुभव करें।',
  ar: 'مرحباً بكم في مجموعة ماهي. استمتعوا بموسيقى الإمارات الهادئة أثناء استكشاف خدماتنا في بنغالور ودبي.',
};

export interface NarratorState {
  active: boolean;
  speaking: boolean;
  segmentIndex: number;
  segment: ActivityScriptSegment;
  supported: boolean;
  persona: VoicePersona;
  selectedVoiceURI: string | null;
  activeVoiceName: string;
  availableVoices: AvailableVoiceOption[];
}

type StateListener = (state: NarratorState) => void;
type DuckListener = (ducked: boolean, isWelcome?: boolean) => void;
type ChimeListener = (isWelcome?: boolean) => void;

const FEMALE_VOICE_HINT =
  /female|woman|sonia|libby|serena|martha|kate|hazel|susan|aria|jenny|ava|emma|michelle|allison|joanna|salli|kendra|kimberly|stephanie|victoria|karen|moira|tessa|fiona|veena|neerja|heera|aditi|swara|lekha|kalpana|fatima|laila|zariyah|salma|amira|hoda|mariam|rana|layla|samantha|zira|eva|catherine|claire|natasha|chloe|sara|olivia/i;

const MALE_VOICE_HINT =
  /\bmale\b|daniel|ryan|george|arthur|oliver|thomas|guy|david|mark|andrew|brian|christopher|eric|roger|steffan|alex|fred|rishi|prabhat|madhur|hemant|ravi|maged|tarik|hamdan|hamed|naayf|shakir|bassel|jamal|fahed|laith/i;

const LANG_PREFIX: Record<Language, string> = {
  en: 'en',
  hi: 'hi',
  ar: 'ar',
};

const PERSONA_LOCALE_PRIORITY: Record<VoicePersona, Record<Language, string[]>> = {
  // Default smooth first-class cabin hostess voice (British / cosmopolitan warm English, Swara Hindi, Fatima UAE Arabic)
  'cabin-lady': {
    en: ['en-gb', 'en-ie', 'en-au', 'en-us', 'en-in', 'en'],
    hi: ['hi-in', 'hi'],
    ar: ['ar-ae', 'ar-sa', 'ar-qa', 'ar-eg', 'ar'],
  },
  // Warm velvet lady voice (Dubai / Indian-ocean / Aussie silk tone)
  'velvet-lady': {
    en: ['en-au', 'en-in', 'en-za', 'en-gb', 'en-us', 'en'],
    hi: ['hi-in', 'hi'],
    ar: ['ar-sa', 'ar-eg', 'ar-ae', 'ar'],
  },
  // Crisp bright lady voice (US / international neural lady)
  'bright-lady': {
    en: ['en-us', 'en-ca', 'en-gb', 'en-au', 'en'],
    hi: ['hi-in', 'hi'],
    ar: ['ar-eg', 'ar-lb', 'ar-ae', 'ar'],
  },
  // Optional warm executive gentleman
  'executive-male': {
    en: ['en-gb', 'en-us', 'en-in', 'en'],
    hi: ['hi-in', 'hi'],
    ar: ['ar-ae', 'ar-sa', 'ar-eg', 'ar'],
  },
};

const PERSONA_NAME_PRIORITY: Record<VoicePersona, RegExp> = {
  'cabin-lady':
    /sonia|libby|serena|google uk english female|martha|kate|hazel|moira|fatima|swara|neerja|amira|mariam/i,
  'velvet-lady':
    /karen|veena|neerja|tessa|fiona|heera|aditi|lekha|laila|zariyah|kalpana|victoria|ava|emma/i,
  'bright-lady':
    /aria|jenny|michelle|google us english|allison|joanna|chloe|samantha|zira|salma|hoda|natasha/i,
  'executive-male':
    /google uk english male|daniel|ryan|arthur|george|guy|rishi|prabhat|madhur|hamdan|maged|tarik/i,
};

const PERSONA_PROSODY: Record<
  VoicePersona,
  { rateWelcome: number; rateBody: number; pitchWelcome: number; pitchBody: number }
> = {
  'cabin-lady': {
    rateWelcome: 0.87,
    rateBody: 0.91,
    pitchWelcome: 1.1,
    pitchBody: 1.07,
  },
  'velvet-lady': {
    rateWelcome: 0.83,
    rateBody: 0.87,
    pitchWelcome: 0.97,
    pitchBody: 0.94,
  },
  'bright-lady': {
    rateWelcome: 0.94,
    rateBody: 0.98,
    pitchWelcome: 1.18,
    pitchBody: 1.14,
  },
  'executive-male': {
    rateWelcome: 0.88,
    rateBody: 0.92,
    pitchWelcome: 0.86,
    pitchBody: 0.84,
  },
};

function isLikelyFemale(voice: SpeechSynthesisVoice): boolean {
  if (MALE_VOICE_HINT.test(voice.name) && !FEMALE_VOICE_HINT.test(voice.name)) {
    return false;
  }
  return FEMALE_VOICE_HINT.test(voice.name);
}

function isLikelyMale(voice: SpeechSynthesisVoice): boolean {
  return MALE_VOICE_HINT.test(voice.name) && !FEMALE_VOICE_HINT.test(voice.name);
}

function scoreVoice(
  voice: SpeechSynthesisVoice,
  lang: Language,
  persona: VoicePersona
): number {
  const vLang = voice.lang.toLowerCase();
  const prefs = PERSONA_LOCALE_PRIORITY[persona][lang];
  const localeIdx = prefs.findIndex((p) => vLang.startsWith(p));
  if (localeIdx === -1) return -1;

  let score = (prefs.length - localeIdx) * 18;

  const wantsMale = persona === 'executive-male';
  if (wantsMale) {
    if (isLikelyMale(voice)) score += 60;
    else if (isLikelyFemale(voice)) score -= 45;
  } else {
    if (isLikelyFemale(voice)) score += 70;
    else if (isLikelyMale(voice)) score -= 85;
  }

  if (PERSONA_NAME_PRIORITY[persona].test(voice.name)) {
    score += 48;
  }
  if (/natural|neural|online/i.test(voice.name)) {
    score += 32;
  } else if (/google|apple|enhanced|premium/i.test(voice.name)) {
    score += 18;
  }
  if (/compact|espeak|festival|eloquence/i.test(voice.name)) {
    score -= 35;
  }

  return score;
}

function pickVoiceForPersona(
  voices: SpeechSynthesisVoice[],
  lang: Language,
  persona: VoicePersona,
  explicitVoiceURI: string | null
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  if (explicitVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === explicitVoiceURI);
    if (exact && exact.lang.toLowerCase().startsWith(LANG_PREFIX[lang])) {
      return exact;
    }
  }

  const ranked = voices
    .map((voice) => ({ voice, score: scoreVoice(voice, lang, persona) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0) return null;

  // Ensure different lady personas map to distinct installed female voices whenever multiple exist
  if (persona !== 'executive-male') {
    const femalePool = ranked.filter((r) => !isLikelyMale(r.voice));
    const pool = femalePool.length > 0 ? femalePool : ranked;

    if (persona === 'cabin-lady') {
      return pool[0].voice;
    }
    if (persona === 'velvet-lady') {
      const topCabin = pickVoiceForPersona(voices, lang, 'cabin-lady', null);
      const alt = pool.find((r) => r.voice.voiceURI !== topCabin?.voiceURI);
      return (alt ?? pool[0]).voice;
    }
    if (persona === 'bright-lady') {
      const topCabin = pickVoiceForPersona(voices, lang, 'cabin-lady', null);
      const topVelvet = pickVoiceForPersona(voices, lang, 'velvet-lady', null);
      const alt = pool.find(
        (r) =>
          r.voice.voiceURI !== topCabin?.voiceURI && r.voice.voiceURI !== topVelvet?.voiceURI
      );
      const fallbackAlt = pool.find((r) => r.voice.voiceURI !== topCabin?.voiceURI);
      return (alt ?? fallbackAlt ?? pool[0]).voice;
    }
  }

  return ranked[0].voice;
}

function getLanguageVoiceOptions(
  voices: SpeechSynthesisVoice[],
  lang: Language
): AvailableVoiceOption[] {
  const prefix = LANG_PREFIX[lang];
  const filtered = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const sorted = [...filtered].sort((a, b) => {
    const aFem = isLikelyFemale(a) ? 1 : isLikelyMale(a) ? -1 : 0;
    const bFem = isLikelyFemale(b) ? 1 : isLikelyMale(b) ? -1 : 0;
    if (aFem !== bFem) return bFem - aFem;
    const aPrem = /natural|neural|online|google/i.test(a.name) ? 1 : 0;
    const bPrem = /natural|neural|online|google/i.test(b.name) ? 1 : 0;
    if (aPrem !== bPrem) return bPrem - aPrem;
    return a.name.localeCompare(b.name);
  });

  return sorted.map((v) => ({
    voiceURI: v.voiceURI,
    name: v.name.replace(/Microsoft |Google |Apple /i, '').trim() || v.name,
    lang: v.lang,
    isFemaleHint: isLikelyFemale(v),
  }));
}

class WelcomeNarrator {
  private language: Language = 'en';
  private persona: VoicePersona = 'cabin-lady';
  private selectedVoiceURI: string | null = null;
  private active = false;
  private speaking = false;
  private segmentIndex = 0;
  private volume = 0.82;
  private runToken = 0;
  private nextTimer: number | null = null;
  private fallbackTimer: number | null = null;
  private voicesBound = false;
  private listeners = new Set<StateListener>();
  private duckListeners = new Set<DuckListener>();
  private chimeListeners = new Set<ChimeListener>();

  public isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      'SpeechSynthesisUtterance' in window
    );
  }

  private ensureVoicesListener(): void {
    if (this.voicesBound || !this.isSupported()) return;
    this.voicesBound = true;
    try {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.emitState();
      });
    } catch {
      // Fallback for older browsers without EventTarget on speechSynthesis
      window.speechSynthesis.onvoiceschanged = () => {
        this.emitState();
      };
    }
  }

  public getSegments(lang: Language = this.language): ActivityScriptSegment[] {
    return SCRIPTS_BY_LANGUAGE[lang] ?? SCRIPTS_BY_LANGUAGE.en;
  }

  public getPersona(): VoicePersona {
    return this.persona;
  }

  public getSelectedVoiceURI(): string | null {
    return this.selectedVoiceURI;
  }

  private resolveCurrentVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    try {
      return window.speechSynthesis.getVoices() ?? [];
    } catch {
      return [];
    }
  }

  public getState(): NarratorState {
    this.ensureVoicesListener();
    const segments = this.getSegments();
    const safeIdx = this.segmentIndex % segments.length;
    const voices = this.resolveCurrentVoices();
    const chosen = pickVoiceForPersona(voices, this.language, this.persona, this.selectedVoiceURI);
    const activeVoiceName = chosen
      ? chosen.name.replace(/Microsoft |Google |Apple /i, '').trim()
      : '';

    return {
      active: this.active,
      speaking: this.speaking,
      segmentIndex: safeIdx,
      segment: segments[safeIdx],
      supported: this.isSupported(),
      persona: this.persona,
      selectedVoiceURI: this.selectedVoiceURI,
      activeVoiceName,
      availableVoices: getLanguageVoiceOptions(voices, this.language),
    };
  }

  public subscribe(listener: StateListener): () => void {
    this.ensureVoicesListener();
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onDuck(listener: DuckListener): () => void {
    this.duckListeners.add(listener);
    return () => {
      this.duckListeners.delete(listener);
    };
  }

  public onChime(listener: ChimeListener): () => void {
    this.chimeListeners.add(listener);
    return () => {
      this.chimeListeners.delete(listener);
    };
  }

  private emitState(): void {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private emitDuck(ducked: boolean, isWelcome?: boolean): void {
    this.duckListeners.forEach((fn) => fn(ducked, isWelcome));
  }

  private emitChime(isWelcome?: boolean): void {
    this.chimeListeners.forEach((fn) => fn(isWelcome));
  }

  public setVolume(next: number): void {
    this.volume = Math.min(1, Math.max(0, next));
  }

  public setPersona(next: VoicePersona, previewNow = false): void {
    const changed = this.persona !== next || this.selectedVoiceURI !== null;
    this.persona = next;
    // Clear manual system voice override when selecting a curated persona so it switches immediately
    this.selectedVoiceURI = null;
    this.emitState();

    if (previewNow || (changed && this.active)) {
      if (this.active) {
        this.start(this.segmentIndex, 180);
      } else {
        this.previewVoice();
      }
    }
  }

  public setCustomVoiceURI(voiceURI: string | null, previewNow = false): void {
    this.selectedVoiceURI = voiceURI;
    this.emitState();

    if (previewNow || this.active) {
      if (this.active) {
        this.start(this.segmentIndex, 180);
      } else {
        this.previewVoice();
      }
    }
  }

  /** Speaks a brief sample greeting in the currently chosen lady voice */
  public previewVoice(): void {
    if (!this.isSupported() || this.volume <= 0.01) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      if (synth.paused) synth.resume();

      const sample = PREVIEW_SAMPLE_BY_LANGUAGE[this.language] ?? PREVIEW_SAMPLE_BY_LANGUAGE.en;
      const utterance = new SpeechSynthesisUtterance(sample);
      const voices = this.resolveCurrentVoices();
      const chosen = pickVoiceForPersona(voices, this.language, this.persona, this.selectedVoiceURI);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang =
          this.language === 'hi' ? 'hi-IN' : this.language === 'ar' ? 'ar-AE' : 'en-GB';
      }

      const prosody = PERSONA_PROSODY[this.persona];
      utterance.rate = prosody.rateWelcome;
      utterance.pitch = prosody.pitchWelcome;
      utterance.volume = this.volume;

      utterance.onstart = () => this.emitDuck(true, true);
      utterance.onend = () => this.emitDuck(false);
      utterance.onerror = () => this.emitDuck(false);

      synth.speak(utterance);
    } catch {
      // Ignore synthesis errors
    }
  }

  public setLanguage(next: Language): void {
    if (this.language === next) return;
    this.language = next;
    // Reset custom voice URI if it doesn't belong to the newly chosen language
    if (this.selectedVoiceURI) {
      const voices = this.resolveCurrentVoices();
      const existing = voices.find((v) => v.voiceURI === this.selectedVoiceURI);
      if (!existing || !existing.lang.toLowerCase().startsWith(LANG_PREFIX[next])) {
        this.selectedVoiceURI = null;
      }
    }
    if (this.active) {
      const currentIdx = this.segmentIndex;
      this.start(currentIdx, 350);
    } else {
      this.emitState();
    }
  }

  private clearTimers(): void {
    if (this.nextTimer !== null) {
      window.clearTimeout(this.nextTimer);
      this.nextTimer = null;
    }
    if (this.fallbackTimer !== null) {
      window.clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  public start(startIndex?: number, initialDelayMs = 950): void {
    this.ensureVoicesListener();
    this.clearTimers();
    this.runToken += 1;
    const token = this.runToken;

    if (typeof startIndex === 'number') {
      const len = this.getSegments().length;
      this.segmentIndex = ((startIndex % len) + len) % len;
    }

    this.active = true;
    this.speaking = false;

    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel restrictions
      }
    }

    this.emitState();

    this.nextTimer = window.setTimeout(() => {
      if (token !== this.runToken || !this.active) return;
      this.speakCurrent(token);
    }, initialDelayMs);
  }

  public stop(): void {
    this.runToken += 1;
    this.clearTimers();
    this.active = false;
    this.speaking = false;
    this.emitDuck(false);

    if (this.isSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }

    this.emitState();
  }

  public replayWelcome(): void {
    this.start(0, 650);
  }

  public nextSegment(): void {
    const len = this.getSegments().length;
    const nextIdx = (this.segmentIndex + 1) % len;
    this.start(nextIdx, 260);
  }

  private scheduleNext(token: number, pauseMs: number): void {
    this.clearTimers();
    if (token !== this.runToken || !this.active) return;
    this.speaking = false;
    this.emitDuck(false);
    this.emitState();

    this.nextTimer = window.setTimeout(() => {
      if (token !== this.runToken || !this.active) return;
      const len = this.getSegments().length;
      this.segmentIndex = (this.segmentIndex + 1) % len;
      this.speakCurrent(token);
    }, pauseMs);
  }

  private speakCurrent(token: number): void {
    if (token !== this.runToken || !this.active) return;
    const segments = this.getSegments();
    const segment = segments[this.segmentIndex % segments.length];

    // Gentle musical chime introducing each main activity chapter
    this.emitChime(segment.isWelcome);

    if (!this.isSupported() || this.volume <= 0.01) {
      this.speaking = true;
      this.emitState();
      this.fallbackTimer = window.setTimeout(() => {
        this.scheduleNext(token, segment.pauseAfterMs);
      }, 6500);
      return;
    }

    try {
      const synth = window.speechSynthesis;
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(segment.text);
      const voices = this.resolveCurrentVoices();
      const chosen = pickVoiceForPersona(voices, this.language, this.persona, this.selectedVoiceURI);
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang =
          this.language === 'hi' ? 'hi-IN' : this.language === 'ar' ? 'ar-AE' : 'en-GB';
      }

      const prosody = PERSONA_PROSODY[this.persona];
      utterance.rate = segment.isWelcome ? prosody.rateWelcome : prosody.rateBody;
      utterance.pitch = segment.isWelcome ? prosody.pitchWelcome : prosody.pitchBody;
      utterance.volume = this.volume;

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.fallbackTimer !== null) {
          window.clearTimeout(this.fallbackTimer);
          this.fallbackTimer = null;
        }
        if (token !== this.runToken || !this.active) return;
        this.scheduleNext(token, segment.pauseAfterMs);
      };

      utterance.onstart = () => {
        if (token !== this.runToken || !this.active) return;
        this.speaking = true;
        this.emitDuck(true, segment.isWelcome);
        this.emitState();
      };

      utterance.onend = finish;
      utterance.onerror = () => {
        if (token !== this.runToken || !this.active) return;
        this.emitDuck(false);
        finish();
      };

      this.emitState();
      synth.speak(utterance);

      const estimatedMs = Math.max(9500, Math.min(28000, segment.text.length * 112));
      this.fallbackTimer = window.setTimeout(() => {
        finish();
      }, estimatedMs);
    } catch {
      this.scheduleNext(token, segment.pauseAfterMs);
    }
  }
}

export const welcomeNarrator = new WelcomeNarrator();
