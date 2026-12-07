// Studio-grade Web Audio API ambient & luxury airline boarding music synthesizer
// with true stereo ConvolverNode hall reverb, felt concert piano, flowing 6/8 harp,
// lush silk strings, breathy delayed-vibrato flute/ney, soft Arabian Qanun/Oud,
// and seamless optional custom audio file playback with automatic narration ducking.

export type SoundscapeMood =
  | 'emirates-sky'
  | 'dubai-oud'
  | 'mahi-welcome'
  | 'english-acoustic'
  | 'arabic-oud'
  | 'serene-pad'
  | 'executive-lounge'
  | 'custom-track';

interface ChordVoicing {
  rootSub: number;
  pad: number[];
  melody: number[];
  harp?: number[];
  /** Curated bar-level melodic motif offsets into `melody` (null = breath rest) */
  motifPattern?: (number | null)[];
  qanunGrace?: number[];
}

// 0. Emirates Airline Boarding Suite (Original serene, uplifting First-Class A380 Cabin Boarding theme)
// 8-bar D-Major / Bm11 cinematic journey with airy harp waves, felt piano, breathy flute & subtle Arabian shimmer
const EMIRATES_BOARDING_SUITE: ChordVoicing[] = [
  {
    rootSub: 73.42, // D2
    pad: [146.83, 220.0, 293.66, 329.63, 369.99, 440.0], // Dmaj9 warm strings
    harp: [293.66, 369.99, 440.0, 554.37, 587.33, 739.99, 880.0],
    melody: [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66], // D5 E5 F#5 A5 B5 D6
    motifPattern: [2, 3, 5, null, 3, 2],
    qanunGrace: [587.33, 739.99, 880.0, 1174.66],
  },
  {
    rootSub: 61.74, // B1
    pad: [123.47, 185.0, 220.0, 293.66, 329.63, 369.99], // Bm11
    harp: [246.94, 293.66, 369.99, 440.0, 493.88, 587.33, 739.99],
    melody: [493.88, 587.33, 659.25, 739.99, 880.0, 987.77],
    motifPattern: [3, 2, 1, null, 4, 3],
  },
  {
    rootSub: 98.0, // G2
    pad: [146.83, 196.0, 246.94, 329.63, 369.99, 440.0], // Gmaj9(#11 soft lift)
    harp: [196.0, 293.66, 369.99, 440.0, 493.88, 587.33, 739.99],
    melody: [587.33, 659.25, 739.99, 783.99, 880.0, 987.77],
    motifPattern: [0, 2, 4, null, 5, 4],
    qanunGrace: [493.88, 587.33, 739.99, 880.0],
  },
  {
    rootSub: 110.0, // A2
    pad: [164.81, 220.0, 277.18, 329.63, 369.99, 493.88], // A6add9
    harp: [220.0, 277.18, 329.63, 369.99, 493.88, 554.37, 659.25],
    melody: [554.37, 659.25, 739.99, 880.0, 987.77, 1108.73],
    motifPattern: [3, 2, 1, null, 0, 1],
  },
  {
    rootSub: 92.5, // F#2
    pad: [185.0, 220.0, 277.18, 329.63, 440.0], // F#m11 dreamy skyline
    harp: [220.0, 277.18, 329.63, 440.0, 493.88, 659.25, 739.99],
    melody: [554.37, 659.25, 739.99, 880.0, 987.77, 1108.73],
    motifPattern: [1, 3, 4, null, 2, 3],
    qanunGrace: [440.0, 554.37, 659.25, 880.0],
  },
  {
    rootSub: 98.0, // G2
    pad: [146.83, 196.0, 246.94, 293.66, 369.99, 440.0], // Gmaj9 open sky
    harp: [246.94, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0],
    melody: [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66],
    motifPattern: [4, 3, 2, null, 0, 2],
  },
  {
    rootSub: 82.41, // E2
    pad: [164.81, 246.94, 293.66, 329.63, 369.99, 440.0], // Em11 warm embrace
    harp: [246.94, 293.66, 369.99, 440.0, 493.88, 659.25, 739.99],
    melody: [493.88, 587.33, 659.25, 739.99, 880.0, 987.77],
    motifPattern: [2, 3, 4, null, 3, 1],
  },
  {
    rootSub: 110.0, // A2
    pad: [146.83, 220.0, 277.18, 329.63, 440.0, 493.88], // Asus4 -> Aadd9 Arabian golden lift
    harp: [220.0, 293.66, 329.63, 440.0, 554.37, 659.25, 880.0],
    melody: [554.37, 587.33, 659.25, 739.99, 880.0, 987.77],
    motifPattern: [1, 2, 4, null, 3, 0],
    qanunGrace: [440.0, 554.37, 622.25, 659.25, 880.0], // subtle Dubai golden inflection
  },
];

// 1. Dubai Sunset Oud (Maqam Nahawand & Kurd smooth warm evening lounge)
const DUBAI_OUD_CHORDS: ChordVoicing[] = [
  {
    rootSub: 98.0, // G2
    pad: [146.83, 196.0, 233.08, 293.66, 349.23, 440.0], // Gm9
    melody: [293.66, 311.13, 349.23, 392.0, 440.0, 466.16, 587.33],
    qanunGrace: [392.0, 440.0, 466.16, 587.33, 783.99],
  },
  {
    rootSub: 77.78, // Eb2
    pad: [155.56, 196.0, 233.08, 293.66, 349.23], // Ebmaj9
    melody: [311.13, 349.23, 392.0, 466.16, 523.25, 587.33, 622.25],
    qanunGrace: [311.13, 392.0, 466.16, 587.33, 783.99],
  },
  {
    rootSub: 65.41, // C2
    pad: [130.81, 196.0, 233.08, 293.66, 311.13, 349.23], // Cm11
    melody: [261.63, 293.66, 311.13, 349.23, 392.0, 466.16, 523.25],
  },
  {
    rootSub: 73.42, // D2
    pad: [146.83, 220.0, 293.66, 311.13, 369.99], // D7(b9) Hijaz cadence
    melody: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 587.33],
    qanunGrace: [293.66, 311.13, 369.99, 440.0, 587.33],
  },
];

// 2. Royal Welcome Theme (D-Major Piano, Harp & Warm Strings):
const MAHI_WELCOME_CHORDS: ChordVoicing[] = [
  {
    rootSub: 73.42,
    pad: [146.83, 220.0, 293.66, 369.99, 440.0, 554.37],
    melody: [293.66, 369.99, 440.0, 493.88, 587.33, 739.99, 880.0],
  },
  {
    rootSub: 98.0,
    pad: [146.83, 196.0, 246.94, 369.99, 440.0],
    melody: [392.0, 440.0, 493.88, 587.33, 739.99, 880.0],
  },
  {
    rootSub: 110.0,
    pad: [164.81, 220.0, 277.18, 329.63, 493.88],
    melody: [440.0, 493.88, 554.37, 659.25, 880.0, 987.77],
  },
  {
    rootSub: 61.74,
    pad: [123.47, 185.0, 246.94, 277.18, 369.99],
    melody: [493.88, 554.37, 587.33, 739.99, 880.0, 987.77],
  },
];

// 3. English Acoustic Chamber: Dmaj9 -> Aadd9 -> Bm7 -> Gmaj9
const ENGLISH_ACOUSTIC_CHORDS: ChordVoicing[] = [
  {
    rootSub: 73.42,
    pad: [146.83, 220.0, 293.66, 369.99, 440.0],
    melody: [587.33, 659.25, 739.99, 880.0, 1174.66],
  },
  {
    rootSub: 110.0,
    pad: [164.81, 220.0, 277.18, 329.63, 493.88],
    melody: [554.37, 659.25, 880.0, 987.77, 1108.73],
  },
  {
    rootSub: 61.74,
    pad: [123.47, 185.0, 246.94, 293.66, 369.99],
    melody: [493.88, 587.33, 739.99, 880.0, 987.77],
  },
  {
    rootSub: 98.0,
    pad: [146.83, 196.0, 246.94, 369.99, 440.0],
    melody: [587.33, 739.99, 783.99, 880.0, 1174.66],
  },
];

// 4. Arabic Maqam Hijaz: D Hijaz -> Gm -> Eb/Cm -> A Hijaz resolve
const ARABIC_OUD_CHORDS: ChordVoicing[] = [
  {
    rootSub: 73.42,
    pad: [146.83, 220.0, 293.66, 311.13, 369.99],
    melody: [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 587.33],
  },
  {
    rootSub: 98.0,
    pad: [146.83, 196.0, 233.08, 293.66, 392.0],
    melody: [392.0, 440.0, 466.16, 523.25, 587.33, 622.25, 739.99],
  },
  {
    rootSub: 77.78,
    pad: [155.56, 233.08, 293.66, 311.13, 392.0],
    melody: [311.13, 369.99, 392.0, 440.0, 466.16, 587.33, 622.25],
  },
  {
    rootSub: 110.0,
    pad: [146.83, 220.0, 277.18, 311.13, 369.99],
    melody: [293.66, 311.13, 369.99, 440.0, 466.16, 523.25, 587.33],
  },
];

// 5. Golden Horizon: Fmaj9 -> G6 -> Em7 -> Am9 -> Dm9 -> Cmaj9
const HORIZON_CHORDS: ChordVoicing[] = [
  {
    rootSub: 87.31,
    pad: [174.61, 220.0, 261.63, 329.63, 392.0],
    melody: [523.25, 659.25, 783.99, 880.0, 1046.5],
  },
  {
    rootSub: 98.0,
    pad: [196.0, 246.94, 293.66, 329.63, 440.0],
    melody: [587.33, 659.25, 783.99, 880.0, 1174.66],
  },
  {
    rootSub: 82.41,
    pad: [164.81, 246.94, 293.66, 392.0],
    melody: [493.88, 587.33, 659.25, 783.99, 987.77],
  },
  {
    rootSub: 110.0,
    pad: [164.81, 246.94, 261.63, 392.0],
    melody: [523.25, 659.25, 783.99, 880.0, 987.77],
  },
  {
    rootSub: 73.42,
    pad: [146.83, 220.0, 261.63, 329.63],
    melody: [523.25, 587.33, 659.25, 880.0, 1046.5],
  },
  {
    rootSub: 65.41,
    pad: [130.81, 196.0, 246.94, 293.66, 329.63],
    melody: [523.25, 587.33, 659.25, 783.99, 1046.5],
  },
];

// 6. Velvet Lounge: Ebmaj9 -> Cm11 -> Abmaj9 -> Bb6add9
const LOUNGE_CHORDS: ChordVoicing[] = [
  {
    rootSub: 77.78,
    pad: [155.56, 233.08, 293.66, 349.23, 392.0],
    melody: [466.16, 587.33, 622.25, 698.46, 783.99],
  },
  {
    rootSub: 65.41,
    pad: [130.81, 196.0, 233.08, 293.66, 349.23],
    melody: [466.16, 523.25, 622.25, 698.46, 932.33],
  },
  {
    rootSub: 103.83,
    pad: [155.56, 207.65, 261.63, 311.13, 392.0],
    melody: [466.16, 523.25, 622.25, 783.99, 830.61],
  },
  {
    rootSub: 58.27,
    pad: [146.83, 196.0, 233.08, 261.63, 349.23],
    melody: [466.16, 587.33, 698.46, 783.99, 932.33],
  },
];

/** Builds a silky, warm stereo concert-hall impulse response for ConvolverNode */
function buildWarmHallImpulse(ctx: AudioContext, durationSec = 2.9, decay = 3.1): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const channelData = impulse.getChannelData(ch);
    let lpState = 0;
    for (let i = 0; i < length; i += 1) {
      const t = i / length;
      // Soft pre-delay swell into exponential warm hall tail
      const attack = Math.min(1, i / (ctx.sampleRate * 0.032));
      const envelope = attack * Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      // Gentle progressive high-frequency damping so tail feels like plush velvet, never metallic
      const coeff = 0.24 * (1 - t * 0.68);
      lpState = lpState + coeff * (white - lpState);
      channelData[i] = lpState * envelope * 0.9;
    }
  }
  return impulse;
}

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthBus: GainNode | null = null;
  private reverbInput: GainNode | null = null;
  private padBus: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private breezeSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Optional custom uploaded audio track
  private customAudioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private customTrackName: string | null = null;

  private chordTimer: number | null = null;
  private melodyTimer: number | null = null;
  private chordIndex = 0;
  private melodyStep = 0;
  private volume = 0.44;
  private duckFactor = 1;
  private mood: SoundscapeMood = 'emirates-sky';
  private playing = false;

  public isPlaying(): boolean {
    return this.playing;
  }

  public getVolume(): number {
    return this.volume;
  }

  public getCustomTrackName(): string | null {
    return this.customTrackName;
  }

  public hasCustomTrack(): boolean {
    return Boolean(this.customObjectUrl && this.customAudioEl);
  }

  private getEffectiveGain(): number {
    return Math.max(0.0001, this.volume * 0.52 * this.duckFactor);
  }

  private syncCustomAudioVolume(): void {
    if (!this.customAudioEl) return;
    const target = Math.min(1, Math.max(0, this.volume * 0.85 * this.duckFactor));
    this.customAudioEl.volume = target;
  }

  public setCustomTrackBlob(blob: Blob, name: string): void {
    this.releaseCustomAudio();
    if (typeof window === 'undefined') return;
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = Math.min(1, Math.max(0, this.volume * 0.85 * this.duckFactor));
    this.customObjectUrl = url;
    this.customAudioEl = audio;
    this.customTrackName = name;

    if (this.playing && this.mood === 'custom-track') {
      void audio.play().catch(() => {
        // Autoplay restriction handled on next gesture
      });
    }
  }

  public clearCustomTrack(): void {
    this.releaseCustomAudio();
    if (this.mood === 'custom-track') {
      this.setMood('emirates-sky');
    }
  }

  private releaseCustomAudio(): void {
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.customAudioEl = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    this.customTrackName = null;
  }

  public setDucked(ducked: boolean): void {
    this.duckFactor = ducked ? 0.46 : 1;
    if (this.ctx && this.masterGain && this.playing) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), now, ducked ? 0.24 : 0.52);
    }
    this.syncCustomAudioVolume();
  }

  public setVolume(next: number): void {
    this.volume = Math.min(1, Math.max(0, next));
    if (this.ctx && this.masterGain && this.playing) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), now, 0.15);
    }
    this.syncCustomAudioVolume();
  }

  public getMood(): SoundscapeMood {
    return this.mood;
  }

  public setMood(nextMood: SoundscapeMood): void {
    const resolved: SoundscapeMood =
      nextMood === 'custom-track' && !this.hasCustomTrack() ? 'emirates-sky' : nextMood;
    if (this.mood === resolved) return;
    this.mood = resolved;
    this.chordIndex = 0;
    this.melodyStep = 0;

    if (!this.playing) return;

    if (resolved === 'custom-track' && this.customAudioEl) {
      this.clearTimers();
      if (this.ctx && this.synthBus) {
        const now = this.ctx.currentTime;
        this.synthBus.gain.cancelScheduledValues(now);
        this.synthBus.gain.setTargetAtTime(0.0001, now, 0.25);
      }
      this.syncCustomAudioVolume();
      void this.customAudioEl.play().catch(() => {
        // Fallback if blocked
      });
    } else {
      if (this.customAudioEl) {
        try {
          this.customAudioEl.pause();
        } catch {
          // Ignore
        }
      }
      if (this.ctx && this.synthBus) {
        const now = this.ctx.currentTime;
        this.synthBus.gain.cancelScheduledValues(now);
        this.synthBus.gain.setTargetAtTime(1, now, 0.25);
      }
      this.scheduleLoops();
    }
  }

  /**
   * Composed opening chime & warm orchestral boarding swell for "Welcome to Mahi Group".
   * Soft 3-tone First-Class vibraphone chime + flowing Dmaj9 orchestral harp wave & silk strings.
   */
  public playWelcomeOverture(): void {
    if (!this.ctx || !this.masterGain || !this.reverbInput || !this.padBus || !this.playing) return;

    // On custom uploaded music, play only a very soft airline boarding ding so the user's track stays clean
    if (this.mood === 'custom-track') {
      this.playVibraphoneChime(587.33, 0.02, -0.12, 0.07);
      this.playVibraphoneChime(880.0, 0.26, 0.12, 0.075);
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (this.mood === 'emirates-sky') {
      // 1. Iconic soothing 3-tone First-Class Cabin Boarding Chime (D5 -> A5 -> F#6)
      this.playVibraphoneChime(587.33, 0.04, -0.18, 0.095);
      this.playVibraphoneChime(880.0, 0.34, 0.02, 0.1);
      this.playVibraphoneChime(1174.66, 0.66, 0.18, 0.092);

      // 2. Sweeping silk orchestral harp glissando (Dmaj9)
      const harpWave = [146.83, 220.0, 293.66, 329.63, 369.99, 440.0, 554.37, 587.33, 739.99, 880.0];
      harpWave.forEach((freq, idx) => {
        this.playHarpPluck(freq, 0.42 + idx * 0.078, -0.42 + idx * 0.095, 0.046);
      });

      // 3. Lush swelling A380 cabin orchestral string bed
      const stringBed = [146.83, 220.0, 293.66, 369.99, 440.0, 554.37];
      stringBed.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + 0.15);
        osc.detune.setValueAtTime((idx - 2.5) * 4.5, now + 0.15);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, now + 0.15);
        filter.frequency.linearRampToValueAtTime(1080, now + 1.85);
        filter.frequency.exponentialRampToValueAtTime(420, now + 5.2);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + 0.15);
        g.gain.linearRampToValueAtTime(0.068, now + 1.3);
        g.gain.setValueAtTime(0.056, now + 3.2);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 5.3);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.padBus!);
        osc.start(now + 0.15);
        osc.stop(now + 5.45);
      });

      // 4. Warm felt-piano signature answer + soaring breathy silver flute
      this.playFeltPianoNote(739.99, 1.48, -0.14, 0.088); // F#5
      this.playFeltPianoNote(880.0, 1.86, 0.04, 0.086);   // A5
      this.playFeltPianoNote(987.77, 2.22, 0.16, 0.092);  // B5
      this.playFeltPianoNote(880.0, 2.58, 0.0, 0.082);    // A5
      this.playFluteOrNeyNote(1174.66, 2.65, 0.12, 0.052, 3.3); // D6 airy float
      this.playQanunPluck(1479.98, 2.95, -0.25, 0.026);   // F#6 gentle golden sparkle
      return;
    }

    if (this.mood === 'dubai-oud' || this.mood === 'arabic-oud') {
      const qanunRun = [196.0, 233.08, 293.66, 349.23, 392.0, 440.0, 466.16, 587.33];
      qanunRun.forEach((freq, idx) => {
        this.playQanunPluck(freq, idx * 0.085, -0.38 + idx * 0.11, 0.045);
      });
      this.playWarmOudPluck(392.0, 0.55, -0.18, 0.072);
      this.playWarmOudPluck(466.16, 0.92, 0.0, 0.075);
      this.playWarmOudPluck(587.33, 1.3, 0.16, 0.082);
      this.playFluteOrNeyNote(783.99, 1.75, 0.1, 0.052, 3.4);
      return;
    }

    // Royal D-major felt piano & harp welcome overture
    const harpSweep = [146.83, 220.0, 293.66, 369.99, 440.0, 554.37, 587.33];
    harpSweep.forEach((freq, idx) => {
      this.playHarpPluck(freq, idx * 0.095, -0.35 + idx * 0.11, 0.05);
    });
    const motif: { freq: number; at: number; pan: number }[] = [
      { freq: 587.33, at: 0.42, pan: -0.2 },
      { freq: 739.99, at: 0.78, pan: -0.06 },
      { freq: 880.0, at: 1.08, pan: 0.04 },
      { freq: 987.77, at: 1.38, pan: 0.15 },
      { freq: 880.0, at: 1.72, pan: 0.04 },
      { freq: 1174.66, at: 2.08, pan: 0.0 },
    ];
    motif.forEach(({ freq, at, pan }) => {
      this.playFeltPianoNote(freq, at, pan, 0.095);
    });
  }

  /** Soft first-class aircraft cabin 2-tone chime before each activity chapter */
  public playActivityChime(): void {
    if (!this.ctx || !this.playing) return;
    if (this.mood === 'emirates-sky' || this.mood === 'custom-track') {
      this.playVibraphoneChime(739.99, 0.02, -0.14, 0.064); // F#5
      this.playVibraphoneChime(880.0, 0.25, 0.14, 0.072);   // A5
      return;
    }
    const progression = this.getActiveProgression();
    const voicing = progression[(this.chordIndex - 1 + progression.length) % progression.length];
    const scale = voicing.melody;
    const low = scale[Math.min(2, scale.length - 1)] ?? 587.33;
    const high = scale[scale.length - 1] ?? 880.0;
    this.playVibraphoneChime(low, 0.02, -0.16, 0.058);
    this.playVibraphoneChime(high, 0.22, 0.16, 0.066);
  }

  private getActiveProgression(): ChordVoicing[] {
    switch (this.mood) {
      case 'emirates-sky':
        return EMIRATES_BOARDING_SUITE;
      case 'dubai-oud':
        return DUBAI_OUD_CHORDS;
      case 'mahi-welcome':
        return MAHI_WELCOME_CHORDS;
      case 'english-acoustic':
        return ENGLISH_ACOUSTIC_CHORDS;
      case 'arabic-oud':
        return ARABIC_OUD_CHORDS;
      case 'executive-lounge':
        return LOUNGE_CHORDS;
      case 'serene-pad':
      default:
        return HORIZON_CHORDS;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft warm master EQ tilt (rolls off harsh high frequencies above 6.5kHz)
      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 6400;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 28;
      compressor.ratio.value = 2.4;
      compressor.attack.value = 0.05;
      compressor.release.value = 0.36;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(warmthFilter);
      warmthFilter.connect(compressor);
      compressor.connect(ctx.destination);
      this.masterGain = master;

      // Sub-bus for synthesized soundscapes (silenced smoothly when user plays a custom MP3)
      const synthBus = ctx.createGain();
      synthBus.gain.value = this.mood === 'custom-track' ? 0.0001 : 1;
      synthBus.connect(master);
      this.synthBus = synthBus;

      // True stereo velvet concert-hall ConvolverNode reverb
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.56;

      const convolver = ctx.createConvolver();
      convolver.buffer = buildWarmHallImpulse(ctx, 2.9, 3.0);

      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.62;

      reverbSend.connect(convolver);
      convolver.connect(reverbWet);
      reverbWet.connect(master);
      this.reverbInput = reverbSend;

      const padBus = ctx.createGain();
      padBus.gain.value = 0.72;
      padBus.connect(synthBus);
      padBus.connect(reverbSend);
      this.padBus = padBus;

      // Reusable short noise buffer for soft piano felt hammers & airy flute breath
      const nLen = Math.floor(ctx.sampleRate * 1.5);
      const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      for (let i = 0; i < nLen; i += 1) {
        nData[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nBuf;

      this.initBreezeBed(ctx, synthBus);
    }

    return this.ctx;
  }

  private initBreezeBed(ctx: AudioContext, dest: AudioNode): void {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.015 * white) / 1.015;
      data[i] = lastOut * 1.6;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 175;

    const gain = ctx.createGain();
    gain.gain.value = 0.018;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start();

    this.breezeSource = src;
    this.breezeGain = gain;
  }

  private routeToBus(node: AudioNode, panValue: number, sendReverb = true, directToMaster = false): void {
    if (!this.ctx || !this.synthBus || !this.masterGain || !this.reverbInput) return;
    const target = directToMaster ? this.masterGain : this.synthBus;
    const panner =
      typeof this.ctx.createStereoPanner === 'function' ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(panValue, this.ctx.currentTime);
      node.connect(panner);
      panner.connect(target);
      if (sendReverb) panner.connect(this.reverbInput);
    } else {
      node.connect(target);
      if (sendReverb) node.connect(this.reverbInput);
    }
  }

  /** Soft resonant first-class cabin vibraphone / celesta chime */
  private playVibraphoneChime(
    freq: number,
    delayOffset: number,
    panValue: number,
    gainLevel: number
  ): void {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayOffset;
    const duration = 3.1;

    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, start);

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 4, start); // classic vibraphone 4th harmonic shimmer

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.08, start);
    overGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.014);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.35, start + 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    fund.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);

    // Chimes remain audible even over custom MP3 uploads
    this.routeToBus(env, panValue, true, this.mood === 'custom-track');

    fund.start(start);
    overtone.start(start);
    fund.stop(start + duration + 0.05);
    overtone.stop(start + duration + 0.05);
  }

  /** Warm studio felt concert piano with soft wooden hammer transient */
  private playFeltPianoNote(
    freq: number,
    delayOffset: number,
    panValue: number,
    gainLevel: number
  ): void {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayOffset;
    const duration = 3.3;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, start);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq, start);
    osc2.detune.setValueAtTime(1.8, start);

    const oscOct = ctx.createOscillator();
    oscOct.type = 'sine';
    oscOct.frequency.setValueAtTime(freq * 2, start);

    const mix2 = ctx.createGain();
    mix2.gain.setValueAtTime(0.26, start);
    const mixOct = ctx.createGain();
    mixOct.gain.setValueAtTime(0.14, start);
    mixOct.gain.exponentialRampToValueAtTime(0.01, start + 0.9);

    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(Math.min(2400, freq * 3.8), start);
    toneFilter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.1), start + duration * 0.85);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.018);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.42, start + 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc1.connect(toneFilter);
    osc2.connect(mix2);
    mix2.connect(toneFilter);
    oscOct.connect(mixOct);
    mixOct.connect(toneFilter);
    toneFilter.connect(env);

    // Subtle felt hammer thump
    if (this.noiseBuffer) {
      const hammer = ctx.createBufferSource();
      hammer.buffer = this.noiseBuffer;
      const hFilter = ctx.createBiquadFilter();
      hFilter.type = 'bandpass';
      hFilter.frequency.setValueAtTime(420, start);
      hFilter.Q.value = 1.2;
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.0001, start);
      hGain.gain.linearRampToValueAtTime(gainLevel * 0.09, start + 0.006);
      hGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
      hammer.connect(hFilter);
      hFilter.connect(hGain);
      hGain.connect(env);
      hammer.start(start);
      hammer.stop(start + 0.06);
    }

    this.routeToBus(env, panValue, true);

    osc1.start(start);
    osc2.start(start);
    oscOct.start(start);
    osc1.stop(start + duration + 0.05);
    osc2.stop(start + duration + 0.05);
    oscOct.stop(start + duration + 0.05);
  }

  /** Silky orchestral concert harp / nylon guitar pluck */
  private playHarpPluck(
    freq: number,
    delayOffset: number,
    panValue: number,
    gainLevel: number
  ): void {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayOffset;
    const duration = 2.6;

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, start);

    const bell = ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(freq * 2, start);

    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.22, start);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3000, freq * 4.5), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.2), start + duration * 0.8);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.01);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.3, start + 0.42);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    body.connect(filter);
    bell.connect(bellGain);
    bellGain.connect(filter);
    filter.connect(env);

    this.routeToBus(env, panValue, true);

    body.start(start);
    bell.start(start);
    body.stop(start + duration + 0.05);
    bell.stop(start + duration + 0.05);
  }

  /** Warm, non-buzzy Arabian Oud dual-course pluck */
  private playWarmOudPluck(
    freq: number,
    delayOffset: number,
    panValue: number,
    gainLevel: number
  ): void {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayOffset;
    const duration = 2.35;

    const courseA = ctx.createOscillator();
    courseA.type = 'triangle';
    courseA.frequency.setValueAtTime(freq, start);
    courseA.detune.setValueAtTime(-4.2, start);

    const courseB = ctx.createOscillator();
    courseB.type = 'triangle';
    courseB.frequency.setValueAtTime(freq, start);
    courseB.detune.setValueAtTime(4.2, start);

    const over = ctx.createOscillator();
    over.type = 'sawtooth';
    over.frequency.setValueAtTime(freq, start);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, start);
    overGain.gain.exponentialRampToValueAtTime(0.005, start + 0.35);

    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.Q.value = 1.1;
    bodyFilter.frequency.setValueAtTime(1850, start);
    bodyFilter.frequency.exponentialRampToValueAtTime(360, start + duration * 0.85);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.011);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.28, start + 0.48);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    courseA.connect(bodyFilter);
    courseB.connect(bodyFilter);
    over.connect(overGain);
    overGain.connect(bodyFilter);
    bodyFilter.connect(env);

    this.routeToBus(env, panValue, true);

    courseA.start(start);
    courseB.start(start);
    over.start(start);
    courseA.stop(start + duration + 0.05);
    courseB.stop(start + duration + 0.05);
    over.stop(start + duration + 0.05);
  }

  /** Delicate Arabian Qanun zither shimmer */
  private playQanunPluck(
    freq: number,
    delayOffset: number,
    panValue: number,
    gainLevel: number
  ): void {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayOffset;
    const duration = 2.0;

    const strA = ctx.createOscillator();
    strA.type = 'triangle';
    strA.frequency.setValueAtTime(freq, start);
    strA.detune.setValueAtTime(-3, start);

    const strB = ctx.createOscillator();
    strB.type = 'sine';
    strB.frequency.setValueAtTime(freq * 2, start);
    strB.detune.setValueAtTime(3.2, start);

    const harmB = ctx.createGain();
    harmB.gain.setValueAtTime(0.28, start);
    harmB.gain.exponentialRampToValueAtTime(0.01, start + 0.8);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3100, start);
    filter.frequency.exponentialRampToValueAtTime(620, start + duration * 0.9);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.008);
    env.gain.exponentialRampToValueAtTime(gainLevel * 0.26, start + 0.36);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    strA.connect(filter);
    strB.connect(harmB);
    harmB.connect(filter);
    filter.connect(env);

    this.routeToBus(env, panValue, true);

    strA.start(start);
    strB.start(start);
    strA.stop(start + duration + 0.05);
    strB.stop(start + duration + 0.05);
  }

  /** Expressive breathy silver flute / Ney with natural delayed vibrato & air layer */
  private playFluteOrNeyNote(
    freq: number,
    delayOffset: number,
    panValue: number,
    gainLevel: number,
    duration = 3.1
  ): void {
    if (!this.ctx || !this.playing) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delayOffset;

    const flute = ctx.createOscillator();
    flute.type = 'sine';
    // Gentle expressive pitch scoop into the note like a live flutist
    flute.frequency.setValueAtTime(freq * 0.993, start);
    flute.frequency.exponentialRampToValueAtTime(freq, start + 0.22);

    // Delayed vibrato swells in gently after 0.35s
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.8, start);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(0.01, start);
    lfoDepth.gain.linearRampToValueAtTime(freq * 0.0055, start + 0.65);
    lfo.connect(lfoDepth);
    lfoDepth.connect(flute.frequency);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gainLevel, start + 0.42);
    env.gain.setValueAtTime(gainLevel * 0.82, start + duration - 0.95);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    flute.connect(env);

    // Subtle soft airy breath layer
    if (this.noiseBuffer) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      air.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.setValueAtTime(freq * 1.6, start);
      airFilter.Q.value = 3.2;
      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0001, start);
      airGain.gain.linearRampToValueAtTime(gainLevel * 0.09, start + 0.32);
      airGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(env);
      air.start(start);
      air.stop(start + duration + 0.04);
    }

    this.routeToBus(env, panValue, true);

    flute.start(start);
    lfo.start(start);
    flute.stop(start + duration + 0.05);
    lfo.stop(start + duration + 0.05);
  }

  private triggerPadChord(): void {
    if (!this.ctx || !this.padBus || !this.playing || this.mood === 'custom-track') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const progression = this.getActiveProgression();
    const barIdx = this.chordIndex % progression.length;
    const voicing = progression[barIdx];
    this.chordIndex += 1;

    const isEmirates = this.mood === 'emirates-sky';
    const isDubaiOud = this.mood === 'dubai-oud';
    const isArabic = this.mood === 'arabic-oud';
    const isEnglish = this.mood === 'english-acoustic';
    const isHorizon = this.mood === 'serene-pad';

    const duration = isEmirates ? 8.2 : isDubaiOud ? 7.4 : isEnglish ? 6.4 : isHorizon ? 7.8 : 7.0;
    const attack = isEmirates ? 2.2 : isEnglish ? 1.4 : 1.9;
    const release = isEmirates ? 3.0 : 2.5;

    // Warm double-bass / cello pedal root
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(voicing.rootSub, now);
    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 220;

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(isEmirates ? 0.12 : 0.105, now + attack * 0.8);
    subGain.gain.setValueAtTime(0.09, now + duration - release);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(this.padBus);
    subOsc.start(now);
    subOsc.stop(now + duration + 0.1);

    // Breathing silky orchestral string section (dual detuned pairs, never harsh)
    voicing.pad.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((idx - 2.5) * (isEmirates ? 4.6 : 3.6), now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const baseCutoff = isEmirates ? 460 : isDubaiOud || isArabic ? 390 : isEnglish ? 480 : 380;
      const peakCutoff = isEmirates ? baseCutoff + 420 : baseCutoff + 250;
      filter.frequency.setValueAtTime(baseCutoff, now);
      filter.frequency.linearRampToValueAtTime(peakCutoff, now + duration * 0.48);
      filter.frequency.linearRampToValueAtTime(baseCutoff, now + duration);

      const voiceGain = ctx.createGain();
      const peak = isEmirates
        ? idx === 0
          ? 0.085
          : 0.052
        : idx === 0
          ? 0.09
          : 0.055;

      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(peak, now + attack);
      voiceGain.gain.setValueAtTime(peak * 0.85, now + duration - release);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(voiceGain);
      voiceGain.connect(this.padBus!);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });

    // Emirates Airline Boarding Suite: flowing 6/8 orchestral harp wave across every bar
    if (isEmirates && voicing.harp) {
      const waveUp = voicing.harp;
      const stepSec = 0.52;
      // Gentle ascending & descending boarding harp pattern: 0-1-2-3-4-5-4-3-2-3-5
      const pattern = [0, 1, 2, 3, 4, 5, 4, 3, 1, 2, 4, 6];
      pattern.forEach((noteIdx, step) => {
        const freq = waveUp[noteIdx % waveUp.length];
        const pan = -0.34 + (noteIdx / Math.max(1, waveUp.length - 1)) * 0.68;
        const vel = step % 3 === 0 ? 0.038 : 0.025;
        this.playHarpPluck(freq, 0.12 + step * stepSec, pan, vel);
      });

      // Composed lyrical bar melody played alternating between felt piano & airy flute
      if (voicing.motifPattern) {
        const useFlute = barIdx % 2 === 1;
        voicing.motifPattern.forEach((mIdx, step) => {
          if (mIdx === null) return;
          const freq = voicing.melody[mIdx % voicing.melody.length];
          const at = 0.65 + step * 0.92;
          const pan = useFlute ? 0.18 : -0.18;
          if (useFlute && (step === 0 || step === 4)) {
            this.playFluteOrNeyNote(freq, at, pan, 0.044, 2.45);
          } else {
            this.playFeltPianoNote(freq, at, pan + (step - 2.5) * 0.06, 0.056);
          }
        });
      }

      // Delicate Arabian Qanun golden sparkle on featured bars
      if (voicing.qanunGrace) {
        voicing.qanunGrace.forEach((freq, i) => {
          this.playQanunPluck(freq, 4.95 + i * 0.11, -0.22 + i * 0.16, 0.022);
        });
      }
    }

    // Dubai Sunset Oud: subtle Qanun shimmer on alternate bars
    if (isDubaiOud && voicing.qanunGrace && barIdx % 2 === 0) {
      voicing.qanunGrace.forEach((freq, i) => {
        this.playQanunPluck(freq, 0.25 + i * 0.105, -0.3 + i * 0.15, 0.028);
      });
    }
  }

  private triggerMelodyPhrase(): void {
    if (!this.playing || this.mood === 'emirates-sky' || this.mood === 'custom-track') return;
    const progression = this.getActiveProgression();
    const currentVoicing =
      progression[(this.chordIndex - 1 + progression.length) % progression.length];
    const scale = currentVoicing.melody;

    const idxA = this.melodyStep % scale.length;
    const idxB = (this.melodyStep + 1) % scale.length;
    const idxC = (this.melodyStep + 3) % scale.length;
    this.melodyStep += 1;

    const panA = ((this.melodyStep % 5) - 2) * 0.18;
    const panB = -panA * 0.7;

    if (this.mood === 'dubai-oud') {
      this.playWarmOudPluck(scale[idxA], 0, panA, 0.058);
      this.playWarmOudPluck(scale[idxB], 0.28, panA * 0.35, 0.048);
      this.playQanunPluck(scale[idxC] * 2, 0.58, panB, 0.03);
      if (this.melodyStep % 2 === 0) {
        this.playFluteOrNeyNote(scale[idxC] * 2, 0.85, -panA * 0.4, 0.042, 3.2);
      }
    } else if (this.mood === 'mahi-welcome') {
      this.playFeltPianoNote(scale[idxA], 0, panA, 0.062);
      this.playHarpPluck(scale[idxB], 0.34, 0, 0.048);
      this.playFeltPianoNote(scale[idxC], 0.68, panB, 0.052);
    } else if (this.mood === 'english-acoustic') {
      this.playHarpPluck(scale[idxA], 0, panA, 0.056);
      this.playHarpPluck(scale[idxB], 0.28, panB * 0.5, 0.046);
      this.playFeltPianoNote(scale[idxC], 0.56, panB, 0.044);
    } else if (this.mood === 'arabic-oud') {
      this.playWarmOudPluck(scale[idxA], 0, panA, 0.062);
      this.playWarmOudPluck(scale[idxB], 0.2, panB * 0.5, 0.05);
      this.playWarmOudPluck(scale[(idxB + 1) % scale.length], 0.48, panB, 0.044);
      if (this.melodyStep % 2 === 0) {
        this.playFluteOrNeyNote(scale[idxC] * 2, 0.78, -panA * 0.4, 0.042, 3.1);
      }
    } else if (this.mood === 'serene-pad') {
      this.playFeltPianoNote(scale[idxA], 0, panA, 0.052);
      if (this.melodyStep % 2 === 0) {
        this.playHarpPluck(scale[idxC], 0.45, panB, 0.038);
      }
    } else {
      this.playFeltPianoNote(scale[idxA], 0, panA, 0.06);
      this.playVibraphoneChime(scale[idxC], 0.28, panB, 0.034);
    }
  }

  private scheduleLoops(): void {
    this.clearTimers();
    if (this.mood === 'custom-track') return;

    const chordInterval =
      this.mood === 'emirates-sky'
        ? 6400
        : this.mood === 'dubai-oud'
          ? 5600
          : this.mood === 'english-acoustic'
            ? 4800
            : this.mood === 'arabic-oud'
              ? 5400
              : this.mood === 'serene-pad'
                ? 5800
                : 5200;

    this.triggerPadChord();
    this.chordTimer = window.setInterval(() => {
      this.triggerPadChord();
    }, chordInterval);

    // 'emirates-sky' performs full composed bar-level harp + piano + flute motifs inside triggerPadChord()
    if (this.mood === 'emirates-sky') return;

    const scheduleNextNote = () => {
      if (!this.playing) return;
      const baseDelay =
        this.mood === 'english-acoustic'
          ? 1250
          : this.mood === 'arabic-oud' || this.mood === 'dubai-oud'
            ? 1520
            : this.mood === 'serene-pad'
              ? 2100
              : 1750;
      const jitter = Math.random() * 780;
      this.melodyTimer = window.setTimeout(() => {
        this.triggerMelodyPhrase();
        scheduleNextNote();
      }, baseDelay + jitter);
    };

    this.melodyTimer = window.setTimeout(() => {
      this.triggerMelodyPhrase();
      scheduleNextNote();
    }, 650);
  }

  private clearTimers(): void {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  public async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return false;
    }

    if (ctx.state !== 'running') {
      return false;
    }

    if (this.playing) return true;

    this.playing = true;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(this.getEffectiveGain(), now + 0.95);

    if (this.breezeGain) {
      this.breezeGain.gain.setTargetAtTime(0.018, now, 0.45);
    }

    if (this.mood === 'custom-track' && this.customAudioEl) {
      if (this.synthBus) {
        this.synthBus.gain.setTargetAtTime(0.0001, now, 0.15);
      }
      this.syncCustomAudioVolume();
      try {
        await this.customAudioEl.play();
      } catch {
        // Fallback to Emirates Boarding Suite if custom audio can't start
        this.mood = 'emirates-sky';
        if (this.synthBus) this.synthBus.gain.setTargetAtTime(1, now, 0.25);
        this.scheduleLoops();
      }
    } else {
      if (this.synthBus) {
        this.synthBus.gain.setTargetAtTime(1, now, 0.25);
      }
      this.scheduleLoops();
    }

    return true;
  }

  public pause(): void {
    this.playing = false;
    this.clearTimers();
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
      } catch {
        // Ignore
      }
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.28);
    }
  }

  public dispose(): void {
    this.pause();
    this.releaseCustomAudio();
    if (this.breezeSource) {
      try {
        this.breezeSource.stop();
      } catch {
        // Ignore already stopped
      }
      this.breezeSource = null;
    }
  }
}

export const ambientAudioEngine = new AmbientAudioEngine();
