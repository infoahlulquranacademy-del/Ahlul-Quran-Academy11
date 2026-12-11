import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Grid3X3,
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import {
  playCelebrateFanfare,
  playErrorTone,
  playPopSound,
  playSuccessChime,
  speakArabicSound,
  stopGameAudio,
} from '../../lib/gameAudio.ts';

export interface QuranEraGameResult {
  gameName: string;
  category: string;
  levelLabel: string;
  score: number;
  totalItems: number;
  correctItems: number;
  percentage: number;
  durationSec: number;
  achievement: string;
}

function shuffleArr<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ============================================================================
 * 1. SOUND PAD (QuranEra Level 1 — Interactive Fatha Sound Pad)
 * ============================================================================ */
interface SoundPadItem {
  id: string;
  arabic: string;
  baseChar: string;
  phonetic: string;
  padGradient: string;
}

const SOUND_PADS: SoundPadItem[] = [
  { id: 'ba', arabic: 'بَ', baseChar: 'ب', phonetic: 'Ba', padGradient: 'from-[#1e40af] to-[#2563eb]' },
  { id: 'ta', arabic: 'تَ', baseChar: 'ت', phonetic: 'Ta', padGradient: 'from-[#0b1b3d] to-[#16306a]' },
  { id: 'tha', arabic: 'ثَ', baseChar: 'ث', phonetic: 'Tha', padGradient: 'from-[#0284c7] to-[#0369a1]' },
  { id: 'ja', arabic: 'جَ', baseChar: 'ج', phonetic: 'Ja', padGradient: 'from-[#d97706] to-[#b45309]' },
  { id: 'ha', arabic: 'حَ', baseChar: 'ح', phonetic: 'Ha', padGradient: 'from-[#1d4ed8] to-[#1e3a8a]' },
  { id: 'kha', arabic: 'خَ', baseChar: 'خ', phonetic: 'Kha', padGradient: 'from-[#4338ca] to-[#312e81]' },
  { id: 'da', arabic: 'دَ', baseChar: 'د', phonetic: 'Da', padGradient: 'from-[#0f766e] to-[#115e59]' },
  { id: 'ra', arabic: 'رَ', baseChar: 'ر', phonetic: 'Ra', padGradient: 'from-[#be8d23] to-[#9a6b00]' },
];

export const SoundPadGame: React.FC<{
  studentName: string;
  playTone: (freq: number, durationMs?: number, type?: OscillatorType) => void;
  onComplete: (result: QuranEraGameResult) => void;
  onBackToLobby: () => void;
}> = ({ studentName, playTone, onComplete, onBackToLobby }) => {
  const [freeExplore, setFreeExplore] = useState(false);
  const [rounds, setRounds] = useState<SoundPadItem[]>(() => shuffleArr(SOUND_PADS));
  const [roundIdx, setRoundIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [paused, setPaused] = useState(false);
  const startedAtRef = useRef(Date.now());
  const savedRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const currentTarget = rounds[roundIdx];

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      stopGameAudio();
    };
  }, []);

  const triggerPromptVoice = useCallback(
    (item?: SoundPadItem) => {
      if (!item || paused) return;
      speakArabicSound(item.arabic, item.phonetic);
    },
    [paused]
  );

  useEffect(() => {
    if (!freeExplore && !done && !paused && currentTarget) {
      triggerPromptVoice(currentTarget);
    }
  }, [freeExplore, done, paused, currentTarget, triggerPromptVoice]);

  const restartGame = () => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    const next = shuffleArr(SOUND_PADS);
    setRounds(next);
    setRoundIdx(0);
    setCorrect(0);
    setStreak(0);
    setPickedId(null);
    setPulseId(null);
    setDone(false);
    setPaused(false);
    startedAtRef.current = Date.now();
    savedRef.current = false;
  };

  const handlePadTap = (pad: SoundPadItem) => {
    if (paused) return;
    setPulseId(pad.id);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPulseId(null), 260);

    playTone(480 + SOUND_PADS.indexOf(pad) * 45, 110);
    speakArabicSound(pad.arabic, pad.phonetic, { withCue: false });

    if (freeExplore || done || !currentTarget || pickedId) return;

    setPickedId(pad.id);
    const isCorrect = pad.id === currentTarget.id;
    const nextCorrect = isCorrect ? correct + 1 : correct;
    if (isCorrect) {
      setCorrect(nextCorrect);
      setStreak((s) => s + 1);
      playSuccessChime();
    } else {
      setStreak(0);
      playErrorTone();
    }

    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = window.setTimeout(() => {
      if (roundIdx + 1 >= rounds.length) {
        setDone(true);
        playCelebrateFanfare();
        if (!savedRef.current) {
          savedRef.current = true;
          const pct = Math.round((nextCorrect / rounds.length) * 100);
          onComplete({
            gameName: 'Sound Pad (Fatha Studio)',
            category: 'QuranEra Phonics',
            levelLabel: '8 Vowel Pads',
            score: nextCorrect * 15,
            totalItems: rounds.length,
            correctItems: nextCorrect,
            percentage: pct,
            durationSec: Math.max(5, Math.round((Date.now() - startedAtRef.current) / 1000)),
            achievement: pct >= 85 ? 'Sound Pad Maestro' : 'Fatha Pad Complete',
          });
        }
      } else {
        setRoundIdx((i) => i + 1);
        setPickedId(null);
      }
    }, 780);
  };

  return (
    <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] pb-4">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
            Interactive Phonics Studio
          </div>
          <h2 className="font-kids text-3xl font-bold text-[#0b1b3d]">Arabic Fatha Sound Pad</h2>
          <p className="text-xs text-[#475569]">
            Listen to the vowel sound and tap the matching illuminated Arabic pad
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFreeExplore((f) => !f)}
            className={`min-h-[44px] cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              freeExplore
                ? 'border-[#d4a437] bg-[#fef9c3] text-[#0b1b3d]'
                : 'border-[#cbd5e1] bg-white text-[#0b1b3d] hover:border-[#1e40af]'
            }`}
          >
            {freeExplore ? 'Switch to Challenge' : 'Free Play Mode'}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            {paused ? <Play className="h-3.5 w-3.5 text-[#1e40af]" /> : <Pause className="h-3.5 w-3.5 text-[#1e40af]" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={restartGame}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#1e40af]" />
            Reset
          </button>
        </div>
      </div>

      {done ? (
        <div className="py-10 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#dbeafe] text-[#1e40af]">
            <Award className="h-8 w-8" />
          </div>
          <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">
            MashaAllah! Saved for {studentName}!
          </h3>
          <p className="mt-2 text-base text-[#475569] tabular-nums">
            Matched <strong>{correct}</strong> of <strong>{rounds.length}</strong> Fatha pads ({Math.round((correct / rounds.length) * 100)}%)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={restartGame}
              className="font-kids inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white shadow-md"
            >
              <RotateCcw className="h-4 w-4 text-[#fde047]" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="min-h-[44px] cursor-pointer rounded-2xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d]"
            >
              Games Lobby
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5">
          {!freeExplore && currentTarget && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#bfdbfe] bg-gradient-to-r from-[#07132e] via-[#0b1b3d] to-[#16306a] px-5 py-4 text-white shadow-lg">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#fde047] tabular-nums">
                  Round {roundIdx + 1} / {rounds.length} · Streak {streak}
                </div>
                <div className="font-kids mt-1 text-xl font-bold sm:text-2xl">
                  Find Sound: <span className="text-[#fde047]">“{currentTarget.phonetic}”</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-extrabold tabular-nums">
                  Score: {correct}
                </span>
                <button
                  type="button"
                  onClick={() => triggerPromptVoice(currentTarget)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-gold-gradient px-4 py-2 text-xs font-extrabold text-[#0b1b3d] shadow-md hover:brightness-105"
                >
                  <Volume2 className="h-4 w-4" />
                  Listen Again
                </button>
              </div>
            </div>
          )}

          {paused ? (
            <div className="rounded-3xl border-2 border-dashed border-[#bfdbfe] bg-[#eff6ff] py-14 text-center">
              <p className="font-kids text-2xl font-bold text-[#0b1b3d]">Sound Pad Paused</p>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="font-kids mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white"
              >
                <Play className="h-4 w-4 text-[#fde047]" />
                Resume Game
              </button>
            </div>
          ) : (
            <div dir="rtl" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {SOUND_PADS.map((pad) => {
                const isPicked = pickedId === pad.id;
                const isRight = !freeExplore && currentTarget?.id === pad.id;
                const isPulsing = pulseId === pad.id;
                let ringCls = '';
                if (!freeExplore && pickedId) {
                  if (isRight) ringCls = 'ring-4 ring-[#4ade80] scale-[1.03]';
                  else if (isPicked) ringCls = 'ring-4 ring-[#f87171] opacity-80';
                } else if (isPulsing) {
                  ringCls = 'ring-4 ring-[#fde047] scale-[1.04] brightness-110';
                }
                return (
                  <button
                    key={pad.id}
                    type="button"
                    onClick={() => handlePadTap(pad)}
                    className={`group flex min-h-[128px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-white/40 bg-gradient-to-br ${pad.padGradient} p-4 text-white shadow-[0_10px_0_rgba(7,19,46,0.28)] transition duration-150 hover:-translate-y-1 active:translate-y-0.5 ${ringCls}`}
                  >
                    <span className="font-arabic text-5xl font-bold leading-none">{pad.arabic}</span>
                    <span className="mt-2 text-xs font-extrabold tracking-widest text-[#fde047] uppercase">
                      {pad.phonetic}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. CATCH THE CRAB (Coastal Arcade Letter Recognition)
 * ============================================================================ */
interface CrabTarget {
  char: string;
  name: string;
}

const CRAB_LETTERS: CrabTarget[] = [
  { char: 'ب', name: 'Baa' },
  { char: 'ج', name: 'Jeem' },
  { char: 'د', name: 'Daal' },
  { char: 'س', name: 'Seen' },
  { char: 'ش', name: 'Sheen' },
  { char: 'ص', name: 'Saad' },
  { char: 'ط', name: 'Taa' },
  { char: 'ع', name: 'Ayn' },
  { char: 'ف', name: 'Faa' },
  { char: 'ق', name: 'Qaaf' },
  { char: 'ك', name: 'Kaaf' },
  { char: 'ل', name: 'Laam' },
  { char: 'م', name: 'Meem' },
  { char: 'ن', name: 'Noon' },
];

interface ActiveCrab {
  id: string;
  lane: number;
  letter: CrabTarget;
  xPercent: number;
  speed: number;
}

function CoastalCrabSvg() {
  return (
    <svg viewBox="0 0 64 36" className="h-6 w-10 shrink-0 drop-shadow-xs" aria-hidden="true">
      {/* Claws */}
      <path d="M12 15 C6 9, 6 4, 14 5 C15 8, 13 12, 16 14" fill="#dc2626" />
      <path d="M52 15 C58 9, 58 4, 50 5 C49 8, 51 12, 48 14" fill="#dc2626" />
      {/* Legs */}
      <path d="M14 23 L6 28 M16 26 L9 32 M50 23 L58 28 M48 26 L55 32" stroke="#b91c1c" strokeWidth="3" strokeLinecap="round" />
      {/* Shell */}
      <ellipse cx="32" cy="22" rx="19" ry="11" fill="#ef4444" stroke="#fbbf24" strokeWidth="2" />
      {/* Eyes */}
      <circle cx="24" cy="11" r="3.5" fill="#ffffff" />
      <circle cx="40" cy="11" r="3.5" fill="#ffffff" />
      <circle cx="24" cy="11" r="1.7" fill="#0b1b3d" />
      <circle cx="40" cy="11" r="1.7" fill="#0b1b3d" />
      {/* Smile */}
      <path d="M26 24 Q32 28 38 24" fill="none" stroke="#fef3c7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export const CatchTheCrabGame: React.FC<{
  studentName: string;
  playTone: (freq: number, durationMs?: number, type?: OscillatorType) => void;
  onComplete: (result: QuranEraGameResult) => void;
  onBackToLobby: () => void;
}> = ({ studentName, onComplete, onBackToLobby }) => {
  const TOTAL_ROUNDS = 8;
  const [deck, setDeck] = useState<CrabTarget[]>(() => shuffleArr(CRAB_LETTERS).slice(0, TOTAL_ROUNDS));
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [crabs, setCrabs] = useState<ActiveCrab[]>([]);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef(Date.now());
  const savedRef = useRef(false);
  const roundBusyRef = useRef(false);
  const waveTimerRef = useRef<number | null>(null);

  const target = deck[roundIdx];

  useEffect(() => {
    return () => {
      if (waveTimerRef.current) window.clearTimeout(waveTimerRef.current);
      stopGameAudio();
    };
  }, []);

  const spawnWave = useCallback((roundTarget: CrabTarget, roundNumber: number) => {
    if (waveTimerRef.current) window.clearTimeout(waveTimerRef.current);
    roundBusyRef.current = false;
    setFeedback(null);
    const distractors = shuffleArr(CRAB_LETTERS.filter((l) => l.char !== roundTarget.char)).slice(0, 2);
    const choices = shuffleArr([roundTarget, ...distractors]);
    const baseSpeed = 8.5 + roundNumber * 1.1;
    const nextCrabs: ActiveCrab[] = choices.map((letter, idx) => ({
      id: `${roundNumber}-${letter.char}-${idx}`,
      lane: idx,
      letter,
      xPercent: 86 + idx * 3,
      speed: baseSpeed + (idx % 2) * 1.5,
    }));
    setCrabs(nextCrabs);
    speakArabicSound(roundTarget.char, roundTarget.name);
  }, []);

  useEffect(() => {
    if (!done && target) {
      spawnWave(target, roundIdx);
    }
  }, [done, target, roundIdx, spawnWave]);

  // Pure motion tick: updates crab coordinates only (no side-effects inside state updater!)
  useEffect(() => {
    if (paused || done) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.06, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;

      setCrabs((prev) => {
        if (roundBusyRef.current || prev.length === 0) return prev;
        return prev.map((c) => ({
          ...c,
          xPercent: Math.max(2, c.xPercent - c.speed * dt),
        }));
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, done, roundIdx]);

  // Detect escaped target crab cleanly in effect (StrictMode-safe)
  useEffect(() => {
    if (paused || done || roundBusyRef.current || !target || crabs.length === 0) return;
    const targetCrab = crabs.find((c) => c.letter.char === target.char);
    if (!targetCrab || targetCrab.xPercent > 4.5) return;

    roundBusyRef.current = true;
    setFeedback(`The ${target.name} crab slipped past! Next wave coming…`);
    playErrorTone();
    if (waveTimerRef.current) window.clearTimeout(waveTimerRef.current);
    waveTimerRef.current = window.setTimeout(() => {
      if (roundIdx + 1 >= TOTAL_ROUNDS) {
        setDone(true);
      } else {
        setRoundIdx((i) => i + 1);
      }
    }, 850);
  }, [crabs, paused, done, target, roundIdx]);

  useEffect(() => {
    if (done && !savedRef.current) {
      savedRef.current = true;
      playCelebrateFanfare();
      const pct = Math.round((score / TOTAL_ROUNDS) * 100);
      onComplete({
        gameName: 'Catch the Crab (Arabic Coast)',
        category: 'QuranEra Action',
        levelLabel: `${TOTAL_ROUNDS} Coastal Waves`,
        score: score * 20,
        totalItems: TOTAL_ROUNDS,
        correctItems: score,
        percentage: pct,
        durationSec: Math.max(8, Math.round((Date.now() - startedAtRef.current) / 1000)),
        achievement: pct >= 75 ? 'Tide Catcher Champion' : 'Coastal Wave Complete',
      });
    }
  }, [done, score, onComplete]);

  const handleCrabTap = (crab: ActiveCrab) => {
    if (paused || done || roundBusyRef.current || !target) return;
    roundBusyRef.current = true;

    const isRight = crab.letter.char === target.char;
    if (isRight) {
      setScore((s) => s + 1);
      setFeedback(`MashaAllah! Caught ${crab.letter.name}!`);
      playSuccessChime();
    } else {
      setFeedback(`Oops! That was ${crab.letter.name}. Target was ${target.name}.`);
      playErrorTone();
    }

    if (waveTimerRef.current) window.clearTimeout(waveTimerRef.current);
    waveTimerRef.current = window.setTimeout(() => {
      if (roundIdx + 1 >= TOTAL_ROUNDS) {
        setDone(true);
      } else {
        setRoundIdx((i) => i + 1);
      }
    }, 800);
  };

  const restartGame = () => {
    if (waveTimerRef.current) window.clearTimeout(waveTimerRef.current);
    roundBusyRef.current = false;
    setDeck(shuffleArr(CRAB_LETTERS).slice(0, TOTAL_ROUNDS));
    setRoundIdx(0);
    setScore(0);
    setPaused(false);
    setDone(false);
    setFeedback(null);
    startedAtRef.current = Date.now();
    savedRef.current = false;
  };

  return (
    <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] pb-4">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
            Coastal Arcade Recognition
          </div>
          <h2 className="font-kids text-3xl font-bold text-[#0b1b3d]">Catch the Crab</h2>
          <p className="text-xs text-[#475569]">
            Tap the crab carrying the requested Arabic letter before it reaches the sandy shore
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            {paused ? <Play className="h-3.5 w-3.5 text-[#1e40af]" /> : <Pause className="h-3.5 w-3.5 text-[#1e40af]" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={restartGame}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#1e40af]" />
            Reset
          </button>
        </div>
      </div>

      {done ? (
        <div className="py-10 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#dbeafe] text-[#1e40af]">
            <Waves className="h-8 w-8" />
          </div>
          <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">
            MashaAllah! Saved for {studentName}!
          </h3>
          <p className="mt-2 text-base text-[#475569] tabular-nums">
            Caught <strong>{score}</strong> of <strong>{TOTAL_ROUNDS}</strong> crabs ({Math.round((score / TOTAL_ROUNDS) * 100)}%)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={restartGame}
              className="font-kids inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white shadow-md"
            >
              <RotateCcw className="h-4 w-4 text-[#fde047]" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="min-h-[44px] cursor-pointer rounded-2xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d]"
            >
              Games Lobby
            </button>
          </div>
        </div>
      ) : target ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#07132e] to-[#1e40af] px-5 py-3.5 text-white shadow-md">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#fde047] tabular-nums">
                Wave {roundIdx + 1} of {TOTAL_ROUNDS} · Caught {score}
              </div>
              <div className="font-kids text-xl font-bold sm:text-2xl">
                Catch Letter: <span className="text-[#fde047]">{target.name}</span>{' '}
                <span dir="rtl" className="font-arabic ms-1 text-2xl text-white">({target.char})</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => speakArabicSound(target.char, target.name)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-gold-gradient px-4 py-2 text-xs font-extrabold text-[#0b1b3d]"
            >
              <Volume2 className="h-4 w-4" />
              Say Letter
            </button>
          </div>

          <div className="relative overflow-hidden rounded-3xl border-2 border-[#93c5fd] bg-gradient-to-b from-[#0ea5e9] via-[#38bdf8] to-[#fde68a] p-4 shadow-inner">
            {/* Sandy shoreline */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-11 border-r-2 border-dashed border-[#b45309]/40 bg-[#fef3c7]/85" />

            <div className="relative space-y-3">
              {[0, 1, 2].map((laneIdx) => {
                const crab = crabs.find((c) => c.lane === laneIdx);
                return (
                  <div
                    key={laneIdx}
                    className="relative h-26 w-full rounded-2xl border border-white/35 bg-white/15 backdrop-blur-[1px]"
                  >
                    {crab && !paused && (
                      <button
                        type="button"
                        onClick={() => handleCrabTap(crab)}
                        style={{ left: `${Math.max(4, Math.min(86, crab.xPercent))}%` }}
                        className="absolute top-1/2 flex min-h-[82px] min-w-[92px] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-[#fbbf24] bg-white/95 px-2.5 py-1.5 text-[#0b1b3d] shadow-[0_8px_16px_rgba(11,27,61,0.28)] transition-transform hover:scale-105 active:scale-95"
                        aria-label={`Catch crab ${crab.letter.name}`}
                      >
                        <CoastalCrabSvg />
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span dir="rtl" className="font-arabic text-2xl font-bold leading-none text-[#0b1b3d]">
                            {crab.letter.char}
                          </span>
                          <span className="text-[10px] font-extrabold text-[#b45309]">
                            {crab.letter.name}
                          </span>
                        </div>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {paused && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#07132e]/75 text-white backdrop-blur-xs">
                <p className="font-kids text-2xl font-bold">Game Paused</p>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="font-kids mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-gold-gradient px-6 py-2.5 text-sm font-bold text-[#0b1b3d]"
                >
                  <Play className="h-4 w-4" />
                  Resume
                </button>
              </div>
            )}
          </div>

          {feedback && (
            <div className="rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-2.5 text-center text-sm font-bold text-[#0b1b3d]">
              {feedback}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};

/* ============================================================================
 * 3. UNLOCK THE GATE — LETTER JOINER (QuranEra Level 2)
 * ============================================================================ */
interface GateChallenge {
  word: string;
  meaning: string;
  transliteration: string;
  parts: [string, string, string];
  missingIndex: 0 | 1 | 2;
  correctForm: string;
  options: string[];
}

const GATE_CHALLENGES: GateChallenge[] = [
  {
    word: 'كَتَبَ',
    meaning: 'He wrote',
    transliteration: 'Kataba',
    parts: ['كَـ', 'ـتَـ', 'ـبَ'],
    missingIndex: 1,
    correctForm: 'ـتَـ',
    options: ['ـتَـ', 'ـثَـ', 'ـنَـ', 'ـيَـ'],
  },
  {
    word: 'سَجَدَ',
    meaning: 'He prostrated',
    transliteration: 'Sajada',
    parts: ['سَـ', 'ـجَـ', 'ـدَ'],
    missingIndex: 0,
    correctForm: 'سَـ',
    options: ['سَـ', 'شَـ', 'صَـ', 'ضَـ'],
  },
  {
    word: 'عَلِمَ',
    meaning: 'He knew',
    transliteration: '‘Alima',
    parts: ['عَـ', 'ـلِـ', 'ـمَ'],
    missingIndex: 2,
    correctForm: 'ـمَ',
    options: ['ـمَ', 'ـنَ', 'ـلَ', 'ـهَ'],
  },
  {
    word: 'حَمِدَ',
    meaning: 'He praised',
    transliteration: 'Hamida',
    parts: ['حَـ', 'ـمِـ', 'ـدَ'],
    missingIndex: 1,
    correctForm: 'ـمِـ',
    options: ['ـمِـ', 'ـعِـ', 'ـفِـ', 'ـقِـ'],
  },
  {
    word: 'نَصَرَ',
    meaning: 'He helped',
    transliteration: 'Nasara',
    parts: ['نَـ', 'ـصَـ', 'ـرَ'],
    missingIndex: 0,
    correctForm: 'نَـ',
    options: ['نَـ', 'بَـ', 'تَـ', 'ثَـ'],
  },
  {
    word: 'قَرَأَ',
    meaning: 'He read / recited',
    transliteration: 'Qara’a',
    parts: ['قَـ', 'ـرَ', 'أَ'],
    missingIndex: 2,
    correctForm: 'أَ',
    options: ['أَ', 'لَ', 'وَ', 'يَ'],
  },
];

export const UnlockTheGateGame: React.FC<{
  studentName: string;
  playTone: (freq: number, durationMs?: number, type?: OscillatorType) => void;
  onComplete: (result: QuranEraGameResult) => void;
  onBackToLobby: () => void;
}> = ({ studentName, onComplete, onBackToLobby }) => {
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef(Date.now());
  const savedRef = useRef(false);
  const nextTimerRef = useRef<number | null>(null);

  const gate = GATE_CHALLENGES[idx];
  const shuffledOptions = useMemo(() => (gate ? shuffleArr(gate.options) : []), [gate]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
      stopGameAudio();
    };
  }, []);

  const pickOption = (opt: string) => {
    if (!gate || picked || done || paused) return;
    setPicked(opt);
    const isRight = opt === gate.correctForm;
    const nextCorrect = isRight ? correct + 1 : correct;
    if (isRight) {
      setCorrect(nextCorrect);
      playSuccessChime();
      speakArabicSound(gate.word, gate.transliteration, { withCue: false });
    } else {
      playErrorTone();
    }

    if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    nextTimerRef.current = window.setTimeout(() => {
      if (idx + 1 >= GATE_CHALLENGES.length) {
        setDone(true);
        playCelebrateFanfare();
        if (!savedRef.current) {
          savedRef.current = true;
          const pct = Math.round((nextCorrect / GATE_CHALLENGES.length) * 100);
          onComplete({
            gameName: 'Unlock the Gate · Letter Joiner',
            category: 'QuranEra Word Joining',
            levelLabel: '6 Palace Gates',
            score: nextCorrect * 25,
            totalItems: GATE_CHALLENGES.length,
            correctItems: nextCorrect,
            percentage: pct,
            durationSec: Math.max(8, Math.round((Date.now() - startedAtRef.current) / 1000)),
            achievement: pct === 100 ? 'Palace Gate Keymaster' : 'Letter Joiner Complete',
          });
        }
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 900);
  };

  const restartGame = () => {
    if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    setIdx(0);
    setCorrect(0);
    setPicked(null);
    setPaused(false);
    setDone(false);
    startedAtRef.current = Date.now();
    savedRef.current = false;
  };

  return (
    <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] pb-4">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#b45309]">
            Joined Letter Forms Adventure
          </div>
          <h2 className="font-kids text-3xl font-bold text-[#0b1b3d]">
            Unlock the Gate — Letter Joiner
          </h2>
          <p className="text-xs text-[#475569]">
            Choose the correct initial, medial, or final joined Arabic letter to unlock each golden palace gate
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            {paused ? <Play className="h-3.5 w-3.5 text-[#1e40af]" /> : <Pause className="h-3.5 w-3.5 text-[#1e40af]" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={restartGame}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#1e40af]" />
            Reset Gates
          </button>
        </div>
      </div>

      {done ? (
        <div className="py-10 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#fef3c7] text-[#b45309]">
            <KeyRound className="h-8 w-8" />
          </div>
          <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">
            MashaAllah! All Gates Unlocked for {studentName}!
          </h3>
          <p className="mt-2 text-base text-[#475569] tabular-nums">
            Unlocked <strong>{correct}</strong> of <strong>{GATE_CHALLENGES.length}</strong> gates ({Math.round((correct / GATE_CHALLENGES.length) * 100)}%)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={restartGame}
              className="font-kids inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white shadow-md"
            >
              <RotateCcw className="h-4 w-4 text-[#fde047]" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="min-h-[44px] cursor-pointer rounded-2xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d]"
            >
              Games Lobby
            </button>
          </div>
        </div>
      ) : paused ? (
        <div className="mt-6 rounded-3xl border-2 border-dashed border-[#bfdbfe] bg-[#eff6ff] py-14 text-center">
          <p className="font-kids text-2xl font-bold text-[#0b1b3d]">Palace Gates Paused</p>
          <button
            type="button"
            onClick={() => setPaused(false)}
            className="font-kids mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white"
          >
            <Play className="h-4 w-4 text-[#fde047]" />
            Resume Challenge
          </button>
        </div>
      ) : gate ? (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1e40af] tabular-nums">
            <span>Gate {idx + 1} of {GATE_CHALLENGES.length}</span>
            <span>Unlocked: {correct}</span>
          </div>

          <div className="rounded-3xl border-2 border-[#d4a437]/45 bg-gradient-to-br from-[#07132e] via-[#0b1b3d] to-[#16306a] p-6 text-center text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#fde047]">
                <KeyRound className="h-4 w-4" />
                Complete Word Meaning: “{gate.meaning}” ({gate.transliteration})
              </div>
              <button
                type="button"
                onClick={() => speakArabicSound(gate.word, gate.transliteration)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#fde047]" />
                Hear Word
              </button>
            </div>

            <div dir="rtl" className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {gate.parts.map((part, pIdx) => {
                const isMissing = pIdx === gate.missingIndex;
                return (
                  <div
                    key={pIdx}
                    className={`grid h-22 min-w-[84px] place-items-center rounded-2xl border-2 px-4 font-arabic text-4xl font-bold ${
                      isMissing
                        ? picked === gate.correctForm
                          ? 'border-[#4ade80] bg-[#166534] text-white'
                          : 'border-dashed border-[#fde047] bg-[#fde047]/15 text-[#fde047]'
                        : 'border-white/25 bg-white/10 text-white'
                    }`}
                  >
                    {isMissing ? (picked === gate.correctForm ? gate.correctForm : '؟') : part}
                  </div>
                );
              })}
            </div>
          </div>

          <div dir="rtl" className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {shuffledOptions.map((opt) => {
              const isPicked = picked === opt;
              const isRight = opt === gate.correctForm;
              let cls =
                'border-[#bfdbfe] bg-white text-[#0b1b3d] hover:border-[#1e40af] hover:bg-[#eff6ff]';
              if (picked) {
                if (isRight) cls = 'border-[#16a34a] bg-[#dcfce7] text-[#14532d]';
                else if (isPicked) cls = 'border-[#dc2626] bg-[#fee2e2] text-[#7f1d1d]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => pickOption(opt)}
                  className={`font-arabic flex min-h-[88px] cursor-pointer items-center justify-center rounded-2xl border-2 text-4xl font-bold shadow-[0_6px_0_rgba(11,27,61,0.12)] transition ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/* ============================================================================
 * 4. ARABIC ALPHABET 3D SLIDING PUZZLE (3x3 Solvable Puzzle)
 * ============================================================================ */
const PUZZLE_TILES = ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د'] as const;

function createSolvableBoard(): number[] {
  const board = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  let emptyIdx = 8;
  let prevIdx = -1;
  for (let step = 0; step < 64; step++) {
    const row = Math.floor(emptyIdx / 3);
    const col = emptyIdx % 3;
    const neighbors: number[] = [];
    if (row > 0) neighbors.push(emptyIdx - 3);
    if (row < 2) neighbors.push(emptyIdx + 3);
    if (col > 0) neighbors.push(emptyIdx - 1);
    if (col < 2) neighbors.push(emptyIdx + 1);
    const valid = neighbors.filter((n) => n !== prevIdx);
    const pick = valid[Math.floor(Math.random() * valid.length)];
    [board[emptyIdx], board[pick]] = [board[pick], board[emptyIdx]];
    prevIdx = emptyIdx;
    emptyIdx = pick;
  }
  const alreadySolved = board.every((val, i) => (i === 8 ? val === 0 : val === i + 1));
  return alreadySolved ? [1, 2, 3, 4, 5, 6, 7, 0, 8] : board;
}

function isBoardSolved(board: number[]): boolean {
  return board.every((val, i) => (i === 8 ? val === 0 : val === i + 1));
}

export const ArabicSlidingPuzzleGame: React.FC<{
  studentName: string;
  playTone: (freq: number, durationMs?: number, type?: OscillatorType) => void;
  onComplete: (result: QuranEraGameResult) => void;
  onBackToLobby: () => void;
}> = ({ studentName, onComplete, onBackToLobby }) => {
  const [board, setBoard] = useState<number[]>(() => createSolvableBoard());
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [solved, setSolved] = useState(false);
  const savedRef = useRef(false);

  useEffect(() => {
    if (paused || solved) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [paused, solved]);

  const moveTileIndex = useCallback(
    (idx: number) => {
      if (paused || solved || idx < 0 || idx > 8 || board[idx] === 0) return;
      const emptyIdx = board.indexOf(0);
      const r1 = Math.floor(idx / 3);
      const c1 = idx % 3;
      const r2 = Math.floor(emptyIdx / 3);
      const c2 = emptyIdx % 3;
      const isAdjacent = Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
      if (!isAdjacent) {
        playErrorTone();
        return;
      }

      const next = [...board];
      [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
      const nextMoves = moves + 1;
      setBoard(next);
      setMoves(nextMoves);
      playPopSound();

      if (isBoardSolved(next)) {
        setSolved(true);
        playCelebrateFanfare();
        if (!savedRef.current) {
          savedRef.current = true;
          const pct = Math.max(60, 100 - Math.max(0, nextMoves - 18) * 1);
          onComplete({
            gameName: 'Arabic Alphabet 3D Sliding Puzzle',
            category: 'Brain Puzzle',
            levelLabel: '3×3 Grid (أ – د)',
            score: pct,
            totalItems: 8,
            correctItems: 8,
            percentage: pct,
            durationSec: Math.max(3, elapsedSec),
            achievement: `Solved in ${nextMoves} moves`,
          });
        }
      }
    },
    [board, elapsedSec, moves, onComplete, paused, solved]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused || solved) return;
      const emptyIdx = board.indexOf(0);
      const row = Math.floor(emptyIdx / 3);
      const col = emptyIdx % 3;
      if (e.key === 'ArrowUp' && row < 2) {
        e.preventDefault();
        moveTileIndex(emptyIdx + 3);
      } else if (e.key === 'ArrowDown' && row > 0) {
        e.preventDefault();
        moveTileIndex(emptyIdx - 3);
      } else if (e.key === 'ArrowLeft' && col < 2) {
        e.preventDefault();
        moveTileIndex(emptyIdx + 1);
      } else if (e.key === 'ArrowRight' && col > 0) {
        e.preventDefault();
        moveTileIndex(emptyIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [board, moveTileIndex, paused, solved]);

  const resetPuzzle = () => {
    setBoard(createSolvableBoard());
    setMoves(0);
    setElapsedSec(0);
    setPaused(false);
    setSolved(false);
    savedRef.current = false;
  };

  return (
    <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] pb-4">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
            Brain Logic · Arabic Tile Puzzle
          </div>
          <h2 className="font-kids text-3xl font-bold text-[#0b1b3d]">
            Arabic Alphabet 3D Sliding Puzzle
          </h2>
          <p className="text-xs text-[#475569]">
            Tap any tile next to the glowing slot (or use arrow keys) to arrange letters أ through د in order
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            {paused ? <Play className="h-3.5 w-3.5 text-[#1e40af]" /> : <Pause className="h-3.5 w-3.5 text-[#1e40af]" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={resetPuzzle}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#1e40af]" />
            Shuffle New Board
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-2.5 text-xs font-extrabold text-[#0b1b3d] tabular-nums">
        <div className="flex items-center gap-2">
          <Grid3X3 className="h-4 w-4 text-[#1e40af]" />
          <span>Target Order (1→8):</span>
          <span dir="rtl" className="font-arabic text-base text-[#1e40af]">
            أ ب ت ث ج ح خ د
          </span>
        </div>
        <div>
          Moves: <span className="text-[#1e40af]">{moves}</span> · Time:{' '}
          <span className="text-[#b45309]">{elapsedSec}s</span>
        </div>
      </div>

      {solved ? (
        <div className="py-10 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#dbeafe] text-[#1e40af]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">
            MashaAllah! Puzzle Solved for {studentName}!
          </h3>
          <p className="mt-2 text-base text-[#475569] tabular-nums">
            Completed the Arabic Alphabet puzzle in <strong>{moves}</strong> moves and{' '}
            <strong>{elapsedSec}s</strong>!
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetPuzzle}
              className="font-kids inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white shadow-md"
            >
              <RotateCcw className="h-4 w-4 text-[#fde047]" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="min-h-[44px] cursor-pointer rounded-2xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d]"
            >
              Games Lobby
            </button>
          </div>
        </div>
      ) : (
        <div className="relative mx-auto mt-6 max-w-sm">
          <div className="grid grid-cols-3 gap-3 rounded-[28px] border-2 border-[#d4a437]/60 bg-gradient-to-br from-[#07132e] via-[#0b1b3d] to-[#16306a] p-4 shadow-[0_20px_42px_rgba(7,19,46,0.38)]">
            {board.map((tileVal, idx) => {
              if (tileVal === 0) {
                return (
                  <div
                    key="empty"
                    className="flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed border-[#fde047]/40 bg-white/5 text-[#fde047]/45"
                  >
                    <Sparkles className="h-5 w-5" />
                  </div>
                );
              }
              const arabicChar = PUZZLE_TILES[tileVal - 1];
              const inRightSpot = tileVal === idx + 1;
              return (
                <button
                  key={tileVal}
                  type="button"
                  onClick={() => moveTileIndex(idx)}
                  className={`relative flex aspect-square cursor-pointer flex-col items-center justify-center rounded-2xl border-2 transition duration-150 hover:-translate-y-0.5 ${
                    inRightSpot
                      ? 'border-[#facc15] bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] text-[#0b1b3d] shadow-[0_6px_0_#b45309]'
                      : 'border-[#93c5fd] bg-gradient-to-b from-[#ffffff] to-[#eff6ff] text-[#0b1b3d] shadow-[0_6px_0_#1e40af]'
                  }`}
                >
                  <span className="absolute left-2 top-1.5 text-[10px] font-extrabold text-[#5b6b8f] tabular-nums">
                    {tileVal}
                  </span>
                  <span className="font-arabic text-4xl font-bold leading-none sm:text-5xl">
                    {arabicChar}
                  </span>
                </button>
              );
            })}
          </div>

          {paused && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-[28px] bg-[#07132e]/85 text-white backdrop-blur-xs">
              <p className="font-kids text-2xl font-bold">Puzzle Paused</p>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="font-kids mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-gold-gradient px-6 py-2.5 text-sm font-bold text-[#0b1b3d]"
              >
                <Play className="h-4 w-4" />
                Resume
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
