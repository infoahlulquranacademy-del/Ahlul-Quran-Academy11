const MUTE_STORAGE_KEY = 'aqa_games_muted_v1';

let sharedAudioCtx: AudioContext | null = null;
let speechTimer: number | null = null;

export function getGameMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setGameMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
  if (muted) {
    stopGameAudio();
  }
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playGameTone(
  freq: number,
  durationMs = 110,
  type: OscillatorType = 'sine',
  volume = 0.08
): void {
  if (getGameMuted()) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(Math.max(0.005, volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.03, durationMs / 1000));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + Math.max(0.035, durationMs / 1000) + 0.01);
  } catch {
    // Web Audio unavailable
  }
}

function scheduleNote(
  ctx: AudioContext,
  freq: number,
  delaySec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.075
) {
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playSuccessChime(): void {
  if (getGameMuted()) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    scheduleNote(ctx, 523.25, 0, 0.13, 'triangle', 0.08);
    scheduleNote(ctx, 659.25, 0.07, 0.15, 'triangle', 0.085);
    scheduleNote(ctx, 783.99, 0.14, 0.22, 'sine', 0.09);
  } catch {
    // ignore
  }
}

export function playErrorTone(): void {
  if (getGameMuted()) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    scheduleNote(ctx, 290, 0, 0.12, 'triangle', 0.065);
    scheduleNote(ctx, 220, 0.09, 0.18, 'triangle', 0.06);
  } catch {
    // ignore
  }
}

export function playPopSound(): void {
  if (getGameMuted()) return;
  playGameTone(460, 65, 'sine', 0.065);
}

export function playCelebrateFanfare(): void {
  if (getGameMuted()) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    scheduleNote(ctx, 523.25, 0, 0.14, 'triangle', 0.08);
    scheduleNote(ctx, 659.25, 0.1, 0.14, 'triangle', 0.08);
    scheduleNote(ctx, 783.99, 0.2, 0.16, 'triangle', 0.085);
    scheduleNote(ctx, 1046.5, 0.31, 0.34, 'sine', 0.095);
  } catch {
    // ignore
  }
}

export function stopGameAudio(): void {
  if (speechTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(speechTimer);
    speechTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function speakArabicSound(
  arabicText: string,
  phoneticFallback: string,
  options?: { withCue?: boolean; rate?: number }
): void {
  if (getGameMuted()) return;
  if (options?.withCue !== false) {
    playGameTone(540, 85, 'sine', 0.055);
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  if (speechTimer !== null) {
    window.clearTimeout(speechTimer);
    speechTimer = null;
  }

  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore cancel errors
  }

  speechTimer = window.setTimeout(() => {
    speechTimer = null;
    if (getGameMuted()) return;
    try {
      const voices = window.speechSynthesis.getVoices();
      const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      const enVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.localService) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));

      const utter = new SpeechSynthesisUtterance(arVoice ? arabicText : phoneticFallback);
      if (arVoice) {
        utter.voice = arVoice;
        utter.lang = arVoice.lang;
        utter.rate = options?.rate ?? 0.84;
        utter.pitch = 1.04;
      } else {
        if (enVoice) utter.voice = enVoice;
        utter.lang = enVoice?.lang || 'en-US';
        utter.rate = options?.rate ?? 0.9;
        utter.pitch = 1.08;
      }
      utter.volume = 0.92;
      window.speechSynthesis.speak(utter);
    } catch {
      // fallback already sounded gentle cue
    }
  }, 45);
}
