import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Grid3X3,
  Home,
  KeyRound,
  LogIn,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import type { GameAttemptRecord, SessionUser, StudentRecord } from '../types.ts';
import { IslamicWordSearch } from './games/IslamicWordSearch.tsx';
import {
  ArabicSlidingPuzzleGame,
  CatchTheCrabGame,
  SoundPadGame,
  UnlockTheGateGame,
  type QuranEraGameResult,
} from './games/QuranEraGames.tsx';
import { ActiveStudentBanner, StudentSessionGate } from './shared/StudentSessionGate.tsx';
import {
  getGameMuted,
  playCelebrateFanfare,
  playErrorTone,
  playGameTone,
  playPopSound,
  playSuccessChime,
  setGameMuted,
  speakArabicSound,
  stopGameAudio,
} from '../lib/gameAudio.ts';
import worldImg from '../assets/images/student_portal_world_3d_1796813669906.jpg';
import gardenImg from '../assets/images/games_garden_quiz_3d_1796813669564.jpg';
import games3dImg from '../assets/images/games_learning_3d_1796727620774.jpg';
import thumbSoundPad from '../assets/images/thumb_sound_pad_1796972543024.jpg';
import thumbCatchCrab from '../assets/images/thumb_catch_crab_1796972542322.jpg';
import thumbUnlockGate from '../assets/images/thumb_unlock_gate_1796972541667.jpg';
import thumbSlidingPuzzle from '../assets/images/thumb_sliding_puzzle_1796972543825.jpg';
import thumbWordSearch from '../assets/images/about_mission_classroom_3d_1796813669195.jpg';
import thumbDailyDua from '../assets/images/thumb_daily_dua_1796972544359.jpg';
import thumbMemoryCards from '../assets/images/thumb_memory_cards_1796972544841.jpg';
import thumbArabicLetters from '../assets/images/arabic_letters_3d_1796727621372.jpg';

interface LearningGamesProps {
  user: SessionUser;
  logoUrl: string;
  academyName: string;
  clockText: string;
  students: StudentRecord[];
  gameAttempts: GameAttemptRecord[];
  onGameAttempt: (attempt: {
    studentId: number;
    studentName: string;
    activityType: 'Game';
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
  onOpenArabicLetters?: () => void;
  onGoStudentsDir?: () => void;
  onGoHome: () => void;
  onLogout: () => void;
  isGuest?: boolean;
}

type ActiveGame =
  | { kind: 'hub' }
  | { kind: 'soundpad' }
  | { kind: 'crab' }
  | { kind: 'gate' }
  | { kind: 'puzzle' }
  | { kind: 'wordsearch' }
  | { kind: 'duas' }
  | { kind: 'memory' };

interface DuaQuestion {
  occasion: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  distractors: string[];
}

const DUA_QUESTIONS: DuaQuestion[] = [
  {
    occasion: 'Before eating',
    arabic: 'بِسْمِ اللّٰهِ وَعَلَىٰ بَرَكَةِ اللّٰهِ',
    transliteration: 'Bismillahi wa ‘ala barakatillah',
    meaning: 'In the name of Allah and with the blessings of Allah',
    distractors: [
      'Praise be to Allah who gave us food and drink',
      'O Allah, forgive me and open the doors of Your mercy',
      'In Your name, O Allah, I lie down and rise',
    ],
  },
  {
    occasion: 'After finishing a meal',
    arabic: 'الْحَمْدُ لِلّٰهِ الَّذِي أَطْعَمَنَا وَسَقَانَا',
    transliteration: 'Alhamdulillahil-ladhi at‘amana wa saqana',
    meaning: 'Praise be to Allah who fed us and gave us drink',
    distractors: [
      'O Allah, increase me in knowledge',
      'In the name of Allah, I place my trust in Allah',
      'O Allah, make it beneficial rain',
    ],
  },
  {
    occasion: 'Seeking knowledge',
    arabic: 'رَبِّ زِدْنِي عِلْمًا',
    transliteration: 'Rabbi zidni ‘ilma',
    meaning: 'My Lord, increase me in knowledge',
    distractors: [
      'My Lord, have mercy on my parents',
      'Praise be to Allah who gave us life after sleep',
      'O Allah, protect me on this journey',
    ],
  },
  {
    occasion: 'Entering the Masjid',
    arabic: 'اللّٰهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    transliteration: 'Allahumma-ftah li abwaba rahmatik',
    meaning: 'O Allah, open for me the doors of Your mercy',
    distractors: [
      'O Allah, I ask You from Your bounty',
      'Glory be to Allah and all praise is due to Him',
      'In the name of Allah, we enter and leave',
    ],
  },
  {
    occasion: 'Leaving home',
    arabic: 'بِسْمِ اللّٰهِ تَوَكَّلْتُ عَلَى اللّٰهِ',
    transliteration: 'Bismillahi tawakkaltu ‘alallah',
    meaning: 'In the name of Allah, I place my trust in Allah',
    distractors: [
      'O Allah, forgive all my sins',
      'Peace and blessings be upon the Prophet',
      'My Lord, expand my chest for me',
    ],
  },
  {
    occasion: 'Before going to sleep',
    arabic: 'بِاسْمِكَ اللّٰهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismika-llahumma amutu wa ahya',
    meaning: 'In Your name, O Allah, I die (sleep) and I live',
    distractors: [
      'Praise be to Allah who gave us life after death',
      'O Allah, grant us good in this world and the next',
      'My Lord, forgive me and accept my repentance',
    ],
  },
  {
    occasion: 'When it rains',
    arabic: 'اللّٰهُمَّ صَيِّبًا نَافِعًا',
    transliteration: 'Allahumma sayyiban nafi‘a',
    meaning: 'O Allah, make it a beneficial rain',
    distractors: [
      'O Allah, bless us in what You have provided',
      'O Allah, guide me among those You have guided',
      'Glory be to Him who subjected this to us',
    ],
  },
  {
    occasion: 'For parents',
    arabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: 'Rabbir-hamhuma kama rabbayani saghira',
    meaning: 'My Lord, have mercy upon them as they raised me when I was small',
    distractors: [
      'My Lord, make my heart firm upon Your religion',
      'O Allah, help me to remember You and thank You',
      'Praise be to Allah in every condition',
    ],
  },
];

interface MemoryPair {
  id: string;
  arabic: string;
  meaning: string;
}

const MEMORY_PAIRS: MemoryPair[] = [
  { id: 'bismillah', arabic: 'بِسْمِ اللّٰه', meaning: 'In the name of Allah' },
  { id: 'alhamdulillah', arabic: 'الْحَمْدُ لِلّٰه', meaning: 'All praise is for Allah' },
  { id: 'subhanallah', arabic: 'سُبْحَانَ اللّٰه', meaning: 'Glory be to Allah' },
  { id: 'allahuakbar', arabic: 'اللّٰهُ أَكْبَر', meaning: 'Allah is the Greatest' },
  { id: 'mashallah', arabic: 'مَا شَاءَ اللّٰه', meaning: 'As Allah has willed' },
  { id: 'astaghfirullah', arabic: 'أَسْتَغْفِرُ اللّٰه', meaning: 'I seek Allah’s forgiveness' },
  { id: 'iqra', arabic: 'اِقْرَأْ', meaning: 'Read / Recite' },
  { id: 'noor', arabic: 'نُور', meaning: 'Light' },
];

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const LearningGames: React.FC<LearningGamesProps> = ({
  user,
  logoUrl,
  academyName,
  clockText,
  students,
  gameAttempts,
  onGameAttempt,
  onOpenArabicLetters,
  onGoStudentsDir,
  onGoHome,
  onLogout,
  isGuest = false,
}) => {
  const [activeStudent, setActiveStudent] = useState<StudentRecord | null>(null);
  const [active, setActive] = useState<ActiveGame>({ kind: 'hub' });
  const [muted, setMuted] = useState(() => getGameMuted());
  const [sessionStartedAt, setSessionStartedAt] = useState('');

  useEffect(() => {
    return () => {
      stopGameAudio();
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGameMuted(next);
  };

  // ---------------- DUA CHALLENGE ----------------
  const [duaIdx, setDuaIdx] = useState(0);
  const [duaScore, setDuaScore] = useState(0);
  const [duaChoice, setDuaChoice] = useState<string | null>(null);
  const [duaPaused, setDuaPaused] = useState(false);
  const [duaSeed, setDuaSeed] = useState(0);

  const duaDeck = useMemo(() => {
    void duaSeed;
    return shuffle(DUA_QUESTIONS).slice(0, 6);
  }, [duaSeed]);

  const currentDua = duaDeck[duaIdx];
  const duaOptions = useMemo(() => {
    if (!currentDua) return [];
    return shuffle([currentDua.meaning, ...currentDua.distractors]);
  }, [currentDua]);

  const handleDuaPick = (opt: string) => {
    if (duaPaused || duaChoice || !currentDua) return;
    setDuaChoice(opt);
    if (opt === currentDua.meaning) {
      setDuaScore((s) => s + 1);
      playSuccessChime();
    } else {
      playErrorTone();
    }
  };

  const resetDuaGame = () => {
    setDuaIdx(0);
    setDuaScore(0);
    setDuaChoice(null);
    setDuaPaused(false);
    setSessionStartedAt(new Date().toISOString());
    setDuaSeed((s) => s + 1);
  };

  // ---------------- MEMORY CARDS ----------------
  const [pairCount, setPairCount] = useState<6 | 8>(6);
  const [memSeed, setMemSeed] = useState(0);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [memPaused, setMemPaused] = useState(false);
  const [memBusy, setMemBusy] = useState(false);
  const memFlipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (memFlipTimerRef.current) window.clearTimeout(memFlipTimerRef.current);
    };
  }, []);

  interface MemCard {
    uid: number;
    pairId: string;
    kind: 'arabic' | 'meaning';
    text: string;
  }

  const memCards: MemCard[] = useMemo(() => {
    void memSeed;
    const chosen = shuffle(MEMORY_PAIRS).slice(0, pairCount);
    const list: Omit<MemCard, 'uid'>[] = [];
    chosen.forEach((p) => {
      list.push({ pairId: p.id, kind: 'arabic', text: p.arabic });
      list.push({ pairId: p.id, kind: 'meaning', text: p.meaning });
    });
    return shuffle(list).map((c, idx) => ({ ...c, uid: idx }));
  }, [pairCount, memSeed]);

  const memComplete = matchedPairs.length === pairCount;

  useEffect(() => {
    if (active.kind !== 'memory' || memComplete || memPaused) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active.kind, memComplete, memPaused]);

  const resetMemory = (nextPairs?: 6 | 8) => {
    if (memFlipTimerRef.current) window.clearTimeout(memFlipTimerRef.current);
    if (nextPairs) setPairCount(nextPairs);
    setFlippedIds([]);
    setMatchedPairs([]);
    setMoves(0);
    setElapsedSec(0);
    setMemPaused(false);
    setMemBusy(false);
    setSessionStartedAt(new Date().toISOString());
    setMemSeed((s) => s + 1);
  };

  const handleCardFlip = (card: MemCard) => {
    if (!activeStudent || memBusy || memComplete || memPaused) return;
    if (flippedIds.includes(card.uid) || matchedPairs.includes(card.pairId)) return;

    playPopSound();
    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [aId, bId] = nextFlipped;
      const cardA = memCards.find((c) => c.uid === aId);
      const cardB = memCards.find((c) => c.uid === bId);
      if (cardA && cardB && cardA.pairId === cardB.pairId) {
        const nextMatched = [...matchedPairs, cardA.pairId];
        setMatchedPairs(nextMatched);
        setFlippedIds([]);
        if (nextMatched.length === pairCount) {
          playCelebrateFanfare();
          const pct = Math.max(50, 100 - Math.max(0, moves + 1 - pairCount) * 4);
          void onGameAttempt({
            studentId: activeStudent.id,
            studentName: activeStudent.name,
            activityType: 'Game',
            gameName: 'Quranic Memory Cards',
            category: 'Arabic Vocabulary',
            levelLabel: `${pairCount} Pairs`,
            score: pct,
            totalItems: pairCount,
            correctItems: pairCount,
            percentage: pct,
            status: 'completed',
            durationSec: Math.max(1, elapsedSec),
            achievement: `${pairCount} pairs in ${moves + 1} moves`,
            startedAt: sessionStartedAt || new Date().toISOString(),
            completedAt: new Date().toISOString(),
          });
        } else {
          playSuccessChime();
        }
      } else {
        setMemBusy(true);
        if (memFlipTimerRef.current) window.clearTimeout(memFlipTimerRef.current);
        memFlipTimerRef.current = window.setTimeout(() => {
          setFlippedIds([]);
          setMemBusy(false);
        }, 720);
      }
    }
  };

  const studentGameHistory = useMemo(() => {
    if (!activeStudent) return [];
    return gameAttempts.filter(
      (g) =>
        (activeStudent.id === 0 ? g.studentId === null : g.studentId === activeStudent.id) &&
        g.activityType !== 'Arabic Letters'
    );
  }, [gameAttempts, activeStudent]);

  const handleQuranEraComplete = (res: QuranEraGameResult) => {
    if (!activeStudent) return;
    void onGameAttempt({
      studentId: activeStudent.id,
      studentName: activeStudent.name,
      activityType: 'Game',
      gameName: res.gameName,
      category: res.category,
      levelLabel: res.levelLabel,
      score: res.score,
      totalItems: res.totalItems,
      correctItems: res.correctItems,
      percentage: res.percentage,
      status: 'completed',
      durationSec: res.durationSec,
      achievement: res.achievement,
      startedAt: sessionStartedAt || new Date().toISOString(),
      completedAt: new Date().toISOString(),
    });
  };

  if (active.kind === 'wordsearch' && activeStudent) {
    return (
      <IslamicWordSearch
        playTone={playGameTone}
        studentBadge={
          <span className="text-xs font-bold text-[#0b1b3d]">
            Player: <span className="text-[#9a6b00]">{activeStudent.name}</span>
          </span>
        }
        onComplete={(durationSec) => {
          void onGameAttempt({
            studentId: activeStudent.id,
            studentName: activeStudent.name,
            activityType: 'Game',
            gameName: 'Islamic Word Search',
            category: 'Islamic Vocabulary',
            levelLabel: '12 Words Grid',
            score: 100,
            totalItems: 12,
            correctItems: 12,
            percentage: 100,
            status: 'completed',
            durationSec,
            achievement: 'Word Search Master (12/12)',
            startedAt: sessionStartedAt || new Date().toISOString(),
            completedAt: new Date().toISOString(),
          });
        }}
        onExit={() => setActive({ kind: 'hub' })}
      />
    );
  }

  const bgClass =
    active.kind === 'duas'
      ? 'bg-islamic-garden'
      : active.kind === 'memory'
        ? 'bg-islamic-memory tile-geometric-pattern'
        : 'bg-quran-era-world';

  const switchStudentHandler =
    user.role === 'member' || user.role === 'student'
      ? undefined
      : () => {
          setActiveStudent(null);
          setActive({ kind: 'hub' });
        };

  const gameCatalog = [
    {
      key: 'soundpad' as const,
      title: 'Arabic Fatha Sound Pad',
      category: 'QuranEra Phonics Studio',
      desc: 'Tap illuminated 3D vowel pads (بَ تَ ثَ جَ) in Free Play or match spoken Fatha sounds across 8 rounds.',
      cta: 'Play Sound Pad',
      img: thumbSoundPad,
      icon: Volume2,
      badgeBg: 'bg-[#1e40af]',
      btnCls: 'bg-[#0b1b3d] text-white hover:bg-[#16306a]',
      accentText: 'text-[#1e40af]',
      onLaunch: () => {
        setSessionStartedAt(new Date().toISOString());
        setActive({ kind: 'soundpad' });
      },
    },
    {
      key: 'crab' as const,
      title: 'Catch the Crab',
      category: 'Coastal Arcade',
      desc: 'Listen to the target Arabic letter and tap the moving coastal crab carrying it before it slips past the shore!',
      cta: 'Play Catch the Crab',
      img: thumbCatchCrab,
      icon: Waves,
      badgeBg: 'bg-[#0284c7]',
      btnCls: 'bg-[#1e40af] text-white hover:bg-[#1d4ed8]',
      accentText: 'text-[#0284c7]',
      onLaunch: () => {
        setSessionStartedAt(new Date().toISOString());
        setActive({ kind: 'crab' });
      },
    },
    {
      key: 'gate' as const,
      title: 'Unlock the Gate · Letter Joiner',
      category: 'Word Joining Quest',
      desc: 'Complete 6 Quranic words by selecting the right initial, medial, or final joined Arabic letter form.',
      cta: 'Unlock Palace Gates',
      img: thumbUnlockGate,
      icon: KeyRound,
      badgeBg: 'bg-[#d4a437]',
      btnCls: 'bg-gold-gradient text-[#0b1b3d] hover:brightness-95',
      accentText: 'text-[#b45309]',
      onLaunch: () => {
        setSessionStartedAt(new Date().toISOString());
        setActive({ kind: 'gate' });
      },
    },
    {
      key: 'puzzle' as const,
      title: 'Arabic 3D Sliding Puzzle',
      category: '3D Alphabet Brain Teaser',
      desc: 'Slide tactile 3D tiles on a 3×3 Royal Navy grid to arrange Arabic letters أ through د in order.',
      cta: 'Solve 3D Puzzle',
      img: thumbSlidingPuzzle,
      icon: Grid3X3,
      badgeBg: 'bg-[#16306a]',
      btnCls: 'bg-[#0b1b3d] text-white hover:bg-[#16306a]',
      accentText: 'text-[#1e40af]',
      onLaunch: () => {
        setSessionStartedAt(new Date().toISOString());
        setActive({ kind: 'puzzle' });
      },
    },
    {
      key: 'wordsearch' as const,
      title: 'Islamic Word Search',
      category: 'Library Manuscript Puzzle',
      desc: 'Locate 12 foundational Islamic terms like Quran, Salah, Zakat, Taqwa, and Jannah inside an interactive 12×12 board.',
      cta: 'Start Word Search',
      img: thumbWordSearch,
      icon: Search,
      badgeBg: 'bg-[#d97706]',
      btnCls: 'bg-[#d97706] text-white hover:bg-[#b45309]',
      accentText: 'text-[#b45309]',
      onLaunch: () => {
        setSessionStartedAt(new Date().toISOString());
        setActive({ kind: 'wordsearch' });
      },
    },
    {
      key: 'duas' as const,
      title: 'Daily Dua Challenge',
      category: 'Starlight Sanctuary',
      desc: 'Match authentic daily Arabic duas with their occasions and meanings inside the academy sanctuary.',
      cta: 'Start Dua Challenge',
      img: thumbDailyDua,
      icon: BookOpen,
      badgeBg: 'bg-[#2563eb]',
      btnCls: 'bg-[#1e40af] text-white hover:bg-[#1e3a8a]',
      accentText: 'text-[#1e40af]',
      onLaunch: () => {
        resetDuaGame();
        setActive({ kind: 'duas' });
      },
    },
    {
      key: 'memory' as const,
      title: 'Quranic Memory Cards',
      category: 'Geometric Tile Pavilion',
      desc: 'Flip illustrated 3D tiles to pair essential Arabic phrases and Quranic words with their English translations.',
      cta: 'Start Memory Game',
      img: thumbMemoryCards,
      icon: Gamepad2,
      badgeBg: 'bg-[#4338ca]',
      btnCls: 'bg-[#4338ca] text-white hover:bg-[#312e81]',
      accentText: 'text-[#4338ca]',
      onLaunch: () => {
        resetMemory(6);
        setActive({ kind: 'memory' });
      },
    },
  ];

  return (
    <div className={`${bgClass} relative min-h-screen overflow-hidden text-[#0b1b3d]`}>
      {active.kind === 'duas' && (
        <img
          src={gardenImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
      )}
      {(active.kind === 'hub' || !activeStudent) && (
        <img
          src={worldImg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
        />
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#d4a437]/25 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {active.kind !== 'hub' && (
              <button
                type="button"
                onClick={() => setActive({ kind: 'hub' })}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:bg-[#dbeafe] whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#1e40af]" />
                Games Lobby
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <img
                src={logoUrl}
                alt={academyName}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full border-2 border-[#d4a437] object-cover"
              />
              <div>
                <div className="font-kids text-lg font-bold leading-tight text-[#0b1b3d]">
                  {academyName} · Educational Games
                </div>
                <div className="text-[11px] font-semibold text-[#1e40af]">
                  {user.name} · {clockText}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e8f0] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] whitespace-nowrap"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-[#d04a3f]" /> : <Volume2 className="h-3.5 w-3.5 text-[#1e40af]" />}
              {muted ? 'Muted' : 'Sound On'}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#e4e8f0] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af] whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5 text-[#1e40af]" />
              {isGuest ? 'Academy Home' : 'Learning Hub'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap ${
                isGuest
                  ? 'border-[#bfdbfe] bg-[#eff6ff] text-[#0b1b3d] hover:bg-[#dbeafe]'
                  : 'border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]'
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
                  Log out
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {!activeStudent ? (
        <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <StudentSessionGate
            user={user}
            students={students}
            moduleTitle="Educational Games Studio"
            moduleSubtitle="Select and confirm the student first so every game score, time duration, and achievement unlocks cleanly."
            heroImage={games3dImg}
            onConfirmStudent={(stu) => setActiveStudent(stu)}
            onGoBack={onGoHome}
            onGoStudentsDir={onGoStudentsDir}
          />
        </main>
      ) : active.kind === 'hub' ? (
        <main className="relative z-10 mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Educational Games"
            onSwitchStudent={switchStudentHandler}
          />

          {/* Featured 3D Games Landing Hero */}
          <div className="card-3d-playful grid items-center gap-6 overflow-hidden rounded-[32px] p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-extrabold uppercase tracking-[1.8px] text-[#1e40af]">
                Interactive Islamic &amp; QuranEra Adventure World
              </p>
              <h1 className="font-kids mt-1.5 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
                Play, Solve Puzzles &amp; Earn Achievements!
              </h1>
              <p className="mt-2 max-w-xl text-sm text-[#475569]">
                Explore joyful 3D phonics adventures, brain-training Arabic tile puzzles, and Islamic challenges for{' '}
                <strong className="text-[#0b1b3d]">{activeStudent.name}</strong> ({studentGameHistory.filter((g) => g.status === 'completed').length} completed sessions).
              </p>
              {onOpenArabicLetters && (
                <button
                  type="button"
                  onClick={onOpenArabicLetters}
                  className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#bfdbfe] bg-[#eff6ff] px-4 py-2.5 text-xs font-extrabold text-[#1e40af] transition hover:bg-[#dbeafe]"
                >
                  <Sparkles className="h-4 w-4 text-[#d4a437]" />
                  Open Arabic Letters Safari Adventure →
                </button>
              )}
            </div>
            <div className="lg:col-span-5">
              <img
                src={games3dImg}
                alt="Educational Islamic Games"
                className="aspect-[4/3] w-full rounded-2xl border-2 border-white object-cover shadow-md"
              />
            </div>
          </div>

          {/* 3D Thumbnail Illustrated Games Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gameCatalog.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.key}
                  className="card-3d-playful card-3d-hover group flex flex-col overflow-hidden rounded-[28px]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0b1b3d]">
                    <img
                      src={card.img}
                      alt={card.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07132e]/55 via-transparent to-transparent" />
                    <div
                      className={`absolute bottom-3 left-3 grid h-10 w-10 place-items-center rounded-xl border border-white/40 ${card.badgeBg} text-white shadow-lg`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <p className={`text-xs font-extrabold uppercase tracking-wider ${card.accentText}`}>
                      {card.category}
                    </p>
                    <h2 className="font-kids mt-1 text-2xl font-bold text-[#0b1b3d]">
                      {card.title}
                    </h2>
                    <p className="mt-2 flex-1 text-sm text-[#475569]">{card.desc}</p>
                    <button
                      type="button"
                      onClick={card.onLaunch}
                      className={`font-kids mt-5 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-md transition ${card.btnCls}`}
                    >
                      <Play className="h-4 w-4 text-[#fde047]" />
                      {card.cta}
                    </button>
                  </div>
                </article>
              );
            })}

            {onOpenArabicLetters && (
              <article className="card-3d-playful card-3d-hover group flex flex-col overflow-hidden rounded-[28px]">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0b1b3d]">
                  <img
                    src={thumbArabicLetters}
                    alt="Arabic Letters Safari & Soundboard"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07132e]/55 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 grid h-10 w-10 place-items-center rounded-xl border border-white/40 bg-[#0ea5e9] text-white shadow-lg">
                    <Sparkles className="h-5 w-5" />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0284c7]">
                    28 Huroof &amp; Animal Safari
                  </p>
                  <h2 className="font-kids mt-1 text-2xl font-bold text-[#0b1b3d]">
                    Arabic Letter Safari Map
                  </h2>
                  <p className="mt-2 flex-1 text-sm text-[#475569]">
                    Explore all 28 Arabic letters with Balloon Pop, Frog Jump lily pads, and Treasure trails.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenArabicLetters}
                    className="font-kids mt-5 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#0284c7] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#0369a1]"
                  >
                    <Play className="h-4 w-4 text-[#fde047]" />
                    Open Letter Safari
                  </button>
                </div>
              </article>
            )}
          </div>

          {/* Verified Game History */}
          <div className="card-3d-playful rounded-[28px] p-6">
            <h3 className="font-kids text-xl font-bold text-[#0b1b3d]">
              Recent Game History · {activeStudent.name}
            </h3>
            {studentGameHistory.length === 0 ? (
              <p className="mt-2 text-sm text-[#475569]">
                No completed educational game records yet for {activeStudent.name}. Finish any game above to log a session.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e4e8f0] font-bold uppercase tracking-wider text-[#5b6b8f]">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Game</th>
                      <th className="py-2 pr-3">Attempt</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2 pr-3">Duration</th>
                      <th className="py-2">Achievement</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f4fb]">
                    {studentGameHistory.slice(0, 12).map((g) => (
                      <tr key={g.id}>
                        <td className="py-2.5 pr-3 tabular-nums text-[#5b6b8f]">{g.playedAt}</td>
                        <td className="py-2.5 pr-3 font-bold text-[#0b1b3d]">{g.gameName}</td>
                        <td className="py-2.5 pr-3 tabular-nums text-[#5b6b8f]">#{g.attemptNumber || 1}</td>
                        <td className="py-2.5 pr-3 font-bold tabular-nums text-[#1e40af]">
                          {g.percentage ?? g.score}%
                        </td>
                        <td className="py-2.5 pr-3 tabular-nums text-[#5b6b8f]">{g.durationSec}s</td>
                        <td className="py-2.5 font-semibold text-[#b45309]">{g.achievement || 'Completed'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      ) : active.kind === 'soundpad' ? (
        <main className="relative z-10 mx-auto max-w-4xl space-y-5 px-5 py-8">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Arabic Fatha Sound Pad"
            onSwitchStudent={switchStudentHandler}
          />
          <SoundPadGame
            studentName={activeStudent.name}
            playTone={playGameTone}
            onComplete={handleQuranEraComplete}
            onBackToLobby={() => setActive({ kind: 'hub' })}
          />
        </main>
      ) : active.kind === 'crab' ? (
        <main className="relative z-10 mx-auto max-w-4xl space-y-5 px-5 py-8">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Catch the Crab"
            onSwitchStudent={switchStudentHandler}
          />
          <CatchTheCrabGame
            studentName={activeStudent.name}
            playTone={playGameTone}
            onComplete={handleQuranEraComplete}
            onBackToLobby={() => setActive({ kind: 'hub' })}
          />
        </main>
      ) : active.kind === 'gate' ? (
        <main className="relative z-10 mx-auto max-w-4xl space-y-5 px-5 py-8">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Unlock the Gate"
            onSwitchStudent={switchStudentHandler}
          />
          <UnlockTheGateGame
            studentName={activeStudent.name}
            playTone={playGameTone}
            onComplete={handleQuranEraComplete}
            onBackToLobby={() => setActive({ kind: 'hub' })}
          />
        </main>
      ) : active.kind === 'puzzle' ? (
        <main className="relative z-10 mx-auto max-w-4xl space-y-5 px-5 py-8">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Arabic 3D Sliding Puzzle"
            onSwitchStudent={switchStudentHandler}
          />
          <ArabicSlidingPuzzleGame
            studentName={activeStudent.name}
            playTone={playGameTone}
            onComplete={handleQuranEraComplete}
            onBackToLobby={() => setActive({ kind: 'hub' })}
          />
        </main>
      ) : active.kind === 'duas' ? (
        <main className="relative z-10 mx-auto max-w-4xl space-y-5 px-5 py-8">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Daily Dua Challenge"
            onSwitchStudent={switchStudentHandler}
          />
          <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] pb-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
                  Starlight Islamic Sanctuary
                </div>
                <h2 className="font-kids text-3xl font-bold text-[#0b1b3d]">Daily Dua Challenge</h2>
                <p className="text-xs text-[#475569]">
                  Match each daily supplication to its English meaning
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDuaPaused((p) => !p)}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
                >
                  {duaPaused ? <Play className="h-3.5 w-3.5 text-[#1e40af]" /> : <Pause className="h-3.5 w-3.5 text-[#1e40af]" />}
                  {duaPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={resetDuaGame}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d] hover:border-[#1e40af]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#1e40af]" />
                  Restart
                </button>
              </div>
            </div>

            {duaIdx >= duaDeck.length ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#dbeafe] text-[#1e40af]">
                  <Award className="h-8 w-8" />
                </div>
                <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">
                  MashaAllah! Saved for {activeStudent.name}!
                </h3>
                <p className="mt-2 text-base text-[#475569] tabular-nums">
                  Answered <b>{duaScore}</b> out of <b>{duaDeck.length}</b> duas correctly ({Math.round((duaScore / duaDeck.length) * 100)}%)
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetDuaGame}
                    className="font-kids inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white shadow-md"
                  >
                    <RotateCcw className="h-4 w-4 text-[#fde047]" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setActive({ kind: 'hub' })}
                    className="min-h-[44px] cursor-pointer rounded-2xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d]"
                  >
                    Games Lobby
                  </button>
                </div>
              </div>
            ) : duaPaused ? (
              <div className="rounded-3xl border-2 border-dashed border-[#bfdbfe] bg-[#eff6ff] py-14 text-center">
                <p className="font-kids text-2xl font-bold text-[#0b1b3d]">Dua Challenge Paused</p>
                <button
                  type="button"
                  onClick={() => setDuaPaused(false)}
                  className="font-kids mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4 text-[#fde047]" />
                  Resume Challenge
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-3 flex items-center justify-between text-xs font-bold text-[#1e40af] tabular-nums">
                  <span>
                    Dua {duaIdx + 1} of {duaDeck.length}
                  </span>
                  <span>Score: {duaScore}</span>
                </div>

                <div className="mb-5 h-3 overflow-hidden rounded-full bg-[#dbeafe]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#1e40af] to-[#facc15] transition-all duration-300"
                    style={{ width: `${Math.round(((duaIdx + (duaChoice ? 1 : 0)) / duaDeck.length) * 100)}%` }}
                  />
                </div>

                <div className="mb-6 rounded-3xl bg-gradient-to-br from-[#07132e] via-[#0b1b3d] to-[#16306a] px-6 py-7 text-center text-white shadow-lg">
                  <div className="text-xs font-bold tracking-wider text-[#fde047] uppercase">
                    Occasion · {currentDua.occasion}
                  </div>
                  <div dir="rtl" className="font-arabic mt-3 text-3xl leading-relaxed font-bold text-white sm:text-4xl">
                    {currentDua.arabic}
                  </div>
                  <div className="mt-2 text-sm italic text-[#dbeafe]">
                    {currentDua.transliteration}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakArabicSound(currentDua.arabic, currentDua.transliteration)}
                    className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-4 py-1.5 text-xs font-bold text-[#fde047] hover:bg-white/25"
                  >
                    <Volume2 className="h-4 w-4" />
                    Listen to Dua
                  </button>
                </div>

                <div className="grid gap-3">
                  {duaOptions.map((opt) => {
                    const isPicked = duaChoice === opt;
                    const isCorrect = opt === currentDua.meaning;
                    let cls =
                      'border-[#cbd5e1] bg-white text-[#1d2b53] hover:border-[#1e40af] hover:bg-[#eff6ff]';
                    if (duaChoice) {
                      if (isCorrect) {
                        cls = 'border-[#16a34a] bg-[#dcfce7] text-[#14532d]';
                      } else if (isPicked) {
                        cls = 'border-[#dc2626] bg-[#fee2e2] text-[#991b1b]';
                      } else {
                        cls = 'border-[#e2e8f0] bg-white text-[#64748b] opacity-60';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleDuaPick(opt)}
                        className={`min-h-[48px] cursor-pointer rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-semibold transition ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {duaChoice && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3 text-sm">
                    <span className="font-semibold text-[#0b1b3d]">
                      {duaChoice === currentDua.meaning
                        ? 'MashaAllah! Correct answer.'
                        : `Correct meaning: ${currentDua.meaning}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (duaIdx + 1 === duaDeck.length) {
                          playCelebrateFanfare();
                          const started = sessionStartedAt || new Date().toISOString();
                          const durationSec = Math.max(
                            5,
                            Math.round((Date.now() - new Date(started).getTime()) / 1000)
                          );
                          const pct = Math.round((duaScore / duaDeck.length) * 100);
                          void onGameAttempt({
                            studentId: activeStudent.id,
                            studentName: activeStudent.name,
                            activityType: 'Game',
                            gameName: 'Daily Dua Challenge',
                            category: 'Islamic Studies',
                            levelLabel: '6 Duas',
                            score: pct,
                            totalItems: duaDeck.length,
                            correctItems: duaScore,
                            percentage: pct,
                            status: 'completed',
                            durationSec,
                            achievement: `${duaScore}/${duaDeck.length} Duas`,
                            startedAt: started,
                            completedAt: new Date().toISOString(),
                          });
                        }
                        setDuaChoice(null);
                        setDuaIdx((i) => i + 1);
                      }}
                      className="font-kids min-h-[40px] cursor-pointer rounded-xl bg-[#0b1b3d] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#16306a]"
                    >
                      {duaIdx + 1 === duaDeck.length ? 'Finish & Save' : 'Next Dua →'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      ) : (
        <main className="relative z-10 mx-auto max-w-4xl space-y-5 px-5 py-8">
          <ActiveStudentBanner
            student={activeStudent}
            activityLabel="Quranic Memory Cards"
            onSwitchStudent={switchStudentHandler}
          />
          <div className="card-3d-playful rounded-[32px] p-6 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#dbeafe] pb-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
                  Geometric Tile Pavilion
                </div>
                <h2 className="font-kids text-3xl font-bold text-[#0b1b3d]">
                  Quranic Memory Cards
                </h2>
                <p className="text-xs text-[#475569]">
                  Match each Arabic phrase or word with its English meaning
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => resetMemory(6)}
                  className={`min-h-[42px] cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold ${
                    pairCount === 6
                      ? 'bg-[#0b1b3d] text-white shadow-sm'
                      : 'bg-[#eff6ff] text-[#1e40af]'
                  }`}
                >
                  6 Pairs
                </button>
                <button
                  type="button"
                  onClick={() => resetMemory(8)}
                  className={`min-h-[42px] cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold ${
                    pairCount === 8
                      ? 'bg-[#0b1b3d] text-white shadow-sm'
                      : 'bg-[#eff6ff] text-[#1e40af]'
                  }`}
                >
                  8 Pairs
                </button>
                <button
                  type="button"
                  onClick={() => setMemPaused((p) => !p)}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d]"
                >
                  {memPaused ? <Play className="h-3.5 w-3.5 text-[#1e40af]" /> : <Pause className="h-3.5 w-3.5 text-[#1e40af]" />}
                  {memPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => resetMemory()}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#1e40af]" />
                  New Board
                </button>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#1e40af] tabular-nums">
              <span>
                Matched: {matchedPairs.length} / {pairCount}
              </span>
              <span>
                Moves: {moves} · Time: {elapsedSec}s
              </span>
            </div>

            <div className="mb-5 h-3 overflow-hidden rounded-full bg-[#dbeafe]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0b1b3d] via-[#2563eb] to-[#facc15] transition-all duration-300"
                style={{ width: `${Math.round((matchedPairs.length / pairCount) * 100)}%` }}
              />
            </div>

            {memComplete ? (
              <div className="py-10 text-center">
                <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-[#dbeafe] text-[#1e40af]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">
                  MashaAllah! Saved for {activeStudent.name}!
                </h3>
                <p className="mt-2 text-base text-[#475569] tabular-nums">
                  Completed {pairCount} pairs in <b>{moves}</b> moves and <b>{elapsedSec}s</b>
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => resetMemory()}
                    className="font-kids inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white shadow-md"
                  >
                    <RotateCcw className="h-4 w-4 text-[#fde047]" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setActive({ kind: 'hub' })}
                    className="min-h-[44px] cursor-pointer rounded-2xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d]"
                  >
                    Games Lobby
                  </button>
                </div>
              </div>
            ) : memPaused ? (
              <div className="rounded-3xl border-2 border-dashed border-[#bfdbfe] bg-[#eff6ff] py-14 text-center">
                <p className="font-kids text-2xl font-bold text-[#0b1b3d]">Memory Board Paused</p>
                <button
                  type="button"
                  onClick={() => setMemPaused(false)}
                  className="font-kids mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-6 py-2.5 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4 text-[#fde047]" />
                  Resume Board
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {memCards.map((card) => {
                  const isMatched = matchedPairs.includes(card.pairId);
                  const isOpen = isMatched || flippedIds.includes(card.uid);
                  return (
                    <button
                      key={card.uid}
                      type="button"
                      onClick={() => handleCardFlip(card)}
                      className={`grid min-h-[110px] cursor-pointer place-items-center rounded-2xl border-2 border-b-4 p-3 text-center transition duration-200 ${
                        isMatched
                          ? 'scale-[0.98] border-[#1e40af] bg-[#dbeafe] text-[#0b1b3d]'
                          : isOpen
                            ? 'scale-[1.02] border-[#f59e0b] bg-[#fffbeb] text-[#0b1b3d]'
                            : 'border-[#07132e] bg-gradient-to-br from-[#07132e] via-[#0b1b3d] to-[#1e40af] text-[#fef08a] hover:scale-[1.03]'
                      }`}
                    >
                      {isOpen ? (
                        <span
                          dir={card.kind === 'arabic' ? 'rtl' : 'ltr'}
                          className={
                            card.kind === 'arabic'
                              ? 'font-arabic text-2xl font-bold sm:text-3xl'
                              : 'text-xs leading-snug font-bold sm:text-sm'
                          }
                        >
                          {card.text}
                        </span>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <Sparkles className="h-5 w-5 text-[#fde047]" />
                          <span className="font-kids text-sm font-bold tracking-wider text-white">
                            AQA
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
};
