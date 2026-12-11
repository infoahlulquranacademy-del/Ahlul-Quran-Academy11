import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import classroomImg from '../../assets/images/about_mission_classroom_3d_1796813669195.jpg';
import {
  getGameMuted,
  playCelebrateFanfare,
  playErrorTone,
  playPopSound,
  playSuccessChime,
  setGameMuted,
} from '../../lib/gameAudio.ts';

interface WordEntry {
  word: string;
  meaning: string;
  color: string;
}

const ISLAMIC_WORDS: WordEntry[] = [
  { word: 'QURAN', meaning: 'The Book of Allah', color: 'bg-[#fde68a] text-[#0b1b3d]' },
  { word: 'SALAH', meaning: 'Prayer', color: 'bg-[#bbf7d0] text-[#065f46]' },
  { word: 'ZAKAT', meaning: 'Charity', color: 'bg-[#fbcfe8] text-[#831843]' },
  { word: 'HAJJ', meaning: 'Pilgrimage', color: 'bg-[#bae6fd] text-[#0c4a6e]' },
  { word: 'SAWM', meaning: 'Fasting', color: 'bg-[#ddd6fe] text-[#4c1d95]' },
  { word: 'IMAN', meaning: 'Faith', color: 'bg-[#fed7aa] text-[#7c2d12]' },
  { word: 'MASJID', meaning: 'Mosque', color: 'bg-[#a7f3d0] text-[#064e3b]' },
  { word: 'KAABA', meaning: 'House of Allah', color: 'bg-[#fef08a] text-[#713f12]' },
  { word: 'DUA', meaning: 'Supplication', color: 'bg-[#c7d2fe] text-[#312e81]' },
  { word: 'SABR', meaning: 'Patience', color: 'bg-[#fecdd3] text-[#881337]' },
  { word: 'TAQWA', meaning: 'God-consciousness', color: 'bg-[#99f6e4] text-[#134e4a]' },
  { word: 'JANNAH', meaning: 'Paradise', color: 'bg-[#e9d5ff] text-[#581c87]' },
];

const GRID_SIZE = 12;

const DIRECTIONS: Array<[number, number]> = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, -1],
  [1, -1],
  [-1, 1],
];

interface PlacedWord {
  word: string;
  cells: Array<[number, number]>;
}

function generatePuzzle(): { grid: string[][]; placements: PlacedWord[] } {
  const grid: string[][] = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => '')
  );
  const placements: PlacedWord[] = [];

  const sortedWords = [...ISLAMIC_WORDS].sort((a, b) => b.word.length - a.word.length);

  for (const item of sortedWords) {
    const word = item.word;
    let placed = false;

    for (let attempt = 0; attempt < 250 && !placed; attempt++) {
      const [dr, dc] = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const startR = Math.floor(Math.random() * GRID_SIZE);
      const startC = Math.floor(Math.random() * GRID_SIZE);
      const endR = startR + dr * (word.length - 1);
      const endC = startC + dc * (word.length - 1);

      if (endR < 0 || endR >= GRID_SIZE || endC < 0 || endC >= GRID_SIZE) continue;

      let fits = true;
      const cells: Array<[number, number]> = [];
      for (let i = 0; i < word.length; i++) {
        const r = startR + dr * i;
        const c = startC + dc * i;
        const cur = grid[r][c];
        if (cur !== '' && cur !== word[i]) {
          fits = false;
          break;
        }
        cells.push([r, c]);
      }

      if (fits) {
        cells.forEach(([r, c], idx) => {
          grid[r][c] = word[idx];
        });
        placements.push({ word, cells });
        placed = true;
      }
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
  }

  return { grid, placements };
}

function cellsBetween(a: [number, number], b: [number, number]): Array<[number, number]> | null {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return [a];
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const stepR = Math.sign(dr);
  const stepC = Math.sign(dc);
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    out.push([a[0] + stepR * i, a[1] + stepC * i]);
  }
  return out;
}

interface IslamicWordSearchProps {
  playTone: (freq: number, durationMs?: number, type?: OscillatorType) => void;
  studentBadge?: React.ReactNode;
  onComplete?: (durationSec: number) => void;
  onExit: () => void;
}

export const IslamicWordSearch: React.FC<IslamicWordSearchProps> = ({
  studentBadge,
  onComplete,
  onExit,
}) => {
  const [seed, setSeed] = useState(0);
  const [firstCell, setFirstCell] = useState<[number, number] | null>(null);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(() => getGameMuted());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintCellKey, setHintCellKey] = useState<string | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const puzzle = useMemo(() => {
    void seed;
    return generatePuzzle();
  }, [seed]);

  const allFound = foundWords.length === ISLAMIC_WORDS.length;

  useEffect(() => {
    if (paused || allFound) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, allFound]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const foundCellColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const word of foundWords) {
      const entry = ISLAMIC_WORDS.find((w) => w.word === word);
      const placed = puzzle.placements.find((p) => p.word === word);
      if (entry && placed) {
        for (const [r, c] of placed.cells) {
          map.set(`${r},${c}`, entry.color);
        }
      }
    }
    return map;
  }, [foundWords, puzzle]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGameMuted(next);
  };

  const triggerHint = () => {
    if (paused || allFound) return;
    const unfound = puzzle.placements.find((p) => !foundWords.includes(p.word));
    if (!unfound || unfound.cells.length === 0) return;
    const [hr, hc] = unfound.cells[0];
    setHintCellKey(`${hr},${hc}`);
    playPopSound();
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintCellKey(null), 2200);
  };

  const handleCellTap = (r: number, c: number) => {
    if (paused || allFound) return;
    if (!firstCell) {
      setFirstCell([r, c]);
      playPopSound();
      return;
    }

    if (firstCell[0] === r && firstCell[1] === c) {
      setFirstCell(null);
      return;
    }

    const line = cellsBetween(firstCell, [r, c]);
    if (!line) {
      setFirstCell([r, c]);
      playErrorTone();
      return;
    }

    const letters = line.map(([lr, lc]) => puzzle.grid[lr][lc]).join('');
    const reversed = letters.split('').reverse().join('');

    const matched = ISLAMIC_WORDS.find(
      (item) => !foundWords.includes(item.word) && (item.word === letters || item.word === reversed)
    );

    if (matched) {
      const nextFound = [...foundWords, matched.word];
      setFoundWords(nextFound);
      setFirstCell(null);
      setHintCellKey(null);
      const finished = nextFound.length === ISLAMIC_WORDS.length;
      if (finished) {
        playCelebrateFanfare();
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete?.(Math.max(5, elapsedSec));
        }
      } else {
        playSuccessChime();
      }
    } else {
      setFirstCell(null);
      playErrorTone();
    }
  };

  const resetPuzzle = () => {
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    setFoundWords([]);
    setFirstCell(null);
    setHintCellKey(null);
    setPaused(false);
    setElapsedSec(0);
    completedRef.current = false;
    setSeed((s) => s + 1);
  };

  return (
    <div className="bg-islamic-classroom relative min-h-screen overflow-hidden px-4 py-6 text-[#0b1b3d]">
      <img
        src={classroomImg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#d97706]/20 to-transparent" />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Top Navigation Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-[#fde68a] bg-white px-4 py-2 text-xs font-bold text-[#0b1b3d] shadow-sm transition hover:border-[#d97706] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-[#d97706]" />
            Games Lobby
          </button>

          <div className="rounded-2xl border border-[#fde68a] bg-white/95 px-4 py-2 shadow-xs">
            {studentBadge}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={triggerHint}
              disabled={paused || allFound}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border border-[#fde68a] bg-[#fef9c3] px-3.5 py-2 text-xs font-extrabold text-[#92400e] shadow-xs hover:brightness-95 disabled:opacity-50"
            >
              <Lightbulb className="h-4 w-4 text-[#d97706]" />
              Hint
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border border-[#fde68a] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b1b3d] shadow-xs"
            >
              {paused ? <Play className="h-4 w-4 text-[#d97706]" /> : <Pause className="h-4 w-4 text-[#d97706]" />}
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border border-[#fde68a] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0b1b3d] shadow-xs"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#d04a3f]" /> : <Volume2 className="h-4 w-4 text-[#1e40af]" />}
              {muted ? 'Muted' : 'Sound'}
            </button>
            <div className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#facc15] bg-white px-4 py-2 text-xs font-extrabold text-[#b45309] shadow-sm tabular-nums sm:text-sm">
              <Star className="h-4 w-4 fill-[#facc15] text-[#d97706]" />
              {foundWords.length}/{ISLAMIC_WORDS.length} · {elapsedSec}s
            </div>
          </div>
        </div>

        <div className="mt-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#fef3c7] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#92400e]">
            <BookOpen className="h-3.5 w-3.5" />
            Islamic Library Word Adventure
          </div>
          <h1 className="font-kids mt-2 flex items-center justify-center gap-2.5 text-4xl font-bold text-[#78350f] sm:text-5xl">
            <Search className="h-8 w-8 text-[#d97706]" />
            Islamic Word Search
          </h1>
          <p className="mt-1.5 text-xs font-semibold text-[#92400e] sm:text-sm">
            Tap the first letter of a word, then its last letter. Words go across, down, diagonal and backwards!
          </p>
        </div>

        {allFound && (
          <div className="mx-auto mt-5 flex max-w-xl flex-wrap items-center justify-center gap-3 rounded-3xl border-2 border-[#10b981] bg-[#ecfdf5] px-6 py-4 text-center shadow-lg">
            <Sparkles className="h-6 w-6 text-[#059669]" />
            <span className="font-kids text-base font-bold text-[#065f46]">
              MashaAllah! You discovered all 12 Islamic words in {elapsedSec}s!
            </span>
            <button
              type="button"
              onClick={resetPuzzle}
              className="min-h-[40px] cursor-pointer rounded-full bg-[#059669] px-5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#047857]"
            >
              Play New Grid
            </button>
          </div>
        )}

        {/* Main 2-Zone Puzzle Layout */}
        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[1fr_300px]">
          <div className="relative flex justify-center">
            <div className="relative w-full max-w-[560px] rounded-[30px] border-4 border-[#92400e] bg-gradient-to-br from-[#78350f] via-[#92400e] to-[#b45309] p-3.5 shadow-[0_22px_48px_rgba(120,53,15,0.3)] sm:p-4">
              <div className="grid grid-cols-12 gap-1.5">
                {puzzle.grid.map((row, r) =>
                  row.map((letter, c) => {
                    const key = `${r},${c}`;
                    const isFirst = firstCell?.[0] === r && firstCell?.[1] === c;
                    const isHint = hintCellKey === key;
                    const foundCls = foundCellColors.get(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleCellTap(r, c)}
                        className={`aspect-square min-h-[28px] cursor-pointer rounded-lg text-xs font-extrabold shadow-xs transition duration-150 sm:text-sm ${
                          isFirst
                            ? 'scale-105 bg-[#facc15] text-[#0b1b3d] ring-2 ring-white'
                            : isHint
                              ? 'animate-pulse bg-[#fde047] text-[#0b1b3d] ring-2 ring-[#ffffff]'
                              : foundCls
                                ? foundCls
                                : 'bg-[#fffbeb] text-[#0b1b3d] hover:bg-[#fef3c7]'
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })
                )}
              </div>

              {paused && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-[26px] bg-[#07132e]/85 text-white backdrop-blur-xs">
                  <p className="font-kids text-2xl font-bold">Word Search Paused</p>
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
          </div>

          <aside className="card-3d-playful rounded-[28px] p-5">
            <h2 className="font-kids text-xl font-bold text-[#78350f] uppercase">
              Words to Find
            </h2>
            <div className="mt-3 space-y-2">
              {ISLAMIC_WORDS.map((item) => {
                const isFound = foundWords.includes(item.word);
                return (
                  <div
                    key={item.word}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2 transition ${
                      isFound
                        ? 'bg-[#dcfce7] text-[#15803d]'
                        : 'bg-[#fef3c7]/80 text-[#78350f]'
                    }`}
                  >
                    <div>
                      <div className={`text-xs font-extrabold tracking-wide ${isFound ? 'line-through' : ''}`}>
                        {item.word}
                      </div>
                      <div className="text-[11px] font-medium opacity-85">{item.meaning}</div>
                    </div>
                    {isFound && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16a34a]" />}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={resetPuzzle}
              className="font-kids mt-4 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#d97706] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#b45309]"
            >
              <RotateCcw className="h-4 w-4" />
              New Puzzle
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};
