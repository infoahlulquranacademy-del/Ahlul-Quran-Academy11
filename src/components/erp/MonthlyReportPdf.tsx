import React from 'react';
import { Award, CheckCircle2, Mail, MessageCircle, Printer, X } from 'lucide-react';
import { formatInTimezone } from '../../lib/i18n.ts';
import type {
  AcademySettings,
  MonthlyReportRecord,
  StudentRecord,
  TeacherRecord,
} from '../../types.ts';
import { StudentAvatar } from '../shared/StudentSessionGate.tsx';

interface MonthlyReportPdfProps {
  report: MonthlyReportRecord;
  student: StudentRecord;
  teacher?: TeacherRecord;
  settings: AcademySettings;
  onClose: () => void;
  onMarkSent?: () => Promise<void>;
}

export const MonthlyReportPdf: React.FC<MonthlyReportPdfProps> = ({
  report,
  student,
  teacher,
  settings,
  onClose,
  onMarkSent,
}) => {
  const s = report.snapshot;
  const gamesCompleted = s.gamesCompletedCount ?? s.gamesPlayedCount ?? 0;
  const lettersMastered = s.arabicLettersMasteredCount ?? 0;
  const lettersTotal = s.arabicLettersTotalCount ?? 28;
  const lettersPct = lettersTotal > 0 ? Math.round((lettersMastered / lettersTotal) * 100) : 0;

  const monthLabel = (() => {
    try {
      return new Date(`${report.month}-15T00:00:00Z`).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
    } catch {
      return report.month;
    }
  })();

  const whatsappSummary = encodeURIComponent(
    `*${settings.academyName} – Monthly Progress Report (${monthLabel})*\n` +
      `Student: ${student.name} (${student.studentCode || `ID-${student.id}`})\n` +
      `Course: ${student.course}\n` +
      `Attendance: ${s.attendancePct !== null ? `${s.attendancePct}% (${s.classesAttended}/${s.classesScheduled})` : 'N/A'}\n` +
      `Lessons Logged: ${s.lessonsCompleted}\n` +
      `Tajweed: ${s.latestTajweedGrade || 'N/A'}${s.avgTajweedScore !== null ? ` (${s.avgTajweedScore}%)` : ''}\n` +
      `Islamic Quizzes: ${s.quizAttemptsCount} completed (${s.avgQuizPercentage !== null ? `${s.avgQuizPercentage}% avg` : 'N/A'})\n` +
      `Educational Games: ${gamesCompleted} completed\n` +
      `Arabic Letters: ${lettersMastered}/${lettersTotal} mastered (${s.arabicLettersSessionsCount ?? 0} sessions)\n` +
      (report.teacherComments ? `Teacher Remarks: ${report.teacherComments}\n` : '') +
      (report.nextMonthGoals ? `Next Month Goals: ${report.nextMonthGoals}` : '')
  );

  const cleanPhone = (student.phone || '').replace(/[^0-9]/g, '');
  const waHref = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${whatsappSummary}`
    : `https://wa.me/?text=${whatsappSummary}`;

  const mailSubject = encodeURIComponent(`${settings.academyName} · Progress Report (${monthLabel}) · ${student.name}`);
  const mailHref = `mailto:${encodeURIComponent(student.parentEmail || '')}?subject=${mailSubject}&body=${whatsappSummary}`;

  const bars: Array<{ label: string; value: number | null; color: string }> = [
    { label: 'Attendance', value: s.attendancePct, color: '#16905f' },
    { label: 'Reading Accuracy', value: s.avgReadingAccuracy, color: '#2a56c6' },
    { label: 'Tajweed Score', value: s.avgTajweedScore, color: '#d4a437' },
    { label: 'Quiz Average', value: s.avgQuizPercentage, color: '#0b1b3d' },
    { label: 'Arabic Letters', value: lettersPct, color: '#9a6b00' },
  ];

  const diffBadge = (cur: number | null, prev: number | null | undefined, suffix = '%') => {
    if (cur === null || prev === null || prev === undefined) return null;
    const diff = cur - prev;
    if (diff === 0) return <span className="text-[11px] font-semibold text-[#5b6b8f]">No change vs prev</span>;
    return (
      <span
        className={`text-[11px] font-bold ${
          diff > 0 ? 'text-[#16905f]' : 'text-[#d04a3f]'
        }`}
      >
        {diff > 0 ? `+${diff}${suffix}` : `${diff}${suffix}`} vs prev month
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b1b3d]/55 p-3 sm:p-6 backdrop-blur-sm">
      <div className="mx-auto max-w-[820px]">
        {/* Action bar (hidden when printing) */}
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 shadow-md">
          <div className="text-sm font-bold text-[#0b1b3d]">
            Monthly Report Preview · {student.name} ({monthLabel})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-[#d4a437]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            {settings.whatsappEnabled && (report.status === 'approved' || report.status === 'sent') && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void onMarkSent?.()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16905f] px-3.5 py-2 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Send WhatsApp
              </a>
            )}
            {settings.emailEnabled && (report.status === 'approved' || report.status === 'sent') && (
              <a
                href={mailHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void onMarkSent?.()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e8f0] bg-white px-3.5 py-2 text-xs font-bold text-[#0b1b3d]"
              >
                <Mail className="h-3.5 w-3.5" />
                Send Email
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#e4e8f0] px-3 py-2 text-xs font-bold text-[#5b6b8f] hover:text-[#0b1b3d]"
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
        </div>

        {/* Printable A4 Report Sheet */}
        <div className="rounded-3xl border border-[#d4a437]/50 bg-white p-7 sm:p-10 shadow-2xl print:border-0 print:shadow-none print:p-4">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#d4a437] pb-5">
            <div className="flex items-center gap-4">
              <img
                src={settings.logoUrl}
                alt={settings.academyName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-full border-2 border-[#d4a437] object-cover"
              />
              <div>
                <h1 className="font-display text-3xl font-bold text-[#0b1b3d]">{settings.academyName}</h1>
                <p className="text-xs font-semibold tracking-wider text-[#9a6b00] uppercase">
                  Official Monthly Student Progress Report
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-[#0b1b3d]">{monthLabel}</div>
              <div className="text-xs text-[#5b6b8f]">
                Status:{' '}
                <b className="uppercase text-[#16905f]">{report.status}</b>
              </div>
              {report.approvedAt && (
                <div className="text-[11px] text-[#5b6b8f]">
                  Approved: {formatInTimezone(report.approvedAt, student.timezone || settings.defaultTimezone)}
                </div>
              )}
            </div>
          </div>

          {/* Student Info Grid */}
          <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-[#f8fafc] p-4 text-xs sm:grid-cols-4">
            <div className="flex items-center gap-2.5">
              <StudentAvatar student={student} size="md" />
              <div className="min-w-0">
                <span className="text-[#5b6b8f]">Student</span>
                <b className="mt-0.5 block truncate text-sm text-[#0b1b3d]">{student.name}</b>
                <span className="font-mono text-[11px] text-[#9a6b00]">{student.studentCode || `ID-${student.id}`}</span>
              </div>
            </div>
            <div>
              <span className="text-[#5b6b8f]">Program / Course</span>
              <b className="mt-0.5 block text-sm text-[#0b1b3d]">{student.course}</b>
              <span className="text-[11px] text-[#5b6b8f]">{student.currentLevel || 'Standard Pace'}</span>
            </div>
            <div>
              <span className="text-[#5b6b8f]">Teacher</span>
              <b className="mt-0.5 block text-sm text-[#0b1b3d]">{teacher?.name || 'Assigned Academy Teacher'}</b>
              <span className="text-[11px] text-[#5b6b8f]">{student.days || 'Weekly Schedule'}</span>
            </div>
            <div>
              <span className="text-[#5b6b8f]">Parent / Region</span>
              <b className="mt-0.5 block text-sm text-[#0b1b3d]">{student.parent || 'Parent/Guardian'}</b>
              <span className="text-[11px] text-[#5b6b8f]">{student.country || student.timezone || 'International'}</span>
            </div>
          </div>

          {/* Academic & Core Metrics Row */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 tabular-nums">
            <div className="rounded-xl border border-[#e4e8f0] p-3.5">
              <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Attendance</div>
              <div className="mt-1 text-2xl font-bold text-[#16905f]">
                {s.attendancePct !== null ? `${s.attendancePct}%` : '—'}
              </div>
              <div className="text-[11px] text-[#5b6b8f]">
                {s.classesAttended}/{s.classesScheduled} attended · {s.classesAbsent} absent
              </div>
              {s.previousMonth && diffBadge(s.attendancePct, s.previousMonth.attendancePct)}
            </div>

            <div className="rounded-xl border border-[#e4e8f0] p-3.5">
              <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Lessons Logged</div>
              <div className="mt-1 text-2xl font-bold text-[#0b1b3d]">{s.lessonsCompleted}</div>
              <div className="text-[11px] text-[#5b6b8f]">
                Qaida topics: {s.qaidaCompletedCount}/{s.qaidaTotalCount}
              </div>
              {s.previousMonth && diffBadge(s.lessonsCompleted, s.previousMonth.lessonsCompleted, '')}
            </div>

            <div className="rounded-xl border border-[#e4e8f0] p-3.5">
              <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Tajweed Grade</div>
              <div className="mt-1 text-xl font-bold text-[#9a6b00]">
                {s.latestTajweedGrade || 'Not rated'}
              </div>
              <div className="text-[11px] text-[#5b6b8f]">
                Avg Score: {s.avgTajweedScore !== null ? `${s.avgTajweedScore}%` : '—'}
              </div>
              {s.previousMonth && diffBadge(s.avgTajweedScore, s.previousMonth.avgTajweedScore)}
            </div>
          </div>

          {/* Separated Interactive Learning Breakdown: Quizzes · Educational Games · Arabic Letters */}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 tabular-nums">
            <div className="rounded-xl border border-[#e4e8f0] bg-[#fdfbf7] p-3.5">
              <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Islamic Quizzes</div>
              <div className="mt-1 text-2xl font-bold text-[#2a56c6]">
                {s.avgQuizPercentage !== null ? `${s.avgQuizPercentage}%` : '—'}
              </div>
              <div className="text-[11px] text-[#5b6b8f]">
                {s.quizAttemptsCount} completed attempts
              </div>
              {s.previousMonth && diffBadge(s.avgQuizPercentage, s.previousMonth.avgQuizPercentage)}
            </div>

            <div className="rounded-xl border border-[#e4e8f0] bg-[#fdfbf7] p-3.5">
              <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Educational Games</div>
              <div className="mt-1 text-2xl font-bold text-[#16905f]">
                {gamesCompleted}
              </div>
              <div className="text-[11px] text-[#5b6b8f]">
                {s.gameAchievements && s.gameAchievements.length > 0
                  ? s.gameAchievements.slice(0, 2).join(', ')
                  : 'Completed game sessions'}
              </div>
              {s.previousMonth &&
                diffBadge(gamesCompleted, s.previousMonth.gamesCompletedCount, '')}
            </div>

            <div className="rounded-xl border border-[#e4e8f0] bg-[#fdfbf7] p-3.5">
              <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Arabic Letters</div>
              <div className="mt-1 text-2xl font-bold text-[#9a6b00]">
                {lettersMastered} / {lettersTotal}
              </div>
              <div className="text-[11px] text-[#5b6b8f]">
                {s.arabicLettersSessionsCount ?? 0} sessions
                {s.avgArabicLettersScore !== null && s.avgArabicLettersScore !== undefined
                  ? ` · ${s.avgArabicLettersScore}% avg`
                  : ''}
              </div>
              {s.previousMonth &&
                diffBadge(lettersMastered, s.previousMonth.arabicLettersMasteredCount, '')}
            </div>
          </div>

          {/* Visual Progress Bars */}
          <div className="mt-6 rounded-2xl border border-[#e4e8f0] p-4">
            <h3 className="mb-3 text-xs font-bold tracking-wider text-[#0b1b3d] uppercase">
              Performance Overview
            </h3>
            <div className="space-y-3">
              {bars.map((b) => (
                <div key={b.label} className="grid grid-cols-[140px_1fr_48px] items-center gap-3 text-xs">
                  <span className="font-semibold text-[#1d2b53]">{b.label}</span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#e4e8f0]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${b.value ?? 0}%`,
                        backgroundColor: b.color,
                      }}
                    />
                  </div>
                  <span className="text-right font-bold tabular-nums text-[#0b1b3d]">
                    {b.value !== null ? `${b.value}%` : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Qualitative Remarks */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#16905f]/25 bg-[#16905f]/5 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#16905f] uppercase">
                <CheckCircle2 className="h-4 w-4" />
                Strengths &amp; Achievements
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1d2b53]">
                {report.teacherStrengths || 'Consistent participation and dedication during classes.'}
              </p>
            </div>
            <div className="rounded-2xl border border-[#d4a437]/40 bg-[#fff9e8] p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#9a6b00] uppercase">
                <Award className="h-4 w-4" />
                Areas for Improvement
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1d2b53]">
                {report.teacherImprovements || 'Continue daily revision and fluent pronunciation practice.'}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-[#e4e8f0] p-4">
            <div className="text-xs font-bold text-[#0b1b3d] uppercase">Teacher Comments</div>
            <p className="mt-1 text-xs leading-relaxed text-[#1d2b53]">
              {report.teacherComments || 'MashaAllah, keep up the steady progress in Quran learning.'}
            </p>
            <div className="mt-3 border-t border-[#e4e8f0] pt-3 text-xs font-bold text-[#2a56c6] uppercase">
              Next Month Learning Goals
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#1d2b53]">
              {report.nextMonthGoals || 'Complete next scheduled lessons with Tajweed accuracy and 90%+ attendance.'}
            </p>
          </div>

          {/* Official Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#e4e8f0] pt-4 text-[11px] text-[#5b6b8f]">
            <div>
              <b className="text-[#0b1b3d]">{settings.academyName}</b> · {settings.email} · {settings.phone}
              <div>{settings.reportFooter}</div>
            </div>
            <div className="text-right">
              <div>Approved by: <b>{report.approvedBy || 'Pending Admin Approval'}</b></div>
              {report.parentViewedAt && <div>Parent Viewed: {formatInTimezone(report.parentViewedAt, settings.defaultTimezone)}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
