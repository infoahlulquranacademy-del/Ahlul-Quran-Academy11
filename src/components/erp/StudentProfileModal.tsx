import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileBarChart,
  Gamepad2,
  Heart,
  KeyRound,
  MessageCircle,
  MessageSquare,
  Pencil,
  Send,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.ts';
import { formatInTimezone, formatMoney } from '../../lib/i18n.ts';
import {
  QAIDA_TOPICS,
  type ErpBootstrapData,
  type MonthlyReportRecord,
  type SessionUser,
  type StudentRecord,
} from '../../types.ts';
import { ALL_28_LETTERS } from '../games/ArabicLetterSafari.tsx';
import { StudentAvatar } from '../shared/StudentSessionGate.tsx';
import { MonthlyReportPdf } from './MonthlyReportPdf.tsx';

interface StudentProfileModalProps {
  student: StudentRecord;
  data: ErpBootstrapData;
  user: SessionUser;
  selectedMonth: string;
  onEditStudent: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const PROFILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'progress', label: 'Learning Progress' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'lessons', label: 'Lessons' },
  { id: 'quizzes', label: 'Quizzes' },
  { id: 'games', label: 'Educational Games' },
  { id: 'arabicLetters', label: 'Arabic Letters' },
  { id: 'assessments', label: 'Assessments' },
  { id: 'reports', label: 'Monthly Reports' },
  { id: 'fees', label: 'Fees & Payments' },
  { id: 'feedback', label: 'Teacher Feedback' },
  { id: 'comm', label: 'Parent Communication' },
] as const;

type ProfileTabId = (typeof PROFILE_TABS)[number]['id'];

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  student,
  data,
  user,
  selectedMonth,
  onEditStudent,
  onRefresh,
  onNotify,
  onClose,
}) => {
  const isOwner = user.role === 'owner';
  const canReassign = user.role === 'owner' || user.role === 'teacher';
  const [tab, setTab] = useState<ProfileTabId>('overview');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [previewReport, setPreviewReport] = useState<MonthlyReportRecord | null>(null);
  const [reassignTarget, setReassignTarget] = useState<{
    kind: 'quiz' | 'game';
    id: number;
    toStudentId: number;
  } | null>(null);
  const [reassignBusy, setReassignBusy] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeBusy, setPasscodeBusy] = useState(false);

  const teacher = data.teachers.find((t) => t.id === student.teacherId);
  const visibleTabs = PROFILE_TABS.filter((t) => (t.id === 'fees' ? isOwner || user.role === 'parent' : true));
  const otherStudents = useMemo(
    () => data.students.filter((s) => s.id !== student.id),
    [data.students, student.id]
  );

  const stuAttendance = useMemo(
    () => data.attendance.filter((a) => a.studentId === student.id).sort((a, b) => b.date.localeCompare(a.date)),
    [data.attendance, student.id]
  );
  const stuLessons = useMemo(
    () => data.lessonLogs.filter((l) => l.studentId === student.id),
    [data.lessonLogs, student.id]
  );
  const stuLatestLesson = data.lessons.find((l) => l.studentId === student.id);
  const stuQaida = data.qaidaProgress.filter((q) => q.studentId === student.id);
  const stuReading = data.quranReadingProgress.filter((r) => r.studentId === student.id);
  const stuHifz = data.hifzProgress.filter((h) => h.studentId === student.id);
  const stuTajweed = data.tajweedAssessments.filter((t) => t.studentId === student.id);
  const stuQuizzes = data.quizAttempts.filter((q) => q.studentId === student.id);
  const stuGames = data.gameAttempts.filter(
    (g) => g.studentId === student.id && g.activityType !== 'Arabic Letters'
  );
  const stuLettersAttempts = data.gameAttempts.filter(
    (g) => g.studentId === student.id && g.activityType === 'Arabic Letters'
  );
  const stuLetterMastery = (data.arabicLetterMastery || []).filter((m) => m.studentId === student.id);
  const masteredLettersCount = stuLetterMastery.filter((m) => m.mastered).length;
  const completedQuizzesCount = stuQuizzes.filter((q) => q.status !== 'incomplete').length;
  const completedGamesCount = stuGames.filter((g) => g.status !== 'incomplete').length;
  const stuReports = data.monthlyReports.filter((r) => r.studentId === student.id);
  const stuFees = data.fees.filter((f) => f.studentId === student.id);
  const stuFeedback = data.feedback.filter((f) => f.studentId === student.id);
  const stuMessages = data.messages.filter((m) => m.studentId === student.id);

  // Visual Student Learning Timeline combining milestones cleanly
  const timeline = useMemo(() => {
    const events: Array<{ date: string; kind: string; title: string; detail: string; color: string }> = [];
    for (const l of stuLessons) {
      events.push({
        date: l.date,
        kind: 'Lesson',
        title: l.lesson,
        detail: `Status: ${l.status}${l.homework ? ` · Homework: ${l.homework}` : ''}`,
        color: '#2a56c6',
      });
    }
    for (const r of stuReading) {
      events.push({
        date: r.date,
        kind: 'Quran Reading',
        title: `${r.surah} (Ayah ${r.ayahFrom}–${r.ayahTo})`,
        detail: `Accuracy ${r.accuracy}% · Fluency ${r.fluency}%`,
        color: '#16905f',
      });
    }
    for (const h of stuHifz) {
      events.push({
        date: h.date,
        kind: 'Hifz',
        title: `${h.surah} · ${h.sabaq || 'Memorization'}`,
        detail: `Accuracy ${h.accuracy}% · Consistency ${h.consistency}%`,
        color: '#9a6b00',
      });
    }
    for (const t of stuTajweed) {
      events.push({
        date: t.date,
        kind: 'Tajweed',
        title: `Tajweed Assessment: ${t.overallGrade} (${t.numericScore}%)`,
        detail: t.comments || t.strengths || 'Recorded evaluation',
        color: '#d4a437',
      });
    }
    for (const q of stuQuizzes) {
      events.push({
        date: q.playedAt,
        kind: q.status === 'incomplete' ? 'Quiz (Incomplete)' : 'Quiz',
        title: `${q.quizTitle} — ${q.percentage}%`,
        detail: `${q.correctAnswers}/${q.totalQuestions} correct`,
        color: '#0b1b3d',
      });
    }
    for (const g of stuGames) {
      events.push({
        date: g.playedAt,
        kind: 'Game',
        title: `${g.gameName} (${g.levelLabel || g.category})`,
        detail: g.achievement || `Score: ${g.score}`,
        color: '#16905f',
      });
    }
    for (const l of stuLettersAttempts) {
      events.push({
        date: l.playedAt,
        kind: 'Arabic Letters',
        title: `${l.gameName} (${l.levelLabel || l.category})`,
        detail: l.achievement || `Score: ${l.score}`,
        color: '#9a6b00',
      });
    }
    return events.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 25);
  }, [stuLessons, stuReading, stuHifz, stuTajweed, stuQuizzes, stuGames, stuLettersAttempts]);

  const attPresent = stuAttendance.filter((a) => a.status === 'P' || a.status === 'T').length;
  const attPct = stuAttendance.length ? Math.round((attPresent / stuAttendance.length) * 100) : null;

  const cleanPhone = (student.phone || '').replace(/[^0-9]/g, '');

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setSendingMsg(true);
    try {
      await apiFetch('/api/erp/messages', {
        method: 'POST',
        body: JSON.stringify({ studentId: student.id, channel: 'in_app', body: msgBody.trim() }),
      });
      setMsgBody('');
      onNotify('Message sent');
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not send message');
    } finally {
      setSendingMsg(false);
    }
  };

  const confirmReassign = async () => {
    if (!reassignTarget || !reassignTarget.toStudentId) return;
    setReassignBusy(true);
    try {
      const endpoint =
        reassignTarget.kind === 'quiz'
          ? `/api/erp/quiz-attempts/${reassignTarget.id}/reassign`
          : `/api/erp/game-attempts/${reassignTarget.id}/reassign`;
      await apiFetch(endpoint, {
        method: 'PATCH',
        body: JSON.stringify({ targetStudentId: reassignTarget.toStudentId }),
      });
      const targetName =
        data.students.find((s) => s.id === reassignTarget.toStudentId)?.name || 'student';
      setReassignTarget(null);
      onNotify(`Activity reassigned to ${targetName}`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Could not reassign activity');
    } finally {
      setReassignBusy(false);
    }
  };

  const handleSavePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.length < 6) {
      onNotify('Passcode must be at least 6 characters.');
      return;
    }
    setPasscodeBusy(true);
    try {
      await apiFetch(`/api/erp/students/${student.id}/password`, {
        method: 'POST',
        body: JSON.stringify({ password: passcodeInput }),
      });
      setPasscodeInput('');
      onNotify(`Student Portal passcode updated for ${student.name}`);
      await onRefresh();
    } catch (err: any) {
      onNotify(err?.message || 'Failed to save student passcode');
    } finally {
      setPasscodeBusy(false);
    }
  };

  const renderReassignControl = (kind: 'quiz' | 'game', rowId: number) => {
    if (!canReassign || otherStudents.length === 0) return null;
    const isEditing = reassignTarget?.kind === kind && reassignTarget.id === rowId;
    if (!isEditing) {
      return (
        <button
          type="button"
          onClick={() =>
            setReassignTarget({ kind, id: rowId, toStudentId: otherStudents[0].id })
          }
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#e4e8f0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5b6b8f] hover:border-[#d4a437] hover:text-[#0b1b3d]"
        >
          <ArrowRightLeft className="h-3 w-3" />
          Reassign
        </button>
      );
    }
    return (
      <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#d4a437]/40 bg-[#fdfbf7] p-2">
        <select
          value={reassignTarget.toStudentId}
          onChange={(e) =>
            setReassignTarget((prev) =>
              prev ? { ...prev, toStudentId: Number(e.target.value) } : null
            )
          }
          className="rounded-lg border border-[#e4e8f0] bg-white px-2 py-1 text-xs font-semibold text-[#0b1b3d]"
        >
          {otherStudents.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.studentCode || `ID-${s.id}`})
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={reassignBusy}
          onClick={() => void confirmReassign()}
          className="cursor-pointer rounded-lg bg-[#0b1b3d] px-2.5 py-1 text-[11px] font-bold text-[#d4a437] disabled:opacity-50"
        >
          {reassignBusy ? 'Saving…' : 'Confirm'}
        </button>
        <button
          type="button"
          onClick={() => setReassignTarget(null)}
          className="cursor-pointer rounded-lg border border-[#e4e8f0] bg-white px-2 py-1 text-[11px] font-semibold text-[#5b6b8f]"
        >
          Cancel
        </button>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b1b3d]/55 p-3 sm:p-6 backdrop-blur-sm">
      <div className="mx-auto max-w-5xl rounded-3xl border border-[#e4e8f0] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#0b1b3d] to-[#16306a] px-6 py-5 text-white">
          <div className="flex items-center gap-4">
            <StudentAvatar student={student} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-white">{student.name}</h2>
                <span className="font-mono text-xs font-semibold text-[#f3d27a]">
                  {student.studentCode || `AQA-${String(student.id).padStart(4, '0')}`}
                </span>
                <span className="text-xs font-bold text-[#8ef0c0] uppercase">
                  · {student.status || 'active'}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-2 text-xs text-[#c9d3ee]">
                <span>{student.course}</span>
                {student.currentLevel && (
                  <>
                    <span>·</span>
                    <span>{student.currentLevel}</span>
                  </>
                )}
                <span>·</span>
                <span>Teacher: {teacher?.name || 'Unassigned'}</span>
                <span>·</span>
                <span>{student.country || 'International'} ({student.timezone || 'UTC'})</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isOwner && cleanPhone && (
              <a
                href={`https://wa.me/${cleanPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16905f] px-3 py-2 text-xs font-bold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp Parent
              </a>
            )}
            <button
              type="button"
              onClick={onEditStudent}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#d4a437] px-3.5 py-2 text-xs font-bold text-[#0b1b3d]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center rounded-xl bg-white/15 p-2 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Profile Navigation Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-[#e4e8f0] bg-[#f8fafc] px-4 py-2">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#0b1b3d] text-[#d4a437]'
                  : 'text-[#5b6b8f] hover:bg-white hover:text-[#0b1b3d]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="max-h-[70vh] overflow-y-auto p-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#e4e8f0] p-3.5">
                  <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Attendance</div>
                  <div className="mt-1 text-2xl font-bold text-[#16905f] tabular-nums">
                    {attPct !== null ? `${attPct}%` : '—'}
                  </div>
                  <div className="text-xs text-[#5b6b8f]">{stuAttendance.length} total logs</div>
                </div>
                <div className="rounded-xl border border-[#e4e8f0] p-3.5">
                  <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Current Lesson</div>
                  <div className="mt-1 truncate text-sm font-bold text-[#0b1b3d]">
                    {stuLatestLesson?.lesson || 'Not recorded'}
                  </div>
                  <div className="text-xs text-[#5b6b8f]">{stuLatestLesson?.updatedDate || '—'}</div>
                </div>
                <div className="rounded-xl border border-[#e4e8f0] p-3.5">
                  <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Arabic Letters</div>
                  <div className="mt-1 text-2xl font-bold text-[#9a6b00] tabular-nums">
                    {masteredLettersCount} / 28
                  </div>
                  <div className="text-xs text-[#5b6b8f]">
                    {stuLettersAttempts.length} practice sessions
                  </div>
                </div>
                <div className="rounded-xl border border-[#e4e8f0] p-3.5">
                  <div className="text-[11px] font-semibold text-[#5b6b8f] uppercase">Quizzes &amp; Games</div>
                  <div className="mt-1 text-2xl font-bold text-[#2a56c6] tabular-nums">
                    {completedQuizzesCount + completedGamesCount}
                  </div>
                  <div className="text-xs text-[#5b6b8f]">
                    {completedQuizzesCount} quizzes · {completedGamesCount} games
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-[#e4e8f0] p-4 text-xs">
                <div className="space-y-1.5">
                  <h4 className="flex items-center gap-1.5 font-bold text-[#0b1b3d] uppercase">
                    <User className="h-3.5 w-3.5 text-[#d4a437]" />
                    Student &amp; Family Details
                  </h4>
                  <div>Age / DOB: <b>{student.age ?? '—'}</b> {student.dob ? `(${student.dob})` : ''}</div>
                  <div>Parent: <b>{student.parent || '—'}</b></div>
                  {isOwner && <div>Phone / WhatsApp: <b>{student.phone || '—'}</b></div>}
                  <div>Parent Email: <b>{student.parentEmail || '—'}</b></div>
                </div>
                <div className="space-y-1.5">
                  <h4 className="flex items-center gap-1.5 font-bold text-[#0b1b3d] uppercase">
                    <Calendar className="h-3.5 w-3.5 text-[#d4a437]" />
                    Enrollment &amp; Schedule
                  </h4>
                  <div>Admission Date: <b>{formatInTimezone(student.joined, student.timezone)}</b></div>
                  <div>Schedule: <b>{[student.days, student.time].filter(Boolean).join(' · ') || '—'}</b></div>
                  <div>Language: <b>{student.language === 'ur' ? 'Urdu' : 'English'}</b></div>
                  <div>Timezone: <b>{student.timezone || 'UTC'}</b></div>
                </div>
              </div>

              {canReassign && (
                <form
                  onSubmit={handleSavePasscode}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] p-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-[#0b1b3d] uppercase">
                      <KeyRound className="h-3.5 w-3.5 text-[#1e40af]" />
                      Student Portal Passcode ({student.hasLogin ? 'Active' : 'Not Set'})
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#475569]">
                      Give {student.name} their Student ID (<b>{student.studentCode || `AQA-${String(student.id).padStart(4, '0')}`}</b>) and this passcode to sign in at Student Portal.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      minLength={6}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="New passcode (min 6 chars)"
                      className="w-44 rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#0b1b3d]"
                    />
                    <button
                      type="submit"
                      disabled={passcodeBusy || passcodeInput.length < 6}
                      className="cursor-pointer rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-[#d4a437] disabled:opacity-50"
                    >
                      {passcodeBusy ? 'Saving…' : student.hasLogin ? 'Update Passcode' : 'Set Passcode'}
                    </button>
                  </div>
                </form>
              )}

              {/* Visual Learning Timeline */}
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wider text-[#0b1b3d] uppercase">
                  <Clock className="h-4 w-4 text-[#d4a437]" />
                  Visual Student Learning Timeline
                </h4>
                {timeline.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#e4e8f0] p-6 text-center text-xs text-[#5b6b8f]">
                    No academic milestones recorded yet.
                  </div>
                ) : (
                  <div className="relative space-y-3 border-l-2 border-[#e4e8f0] pl-5">
                    {timeline.map((ev, idx) => (
                      <div key={`${ev.date}-${ev.kind}-${idx}`} className="relative rounded-xl border border-[#e4e8f0] bg-white p-3">
                        <span
                          className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-white"
                          style={{ backgroundColor: ev.color }}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold uppercase" style={{ color: ev.color }}>
                            {ev.kind}
                          </span>
                          <span className="text-[#5b6b8f] tabular-nums">{ev.date}</span>
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-[#0b1b3d]">{ev.title}</div>
                        <div className="text-xs text-[#5b6b8f]">{ev.detail}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'progress' && (
            <div className="space-y-5">
              <div>
                <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#0b1b3d]">
                  <Sparkles className="h-4 w-4 text-[#d4a437]" />
                  Noorani Qaida Checklist
                </h4>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {QAIDA_TOPICS.map((t) => {
                    const row = stuQaida.find((q) => q.topicKey === t.key);
                    const st = row?.status || 'pending';
                    return (
                      <div key={t.key} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-3 py-2 text-xs">
                        <span className="font-medium text-[#1d2b53]">{t.label}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                            st === 'completed'
                              ? 'bg-[#16905f]/15 text-[#16905f]'
                              : st === 'in_progress'
                                ? 'bg-[#d4a437]/20 text-[#9a6b00]'
                                : 'bg-[#f1f4fb] text-[#5b6b8f]'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-bold text-[#0b1b3d]">Quran Reading Logs ({stuReading.length})</h4>
                {stuReading.length === 0 ? (
                  <p className="text-xs text-[#5b6b8f]">No Quran reading logs yet.</p>
                ) : (
                  <div className="space-y-2">
                    {stuReading.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                        <div className="flex justify-between font-bold text-[#0b1b3d]">
                          <span>{r.surah} (Ayah {r.ayahFrom}–{r.ayahTo})</span>
                          <span className="text-[#5b6b8f]">{r.date}</span>
                        </div>
                        <div className="mt-1 text-[#5b6b8f]">
                          Accuracy {r.accuracy}% · Fluency {r.fluency}% · Tajweed {r.tajweedScore}%
                          {r.needsRevision && <span className="ml-2 font-bold text-[#d04a3f]">· Needs Revision</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {stuHifz.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-bold text-[#0b1b3d]">Hifz Memorization Logs ({stuHifz.length})</h4>
                  <div className="space-y-2">
                    {stuHifz.map((h) => (
                      <div key={h.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                        <div className="flex justify-between font-bold text-[#0b1b3d]">
                          <span>{h.surah} ({h.ayahsMemorized || 'Ayahs'})</span>
                          <span className="text-[#5b6b8f]">{h.date}</span>
                        </div>
                        <div className="mt-1 text-[#5b6b8f]">
                          Sabaq: {h.sabaq || '—'} · Sabqi: {h.sabqi || '—'} · Manzil: {h.manzil || '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'attendance' && (
            <div className="space-y-2">
              {stuAttendance.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No attendance records yet.</p>
              ) : (
                stuAttendance.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-4 py-2.5 text-sm">
                    <div>
                      <b className="tabular-nums text-[#0b1b3d]">{a.date}</b>
                      {a.remarks && <div className="text-xs text-[#5b6b8f]">{a.remarks}</div>}
                    </div>
                    <span className="rounded-full bg-[#f1f4fb] px-3 py-0.5 text-xs font-bold text-[#0b1b3d]">
                      {a.status === 'P' ? 'Present' : a.status === 'A' ? 'Absent' : a.status === 'T' ? 'Late' : 'Excused / No Class'}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'lessons' && (
            <div className="space-y-2">
              {stuLessons.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No lesson logs recorded yet.</p>
              ) : (
                stuLessons.map((l) => (
                  <div key={l.id} className="rounded-xl border border-[#e4e8f0] p-3.5 text-xs">
                    <div className="flex justify-between">
                      <b className="text-sm text-[#0b1b3d]">{l.lesson}</b>
                      <span className="text-[#5b6b8f] tabular-nums">{l.date}</span>
                    </div>
                    <div className="mt-1 text-[#5b6b8f]">
                      Status: <b className="uppercase">{l.status}</b>
                      {l.homework && ` · Homework: ${l.homework}`}
                      {l.nextLesson && ` · Next: ${l.nextLesson}`}
                    </div>
                    {l.remarks && <div className="mt-1 text-[#1d2b53]">{l.remarks}</div>}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'quizzes' && (
            <div className="space-y-2.5">
              {stuQuizzes.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No quiz attempts linked to this student yet.</p>
              ) : (
                stuQuizzes.map((q) => (
                  <div key={q.id} className="rounded-xl border border-[#e4e8f0] px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <b className="text-[#0b1b3d]">{q.quizTitle}</b>
                        <div className="text-xs text-[#5b6b8f]">
                          {q.category} · Attempt #{q.attemptNumber || 1} · {q.playedAt} · {q.durationSec}s
                          {q.status === 'incomplete' && (
                            <span className="ml-1.5 font-bold text-[#c98a10] uppercase">· Incomplete</span>
                          )}
                          {q.reassignedFromStudentId && (
                            <span className="ml-1.5 text-[#5b6b8f]">(Reassigned)</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <b className={`text-lg tabular-nums ${q.status === 'incomplete' ? 'text-[#c98a10]' : 'text-[#16905f]'}`}>
                            {q.percentage}%
                          </b>
                          <div className="text-xs text-[#5b6b8f]">
                            {q.correctAnswers}/{q.totalQuestions}
                          </div>
                        </div>
                        {renderReassignControl('quiz', q.id)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'games' && (
            <div className="space-y-2.5">
              {stuGames.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No educational game activity recorded for this student yet.</p>
              ) : (
                stuGames.map((g) => (
                  <div key={g.id} className="rounded-xl border border-[#e4e8f0] px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Gamepad2 className="h-5 w-5 text-[#d4a437]" />
                        <div>
                          <b className="text-[#0b1b3d]">{g.gameName}</b>
                          <div className="text-xs text-[#5b6b8f]">
                            {g.levelLabel || g.category} · Attempt #{g.attemptNumber || 1} · {g.playedAt}
                            {g.achievement ? ` · ${g.achievement}` : ''}
                            {g.status === 'incomplete' && (
                              <span className="ml-1.5 font-bold text-[#c98a10] uppercase">· Incomplete</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <b className="text-[#0b1b3d] tabular-nums">{g.score} pts</b>
                          {typeof g.percentage === 'number' && g.percentage > 0 && (
                            <div className="text-xs text-[#16905f] font-semibold">{g.percentage}%</div>
                          )}
                        </div>
                        {renderReassignControl('game', g.id)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'arabicLetters' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#e4e8f0] bg-[#fdfbf7] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-1.5 text-sm font-bold text-[#0b1b3d]">
                      <Star className="h-4 w-4 text-[#d4a437]" />
                      28 Arabic Alphabet Mastery
                    </h4>
                    <p className="text-xs text-[#5b6b8f]">
                      {masteredLettersCount} of {ALL_28_LETTERS.length} letters mastered
                    </p>
                  </div>
                  <div className="text-sm font-bold text-[#16905f] tabular-nums">
                    {Math.round((masteredLettersCount / ALL_28_LETTERS.length) * 100)}%
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {ALL_28_LETTERS.map((ltr) => {
                    const rec = stuLetterMastery.find((m) => m.letterChar === ltr.char);
                    const done = Boolean(rec?.mastered);
                    return (
                      <div
                        key={ltr.char}
                        className={`rounded-xl border p-2 text-center ${
                          done
                            ? 'border-[#16905f]/40 bg-[#16905f]/10 text-[#0b1b3d]'
                            : 'border-[#e4e8f0] bg-white text-[#5b6b8f]'
                        }`}
                      >
                        <div className="text-xl font-bold text-[#0b1b3d]">{ltr.char}</div>
                        <div className="text-[11px] font-semibold">{ltr.name}</div>
                        <div className="text-[10px]">
                          {done ? 'Mastered' : rec ? `${rec.practiceCount} tries` : 'Pending'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="mb-2 text-sm font-bold text-[#0b1b3d]">
                  Arabic Letters Practice &amp; Challenge Sessions ({stuLettersAttempts.length})
                </h4>
                {stuLettersAttempts.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#5b6b8f]">
                    No Arabic Letters sessions recorded for this student yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {stuLettersAttempts.map((g) => (
                      <div key={g.id} className="rounded-xl border border-[#e4e8f0] px-4 py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <b className="text-[#0b1b3d]">{g.gameName}</b>
                            <div className="text-xs text-[#5b6b8f]">
                              {g.levelLabel || g.category} · Attempt #{g.attemptNumber || 1} · {g.playedAt}
                              {g.achievement ? ` · ${g.achievement}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <b className="text-[#9a6b00] tabular-nums">{g.score} pts</b>
                              {typeof g.percentage === 'number' && g.percentage > 0 && (
                                <div className="text-xs font-semibold text-[#16905f]">{g.percentage}%</div>
                              )}
                            </div>
                            {renderReassignControl('game', g.id)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'assessments' && (
            <div className="space-y-3">
              {stuTajweed.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No Tajweed assessments yet.</p>
              ) : (
                stuTajweed.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-[#e4e8f0] p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-[#d4a437]" />
                        <b className="text-sm text-[#0b1b3d]">{t.overallGrade} ({t.numericScore}%)</b>
                      </div>
                      <span className="text-[#5b6b8f]">{t.date}</span>
                    </div>
                    {t.strengths && <div className="mt-2"><b>Strengths:</b> {t.strengths}</div>}
                    {t.improvements && <div className="mt-1"><b>Improvements:</b> {t.improvements}</div>}
                    {t.comments && <div className="mt-1 text-[#5b6b8f]">{t.comments}</div>}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-2">
              {stuReports.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No monthly progress reports generated yet.</p>
              ) : (
                stuReports.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-4 py-3 text-sm">
                    <div className="flex items-center gap-2.5">
                      <FileBarChart className="h-5 w-5 text-[#2a56c6]" />
                      <div>
                        <b className="text-[#0b1b3d]">Report · {r.month}</b>
                        <div className="text-xs text-[#5b6b8f] uppercase">{r.status}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewReport(r)}
                      className="cursor-pointer rounded-lg bg-[#0b1b3d] px-3 py-1.5 text-xs font-bold text-[#d4a437]"
                    >
                      Open PDF
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'fees' && (isOwner || user.role === 'parent') && (
            <div className="space-y-4">
              {(() => {
                const netFee = Math.max(0, (student.fee || 0) - (student.discount || 0) - (student.scholarship || 0));
                const paidMonth = stuFees
                  .filter((f) => f.month === selectedMonth)
                  .reduce((sum, f) => sum + f.amount, 0);
                const cur = student.currency || data.settings.defaultCurrency;
                return (
                  <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#e4e8f0] p-4 text-xs">
                    <div>
                      <span className="text-[#5b6b8f]">Net Monthly Fee</span>
                      <b className="mt-0.5 block text-lg text-[#0b1b3d] tabular-nums">{formatMoney(netFee, cur)}</b>
                      {(student.discount || 0) + (student.scholarship || 0) > 0 && (
                        <span className="text-[11px] text-[#16905f]">
                          Includes discount/scholarship
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[#5b6b8f]">Paid ({selectedMonth})</span>
                      <b className="mt-0.5 block text-lg text-[#16905f] tabular-nums">{formatMoney(paidMonth, cur)}</b>
                    </div>
                    <div>
                      <span className="text-[#5b6b8f]">Remaining</span>
                      <b className="mt-0.5 block text-lg text-[#d04a3f] tabular-nums">
                        {formatMoney(Math.max(0, netFee - paidMonth), cur)}
                      </b>
                    </div>
                  </div>
                );
              })()}
              <div className="space-y-2">
                {stuFees.map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded-xl border border-[#e4e8f0] px-4 py-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-[#16905f]" />
                      <span><b>{f.month}</b> · {f.method} · {f.date}</span>
                    </div>
                    <b className="tabular-nums text-[#0b1b3d]">{formatMoney(f.amount, f.currency || student.currency || data.settings.defaultCurrency)}</b>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'feedback' && (
            <div className="space-y-2">
              {stuFeedback.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#5b6b8f]">No feedback recorded yet.</p>
              ) : (
                stuFeedback.map((f) => (
                  <div key={f.id} className="rounded-xl border border-[#e4e8f0] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 font-bold text-[#9a6b00]">
                        <Heart className="h-3.5 w-3.5" /> {'★'.repeat(f.rating)}
                      </span>
                      <span className="text-[#5b6b8f]">{f.date}</span>
                    </div>
                    <p className="mt-1 text-[#1d2b53]">{f.comments}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'comm' && (
            <div className="space-y-4">
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write an update or message for this student's parent / teacher…"
                  className="flex-1 rounded-xl border border-[#e4e8f0] px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !msgBody.trim()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b1b3d] px-4 py-2 text-xs font-bold text-[#d4a437] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
              <div className="space-y-2">
                {stuMessages.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#5b6b8f]">No messages yet.</p>
                ) : (
                  stuMessages.map((m) => (
                    <div key={m.id} className="rounded-xl border border-[#e4e8f0] bg-[#f8fafc] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-bold text-[#0b1b3d]">
                          <MessageSquare className="h-3.5 w-3.5 text-[#d4a437]" />
                          {m.senderName} ({m.senderRole})
                        </span>
                        <span className="text-[#5b6b8f]">{formatInTimezone(m.createdAt, data.settings.defaultTimezone)}</span>
                      </div>
                      <p className="mt-1 text-sm text-[#1d2b53]">{m.body}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {previewReport && (
        <MonthlyReportPdf
          report={previewReport}
          student={student}
          teacher={teacher}
          settings={data.settings}
          onClose={() => setPreviewReport(null)}
        />
      )}
    </div>
  );
};
