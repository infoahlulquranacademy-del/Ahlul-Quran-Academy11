import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { SessionUser, StudentRecord } from '../../types.ts';

export function StudentAvatar({
  student,
  size = 'md',
}: {
  student: Pick<StudentRecord, 'name' | 'photoDataUrl'>;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
        ? 'h-16 w-16 text-xl'
        : 'h-11 w-11 text-sm';

  const initials = (student.name || 'S')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (student.photoDataUrl) {
    return (
      <img
        src={student.photoDataUrl}
        alt={student.name}
        className={`${dims} shrink-0 rounded-full border-2 border-[#d4a437]/70 object-cover shadow-xs`}
      />
    );
  }

  return (
    <div
      className={`${dims} grid shrink-0 place-items-center rounded-full border border-[#d4a437]/50 bg-[#0b1b3d] font-bold text-[#d4a437] shadow-xs`}
    >
      {initials || 'S'}
    </div>
  );
}

export function ActiveStudentBanner({
  student,
  activityLabel,
  onSwitchStudent,
  rightSlot,
}: {
  student: StudentRecord;
  activityLabel: string;
  onSwitchStudent?: () => void;
  rightSlot?: React.ReactNode;
}) {
  const isGuest = student.id === 0 && student.studentCode === 'GUEST';
  const isMember = student.id === 0 && !isGuest;
  return (
    <div className="card-3d-playful flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
      <div className="flex items-center gap-3">
        <StudentAvatar student={student} size="md" />
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1e40af]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#d4a437]" />
            {isGuest ? 'Open Explorer Mode' : isMember ? 'Google Guest Member' : 'Verified Active Student'} · {activityLabel}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm font-bold text-[#0b1b3d]">
            <span>{student.name}</span>
            <span className="font-mono text-xs font-semibold text-[#5b6b8f]">
              {student.studentCode || `AQA-${String(student.id).padStart(4, '0')}`}
            </span>
            <span className="text-[#cbd5e1]">·</span>
            <span className="text-xs font-medium text-[#5b6b8f]">
              {student.course}
              {student.currentLevel ? ` · ${student.currentLevel}` : ''}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {rightSlot}
        {onSwitchStudent && (
          <button
            type="button"
            onClick={onSwitchStudent}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0b1b3d] transition hover:border-[#1e40af]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#1e40af]" />
            Change Student
          </button>
        )}
      </div>
    </div>
  );
}

interface StudentSessionGateProps {
  user: SessionUser;
  students: StudentRecord[];
  moduleTitle: string;
  moduleSubtitle: string;
  heroImage?: string;
  onConfirmStudent: (student: StudentRecord) => void;
  onGoBack?: () => void;
  onGoStudentsDir?: () => void;
}

export const StudentSessionGate: React.FC<StudentSessionGateProps> = ({
  user,
  students,
  moduleTitle,
  moduleSubtitle,
  heroImage,
  onConfirmStudent,
  onGoBack,
  onGoStudentsDir,
}) => {
  const [search, setSearch] = useState('');
  const [candidate, setCandidate] = useState<StudentRecord | null>(null);

  // Outside Google Members & Public Explorers immediately enter Games/Quizzes/Letters with a synthetic guest profile
  useEffect(() => {
    if (user.role === 'member') {
      onConfirmStudent({
        id: 0,
        studentCode: user.uid === 'guest' ? 'GUEST' : 'MEMBER',
        name: user.name || 'Guest Explorer',
        age: null,
        parent: '',
        country: '',
        timezone: 'UTC',
        language: 'en',
        course: 'Noorani Qaida',
        currentLevel: 'Open Access',
        status: 'active',
        days: '',
        time: '',
        teacherId: null,
        joined: '',
        addedBy: 'owner',
      });
    }
  }, [user.role, user.uid, user.name, onConfirmStudent]);

  // Enrolled Academy Students automatically lock into their own verified ERP student record
  useEffect(() => {
    if (user.role === 'student' && students.length > 0) {
      const own = students.find((s) => s.id === user.studentId) || students[0];
      if (own) onConfirmStudent(own);
    }
  }, [user.role, user.studentId, students, onConfirmStudent]);

  const activeStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (!q) return true;
      const code = (s.studentCode || `AQA-${String(s.id).padStart(4, '0')}`).toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        code.includes(q) ||
        s.course.toLowerCase().includes(q) ||
        (s.currentLevel || '').toLowerCase().includes(q)
      );
    });
  }, [students, search]);

  if (user.role === 'member' || (user.role === 'student' && students.length > 0)) {
    return (
      <div className="mx-auto max-w-md py-12 text-center text-white">
        <div className="card-3d-playful rounded-3xl p-8 text-[#0b1b3d]">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#1e40af]">
            Preparing Session…
          </p>
          <h2 className="font-kids mt-2 text-2xl font-bold">{moduleTitle}</h2>
        </div>
      </div>
    );
  }

  if (candidate) {
    const code = candidate.studentCode || `AQA-${String(candidate.id).padStart(4, '0')}`;
    return (
      <div className="mx-auto max-w-xl py-4">
        <div className="card-3d-playful rounded-[32px] p-6 text-center sm:p-8">
          <div className="mx-auto flex justify-center">
            <StudentAvatar student={candidate} size="lg" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[1.8px] text-[#1e40af]">
            Confirm Student Session · {moduleTitle}
          </p>
          <h2 className="font-kids mt-2 text-3xl font-bold text-[#0b1b3d]">
            Starting activity for {candidate.name}?
          </h2>
          <p className="mt-2 text-sm text-[#475569]">
            All scores, completions, and mastery progress will be saved directly to{' '}
            <strong className="text-[#0b1b3d]">{candidate.name}</strong>&apos;s permanent ERP record and monthly report.
          </p>

          <div className="mt-5 rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] p-4 text-left">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="font-semibold text-[#1e40af]">Student ID</div>
                <div className="mt-0.5 font-mono font-bold text-[#0b1b3d]">{code}</div>
              </div>
              <div>
                <div className="font-semibold text-[#1e40af]">Assigned Course</div>
                <div className="mt-0.5 font-bold text-[#0b1b3d]">{candidate.course}</div>
              </div>
              <div>
                <div className="font-semibold text-[#1e40af]">Level</div>
                <div className="mt-0.5 font-bold text-[#0b1b3d]">
                  {candidate.currentLevel || 'Standard'}
                </div>
              </div>
              <div>
                <div className="font-semibold text-[#1e40af]">Parent / Guardian</div>
                <div className="mt-0.5 font-bold text-[#0b1b3d]">
                  {candidate.parent || 'Academy Student'}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onConfirmStudent(candidate)}
              className="font-kids inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#0b1b3d] px-7 py-3 text-base font-bold text-white shadow-[0_12px_24px_-12px_rgba(11,27,61,0.65)] transition hover:bg-[#16306a]"
            >
              <CheckCircle2 className="h-5 w-5 text-[#fde047]" />
              Confirm &amp; Start
            </button>
            <button
              type="button"
              onClick={() => setCandidate(null)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[#cbd5e1] bg-white px-5 py-3 text-sm font-semibold text-[#0b1b3d] hover:border-[#1e40af]"
            >
              <ArrowLeft className="h-4 w-4 text-[#5b6b8f]" />
              Change Student
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="card-3d-playful overflow-hidden rounded-[32px]">
        {heroImage && (
          <div className="grid items-center gap-6 border-b border-[#bfdbfe] bg-gradient-to-r from-[#eff6ff] via-[#f8fafc] to-[#fffbeb] p-6 md:grid-cols-12">
            <div className="md:col-span-7">
              <p className="text-xs font-extrabold uppercase tracking-[1.8px] text-[#1e40af]">
                Step 1 · Select Student
              </p>
              <h1 className="font-kids mt-1.5 text-3xl font-bold text-[#0b1b3d] sm:text-4xl">
                {moduleTitle}
              </h1>
              <p className="mt-2 text-sm text-[#475569]">{moduleSubtitle}</p>
            </div>
            <div className="md:col-span-5">
              <img
                src={heroImage}
                alt={moduleTitle}
                className="aspect-[4/3] w-full rounded-2xl border-2 border-white object-cover shadow-md"
              />
            </div>
          </div>
        )}

        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#1e40af]" />
              <h2 className="font-kids text-lg font-bold text-[#0b1b3d]">Select Student to Begin</h2>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5b6b8f]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, ID, or course…"
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2.5 pl-10 pr-3.5 text-sm text-[#0b1b3d] focus:border-[#1e40af] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {students.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#e4e8f0] bg-[#fdfbf7] p-8 text-center">
              <Users className="mx-auto h-9 w-9 text-[#9a6b00]" />
              <h3 className="mt-3 text-base font-bold text-[#0b1b3d]">
                No Enrolled Students Available
              </h3>
              <p className="mt-1 text-sm text-[#5b6b8f]">
                Add a student in the Academy ERP first. Students created in the ERP automatically appear here with their ID, course, and profile photo.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                {onGoStudentsDir && (user.role === 'owner' || user.role === 'teacher') && (
                  <button
                    type="button"
                    onClick={onGoStudentsDir}
                    className="cursor-pointer rounded-xl bg-[#0b1b3d] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Add Student in ERP
                  </button>
                )}
                {onGoBack && (
                  <button
                    type="button"
                    onClick={onGoBack}
                    className="cursor-pointer rounded-xl border border-[#e4e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#0b1b3d]"
                  >
                    Go Back
                  </button>
                )}
              </div>
            </div>
          ) : activeStudents.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#e4e8f0] bg-[#fdfbf7] p-6 text-center text-sm text-[#5b6b8f]">
              No students match &ldquo;{search}&rdquo;. Try searching by another name or Student ID.
            </div>
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeStudents.map((s) => {
                const code = s.studentCode || `AQA-${String(s.id).padStart(4, '0')}`;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCandidate(s)}
                    className="card-3d-hover flex cursor-pointer items-center gap-3.5 rounded-2xl border border-[#e4e8f0] bg-white p-3.5 text-left"
                  >
                    <StudentAvatar student={s} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold text-[#0b1b3d]">{s.name}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5b6b8f]">
                        <span className="font-mono font-semibold text-[#9a6b00]">{code}</span>
                        <span>·</span>
                        <span className="truncate">{s.course}</span>
                      </div>
                      {s.currentLevel && (
                        <div className="mt-0.5 truncate text-[11px] text-[#5b6b8f]">
                          Level: {s.currentLevel}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
