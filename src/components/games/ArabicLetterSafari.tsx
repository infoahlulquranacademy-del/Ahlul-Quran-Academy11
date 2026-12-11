import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SafariAnimalIcon, type SafariAnimal } from './AnimalSprites.tsx';
import {
  playCelebrateFanfare,
  playErrorTone,
  playSuccessChime,
  speakArabicSound,
  stopGameAudio,
} from '../../lib/gameAudio.ts';

export interface SafariLetter {
  char: string;
  name: string;
  soundHint: string;
}

export const ALL_28_LETTERS: SafariLetter[] = [
  { char: 'ا', name: 'Alif', soundHint: 'aa' },
  { char: 'ب', name: 'Baa', soundHint: 'b' },
  { char: 'ت', name: 'Taa', soundHint: 't' },
  { char: 'ث', name: 'Thaa', soundHint: 'th' },
  { char: 'ج', name: 'Jeem', soundHint: 'j' },
  { char: 'ح', name: 'Haa', soundHint: 'h' },
  { char: 'خ', name: 'Khaa', soundHint: 'kh' },
  { char: 'د', name: 'Daal', soundHint: 'd' },
  { char: 'ذ', name: 'Dhaal', soundHint: 'dh' },
  { char: 'ر', name: 'Raa', soundHint: 'r' },
  { char: 'ز', name: 'Zaay', soundHint: 'z' },
  { char: 'س', name: 'Seen', soundHint: 's' },
  { char: 'ش', name: 'Sheen', soundHint: 'sh' },
  { char: 'ص', name: 'Saad', soundHint: 'S' },
  { char: 'ض', name: 'Daad', soundHint: 'D' },
  { char: 'ط', name: 'Taa (heavy)', soundHint: 'T' },
  { char: 'ظ', name: 'Dhaa (heavy)', soundHint: 'DH' },
  { char: 'ع', name: 'Ain', soundHint: '‘a' },
  { char: 'غ', name: 'Ghayn', soundHint: 'gh' },
  { char: 'ف', name: 'Faa', soundHint: 'f' },
  { char: 'ق', name: 'Qaaf', soundHint: 'q' },
  { char: 'ك', name: 'Kaaf', soundHint: 'k' },
  { char: 'ل', name: 'Laam', soundHint: 'l' },
  { char: 'م', name: 'Meem', soundHint: 'm' },
  { char: 'ن', name: 'Noon', soundHint: 'n' },
  { char: 'و', name: 'Waaw', soundHint: 'w' },
  { char: 'ه', name: 'Haa (soft)', soundHint: 'h' },
  { char: 'ي', name: 'Yaa', soundHint: 'y' },
];

export interface SafariStepDef {
  step: number; // 1..7, 8 = Final Challenge
  label: string;
  animal: SafariAnimal;
  animalTitle: string;
  lettersArabic: string;
  letterIndices: number[];
}

export const SAFARI_STEPS: SafariStepDef[] = [
  { step: 1, label: 'Step 1', animal: 'camel', animalTitle: 'Desert Camel', lettersArabic: 'ا ب ت ث', letterIndices: [0, 1, 2, 3] },
  { step: 2, label: 'Step 2', animal: 'rabbit', animalTitle: 'Meadow Rabbit', lettersArabic: 'ج ح خ د', letterIndices: [4, 5, 6, 7] },
  { step: 3, label: 'Step 3', animal: 'bird', animalTitle: 'Songbird', lettersArabic: 'ذ ر ز س', letterIndices: [8, 9, 10, 11] },
  { step: 4, label: 'Step 4', animal: 'frog', animalTitle: 'Pond Frog', lettersArabic: 'ش ص ض ط', letterIndices: [12, 13, 14, 15] },
  { step: 5, label: 'Step 5', animal: 'turtle', animalTitle: 'Wise Turtle', lettersArabic: 'ظ ع غ ف', letterIndices: [16, 17, 18, 19] },
  { step: 6, label: 'Step 6', animal: 'lion', animalTitle: 'Savanna Lion', lettersArabic: 'ق ك ل م', letterIndices: [20, 21, 22, 23] },
  { step: 7, label: 'Step 7', animal: 'owl', animalTitle: 'Night Owl', lettersArabic: 'ن و ه ي', letterIndices: [24, 25, 26, 27] },
  {
    step: 8,
    label: 'Final',
    animal: 'trophy',
    animalTitle: 'Final Explorer',
    lettersArabic: 'ا ← ي',
    letterIndices: Array.from({ length: 28 }, (_, i) => i),
  },
];

type MiniGameMode = 'find' | 'balloons' | 'catch' | 'frog' | 'treasure';

const MODE_LABELS: Record<MiniGameMode, string> = {
  find: 'Find the Letter',
  balloons: 'Pop the Balloons',
  catch: 'Catch the Letter',
  frog: 'Frog Jump',
  treasure: 'Treasure & Missing Letter',
};

const MODES_ORDER: MiniGameMode[] = ['find', 'balloons', 'catch', 'frog', 'treasure'];

function shuffleArr<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface ArabicLetterSafariProps {
  initialStep: number;
  stars: number;
  masteredLetters: string[];
  muted: boolean;
  onToggleMute: () => void;
  playTone: (freq: number, durationMs?: number, type?: OscillatorType) => void;
  onLetterMastered: (char: string, earnedStars: number) => void;
  onExit: () => void;
}

export const ArabicLetterSafari: React.FC<ArabicLetterSafariProps> = ({
  initialStep,
  stars,
  masteredLetters,
  muted,
  onToggleMute,
  playTone,
  onLetterMastered,
  onExit,
}) => {
  const [stepNum, setStepNum] = useState(initialStep);
  const [roundIdx, setRoundIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pickedChar, setPickedChar] = useState<string | null>(null);
  const [roundResult, setRoundResult] = useState<'correct' | 'wrong' | null>(null);
  const [stepComplete, setStepComplete] = useState(false);

  useEffect(() => {
    return () => {
      stopGameAudio();
    };
  }, []);

  const stepDef = useMemo(
    () => SAFARI_STEPS.find((s) => s.step === stepNum) || SAFARI_STEPS[0],
    [stepNum]
  );

  // Build rounds for this step: cycle through the step's letters & the 5 mini-games
  const rounds = useMemo(() => {
    const letters = stepDef.letterIndices.map((idx) => ALL_28_LETTERS[idx]);
    if (stepDef.step === 8) {
      return shuffleArr(letters)
        .slice(0, 10)
        .map((target, i) => ({
          target,
          mode: MODES_ORDER[i % MODES_ORDER.length],
        }));
    }
    // 8 rounds per step covering all 4 letters across all 5 mini-games
    const list: Array<{ target: SafariLetter; mode: MiniGameMode }> = [];
    for (let i = 0; i < 8; i++) {
      list.push({
        target: letters[i % letters.length],
        mode: MODES_ORDER[i % MODES_ORDER.length],
      });
    }
    return list;
  }, [stepDef]);

  const currentRound = rounds[roundIdx];
  const currentMode = currentRound?.mode || 'find';
  const target = currentRound?.target || ALL_28_LETTERS[0];

  const options = useMemo(() => {
    const pool = stepDef.letterIndices.map((idx) => ALL_28_LETTERS[idx]);
    const count = currentMode === 'find' ? 2 : currentMode === 'frog' ? 3 : 4;
    const distractorSource = pool.filter((l) => l.char !== target.char);
    const extraSource = ALL_28_LETTERS.filter(
      (l) => l.char !== target.char && !distractorSource.some((d) => d.char === l.char)
    );
    const combined = [...shuffleArr(distractorSource), ...shuffleArr(extraSource)].slice(
      0,
      count - 1
    );
    return shuffleArr([target, ...combined]);
  }, [stepDef, target, currentMode]);

  const speakLetter = useCallback(
    (letter: SafariLetter) => {
      if (muted) return;
      speakArabicSound(letter.char, letter.name);
    },
    [muted]
  );

  const handlePick = (choice: SafariLetter) => {
    if (paused || roundResult === 'correct') return;
    setPickedChar(choice.char);
    if (choice.char === target.char) {
      setRoundResult('correct');
      playSuccessChime();
      onLetterMastered(target.char, 2);
    } else {
      setRoundResult('wrong');
      playErrorTone();
    }
  };

  const goNext = () => {
    if (roundIdx + 1 >= rounds.length) {
      setStepComplete(true);
      playCelebrateFanfare();
      return;
    }
    setPickedChar(null);
    setRoundResult(null);
    setRoundIdx((r) => r + 1);
  };

  const goBack = () => {
    if (roundIdx === 0) return;
    setPickedChar(null);
    setRoundResult(null);
    setRoundIdx((r) => r - 1);
  };

  const progressPct = Math.round(((roundIdx + (roundResult === 'correct' ? 1 : 0)) / rounds.length) * 100);

  // Missing letter sequence for Treasure mini-game
  const missingIdx = ALL_28_LETTERS.findIndex((l) => l.char === target.char);
  const trailLetters = useMemo(() => {
    const start = Math.max(0, Math.min(ALL_28_LETTERS.length - 4, missingIdx - 1));
    return ALL_28_LETTERS.slice(start, start + 4);
  }, [missingIdx]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-islamic-safari px-4 py-5 text-[#1b263b]">
      {/* Scenic Sky Clouds & Rolling Oasis Hills */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden">
        <div className="float-3d absolute left-10 top-12 hidden h-9 w-28 rounded-full bg-white/60 blur-[1px] sm:block" />
        <div className="float-3d absolute right-14 top-16 hidden h-10 w-32 rounded-full bg-white/55 blur-[1px] sm:block" />
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        className="pointer-events-none fixed bottom-0 left-0 z-0 h-32 w-full opacity-55 sm:h-40"
      >
        <path
          d="M0,120 C260,55 520,170 820,105 C1100,45 1300,150 1440,95 L1440,200 L0,200 Z"
          fill="#34d399"
        />
        <path
          d="M0,155 C340,105 680,195 1020,135 C1220,100 1350,165 1440,145 L1440,200 L0,200 Z"
          fill="#10b981"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Top Safari HUD matching reference screenshot */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm transition hover:bg-[#f8fafc] sm:text-sm"
            >
              <X className="h-4 w-4" />
              Exit
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm transition hover:bg-[#f8fafc] sm:text-sm"
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm transition hover:bg-[#f8fafc] sm:text-sm"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#d04a3f]" /> : <Volume2 className="h-4 w-4 text-[#0284c7]" />}
              {muted ? 'Muted' : 'Sound On'}
            </button>
          </div>

          <div className="flex items-center gap-2 tabular-nums">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#facc15] px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm sm:text-sm">
              <Star className="h-4 w-4 fill-[#1b263b]" />
              {stars}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm sm:text-sm">
              <span>{masteredLetters.length}/28</span>
            </div>
          </div>
        </div>

        {/* Progress Track */}
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/80 p-0.5 shadow-inner">
          <div
            className="h-full rounded-full bg-[#4ade80] transition-all duration-300"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold text-[#1e3a5f] sm:text-sm">
          <SafariAnimalIcon animal={stepDef.animal} className="h-5 w-5" />
          <span>
            {stepDef.label === 'Final' ? 'Final Explorer' : `${stepDef.label} of 7`} · Round {roundIdx + 1} of {rounds.length} · {MODE_LABELS[currentMode]}
          </span>
        </div>

        {stepComplete ? (
          <div className="mx-auto mt-10 max-w-lg rounded-3xl border-4 border-white bg-[#fffdf5] p-8 text-center shadow-[0_16px_44px_rgba(27,38,59,0.14)]">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#fef3c7] border-2 border-[#facc15]">
              <SafariAnimalIcon animal={stepDef.animal} className="h-14 w-14" />
            </div>
            <h2 className="font-kids mt-4 text-3xl font-bold text-[#1b263b]">
              MashaAllah! Badge Earned
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#475569]">
              You unlocked the <b>{stepDef.animalTitle}</b> badge ({stepDef.lettersArabic})!
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {stepNum < 8 && (
                <button
                  type="button"
                  onClick={() => {
                    setStepNum(stepNum + 1);
                    setRoundIdx(0);
                    setPickedChar(null);
                    setRoundResult(null);
                    setStepComplete(false);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#4ade80] px-6 py-3 text-sm font-extrabold text-[#0b1b3d] shadow-md hover:brightness-95"
                >
                  <Award className="h-4 w-4" />
                  Next Step
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRoundIdx(0);
                  setPickedChar(null);
                  setRoundResult(null);
                  setStepComplete(false);
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#bae6fd] bg-white px-5 py-3 text-sm font-extrabold text-[#1b263b]"
              >
                <RotateCcw className="h-4 w-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="cursor-pointer rounded-full bg-[#0b1b3d] px-5 py-3 text-sm font-extrabold text-white"
              >
                Adventure Map
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Creamy Prompt Banner matching reference image */}
            <div className="mx-auto mt-6 max-w-2xl rounded-[28px] border-2 border-white bg-[#fff9ec] px-6 py-5 shadow-[0_12px_32px_rgba(27,38,59,0.1)]">
              <div className="flex flex-wrap items-center justify-center gap-4 text-center">
                <span className="font-kids text-xl font-bold text-[#1b263b] sm:text-2xl">
                  {currentMode === 'balloons'
                    ? `Pop the ${target.name} balloon`
                    : currentMode === 'catch'
                      ? `Catch the letter ${target.name}`
                      : currentMode === 'frog'
                        ? `Jump to ${target.name}`
                        : currentMode === 'treasure'
                          ? `Find missing letter ${target.name}`
                          : `Find the letter ${target.name}`}
                </span>
                <span dir="rtl" className="font-arabic text-4xl font-bold text-[#db2777]">
                  {target.char}
                </span>
                <button
                  type="button"
                  onClick={() => speakLetter(target)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#98daf9] px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm hover:brightness-95"
                >
                  <Volume2 className="h-4 w-4" />
                  Listen
                </button>
                <button
                  type="button"
                  onClick={() => speakLetter(target)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-[#fde68a] px-4 py-2 text-xs font-extrabold text-[#1b263b] shadow-sm hover:brightness-95"
                >
                  <Repeat className="h-4 w-4" />
                  Repeat
                </button>
              </div>
            </div>

            {/* Mini-Game Stage */}
            {paused ? (
              <div className="mx-auto mt-10 max-w-md rounded-3xl border-4 border-white bg-white/95 p-8 text-center shadow-lg">
                <h3 className="text-2xl font-extrabold text-[#1b263b]">Game Paused</h3>
                <p className="mt-2 text-sm text-[#475569]">Take a breath and tap Resume when ready.</p>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#4ade80] px-7 py-3 text-sm font-extrabold text-[#1b263b]"
                >
                  <Play className="h-4 w-4" />
                  Resume Safari
                </button>
              </div>
            ) : (
              <div className="mt-8">
                {/* MODE 1: FIND THE LETTER (Pink & Blue Tiles like screenshot) */}
                {currentMode === 'find' && (
                  <div className="flex flex-wrap items-center justify-center gap-6">
                    {options.map((opt, idx) => {
                      const isPicked = pickedChar === opt.char;
                      const isCorrect = roundResult === 'correct' && opt.char === target.char;
                      const tileColor =
                        idx % 2 === 0
                          ? 'bg-[#ef6fa7] text-[#1b263b]'
                          : 'bg-[#94d8f8] text-[#1b263b]';
                      return (
                        <button
                          key={opt.char}
                          type="button"
                          onClick={() => handlePick(opt)}
                          className={`relative flex h-44 w-44 cursor-pointer flex-col items-center justify-center rounded-[28px] border-4 border-white shadow-[0_14px_30px_rgba(27,38,59,0.14)] transition duration-200 hover:scale-105 ${tileColor} ${
                            isCorrect ? 'ring-4 ring-[#22c55e]' : isPicked && roundResult === 'wrong' ? 'ring-4 ring-[#ef4444] opacity-70' : ''
                          }`}
                        >
                          <span dir="rtl" className="font-arabic text-7xl font-bold leading-none">
                            {opt.char}
                          </span>
                          {isCorrect && (
                            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-extrabold text-[#15803d]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {opt.name}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* MODE 2: POP THE BALLOONS */}
                {currentMode === 'balloons' && (
                  <div className="mx-auto grid max-w-2xl grid-cols-2 gap-6 sm:grid-cols-4">
                    {options.map((opt, idx) => {
                      const isPopped = roundResult === 'correct' && opt.char === target.char;
                      const colors = ['bg-[#fb7185]', 'bg-[#38bdf8]', 'bg-[#facc15]', 'bg-[#a78bfa]'];
                      return (
                        <button
                          key={opt.char}
                          type="button"
                          onClick={() => handlePick(opt)}
                          className="group flex cursor-pointer flex-col items-center focus:outline-none"
                        >
                          <div
                            className={`flex h-36 w-28 items-center justify-center rounded-full border-4 border-white shadow-[0_12px_24px_rgba(27,38,59,0.14)] transition duration-200 group-hover:-translate-y-2 ${
                              colors[idx % colors.length]
                            } ${isPopped ? 'scale-110 ring-4 ring-[#22c55e]' : ''}`}
                          >
                            <span dir="rtl" className="font-arabic text-5xl font-bold text-white drop-shadow">
                              {isPopped ? '★' : opt.char}
                            </span>
                          </div>
                          <div className="h-8 w-0.5 bg-[#475569]/60" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* MODE 3: CATCH THE LETTER */}
                {currentMode === 'catch' && (
                  <div className="mx-auto max-w-2xl rounded-3xl border-4 border-white bg-white/75 p-6 shadow-md">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      {options.map((opt) => {
                        const caught = roundResult === 'correct' && opt.char === target.char;
                        return (
                          <button
                            key={opt.char}
                            type="button"
                            onClick={() => handlePick(opt)}
                            className={`flex h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 transition ${
                              caught
                                ? 'border-[#16a34a] bg-[#dcfce7] text-[#15803d]'
                                : 'border-[#bae6fd] bg-white text-[#1b263b] hover:border-[#f59e0b] hover:bg-[#fef9c3]'
                            }`}
                          >
                            <span dir="rtl" className="font-arabic text-5xl font-bold">
                              {opt.char}
                            </span>
                            <span className="mt-2 text-xs font-bold text-[#64748b]">
                              {caught ? 'Caught!' : 'Tap to Catch'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* MODE 4: FROG JUMP */}
                {currentMode === 'frog' && (
                  <div className="mx-auto max-w-2xl rounded-3xl border-4 border-white bg-[#0ea5e9]/20 p-6">
                    <div className="mb-4 flex items-center justify-center gap-2 text-xs font-bold text-[#0369a1]">
                      <SafariAnimalIcon animal="frog" className="h-8 w-8" />
                      <span>Tap the right lily pad so the frog can hop across!</span>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      {options.map((opt) => {
                        const landed = roundResult === 'correct' && opt.char === target.char;
                        return (
                          <button
                            key={opt.char}
                            type="button"
                            onClick={() => handlePick(opt)}
                            className={`flex h-36 cursor-pointer flex-col items-center justify-center rounded-full border-4 border-[#16a34a]/50 transition hover:scale-105 ${
                              landed
                                ? 'bg-[#4ade80] text-[#0b1b3d] ring-4 ring-white'
                                : 'bg-[#86efac] text-[#1b263b]'
                            }`}
                          >
                            {landed && <SafariAnimalIcon animal="frog" className="h-8 w-8 mb-1" />}
                            <span dir="rtl" className="font-arabic text-5xl font-bold">
                              {opt.char}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* MODE 5: TREASURE & MISSING LETTER */}
                {currentMode === 'treasure' && (
                  <div className="mx-auto max-w-2xl rounded-3xl border-4 border-white bg-[#fef9c3]/90 p-6 text-center shadow-md">
                    <div dir="rtl" className="mb-6 flex items-center justify-center gap-3">
                      {trailLetters.map((tl) => {
                        const isBlank = tl.char === target.char;
                        const filled = isBlank && roundResult === 'correct';
                        return (
                          <div
                            key={tl.char}
                            className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 text-3xl font-extrabold ${
                              isBlank
                                ? filled
                                  ? 'border-[#16a34a] bg-[#dcfce7] text-[#15803d]'
                                  : 'border-dashed border-[#d97706] bg-white text-[#d97706]'
                                : 'border-[#fde68a] bg-white text-[#1b263b]'
                            }`}
                          >
                            {isBlank ? (filled ? target.char : '?') : tl.char}
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                      {options.map((opt) => (
                        <button
                          key={opt.char}
                          type="button"
                          onClick={() => handlePick(opt)}
                          className="flex h-24 cursor-pointer items-center justify-center rounded-2xl border-2 border-white bg-[#facc15] text-4xl font-extrabold text-[#1b263b] shadow-sm transition hover:scale-105"
                        >
                          <span dir="rtl" className="font-arabic">{opt.char}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Instant Feedback Pill */}
                {roundResult && (
                  <div className="mt-5 text-center">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-extrabold shadow-sm ${
                        roundResult === 'correct'
                          ? 'bg-[#dcfce7] text-[#15803d]'
                          : 'bg-[#fee2e2] text-[#b91c1c]'
                      }`}
                    >
                      {roundResult === 'correct'
                        ? `MashaAllah! That is ${target.name} (${target.char}) +2 Stars`
                        : 'Try again! Tap Listen to hear the letter.'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Back / Next Buttons matching screenshot */}
            <div className="mt-10 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={roundIdx === 0}
                onClick={goBack}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-6 py-3 text-sm font-extrabold text-[#475569] shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={goNext}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-7 py-3 text-sm font-extrabold shadow-sm transition ${
                  roundResult === 'correct'
                    ? 'bg-[#4ade80] text-[#0b1b3d] hover:brightness-95'
                    : 'bg-[#a7f3d0] text-[#065f46] hover:bg-[#6ee7b7]'
                }`}
              >
                {roundIdx + 1 >= rounds.length ? 'Finish Step' : 'Next'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
