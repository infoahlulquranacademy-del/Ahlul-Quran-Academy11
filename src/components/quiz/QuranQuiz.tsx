import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Home as HomeIcon,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  Star,
  Trophy,
  User,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  getGameMuted,
  playCelebrateFanfare,
  playPopSound,
  setGameMuted,
} from '../../lib/gameAudio.ts';
import type {
  QuizAttemptRecord,
  SessionUser,
  StudentRecord,
} from '../../types.ts';
import {
  calculateScore,
  CHALLENGE_COUNT,
  getChallenge,
  getLevel,
  isChallengeUnlocked,
  isRunComplete,
  type PreparedQuestion,
} from '../../data/questions.ts';
import { QuestionIllustration } from './QuestionIllustration.tsx';
import { MilestoneCertificate } from './MilestoneCertificate.tsx';
import { ActiveStudentBanner, StudentSessionGate } from '../shared/StudentSessionGate.tsx';
import quiz3dImg from '../../assets/images/quiz_achievement_3d_1796727620538.jpg';
import gamesGardenImg from '../../assets/images/games_garden_quiz_3d_1796813669564.jpg';

interface QuranQuizProps {
  user: SessionUser;
  logoUrl: string;
  academyName: string;
  students: StudentRecord[];
  quizAttempts: QuizAttemptRecord[];
  onAttemptComplete: (attempt: {
    studentId: number;
    studentName: string;
    quizTitle: string;
    category: string;
    level: number;
    totalQuestions: number;
    correctAnswers: number;
    durationSec: number;
    status: 'completed' | 'incomplete';
    startedAt: string;
    completedAt?: string;
  }) => Promise<void> | void;
  onGoStudentsDir?: () => void;
  onGoHome: () => void;
  onLogout: () => void;
  isGuest?: boolean;
}

const EMAIL = 'info.ahlulquranacademy@gmail.com';
const PHONE = '+92 311 1137113';

type Run = { kind: 'level'; level: number } | { kind: 'challenge'; challenge: number };
type QuizView =
  | { kind: 'home' }
  | { kind: 'quiz'; run: Run }
  | { kind: 'result'; run: Run; answers: string[] }
  | { kind: 'cert'; level: number; score: number };

function runQuestions(run: Run): PreparedQuestion[] {
  return run.kind === 'level' ? getLevel(run.level).questions : getChallenge(run.challenge).questions;
}

function runTitle(run: Run): string {
  if (run.kind === 'level') return `Level ${run.level} · ${getLevel(run.level).tier}`;
  const { startLevel, endLevel } = getChallenge(run.challenge);
  return `Certificate ${run.challenge} · Levels ${startLevel}–${endLevel}`;
}

export const QuranQuiz: React.FC<QuranQuizProps> = ({
  user,
  logoUrl,
  academyName,
  students,
  quizAttempts,
  onAttemptComplete,
  onGoStudentsDir,
  onGoHome,
  onLogout,
  isGuest = false,
}) => {
  const [activeStudent, setActiveStudent] = useState<StudentRecord | null>(null);
  const [view, setView] = useState<QuizView>({ kind: 'home' });
  const [leavePrompt, setLeavePrompt] = useState<(() => void) | null>(null);
  const [muted, setMuted] = useState(() => getGameMuted());
  const [runStartedAt, setRunStartedAt] = useState<number>(() => Date.now());
  const [runStartedAtISO, setRunStartedAtISO] = useState<string>(() => new Date().toISOString());

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setGameMuted(next);
  };

  const studentAttempts = React.useMemo(() => {
    if (!activeStudent) return [];
    return quizAttempts.filter((q) =>
      activeStudent.id === 0 ? q.studentId === null : q.studentId === activeStudent.id
    );
  }, [quizAttempts, activeStudent]);

  const { scores, earned } = React.useMemo(() => {
    const scoreMap: Record<string, number> = {};
    const earnedSet = new Set<number>();
    for (const att of studentAttempts) {
      if (att.status === 'incomplete') continue;
      if (att.category === 'Certificate Challenge') {
        const ch = Math.max(1, Math.min(CHALLENGE_COUNT, Math.round(att.level / 5)));
        earnedSet.add(ch);
      } else if (att.level >= 1 && att.level <= 30) {
        scoreMap[att.level] = Math.max(scoreMap[att.level] ?? 0, att.correctAnswers);
      }
    }
    return {
      scores: scoreMap,
      earned: Array.from(earnedSet).sort((a, b) => a - b),
    };
  }, [studentAttempts]);

  const start = (run: Run) => {
    if (!activeStudent) return;
    if (run.kind === 'challenge' && !isChallengeUnlocked(run.challenge, earned)) return;
    setRunStartedAt(Date.now());
    setRunStartedAtISO(new Date().toISOString());
    setView({ kind: 'quiz', run });
  };

  const confirmLeaveThen = (action: () => void) => {
    if (view.kind === 'quiz' && view.run.kind === 'challenge') {
      setLeavePrompt(() => action);
      return;
    }
    action();
  };

  const leaveQuizToHome = () => {
    confirmLeaveThen(() => setView({ kind: 'home' }));
  };

  const submitAnswers = (run: Run, answers: string[]) => {
    if (!activeStudent) return;
    const qs = runQuestions(run);
    if (!isRunComplete(qs, answers)) return;
    if (run.kind === 'challenge' && !isChallengeUnlocked(run.challenge, earned)) return;

    const correctAnswers = calculateScore(qs, answers);
    const durationSec = Math.max(1, Math.round((Date.now() - runStartedAt) / 1000));
    playCelebrateFanfare();

    void onAttemptComplete({
      studentId: activeStudent.id,
      studentName: activeStudent.name,
      quizTitle: runTitle(run),
      category: run.kind === 'challenge' ? 'Certificate Challenge' : `Quran Quiz (${getLevel(run.level).tier})`,
      level: run.kind === 'level' ? run.level : run.challenge * 5,
      totalQuestions: qs.length,
      correctAnswers,
      durationSec,
      status: 'completed',
      startedAt: runStartedAtISO,
      completedAt: new Date().toISOString(),
    });

    setView({ kind: 'result', run, answers });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [view, activeStudent]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-islamic-garden text-[#1b263b]">
      {/* Illuminated Royal Navy Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-20 bg-cover bg-center no-print"
        style={{ backgroundImage: `url(${gamesGardenImg})` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#050f26]/85 via-[#0b1b3d]/70 to-[#16306a]/85 no-print"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-white/15 bg-[#07132e]/92 text-white shadow-md backdrop-blur-md no-print">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={leaveQuizToHome}
            className="flex min-w-0 cursor-pointer items-center gap-3 text-left"
          >
            <img
              src={logoUrl}
              alt={academyName}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-full border-2 border-[#facc15] object-cover shadow-sm"
            />
            <span className="font-kids truncate whitespace-nowrap text-lg font-bold tracking-tight text-white sm:text-xl">
              {academyName} · Quizzes
            </span>
          </button>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {activeStudent && (
              user.role !== 'member' && user.role !== 'student' ? (
                <button
                  type="button"
                  onClick={() =>
                    confirmLeaveThen(() => {
                      setActiveStudent(null);
                      setView({ kind: 'home' });
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#fde047] bg-[#fef9c3] px-3.5 py-2 text-xs font-extrabold text-[#0b1b3d] transition hover:brightness-95 whitespace-nowrap sm:text-sm"
                >
                  <User className="h-3.5 w-3.5 text-[#b45309]" />
                  <span className="max-w-32 truncate">{activeStudent.name}</span>
                  <Pencil className="h-3 w-3 text-[#b45309]" />
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[#fde047]/60 bg-white/10 px-3.5 py-2 text-xs font-extrabold text-white whitespace-nowrap sm:text-sm">
                  <User className="h-3.5 w-3.5 text-[#fde047]" />
                  <span className="max-w-32 truncate">{activeStudent.name}</span>
                </div>
              )
            )}
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-white/25 whitespace-nowrap"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-[#fca5a5]" /> : <Volume2 className="h-3.5 w-3.5 text-[#fde047]" />}
              <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
            </button>
            <button
              type="button"
              onClick={() => confirmLeaveThen(onGoHome)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-white/25 whitespace-nowrap"
              title={`Back to Hub (${user.role})`}
            >
              <HomeIcon className="h-3.5 w-3.5 text-[#fde047]" />
              {isGuest ? 'Academy Home' : 'Academy Hub'}
            </button>
            <button
              type="button"
              onClick={() => confirmLeaveThen(onLogout)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-2xl border px-3 py-2 text-xs font-extrabold transition whitespace-nowrap ${
                isGuest
                  ? 'border-[#fde047]/60 bg-[#fde047]/15 text-[#fde047] hover:bg-[#fde047]/25'
                  : 'border-[#fca5a5]/45 bg-[#dc2626]/20 text-[#fecaca] hover:bg-[#dc2626]/35'
              }`}
            >
              {isGuest ? (
                <>
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </>
              ) : (
                <>
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Log out</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {leavePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1b3d]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#e4e8f0] bg-white p-7 text-center shadow-[0_20px_50px_rgba(11,27,61,0.2)]">
            <h3 className="font-display text-2xl font-bold text-[#0b1b3d]">Leave Challenge?</h3>
            <p className="mt-2 text-sm text-[#5b6b8f]">
              Leaving now cancels this 50-question certificate challenge. You will need to start from Question 1 next time.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setLeavePrompt(null)}
                className="cursor-pointer rounded-xl border border-[#e4e8f0] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d] hover:bg-[#f8fafc]"
              >
                Stay in Quiz
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = leavePrompt;
                  setLeavePrompt(null);
                  fn();
                }}
                className="cursor-pointer rounded-xl bg-[#d04a3f] px-5 py-2.5 text-sm font-bold text-white hover:brightness-95"
              >
                Leave Challenge
              </button>
            </div>
          </div>
        </div>
      )}

      {!activeStudent ? (
        <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <StudentSessionGate
            user={user}
            students={students}
            moduleTitle="Islamic Quizzes & Certificates"
            moduleSubtitle="Select and confirm the student before starting any level or certificate challenge so their scores, duration, and certificates save accurately under their verified ERP Student ID."
            heroImage={quiz3dImg}
            onConfirmStudent={(stu) => {
              setActiveStudent(stu);
              setView({ kind: 'home' });
            }}
            onGoBack={onGoHome}
            onGoStudentsDir={onGoStudentsDir}
          />
        </main>
      ) : (
        <div className="relative z-10">
          {view.kind === 'home' && (
            <QuizHome
              student={activeStudent}
              scores={scores}
              earned={earned}
              attempts={studentAttempts}
              onSwitchStudent={
                user.role === 'member' || user.role === 'student'
                  ? undefined
                  : () => {
                      setActiveStudent(null);
                      setView({ kind: 'home' });
                    }
              }
              onStart={start}
            />
          )}

          {view.kind === 'quiz' && (
            <QuizRunner
              key={JSON.stringify(view.run)}
              run={view.run}
              onExit={leaveQuizToHome}
              onSubmit={(answers) => submitAnswers(view.run, answers)}
            />
          )}

          {view.kind === 'result' && (
            <QuizResult
              run={view.run}
              studentName={activeStudent.name}
              answers={view.answers}
              onCertificate={(score) =>
                view.run.kind === 'challenge' && setView({ kind: 'cert', level: view.run.challenge * 5, score })
              }
              onNext={() =>
                view.run.kind === 'level' &&
                view.run.level < 30 &&
                start({ kind: 'level', level: view.run.level + 1 })
              }
              onRetry={() => start(view.run)}
              onHome={() => setView({ kind: 'home' })}
            />
          )}

          {view.kind === 'cert' && (
            <MilestoneCertificate
              name={activeStudent.name}
              logoUrl={logoUrl}
              academyName={academyName}
              onEditName={() => {
                setActiveStudent(null);
                setView({ kind: 'home' });
              }}
              level={view.level}
              score={view.score}
              onNext={() => {
                const next = view.level / 5 + 1;
                if (next <= CHALLENGE_COUNT) {
                  start({ kind: 'challenge', challenge: next });
                } else {
                  setView({ kind: 'home' });
                }
              }}
              onHome={() => setView({ kind: 'home' })}
            />
          )}
        </div>
      )}

      <QuizFooter logoUrl={logoUrl} academyName={academyName} />

      <a
        href="https://wa.me/923111137113"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact Ahlul Quran Academy on WhatsApp"
        title="WhatsApp"
        className="fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-gold-gradient text-[#0b1b3d] shadow-[0_10px_28px_rgba(212,164,55,0.45)] transition hover:scale-105 no-print"
      >
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
      </a>
    </div>
  );
};

function QuizHome({
  student,
  scores,
  earned,
  attempts,
  onSwitchStudent,
  onStart,
}: {
  student: StudentRecord;
  scores: Record<string, number>;
  earned: number[];
  attempts: QuizAttemptRecord[];
  onSwitchStudent?: () => void;
  onStart: (run: Run) => void;
}) {
  const nextChallenge = [1, 2, 3, 4, 5, 6].find((c) => !earned.includes(c)) ?? 1;

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <ActiveStudentBanner
          student={student}
          activityLabel="Islamic Quizzes"
          onSwitchStudent={onSwitchStudent}
        />
      </div>

      {/* Illuminated Royal Navy & Gold Hero */}
      <section className="relative overflow-hidden border-b border-white/15">
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 md:grid-cols-2 md:py-14">
          <div className="text-white">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold tracking-widest text-[#fde047] uppercase backdrop-blur-sm">
              <Star className="h-3.5 w-3.5 fill-[#fde047]" />
              <span>Illustrated Quran Quiz Challenge · {student.name}</span>
            </div>

            <h1 className="font-kids mt-4 text-4xl font-bold leading-[1.08] text-white sm:text-5xl lg:text-6xl text-balance">
              Learn. Play.{' '}
              <span className="text-[#fde047] block sm:inline">Earn Your Certificate.</span>
            </h1>

            <p className="mt-4 max-w-lg text-base font-medium leading-relaxed text-[#dbeafe]">
              Explore 300 unique illustrated questions across 30 levels. Practise any level freely, then complete all five levels of a block — 50 questions in one sitting — to earn an official certificate under <strong className="text-white">{student.name}</strong>.
            </p>

            <div className="mt-7 flex flex-wrap gap-3.5">
              <button
                type="button"
                onClick={() => onStart({ kind: 'challenge', challenge: nextChallenge })}
                className="font-kids cursor-pointer rounded-2xl bg-gradient-to-r from-[#facc15] to-[#f59e0b] px-7 py-3.5 text-base font-bold text-[#0b1b3d] shadow-[0_6px_0_#b45309] transition hover:-translate-y-0.5 whitespace-nowrap"
              >
                Earn a Certificate
              </button>
              <a
                href="#certificates"
                className="font-kids rounded-2xl border-2 border-white/40 bg-white/15 px-7 py-3.5 text-base font-bold text-white backdrop-blur-sm transition hover:bg-white/25 whitespace-nowrap"
              >
                View Certificates
              </a>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 gap-4 tabular-nums">
              {[
                ['300', 'Questions'],
                ['30', 'Levels'],
                [String(earned.length) + '/6', 'Certificates'],
              ].map(([number, label]) => (
                <div
                  key={label}
                  className="card-3d-playful rounded-2xl p-3.5 text-center"
                >
                  <div className="font-kids text-3xl font-bold text-[#1e40af]">{number}</div>
                  <div className="text-[11px] font-extrabold tracking-wider text-[#475569] uppercase">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="card-3d-playful w-full max-w-md overflow-hidden rounded-[32px] p-2.5">
              <img
                src={quiz3dImg}
                alt="Islamic Quiz Trophy & Certificate"
                className="aspect-[4/3] w-full rounded-[24px] object-cover"
              />
              <div className="mt-2.5 flex items-center justify-between px-3 pb-1.5 text-xs">
                <span className="font-extrabold text-[#0b1b3d]">{student.name}</span>
                <span className="font-extrabold text-[#b45309]">
                  {attempts.filter((a) => a.status !== 'incomplete').length} Verified Attempts
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Certificate Challenges (6 x 50-question challenges) */}
      <section id="certificates" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <h2 className="font-kids text-center text-4xl font-bold text-white sm:text-5xl">
          Certificate <span className="text-[#fde047]">Challenges</span>
        </h2>
        <p className="mx-auto mt-2.5 max-w-2xl text-center text-sm font-semibold text-[#dbeafe] sm:text-base">
          Answer all 50 questions of five levels in one sitting. If you leave midway, the challenge starts again from Question 1. Earning each certificate unlocks the next.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: CHALLENGE_COUNT }, (_, index) => index + 1).map((challenge) => {
            const { startLevel, endLevel } = getChallenge(challenge);
            const open = isChallengeUnlocked(challenge, earned);
            const done = earned.includes(challenge);
            return (
              <div
                key={challenge}
                className={`relative rounded-[28px] border-2 p-6 transition ${
                  open
                    ? 'card-3d-playful border-[#fde047] hover:-translate-y-1'
                    : 'border-white/25 bg-[#07132e]/75 text-white/85 backdrop-blur-sm'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-extrabold tracking-widest uppercase ${
                      open ? 'text-[#1e40af]' : 'text-[#bfdbfe]'
                    }`}
                  >
                    Certificate {challenge}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-[#dbeafe] px-2.5 py-1 text-xs font-extrabold text-[#1e40af]">
                      <CheckCircle2 className="h-4 w-4" />
                      Earned
                    </span>
                  ) : open ? (
                    <Award className="h-6 w-6 text-[#f59e0b]" />
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#fde047]">
                      <Lock className="h-4 w-4" />
                      Locked
                    </span>
                  )}
                </div>

                <div
                  className={`font-kids mt-3 text-3xl font-bold ${
                    open ? 'text-[#0b1b3d]' : 'text-white'
                  }`}
                >
                  Levels {startLevel}–{endLevel}
                </div>
                <div className={`mt-1 text-sm font-semibold ${open ? 'text-[#475569]' : 'text-[#dbeafe]'}`}>
                  50 questions · one sitting
                </div>

                {!open && (
                  <div className="mt-3 text-xs font-bold text-[#fde047]">
                    Earn Certificate {challenge - 1} to unlock
                  </div>
                )}

                <button
                  type="button"
                  disabled={!open}
                  onClick={() => onStart({ kind: 'challenge', challenge })}
                  className={`font-kids mt-5 w-full rounded-2xl px-4 py-3 text-sm font-bold transition ${
                    open
                      ? 'cursor-pointer bg-gradient-to-r from-[#facc15] to-[#f59e0b] text-[#0b1b3d] shadow-[0_4px_0_#b45309] hover:brightness-95'
                      : 'cursor-not-allowed bg-white/15 text-white/60'
                  }`}
                >
                  {done ? 'Play Again' : 'Start Challenge'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Practise Any Level (30 Levels) */}
      <section id="levels" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-kids text-center text-4xl font-bold text-white sm:text-5xl">
          Practise Any <span className="text-[#fde047]">Level</span>
        </h2>
        <p className="mt-2.5 text-center text-sm font-semibold text-[#dbeafe] sm:text-base">
          Play any level as often as you like. Your best practice score is saved automatically.
        </p>

        {(['Easy', 'Medium', 'Hard'] as const).map((tier, tierIndex) => {
          const tierConfig =
            tier === 'Easy'
              ? {
                  badge: 'bg-[#1e40af] text-white',
                  card: 'border-[#93c5fd] bg-gradient-to-b from-[#ffffff] to-[#eff6ff] hover:border-[#1e40af]',
                  accent: 'text-[#1e40af]',
                }
              : tier === 'Medium'
                ? {
                    badge: 'bg-[#0284c7] text-white',
                    card: 'border-[#7dd3fc] bg-gradient-to-b from-[#f8fafc] to-[#e0f2fe] hover:border-[#0284c7]',
                    accent: 'text-[#0369a1]',
                  }
                : {
                    badge: 'bg-[#d97706] text-white',
                    card: 'border-[#fde047] bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] hover:border-[#d97706]',
                    accent: 'text-[#b45309]',
                  };
          return (
            <div key={tier} className="mt-10">
              <h3 className="font-kids mb-4 flex items-center gap-3 text-2xl font-bold text-white">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl shadow-sm ${tierConfig.badge}`}>
                  <BookOpen className="h-5 w-5" />
                </span>
                <span>{tier} Levels</span>
              </h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {Array.from({ length: 10 }, (_, index) => tierIndex * 10 + index + 1).map((level) => {
                  const score = scores[level];
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => onStart({ kind: 'level', level })}
                      className={`group flex cursor-pointer flex-col items-center rounded-3xl border-2 p-5 text-center shadow-[0_8px_0_rgba(7,19,46,0.32)] transition duration-200 hover:-translate-y-1.5 ${tierConfig.card}`}
                    >
                      <div className={`text-[11px] font-extrabold tracking-widest uppercase ${tierConfig.accent}`}>
                        Level
                      </div>
                      <div className="font-kids mt-0.5 text-4xl font-bold text-[#0b1b3d] tabular-nums">
                        {level}
                      </div>
                      <div className="mt-2 flex items-center justify-center">
                        {score !== undefined ? (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-white/90 px-2.5 py-1 text-xs font-extrabold text-[#1e40af] tabular-nums shadow-sm">
                            <CheckCircle2 className="h-4 w-4 text-[#d4a437]" />
                            {score}/10
                          </span>
                        ) : (
                          <Star className="h-5 w-5 fill-[#facc15] text-[#d97706]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Recent Quiz Attempts for Active Student */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="card-3d-playful rounded-[32px] p-6 sm:p-7">
          <h3 className="font-kids text-2xl font-bold text-[#0b1b3d]">
            Recent Quiz History · {student.name}
          </h3>
          {attempts.length === 0 ? (
            <p className="mt-2 text-sm font-medium text-[#475569]">
              No completed quiz attempts recorded yet for {student.name}. Select any level above to begin!
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#dbeafe] font-extrabold uppercase tracking-wider text-[#1e40af]">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Quiz</th>
                    <th className="py-2 pr-3">Attempt</th>
                    <th className="py-2 pr-3">Score</th>
                    <th className="py-2 pr-3">Duration</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff6ff]">
                  {attempts.slice(0, 12).map((q) => (
                    <tr key={q.id}>
                      <td className="py-2.5 pr-3 tabular-nums text-[#475569]">{q.playedAt}</td>
                      <td className="py-2.5 pr-3 font-bold text-[#0b1b3d]">{q.quizTitle}</td>
                      <td className="py-2.5 pr-3 tabular-nums text-[#475569]">#{q.attemptNumber || 1}</td>
                      <td className="py-2.5 pr-3 font-extrabold tabular-nums text-[#1e40af]">
                        {q.correctAnswers}/{q.totalQuestions} ({q.percentage}%)
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums text-[#475569]">{q.durationSec}s</td>
                      <td className="py-2.5 font-bold text-[#0b1b3d]">{q.status || 'completed'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function QuizRunner({
  run,
  onSubmit,
  onExit,
}: {
  run: Run;
  onSubmit: (answers: string[]) => void;
  onExit: () => void;
}) {
  const [questions] = useState(() => runQuestions(run));
  const total = questions.length;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(() => Array(total).fill(''));

  const question = questions[index];
  const answered = answers[index] !== '';
  const complete = isRunComplete(questions, answers);
  const challengeLevel =
    run.kind === 'challenge'
      ? getChallenge(run.challenge).startLevel + Math.floor(index / 10)
      : null;

  if (!question) return null;

  const choose = (optionId: string) => {
    if (answered) return;
    playPopSound();
    setAnswers((current) =>
      current.map((ans, ansIndex) => (ansIndex === index ? optionId : ans))
    );
  };

  const answeredCount = answers.filter(Boolean).length;

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold tracking-widest uppercase sm:text-sm">
        <span className="rounded-xl bg-white/15 px-3 py-1.5 text-[#fde047] backdrop-blur-sm">
          {runTitle(run)}
        </span>
        <span className="rounded-xl bg-white/15 px-3 py-1.5 text-white tabular-nums backdrop-blur-sm">
          Question {index + 1} / {total}
        </span>
      </div>

      {challengeLevel !== null && (
        <p className="mt-2 text-xs font-bold tracking-wider text-[#dbeafe] uppercase">
          Now on Level {challengeLevel} · Complete all 50 questions to earn your certificate
        </p>
      )}

      <div className="mt-3 h-3.5 overflow-hidden rounded-full border border-white/25 bg-[#07132e]/80 p-0.5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#fde047] via-[#60a5fa] to-[#38bdf8] transition-all duration-300"
          style={{ width: `${Math.max(4, (answeredCount / total) * 100)}%` }}
        />
      </div>

      <div className="card-3d-playful mt-6 rounded-[32px] p-5 sm:p-8">
        <QuestionIllustration key={question.id} image={question.image} question={question.q} />

        <h2 className="font-kids mt-6 text-xl font-bold leading-snug text-[#0b1b3d] sm:text-2xl">
          {question.q}
        </h2>

        <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
          {question.options.map((option, optionIndex) => {
            const selected = answers[index] === option.id;
            return (
              <button
                key={option.id}
                type="button"
                disabled={answered}
                onClick={() => choose(option.id)}
                aria-pressed={selected}
                className={`flex items-center justify-start gap-3 rounded-2xl border-2 p-4 text-left text-base font-bold transition ${
                  selected
                    ? 'border-[#1e40af] bg-gradient-to-r from-[#eff6ff] to-[#dbeafe] text-[#0b1b3d] shadow-sm'
                    : 'border-[#e4e8f0] bg-white text-[#1d2b53] hover:border-[#60a5fa] hover:bg-[#eff6ff]'
                } ${answered && !selected ? 'opacity-60' : 'cursor-pointer'}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                    selected ? 'bg-[#1e40af] text-white' : 'bg-[#fef3c7] text-[#b45309] border border-[#fde68a]'
                  }`}
                >
                  {'ABCD'[optionIndex]}
                </span>
                <span>{option.text}</span>
              </button>
            );
          })}
        </div>

        {answered && (
          <p className="mt-4 text-center text-xs font-extrabold tracking-wider text-[#1e40af] uppercase">
            Answer saved · Use Previous or Next to continue
          </p>
        )}

        <div className="mt-7 flex items-center justify-between">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            className="cursor-pointer rounded-2xl border-2 border-[#e4e8f0] bg-white px-5 py-2.5 text-sm font-bold text-[#0b1b3d] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          {index < total - 1 ? (
            <button
              type="button"
              disabled={!answered}
              onClick={() => setIndex(index + 1)}
              className="font-kids cursor-pointer rounded-2xl bg-gradient-to-r from-[#0b1b3d] to-[#1e40af] px-6 py-2.5 text-sm font-bold text-white shadow-[0_4px_0_#07132e] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next Question
            </button>
          ) : (
            <span className="text-sm font-extrabold text-[#1e40af]">
              {complete ? 'All answered' : 'Answer all questions'}
            </span>
          )}
        </div>
      </div>

      {/* Numbered Question Navigator */}
      <div className="mt-6 flex flex-wrap justify-center gap-2 tabular-nums">
        {answers.map((answer, answerIndex) => (
          <button
            key={questions[answerIndex]?.id ?? answerIndex}
            type="button"
            onClick={() => setIndex(answerIndex)}
            aria-label={`Go to question ${answerIndex + 1}`}
            className={`h-9 w-9 cursor-pointer rounded-full text-xs font-extrabold transition ${
              answerIndex === index ? 'ring-2 ring-[#fde047] ring-offset-2 ring-offset-[#0b1b3d]' : ''
            } ${
              answer
                ? 'bg-[#fde047] text-[#0b1b3d]'
                : 'border border-white/30 bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {answerIndex + 1}
          </button>
        ))}
      </div>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={onExit}
          className="cursor-pointer text-sm font-bold text-[#dbeafe] underline hover:text-white"
        >
          Leave quiz
        </button>
      </div>

      {complete && (
        <div className="card-3d-playful mt-8 rounded-[32px] border-2 border-[#fde047] p-8 text-center">
          <h3 className="font-kids text-3xl font-bold text-[#0b1b3d]">Ready to Submit?</h3>
          <p className="mt-2 text-sm font-semibold text-[#475569]">
            You have answered all {total} questions. Click below to view your score.
          </p>
          <button
            type="button"
            onClick={() => onSubmit(answers)}
            className="font-kids mt-5 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-[#facc15] to-[#f59e0b] px-8 py-3.5 text-base font-bold text-[#0b1b3d] shadow-[0_5px_0_#b45309] transition hover:-translate-y-0.5"
          >
            <Send className="h-5 w-5" />
            Submit Answers
          </button>
        </div>
      )}
    </section>
  );
}

function QuizResult({
  run,
  studentName,
  answers,
  onCertificate,
  onNext,
  onRetry,
  onHome,
}: {
  run: Run;
  studentName: string;
  answers: string[];
  onCertificate: (score: number) => void;
  onNext: () => void;
  onRetry: () => void;
  onHome: () => void;
}) {
  const questions = runQuestions(run);
  const right = calculateScore(questions, answers);
  const isChallenge = run.kind === 'challenge';

  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <div className="card-3d-playful rounded-[32px] p-8 text-center">
        {isChallenge ? (
          <Trophy className="mx-auto h-14 w-14 text-[#f59e0b]" />
        ) : (
          <CheckCircle2 className="mx-auto h-14 w-14 text-[#1e40af]" />
        )}
        <h2 className="font-kids mt-3 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
          {runTitle(run)} · Saved for {studentName}
        </h2>
        <p className="mt-2 text-sm font-semibold text-[#475569]">
          {isChallenge
            ? 'All five levels complete in one sitting! Your certificate is ready.'
            : 'Practice level complete and logged to the verified student profile.'}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-4 tabular-nums">
          <div className="rounded-2xl border border-[#16905f]/25 bg-[#16905f]/10 p-5">
            <div className="font-display text-4xl font-bold text-[#16905f]">{right}</div>
            <div className="text-sm font-bold text-[#16905f]">Right</div>
          </div>
          <div className="rounded-2xl border border-[#d04a3f]/25 bg-[#d04a3f]/10 p-5">
            <div className="font-display text-4xl font-bold text-[#d04a3f]">
              {questions.length - right}
            </div>
            <div className="text-sm font-bold text-[#d04a3f]">Wrong</div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {isChallenge && (
            <button
              type="button"
              onClick={() => onCertificate(right)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gold-gradient px-6 py-3 text-sm font-bold text-[#0b1b3d] shadow-md"
            >
              <Award className="h-5 w-5" />
              View Certificate
            </button>
          )}
          {run.kind === 'level' && run.level < 30 && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gold-gradient px-6 py-3 text-sm font-bold text-[#0b1b3d] shadow-md"
            >
              <BookOpen className="h-5 w-5" />
              Next Level
            </button>
          )}
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#d4a437] bg-white px-6 py-3 text-sm font-bold text-[#9a6b00] hover:bg-[#fff9e8]"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
          <button
            type="button"
            onClick={onHome}
            className="cursor-pointer rounded-xl border border-[#e4e8f0] bg-white px-6 py-3 text-sm font-bold text-[#0b1b3d] hover:bg-[#f8fafc]"
          >
            All Levels
          </button>
        </div>
      </div>

      {/* Review list */}
      <div className="mt-8 space-y-3">
        {questions.map((question, questionIndex) => {
          const correct = question.correctOptionId === answers[questionIndex];
          const selected = question.options.find((option) => option.id === answers[questionIndex]);
          const correctAnswer = question.options.find(
            (option) => option.id === question.correctOptionId
          );
          return (
            <div
              key={question.id}
              className={`rounded-2xl border bg-white p-4 shadow-sm ${
                correct ? 'border-[#16905f]/35' : 'border-[#d04a3f]/35'
              }`}
            >
              <div className="flex items-start gap-2.5 font-bold text-[#0b1b3d]">
                {correct ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16905f]" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#d04a3f]" />
                )}
                <span>
                  {questionIndex + 1}. {question.q}
                </span>
              </div>
              {!correct && (
                <div className="ml-7.5 mt-1.5 text-sm font-semibold text-[#d04a3f]">
                  Your answer: {selected?.text || 'Not answered'}
                </div>
              )}
              <div className="ml-7.5 mt-1 text-sm font-semibold text-[#16905f]">
                Correct: {correctAnswer?.text}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function QuizFooter({ logoUrl, academyName }: { logoUrl: string; academyName: string }) {
  return (
    <footer className="relative z-10 border-t border-white/15 bg-[#07132e]/92 text-white backdrop-blur-sm no-print">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-10 text-center">
        <img
          src={logoUrl}
          alt={academyName}
          referrerPolicy="no-referrer"
          className="h-14 w-14 rounded-full border-2 border-[#facc15] object-cover shadow-md"
        />
        <div className="font-kids text-xl font-bold text-white">
          {academyName}
        </div>
        <div className="flex flex-col gap-3 text-sm font-bold text-[#fde047] sm:flex-row sm:gap-8">
          <a href={`mailto:${EMAIL}`} className="flex items-center justify-center gap-2 hover:underline">
            <Mail className="h-4 w-4" />
            {EMAIL}
          </a>
          <a href="tel:+923111137113" className="flex items-center justify-center gap-2 hover:underline">
            <Phone className="h-4 w-4" />
            {PHONE}
          </a>
        </div>
        <p className="text-xs font-semibold text-[#bfdbfe]">
          © {new Date().getFullYear()} {academyName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
