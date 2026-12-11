import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Compass,
  LogIn,
  LogOut,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ArabicLetterMasteryRecord,
  GameAttemptRecord,
  SessionUser,
  StudentRecord,
} from '../types.ts';
import { apiFetch } from '../lib/api.ts';
import {
  getGameMuted,
  playCelebrateFanfare,
  playErrorTone,
  playGameTone,
  playSuccessChime,
  setGameMuted,
  speakArabicSound,
  stopGameAudio,
} from '../lib/gameAudio.ts';
import {
  ALL_28_LETTERS,
  ArabicLetterSafari,
  SAFARI_STEPS,
  type SafariLetter,
} from './games/ArabicLetterSafari.tsx';
import { SafariAnimalIcon } from './games/AnimalSprites.tsx';
import { ActiveStudentBanner, StudentSessionGate } from './shared/StudentSessionGate.tsx';
import letters3dImg from '../assets/images/arabic_letters_3d_1796727621372.jpg';

const GUEST_MASTERY_KEY = 'aqa_guest_letter_mastery_v1';

function readGuestMastery(): ArabicLetterMasteryRecord[] {
  try {
    const raw = window.localStorage.getItem(GUEST_MASTERY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface ArabicLettersModuleProps {
  user: SessionUser;
  logoUrl: string;
  academyName: string;
  clockText: string;
  students: StudentRecord[];
  masteryRecords: ArabicLetterMasteryRecord[];
  letterAttempts: GameAttemptRecord[];
  onRefresh: () => Promise<void>;
  onRecordActivity: (attempt: {
    studentId: number;
    studentName: string;
    activityType: 'Arabic Letters';
    gameName: string;
    category: string;
    levelLabel: string;
    score: number;
    totalItems: number;
    correctItems: number;
    percentage: number;
    status: 'completed' | 'incomplete';
    durationSec: number;
    achievement?: string;
    startedAt: string;
    completedAt?: string;
  }) => Promise<void> | void;
  onGoHome: () => void;
  onGoStudentsDir?: () => void;
  onLogout: () => void;
  isGuest?: boolean;
}

type LettersTab = 'board' | 'challenge' | 'safari';

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ArabicLettersModule: React.FC<ArabicLettersModuleProps> = ({
  user,
  logoUrl,
  academyName,
  clockText,
  students,
  masteryRecords,
  letterAttempts,
  onRefresh,
  onRecordActivity,
  onGoHome,
  onGoStudentsDir,
  onLogout,
  isGuest = false,
}) => {
  const [activeStudent, setActiveStudent] = useState<StudentRecord | null>(null);
  const [tab, setTab] = useState<LettersTab>('board');
  const [muted, setMuted] = useState(() => getGameMuted());
  const [localMastery, setLocalMastery] = useState<ArabicLetterMasteryRecord[]>(() => readGuestMastery());
  const [safariStep, setSafariStep] = useState<number | null>(null);
  const safariStartedAtRef = useRef<string>('');
  const challengeTimerRef = useRef<number | null>(null);

  // Huroof Listening & Matching Challenge state (10 rounds)
  const [challengeRounds, setChallengeRounds] = useState<SafariLetter[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [challengeCorrect, setChallengeCorrect] = useState(0);
  const [challengeChoice, setChallengeChoice] = useState<string | null>(null);
  const [challengeFeedback, setChallengeFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [challengeDone, setChallengeDone] = useState(false);
  const [challengeStartedAt, setChallengeStartedAt] = useState('');

  useEffect(() => {
    return () => {
      if (challengeTimerRef.current) window.clearTimeout(challengeTimerRef.current);
      stopGameAudio();
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGameMuted(next);
  };

  const speakLetter = useCallback(
    (letter: SafariLetter) => {
      if (muted) return;
      speakArabicSound(letter.char, letter.name);
    },
    [muted]
  );

  const studentMasteryList = useMemo(() => {
    if (!activeStudent) return [];
    if (activeStudent.id === 0) return localMastery;
    return masteryRecords.filter((m) => m.studentId === activeStudent.id);
  }, [masteryRecords, localMastery, activeStudent]);

  const masteredMap = useMemo(() => {
    const map = new Map<string, ArabicLetterMasteryRecord>();
    for (const m of studentMasteryList) {
      map.set(m.letterChar, m);
    }
    return map;
  }, [studentMasteryList]);

  const masteredChars = useMemo(
    () => studentMasteryList.filter((m) => m.mastered).map((m) => m.letterChar),
    [studentMasteryList]
  );

  const studentStars = useMemo(
    () => studentMasteryList.reduce((sum, m) => sum + (m.starsEarned || 0), 0),
    [studentMasteryList]
  );

  const studentAttempts = useMemo(() => {
    if (!activeStudent) return [];
    return letterAttempts.filter(
      (a) =>
        (activeStudent.id === 0 ? a.studentId === null : a.studentId === activeStudent.id) &&
        a.activityType === 'Arabic Letters'
    );
  }, [letterAttempts, activeStudent]);

  const upsertLetterMastery = async (letter: SafariLetter, mastered: boolean, starsEarned = 1) => {
    if (!activeStudent) return;
    if (isGuest || activeStudent.id === 0) {
      setLocalMastery((prev) => {
        const idx = prev.findIndex((m) => m.letterChar === letter.char);
        const existing = idx >= 0 ? prev[idx] : null;
        const entry: ArabicLetterMasteryRecord = {
          id: existing?.id ?? Date.now(),
          studentId: 0,
          letterChar: letter.char,
          letterName: letter.name,
          mastered,
          starsEarned: (existing?.starsEarned ?? 0) + (mastered ? starsEarned : 0),
          practiceCount: (existing?.practiceCount ?? 0) + 1,
          lastPracticedAt: new Date().toISOString(),
        };
        const next = idx >= 0 ? prev.map((m, i) => (i === idx ? entry : m)) : [...prev, entry];
        try {
          window.localStorage.setItem(GUEST_MASTERY_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      return;
    }
    await apiFetch('/api/erp/arabic-letters/mastery', {
      method: 'POST',
      body: JSON.stringify({
        studentId: activeStudent.id,
        letterChar: letter.char,
        letterName: letter.name,
        mastered,
        starsEarned,
      }),
    });
    await onRefresh();
  };

  const startRecognitionChallenge = () => {
    const picked = shuffle(ALL_28_LETTERS).slice(0, 10);
    setChallengeRounds(picked);
    setRoundIdx(0);
    setChallengeCorrect(0);
    setChallengeChoice(null);
    setChallengeFeedback(null);
    setChallengeDone(false);
    setChallengeStartedAt(new Date().toISOString());
    setTab('challenge');
    speakLetter(picked[0]);
  };

  const currentChallengeTarget = challengeRounds[roundIdx];
  const challengeOptions = useMemo(() => {
    if (!currentChallengeTarget) return [];
    const distractors = shuffle(ALL_28_LETTERS.filter((l) => l.char !== currentChallengeTarget.char)).slice(0, 3);
    return shuffle([currentChallengeTarget, ...distractors]);
  }, [currentChallengeTarget]);

  const handleChallengePick = async (choice: SafariLetter) => {
    if (!currentChallengeTarget || challengeFeedback) return;
    setChallengeChoice(choice.char);
    const isCorrect = choice.char === currentChallengeTarget.char;
    setChallengeFeedback(isCorrect ? 'correct' : 'wrong');

    let nextCorrectCount = challengeCorrect;
    if (isCorrect) {
      nextCorrectCount = challengeCorrect + 1;
      setChallengeCorrect(nextCorrectCount);
      playSuccessChime();
      await upsertLetterMastery(currentChallengeTarget, true, 2);
    } else {
      playErrorTone();
    }

    if (challengeTimerRef.current) window.clearTimeout(challengeTimerRef.current);
    challengeTimerRef.current = window.setTimeout(async () => {
      if (roundIdx + 1 >= challengeRounds.length) {
        setChallengeDone(true);
        playCelebrateFanfare();
        if (activeStudent) {
          const completedAt = new Date().toISOString();
          const durationSec = Math.max(
            5,
            Math.round((Date.now() - new Date(challengeStartedAt).getTime()) / 1000)
          );
          const pct = Math.round((nextCorrectCount / challengeRounds.length) * 100);
          await onRecordActivity({
            studentId: activeStudent.id,
            studentName: activeStudent.name,
            activityType: 'Arabic Letters',
            gameName: 'Huroof Recognition Challenge',
            category: 'Arabic Letters',
            levelLabel: '10 Letters Quiz',
            score: nextCorrectCount * 10,
            totalItems: challengeRounds.length,
            correctItems: nextCorrectCount,
            percentage: pct,
            status: 'completed',
            durationSec,
            achievement: pct >= 80 ? 'Huroof Champion' : 'Letters Practice Complete',
            startedAt: challengeStartedAt,
            completedAt,
          });
        }
      } else {
        const nextRound = challengeRounds[roundIdx + 1];
        setRoundIdx((i) => i + 1);
        setChallengeChoice(null);
        setChallengeFeedback(null);
        if (nextRound) speakLetter(nextRound);
      }
    }, 850);
  };

  if (safariStep !== null && activeStudent) {
    const activeStepDef = SAFARI_STEPS.find((s) => s.step === safariStep) || SAFARI_STEPS[0];
    return (
      <ArabicLetterSafari
        initialStep={safariStep}
        stars={studentStars}
        masteredLetters={masteredChars}
        muted={muted}
        onToggleMute={toggleMute}
        playTone={playGameTone}
        onLetterMastered={(char, earnedStars) => {
          const def = ALL_28_LETTERS.find((l) => l.char === char);
          if (def) void upsertLetterMastery(def, true, earnedStars);
        }}
        onExit={async () => {
          const startedAt = safariStartedAtRef.current || new Date().toISOString();
          const durationSec = Math.max(
            5,
            Math.round((Date.now() - new Date(startedAt).getTime()) / 1000)
          );
          const stepChars = activeStepDef.letterIndices.map((idx) => ALL_28_LETTERS[idx].char);
          const masteredInStep = stepChars.filter((c) => masteredChars.includes(c)).length;
          const completed = masteredInStep >= stepChars.length;
          await onRecordActivity({
            studentId: activeStudent.id,
            studentName: activeStudent.name,
            activityType: 'Arabic Letters',
            gameName: `Letter Safari · ${activeStepDef.label}`,
            category: 'Arabic Letters',
            levelLabel: activeStepDef.animalTitle,
            score: masteredInStep * 25,
            totalItems: stepChars.length,
            correctItems: masteredInStep,
            percentage: Math.round((masteredInStep / Math.max(1, stepChars.length)) * 100),
            status: completed ? 'completed' : 'incomplete',
            durationSec,
            achievement: completed ? `${activeStepDef.animalTitle} Badge` : '',
            startedAt,
            completedAt: completed ? new Date().toISOString() : undefined,
          });
          setSafariStep(null);
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-islamic-safari text-[#1b263b]">
      {/* Scenic Royal Blue Sky, Sun, Clouds & Rolling Hills */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden">
        <div className="absolute right-8 top-6 h-24 w-24 rounded-full bg-[#fde047]/65 blur-xl sm:right-20" />
        <div className="float-3d absolute left-8 top-14 hidden h-10 w-28 rounded-full bg-white/65 blur-[1px] sm:block" />
        <div className="float-3d absolute right-1/4 top-20 hidden h-8 w-24 rounded-full bg-white/55 blur-[1px] md:block" />
      </div>
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="pointer-events-none fixed bottom-0 left-0 z-0 h-36 w-full opacity-55 sm:h-48"
      >
        <path
          d="M0,130 C240,60 460,180 760,115 C1040,55 1260,165 1440,100 L1440,220 L0,220 Z"
          fill="#2563eb"
        />
        <path
          d="M0,165 C300,115 620,210 960,145 C1180,105 1340,175 1440,150 L1440,220 L0,220 Z"
          fill="#0b1b3d"
        />
      </svg>

      {/* 3-Zone Header */}
      <header className="sticky top-0 z-20 border-b border-white/70 bg-white/92 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <img
              src={logoUrl}
              alt={academyName}
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-full border-2 border-[#d4a437] object-cover shadow-sm"
            />
            <div>
              <div className="font-kids text-lg font-bold leading-tight text-[#0b1b3d] sm:text-xl">
                {academyName} · Arabic Letters
              </div>
              <div className="text-[11px] font-bold text-[#1e40af]">
                {user.name} · {clockText}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-[#bae6fd] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b1b3d] shadow-sm transition hover:bg-[#f0f9ff] whitespace-nowrap"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#d04a3f]" /> : <Volume2 className="h-4 w-4 text-[#0284c7]" />}
              {muted ? 'Muted' : 'Sound On'}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-[#bfdbfe] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b1b3d] shadow-sm transition hover:bg-[#eff6ff] whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#1e40af]" />
              {isGuest ? 'Academy Home' : 'Academy Hub'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 bg-white px-3.5 py-2 text-xs font-extrabold shadow-sm transition whitespace-nowrap ${
                isGuest
                  ? 'border-[#bfdbfe] text-[#0b1b3d] hover:bg-[#eff6ff]'
                  : 'border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2]'
              }`}
            >
              {isGuest ? (
                <>
                  <LogIn className="h-3.5 w-3.5 text-[#1e40af]" />
                  Sign In to Sync
                </>
              ) : (
                <>
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-5 py-7">
        {!activeStudent ? (
          <StudentSessionGate
            user={user}
            students={students}
            moduleTitle="Arabic Letters Learning Studio"
            moduleSubtitle="Select and confirm the student first so their 28-letter mastery matrix, pronunciation stars, and Huroof challenges are recorded accurately."
            heroImage={letters3dImg}
            onConfirmStudent={(stu) => setActiveStudent(stu)}
            onGoBack={onGoHome}
            onGoStudentsDir={onGoStudentsDir}
          />
        ) : (
          <div className="space-y-6">
            <ActiveStudentBanner
              student={activeStudent}
              activityLabel="Arabic Letters Learning"
              onSwitchStudent={
                user.role === 'member' || user.role === 'student'
                  ? undefined
                  : () => {
                      setActiveStudent(null);
                      setSafariStep(null);
                      setTab('board');
                    }
              }
              rightSlot={
                <div className="flex items-center gap-3 rounded-2xl border-2 border-[#fde68a] bg-[#fffbeb] px-4 py-2 text-xs font-extrabold tabular-nums text-[#0b1b3d] shadow-sm">
                  <span className="inline-flex items-center gap-1 text-[#b45309]">
                    <Star className="h-4 w-4 fill-[#f59e0b] text-[#f59e0b]" />
                    {studentStars} Stars
                  </span>
                  <span className="text-[#d1d5db]">·</span>
                  <span className="text-[#1e40af]">{masteredChars.length} / 28 Mastered</span>
                </div>
              }
            />

            {/* Tactile Playful Mode Switcher */}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setTab('board')}
                className={`font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 px-5 py-3 text-sm font-bold shadow-sm transition ${
                  tab === 'board'
                    ? 'border-[#0b1b3d] bg-gradient-to-r from-[#0b1b3d] to-[#1e40af] text-white shadow-[0_6px_0_#07132e]'
                    : 'border-white bg-white/95 text-[#0b1b3d] hover:-translate-y-0.5'
                }`}
              >
                <Sparkles className={`h-4 w-4 ${tab === 'board' ? 'text-[#fde047]' : 'text-[#1e40af]'}`} />
                28 Letters Soundboard
              </button>
              <button
                type="button"
                onClick={startRecognitionChallenge}
                className={`font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 px-5 py-3 text-sm font-bold shadow-sm transition ${
                  tab === 'challenge'
                    ? 'border-[#d97706] bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] text-[#0b1b3d] shadow-[0_6px_0_#b45309]'
                    : 'border-white bg-white/95 text-[#0b1b3d] hover:-translate-y-0.5'
                }`}
              >
                <Award className={`h-4 w-4 ${tab === 'challenge' ? 'text-[#0b1b3d]' : 'text-[#d97706]'}`} />
                Recognition Challenge (10 Rounds)
              </button>
              <button
                type="button"
                onClick={() => setTab('safari')}
                className={`font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 px-5 py-3 text-sm font-bold shadow-sm transition ${
                  tab === 'safari'
                    ? 'border-[#0284c7] bg-gradient-to-r from-[#0284c7] to-[#38bdf8] text-white shadow-[0_6px_0_#0369a1]'
                    : 'border-white bg-white/95 text-[#0b1b3d] hover:-translate-y-0.5'
                }`}
              >
                <Compass className={`h-4 w-4 ${tab === 'safari' ? 'text-[#fde047]' : 'text-[#0284c7]'}`} />
                Letter Safari Adventure Map
              </button>
            </div>

            {tab === 'board' && (
              <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-kids text-2xl font-bold text-[#0b1b3d] sm:text-3xl">
                      Huroof Al-Hijaa Mastery Matrix (ا – ي)
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-[#475569]">
                      Tap any colorful 3D letter tile to hear pronunciation, or mark it mastered for{' '}
                      <span className="text-[#1e40af]">{activeStudent.name}</span>.
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-[#bfdbfe] bg-[#eff6ff] px-4 py-2 text-sm font-extrabold tabular-nums text-[#1e40af]">
                    {Math.round((masteredChars.length / 28) * 100)}% Mastered
                  </div>
                </div>

                <div className="mt-4 h-4 overflow-hidden rounded-full border border-[#bfdbfe] bg-[#e0f2fe] p-0.5 shadow-inner">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1e40af] via-[#38bdf8] to-[#f59e0b] transition-all duration-300"
                    style={{ width: `${Math.max(4, Math.round((masteredChars.length / 28) * 100))}%` }}
                  />
                </div>

                <div dir="rtl" className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-7">
                  {ALL_28_LETTERS.map((letter, idx) => {
                    const rec = masteredMap.get(letter.char);
                    const isMastered = Boolean(rec?.mastered);
                    const unmasteredAccents = [
                      'border-[#bae6fd] bg-gradient-to-b from-[#f0f9ff] to-[#e0f2fe] hover:border-[#38bdf8]',
                      'border-[#fde68a] bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] hover:border-[#f59e0b]',
                      'border-[#ddd6fe] bg-gradient-to-b from-[#f5f3ff] to-[#ede9fe] hover:border-[#8b5cf6]',
                      'border-[#fbcfe8] bg-gradient-to-b from-[#fdf2f8] to-[#fce7f3] hover:border-[#ec4899]',
                    ];
                    const tileStyle = isMastered
                      ? 'border-[#1e40af] bg-gradient-to-b from-[#eff6ff] to-[#dbeafe] shadow-[0_6px_0_rgba(30,64,175,0.22)]'
                      : `${unmasteredAccents[idx % unmasteredAccents.length]} shadow-[0_5px_0_rgba(15,23,42,0.08)]`;
                    return (
                      <div
                        key={letter.char}
                        className={`flex flex-col items-center rounded-2xl border-2 p-3.5 text-center transition hover:-translate-y-1 ${tileStyle}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            speakLetter(letter);
                            void upsertLetterMastery(letter, isMastered, 1);
                          }}
                          className="w-full cursor-pointer text-center"
                          title={`Listen to ${letter.name}`}
                        >
                          <div className="font-arabic text-5xl font-bold leading-none text-[#0b1b3d]">
                            {letter.char}
                          </div>
                          <div className="font-kids mt-2 text-sm font-bold text-[#1e40af]">
                            {letter.name}
                          </div>
                          <div className="text-[11px] font-bold text-[#64748b]">[{letter.soundHint}]</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => void upsertLetterMastery(letter, !isMastered, 2)}
                          className={`mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                            isMastered
                              ? 'bg-[#1e40af] text-white shadow-sm'
                              : 'border border-white bg-white/90 text-[#1e40af] hover:bg-white'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isMastered ? 'Mastered' : 'Master'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'challenge' && (
              <div className="card-3d-playful rounded-[32px] p-6 sm:p-9">
                {challengeDone ? (
                  <div className="mx-auto max-w-md text-center">
                    <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border-2 border-[#fde68a] bg-gradient-to-br from-[#fef3c7] to-[#fde68a] text-[#b45309] shadow-md">
                      <Award className="h-10 w-10" />
                    </div>
                    <h2 className="font-kids mt-4 text-3xl font-bold text-[#0b1b3d]">
                      MashaAllah! Saved for {activeStudent.name}!
                    </h2>
                    <p className="mt-2 text-base font-semibold text-[#475569]">
                      Score:{' '}
                      <strong className="text-[#1e40af]">
                        {challengeCorrect} / {challengeRounds.length} ({Math.round((challengeCorrect / Math.max(1, challengeRounds.length)) * 100)}%)
                      </strong>
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={startRecognitionChallenge}
                        className="font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0b1b3d] to-[#1e40af] px-6 py-3 text-sm font-bold text-white shadow-[0_5px_0_#07132e]"
                      >
                        <RotateCcw className="h-4 w-4 text-[#fde047]" />
                        Play Another Round
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('board')}
                        className="font-kids cursor-pointer rounded-2xl border-2 border-[#bae6fd] bg-white px-6 py-3 text-sm font-bold text-[#0b1b3d]"
                      >
                        Back to Soundboard
                      </button>
                    </div>
                  </div>
                ) : currentChallengeTarget ? (
                  <div className="mx-auto max-w-xl text-center">
                    <div className="flex items-center justify-between rounded-2xl bg-[#eff6ff] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
                      <span>Round {roundIdx + 1} of {challengeRounds.length}</span>
                      <span className="tabular-nums text-[#0b1b3d]">Score: {challengeCorrect}</span>
                    </div>

                    <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#e0f2fe]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1e40af] to-[#38bdf8] transition-all duration-300"
                        style={{ width: `${Math.round(((roundIdx + 1) / Math.max(1, challengeRounds.length)) * 100)}%` }}
                      />
                    </div>

                    <h2 className="font-kids mt-6 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
                      Tap the letter: <span className="text-[#d97706]">{currentChallengeTarget.name}</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => speakLetter(currentChallengeTarget)}
                      className="font-kids mt-4 inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#7dd3fc] bg-[#e0f2fe] px-5 py-2.5 text-sm font-bold text-[#0369a1] shadow-sm transition hover:brightness-95"
                    >
                      <Volume2 className="h-4 w-4" />
                      Hear Letter Sound
                    </button>

                    <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4">
                      {challengeOptions.map((opt, idx) => {
                        const isPicked = challengeChoice === opt.char;
                        const isRight = opt.char === currentChallengeTarget.char;
                        const playfulColors = [
                          'border-[#7dd3fc] bg-[#e0f2fe] text-[#0c4a6e]',
                          'border-[#f9a8d4] bg-[#fce7f3] text-[#831843]',
                          'border-[#fde047] bg-[#fef9c3] text-[#713f12]',
                          'border-[#c4b5fd] bg-[#ede9fe] text-[#4c1d95]',
                        ];
                        let cls = `${playfulColors[idx % playfulColors.length]} hover:-translate-y-1 shadow-[0_6px_0_rgba(15,23,42,0.08)]`;
                        if (challengeFeedback) {
                          if (isRight) cls = 'border-[#16a34a] bg-[#bbf7d0] text-[#14532d] ring-4 ring-[#4ade80]';
                          else if (isPicked) cls = 'border-[#dc2626] bg-[#fecaca] text-[#7f1d1d]';
                        }
                        return (
                          <button
                            key={opt.char}
                            type="button"
                            disabled={Boolean(challengeFeedback)}
                            onClick={() => void handleChallengePick(opt)}
                            className={`flex h-32 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 transition ${cls}`}
                          >
                            <span dir="rtl" className="font-arabic text-6xl font-bold leading-none">
                              {opt.char}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {tab === 'safari' && (
              <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-kids text-2xl font-bold text-[#0b1b3d] sm:text-3xl">
                      Arabic Letter Safari · Adventure Map
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-[#475569]">
                      Choose an island step to launch 5 animated mini-games for <span className="text-[#1e40af]">{activeStudent.name}</span>.
                    </p>
                  </div>
                  <span className="rounded-2xl border border-[#fde68a] bg-[#fef3c7] px-3.5 py-1.5 text-xs font-extrabold text-[#92400e]">
                    8 Guided Steps · 5 Mini-Games Each
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {SAFARI_STEPS.map((st, idx) => {
                    const stepThemes = [
                      'border-[#fde047] bg-gradient-to-b from-[#fefce8] to-[#fef08a]/65',
                      'border-[#93c5fd] bg-gradient-to-b from-[#eff6ff] to-[#dbeafe]/80',
                      'border-[#7dd3fc] bg-gradient-to-b from-[#f0f9ff] to-[#bae6fd]/65',
                      'border-[#f9a8d4] bg-gradient-to-b from-[#fdf2f8] to-[#fbcfe8]/65',
                    ];
                    return (
                      <button
                        key={st.step}
                        type="button"
                        onClick={() => {
                          safariStartedAtRef.current = new Date().toISOString();
                          setSafariStep(st.step);
                        }}
                        className={`flex cursor-pointer flex-col items-center rounded-3xl border-2 p-5 text-center shadow-[0_6px_0_rgba(15,23,42,0.08)] transition hover:-translate-y-1.5 ${stepThemes[idx % stepThemes.length]}`}
                      >
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/90 shadow-sm">
                          <SafariAnimalIcon animal={st.animal} className="h-11 w-11" />
                        </div>
                        <div dir="rtl" className="font-arabic mt-3 text-2xl font-bold text-[#0b1b3d]">
                          {st.lettersArabic}
                        </div>
                        <div className="font-kids mt-1 text-sm font-bold text-[#1e40af]">{st.label}</div>
                        <div className="text-xs font-semibold text-[#475569]">{st.animalTitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Verified Student Arabic Letters History */}
            <div className="card-3d-playful rounded-[32px] p-6 sm:p-7">
              <h3 className="font-kids text-xl font-bold text-[#0b1b3d]">
                Recent Arabic Letters Sessions · {activeStudent.name}
              </h3>
              {studentAttempts.length === 0 ? (
                <p className="mt-2 text-sm font-medium text-[#475569]">
                  No recorded Arabic Letters challenge sessions yet for {activeStudent.name}. Complete a 10-round challenge or Letter Safari step above to record an attempt.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#dbeafe] font-extrabold uppercase tracking-wider text-[#1e40af]">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Activity</th>
                        <th className="py-2 pr-3">Attempt</th>
                        <th className="py-2 pr-3">Accuracy</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2">Achievement</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eff6ff]">
                      {studentAttempts.slice(0, 12).map((att) => (
                        <tr key={att.id}>
                          <td className="py-2.5 pr-3 tabular-nums text-[#475569]">{att.playedAt}</td>
                          <td className="py-2.5 pr-3 font-bold text-[#0b1b3d]">{att.gameName}</td>
                          <td className="py-2.5 pr-3 tabular-nums text-[#475569]">#{att.attemptNumber || 1}</td>
                          <td className="py-2.5 pr-3 font-extrabold tabular-nums text-[#1e40af]">
                            {att.percentage ?? 100}%
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#0b1b3d]">{att.status}</td>
                          <td className="py-2.5 font-bold text-[#b45309]">{att.achievement || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
