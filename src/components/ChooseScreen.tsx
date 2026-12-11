import React from 'react';
import { Award, BarChart3, Gamepad2, Globe, Sparkles, Star } from 'lucide-react';
import type { SessionUser } from '../types.ts';
import royalHeroImg from '../assets/images/hero_royal_navy_quran_1796897869054.jpg';

interface ChooseScreenProps {
  user: SessionUser;
  logoUrl: string;
  academyName: string;
  onOpenErp: () => void;
  onOpenGames: () => void;
  onOpenQuiz: () => void;
  onOpenLetters: () => void;
  onGoPublicHome?: () => void;
  onLogout: () => void;
}

export const ChooseScreen: React.FC<ChooseScreenProps> = ({
  user,
  logoUrl,
  academyName,
  onOpenErp,
  onOpenGames,
  onOpenQuiz,
  onOpenLetters,
  onGoPublicHome,
  onLogout,
}) => {
  const isMember = user.role === 'member';
  const roleLabel =
    user.role === 'owner'
      ? 'Owner'
      : user.role === 'teacher'
        ? user.name
        : user.role === 'parent'
          ? `${user.name} (Parent)`
          : isMember
            ? `${user.name} (Member)`
            : user.name;

  const portalTitle =
    user.role === 'parent'
      ? 'Parent Portal'
      : user.role === 'student'
        ? 'Student Portal'
        : 'Academy ERP';

  const portalDesc =
    user.role === 'owner'
      ? 'Students, classes, Quran progress, monthly reports, fees & analytics'
      : user.role === 'teacher'
        ? 'Assigned students, attendance, lessons, Tajweed & monthly reports'
        : user.role === 'parent'
          ? 'Your children’s classes, Quran progress, approved reports & fees'
          : 'Your classes, homework, progress & non-private student report lookup';

  return (
    <div className="bg-navy-world relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-12 text-[#0b1b3d]">
      <img
        src={royalHeroImg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
      />
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#38bdf8]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#d4a437]/20 blur-3xl" />

      <div className="relative z-10 flex w-full max-w-6xl flex-col items-center text-center">
        <div className="mb-4 h-20 w-20 overflow-hidden rounded-full border-[3px] border-[#d4a437] bg-[#0b1b3d] shadow-[0_12px_28px_rgba(3,10,28,0.55)]">
          <img
            src={logoUrl}
            alt={academyName}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a437]/40 bg-white/10 px-3.5 py-1 text-xs font-bold text-[#fde047] backdrop-blur-sm">
          <Star className="h-3.5 w-3.5 fill-[#fde047]" />
          {academyName} · {isMember ? 'Interactive Learning Access' : 'Academy Hub'}
        </div>

        <h1 className="font-kids mt-3 text-4xl font-bold tracking-tight text-white drop-shadow sm:text-[46px]">
          Assalamu Alaikum, {roleLabel}
        </h1>
        <p className="mt-2 text-base font-medium text-[#dbeafe]">
          {isMember
            ? 'Choose Games, Quizzes, or Arabic Letters to play and practice'
            : 'Choose an adventure or academy workspace to begin'}
        </p>

        <div
          className={`mt-10 grid w-full grid-cols-1 gap-6 sm:grid-cols-2 ${
            isMember ? 'lg:grid-cols-3 max-w-4xl' : 'lg:grid-cols-4'
          }`}
        >
          {/* Card 1: Academy ERP / Portal (HIDDEN for Outside Google Members) */}
          {!isMember && (
            <div className="card-3d-playful card-3d-hover flex flex-col items-center rounded-[28px] px-6 py-8">
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#0b1b3d] text-[#d4a437] shadow-md">
                <BarChart3 className="h-7 w-7" strokeWidth={2.2} />
              </div>
              <h2 className="font-kids text-2xl font-bold leading-tight text-[#0b1b3d]">
                {portalTitle}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">{portalDesc}</p>
              <button
                type="button"
                onClick={onOpenErp}
                className="mt-6 w-full cursor-pointer rounded-xl bg-[#0b1b3d] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#16306a] whitespace-nowrap"
              >
                Open {user.role === 'parent' || user.role === 'student' ? 'Portal' : 'ERP'}
              </button>
            </div>
          )}

          {/* Card 2: Islamic Quizzes */}
          <div className="card-3d-playful card-3d-hover flex flex-col items-center rounded-[28px] px-6 py-8">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#fde047] to-[#f59e0b] text-[#0b1b3d] shadow-md">
              <Award className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <h2 className="font-kids text-2xl font-bold leading-tight text-[#0b1b3d]">
              Islamic Quizzes
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">
              30 levels, 300 illustrated questions &amp; 6 milestone certificates
            </p>
            <button
              type="button"
              onClick={onOpenQuiz}
              className="mt-6 w-full cursor-pointer rounded-xl bg-[#d4a437] px-5 py-3 text-sm font-bold text-[#0b1b3d] transition hover:brightness-95 whitespace-nowrap"
            >
              Open Quizzes
            </button>
          </div>

          {/* Card 3: Educational Games */}
          <div className="card-3d-playful card-3d-hover flex flex-col items-center rounded-[28px] px-6 py-8">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#1d4ed8] to-[#0b1b3d] text-[#fde047] shadow-md">
              <Gamepad2 className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <h2 className="font-kids text-2xl font-bold leading-tight text-[#0b1b3d]">
              Educational Games
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">
              Sound Pad, Catch the Crab, Unlock the Gate, Sliding Puzzle, Word Search &amp; Duas
            </p>
            <button
              type="button"
              onClick={onOpenGames}
              className="mt-6 w-full cursor-pointer rounded-xl bg-[#16306a] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0b1b3d] whitespace-nowrap"
            >
              Play Games
            </button>
          </div>

          {/* Card 4: Arabic Letters Learning */}
          <div className="card-3d-playful card-3d-hover flex flex-col items-center rounded-[28px] px-6 py-8">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#38bdf8] to-[#0284c7] text-white shadow-md">
              <Sparkles className="h-7 w-7" strokeWidth={2.2} />
            </div>
            <h2 className="font-kids text-2xl font-bold leading-tight text-[#0b1b3d]">
              Arabic Letters
            </h2>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">
              28-letter Huroof matrix, audio drills &amp; Arabic Letter Safari
            </p>
            <button
              type="button"
              onClick={onOpenLetters}
              className="mt-6 w-full cursor-pointer rounded-xl bg-[#0284c7] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0369a1] whitespace-nowrap"
            >
              Explore Letters
            </button>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-sm font-bold text-[#dbeafe]">
          {onGoPublicHome && (
            <button
              type="button"
              onClick={onGoPublicHome}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 transition hover:bg-white/25"
            >
              <Globe className="h-4 w-4 text-[#fde047]" />
              Academy Website
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="cursor-pointer rounded-xl bg-white/15 px-4 py-2 text-[#fecaca] transition hover:bg-[#dc2626] hover:text-white"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
};
