const PRICE_DROP_CHIME_STORAGE_KEY = 'mahi_premium_cars_price_chime_v1';
export const PRICE_DROP_CHIME_EVENT = 'mahi-price-drop-chime-updated';

let sharedAudioCtx: AudioContext | null = null;
let lastChimeTimestamp = 0;

export function loadPriceDropAudioChimeEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(PRICE_DROP_CHIME_STORAGE_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

export function savePriceDropAudioChimeEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRICE_DROP_CHIME_STORAGE_KEY, enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent(PRICE_DROP_CHIME_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  dest: AudioNode,
  freqHz: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number
): void {
  const startTime = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const harmonicGain = ctx.createGain();
  const env = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqHz, startTime);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freqHz * 2, startTime);
  harmonicGain.gain.setValueAtTime(0.18, startTime);

  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
  env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(env);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(env);
  env.connect(dest);

  osc.start(startTime);
  harmonic.start(startTime);
  osc.stop(startTime + durationSec + 0.03);
  harmonic.stop(startTime + durationSec + 0.03);
}

function synthesizePriceDropChime(ctx: AudioContext): void {
  const nowMs = Date.now();
  if (nowMs - lastChimeTimestamp < 750) return;
  lastChimeTimestamp = nowMs;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(4200, ctx.currentTime);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.85, ctx.currentTime);

  filter.connect(master);
  master.connect(ctx.destination);

  // Ascending warm two-note executive bell chime (E5 -> B5 + gentle E6 shimmer)
  scheduleTone(ctx, filter, 659.25, 0, 0.42, 0.085);
  scheduleTone(ctx, filter, 987.77, 0.11, 0.56, 0.095);
  scheduleTone(ctx, filter, 1318.51, 0.12, 0.48, 0.032);
}

/**
 * Plays a gentle two-tone luxury chime when newly reduced vehicle prices
 * are detected or when the user enables/previews the chime toggle.
 */
export function playPriceDropChime(options?: { force?: boolean }): boolean {
  if (typeof window === 'undefined') return false;
  if (!options?.force && !loadPriceDropAudioChimeEnabled()) {
    return false;
  }

  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'running') {
      synthesizePriceDropChime(ctx);
      return true;
    }

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (ctx.state === 'running') {
            synthesizePriceDropChime(ctx);
          }
        })
        .catch(() => {
          // Ignore autoplay-policy blocks before a user gesture
        });
      return Boolean(options?.force);
    }
  } catch {
    return false;
  }

  return false;
}
