import React from 'react';
import { Award, BookOpen, Pencil, Printer, Trophy } from 'lucide-react';
import { CHALLENGE_COUNT } from '../../data/questions.ts';

interface MilestoneCertificateProps {
  name: string;
  logoUrl: string;
  academyName: string;
  level: number;
  score: number;
  onEditName: () => void;
  onNext: () => void;
  onHome: () => void;
}

export const MilestoneCertificate: React.FC<MilestoneCertificateProps> = ({
  name,
  logoUrl,
  academyName,
  level,
  score,
  onEditName,
  onNext,
  onHome,
}) => {
  const challengeNum = Math.max(1, Math.round(level / 5));
  const startLevel = (challengeNum - 1) * 5 + 1;
  const endLevel = challengeNum * 5;
  const pct = Math.round((score / 50) * 100);
  const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : 'Pass';
  const issueDate = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onHome}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e4e8f0] bg-white px-4 py-2.5 text-sm font-bold text-[#0b1b3d] hover:bg-[#f8fafc] whitespace-nowrap"
        >
          <BookOpen className="h-4 w-4" />
          All Levels
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEditName}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d4a437]/60 bg-white px-4 py-2.5 text-sm font-bold text-[#9a6b00] hover:bg-[#fff9e8] whitespace-nowrap"
          >
            <Pencil className="h-4 w-4" />
            Edit Name
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gold-gradient px-5 py-2.5 text-sm font-bold text-[#0b1b3d] shadow-[0_6px_18px_rgba(212,164,55,0.28)] hover:brightness-95 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print Certificate
          </button>
        </div>
      </div>

      {/* Certificate Canvas */}
      <div className="rounded-3xl bg-gold-gradient p-2.5 shadow-[0_20px_60px_rgba(11,27,61,0.14)]">
        <div className="relative overflow-hidden rounded-[20px] border-2 border-[#0b1b3d]/15 bg-white px-6 py-10 text-center sm:px-14 sm:py-14">
          {/* Corner geometric ornaments */}
          <div className="pointer-events-none absolute left-4 top-4 h-12 w-12 rounded-tl-xl border-l-2 border-t-2 border-[#d4a437]/70" />
          <div className="pointer-events-none absolute right-4 top-4 h-12 w-12 rounded-tr-xl border-r-2 border-t-2 border-[#d4a437]/70" />
          <div className="pointer-events-none absolute bottom-4 left-4 h-12 w-12 rounded-bl-xl border-b-2 border-l-2 border-[#d4a437]/70" />
          <div className="pointer-events-none absolute bottom-4 right-4 h-12 w-12 rounded-br-xl border-b-2 border-r-2 border-[#d4a437]/70" />

          <img
            src={logoUrl}
            alt={academyName}
            referrerPolicy="no-referrer"
            className="mx-auto h-20 w-20 rounded-full border-2 border-[#d4a437] object-cover shadow-sm"
          />

          <div className="mt-3 text-xs font-bold tracking-[0.35em] text-[#9a6b00] uppercase">
            {academyName}
          </div>
          <h2 className="font-display mt-2 text-4xl font-bold text-[#0b1b3d] sm:text-5xl">
            Certificate of Achievement
          </h2>
          <p className="mt-2 text-sm font-medium text-[#5b6b8f]">
            Awarded for completing Five-Level Quran Quiz Challenge {challengeNum} (Levels {startLevel}–{endLevel})
          </p>

          <div className="mx-auto mt-8 max-w-md border-b-2 border-[#d4a437]/60 pb-2">
            <div className="font-script text-5xl text-[#0b1b3d] sm:text-6xl">
              {name || 'Student Name'}
            </div>
          </div>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#1d2b53]">
            has successfully completed all 50 illustrated Quran & Islamic knowledge questions across Levels {startLevel} to {endLevel} in a single sitting.
          </p>

          <div className="mx-auto mt-8 grid max-w-lg grid-cols-3 gap-4 tabular-nums">
            <div className="rounded-xl border border-[#e4e8f0] bg-[#fdfaf2] p-3">
              <div className="font-display text-2xl font-bold text-[#0b1b3d]">{score} / 50</div>
              <div className="text-[11px] font-bold tracking-wider text-[#5b6b8f] uppercase">Score</div>
            </div>
            <div className="rounded-xl border border-[#e4e8f0] bg-[#fdfaf2] p-3">
              <div className="font-display text-2xl font-bold text-[#9a6b00]">{pct}%</div>
              <div className="text-[11px] font-bold tracking-wider text-[#5b6b8f] uppercase">Accuracy</div>
            </div>
            <div className="rounded-xl border border-[#e4e8f0] bg-[#fdfaf2] p-3">
              <div className="font-display text-2xl font-bold text-[#16905f]">{grade}</div>
              <div className="text-[11px] font-bold tracking-wider text-[#5b6b8f] uppercase">Grade</div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-end justify-between gap-6 border-t border-[#e4e8f0] pt-6 text-left">
            <div>
              <div className="text-xs font-semibold text-[#5b6b8f]">Date Issued</div>
              <div className="mt-1 text-sm font-bold text-[#0b1b3d]">{issueDate}</div>
            </div>

            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-gradient text-[#0b1b3d] shadow-[0_6px_18px_rgba(212,164,55,0.35)]">
              <Award className="h-8 w-8" />
            </div>

            <div className="text-right">
              <div className="font-script text-2xl text-[#0b1b3d]">{academyName}</div>
              <div className="text-xs font-semibold text-[#5b6b8f]">Academy Administration</div>
            </div>
          </div>
        </div>
      </div>

      {challengeNum < CHALLENGE_COUNT && (
        <div className="mt-8 text-center no-print">
          <button
            type="button"
            onClick={onNext}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0b1b3d] px-7 py-3.5 text-sm font-bold text-[#d4a437] shadow-md transition hover:brightness-110"
          >
            <Trophy className="h-4 w-4" />
            Start Challenge {challengeNum + 1} (Levels {endLevel + 1}–{endLevel + 5})
          </button>
        </div>
      )}
    </section>
  );
};
